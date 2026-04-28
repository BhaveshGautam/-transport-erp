const Trip = require('../models/Trip');
const Expense = require('../models/expense');
const { generateTripNumber } = require('../utils/helpers');

const getTrips = async (req, res, next) => {
  try {
    const { search, status, startDate, endDate } = req.query;
    const query = {};
    if (status) query.deliveryStatus = status;
    if (startDate || endDate) {
      query.tripDate = {};
      if (startDate) query.tripDate.$gte = new Date(startDate);
      if (endDate)   query.tripDate.$lte = new Date(endDate);
    }
    if (search) {
      query.$or = [
        { customerName: { $regex: search, $options: 'i' } },
        { source:       { $regex: search, $options: 'i' } },
        { destination:  { $regex: search, $options: 'i' } },
        { tripNumber:   { $regex: search, $options: 'i' } },
      ];
    }
    const trips = await Trip.find(query)
      .populate('truck', 'truckNumber model')
      .populate('driver', 'name phone')
      .sort({ tripDate: -1 });
    res.json({ success: true, count: trips.length, data: trips });
  } catch (error) { next(error); }
};

const getTrip = async (req, res, next) => {
  try {
    const trip = await Trip.findById(req.params.id)
      .populate('truck', 'truckNumber model ownerName')
      .populate('driver', 'name phone licenseNumber');
    if (!trip) return res.status(404).json({ success: false, message: 'Trip not found' });
    const expenses = await Expense.find({ trip: req.params.id }).sort({ date: -1 });
    res.json({ success: true, data: { ...trip.toObject(), expenses } });
  } catch (error) { next(error); }
};

const createTrip = async (req, res, next) => {
  try {
    const { truck, driver, customerName, source, destination, goodsType, freightAmount, tripDate } = req.body;
    if (!truck || !driver || !customerName || !source || !destination || !goodsType || !freightAmount || !tripDate) {
      return res.status(400).json({ success: false, message: 'Sab required fields fill karo' });
    }
    const tripNumber = await generateTripNumber(Trip);
    const trip = await Trip.create({
      ...req.body,
      tripNumber,
      freightAmount: Number(freightAmount),
      profit: Number(freightAmount),
    });
    const populated = await Trip.findById(trip._id)
      .populate('truck', 'truckNumber model')
      .populate('driver', 'name phone');
    res.status(201).json({ success: true, message: `Trip ${tripNumber} created!`, data: populated });
  } catch (error) { next(error); }
};

const updateTrip = async (req, res, next) => {
  try {
    delete req.body.tripNumber;
    const trip = await Trip.findByIdAndUpdate(
      req.params.id, req.body,
      { new: true, runValidators: true }
    ).populate('truck', 'truckNumber model').populate('driver', 'name phone');
    if (!trip) return res.status(404).json({ success: false, message: 'Trip not found' });
    if (req.body.freightAmount !== undefined) {
      trip.profit = trip.freightAmount - trip.totalExpenses;
      await trip.save();
    }
    res.json({ success: true, message: 'Trip updated!', data: trip });
  } catch (error) { next(error); }
};

const deleteTrip = async (req, res, next) => {
  try {
    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ success: false, message: 'Trip not found' });
    await Expense.deleteMany({ trip: req.params.id });
    await Trip.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Trip aur expenses delete ho gaye!' });
  } catch (error) { next(error); }
};

module.exports = { getTrips, getTrip, createTrip, updateTrip, deleteTrip };