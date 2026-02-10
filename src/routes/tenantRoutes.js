const router = require('../utils/router');
const tenantController = require('../controllers/tenantController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/api/tenants', authenticate, authorize('city_planner', 'system_admin'), tenantController.list);
router.get('/api/tenants/:id', authenticate, authorize('city_planner', 'system_admin'), tenantController.getById);
router.post('/api/tenants', authenticate, authorize('city_planner', 'system_admin'), tenantController.create);
router.put('/api/tenants/:id', authenticate, authorize('city_planner', 'system_admin'), tenantController.update);
