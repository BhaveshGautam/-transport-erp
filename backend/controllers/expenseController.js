const Expense = require('../models/expense');
const Trip = require('../models/Trip');

const addExpense = async (req, res, next) => {
  try {
    const { trip: tripId, category, amount, description, date } = req.body;
    if (!tripId || !category || !amount) {
      return res.status(400).json({ success: false, message: 'Trip ID, category aur amount required hai' });
    }
    const trip = await Trip.findById(tripId);
    if (!trip) return res.status(404).json({ success: false, message: 'Trip not found' });

    const expense = await Expense.create({
      trip: tripId, category,
      amount: Number(amount),
      description,
      date: date || new Date(),
      addedBy: req.user._id,
    });

    trip.totalExpenses = (trip.totalExpenses || 0) + Number(amount);
    trip.profit = trip.freightAmount - trip.totalExpenses;
    await trip.save();

    res.status(201).json({
      success: true,
      message: 'Expense added!',
      data: expense,
      tripProfit: trip.profit,
      tripTotalExpenses: trip.totalExpenses,
    });
  } catch (error) { next(error); }
};

const getExpensesByTrip = async (req, res, next) => {
  try {
    const expenses = await Expense.find({ trip: req.params.tripId }).sort({ date: -1 });
    const summary = {};
    let total = 0;
    expenses.forEach(exp => {
      summary[exp.category] = (summary[exp.category] || 0) + exp.amount;
      total += exp.amount;
    });
    res.json({ success: true, count: expenses.length, data: expenses, summary, total });
  } catch (error) { next(error); }
};

const deleteExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });
    const trip = await Trip.findById(expense.trip);
    if (trip) {
      trip.totalExpenses -= expense.amount;
      trip.profit = trip.freightAmount - trip.totalExpenses;
      await trip.save();
    }
    await Expense.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Expense deleted!' });
  } catch (error) { next(error); }
};

module.exports = { addExpense, getExpensesByTrip, deleteExpense };