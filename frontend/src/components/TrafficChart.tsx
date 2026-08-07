import React from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export interface DataPoint {
  time: string;
  inCount: number;
  outCount: number;
  presentCount: number;
}

interface TrafficChartProps {
  data: DataPoint[];
}

export const TrafficChart: React.FC<TrafficChartProps> = ({ data }) => {
  return (
    <div className="glass-panel" style={{ padding: '1.25rem', width: '100%', height: '280px' }}>
      <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '1rem', color: 'var(--text-primary)' }}>
        即時人流量趨勢圖表
      </h3>
      <div style={{ width: '100%', height: '200px' }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="time" stroke="var(--text-secondary)" fontSize={12} />
            <YAxis stroke="var(--text-secondary)" fontSize={12} />
            <Tooltip
              contentStyle={{ background: '#131722', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
            />
            <Line type="monotone" dataKey="inCount" name="累計進入 (IN)" stroke="#10b981" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="outCount" name="累計離開 (OUT)" stroke="#f59e0b" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="presentCount" name="當前滯留" stroke="#00f2fe" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
