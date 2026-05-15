import ChartCard from '../../components/dashboard/ChartCard';
import RecentActivity from '../../components/dashboard/RecentActivity';

const SystemReports = () => {
  return (
    <div>
      <h2 style={{ marginBottom: '20px', fontSize: '22px' }}>System Reports</h2>

      <div className="grid grid-2">
        <ChartCard title="User Activity Report" />
        <ChartCard title="Task Completion Rate" />
      </div>

      <div className="grid grid-2" style={{ marginTop: '20px' }}>
        <ChartCard title="Department Performance" />
        <RecentActivity />
      </div>
    </div>
  );
};

export default SystemReports;