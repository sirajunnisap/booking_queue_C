const jwt = require('jsonwebtoken');
const User = require('../models/User');

const secret = 'VERY_SECRET_KEY_CHANGE_ME';

module.exports = {
  secret,
  authenticate: async (req, res, next) => {
    const token = req.headers['authorization']?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'No token' });
    try {
      const payload = jwt.verify(token, secret);
      req.user = await User.findById(payload.id).select('-password');
      next();
    } catch(err) {
      return res.status(401).json({ error: 'Invalid token' });
    }
  }
};
