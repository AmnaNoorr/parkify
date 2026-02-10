const router = require('../utils/router');
const analyticsController = require('../controllers/analyticsController');
const { authenticate, authorize, checkTenantAccess } = require('../middleware/auth');

router.get('/api/analytics/occupancy', authenticate, authorize('city_planner', 'facility_manager'), checkTenantAccess, analyticsController.getOccupancy);
router.get('/api/analytics/revenue', authenticate, authorize('city_planner', 'facility_manager'), checkTenantAccess, analyticsController.getRevenue);
router.get('/api/analytics/dashboard', authenticate, authorize('city_planner', 'facility_manager'), checkTenantAccess, analyticsController.getDashboard);
router.get('/api/analytics/facility/:facilityId/performance', authenticate, authorize('city_planner', 'facility_manager'), checkTenantAccess, analyticsController.getFacilityPerformance);
