import express from 'express';
import { AzureOpenAI } from 'openai';

const router = express.Router();

interface AIAnalysisRequest {
  question: string;
  context: {
    stories: any[];
    defects: any[];
    engineerMetrics: any[];
  };
  conversationHistory?: Array<{
    role: 'user' | 'assistant';
    content: string;
  }>;
  azureOpenAIKey?: string;
  azureOpenAIEndpoint?: string;
  azureOpenAIDeployment?: string;
}

router.post('/ai-analysis', async (req, res) => {
  try {
    const { question, context, conversationHistory, azureOpenAIKey, azureOpenAIEndpoint, azureOpenAIDeployment } = req.body as AIAnalysisRequest;

    console.log('📥 AI Analysis Request received');
    console.log('📝 Question:', question?.substring(0, 50) + '...');
    console.log('💬 Conversation history length:', conversationHistory?.length || 0);
    console.log('🔑 Has API Key:', !!azureOpenAIKey);
    console.log('🌐 Endpoint:', azureOpenAIEndpoint);
    console.log('🚀 Deployment:', azureOpenAIDeployment);

    if (!question || !context) {
      return res.status(400).json({ error: 'Missing question or context' });
    }

    // Check if Azure OpenAI credentials are configured
    const apiKey = azureOpenAIKey || process.env.AZURE_OPENAI_API_KEY;
    const endpoint = azureOpenAIEndpoint || process.env.AZURE_OPENAI_ENDPOINT;
    const deploymentName = azureOpenAIDeployment || process.env.AZURE_OPENAI_DEPLOYMENT_NAME;
    
    if (!apiKey || !endpoint || !deploymentName) {
      console.error('❌ Missing credentials');
      return res.status(500).json({ 
        error: 'Azure OpenAI not configured. Please configure credentials in Settings or set environment variables.' 
      });
    }

    console.log('✅ Credentials validated, creating OpenAI client...');

    const openai = new AzureOpenAI({
      apiKey,
      endpoint,
      apiVersion: '2024-02-15-preview',
    });

    console.log('✅ OpenAI client created');

    // Prepare context summary with aggregated statistics instead of full data
    const storyTypes = Array.from(new Set(context.stories.map(s => s.type)));
    const teams = Array.from(new Set(context.stories.map(s => s.assignmentGroup)));
    const sprints = Array.from(new Set(context.stories.map(s => s.sprint)));
    
    // Aggregate by team
    const teamStats = teams.map(team => {
      const teamStories = context.stories.filter(s => s.assignmentGroup === team);
      const teamEngineers = context.engineerMetrics.filter(e => e.assignmentGroup === team);
      return {
        team,
        stories: teamStories.length,
        storyPoints: teamStories.reduce((sum, s) => sum + (s.storyPoints || 0), 0),
        engineers: teamEngineers.length,
        avgContribution: teamEngineers.length > 0 
          ? (teamEngineers.reduce((sum, e) => sum + e.contributionScore, 0) / teamEngineers.length).toFixed(2)
          : 0
      };
    });

    // Top engineers
    const topEngineers = context.engineerMetrics
      .sort((a, b) => b.contributionScore - a.contributionScore)
      .slice(0, 10)
      .map(e => ({
        name: e.engineer,
        team: e.assignmentGroup,
        stories: e.storiesCompleted,
        points: e.storyPointsCompleted,
        defects: e.defectsFixed,
        score: e.contributionScore
      }));

    const contextSummary = `
You are a data analyst assistant helping analyze team performance data. You have access to the following aggregated data:

**Overview:**
- Total Stories: ${context.stories.length}
- Total Story Points: ${context.stories.reduce((sum, s) => sum + (s.storyPoints || 0), 0)}
- Total Defects: ${context.defects.length}
- Total Engineers: ${context.engineerMetrics.length}
- Story Types: ${storyTypes.join(', ')}
- Sprints: ${sprints.join(', ')}

**Team Statistics:**
${teamStats.map(t => `- ${t.team}: ${t.stories} stories, ${t.storyPoints} points, ${t.engineers} engineers, avg score: ${t.avgContribution}`).join('\n')}

**Top 10 Engineers by Contribution:**
${topEngineers.map((e, i) => `${i + 1}. ${e.name} (${e.team}): ${e.stories} stories, ${e.points} points, ${e.defects} defects fixed, score: ${e.score}`).join('\n')}

**Defect Summary:**
- Total Defects: ${context.defects.length}
- Severities: ${Array.from(new Set(context.defects.map(d => d.severity))).join(', ')}
- States: ${Array.from(new Set(context.defects.map(d => d.state))).join(', ')}

Use this aggregated data to answer questions. For detailed queries, provide insights based on these statistics.
`;

    const systemPrompt = `You are an expert data analyst specializing in agile team performance metrics. 
Analyze the provided data and answer questions with:
- Clear, actionable insights
- Specific numbers and metrics
- Comparisons and trends when relevant
- Markdown formatting for better readability
- Tables when comparing multiple items
- Bullet points for lists

Always be specific and cite actual data from the context. If you cannot answer based on the provided data, say so clearly.

You have access to the conversation history, so you can refer to previous questions and answers. Use this context to provide more relevant and connected responses.`;

    // Build messages array with conversation history
    const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
      { role: 'system', content: systemPrompt },
      { role: 'system', content: `Data Context:\n${contextSummary}` }
    ];

    // Add conversation history if available (excluding the welcome message)
    if (conversationHistory && conversationHistory.length > 0) {
      const relevantHistory = conversationHistory.filter(msg => 
        !msg.content.includes('Welcome to AI Data Insights')
      );
      messages.push(...relevantHistory);
    }

    // Add current question
    messages.push({ role: 'user', content: question });

    console.log('📨 Sending', messages.length, 'messages to OpenAI');

    const completion = await openai.chat.completions.create({
      model: deploymentName,
      messages,
      temperature: 0.7,
      max_tokens: 2000,
    });

    const answer = completion.choices[0]?.message?.content;
    if (!answer) {
      throw new Error('No response from Azure OpenAI');
    }

    res.json({ answer });

  } catch (error) {
    console.error('❌ Error in AI analysis:', error);
    if (error instanceof Error) {
      console.error('❌ Error message:', error.message);
      console.error('❌ Error stack:', error.stack);
    }
    res.status(500).json({ 
      error: 'Failed to generate AI analysis',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export { router as aiAnalysisRouter };
