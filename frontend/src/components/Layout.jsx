import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  ROLE_LABELS,
  canAccessFacilities,
  canAccessAnalytics,
  canAccessMap,
  canAccessReservations,
  canAccessSessions,
  canAccessViolations,
} from '../config/roles';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const role = user?.role;
  const roleLabel = role ? ROLE_LABELS[role] || role : '';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app" data-role={role}>
      <nav className="nav">
        <div className="nav-inner">
          <NavLink to="/" className="nav-brand">
            Smart City Parking
            {roleLabel && <span className="nav-role-badge">{roleLabel}</span>}
          </NavLink>
          <div className="nav-links">
            {canAccessFacilities(role) && (
              <NavLink to="/facilities" className={({ isActive }) => (isActive ? 'active' : undefined)}>
                Facilities
              </NavLink>
            )}
            {canAccessMap(role) && (
              <NavLink to="/map" className={({ isActive }) => (isActive ? 'active' : undefined)}>
                Map
              </NavLink>
            )}
            {canAccessMap(role) && (
              <NavLink to="/search" className={({ isActive }) => (isActive ? 'active' : undefined)}>
                Search
              </NavLink>
            )}
            {canAccessReservations(role) && (
              <NavLink to="/reservations" className={({ isActive }) => (isActive ? 'active' : undefined)}>
                Reservations
              </NavLink>
            )}
            {canAccessSessions(role) && (
              <NavLink to="/sessions" className={({ isActive }) => (isActive ? 'active' : undefined)}>
                Sessions
              </NavLink>
            )}
            {canAccessViolations(role) && (
              <NavLink to="/violations" className={({ isActive }) => (isActive ? 'active' : undefined)}>
                Violations
              </NavLink>
            )}
            {canAccessAnalytics(role) && (
              <NavLink to="/analytics" className={({ isActive }) => (isActive ? 'active' : undefined)}>
                Analytics
              </NavLink>
            )}
            <NavLink to="/profile" className={({ isActive }) => (isActive ? 'active' : undefined)}>
              Profile
            </NavLink>
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </nav>
      <main className="container" style={{ flex: 1, paddingTop: '1.5rem' }}>
        <Outlet />
      </main>
    </div>
  );
}
