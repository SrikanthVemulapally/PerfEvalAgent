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
  sprint?: string;
}

interface Defect {
  id: string;
  title: string;
  description?: string;
  priority?: string;
  severity?: string;
  state: string;
  storyPoints?: number;
}

interface WorkItemsSummaryRequest {
  engineer: string;
  stories: Story[];
  defects: Defect[];
  azureOpenAIKey?: string;
  azureOpenAIEndpoint?: string;
  azureOpenAIDeployment?: string;
}

router.post('/work-items-summary', async (req, res) => {
  try {
    const { engineer, stories, defects, azureOpenAIKey, azureOpenAIEndpoint, azureOpenAIDeployment } = req.body as WorkItemsSummaryRequest;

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

    // Build work items summary - Pre-categorize by type
    let workItemsText = '';

    if (stories && stories.length > 0) {
      // Categorize stories by type
      const features = stories.filter(s => 
        s.type.toLowerCase().includes('feature') || 
        s.type.toLowerCase().includes('story') ||
        s.type.toLowerCase() === 'new'
      );
      
      const enhancements = stories.filter(s => 
        s.type.toLowerCase().includes('enhancement') || 
        s.type.toLowerCase().includes('improvement') ||
        s.type.toLowerCase().includes('refactor')
      );
      
      const others = stories.filter(s => 
        !features.includes(s) && !enhancements.includes(s)
      );

      // Format features
      if (features.length > 0) {
        const featureList = features
          .map(s => {
            const points = s.storyPoints ? ` (${s.storyPoints} pts)` : '';
            const epic = s.epic ? ` [Epic: ${s.epic}]` : '';
            const sprint = s.sprint ? ` [Sprint: ${s.sprint}]` : '';
            return `- ${s.id}: ${s.title}${points}${epic}${sprint}`;
          })
          .join('\n');
        workItemsText += `Features (${features.length}):\n${featureList}\n\n`;
      }

      // Format enhancements
      if (enhancements.length > 0) {
        const enhancementList = enhancements
          .map(s => {
            const points = s.storyPoints ? ` (${s.storyPoints} pts)` : '';
            const epic = s.epic ? ` [Epic: ${s.epic}]` : '';
            const sprint = s.sprint ? ` [Sprint: ${s.sprint}]` : '';
            return `- ${s.id}: ${s.title}${points}${epic}${sprint}`;
          })
          .join('\n');
        workItemsText += `Enhancements (${enhancements.length}):\n${enhancementList}\n\n`;
      }

      // Format other stories
      if (others.length > 0) {
        const otherList = others
          .map(s => {
            const points = s.storyPoints ? ` (${s.storyPoints} pts)` : '';
            const epic = s.epic ? ` [Epic: ${s.epic}]` : '';
            const sprint = s.sprint ? ` [Sprint: ${s.sprint}]` : '';
            return `- ${s.id}: ${s.title}${points}${epic}${sprint}\n  Type: ${s.type}`;
          })
          .join('\n');
        workItemsText += `Other Stories (${others.length}):\n${otherList}\n\n`;
      }
    }

    if (defects && defects.length > 0) {
      const defectList = defects
        .map(d => {
          const severity = d.severity ? ` [${d.severity}]` : '';
          const points = d.storyPoints ? ` (${d.storyPoints} pts)` : '';
          return `- ${d.id}: ${d.title}${severity}${points}`;
        })
        .join('\n');
      
      workItemsText += `Defects Fixed (${defects.length}):\n${defectList}`;
    }

    const systemPrompt = `You are an AI assistant helping a manager prepare for performance appraisals.
The work items have been PRE-CATEGORIZED into Features, Enhancements, and Bugs.
Create a comprehensive summary showing ALL work items in an easy-to-scan format.

IMPORTANT: Count the NUMBER OF ITEMS, not story points!

DATA STRUCTURE:
- Items are already separated into "Features", "Enhancements", "Other Stories", and "Defects Fixed" sections
- Use these sections AS-IS for categorization
- Features section = Key Features Delivered
- Enhancements section = Enhancements & Improvements
- Defects Fixed section = Bug Fixes
- Other Stories section = analyze and categorize based on title/content

Structure your response EXACTLY as follows (NO MARKDOWN, plain text with simple formatting):

Key Features Delivered ([count of feature items]):

• [Project/Epic Area 1] ([count] items)
  - [Item 1 - cleaned title]
  - [Item 2 - cleaned title]
  - [Item 3 - cleaned title]
  ... (LIST ALL items in this epic/project)

• [Project/Epic Area 2] ([count] items)
  - [Item 1 - cleaned title]
  - [Item 2 - cleaned title]
  ... (LIST ALL items in this epic/project)

Enhancements & Improvements ([count of enhancement items]):

• [Project/Epic Area 1] ([count] items)
  - [Item 1 - cleaned title]
  - [Item 2 - cleaned title]
  ... (LIST ALL items in this epic/project)

Bug Fixes ([count of bug items]):

• [Project/Epic Area 1] ([count] items)
  - [Bug 1 - cleaned title]
  - [Bug 2 - cleaned title]
  ... (LIST ALL items in this epic/project)

CRITICAL FORMATTING RULES:
1. LIST ALL ITEMS - do not summarize or skip items
2. Group items by Epic/Project area
3. Clean up titles: remove technical prefixes like [HDR], [HDRI], [AI Desktop Agents], etc.
4. Remove patterns like "- :", ": ", "- " from titles
5. Keep titles concise but descriptive (5-10 words)
6. Group similar epics (e.g., all "Agentic Desktop" variations → "Agentic Desktop")
7. Use simple plain text format, NO bold markdown (**), NO headers (##)
8. Compact single-line spacing between items
9. Professional, scannable format

Example format:
Key Features Delivered (19):
• High Density Robots (3 items)
  - Robot Available state
  - Robot adheres Force Start
  - Robot adheres Storage Log level

• Agentic Desktop (16 items)
  - Initial project creation splash screen
  - Login and authentication flows
  - Main window and UI components
  - OAuth token management
  - Activity page rendering
  - Desktop action creation
  - Settings page implementation
  - Error handling improvements
  ... (all 16 items listed)

Bug Fixes (57):
• High Density Robots (20 items)
  - Process job abandoned state issues
  - Runtime window info messages
  - UTD MSI profile addition errors
  - HDR robot configuration bugs
  ... (all 20 items listed)

The goal is to list ALL work items in a clean, organized format grouped by project/epic area.`;

    const userPrompt = `Engineer: ${engineer}

${workItemsText}

Generate a comprehensive work items summary following the exact structure specified. Intelligently categorize work into Features, Enhancements, and Bugs. Group by project areas. Make all titles clean and human-readable by removing technical prefixes and jargon.`;

    const completion = await openai.chat.completions.create({
      model: deploymentName,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.3,
      max_tokens: 8000,  // Increased to allow comprehensive listing of all work items
    });

    const summary = completion.choices[0]?.message?.content;
    if (!summary) {
      throw new Error('No response from Azure OpenAI');
    }

    res.json({ summary: summary.trim() });

  } catch (error) {
    console.error('Error generating work items summary:', error);
    res.status(500).json({ 
      error: 'Failed to generate work items summary',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export { router as workItemsSummaryRouter };
