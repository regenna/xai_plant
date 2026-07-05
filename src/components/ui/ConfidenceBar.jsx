// Hiển thị thanh phần trăm độ tin cậy với màu sắc theo mức

export default function ConfidenceBar({ value, showLabel = true, className = '' }) {
  // value: 0.0 → 1.0
  const pct = Math.round((value || 0) * 100);

  const colorClass = pct >= 80 ? 'conf-high' : pct >= 50 ? 'conf-mid' : 'conf-low';
  const label = pct >= 80 ? 'Chắc chắn' : pct >= 50 ? 'Có thể' : 'Không rõ';
  const badgeClass = pct >= 80 ? 'badge-green' : pct >= 50 ? 'badge-yellow' : 'badge-red';

  return (
    <div className={`conf-bar-wrap ${className}`}>
      {showLabel && (
        <div className="conf-bar-label">
          <span className="text-sm font-medium">Độ tin cậy</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className={`badge ${badgeClass}`}>{label}</span>
            <span className="text-sm font-semibold">{pct}%</span>
          </div>
        </div>
      )}
      <div className="conf-bar-track">
        <div
          className={`conf-bar-fill ${colorClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
