import { Link } from 'react-router-dom';

export default function SupervisorDashboard() {
  return (
    <div className="dashboard-page">
      <div className="page-header">
        <h1>Supervisor Panel</h1>
      </div>
      <p className="dashboard-subtitle">
        Verify violations, manage appeals, and view enforcement analytics.
      </p>
      <div className="dashboard-grid">
        <Link to="/violations" className="dashboard-card">
          <h3>Violations</h3>
          <p>Verification queue and history</p>
        </Link>
        <Link to="/violations/stats" className="dashboard-card">
          <h3>Stats</h3>
          <p>Violation and enforcement stats</p>
        </Link>
        <Link to="/reservations" className="dashboard-card">
          <h3>Reservations</h3>
          <p>View all reservations</p>
        </Link>
        <Link to="/sessions" className="dashboard-card">
          <h3>Sessions</h3>
          <p>View parking sessions</p>
        </Link>
        <Link to="/map" className="dashboard-card">
          <h3>Map</h3>
          <p>Patrol map</p>
        </Link>
        <Link to="/profile" className="dashboard-card">
          <h3>Profile</h3>
          <p>Your account</p>
        </Link>
      </div>
    </div>
  );
}
