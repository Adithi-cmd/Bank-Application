const router = require('express').Router();
const { transfer, deposit, withdraw, getTransactions, getTransaction, billPayment } = require('../controllers/transactionController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.post('/transfer', transfer);
router.post('/deposit', deposit);
router.post('/withdraw', withdraw);
router.post('/bill-payment', billPayment);
router.get('/', getTransactions);
router.get('/:id', getTransaction);

module.exports = router;
