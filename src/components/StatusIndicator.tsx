import React from 'react';
import { ApplicationStatus } from '../types';

interface StatusIndicatorProps {
  status: ApplicationStatus;
}

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({ status }) => {
  const color = status === 'running' ? 'bg-green-500' : 'bg-red-500';
  const pulse = status === 'running' ? 'animate-pulse' : '';

  return <span role="presentation" className={`w-3 h-3 rounded-full ${color} ${pulse}`} />;
};
