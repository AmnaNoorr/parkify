const router = require('../utils/router');
const searchController = require('../controllers/searchController');

router.get('/api/search/parking', searchController.searchSpaces);
router.get('/api/search/recommendations', searchController.getRecommendations);
