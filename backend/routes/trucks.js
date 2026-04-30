const express = require('express');
const router = express.Router();
const { getTrucks, getTruck, createTruck, updateTruck, deleteTruck } = require('../controllers/truckController');
const { protect, adminOnly, managerOrAdmin } = require('../middleware/auth');

router.use(protect);

router.get('/', getTrucks);           // All roles
router.get('/:id', getTruck);         // All roles
router.post('/', managerOrAdmin, createTruck);      // Admin + Manager
router.put('/:id', managerOrAdmin, updateTruck);    // Admin + Manager
router.delete('/:id', adminOnly, deleteTruck);      // Admin only

module.exports = router;