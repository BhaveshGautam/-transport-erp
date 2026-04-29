const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin.js');

const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      // Token extract karo "Bearer token se
      token = req.headers.authorization.split(' ')[1];

      // Verify karo token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // User find karo DB mein (password exclude)
      req.user = await Admin.findById(decoded.id).select('-password');

      if (!req.user) {
        return res.status(401).json({ success: false, message: 'User not found' });
      }

      next();
    } catch (error) {
      return res.status(401).json({ success: false, message: 'Invalid token' });
    }
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'No token provided' });
  }
};

module.exports = { protect };