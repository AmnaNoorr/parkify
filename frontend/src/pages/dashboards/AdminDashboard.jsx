import { Link } from 'react-router-dom';

export default function AdminDashboard() {
  return (
    <div className="dashboard-page">
      <div className="page-header">
        <h1>Admin Panel</h1>
      </div>
      <p className="dashboard-subtitle">
        Full system access: facilities, spaces, violations, and city-wide analytics.
      </p>
      <div className="dashboard-grid">
        <Link to="/facilities" className="dashboard-card">
          <h3>Facilities</h3>
          <p>Manage all parking facilities and spaces</p>
        </Link>
        <Link to="/analytics" className="dashboard-card">
          <h3>Analytics</h3>
          <p>City-wide dashboard and reports</p>
        </Link>
        <Link to="/violations" className="dashboard-card">
          <h3>Violations</h3>
          <p>View violations and stats</p>
        </Link>
        <Link to="/map" className="dashboard-card">
          <h3>Map</h3>
          <p>View parking network</p>
        </Link>
        <Link to="/reservations" className="dashboard-card">
          <h3>Reservations</h3>
          <p>View reservations</p>
        </Link>
        <Link to="/sessions" className="dashboard-card">
          <h3>Sessions</h3>
          <p>View parking sessions</p>
        </Link>
        <Link to="/zones" className="dashboard-card">
          <h3>Zones</h3>
          <p>Manage parking zones</p>
        </Link>
        <Link to="/tenants" className="dashboard-card">
          <h3>Tenants</h3>
          <p>Manage tenants</p>
        </Link>
        <Link to="/demand-prediction" className="dashboard-card">
          <h3>Demand Prediction</h3>
          <p>ML-powered 48h parking demand forecast with ARIMA</p>
        </Link>
        <Link to="/traffic-congestion" className="dashboard-card">
          <h3>Traffic & Congestion</h3>
          <p>Real-time traffic flow, cruising analysis & alerts</p>
        </Link>
      </div>
    </div>
  );
}
