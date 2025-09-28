import React from 'react';

interface ConfigurationEditorProps {
  configText: string;
  configError: string;
  onConfigChange: (value: string) => void;
  onApplyConfig: () => void;
}

const ConfigurationEditor: React.FC<ConfigurationEditorProps> = ({
  configText,
  configError,
  onConfigChange,
  onApplyConfig,
}) => (
  <section className="bg-gray-800 p-6 rounded-lg shadow-lg border border-gray-700">
    <h2 className="text-2xl font-semibold mb-4 text-white border-b border-gray-600 pb-2">Application Configuration</h2>
    <p className="text-gray-400 mb-4">Edit the JSON below to reconfigure the application list. See the User Guide for details.</p>
    <textarea
      value={configText}
      onChange={(event) => onConfigChange(event.target.value)}
      className={`w-full h-48 bg-gray-900 font-mono text-sm p-3 rounded-md border ${
        configError ? 'border-red-500' : 'border-gray-600'
      } focus:ring-2 focus:ring-blue-500 focus:outline-none transition-colors`}
      aria-label="Application configuration JSON editor"
      aria-invalid={Boolean(configError)}
    />
    {configError && (
      <p className="text-red-400 text-sm mt-2" role="alert">
        {configError}
      </p>
    )}
    <div className="mt-4 flex justify-end">
      <button
        type="button"
        onClick={onApplyConfig}
        className="px-5 py-2 rounded bg-green-600 hover:bg-green-500 font-semibold transition-colors"
      >
        Apply Configuration
      </button>
    </div>
  </section>
);

export default ConfigurationEditor;
