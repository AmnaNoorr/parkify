const router = require('../utils/router');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');

router.post('/api/auth/register', authController.register);
router.post('/api/auth/login', authController.login);
router.get('/api/auth/profile', authenticate, authController.getProfile);
router.put('/api/auth/profile', authenticate, authController.updateProfile);
