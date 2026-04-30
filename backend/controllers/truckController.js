const Truck = require('../models/Truck');

// 1. Get All Trucks
exports.getTrucks = async (req, res) => {
    try {
        const trucks = await Truck.find();
        res.json({ success: true, data: trucks });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// 2. Get Single Truck
exports.getTruck = async (req, res) => {
    try {
        const truck = await Truck.findById(req.params.id);
        if (!truck) return res.status(404).json({ success: false, message: "Truck not found" });
        res.json({ success: true, data: truck });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};

// 3. Create Truck (Route mein 'createTruck' naam use hua hai)
exports.createTruck = async (req, res) => {
    try {
        const newTruck = new Truck(req.body);
        await newTruck.save();
        res.status(201).json({ success: true, message: "Truck added successfully", data: newTruck });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};

// 4. Update Truck
exports.updateTruck = async (req, res) => {
    try {
        const updatedTruck = await Truck.findByIdAndUpdate(req.params.id, req.body, { new: true });
        res.json({ success: true, message: "Truck updated", data: updatedTruck });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};

// 5. Delete Truck
exports.deleteTruck = async (req, res) => {
    try {
        await Truck.findByIdAndDelete(req.params.id);
        res.json({ success: true, message: "Truck deleted" });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};