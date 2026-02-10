import { Link } from 'react-router-dom';

export default function OfficerDashboard() {
  return (
    <div>
      <div className="page-header">
        <h1>Enforcement officer dashboard</h1>
      </div>
      <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
        Report violations, update statuses, and view hotspots and repeat offenders.
      </p>
      <div className="grid grid-2">
        <Link to="/violations/report" className="card dashboard-card" style={{ borderColor: 'var(--primary)' }}>
          <h3>Report violation</h3>
          <p style={{ color: 'var(--text-muted)' }}>Record a new parking violation</p>
        </Link>
        <Link to="/violations" className="card dashboard-card">
          <h3>Violations</h3>
          <p style={{ color: 'var(--text-muted)' }}>List and manage violations</p>
        </Link>
        <Link to="/violations/stats" className="card dashboard-card">
          <h3>Stats &amp; hotspots</h3>
          <p style={{ color: 'var(--text-muted)' }}>Violation stats and repeat offenders</p>
        </Link>
        <Link to="/map" className="card dashboard-card">
          <h3>Map</h3>
          <p style={{ color: 'var(--text-muted)' }}>View areas</p>
        </Link>
      </div>
    </div>
  );
}
