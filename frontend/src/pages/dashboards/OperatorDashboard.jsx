import { Link } from 'react-router-dom';

export default function OperatorDashboard() {
  return (
    <div className="dashboard-page">
      <div className="page-header">
        <h1>Operator Panel</h1>
      </div>
      <p className="dashboard-subtitle">
        Manage your facilities, spaces, and view analytics for your tenant.
      </p>
      <div className="dashboard-grid">
        <Link to="/facilities" className="dashboard-card">
          <h3>My facilities</h3>
          <p>View and edit your parking facilities</p>
        </Link>
        <Link to="/analytics" className="dashboard-card">
          <h3>Analytics</h3>
          <p>Performance and revenue reports</p>
        </Link>
        <Link to="/map" className="dashboard-card">
          <h3>Map</h3>
          <p>View facility locations</p>
        </Link>
        <Link to="/reservations" className="dashboard-card">
          <h3>Reservations</h3>
          <p>Upcoming reservations</p>
        </Link>
        <Link to="/sessions" className="dashboard-card">
          <h3>Sessions</h3>
          <p>Active and past sessions</p>
        </Link>
        <Link to="/violations" className="dashboard-card">
          <h3>Violations</h3>
          <p>View violations in your area</p>
        </Link>
      </div>
    </div>
  );
}
