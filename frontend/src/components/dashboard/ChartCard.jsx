const ChartCard = ({ title, children, height = 300 }) => {
  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">{title}</span>
      </div>
      <div style={{ height: `${height}px`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {children || (
          <div style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>📈</div>
            <p>Chart placeholder</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChartCard;