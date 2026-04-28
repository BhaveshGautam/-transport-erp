const Trip = require('../models/Trip');
const Truck = require('../models/Truck');
const Driver = require('../models/Driver');
const { checkExpiryAlerts } = require('../utils/helpers');

const getDashboard = async (req, res, next) => {
  try {
    const totalTrucks  = await Truck.countDocuments({ status: 'Active' });
    const totalDrivers = await Driver.countDocuments({ status: 'Active' });
    const totalTrips   = await Trip.countDocuments();

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd   = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    const monthlyStats = await Trip.aggregate([
      { $match: { tripDate: { $gte: monthStart, $lte: monthEnd } } },
      { $group: {
          _id: null,
          totalFreight:  { $sum: '$freightAmount' },
          totalExpenses: { $sum: '$totalExpenses' },
          totalProfit:   { $sum: '$profit' },
          tripCount:     { $sum: 1 },
      }}
    ]);

    const monthly = monthlyStats[0] || { totalFreight: 0, totalExpenses: 0, totalProfit: 0, tripCount: 0 };

    const recentTrips = await Trip.find()
      .populate('truck', 'truckNumber')
      .populate('driver', 'name')
      .sort({ createdAt: -1 })
      .limit(5);

    const alerts = await checkExpiryAlerts(Truck, Driver);

    res.json({
      success: true,
      data: {
        summary: {
          totalTrucks, totalDrivers, totalTrips,
          monthlyFreight:  monthly.totalFreight,
          monthlyExpenses: monthly.totalExpenses,
          monthlyProfit:   monthly.totalProfit,
          monthlyTrips:    monthly.tripCount,
        },
        recentTrips,
        alerts,
      },
    });
  } catch (error) { next(error); }
};

const getMonthlyReport = async (req, res, next) => {
  try {
    const year  = parseInt(req.query.year)  || new Date().getFullYear();
    const month = parseInt(req.query.month) || new Date().getMonth() + 1;
    const startDate = new Date(year, month - 1, 1);
    const endDate   = new Date(year, month, 0);

    const trips = await Trip.find({ tripDate: { $gte: startDate, $lte: endDate } })
      .populate('truck', 'truckNumber model')
      .populate('driver', 'name')
      .sort({ tripDate: 1 });

    const totals = trips.reduce((acc, t) => {
      acc.freight  += t.freightAmount;
      acc.expenses += t.totalExpenses;
      acc.profit   += t.profit;
      return acc;
    }, { freight: 0, expenses: 0, profit: 0 });

    res.json({ success: true, data: { period: { year, month }, totals, trips } });
  } catch (error) { next(error); }
};

const exportData = async (req, res, next) => {
  try {
    const { type } = req.query;
    let data;
    if (type === 'trucks') data = await Truck.find().lean();
    else if (type === 'drivers') data = await Driver.find().lean();
    else data = await Trip.find().populate('truck', 'truckNumber').populate('driver', 'name').lean();
    res.json({ success: true, exportType: type || 'trips', count: data.length, data });
  } catch (error) { next(error); }
};

module.exports = { getDashboard, getMonthlyReport, exportData };