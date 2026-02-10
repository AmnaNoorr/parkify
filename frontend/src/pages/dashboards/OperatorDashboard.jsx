import { Link } from 'react-router-dom';

export default function OperatorDashboard() {
  return (
    <div>
      <div className="page-header">
        <h1>Operator dashboard</h1>
      </div>
      <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
        Manage your facilities, spaces, and view analytics for your tenant.
      </p>
      <div className="grid grid-2">
        <Link to="/facilities" className="card dashboard-card">
          <h3>My facilities</h3>
          <p style={{ color: 'var(--text-muted)' }}>View and edit your parking facilities</p>
        </Link>
        <Link to="/analytics" className="card dashboard-card">
          <h3>Analytics</h3>
          <p style={{ color: 'var(--text-muted)' }}>Performance and revenue reports</p>
        </Link>
        <Link to="/map" className="card dashboard-card">
          <h3>Map</h3>
          <p style={{ color: 'var(--text-muted)' }}>View facility locations</p>
        </Link>
        <Link to="/reservations" className="card dashboard-card">
          <h3>Reservations</h3>
          <p style={{ color: 'var(--text-muted)' }}>Upcoming reservations</p>
        </Link>
        <Link to="/sessions" className="card dashboard-card">
          <h3>Sessions</h3>
          <p style={{ color: 'var(--text-muted)' }}>Active and past sessions</p>
        </Link>
        <Link to="/violations" className="card dashboard-card">
          <h3>Violations</h3>
          <p style={{ color: 'var(--text-muted)' }}>View violations in your area</p>
        </Link>
      </div>
    </div>
  );
}
