import React from 'react';
import { Users, LogIn, LogOut } from 'lucide-react';

interface MetricsCardsProps {
  inCount: number;
  outCount: number;
  presentCount: number;
}

export const MetricsCards: React.FC<MetricsCardsProps> = ({
  inCount,
  outCount,
  presentCount
}) => {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', width: '100%' }}>
      <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <div style={{ padding: '0.75rem', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.15)', color: '#10b981' }}>
          <LogIn size={28} />
        </div>
        <div>
          <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>累計進入 (IN)</div>
          <div style={{ fontSize: '24px', fontWeight: 700, color: '#10b981' }}>{inCount}</div>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <div style={{ padding: '0.75rem', borderRadius: '10px', background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b' }}>
          <LogOut size={28} />
        </div>
        <div>
          <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>累計離開 (OUT)</div>
          <div style={{ fontSize: '24px', fontWeight: 700, color: '#f59e0b' }}>{outCount}</div>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <div style={{ padding: '0.75rem', borderRadius: '10px', background: 'rgba(0, 242, 254, 0.15)', color: '#00f2fe' }}>
          <Users size={28} />
        </div>
        <div>
          <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>當前滯留 (Present)</div>
          <div style={{ fontSize: '24px', fontWeight: 700, color: '#00f2fe' }}>{presentCount}</div>
        </div>
      </div>
    </div>
  );
};
