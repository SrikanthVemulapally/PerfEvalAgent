import { useState, useRef, useEffect } from 'react';
import { Story, Defect, EngineerMetrics } from '../types';
import { marked } from 'marked';

interface AIAnalysisProps {
  stories: Story[];
  defects: Defect[];
  engineerMetrics: EngineerMetrics[];
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

// Configure marked options for better rendering
marked.setOptions({
  breaks: true,
  gfm: true, // GitHub Flavored Markdown
});

// Markdown renderer component using marked
const MarkdownContent = ({ content }: { content: string }) => {
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!contentRef.current) return;

    // Add copy buttons to tables and code blocks
    const tables = contentRef.current.querySelectorAll('table');
    const codeBlocks = contentRef.current.querySelectorAll('pre');

    tables.forEach((table) => {
      if (table.parentElement?.querySelector('.copy-button')) return;

      const wrapper = document.createElement('div');
      wrapper.className = 'relative';
      table.parentNode?.insertBefore(wrapper, table);
      wrapper.appendChild(table);

      const button = document.createElement('button');
      button.className = 'copy-button absolute top-2 right-2 bg-white hover:bg-gray-100 border border-gray-300 text-gray-700 px-3 py-1 rounded text-sm font-medium shadow-sm transition-colors flex items-center gap-1';
      button.innerHTML = `
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"></path>
        </svg>
        Copy
      `;
      button.onclick = () => {
        const text = Array.from(table.querySelectorAll('tr'))
          .map(row => Array.from(row.querySelectorAll('th, td'))
            .map(cell => cell.textContent?.trim())
            .join('\t'))
          .join('\n');
        navigator.clipboard.writeText(text);
        button.innerHTML = `
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
          </svg>
          Copied!
        `;
        setTimeout(() => {
          button.innerHTML = `
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"></path>
            </svg>
            Copy
          `;
        }, 2000);
      };
      wrapper.appendChild(button);
    });

    codeBlocks.forEach((pre) => {
      if (pre.querySelector('.copy-button')) return;

      const button = document.createElement('button');
      button.className = 'copy-button absolute top-2 right-2 bg-gray-700 hover:bg-gray-600 text-white px-3 py-1 rounded text-sm font-medium transition-colors flex items-center gap-1';
      button.innerHTML = `
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"></path>
        </svg>
        Copy
      `;
      button.onclick = () => {
        const code = pre.querySelector('code');
        if (code) {
          navigator.clipboard.writeText(code.textContent || '');
          button.innerHTML = `
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
            </svg>
            Copied!
          `;
          setTimeout(() => {
            button.innerHTML = `
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"></path>
              </svg>
              Copy
            `;
          }, 2000);
        }
      };
      pre.style.position = 'relative';
      pre.appendChild(button);
    });
  }, [content]);

  const htmlContent = marked(content) as string;
  
  return (
    <div 
      ref={contentRef}
      className="markdown-content"
      dangerouslySetInnerHTML={{ __html: htmlContent }}
    />
  );
};

