import { Link } from 'react-router-dom';

export default function SystemAdminDashboard() {
  return (
    <div className="dashboard-page">
      <div className="page-header">
        <h1>System Admin Panel</h1>
      </div>
      <p className="dashboard-subtitle">
        Manage zones, tenants, and system-wide settings.
      </p>
      <div className="dashboard-grid">
        <Link to="/zones" className="dashboard-card">
          <h3>Zones</h3>
          <p>Create and manage parking zones</p>
        </Link>
        <Link to="/tenants" className="dashboard-card">
          <h3>Tenants</h3>
          <p>Manage tenants (city, operators, enforcement)</p>
        </Link>
        <Link to="/facilities" className="dashboard-card">
          <h3>Facilities</h3>
          <p>View facilities</p>
        </Link>
        <Link to="/violations" className="dashboard-card">
          <h3>Violations</h3>
          <p>View violations</p>
        </Link>
        <Link to="/profile" className="dashboard-card">
          <h3>Profile</h3>
          <p>Your account</p>
        </Link>
      </div>
    </div>
  );
}
