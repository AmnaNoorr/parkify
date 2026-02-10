import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import RoleGuard from './components/RoleGuard';
import { ROLES } from './config/roles';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';

import FacilityList from './pages/FacilityList';
import FacilityDetail from './pages/FacilityDetail';
import FacilityForm from './pages/FacilityForm';
import SpaceList from './pages/SpaceList';
import SpaceForm from './pages/SpaceForm';

import SearchParking from './pages/SearchParking';
import NearbySearch from './pages/NearbySearch';
import ParkingMap from './pages/ParkingMap';

import ReservationList from './pages/ReservationList';
import ReservationCreate from './pages/ReservationCreate';

import SessionList from './pages/SessionList';
import SessionCreate from './pages/SessionCreate';

import ViolationList from './pages/ViolationList';
import ViolationDetail from './pages/ViolationDetail';
import ViolationReport from './pages/ViolationReport';
import ViolationStats from './pages/ViolationStats';

import AnalyticsDashboard from './pages/AnalyticsDashboard';
import AnalyticsOccupancy from './pages/AnalyticsOccupancy';
import AnalyticsRevenue from './pages/AnalyticsRevenue';
import AnalyticsFacilityPerformance from './pages/AnalyticsFacilityPerformance';

import PublicMap from './pages/PublicMap';
import DemandPrediction from './pages/DemandPrediction';
import ParkingRecommendation from './pages/ParkingRecommendation';
import LicensePlateOCR from './pages/LicensePlateOCR';
import TrafficCongestion from './pages/TrafficCongestion';
import ZoneList from './pages/ZoneList';
import ZoneDetail from './pages/ZoneDetail';
import ZoneForm from './pages/ZoneForm';
import TenantList from './pages/TenantList';
import TenantDetail from './pages/TenantDetail';
import TenantForm from './pages/TenantForm';
import LandingPage from './pages/LandingPage';

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <Routes>
      <Route path="/landing" element={<LandingPage />} />
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to="/" replace /> : <Register />} />
      <Route path="/explore" element={<PublicMap />} />
      <Route path="/" element={user ? <Layout /> : <Navigate to="/login" replace />}>
        <Route index element={<Home />} />
        <Route path="profile" element={<Profile />} />
        <Route path="facilities" element={<RoleGuard allowedRoles={[ROLES.ADMIN, ROLES.OPERATOR, ROLES.ATTENDANT]}><FacilityList /></RoleGuard>} />
        <Route path="facilities/new" element={<RoleGuard allowedRoles={[ROLES.ADMIN, ROLES.OPERATOR]}><FacilityForm /></RoleGuard>} />
        <Route path="facilities/:id" element={<RoleGuard allowedRoles={[ROLES.ADMIN, ROLES.OPERATOR, ROLES.ATTENDANT]}><FacilityDetail /></RoleGuard>} />
        <Route path="facilities/:id/edit" element={<RoleGuard allowedRoles={[ROLES.ADMIN, ROLES.OPERATOR]}><FacilityForm /></RoleGuard>} />
        <Route path="facilities/:facilityId/spaces" element={<RoleGuard allowedRoles={[ROLES.ADMIN, ROLES.OPERATOR, ROLES.ATTENDANT]}><SpaceList /></RoleGuard>} />
        <Route path="facilities/:facilityId/spaces/new" element={<RoleGuard allowedRoles={[ROLES.ADMIN, ROLES.OPERATOR]}><SpaceForm /></RoleGuard>} />
        <Route path="map" element={<ParkingMap />} />
        <Route path="search" element={<SearchParking />} />
        <Route path="search/nearby" element={<NearbySearch />} />
        <Route path="reservations" element={<ReservationList />} />
        <Route path="reservations/new" element={<ReservationCreate />} />
        <Route path="sessions" element={<SessionList />} />
        <Route path="sessions/new" element={<SessionCreate />} />
        <Route path="violations" element={<ViolationList />} />
        <Route path="violations/stats" element={<ViolationStats />} />
        <Route path="violations/report" element={<RoleGuard allowedRoles={[ROLES.OFFICER]}><ViolationReport /></RoleGuard>} />
        <Route path="violations/:id" element={<ViolationDetail />} />
        <Route path="analytics" element={<RoleGuard allowedRoles={[ROLES.ADMIN, ROLES.OPERATOR]}><AnalyticsDashboard /></RoleGuard>} />
        <Route path="analytics/occupancy" element={<RoleGuard allowedRoles={[ROLES.ADMIN, ROLES.OPERATOR]}><AnalyticsOccupancy /></RoleGuard>} />
        <Route path="analytics/revenue" element={<RoleGuard allowedRoles={[ROLES.ADMIN, ROLES.OPERATOR]}><AnalyticsRevenue /></RoleGuard>} />
        <Route path="analytics/facility/:facilityId/performance" element={<RoleGuard allowedRoles={[ROLES.ADMIN, ROLES.OPERATOR]}><AnalyticsFacilityPerformance /></RoleGuard>} />
        <Route path="demand-prediction" element={<RoleGuard allowedRoles={[ROLES.ADMIN]}><DemandPrediction /></RoleGuard>} />
        <Route path="parking-recommendation" element={<RoleGuard allowedRoles={[ROLES.DRIVER]}><ParkingRecommendation /></RoleGuard>} />
        <Route path="license-plate-ocr" element={<RoleGuard allowedRoles={[ROLES.OFFICER]}><LicensePlateOCR /></RoleGuard>} />
        <Route path="traffic-congestion" element={<TrafficCongestion />} />
        <Route path="zones" element={<RoleGuard allowedRoles={[ROLES.ADMIN, ROLES.SYSTEM_ADMIN]}><ZoneList /></RoleGuard>} />
        <Route path="zones/new" element={<RoleGuard allowedRoles={[ROLES.ADMIN, ROLES.SYSTEM_ADMIN]}><ZoneForm /></RoleGuard>} />
        <Route path="zones/:id" element={<RoleGuard allowedRoles={[ROLES.ADMIN, ROLES.SYSTEM_ADMIN]}><ZoneDetail /></RoleGuard>} />
        <Route path="zones/:id/edit" element={<RoleGuard allowedRoles={[ROLES.ADMIN, ROLES.SYSTEM_ADMIN]}><ZoneForm /></RoleGuard>} />
        <Route path="tenants" element={<RoleGuard allowedRoles={[ROLES.ADMIN, ROLES.SYSTEM_ADMIN]}><TenantList /></RoleGuard>} />
        <Route path="tenants/new" element={<RoleGuard allowedRoles={[ROLES.ADMIN, ROLES.SYSTEM_ADMIN]}><TenantForm /></RoleGuard>} />
        <Route path="tenants/:id" element={<RoleGuard allowedRoles={[ROLES.ADMIN, ROLES.SYSTEM_ADMIN]}><TenantDetail /></RoleGuard>} />
        <Route path="tenants/:id/edit" element={<RoleGuard allowedRoles={[ROLES.ADMIN, ROLES.SYSTEM_ADMIN]}><TenantForm /></RoleGuard>} />
      </Route>
      <Route path="*" element={<Navigate to={user ? '/' : '/login'} replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter future={{ v7_relativeSplatPath: true }}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
