const express = require('express');
const router = express.Router();
const { getDrivers, getDriver, createDriver, updateDriver, deleteDriver } = require('../controllers/driverController');
const { protect, adminOnly, managerOrAdmin } = require('../middleware/auth');

router.use(protect);

router.get('/', getDrivers);
router.get('/:id', getDriver);
router.post('/', managerOrAdmin, createDriver);
router.put('/:id', managerOrAdmin, updateDriver);
router.delete('/:id', adminOnly, deleteDriver);

module.exports = router;

