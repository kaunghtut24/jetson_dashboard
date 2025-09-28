import React from 'react';

export type MetricCardColor = 'blue' | 'green' | 'yellow' | 'red';

interface MetricCardProps {
  title: string;
  value: number | string;
  unit: string;
  percentage?: number;
  icon: string;
  color?: MetricCardColor;
}

const colorClasses: Record<MetricCardColor, string> = {
  blue: 'border-blue-500 bg-blue-500/10',
  green: 'border-green-500 bg-green-500/10',
  yellow: 'border-yellow-500 bg-yellow-500/10',
  red: 'border-red-500 bg-red-500/10',
};

export const MetricCard: React.FC<MetricCardProps> = ({ title, value, unit, percentage, icon, color = 'blue' }) => (
  <div className={`p-4 rounded-lg border ${colorClasses[color]} backdrop-blur-sm`}>
    <div className="flex items-center justify-between mb-2">
      <h3 className="text-sm font-medium text-gray-300">{title}</h3>
      <span className="text-lg">{icon}</span>
    </div>
    <div className="space-y-2">
      <div className="text-2xl font-bold text-white">
        {value} <span className="text-sm font-normal text-gray-400">{unit}</span>
      </div>
      {percentage !== undefined && (
        <div className="w-full bg-gray-700 rounded-full h-2">
          <div
            className={`h-2 rounded-full bg-${color}-500 transition-all duration-300`}
            style={{ width: `${Math.min(percentage, 100)}%` }}
          />
        </div>
      )}
      {percentage !== undefined && <div className="text-xs text-gray-400">{percentage}% used</div>}
    </div>
  </div>
);

export default MetricCard;