export default function AIAnalysis({ stories, defects, engineerMetrics }: AIAnalysisProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: `# Welcome to AI Data Insights! 🤖

I'm your AI assistant for analyzing your team's performance data. I have access to:

- **${stories.length} stories** across multiple teams and sprints
- **${defects.length} defects** and their resolution data
- **${engineerMetrics.length} engineers'** performance metrics

## What can I help you with?

You can ask me questions like:
- "What are the top performing teams?"
- "Show me engineers with the highest contribution scores"
- "Which sprint had the most story points completed?"
- "Analyze defect trends by team"
- "Compare team performance across sprints"
- "Who are the top 5 contributors?"

Just type your question below and I'll analyze the data for you! 📊`,
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      // Prepare context data
      const contextData = {
        stories: stories.map(s => ({
          id: s.id,
          title: s.title,
          type: s.type,
          epic: s.epic,
          assignee: s.assignee,
          assignmentGroup: s.assignmentGroup,
          storyPoints: s.storyPoints,
          state: s.state,
          sprint: s.sprint,
          targetVersion: s.targetVersion,
        })),
        defects: defects.map(d => ({
          id: d.id,
          title: d.title,
          severity: d.severity,
          state: d.state,
          assignee: d.assignee,
          assignmentGroup: d.assignmentGroup,
          priority: d.priority,
        })),
        engineerMetrics: engineerMetrics.map(e => ({
          engineer: e.engineer,
          assignmentGroup: e.assignmentGroup,
          storiesCompleted: e.storiesCompleted,
          storyPointsCompleted: e.storyPointsCompleted,
          defectsFixed: e.defectsFixed,
          contributionScore: e.contributionScore,
        })),
      };

      // Load Azure OpenAI settings
      const stored = localStorage.getItem('app_settings');
      console.log('🔍 Raw stored settings:', stored);
      const settings = stored ? JSON.parse(stored) : {};
      console.log('🔍 Parsed settings:', settings);
      console.log('🔍 Has API Key:', !!settings.azureOpenAIKey);
      console.log('🔍 Has Endpoint:', !!settings.azureOpenAIEndpoint);
      console.log('🔍 Has Deployment:', !!settings.azureOpenAIDeployment);

      // Check if settings are configured
      if (!settings.azureOpenAIKey || !settings.azureOpenAIEndpoint || !settings.azureOpenAIDeployment) {
        const missing = [];
        if (!settings.azureOpenAIKey) missing.push('API Key');
        if (!settings.azureOpenAIEndpoint) missing.push('Endpoint URL');
        if (!settings.azureOpenAIDeployment) missing.push('Deployment Name');
        
        throw new Error(`Azure OpenAI credentials incomplete. Missing: ${missing.join(', ')}. Please configure them in Settings (⚙️ icon in top right) and click "Save Settings".`);
      }

      // Prepare conversation history (last 5 exchanges for context)
      const conversationHistory = messages
        .slice(-10) // Last 10 messages (5 exchanges)
        .map(m => ({
          role: m.role,
          content: m.content
        }));

      const response = await fetch('/api/ai-analysis', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          question: input,
          context: contextData,
          conversationHistory,
          azureOpenAIKey: settings.azureOpenAIKey,
          azureOpenAIEndpoint: settings.azureOpenAIEndpoint,
          azureOpenAIDeployment: settings.azureOpenAIDeployment,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to get AI response');
      }

      const data = await response.json();

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.answer,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `❌ **Error**: ${error instanceof Error ? error.message : 'Failed to get AI response'}\n\nPlease make sure Azure OpenAI is configured in Settings.`,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleClearChat = () => {
    setMessages([
      {
        id: Date.now().toString(),
        role: 'assistant',
        content: `# Welcome to AI Data Insights! 🤖

I'm your AI assistant for analyzing your team's performance data. I have access to:

- **${stories.length} stories** across multiple teams and sprints
- **${defects.length} defects** and their resolution data
- **${engineerMetrics.length} engineers'** performance metrics

## What can I help you with?

You can ask me questions like:
- "What are the top performing teams?"
- "Show me engineers with the highest contribution scores"
- "Which sprint had the most story points completed?"
- "Analyze defect trends by team"
- "Compare team performance across sprints"
- "Who are the top 5 contributors?"

Just type your question below and I'll analyze the data for you! 📊`,
        timestamp: new Date(),
      }
    ]);
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Compact Header */}
      <div className="border-b border-gray-200 px-6 py-3 bg-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">🤖</span>
            <div>
              <h1 className="text-sm font-semibold text-gray-900">AI Data Insights</h1>
              <p className="text-xs text-gray-500">Analyzing {stories.length} stories, {defects.length} defects, {engineerMetrics.length} engineers</p>
            </div>
          </div>
          <button
            onClick={handleClearChat}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Clear
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-4">
        <div className="space-y-2">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-full rounded-lg px-3 py-2 ${
                  message.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-50 border border-gray-200'
                }`}
              >
                {message.role === 'assistant' ? (
                  <MarkdownContent content={message.content} />
                ) : (
                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                )}
                <p
                  className={`text-xs mt-1 ${
                    message.role === 'user' ? 'text-blue-100' : 'text-gray-400'
                  }`}
                >
                  {message.timestamp.toLocaleTimeString()}
                </p>
              </div>
            </div>
          ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-white border border-gray-200 rounded-lg px-4 py-3 shadow-sm">
              <div className="flex items-center gap-2">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
                <span className="text-sm text-gray-500">Analyzing data...</span>
              </div>
            </div>
          </div>
        )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Compact Input */}
      <div className="bg-white border-t border-gray-200 px-6 py-3">
        <div className="flex gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask a question about your data... (Press Enter to send, Shift+Enter for new line)"
              className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              rows={1}
              disabled={loading}
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || loading}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors text-sm font-medium flex items-center gap-1.5"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
              Send
            </button>
        </div>
        <p className="text-xs text-gray-500 mt-1.5">
          💡 Tip: Ask specific questions about teams, engineers, sprints, or performance metrics
        </p>
      </div>
    </div>
  );
}
