import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  ROLE_LABELS,
  canAccessFacilities,
  canAccessAnalytics,
  canAccessMap,
  canAccessReservations,
  canAccessSessions,
  canAccessViolations,
  canAccessZones,
  canAccessTenants,
  canAccessDemandPrediction,
  canAccessRecommendation,
  canAccessOCR,
  canAccessTraffic,
} from '../config/roles';
import {
  IconDashboard,
  IconFacilities,
  IconMap,
  IconSearch,
  IconReservations,
  IconSessions,
  IconViolations,
  IconAnalytics,
  IconZones,
  IconTenants,
  IconProfile,
  IconPrediction,
  IconRecommend,
  IconOCR,
  IconTraffic,
} from './DashboardIcons';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: IconDashboard, show: () => true },
  { to: '/facilities', label: 'Facilities', icon: IconFacilities, show: canAccessFacilities },
  { to: '/map', label: 'Map', icon: IconMap, show: canAccessMap },
  { to: '/search', label: 'Search', icon: IconSearch, show: canAccessMap },
  { to: '/reservations', label: 'Reservations', icon: IconReservations, show: canAccessReservations },
  { to: '/sessions', label: 'Sessions', icon: IconSessions, show: canAccessSessions },
  { to: '/violations', label: 'Violations', icon: IconViolations, show: canAccessViolations },
  { to: '/analytics', label: 'Analytics', icon: IconAnalytics, show: canAccessAnalytics },
  { to: '/zones', label: 'Zones', icon: IconZones, show: canAccessZones },
  { to: '/tenants', label: 'Tenants', icon: IconTenants, show: canAccessTenants },
  { to: '/demand-prediction', label: 'Demand Forecast', icon: IconPrediction, show: canAccessDemandPrediction },
  { to: '/parking-recommendation', label: 'Recommend', icon: IconRecommend, show: canAccessRecommendation },
  { to: '/license-plate-ocr', label: 'Plate OCR', icon: IconOCR, show: canAccessOCR },
  { to: '/traffic-congestion', label: 'Traffic Flow', icon: IconTraffic, show: canAccessTraffic },
  { to: '/profile', label: 'Profile', icon: IconProfile, show: () => true },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const role = user?.role;
  const roleLabel = role ? ROLE_LABELS[role] || role : '';
  const initial = (user?.name || user?.email || 'U').charAt(0).toUpperCase();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const visibleNavItems = NAV_ITEMS.filter((item) => item.show(role));

  return (
    <div className="app app-dashboard" data-role={role}>
      <aside className="dashboard-sidebar">
        <div className="sidebar-brand">
          <div className="sidebar-logo" aria-hidden />
          <div>
            <div className="sidebar-title">Smart City Parking</div>
            <div className="sidebar-subtitle">{roleLabel || 'Dashboard'}</div>
          </div>
        </div>
        <nav className="sidebar-nav">
          <ul>
            {visibleNavItems.map(({ to, label, icon: Icon }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    className={({ isActive }) => (isActive ? 'sidebar-link active' : 'sidebar-link')}
                    end={to === '/'}
                  >
                    <span className="sidebar-link-icon"><Icon /></span>
                    <span>{label}</span>
                  </NavLink>
                </li>
              ))}
          </ul>
        </nav>
        <div className="sidebar-user">
          <div className="sidebar-avatar" aria-hidden>{initial}</div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{user?.name || 'User'}</div>
            <div className="sidebar-user-role">{roleLabel}</div>
          </div>
          <button type="button" className="sidebar-logout" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </aside>
      <main className="dashboard-main">
        <div className="dashboard-container">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
