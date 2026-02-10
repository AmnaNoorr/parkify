import { Link } from 'react-router-dom';

export default function DriverDashboard() {
  return (
    <div>
      <div className="page-header">
        <h1>Driver dashboard</h1>
      </div>
      <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
        Find parking, manage your reservations and sessions, and pay or appeal violations.
      </p>
      <div className="grid grid-2">
        <Link to="/map" className="card dashboard-card" style={{ borderColor: 'var(--primary)' }}>
          <h3>Find parking</h3>
          <p style={{ color: 'var(--text-muted)' }}>Live map: your location, nearby parking &amp; route</p>
        </Link>
        <Link to="/search" className="card dashboard-card">
          <h3>Search</h3>
          <p style={{ color: 'var(--text-muted)' }}>Search by location</p>
        </Link>
        <Link to="/reservations" className="card dashboard-card">
          <h3>My reservations</h3>
          <p style={{ color: 'var(--text-muted)' }}>View and manage your reservations</p>
        </Link>
        <Link to="/reservations/new" className="card dashboard-card">
          <h3>Book a space</h3>
          <p style={{ color: 'var(--text-muted)' }}>Create a new reservation</p>
        </Link>
        <Link to="/sessions" className="card dashboard-card">
          <h3>My sessions</h3>
          <p style={{ color: 'var(--text-muted)' }}>Parking sessions and history</p>
        </Link>
        <Link to="/violations" className="card dashboard-card">
          <h3>Violations</h3>
          <p style={{ color: 'var(--text-muted)' }}>View, pay or appeal fines</p>
        </Link>
      </div>
    </div>
  );
}
