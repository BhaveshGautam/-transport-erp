const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');

// ── Check token ──
const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await Admin.findById(decoded.id).select('-password');
      if (!req.user) return res.status(401).json({ success: false, message: 'User not found' });
      next();
    } catch (error) {
      return res.status(401).json({ success: false, message: 'Invalid token' });
    }
  }
  if (!token) return res.status(401).json({ success: false, message: 'No token provided' });
};

// ── Admin only ──
const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') return next();
  return res.status(403).json({ success: false, message: 'Access denied. Admin only.' });
};

// ── Admin + Manager ──
const managerOrAdmin = (req, res, next) => {
  if (req.user && (req.user.role === 'admin' || req.user.role === 'manager')) return next();
  return res.status(403).json({ success: false, message: 'Access denied. Manager or Admin only.' });
};

module.exports = { protect, adminOnly, managerOrAdmin };