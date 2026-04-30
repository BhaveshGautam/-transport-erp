const express = require('express');
const router = express.Router();
const { addExpense, getExpensesByTrip, deleteExpense } = require('../controllers/expenseController');
const { protect, adminOnly, managerOrAdmin } = require('../middleware/auth');

router.use(protect);

router.post('/', managerOrAdmin, addExpense);
router.get('/:tripId', getExpensesByTrip);
router.delete('/:id', adminOnly, deleteExpense);

module.exports = router;