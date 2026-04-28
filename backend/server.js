require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const express = require('express');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

const authRoutes    = require('./routes/auth');
const truckRoutes   = require('./routes/trucks');
const driverRoutes  = require('./routes/drivers');
const tripRoutes    = require('./routes/trips');
const expenseRoutes = require('./routes/expenses');
const reportRoutes  = require('./routes/reports');

connectDB();

const app = express();

// Frontend static files serve karo
app.use(express.static(path.join(__dirname, '../frontend')));

app.use(cors({ origin: '*' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth',     authRoutes);
app.use('/api/trucks',   truckRoutes);
app.use('/api/drivers',  driverRoutes);
app.use('/api/trips',    tripRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/reports',  reportRoutes);

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Transport ERP Backend running!' });
});

app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});

module.exports = app;