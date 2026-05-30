const router = require('express').Router();
const { getAccount, getBalance, getStatement, blockCard, unblockCard, updateSpendingLimit, updateAutoSave, addNominee } = require('../controllers/accountController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', getAccount);
router.get('/balance', getBalance);
router.get('/statement', getStatement);
router.post('/block-card', blockCard);
router.post('/unblock-card', unblockCard);
router.put('/spending-limit', updateSpendingLimit);
router.put('/auto-save', updateAutoSave);
router.post('/nominee', addNominee);

module.exports = router;
