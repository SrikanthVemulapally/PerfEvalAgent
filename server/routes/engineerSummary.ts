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
  state: string;
}

interface EngineerSummaryRequest {
  engineer: string;
  stories: Story[];
  defects: Defect[];
  azureOpenAIKey?: string;
  azureOpenAIEndpoint?: string;
  azureOpenAIDeployment?: string;
}

router.post('/engineer-summary', async (req, res) => {
  try {
    const { engineer, stories, defects, azureOpenAIKey, azureOpenAIEndpoint, azureOpenAIDeployment } = req.body as EngineerSummaryRequest;

    if (!engineer) {
      return res.status(400).json({ error: 'Missing engineer name' });
    }

    if ((!stories || stories.length === 0) && (!defects || defects.length === 0)) {
      return res.json({ 
        summary: `${engineer} has no recorded work items in the current dataset.` 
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

    // Build work items summary
    let workItemsText = '';

    if (stories && stories.length > 0) {
      const storyList = stories
        .map(s => {
          const points = s.storyPoints ? ` (${s.storyPoints} pts)` : '';
          const epic = s.epic ? ` [${s.epic}]` : '';
          return `- ${s.title}${points}${epic}\n  Type: ${s.type}, State: ${s.state}`;
        })
        .join('\n');
      
      workItemsText += `Stories Completed (${stories.length}):\n${storyList}\n\n`;
    }

    if (defects && defects.length > 0) {
      const defectList = defects
        .map(d => {
          const priority = d.priority ? ` [${d.priority}]` : '';
          return `- ${d.title}${priority}\n  State: ${d.state}`;
        })
        .join('\n');
      
      workItemsText += `Defects Fixed (${defects.length}):\n${defectList}`;
    }

    const systemPrompt = `You are a technical manager writing a comprehensive performance review.
Analyze the engineer's work items and create a structured review in Markdown format.

Structure your response EXACTLY as follows:

## Key Achievements
- [Bullet point 1]
- [Bullet point 2]
- [Bullet point 3]
(Focus on: deliverables, story points, defects fixed, major features)

## Approach & Working Style
- [Bullet point 1]
- [Bullet point 2]
- [Bullet point 3]
(Focus on: work patterns, collaboration, technical approach, quality focus)

## Impact & Outcomes
- [Bullet point 1]
- [Bullet point 2]
- [Bullet point 3]
(Focus on: business impact, quality improvements, team contributions)

## Overall Summary
[2-3 paragraph comprehensive summary of the engineer's performance, highlighting their strengths, contributions, and overall impact]

Be specific, use actual numbers and feature names from the work items. Write in a professional, factual tone.`;

    const userPrompt = `Engineer: ${engineer}

${workItemsText}

Generate a comprehensive performance review following the exact structure specified. Be specific about features delivered and defects resolved. Use actual data from the work items.`;

    const completion = await openai.chat.completions.create({
      model: deploymentName,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.7,
      max_tokens: 1500,
    });

    const summary = completion.choices[0]?.message?.content;
    if (!summary) {
      throw new Error('No response from Azure OpenAI');
    }

    res.json({ summary: summary.trim() });

  } catch (error) {
    console.error('Error generating engineer summary:', error);
    res.status(500).json({ 
      error: 'Failed to generate engineer summary',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export { router as engineerSummaryRouter };
