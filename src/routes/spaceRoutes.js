const router = require('../utils/router');
const spaceController = require('../controllers/spaceController');
const { authenticate, authorize, checkTenantAccess } = require('../middleware/auth');

router.post('/api/spaces', authenticate, authorize('city_planner', 'facility_manager'), spaceController.create);
router.patch('/api/spaces/bulk-status', authenticate, authorize('city_planner', 'facility_manager', 'attendant'), checkTenantAccess, spaceController.bulkUpdateStatus);
router.get('/api/spaces/:id', authenticate, spaceController.getById);
router.get('/api/facilities/:facilityId/spaces', authenticate, spaceController.getByFacility);
router.patch('/api/spaces/:id/status', authenticate, authorize('city_planner', 'facility_manager', 'attendant'), checkTenantAccess, spaceController.updateStatus);
router.delete('/api/spaces/:id', authenticate, authorize('city_planner', 'facility_manager'), checkTenantAccess, spaceController.deleteSpace);
