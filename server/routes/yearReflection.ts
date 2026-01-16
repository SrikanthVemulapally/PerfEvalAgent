import express from 'express';
import { AzureOpenAI } from 'openai';

const router = express.Router();

interface Story {
  id: string;
  epic: string;
  type: string;
  title: string;
  description: string;
  assignmentGroup: string;
  targetVersion: string;
}

router.post('/', async (req, res) => {
  try {
    const { stories, azureOpenAIKey, azureOpenAIEndpoint, azureOpenAIDeployment } = req.body;

    if (!stories || stories.length === 0) {
      return res.status(400).json({ error: 'No stories provided' });
    }

    // Calculate summary statistics
    const totalStories = stories.length;
    const uniqueEpics = new Set(stories.map((s: Story) => s.epic)).size;
    const uniqueTeams = new Set(stories.map((s: Story) => s.assignmentGroup)).size;
    
    // Group stories by epic for context
    const epicGroups = stories.reduce((acc: Record<string, { stories: Story[], teams: Set<string> }>, story: Story) => {
      const epic = story.epic || 'Uncategorized';
      if (!acc[epic]) {
        acc[epic] = { stories: [], teams: new Set() };
      }
      acc[epic].stories.push(story);
      acc[epic].teams.add(story.assignmentGroup);
      return acc;
    }, {});

    // Build a simple, direct prompt
    let prompt = `You are writing an executive year-end reflection.

CRITICAL RULES:
- Output ONLY markdown. NO HTML tags.
- Use ###, **, * only
- Say "this year" NOT "2023" or any specific year
- Use rich markdown formatting like the example below

FORMATTING EXAMPLE (follow this style):
### 🎯 Key Achievements

- Successfully delivered **88 stories** with a total of **~200 story points**, contributing significantly to the development of the **Agentic Desktop** application and its associated modules.
- Designed and implemented multiple key features for the **Agentic Desktop**, including the **Common API Module** for HTTP operations (PUT, POST, FETCH), **Desktop Activities**, and **Runtime interactions**, ensuring seamless automation workflows.
- Fixed **43 defects**, including critical issues such as API failures, improving the overall robustness and user experience.

Statistics: ${totalStories} stories across ${uniqueEpics} epics and ${uniqueTeams} teams.

Write sections with ### headers and emoji icons:

### 🎯 Executive Summary
Opening paragraph about this transformative year (say "this year" not "2023")

### 📊 Top Accomplishments
- List 4-6 achievements as detailed bullet points
- **Bold** all numbers, project names, feature names, technical terms
- Write complete sentences with context
- Example: "Successfully delivered **150 stories** with **~300 story points**, contributing significantly to the **Platform Modernization** initiative."

### ⭐ Strategic Impact
- Business value and outcomes
- **Bold** all metrics and key terms
- Complete sentences with business context

### 👥 Team Excellence
- Team growth, collaboration, culture
- Add placeholder: **{Awards and Recognition: To be added}**
- **Bold** team names and achievements

### 💡 Innovation & Technology
- Technology advances and modernization
- **Bold** all technology names
- Add placeholder: **{Patents Filed: To be added}** if relevant

### 🚀 Looking Forward
- Vision for next year (say "next year" not "2024")
- **Bold** strategic priorities

### 🙏 Closing
- Gratitude and call to action
- **Bold** key messages

Work completed this year:

`;

    // Add epic summaries (simplified)
    Object.entries(epicGroups).forEach(([epic, data]) => {
      const epicData = data as { stories: Story[], teams: Set<string> };
      prompt += `\n${epic} (${epicData.stories.length} stories)\n`;
      epicData.stories.slice(0, 5).forEach((story: Story) => {
        prompt += `- ${story.title}\n`;
      });
    });

    prompt += `\n\nWrite the reflection now. Use markdown only. No HTML.`;

    // Initialize Azure OpenAI client
    const client = new AzureOpenAI({
      apiKey: azureOpenAIKey || process.env.AZURE_OPENAI_API_KEY,
      endpoint: azureOpenAIEndpoint || process.env.AZURE_OPENAI_ENDPOINT,
      apiVersion: '2024-02-15-preview',
    });

    const deployment = azureOpenAIDeployment || process.env.AZURE_OPENAI_DEPLOYMENT || 'gpt-4';

    // Generate reflection using Azure OpenAI
    const completion = await client.chat.completions.create({
      model: deployment,
      messages: [
        {
          role: 'system',
          content: 'You are a VP of Engineering writing a year-end reflection. Output ONLY markdown text. Never use HTML tags like <h3>, <strong>, <li>, <p>, etc. Only use markdown: ###, **, *, -. Be professional and inspiring.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.7,
      max_tokens: 2000,
    });

    const reflection = completion.choices[0]?.message?.content || '';

    res.json({ reflection });
  } catch (error) {
    console.error('Error generating year reflection:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to generate year reflection',
    });
  }
});

export default router;
