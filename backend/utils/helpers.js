const jwt = require('jsonwebtoken');

const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

const generateTripNumber = async (TripModel) => {
  const year = new Date().getFullYear();
  const prefix = `TRP-${year}-`;
  const count = await TripModel.countDocuments({ tripNumber: { $regex: `^${prefix}` } });
  return `${prefix}${String(count + 1).padStart(3, '0')}`;
};

const getDaysUntilExpiry = (date) => {
  return Math.ceil((new Date(date) - new Date()) / (1000 * 60 * 60 * 24));
};

const checkExpiryAlerts = async (TruckModel, DriverModel) => {
  const soon = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const alerts = [];

  const trucks = await TruckModel.find({ status: 'Active' });
  trucks.forEach(t => {
    const ins = getDaysUntilExpiry(t.insuranceExpiry);
    if (ins <= 30) alerts.push({ type: 'Insurance', item: `Truck ${t.truckNumber}`, daysLeft: ins, expired: ins < 0 });
    const fit = getDaysUntilExpiry(t.fitnessExpiry);
    if (fit <= 30) alerts.push({ type: 'Fitness', item: `Truck ${t.truckNumber}`, daysLeft: fit, expired: fit < 0 });
  });

  const drivers = await DriverModel.find({ status: 'Active' });
  drivers.forEach(d => {
    const days = getDaysUntilExpiry(d.licenseExpiry);
    if (days <= 30) alerts.push({ type: 'License', item: d.name, daysLeft: days, expired: days < 0 });
  });

  return alerts;
};

module.exports = { generateToken, generateTripNumber, getDaysUntilExpiry, checkExpiryAlerts };