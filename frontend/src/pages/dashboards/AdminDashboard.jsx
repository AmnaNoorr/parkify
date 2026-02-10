import { Link } from 'react-router-dom';

export default function AdminDashboard() {
  return (
    <div>
      <div className="page-header">
        <h1>Admin dashboard</h1>
      </div>
      <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
        Full system access: facilities, spaces, violations, and city-wide analytics.
      </p>
      <div className="grid grid-2">
        <Link to="/facilities" className="card dashboard-card">
          <h3>Facilities</h3>
          <p style={{ color: 'var(--text-muted)' }}>Manage all parking facilities and spaces</p>
        </Link>
        <Link to="/analytics" className="card dashboard-card">
          <h3>Analytics</h3>
          <p style={{ color: 'var(--text-muted)' }}>City-wide dashboard and reports</p>
        </Link>
        <Link to="/violations" className="card dashboard-card">
          <h3>Violations</h3>
          <p style={{ color: 'var(--text-muted)' }}>View violations and stats</p>
        </Link>
        <Link to="/map" className="card dashboard-card">
          <h3>Map</h3>
          <p style={{ color: 'var(--text-muted)' }}>View parking network</p>
        </Link>
        <Link to="/reservations" className="card dashboard-card">
          <h3>Reservations</h3>
          <p style={{ color: 'var(--text-muted)' }}>View reservations</p>
        </Link>
        <Link to="/sessions" className="card dashboard-card">
          <h3>Sessions</h3>
          <p style={{ color: 'var(--text-muted)' }}>View parking sessions</p>
        </Link>
      </div>
    </div>
  );
}
