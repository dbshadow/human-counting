import React from 'react';
import { Activity } from 'lucide-react';

export interface CrossingEvent {
  timestamp: string;
  trackId: number;
  direction: 'IN' | 'OUT';
}

interface EventLogsProps {
  events: CrossingEvent[];
}

export const EventLogs: React.FC<EventLogsProps> = ({ events }) => {
  return (
    <div className="glass-panel" style={{ padding: '1.25rem', height: '320px', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '0.75rem' }}>
        <Activity size={18} color="var(--accent-cyan)" />
        <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>即時跨線動態 Log</h3>
      </div>
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem', paddingRight: '4px' }}>
        {events.length === 0 ? (
          <div style={{ color: 'var(--text-secondary)', fontSize: '13px', textAlign: 'center', marginTop: '2rem' }}>
            尚無穿越紀錄
          </div>
        ) : (
          events.slice(-15).reverse().map((ev, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '8px 12px',
                borderRadius: '6px',
                background: 'rgba(255, 255, 255, 0.03)',
                borderLeft: ev.direction === 'IN' ? '4px solid #10b981' : '4px solid #f59e0b',
                fontSize: '13px'
              }}
            >
              <div>
                <span style={{ fontWeight: 600, marginRight: '8px' }}>ID #{ev.trackId}</span>
                <span style={{
                  padding: '2px 6px',
                  borderRadius: '4px',
                  fontSize: '11px',
                  fontWeight: 700,
                  background: ev.direction === 'IN' ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)',
                  color: ev.direction === 'IN' ? '#10b981' : '#f59e0b'
                }}>
                  {ev.direction}
                </span>
              </div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>{ev.timestamp}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
