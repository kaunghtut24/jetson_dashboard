import React from 'react';
import { Application, TaskAction } from '../types';
import { StatusIndicator } from './StatusIndicator';

interface ApplicationControlProps {
  applications: Application[];
  onControl: (appId: number, action: TaskAction) => void;
  onSchedule: (app: Application) => void;
}

const ApplicationControl: React.FC<ApplicationControlProps> = ({ applications, onControl, onSchedule }) => (
  <section className="bg-gray-800 p-6 rounded-lg shadow-lg border border-gray-700">
    <h2 className="text-2xl font-semibold mb-4 text-white border-b border-gray-600 pb-2">Applications</h2>
    <ul className="space-y-4">
      {applications.map((app) => (
        <li
          key={app.id}
          className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-gray-700 p-4 rounded-md"
        >
          <div className="flex items-center gap-3 mb-3 sm:mb-0">
            <StatusIndicator status={app.status} />
            <span className="font-medium text-lg">{app.name}</span>
            {app.url && (
              <a
                href={app.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-400 hover:text-blue-300 text-sm"
              >
                🔗 {app.url}
              </a>
            )}
          </div>
          <div className="flex gap-2 self-end sm:self-center">
            <button
              type="button"
              onClick={() => onControl(app.id, 'start')}
              disabled={app.status === 'running'}
              className="px-4 py-1.5 text-sm font-semibold rounded bg-green-600 hover:bg-green-500 disabled:bg-gray-500 disabled:cursor-not-allowed transition-colors"
            >
              Start
            </button>
            <button
              type="button"
              onClick={() => onControl(app.id, 'stop')}
              disabled={app.status === 'stopped'}
              className="px-4 py-1.5 text-sm font-semibold rounded bg-red-600 hover:bg-red-500 disabled:bg-gray-500 disabled:cursor-not-allowed transition-colors"
            >
              Stop
            </button>
            <button
              type="button"
              onClick={() => onSchedule(app)}
              className="px-4 py-1.5 text-sm font-semibold rounded bg-blue-600 hover:bg-blue-500 transition-colors"
            >
              Schedule
            </button>
          </div>
        </li>
      ))}
    </ul>
  </section>
);

export default ApplicationControl;
