const router = require('express').Router();
const { applyLoan, getMyLoans, getLoan, repayLoan, processLoan } = require('../controllers/loanController');
const { protect, adminOnly } = require('../middleware/auth');

router.use(protect);
router.post('/apply', applyLoan);
router.get('/my', getMyLoans);
router.get('/:id', getLoan);
router.post('/repay', repayLoan);
router.post('/process', adminOnly, processLoan);

module.exports = router;
