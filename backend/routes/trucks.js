const express = require('express');
const router = express.Router();
const truckController = require('../controllers/truckController');

router.post('/', truckController.addTruck);
router.get('/', truckController.getTrucks);
router.delete('/:id', truckController.deleteTruck);

module.exports = router;
