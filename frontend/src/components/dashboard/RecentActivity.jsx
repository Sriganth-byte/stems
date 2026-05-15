const RecentActivity = ({ activities = [] }) => {
  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">Recent Activity</span>
      </div>
      {activities.length === 0 ? (
        <div className="empty-state">
          <p>No recent activity</p>
        </div>
      ) : (
        <div>
          {activities.map((activity, index) => (
            <div key={index} style={{
              padding: '12px 0',
              borderBottom: index < activities.length - 1 ? '1px solid var(--border-color)' : 'none'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                <span style={{ fontWeight: 500, fontSize: '14px' }}>{activity.title}</span>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{activity.time}</span>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{activity.description}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default RecentActivity;