import { Link } from 'react-router-dom';

export default function AttendantDashboard() {
  return (
    <div className="dashboard-page">
      <div className="page-header">
        <h1>Attendant Panel</h1>
      </div>
      <p className="dashboard-subtitle">
        View assigned facilities, update spot status, handle check-ins and check-outs.
      </p>
      <div className="dashboard-grid">
        <Link to="/facilities" className="dashboard-card">
          <h3>Facilities</h3>
          <p>View facilities and spaces</p>
        </Link>
        <Link to="/reservations" className="dashboard-card">
          <h3>Reservations</h3>
          <p>View and manage reservations</p>
        </Link>
        <Link to="/sessions" className="dashboard-card">
          <h3>Sessions</h3>
          <p>Check-in / Check-out sessions</p>
        </Link>
        <Link to="/sessions/new" className="dashboard-card">
          <h3>Start session</h3>
          <p>Start a new parking session</p>
        </Link>
        <Link to="/map" className="dashboard-card">
          <h3>Map</h3>
          <p>View parking map</p>
        </Link>
        <Link to="/profile" className="dashboard-card">
          <h3>Profile</h3>
          <p>Your account</p>
        </Link>
      </div>
    </div>
  );
}
