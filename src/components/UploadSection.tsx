import { useState } from 'react';
import { parseStoriesFile, parseDefectsFile } from '../utils/fileParser';
import { Story, Defect } from '../types';

interface UploadSectionProps {
  onStoriesParsed: (stories: Story[]) => void;
  onDefectsParsed: (defects: Defect[]) => void;
  storiesCount: number;
  defectsCount: number;
}

export default function UploadSection({
  onStoriesParsed,
  onDefectsParsed,
  storiesCount,
  defectsCount,
}: UploadSectionProps) {
  const [storiesLoading, setStoriesLoading] = useState(false);
  const [defectsLoading, setDefectsLoading] = useState(false);
  const [storiesError, setStoriesError] = useState<string | null>(null);
  const [defectsError, setDefectsError] = useState<string | null>(null);

  const handleStoriesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setStoriesLoading(true);
    setStoriesError(null);

    try {
      const stories = await parseStoriesFile(file);
      onStoriesParsed(stories);
    } catch (error) {
      setStoriesError(error instanceof Error ? error.message : 'Failed to parse stories file');
    } finally {
      setStoriesLoading(false);
    }
  };

  const handleDefectsUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setDefectsLoading(true);
    setDefectsError(null);

    try {
      const defects = await parseDefectsFile(file);
      onDefectsParsed(defects);
    } catch (error) {
      setDefectsError(error instanceof Error ? error.message : 'Failed to parse defects file');
    } finally {
      setDefectsLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Step 1: Upload Data Files</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Stories Upload */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Stories File (CSV/XLSX)
          </label>
          <input
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleStoriesUpload}
            disabled={storiesLoading}
            className="block w-full text-sm text-gray-500
              file:mr-4 file:py-2 file:px-4
              file:rounded-md file:border-0
              file:text-sm file:font-semibold
              file:bg-blue-50 file:text-blue-700
              hover:file:bg-blue-100
              disabled:opacity-50 disabled:cursor-not-allowed"
          />
          {storiesLoading && (
            <p className="mt-2 text-sm text-blue-600">Loading...</p>
          )}
          {storiesError && (
            <p className="mt-2 text-sm text-red-600">{storiesError}</p>
          )}
          {storiesCount > 0 && !storiesError && (
            <p className="mt-2 text-sm text-green-600">
              ✅ {storiesCount} stories loaded
            </p>
          )}
        </div>

        {/* Defects Upload */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Defects File (CSV/XLSX)
          </label>
          <input
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleDefectsUpload}
            disabled={defectsLoading}
            className="block w-full text-sm text-gray-500
              file:mr-4 file:py-2 file:px-4
              file:rounded-md file:border-0
              file:text-sm file:font-semibold
              file:bg-blue-50 file:text-blue-700
              hover:file:bg-blue-100
              disabled:opacity-50 disabled:cursor-not-allowed"
          />
          {defectsLoading && (
            <p className="mt-2 text-sm text-blue-600">Loading...</p>
          )}
          {defectsError && (
            <p className="mt-2 text-sm text-red-600">{defectsError}</p>
          )}
          {defectsCount > 0 && !defectsError && (
            <p className="mt-2 text-sm text-green-600">
              ✅ {defectsCount} defects loaded
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
