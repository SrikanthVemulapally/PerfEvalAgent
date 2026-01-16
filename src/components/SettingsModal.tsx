import { useState, useEffect } from 'react';
import { TEAM_NAME_MAP } from '../config/teamNames';
import DepartmentSettings from './DepartmentSettings';

interface AppSettings {
  azureOpenAIKey?: string;
  azureOpenAIEndpoint?: string;
  azureOpenAIDeployment?: string;
  teamNames?: Record<string, string>;
}

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  actualTeamNames?: string[]; // Actual team names from the data
}

export default function SettingsModal({ isOpen, onClose, actualTeamNames = [] }: SettingsModalProps) {
  const [settings, setSettings] = useState<AppSettings>({});
  const [saved, setSaved] = useState(false);
  const [activeTab, setActiveTab] = useState<'azure' | 'teams' | 'departments'>('azure');
  const [teamNames, setTeamNames] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen) {
      // Load settings from localStorage (only for UI settings, not data)
      const stored = localStorage.getItem('app_settings');
      let savedTeamNames: Record<string, string> = {};
      
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          setSettings(parsed);
          savedTeamNames = parsed.teamNames || {};
        } catch (e) {
          console.error('Failed to load settings:', e);
        }
      }
      
      // Create team names object from actual data
      const teamNamesObj: Record<string, string> = {};
      actualTeamNames.forEach(teamName => {
        // Use saved display name if exists, otherwise use original name or default from TEAM_NAME_MAP
        teamNamesObj[teamName] = savedTeamNames[teamName] || TEAM_NAME_MAP[teamName] || teamName;
      });
      
      setTeamNames(teamNamesObj);
      setSaved(false);
    }
  }, [isOpen, actualTeamNames]);

  if (!isOpen) return null;

  const handleSave = () => {
    // Save settings to localStorage (only for UI settings, not data)
    const updatedSettings = { ...settings, teamNames };
    localStorage.setItem('app_settings', JSON.stringify(updatedSettings));
    
    // Update the team names config dynamically
    Object.keys(teamNames).forEach(key => {
      (TEAM_NAME_MAP as any)[key] = teamNames[key];
    });
    
    setSaved(true);
    setTimeout(() => {
      onClose();
      setSaved(false);
    }, 1500);
  };

  const handleTeamNameChange = (originalName: string, displayName: string) => {
    setTeamNames(prev => ({ ...prev, [originalName]: displayName }));
  };

  const handleResetTeamNames = () => {
    setTeamNames({ ...TEAM_NAME_MAP });
  };

  const handleClose = () => {
    onClose();
    setSaved(false);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-6xl w-full h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Settings</h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 px-6">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('azure')}
              className={`${
                activeTab === 'azure'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors`}
            >
              Azure OpenAI
            </button>
            <button
              onClick={() => setActiveTab('teams')}
              className={`${
                activeTab === 'teams'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors`}
            >
              Team Names
            </button>
            <button
              onClick={() => setActiveTab('departments')}
              className={`${
                activeTab === 'departments'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors`}
            >
              Departments
            </button>
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 p-6 space-y-6 overflow-y-auto">
          {/* Azure OpenAI Tab */}
          {activeTab === 'azure' && (
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Azure OpenAI Configuration</h3>
            <p className="text-sm text-gray-600 mb-4">
              Configure Azure OpenAI credentials for the AI-powered release summary feature. These settings are stored locally in your browser.
            </p>

            <div className="space-y-4">
              {/* API Key */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  API Key
                </label>
                <input
                  type="password"
                  value={settings.azureOpenAIKey || ''}
                  onChange={(e) => setSettings({ ...settings, azureOpenAIKey: e.target.value })}
                  placeholder="Enter your Azure OpenAI API key"
                  className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 text-sm"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Found in Azure Portal → Your OpenAI Resource → Keys and Endpoint
                </p>
              </div>

              {/* Endpoint */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Endpoint URL
                </label>
                <input
                  type="text"
                  value={settings.azureOpenAIEndpoint || ''}
                  onChange={(e) => setSettings({ ...settings, azureOpenAIEndpoint: e.target.value })}
                  placeholder="https://your-resource-name.openai.azure.com"
                  className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 text-sm"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Example: https://my-openai.openai.azure.com
                </p>
              </div>

              {/* Deployment Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Deployment Name
                </label>
                <input
                  type="text"
                  value={settings.azureOpenAIDeployment || ''}
                  onChange={(e) => setSettings({ ...settings, azureOpenAIDeployment: e.target.value })}
                  placeholder="gpt-4-deployment"
                  className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 text-sm"
                />
                <p className="mt-1 text-xs text-gray-500">
                  The name of your deployed model in Azure OpenAI
                </p>
              </div>
            </div>

            {/* Info Box */}
            <div className="mt-6 bg-blue-50 border border-blue-200 rounded-md p-4">
              <div className="flex">
                <svg className="h-5 w-5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="ml-3">
                  <p className="text-sm text-blue-800">
                    <strong>Note:</strong> These credentials are stored locally in your browser and are never sent to our servers. 
                    They are only used when you generate release summaries.
                  </p>
                </div>
              </div>
            </div>
            </div>
          )}

          {/* Team Names Tab */}
          {activeTab === 'teams' && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Team Display Names</h3>
                <button
                  onClick={handleResetTeamNames}
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                >
                  Reset to Defaults
                </button>
              </div>
              <p className="text-sm text-gray-600 mb-4">
                Customize how team names appear throughout the application. Changes are applied immediately after saving.
              </p>

              <div className="space-y-3">
                {Object.entries(teamNames).map(([originalName, displayName]) => (
                  <div key={originalName} className="grid grid-cols-2 gap-4 items-center">
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">
                        Original Name
                      </label>
                      <div className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-md text-sm text-gray-700">
                        {originalName}
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">
                        Display Name
                      </label>
                      <input
                        type="text"
                        value={displayName}
                        onChange={(e) => handleTeamNameChange(originalName, e.target.value)}
                        className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 text-sm"
                        placeholder="Enter display name"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Info Box */}
              <div className="mt-6 bg-blue-50 border border-blue-200 rounded-md p-4">
                <div className="flex">
                  <svg className="h-5 w-5 text-blue-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div className="ml-3">
                    <p className="text-sm text-blue-800">
                      <strong>Note:</strong> Display names are used in all charts, filters, and tables. 
                      Hover over team names to see the original assignment group name.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Departments Tab */}
          {activeTab === 'departments' && (
            <div className="-m-6">
              <DepartmentSettings />
            </div>
          )}

          {/* Success Message */}
          {saved && (
            <div className="bg-green-50 border border-green-200 rounded-md p-4">
              <div className="flex">
                <svg className="h-5 w-5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="ml-3">
                  <p className="text-sm font-medium text-green-800">
                    Settings saved successfully!
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200 bg-gray-50">
          <button
            onClick={handleClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
          >
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
}
