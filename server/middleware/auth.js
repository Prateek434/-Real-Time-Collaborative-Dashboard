

const jwt = require('jsonwebtoken');

const authenticateToken = (req, res, next) => {

  const authHeader = req.headers['authorization'];

  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      error: 'Access denied. No token provided.',
      code: 'NO_TOKEN',
    });
  }

  try {

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = {
      id: decoded.id,
      email: decoded.email,
      name: decoded.name,
    };

    next();
  } catch (err) {

    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: 'Token expired. Please refresh your token.',
        code: 'TOKEN_EXPIRED',
      });
    }

    return res.status(403).json({
      error: 'Invalid token.',
      code: 'INVALID_TOKEN',
    });
  }
};

module.exports = authenticateToken;
