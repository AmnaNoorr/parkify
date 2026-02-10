const router = require('../utils/router');
const zoneController = require('../controllers/zoneController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/api/zones', authenticate, authorize('city_planner', 'system_admin'), zoneController.list);
router.get('/api/zones/:id', authenticate, authorize('city_planner', 'system_admin'), zoneController.getById);
router.post('/api/zones', authenticate, authorize('city_planner'), zoneController.create);
router.put('/api/zones/:id', authenticate, authorize('city_planner'), zoneController.update);
