const express = require('express');
const router = express.Router();
const { getDashboard, getMonthlyReport, exportData } = require('../controllers/reportController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/dashboard', getDashboard);
router.get('/monthly', getMonthlyReport);
router.get('/export', exportData);

module.exports = router;