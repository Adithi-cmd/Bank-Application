const router = require('express').Router();
const { getAllUsers, getUserDetails, toggleFreezeAccount, getAllTransactions, manualCredit } = require('../controllers/adminController');
const { getAdminStats } = require('../controllers/analyticsController');
const { protect, adminOnly } = require('../middleware/auth');

router.use(protect, adminOnly);
router.get('/stats', getAdminStats);
router.get('/users', getAllUsers);
router.get('/users/:id', getUserDetails);
router.post('/freeze-account', toggleFreezeAccount);
router.get('/transactions', getAllTransactions);
router.post('/manual-credit', manualCredit);

module.exports = router;
