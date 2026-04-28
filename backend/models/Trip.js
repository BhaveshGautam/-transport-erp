const mongoose = require('mongoose');

const tripSchema = new mongoose.Schema({
    truck: { type: mongoose.Schema.Types.ObjectId, ref: 'Truck', required: true },
    driver: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver', required: true },
    source: String,
    destination: String,
    customerName: String,
    freightAmount: { type: Number, required: true }, // Kitne mein deal hui
    expenses: {
        diesel: { type: Number, default: 0 },
        toll: { type: Number, default: 0 },
        advance: { type: Number, default: 0 },
        repair: { type: Number, default: 0 },
        other: { type: Number, default: 0 }
    },
    totalExpense: { type: Number, default: 0 },
    profit: { type: Number, default: 0 },
    status: { type: String, enum: ['Pending', 'Completed'], default: 'Pending' }
}, { timestamps: true });

// Data save hone se pehle Profit calculate karne ka logic
tripSchema.pre('save', function(next) {
    this.totalExpense = this.expenses.diesel + this.expenses.toll + this.expenses.advance + this.expenses.repair + this.expenses.other;
    this.profit = this.freightAmount - this.totalExpense;
    next();
});

module.exports = mongoose.model('Trip', tripSchema);
