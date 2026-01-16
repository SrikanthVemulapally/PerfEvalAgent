import { useState } from 'react';
import { parseStoriesFile, parseDefectsFile } from '../utils/fileParser';
import { Story, Defect } from '../types';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportComplete: (stories: Story[], defects: Defect[]) => void;
}

export default function ImportModal({ isOpen, onClose, onImportComplete }: ImportModalProps) {
  const [storiesFile, setStoriesFile] = useState<File | null>(null);
  const [defectsFile, setDefectsFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [storiesCount, setStoriesCount] = useState(0);
  const [defectsCount, setDefectsCount] = useState(0);
  const [duplicatesInfo, setDuplicatesInfo] = useState<{ stories: number; defects: number } | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  if (!isOpen) return null;

  const handleStoriesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setStoriesFile(file);
      setStoriesCount(0);
      setError(null);
    }
  };

  const handleDefectsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setDefectsFile(file);
      setDefectsCount(0);
      setError(null);
    }
  };

  const handleImport = async () => {
    if (!storiesFile || !defectsFile) {
      setError('Please select both Stories and Defects files');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const stories = await parseStoriesFile(storiesFile);
      const defects = await parseDefectsFile(defectsFile);

      if (stories.length === 0) {
        throw new Error('No valid stories found in the file');
      }
      if (defects.length === 0) {
        throw new Error('No valid defects found in the file');
      }

      // Send to backend database
      const response = await fetch('/api/data/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ stories, defects }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to import data');
      }

      const result = await response.json();

      setStoriesCount(result.imported?.stories || stories.length);
      setDefectsCount(result.imported?.defects || defects.length);
      setDuplicatesInfo({
        stories: result.skipped?.stories || 0,
        defects: result.skipped?.defects || 0,
      });

      // Notify parent component
      onImportComplete(stories, defects);

      // Close modal after short delay
      setTimeout(() => {
        onClose();
        resetForm();
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to import files');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setStoriesFile(null);
    setDefectsFile(null);
    setStoriesCount(0);
    setDefectsCount(0);
    setDuplicatesInfo(null);
    setError(null);
  };

  const handleClose = () => {
    if (!loading) {
      onClose();
      resetForm();
    }
  };

  const handleClearData = async () => {
    try {
      // Save settings before clearing
      const settings = localStorage.getItem('app_settings');
      const perfEvalSettings = localStorage.getItem('perf_eval_settings');
      
      // Clear ALL localStorage data
      localStorage.clear();
      
      // Restore settings
      if (settings) {
        localStorage.setItem('app_settings', settings);
      }
      if (perfEvalSettings) {
        localStorage.setItem('perf_eval_settings', perfEvalSettings);
      }
      
      // Clear data from backend database
      try {
        await fetch('/api/data/clear', { method: 'DELETE' });
      } catch (err) {
        console.error('Failed to clear backend data:', err);
      }
      
      // Notify parent to clear state
      onImportComplete([], []);
      
      setShowClearConfirm(false);
      setStoriesCount(0);
      setDefectsCount(0);
      setError(null);
      
      // Show success message briefly
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err) {
      console.error('Error clearing data:', err);
      setError('Failed to clear all data');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Import Data Files</h2>
        </div>

        {/* Content */}
        <div className="px-6 py-4">
          <p className="text-sm text-gray-600 mb-4">
            Upload your Stories and Defects files to analyze team performance. Data will be stored locally in your browser.
          </p>
          
          {/* Filter Info */}
          <div className="mb-6 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-start gap-2">
              <svg className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div className="text-sm text-blue-800">
                <strong>Note:</strong> Only <strong>completed stories</strong> (Complete/Closed/Resolved) and <strong>fixed defects</strong> (Fixed/Complete/Closed/Resolved) will be imported for accurate performance analysis.
              </div>
            </div>
          </div>

          {/* Stories File */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Stories File (CSV/XLSX) *
            </label>
            <input
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleStoriesChange}
              disabled={loading}
              className="block w-full text-sm text-gray-500
                file:mr-4 file:py-2 file:px-4
                file:rounded-md file:border-0
                file:text-sm file:font-semibold
                file:bg-blue-50 file:text-blue-700
                hover:file:bg-blue-100
                disabled:opacity-50 disabled:cursor-not-allowed"
            />
            {storiesFile && (
              <p className="mt-2 text-sm text-gray-600">
                Selected: {storiesFile.name}
              </p>
            )}
          </div>

          {/* Defects File */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Defects File (CSV/XLSX) *
            </label>
            <input
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleDefectsChange}
              disabled={loading}
              className="block w-full text-sm text-gray-500
                file:mr-4 file:py-2 file:px-4
                file:rounded-md file:border-0
                file:text-sm file:font-semibold
                file:bg-blue-50 file:text-blue-700
                hover:file:bg-blue-100
                disabled:opacity-50 disabled:cursor-not-allowed"
            />
            {defectsFile && (
              <p className="mt-2 text-sm text-gray-600">
                Selected: {defectsFile.name}
              </p>
            )}
          </div>

          {/* Success Message */}
          {storiesCount > 0 && defectsCount > 0 && (
            <div className="bg-green-50 border border-green-200 rounded-md p-4">
              <div className="flex">
                <svg className="h-5 w-5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="ml-3">
                  <p className="text-sm font-medium text-green-800">
                    Import successful!
                  </p>
                  <p className="text-sm text-green-700 mt-1">
                    Imported {storiesCount} stories and {defectsCount} defects
                  </p>
                  {duplicatesInfo && (duplicatesInfo.stories > 0 || duplicatesInfo.defects > 0) && (
                    <p className="text-xs text-green-600 mt-1">
                      Skipped {duplicatesInfo.stories + duplicatesInfo.defects} duplicates
                      ({duplicatesInfo.stories} stories, {duplicatesInfo.defects} defects)
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-md p-4">
              <div className="flex">
                <svg className="h-5 w-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="ml-3">
                  <p className="text-sm font-medium text-red-800">{error}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-gray-200 bg-gray-50">
          <button
            onClick={() => setShowClearConfirm(true)}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-md hover:bg-red-100 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Clear All Data
          </button>
          <div className="flex items-center gap-3">
          <button
            onClick={handleClose}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleImport}
            disabled={loading || !storiesFile || !defectsFile}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Importing...' : 'Import Data'}
          </button>
          </div>
        </div>

        {/* Clear Confirmation Dialog */}
        {showClearConfirm && (
          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center rounded-lg">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 p-6">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  <svg className="w-12 h-12 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    Clear All Data?
                  </h3>
                  <p className="text-sm text-gray-600 mb-4">
                    This will permanently delete all imported stories, defects, and generated summaries from your browser. This action cannot be undone.
                  </p>
                  <div className="flex gap-3 justify-end">
                    <button
                      onClick={() => setShowClearConfirm(false)}
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleClearData}
                      className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700"
                    >
                      Yes, Clear All Data
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
