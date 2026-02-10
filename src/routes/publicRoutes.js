const router = require('../utils/router');
const publicController = require('../controllers/publicController');

router.get('/api/public/facilities/nearby', publicController.nearby);
