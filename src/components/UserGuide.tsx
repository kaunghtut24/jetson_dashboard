import React, { useState } from 'react';

const UserGuide: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <section className="bg-gray-800 rounded-lg shadow-lg border border-gray-700">
      <button
        type="button"
        className="w-full flex justify-between items-center text-left p-6"
        onClick={() => setIsOpen((value) => !value)}
        aria-expanded={isOpen}
        aria-controls="user-guide-content"
      >
        <h2 className="text-2xl font-semibold text-white">User Guide</h2>
        <span
          className="text-2xl text-blue-400 transform transition-transform duration-300"
          style={{ transform: isOpen ? 'rotate(45deg)' : 'rotate(0deg)' }}
        >
          +
        </span>
      </button>
      {isOpen && (
        <div id="user-guide-content" className="px-6 pb-6 border-t border-gray-600 text-gray-300 space-y-4">
          <p className="mt-4">
            This panel allows you to dynamically configure the applications managed by the dashboard.
          </p>
          <div>
            <h3 className="font-semibold text-lg text-white mb-2">How to Use</h3>
            <ol className="list-decimal list-inside space-y-1 pl-2">
              <li>Modify the JSON in the <strong>Application Configuration</strong> text area.</li>
              <li>Ensure your structure follows the required format.</li>
              <li>Click the <strong>Apply Configuration</strong> button to update the applications list.</li>
            </ol>
          </div>
          <div>
            <h3 className="font-semibold text-lg text-white mb-2">JSON Format</h3>
            <p>
              The configuration must be a JSON array <code>[]</code> where each element is an object <code>&#123;&#125;</code> representing an
              application. Each object must contain:
            </p>
            <ul className="list-disc list-inside space-y-1 mt-2 pl-2">
              <li>
                <code className="bg-gray-700 px-1 rounded-sm text-white">id</code>: A unique number.
              </li>
              <li>
                <code className="bg-gray-700 px-1 rounded-sm text-white">name</code>: A string for the application&apos;s name.
              </li>
              <li>
                <code className="bg-gray-700 px-1 rounded-sm text-white">status</code>: Either{' '}
                <code className="bg-gray-700 p-1 rounded">&quot;running&quot;</code> or{' '}
                <code className="bg-gray-700 p-1 rounded">&quot;stopped&quot;</code>.
              </li>
            </ul>
          </div>
          <div>
            <h3 className="font-semibold text-lg text-white mb-2">Example</h3>
            <pre className="bg-gray-900 p-3 rounded-md text-sm whitespace-pre-wrap">
{`[
  {
    "id": 1,
    "name": "Inference Server",
    "status": "stopped"
  },
  {
    "id": 99,
    "name": "New Custom App",
    "status": "stopped"
  }
]`}
            </pre>
          </div>
        </div>
      )}
    </section>
  );
};

export default UserGuide;
