const express = require('express');
const router = express.Router();
const { getTrips, getTrip, createTrip, updateTrip, deleteTrip } = require('../controllers/tripController');
const { protect, adminOnly, managerOrAdmin } = require('../middleware/auth');

router.use(protect);

router.get('/', getTrips);
router.get('/:id', getTrip);
router.post('/', managerOrAdmin, createTrip);
router.put('/:id', managerOrAdmin, updateTrip);
router.delete('/:id', adminOnly, deleteTrip);

module.exports = router;