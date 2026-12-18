const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Reads "Authorization: Bearer <token>" and puts the logged-in user on req.user
async function verifyToken(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Please log in first' });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  // Load from the DB so a deleted user or a changed role takes effect immediately
  req.user = await User.findById(payload.id);
  if (!req.user) return res.status(401).json({ error: 'User no longer exists' });
  next();
}

// Use after verifyToken: router.get('/', verifyToken, isAdmin, handler)
function isAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admins only' });
  }
  next();
}

module.exports = { verifyToken, isAdmin };
