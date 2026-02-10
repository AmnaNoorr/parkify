import { useAuth } from '../context/AuthContext';
import { ROLES } from '../config/roles';
import AdminDashboard from './dashboards/AdminDashboard';
import OperatorDashboard from './dashboards/OperatorDashboard';
import OfficerDashboard from './dashboards/OfficerDashboard';
import DriverDashboard from './dashboards/DriverDashboard';
import AttendantDashboard from './dashboards/AttendantDashboard';
import SupervisorDashboard from './dashboards/SupervisorDashboard';
import SystemAdminDashboard from './dashboards/SystemAdminDashboard';

export default function Home() {
  const { user } = useAuth();
  const role = user?.role;

  if (role === ROLES.ADMIN) return <AdminDashboard />;
  if (role === ROLES.OPERATOR) return <OperatorDashboard />;
  if (role === ROLES.OFFICER) return <OfficerDashboard />;
  if (role === ROLES.DRIVER) return <DriverDashboard />;
  if (role === ROLES.ATTENDANT) return <AttendantDashboard />;
  if (role === ROLES.SUPERVISOR) return <SupervisorDashboard />;
  if (role === ROLES.SYSTEM_ADMIN) return <SystemAdminDashboard />;

  return (
    <div>
      <div className="page-header">
        <h1>Smart City Parking</h1>
      </div>
      <p style={{ color: 'var(--text-muted)' }}>Welcome. Your role could not be determined.</p>
    </div>
  );
}
