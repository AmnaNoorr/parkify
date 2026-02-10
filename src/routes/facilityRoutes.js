const router = require('../utils/router');
const facilityController = require('../controllers/facilityController');
const { authenticate, authorize, checkTenantAccess } = require('../middleware/auth');

router.post('/api/facilities', authenticate, authorize('city_planner', 'facility_manager'), facilityController.create);
router.get('/api/facilities', authenticate, checkTenantAccess, facilityController.getAll);
router.get('/api/facilities/search/nearby', authenticate, facilityController.searchNearby);
router.get('/api/facilities/:id/stats', authenticate, facilityController.getStats);
router.get('/api/facilities/:id', authenticate, facilityController.getById);
router.put('/api/facilities/:id', authenticate, authorize('city_planner', 'facility_manager'), checkTenantAccess, facilityController.update);
router.delete('/api/facilities/:id', authenticate, authorize('city_planner'), facilityController.delete);
