const router = require('express').Router();
const { getSpendingAnalysis, getDashboardStats } = require('../controllers/analyticsController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/spending', getSpendingAnalysis);
router.get('/dashboard', getDashboardStats);

module.exports = router;
