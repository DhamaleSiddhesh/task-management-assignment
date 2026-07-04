import bcrypt from 'bcryptjs';
import pool from '../config/db.js';

// @desc    Get paginated, sorted, and searched employee list
// @route   GET /api/employees
// @access  Protected (Admin only)
export const getEmployees = async (req, res, next) => {
  try {
    const search = req.query.search ? `%${req.query.search.trim()}%` : null;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    // Validate and sanitize sort fields
    const validSortFields = ['first_name', 'last_name', 'department', 'created_at'];
    const sortBy = validSortFields.includes(req.query.sortBy) ? req.query.sortBy : 'created_at';
    const sortOrder = req.query.sortOrder === 'ASC' ? 'ASC' : 'DESC';

    // Map column names to prevent ambiguity during join order
    const mappedSortBy = sortBy === 'created_at' ? 'u.created_at' : `e.${sortBy}`;

    let countQuery = 'SELECT COUNT(*) as total FROM employees e JOIN users u ON e.user_id = u.id';
    let dataQuery = `
      SELECT e.id, e.user_id, e.first_name, e.last_name, e.phone, e.department, u.email, u.role, u.created_at 
      FROM employees e 
      JOIN users u ON e.user_id = u.id
    `;
    const queryParams = [];

    // Apply Search Filters
    if (search) {
      const searchClause = ' WHERE (e.first_name LIKE ? OR e.last_name LIKE ? OR e.department LIKE ? OR u.email LIKE ?)';
      countQuery += searchClause;
      dataQuery += searchClause;
      queryParams.push(search, search, search, search);
    }

    // Get Total Count
    const [[{ total }]] = await pool.query(countQuery, queryParams);

    // Get Paginated Data
    dataQuery += ` ORDER BY ${mappedSortBy} ${sortOrder} LIMIT ? OFFSET ?`;
    const dataParams = [...queryParams, limit, offset];
    const [employees] = await pool.query(dataQuery, dataParams);

    res.status(200).json({
      status: 'success',
      data: {
        employees,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single employee details
// @route   GET /api/employees/:id
// @access  Protected (Admin only)
export const getEmployeeById = async (req, res, next) => {
  const { id } = req.params;

  try {
    const [rows] = await pool.query(
      `SELECT e.id, e.user_id, e.first_name, e.last_name, e.phone, e.department, u.email, u.role 
       FROM employees e 
       JOIN users u ON e.user_id = u.id 
       WHERE e.id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Employee not found'
      });
    }

    res.status(200).json({
      status: 'success',
      data: rows[0]
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new employee
// @route   POST /api/employees
// @access  Protected (Admin only)
export const createEmployee = async (req, res, next) => {
  const { email, password, firstName, lastName, phone, department } = req.body;

  if (!email || !password || !firstName || !lastName) {
    return res.status(400).json({
      status: 'error',
      message: 'Email, password, first name, and last name are required.'
    });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Check if email is already taken
    const [existing] = await connection.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      await connection.rollback();
      return res.status(400).json({
        status: 'error',
        message: 'A user with this email address already exists.'
      });
    }

    // Hash Password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Insert User
    const [userResult] = await connection.query(
      'INSERT INTO users (email, password, role) VALUES (?, ?, ?)',
      [email, hashedPassword, 'employee']
    );
    const userId = userResult.insertId;

    // Insert Employee profile
    const [employeeResult] = await connection.query(
      'INSERT INTO employees (user_id, first_name, last_name, phone, department) VALUES (?, ?, ?, ?, ?)',
      [userId, firstName, lastName, phone || null, department || null]
    );

    await connection.commit();

    res.status(201).json({
      status: 'success',
      message: 'Employee created successfully.',
      data: {
        id: employeeResult.insertId,
        userId,
        email,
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

// @desc    Update employee details
// @route   PUT /api/employees/:id
// @access  Protected (Admin only)
export const updateEmployee = async (req, res, next) => {
  const { id } = req.params;
  const { email, firstName, lastName, phone, department, password } = req.body;

  if (!email || !firstName || !lastName) {
    return res.status(400).json({
      status: 'error',
      message: 'Email, first name, and last name are required.'
    });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Find employee and associated user_id
    const [employees] = await connection.query('SELECT user_id FROM employees WHERE id = ?', [id]);
    if (employees.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        status: 'error',
        message: 'Employee profile not found'
      });
    }
    const userId = employees[0].user_id;

    // 2. Check if email is updated and unique
    const [existing] = await connection.query(
      'SELECT id FROM users WHERE email = ? AND id != ?',
      [email, userId]
    );
    if (existing.length > 0) {
      await connection.rollback();
      return res.status(400).json({
        status: 'error',
        message: 'This email is already in use by another account.'
      });
    }

    // 3. Update User credentials
    if (password && password.trim().length >= 6) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);
      await connection.query(
        'UPDATE users SET email = ?, password = ? WHERE id = ?',
        [email, hashedPassword, userId]
      );
    } else {
      await connection.query(
        'UPDATE users SET email = ? WHERE id = ?',
        [email, userId]
      );
    }

    // 4. Update Employee profile details
    await connection.query(
      `UPDATE employees 
       SET first_name = ?, last_name = ?, phone = ?, department = ? 
       WHERE id = ?`,
      [firstName, lastName, phone || null, department || null, id]
    );

    await connection.commit();

    res.status(200).json({
      status: 'success',
      message: 'Employee updated successfully.',
      data: {
        id: parseInt(id),
        email,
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

// @desc    Delete employee profile and credentials
// @route   DELETE /api/employees/:id
// @access  Protected (Admin only)
export const deleteEmployee = async (req, res, next) => {
  const { id } = req.params;
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Get associated user ID
    const [employees] = await connection.query('SELECT user_id FROM employees WHERE id = ?', [id]);
    if (employees.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        status: 'error',
        message: 'Employee profile not found'
      });
    }
    const userId = employees[0].user_id;

    // Prevent Admin from deleting themselves
    if (userId === req.user.id) {
      await connection.rollback();
      return res.status(400).json({
        status: 'error',
        message: 'Forbidden: Admins cannot delete their own profile.'
      });
    }

    // 2. Delete user (This cascade-deletes the employee profile automatically due to foreign keys)
    await connection.query('DELETE FROM users WHERE id = ?', [userId]);

    await connection.commit();

    res.status(200).json({
      status: 'success',
      message: 'Employee deleted successfully.'
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};
