import { Link } from 'react-router-dom';

export default function DriverDashboard() {
  return (
    <div className="dashboard-page">
      <div className="page-header">
        <h1>Driver Panel</h1>
      </div>
      <p className="dashboard-subtitle">
        Find parking, manage your reservations and sessions, and pay or appeal violations.
      </p>
      <div className="dashboard-grid">
        <Link to="/map" className="dashboard-card">
          <h3>Find parking</h3>
          <p>Live map: your location, nearby parking &amp; route</p>
        </Link>
        <Link to="/search" className="dashboard-card">
          <h3>Search</h3>
          <p>Search by location</p>
        </Link>
        <Link to="/reservations" className="dashboard-card">
          <h3>My reservations</h3>
          <p>View and manage your reservations</p>
        </Link>
        <Link to="/reservations/new" className="dashboard-card">
          <h3>Book a space</h3>
          <p>Create a new reservation</p>
        </Link>
        <Link to="/sessions" className="dashboard-card">
          <h3>My sessions</h3>
          <p>Parking sessions and history</p>
        </Link>
        <Link to="/violations" className="dashboard-card">
          <h3>Violations</h3>
          <p>View, pay or appeal fines</p>
        </Link>
        <Link to="/parking-recommendation" className="dashboard-card">
          <h3>Parking Recommendation</h3>
          <p>Multi-objective optimization with personalization</p>
        </Link>
        <Link to="/traffic-congestion" className="dashboard-card">
          <h3>Traffic & Congestion</h3>
          <p>Real-time traffic flow & alternative routes</p>
        </Link>
      </div>
    </div>
  );
}
