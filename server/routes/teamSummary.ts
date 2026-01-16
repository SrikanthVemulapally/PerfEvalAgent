import express from 'express';
import { AzureOpenAI } from 'openai';

const router = express.Router();

interface Story {
  id: string;
  title: string;
  description?: string;
  epic?: string;
  type: string;
  storyPoints?: number;
  state: string;
}

interface Defect {
  id: string;
  title: string;
  description?: string;
  priority?: string;
  severity?: string;
  state: string;
}

interface TeamSummaryRequest {
  team: string;
  stories: Story[];
  defects: Defect[];
  azureOpenAIKey?: string;
  azureOpenAIEndpoint?: string;
  azureOpenAIDeployment?: string;
}

router.post('/team-summary', async (req, res) => {
  try {
    const { team, stories, defects, azureOpenAIKey, azureOpenAIEndpoint, azureOpenAIDeployment } = req.body as TeamSummaryRequest;

    if (!team) {
      return res.status(400).json({ error: 'Missing team name' });
    }

    if ((!stories || stories.length === 0) && (!defects || defects.length === 0)) {
      return res.json({ 
        summary: `${team} has no recorded work items in the current dataset.`,
        workItemsSummary: 'No work items found.'
      });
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

    // Categorize stories by type
    const features = stories.filter(s => 
      s.type.toLowerCase().includes('feature') || 
      s.type.toLowerCase().includes('story')
    );
    
    const enhancements = stories.filter(s => 
      s.type.toLowerCase().includes('enhancement') || 
      s.type.toLowerCase().includes('improvement')
    );
    
    const others = stories.filter(s => 
      !features.includes(s) && !enhancements.includes(s)
    );

    // Build work items text
    let workItemsText = '';

    if (features.length > 0) {
      const featureList = features
        .map(s => {
          const points = s.storyPoints ? ` (${s.storyPoints} pts)` : '';
          const epic = s.epic ? ` [${s.epic}]` : '';
          return `- ${s.id}: ${s.title}${points}${epic}`;
        })
        .join('\n');
      workItemsText += `Features (${features.length}):\n${featureList}\n\n`;
    }

    if (enhancements.length > 0) {
      const enhancementList = enhancements
        .map(s => {
          const points = s.storyPoints ? ` (${s.storyPoints} pts)` : '';
          const epic = s.epic ? ` [${s.epic}]` : '';
          return `- ${s.id}: ${s.title}${points}${epic}`;
        })
        .join('\n');
      workItemsText += `Enhancements (${enhancements.length}):\n${enhancementList}\n\n`;
    }

    if (others.length > 0) {
      const otherList = others
        .map(s => {
          const points = s.storyPoints ? ` (${s.storyPoints} pts)` : '';
          const epic = s.epic ? ` [${s.epic}]` : '';
          return `- ${s.id}: ${s.title}${points}${epic}`;
        })
        .join('\n');
      workItemsText += `Other Stories (${others.length}):\n${otherList}\n\n`;
    }

    if (defects && defects.length > 0) {
      const defectList = defects
        .map(d => {
          const severity = d.severity ? ` [${d.severity}]` : '';
          const priority = d.priority ? ` [${d.priority}]` : '';
          return `- ${d.id}: ${d.title}${severity}${priority}`;
        })
        .join('\n');
      
      workItemsText += `Defects Fixed (${defects.length}):\n${defectList}`;
    }

    // Generate performance summary
    const performancePrompt = `You are a senior engineering manager writing a comprehensive team performance review.
Analyze the team's work items and create a structured review in Markdown format.

Structure your response EXACTLY as follows:

## Team Achievements
- [Bullet point 1]
- [Bullet point 2]
- [Bullet point 3]
- [Bullet point 4]
(Focus on: major deliverables, story points, features delivered, defects resolved)

## Team Collaboration & Approach
- [Bullet point 1]
- [Bullet point 2]
- [Bullet point 3]
(Focus on: work distribution, collaboration patterns, technical approach, quality focus)

## Impact & Business Value
- [Bullet point 1]
- [Bullet point 2]
- [Bullet point 3]
(Focus on: business impact, customer value, quality improvements, innovation)

## Team Strengths
- [Bullet point 1]
- [Bullet point 2]
- [Bullet point 3]
(Focus on: what the team does exceptionally well)

## Overall Team Summary
[2-3 paragraph comprehensive summary of the team's performance, highlighting their collective strengths, major contributions, collaboration effectiveness, and overall impact on the organization]

Be specific, use actual numbers and feature names from the work items. Write in a professional, factual tone suitable for leadership review.`;

    const performanceUserPrompt = `Team: ${team}

${workItemsText}

Generate a comprehensive team performance review following the exact structure specified. Be specific about features delivered and defects resolved. Highlight team collaboration and collective impact.`;

    // Generate work items summary
    const workItemsPrompt = `You are an AI assistant helping a manager prepare team performance reports.
The work items have been PRE-CATEGORIZED into Features, Enhancements, and Bugs.
Create a simple, compact summary showing work items in an easy-to-scan format.

IMPORTANT: Count the NUMBER OF ITEMS, not story points!

Structure your response EXACTLY as follows (NO MARKDOWN, plain text with simple formatting):

Key Features Delivered ([count]):

• [Project Area 1] ([count] items)
  - [Summarized item 1]
  - [Summarized item 2]
  - [Summarized item 3]
  (5-10 items max - intelligently summarize ALL items)

• [Project Area 2] ([count] items)
  - [Summarized item 1]
  - [Summarized item 2]

Enhancements & Improvements ([count]):

• [Project Area 1] ([count] items)
  - [Summarized item 1]
  - [Summarized item 2]

Bug Fixes ([count]):

• [Project Area 1] ([count] items)
  - [Summarized bug 1]
  - [Summarized bug 2]

CRITICAL FORMATTING RULES:
1. Intelligently SUMMARIZE all items into 5-10 concise bullet points per project
2. Group similar items together
3. Keep titles VERY SHORT (3-5 words maximum)
4. Remove ALL technical prefixes: [HDR], [HDRI], [DEV], etc.
5. Use simple plain text format, NO bold markdown
6. Professional, scannable format`;

    const workItemsUserPrompt = `Team: ${team}

${workItemsText}

Generate a comprehensive work items summary following the exact structure specified. Intelligently categorize work into Features, Enhancements, and Bugs. Group by project areas.`;

    // Generate both summaries in parallel
    const [performanceCompletion, workItemsCompletion] = await Promise.all([
      openai.chat.completions.create({
        model: deploymentName,
        messages: [
          { role: 'system', content: performancePrompt },
          { role: 'user', content: performanceUserPrompt }
        ],
        temperature: 0.7,
        max_tokens: 2000,
      }),
      openai.chat.completions.create({
        model: deploymentName,
        messages: [
          { role: 'system', content: workItemsPrompt },
          { role: 'user', content: workItemsUserPrompt }
        ],
        temperature: 0.3,
        max_tokens: 2000,
      })
    ]);

    const summary = performanceCompletion.choices[0]?.message?.content;
    const workItemsSummary = workItemsCompletion.choices[0]?.message?.content;

    if (!summary || !workItemsSummary) {
      throw new Error('No response from Azure OpenAI');
    }

    res.json({ 
      summary: summary.trim(),
      workItemsSummary: workItemsSummary.trim()
    });

  } catch (error) {
    console.error('Error generating team summary:', error);
    res.status(500).json({ 
      error: 'Failed to generate team summary',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export { router as teamSummaryRouter };
