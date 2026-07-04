import pool from '../config/db.js';
import { createNotificationHelper } from './notificationController.js';
import fs from 'fs';
import path from 'path';

// @desc    Get paginated, sorted, and filtered task list
// @route   GET /api/tasks
// @access  Protected
export const getTasks = async (req, res, next) => {
  const { id: userId, role, employeeId } = req.user;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const offset = (page - 1) * limit;

  const search = req.query.search ? `%${req.query.search.trim()}%` : null;
  const status = req.query.status || null;
  const priority = req.query.priority || null;
  const assignedTo = req.query.assignedTo ? parseInt(req.query.assignedTo) : null;

  // Validate sort fields
  const validSortFields = ['due_date', 'priority', 'created_at', 'status'];
  const sortBy = validSortFields.includes(req.query.sortBy) ? req.query.sortBy : 'created_at';
  const sortOrder = req.query.sortOrder === 'ASC' ? 'ASC' : 'DESC';

  try {
    let countQuery = `
      SELECT COUNT(*) as total 
      FROM tasks t 
      LEFT JOIN employees e ON t.assigned_to = e.id
    `;
    let dataQuery = `
      SELECT t.*, e.first_name, e.last_name, e.department, u.email as creator_email 
      FROM tasks t 
      LEFT JOIN employees e ON t.assigned_to = e.id
      LEFT JOIN users u ON t.created_by = u.id
    `;

    const whereClauses = [];
    const queryParams = [];

    // Role-based scoping
    if (role === 'employee') {
      whereClauses.push('t.assigned_to = ?');
      queryParams.push(employeeId);
    } else if (role === 'admin' && assignedTo) {
      whereClauses.push('t.assigned_to = ?');
      queryParams.push(assignedTo);
    }

    // Apply Filter Parameters
    if (status) {
      whereClauses.push('t.status = ?');
      queryParams.push(status);
    }
    if (priority) {
      whereClauses.push('t.priority = ?');
      queryParams.push(priority);
    }
    if (search) {
      whereClauses.push('(t.title LIKE ? OR t.description LIKE ?)');
      queryParams.push(search, search);
    }

    // Assemble WHERE clause
    if (whereClauses.length > 0) {
      const clause = ' WHERE ' + whereClauses.join(' AND ');
      countQuery += clause;
      dataQuery += clause;
    }

    // Get Total Count
    const [[{ total }]] = await pool.query(countQuery, queryParams);

    // Get Paginated Data
    dataQuery += ` ORDER BY t.${sortBy} ${sortOrder} LIMIT ? OFFSET ?`;
    const dataParams = [...queryParams, limit, offset];
    const [tasks] = await pool.query(dataQuery, dataParams);

    res.status(200).json({
      status: 'success',
      data: {
        tasks,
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

// @desc    Get single task details
// @route   GET /api/tasks/:id
// @access  Protected
export const getTaskById = async (req, res, next) => {
  const { id } = req.params;
  const { role, employeeId } = req.user;

  try {
    const [rows] = await pool.query(
      `SELECT t.*, e.first_name, e.last_name, e.department, u.email as creator_email 
       FROM tasks t 
       LEFT JOIN employees e ON t.assigned_to = e.id
       LEFT JOIN users u ON t.created_by = u.id 
       WHERE t.id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Task not found'
      });
    }

    const task = rows[0];

    // Enforce ownership: employees can only view tasks assigned to them
    if (role === 'employee' && task.assigned_to !== employeeId) {
      return res.status(403).json({
        status: 'error',
        message: 'Access denied: You can only view tasks assigned to you.'
      });
    }

    res.status(200).json({
      status: 'success',
      data: task
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new task
// @route   POST /api/tasks
// @access  Protected (Admin only)
export const createTask = async (req, res, next) => {
  const { title, description, assignedTo, priority, startDate, dueDate } = req.body;

  if (!title || !startDate || !dueDate) {
    return res.status(400).json({
      status: 'error',
      message: 'Title, start date, and due date are required.'
    });
  }

  // Business Rule: Due date cannot be before start date
  if (new Date(dueDate) < new Date(startDate)) {
    return res.status(400).json({
      status: 'error',
      message: 'Business Rule Violation: Due date cannot be earlier than start date.'
    });
  }

  // If employee is creating the task, auto-assign it to themselves
  const taskAssignee = req.user.role === 'admin' ? (assignedTo ? parseInt(assignedTo) : null) : req.user.employeeId;

  try {
    // If assigning, verify employee profile exists
    if (taskAssignee) {
      const [emp] = await pool.query('SELECT id FROM employees WHERE id = ?', [taskAssignee]);
      if (emp.length === 0) {
        return res.status(400).json({
          status: 'error',
          message: 'The assigned employee does not exist.'
        });
      }
    }

    const filePath = req.file ? req.file.path : null;

    const [result] = await pool.query(
      `INSERT INTO tasks (title, description, assigned_to, priority, start_date, due_date, file_path, created_by) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [title, description || null, taskAssignee, priority || 'medium', startDate, dueDate, filePath, req.user.id]
    );

    // Notify employee of assignment
    if (taskAssignee) {
      try {
        const [[empUser]] = await pool.query('SELECT user_id FROM employees WHERE id = ?', [taskAssignee]);
        if (empUser) {
          await createNotificationHelper(empUser.user_id, `You have been assigned a new task: "${title}"`);
        }
      } catch (err) {
        console.error('Failed to send task assignment notification:', err.message);
      }
    }

    res.status(201).json({
      status: 'success',
      message: 'Task created successfully.',
      data: {
        id: result.insertId,
        title,
        description,
        assignedTo: taskAssignee,
        priority,
        startDate,
        dueDate,
        filePath,
        createdBy: req.user.id
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update task details or status
// @route   PUT /api/tasks/:id
// @access  Protected
export const updateTask = async (req, res, next) => {
  const { id } = req.params;
  const { role, employeeId } = req.user;
  const { title, description, assignedTo, priority, status, startDate, dueDate } = req.body;

  try {
    // 1. Fetch current task
    const [tasks] = await pool.query('SELECT * FROM tasks WHERE id = ?', [id]);
    if (tasks.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Task not found'
      });
    }

    const task = tasks[0];

    // Enforce ownership: employees can only modify tasks assigned to them
    if (role === 'employee' && task.assigned_to !== employeeId) {
      return res.status(403).json({
        status: 'error',
        message: 'Access denied: You can only update tasks assigned to you.'
      });
    }

    // Business Rule: Completed tasks cannot be edited
    if (task.status === 'completed') {
      return res.status(400).json({
        status: 'error',
        message: 'Business Rule Violation: Completed tasks cannot be edited.'
      });
    }

    // 2. Perform updates based on role
    if (role === 'admin') {
      // Date validations
      const finalStartDate = startDate || task.start_date;
      const finalDueDate = dueDate || task.due_date;

      if (new Date(finalDueDate) < new Date(finalStartDate)) {
        return res.status(400).json({
          status: 'error',
          message: 'Business Rule Violation: Due date cannot be earlier than start date.'
        });
      }

      // If updating assignment, check that employee exists
      if (assignedTo && assignedTo !== task.assigned_to) {
        const [emp] = await pool.query('SELECT id FROM employees WHERE id = ?', [assignedTo]);
        if (emp.length === 0) {
          return res.status(400).json({
            status: 'error',
            message: 'The assigned employee does not exist.'
          });
        }
      }

      // Manage file replacement
      let filePath = task.file_path;
      if (req.file) {
        filePath = req.file.path;
        if (task.file_path) {
          fs.unlink(task.file_path, (err) => {
            if (err) console.error('Failed to delete old task file:', err.message);
          });
        }
      }

      await pool.query(
        `UPDATE tasks 
         SET title = ?, description = ?, assigned_to = ?, priority = ?, status = ?, start_date = ?, due_date = ?, file_path = ? 
         WHERE id = ?`,
        [
          title || task.title,
          description !== undefined ? description : task.description,
          assignedTo !== undefined ? assignedTo : task.assigned_to,
          priority || task.priority,
          status || task.status,
          finalStartDate,
          finalDueDate,
          filePath,
          id
        ]
      );

      // Notification triggers for Admin edits:
      // 1. If assigned employee has changed
      if (assignedTo !== undefined && assignedTo !== task.assigned_to && assignedTo !== null) {
        try {
          const [[empUser]] = await pool.query('SELECT user_id FROM employees WHERE id = ?', [assignedTo]);
          if (empUser) {
            await createNotificationHelper(empUser.user_id, `You have been assigned a new task: "${title || task.title}"`);
          }
        } catch (err) {
          console.error('Failed to send task reassignment notification:', err.message);
        }
      }

      // 2. If status has become completed
      if (status === 'completed' && task.status !== 'completed') {
        try {
          const targetEmp = assignedTo !== undefined ? assignedTo : task.assigned_to;
          let empName = 'An employee';
          if (targetEmp) {
            const [[empProfile]] = await pool.query('SELECT first_name, last_name FROM employees WHERE id = ?', [targetEmp]);
            if (empProfile) empName = `${empProfile.first_name} ${empProfile.last_name}`;
          }
          await createNotificationHelper(task.created_by, `${empName} has completed the task: "${title || task.title}"`);
        } catch (err) {
          console.error('Failed to send task completion notification:', err.message);
        }
      }
    } else {
      // Employees can ONLY update the status field of their own task
      if (!status) {
        return res.status(400).json({
          status: 'error',
          message: 'Employee can only update the task status.'
        });
      }

      // Ensure status is valid
      const validStatuses = ['pending', 'in_progress', 'completed'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          status: 'error',
          message: 'Invalid task status. Must be pending, in_progress, or completed.'
        });
      }

      await pool.query(
        'UPDATE tasks SET status = ? WHERE id = ?',
        [status, id]
      );

      // If status is completed, notify the creator (Admin)
      if (status === 'completed') {
        try {
          const [[empProfile]] = await pool.query('SELECT first_name, last_name FROM employees WHERE id = ?', [employeeId]);
          const empName = empProfile ? `${empProfile.first_name} ${empProfile.last_name}` : 'An employee';
          await createNotificationHelper(task.created_by, `${empName} has completed the task: "${task.title}"`);
        } catch (err) {
          console.error('Failed to send task completion notification:', err.message);
        }
      }
    }

    res.status(200).json({
      status: 'success',
      message: 'Task updated successfully.'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete task
// @route   DELETE /api/tasks/:id
// @access  Protected (Admin only)
export const deleteTask = async (req, res, next) => {
  const { id } = req.params;

  try {
    const [tasks] = await pool.query('SELECT id, file_path FROM tasks WHERE id = ?', [id]);
    if (tasks.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Task not found'
      });
    }

    const task = tasks[0];

    // Delete associated file if it exists
    if (task.file_path) {
      fs.unlink(task.file_path, (err) => {
        if (err) console.error('Failed to delete file on task deletion:', err.message);
      });
    }

    await pool.query('DELETE FROM tasks WHERE id = ?', [id]);

    res.status(200).json({
      status: 'success',
      message: 'Task deleted successfully.'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Download task attachment
// @route   GET /api/tasks/:id/download
// @access  Protected
export const downloadTaskFile = async (req, res, next) => {
  const { id } = req.params;
  const { role, employeeId } = req.user;

  try {
    const [tasks] = await pool.query('SELECT * FROM tasks WHERE id = ?', [id]);
    if (tasks.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Task not found.'
      });
    }

    const task = tasks[0];

    // Enforce ownership: employees can only download attachments of tasks assigned to them
    if (role === 'employee' && task.assigned_to !== employeeId) {
      return res.status(403).json({
        status: 'error',
        message: 'Access denied: You can only download attachments of tasks assigned to you.'
      });
    }

    if (!task.file_path) {
      return res.status(404).json({
        status: 'error',
        message: 'This task does not have any attached files.'
      });
    }

    if (!fs.existsSync(task.file_path)) {
      return res.status(404).json({
        status: 'error',
        message: 'The attached file does not exist on the server.'
      });
    }

    // Extract filename for user download
    const filename = path.basename(task.file_path);

    res.download(task.file_path, filename);
  } catch (error) {
    next(error);
  }
};
