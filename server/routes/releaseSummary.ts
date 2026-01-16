import express from 'express';
import { AzureOpenAI } from 'openai';

const router = express.Router();

interface Story {
  id: string;
  epic: string;
  type: string;
  title: string;
  description?: string;
  assignmentGroup?: string;
}

interface ReleaseSummaryRequest {
  targetVersion: string;
  stories: Story[];
  azureOpenAIKey?: string;
  azureOpenAIEndpoint?: string;
  azureOpenAIDeployment?: string;
}

interface EpicSummary {
  epic: string;
  assignmentGroup?: string;
  features: string[];
  enhancements: string[];
  bugFixThemes: string[];
}

interface ReleaseSummaryResponse {
  targetVersion: string;
  epicSummaries: EpicSummary[];
}

router.post('/release-summary', async (req, res) => {
  try {
    const { targetVersion, stories, azureOpenAIKey, azureOpenAIEndpoint, azureOpenAIDeployment } = req.body as ReleaseSummaryRequest;

    if (!targetVersion || !stories || stories.length === 0) {
      return res.status(400).json({ error: 'Missing targetVersion or stories' });
    }

    // Check if Azure OpenAI credentials are configured (from request body or environment)
    const apiKey = azureOpenAIKey || process.env.AZURE_OPENAI_API_KEY;
    const endpoint = azureOpenAIEndpoint || process.env.AZURE_OPENAI_ENDPOINT;
    const deploymentName = azureOpenAIDeployment || process.env.AZURE_OPENAI_DEPLOYMENT_NAME;
    
    if (!apiKey || !endpoint || !deploymentName) {
      return res.status(500).json({ 
        error: 'Azure OpenAI not configured. Please configure credentials in Settings or set environment variables.' 
      });
    }

    const openai = new AzureOpenAI({
      apiKey,
      endpoint,
      apiVersion: '2024-02-15-preview',
    });

    // Group stories by epic and track assignment groups
    const epicGroups = stories.reduce((acc, story) => {
      const epic = story.epic || 'Ungrouped';
      if (!acc[epic]) {
        acc[epic] = {
          stories: [],
          assignmentGroups: new Set<string>()
        };
      }
      acc[epic].stories.push(story);
      if (story.assignmentGroup) {
        acc[epic].assignmentGroups.add(story.assignmentGroup);
      }
      return acc;
    }, {} as Record<string, { stories: Story[], assignmentGroups: Set<string> }>);

    // Build prompt
    const epicDescriptions = Object.entries(epicGroups)
      .map(([epic, epicData]) => {
        const storyList = epicData.stories
          .map(s => `- [${s.type}] ${s.title}`)
          .join('\n');
        return `Epic: ${epic}\nStories:\n${storyList}`;
      })
      .join('\n\n');

    const systemPrompt = `You are a product manager summarizing a software release. 
Analyze the provided stories and organize them into features, enhancements, and bug fix themes.

IMPORTANT CLASSIFICATION RULES:
- Stories with type "Defect", "Bug", "Bug Fix", "Fix", or containing "fix", "issue", "problem", "error" in the title should be classified as bug fixes
- Stories with type "Feature" or "Story" introducing new capabilities should be classified as features
- Stories with type "Enhancement", "Improvement", or improving existing functionality should be classified as enhancements

Return your response as valid JSON matching this structure:
{
  "targetVersion": "version name",
  "epicSummaries": [
    {
      "epic": "epic name",
      "features": ["feature 1", "feature 2"],
      "enhancements": ["enhancement 1"],
      "bugFixThemes": ["bug fix theme 1"]
    }
  ]
}`;

    const userPrompt = `Target Version: ${targetVersion}

${epicDescriptions}

Summarize the above stories grouped by epic. For each epic, identify and categorize ALL stories:

1. **Features**: New capabilities or major functionality (type: Feature, Story)
2. **Enhancements**: Improvements to existing features (type: Enhancement, Improvement)
3. **Bug Fix Themes**: ALL defects, bugs, and fixes - group similar fixes into themes (type: Defect, Bug, Fix, or titles containing "fix", "issue", "problem")

CRITICAL: Do NOT skip bug fixes. Every story with type "Defect" or "Bug" MUST be included in bugFixThemes.

Return only valid JSON, no additional text.`;

    const completion = await openai.chat.completions.create({
      model: deploymentName,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      response_format: { type: 'json_object' },
      temperature: 0.7,
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      throw new Error('No response from Azure OpenAI');
    }

    const summary = JSON.parse(content) as ReleaseSummaryResponse;
    
    // Attach assignment groups to each epic summary
    summary.epicSummaries = summary.epicSummaries.map(epicSummary => {
      const epicData = epicGroups[epicSummary.epic];
      if (epicData && epicData.assignmentGroups.size > 0) {
        // Use the first assignment group if multiple exist
        const assignmentGroup = Array.from(epicData.assignmentGroups)[0];
        return { ...epicSummary, assignmentGroup };
      }
      return epicSummary;
    });
    
    res.json(summary);

  } catch (error) {
    console.error('Error generating release summary:', error);
    res.status(500).json({ 
      error: 'Failed to generate release summary',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// New endpoint for high-level executive summary
router.post('/high-level-summary', async (req, res) => {
  try {
    const { targetVersion, stories, azureOpenAIKey, azureOpenAIEndpoint, azureOpenAIDeployment } = req.body;

    if (!targetVersion || !stories || stories.length === 0) {
      return res.status(400).json({ error: 'Missing targetVersion or stories' });
    }

    // Check if Azure OpenAI credentials are configured
    const apiKey = azureOpenAIKey || process.env.AZURE_OPENAI_API_KEY;
    const endpoint = azureOpenAIEndpoint || process.env.AZURE_OPENAI_ENDPOINT;
    const deploymentName = azureOpenAIDeployment || process.env.AZURE_OPENAI_DEPLOYMENT_NAME;
    
    if (!apiKey || !endpoint || !deploymentName) {
      return res.status(500).json({ 
        error: 'Azure OpenAI not configured. Please configure credentials in Settings or set environment variables.' 
      });
    }

    const openai = new AzureOpenAI({
      apiKey,
      endpoint,
      apiVersion: '2024-02-15-preview',
    });

    // Group stories by type for context
    const features = stories.filter((s: Story) => s.type === 'Feature' || s.type === 'Story');
    const enhancements = stories.filter((s: Story) => s.type === 'Enhancement' || s.type === 'Improvement');
    const bugs = stories.filter((s: Story) => 
      s.type === 'Defect' || s.type === 'Bug' || s.type === 'Bug Fix' || s.type === 'Fix'
    );

    // Build concise story list for AI
    const storyContext = `
Features (${features.length} items):
${features.slice(0, 50).map((s: Story) => `- ${s.title}`).join('\n')}

Enhancements (${enhancements.length} items):
${enhancements.slice(0, 50).map((s: Story) => `- ${s.title}`).join('\n')}

Bug Fixes (${bugs.length} items):
${bugs.slice(0, 50).map((s: Story) => `- ${s.title}`).join('\n')}
`;

    const systemPrompt = `You are an executive product manager creating a high-level release summary for leadership and stakeholders.

Your task is to analyze the provided stories and create a CONCISE, EXECUTIVE-LEVEL summary that:
1. Highlights the TOP 5-7 most impactful features (not all features, just the key ones)
2. Summarizes the TOP 3-5 most important enhancements (grouped by theme)
3. Provides a brief overview of bug fixes (1-2 sentences, not a list)

IMPORTANT GUIDELINES:
- Be CONCISE and HIGH-LEVEL - this is for executives, not technical details
- Group similar items together under themes
- Focus on BUSINESS VALUE and USER IMPACT, not technical implementation
- Use clear, professional language
- Avoid listing every single item - synthesize and summarize
- Each feature/enhancement should be 1-2 sentences maximum

Return your response as valid JSON matching this structure:
{
  "targetVersion": "version name",
  "keyFeatures": [
    "High-level feature description with business value"
  ],
  "majorEnhancements": [
    "Grouped enhancement theme with impact"
  ],
  "bugFixSummary": "Brief 1-2 sentence overview of bug fixes and stability improvements"
}`;

    const userPrompt = `Release: ${targetVersion}

${storyContext}

Create a high-level executive summary focusing on the most impactful items.`;

    const completion = await openai.chat.completions.create({
      model: deploymentName,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      response_format: { type: 'json_object' },
      temperature: 0.3,
      max_tokens: 2000,
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      throw new Error('No response from AI');
    }

    // Parse JSON response (with response_format json_object, content should be pure JSON)
    let summary;
    try {
      summary = JSON.parse(content);
    } catch (parseError) {
      // Fallback: try to extract JSON if wrapped in markdown
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        console.error('Failed to parse AI response:', content);
        throw new Error('Invalid JSON response from AI');
      }
      summary = JSON.parse(jsonMatch[0]);
    }
    
    // Ensure the response has the expected structure
    if (!summary.keyFeatures) summary.keyFeatures = [];
    if (!summary.majorEnhancements) summary.majorEnhancements = [];
    if (!summary.bugFixSummary) summary.bugFixSummary = 'No bug fixes in this release.';
    
    console.log('High-level summary generated:', {
      targetVersion: summary.targetVersion,
      keyFeaturesCount: summary.keyFeatures.length,
      majorEnhancementsCount: summary.majorEnhancements.length,
      hasBugFixSummary: !!summary.bugFixSummary
    });
    
    res.json(summary);

  } catch (error) {
    console.error('Error generating high-level summary:', error);
    res.status(500).json({ 
      error: 'Failed to generate high-level summary',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export { router as releaseSummaryRouter };
