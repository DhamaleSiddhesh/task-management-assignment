import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'dev_jwt_secret_key_12345';

export const protect = async (req, res, next) => {
  let token;

  // Check Authorization header starting with Bearer
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  } 
  // Or check query parameter token (for direct browser downloads)
  else if (req.query && req.query.token) {
    token = req.query.token;
  }

  if (token) {
    try {
      // Verify token
      const decoded = jwt.verify(token, JWT_SECRET);

      // Attach user payload to request
      req.user = {
        id: decoded.id,
        email: decoded.email,
        role: decoded.role,
        employeeId: decoded.employeeId // Include internal employee ID if available
      };

      return next();
    } catch (error) {
      console.error('JWT Verification Error:', error.message);
      return res.status(401).json({
        status: 'error',
        message: 'Not authorized, token failed'
      });
    }
  }

  return res.status(401).json({
    status: 'error',
    message: 'Not authorized, token missing'
  });
};

// Check if user is Admin
export const isAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({
      status: 'error',
      message: 'Forbidden: Admin access required'
    });
  }
};

// Check if user is Employee
export const isEmployee = (req, res, next) => {
  if (req.user && req.user.role === 'employee') {
    next();
  } else {
    res.status(403).json({
      status: 'error',
      message: 'Forbidden: Employee access required'
    });
  }
};
