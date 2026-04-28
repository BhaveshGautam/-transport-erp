const Truck = require('../models/Truck');

// 1. Add New Truck
exports.addTruck = async (req, res) => {
    try {
        const newTruck = new Truck(req.body);
        await newTruck.save();
        res.status(201).json({ message: "Truck added successfully", data: newTruck });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};

// 2. Get All Trucks
exports.getTrucks = async (req, res) => {
    try {
        const trucks = await Truck.find();
        res.json(trucks);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// 3. Delete Truck
exports.deleteTruck = async (req, res) => {
    try {
        await Truck.findByIdAndDelete(req.params.id);
        res.json({ message: "Truck deleted" });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};

