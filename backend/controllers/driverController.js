const Driver = require('../models/Driver');

const getDrivers = async (req, res, next) => {
  try {
    const { search, status } = req.query;
    const query = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { licenseNumber: { $regex: search, $options: 'i' } },
      ];
    }
    if (status) query.status = status;
    const drivers = await Driver.find(query).sort({ createdAt: -1 });
    res.json({ success: true, count: drivers.length, data: drivers });
  } catch (error) { next(error); }
};

const getDriver = async (req, res, next) => {
  try {
    const driver = await Driver.findById(req.params.id);
    if (!driver) return res.status(404).json({ success: false, message: 'Driver not found' });
    res.json({ success: true, data: driver });
  } catch (error) { next(error); }
};

const createDriver = async (req, res, next) => {
  try {
    const { name, phone, licenseNumber, licenseExpiry, salary } = req.body;
    if (!name || !phone || !licenseNumber || !licenseExpiry || !salary) {
      return res.status(400).json({ success: false, message: 'Sab required fields fill karo' });
    }
    const driver = await Driver.create(req.body);
    res.status(201).json({ success: true, message: 'Driver added!', data: driver });
  } catch (error) { next(error); }
};

const updateDriver = async (req, res, next) => {
  try {
    const driver = await Driver.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!driver) return res.status(404).json({ success: false, message: 'Driver not found' });
    res.json({ success: true, message: 'Driver updated!', data: driver });
  } catch (error) { next(error); }
};

const deleteDriver = async (req, res, next) => {
  try {
    const driver = await Driver.findByIdAndDelete(req.params.id);
    if (!driver) return res.status(404).json({ success: false, message: 'Driver not found' });
    res.json({ success: true, message: 'Driver deleted!' });
  } catch (error) { next(error); }
};

module.exports = { getDrivers, getDriver, createDriver, updateDriver, deleteDriver };