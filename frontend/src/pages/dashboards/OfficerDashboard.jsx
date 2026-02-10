import { Link } from 'react-router-dom';

export default function OfficerDashboard() {
  return (
    <div className="dashboard-page">
      <div className="page-header">
        <h1>Enforcement Officer Panel</h1>
      </div>
      <p className="dashboard-subtitle">
        Report violations, update statuses, and view hotspots and repeat offenders.
      </p>
      <div className="dashboard-grid">
        <Link to="/violations/report" className="dashboard-card">
          <h3>Report violation</h3>
          <p>Record a new parking violation</p>
        </Link>
        <Link to="/violations" className="dashboard-card">
          <h3>Violations</h3>
          <p>List and manage violations</p>
        </Link>
        <Link to="/violations/stats" className="dashboard-card">
          <h3>Stats &amp; hotspots</h3>
          <p>Violation stats and repeat offenders</p>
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
          <p>View areas</p>
        </Link>
        <Link to="/license-plate-ocr" className="dashboard-card">
          <h3>License Plate OCR</h3>
          <p>Scan plates &amp; autofill violations</p>
        </Link>
      </div>
    </div>
  );
}
