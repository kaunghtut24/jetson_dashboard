import React from 'react';
import { ThermalResponse } from '../types';
import MetricCard, { MetricCardColor } from './MetricCard';

interface ThermalMonitorProps {
  thermalData: ThermalResponse | null;
}

const getThermalColor = (temperature: number): MetricCardColor => {
  if (temperature > 80) return 'red';
  if (temperature > 65) return 'yellow';
  return 'green';
};

const formatZoneName = (name: string) =>
  name
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());

export const ThermalMonitor: React.FC<ThermalMonitorProps> = ({ thermalData }) => {
  if (!thermalData?.thermal || Object.keys(thermalData.thermal).length === 0) {
    return null;
  }

  return (
    <div className="bg-gray-800 p-6 rounded-lg shadow-lg border border-gray-700">
      <h2 className="text-2xl font-semibold mb-6 text-white border-b border-gray-600 pb-2 flex items-center gap-2">
        🌡️ Thermal Monitor
        {thermalData.isJetson && <span className="text-green-400 text-sm">(Jetson)</span>}
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {Object.entries(thermalData.thermal).map(([zoneName, zone]) => (
          <MetricCard
            key={zoneName}
            title={formatZoneName(zoneName)}
            value={zone.temperature}
            unit="°C"
            icon="🌡️"
            color={getThermalColor(zone.temperature)}
          />
        ))}
      </div>

      <div className="mt-4 p-3 bg-gray-700 rounded-lg">
        <p className="text-sm text-gray-300">
          <strong>Thermal Guidelines:</strong>
          <span className="text-green-400 ml-2">{'<65°C Normal'}</span>
          <span className="text-yellow-400 ml-2">65-80°C Warm</span>
          <span className="text-red-400 ml-2">{'>80°C Hot'}</span>
        </p>
      </div>
    </div>
  );
};

export default ThermalMonitor;
