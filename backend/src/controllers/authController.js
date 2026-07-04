import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'dev_jwt_secret_key_12345';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';
const JWT_REMEMBER_ME_EXPIRES_IN = process.env.JWT_REMEMBER_ME_EXPIRES_IN || '30d';

// Generate Token helper
const generateToken = (payload, rememberMe) => {
  const expiresIn = rememberMe ? JWT_REMEMBER_ME_EXPIRES_IN : JWT_EXPIRES_IN;
  return jwt.sign(payload, JWT_SECRET, { expiresIn });
};

// @desc    Register a new employee user
// @route   POST /api/auth/register
// @access  Public
export const register = async (req, res, next) => {
  const { email, password, firstName, lastName, phone, department } = req.body;
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Check if email exists
    const [existingUser] = await connection.query(
      'SELECT id FROM users WHERE email = ?',
      [email]
    );

    if (existingUser.length > 0) {
      await connection.rollback();
      return res.status(400).json({
        status: 'error',
        message: 'A user with this email address already exists.'
      });
    }

    // 2. Hash Password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 3. Insert into Users (Default registered role is employee)
    const [userResult] = await connection.query(
      'INSERT INTO users (email, password, role) VALUES (?, ?, ?)',
      [email, hashedPassword, 'employee']
    );
    const userId = userResult.insertId;

    // 4. Insert into Employees profile linked to user account
    const [employeeResult] = await connection.query(
      'INSERT INTO employees (user_id, first_name, last_name, phone, department) VALUES (?, ?, ?, ?, ?)',
      [userId, firstName, lastName, phone || null, department || null]
    );
    const employeeId = employeeResult.insertId;

    // Commit Transaction
    await connection.commit();

    // 5. Generate token
    const token = generateToken(
      { id: userId, email, role: 'employee', employeeId },
      false
    );

    res.status(201).json({
      status: 'success',
      message: 'Registration successful',
      token,
      user: {
        id: userId,
        email,
        role: 'employee',
        employeeId,
        firstName,
        lastName,
        phone,
        department
      }
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
export const login = async (req, res, next) => {
  const { email, password, rememberMe } = req.body;

  try {
    // 1. Find user by email
    const [users] = await pool.query(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );

    if (users.length === 0) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid email or password'
      });
    }

    const user = users[0];

    // 2. Verify password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid email or password'
      });
    }

    // 3. Retrieve Employee profile details
    const [employees] = await pool.query(
      'SELECT id, first_name, last_name, phone, department FROM employees WHERE user_id = ?',
      [user.id]
    );
    
    const employee = employees[0] || null;
    const employeeId = employee ? employee.id : null;

    // 4. Generate JWT
    const token = generateToken(
      { id: user.id, email: user.email, role: user.role, employeeId },
      rememberMe
    );

    res.status(200).json({
      status: 'success',
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        employeeId,
        firstName: employee ? employee.first_name : 'System',
        lastName: employee ? employee.last_name : 'Admin',
        phone: employee ? employee.phone : null,
        department: employee ? employee.department : null
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current logged in user details
// @route   GET /api/auth/me
// @access  Protected
export const getMe = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT u.id, u.email, u.role, e.id as employeeId, e.first_name, e.last_name, e.phone, e.department 
       FROM users u 
       LEFT JOIN employees e ON u.id = e.user_id 
       WHERE u.id = ?`,
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'User session not found'
      });
    }

    const user = rows[0];

    res.status(200).json({
      status: 'success',
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        employeeId: user.employeeId,
        firstName: user.first_name,
        lastName: user.last_name,
        phone: user.phone,
        department: user.department
      }
    });
  } catch (error) {
    next(error);
  }
};
