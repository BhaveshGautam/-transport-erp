const mongoose = require('mongoose');

const truckSchema = new mongoose.Schema({
    truckNumber: { type: String, required: true, unique: true },
    model: String,
    ownerName: String,
    insuranceExpiry: Date,
    fitnessExpiry: Date,
    status: { type: String, enum: ['Active', 'Repair', 'Sold'], default: 'Active' }
}, { timestamps: true });

module.exports = mongoose.model('Truck', truckSchema);
