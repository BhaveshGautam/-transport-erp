const express = require('express');
const router = express.Router();
const { addExpense, getExpensesByTrip, deleteExpense } = require('../controllers/expenseController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.post('/', addExpense);
router.get('/:tripId', getExpensesByTrip);
router.delete('/:id', deleteExpense);

module.exports = router;