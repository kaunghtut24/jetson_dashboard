import React from 'react';
import { ScheduledTask } from '../types';

interface ScheduledTasksPanelProps {
  tasks: ScheduledTask[];
  onDelete: (taskId: number) => void;
}

const statusColors: Record<ScheduledTask['status'], string> = {
  pending: 'text-yellow-300',
  completed: 'text-green-300',
  failed: 'text-red-300',
  cancelled: 'text-gray-300',
  missed: 'text-orange-300',
};

const formatDateTime = (value: string) => new Date(value).toLocaleString();

export const ScheduledTasksPanel: React.FC<ScheduledTasksPanelProps> = ({ tasks, onDelete }) => (
  <section className="bg-gray-800 p-6 rounded-lg shadow-lg border border-gray-700">
    <h2 className="text-2xl font-semibold mb-4 text-white border-b border-gray-600 pb-2">Scheduled Tasks</h2>
    {tasks.length === 0 ? (
      <p className="text-gray-400">No tasks scheduled.</p>
    ) : (
      <ul className="space-y-3 max-h-[60vh] overflow-y-auto pr-2">
        {tasks.map((task) => (
          <li
            key={task.id}
            className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-gray-700 p-3 rounded-md gap-2"
          >
            <div className="flex-grow">
              <p className="font-bold text-white">{task.appName}</p>
              <p className="text-sm text-gray-300">
                <span className="font-semibold text-blue-400">Action:</span> {task.action.toUpperCase()}
              </p>
              <p className="text-sm text-gray-300">
                <span className="font-semibold text-blue-400">Time:</span> {formatDateTime(task.dateTime)}
              </p>
              <p className={`text-sm ${statusColors[task.status]}`}>
                Status: {task.status}
                {task.error && <span className="text-red-400 ml-1">({task.error})</span>}
              </p>
            </div>
            {task.status === 'pending' ? (
              <button
                type="button"
                onClick={() => onDelete(task.id)}
                className="px-3 py-1 text-sm font-semibold rounded bg-red-600 hover:bg-red-500 transition-colors self-end sm:self-center"
              >
                Cancel
              </button>
            ) : null}
          </li>
        ))}
      </ul>
    )}
  </section>
);

export default ScheduledTasksPanel;
