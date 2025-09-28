import React, { useEffect, useState } from 'react';
import { Application } from '../types';
import { ScheduleTaskPayload } from '../api';

interface ScheduleTaskModalProps {
  app: Application | null;
  isOpen: boolean;
  onClose: () => void;
  onSchedule: (payload: ScheduleTaskPayload) => void;
}

export const ScheduleTaskModal: React.FC<ScheduleTaskModalProps> = ({ app, isOpen, onClose, onSchedule }) => {
  const [action, setAction] = useState<ScheduleTaskPayload['action']>('start');
  const [dateTime, setDateTime] = useState('');

  useEffect(() => {
    if (isOpen) {
      const now = new Date();
      now.setMinutes(now.getMinutes() + 5);
      now.setSeconds(0, 0);
      setDateTime(now.toISOString().slice(0, 16));
      setAction('start');
    }
  }, [isOpen]);

  if (!isOpen || !app) {
    return null;
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!dateTime) {
      return;
    }

    onSchedule({
      appId: app.id,
      appName: app.name,
      action,
      dateTime,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 transition-opacity" aria-modal="true" role="dialog">
      <div className="bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-md m-4 border border-gray-700">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-white">
            Schedule for <span className="text-blue-400">{app.name}</span>
          </h2>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-white text-2xl leading-none">
            &times;
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="action" className="block text-sm font-medium text-gray-300 mb-1">
              Action
            </label>
            <select
              id="action"
              value={action}
              onChange={(event) => setAction(event.target.value as ScheduleTaskPayload['action'])}
              className="w-full bg-gray-700 text-white p-2 rounded border border-gray-600 focus:ring-2 focus:ring-blue-500 focus:outline-none"
            >
              <option value="start">Start</option>
              <option value="stop">Stop</option>
            </select>
          </div>
          <div>
            <label htmlFor="datetime" className="block text-sm font-medium text-gray-300 mb-1">
              Date and Time
            </label>
            <input
              type="datetime-local"
              id="datetime"
              value={dateTime}
              onChange={(event) => setDateTime(event.target.value)}
              className="w-full bg-gray-700 text-white p-2 rounded border border-gray-600 focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded bg-gray-600 hover:bg-gray-500 transition-colors"
            >
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded bg-blue-600 hover:bg-blue-500 font-semibold transition-colors">
              Confirm Schedule
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ScheduleTaskModal;
