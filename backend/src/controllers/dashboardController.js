import pool from '../config/db.js';

// @desc    Get dashboard statistics for Admin
// @route   GET /api/dashboard/admin
// @access  Protected (Admin only)
export const getAdminStats = async (req, res, next) => {
  try {
    const [[{ total: totalEmployees }]] = await pool.query('SELECT COUNT(*) as total FROM employees');
    const [[{ total: totalTasks }]] = await pool.query('SELECT COUNT(*) as total FROM tasks');
    const [[{ total: completedTasks }]] = await pool.query("SELECT COUNT(*) as total FROM tasks WHERE status = 'completed'");
    const [[{ total: pendingTasks }]] = await pool.query("SELECT COUNT(*) as total FROM tasks WHERE status IN ('pending', 'in_progress')");

    res.status(200).json({
      status: 'success',
      data: {
        totalEmployees,
        totalTasks,
        completedTasks,
        pendingTasks
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get dashboard statistics & task summary for Employee
// @route   GET /api/dashboard/employee
// @access  Protected (Employee only)
export const getEmployeeStats = async (req, res, next) => {
  const employeeId = req.user.employeeId;

  if (!employeeId) {
    return res.status(400).json({
      status: 'error',
      message: 'Employee profile not associated with this user account.'
    });
  }

  try {
    const [[{ total: totalTasks }]] = await pool.query(
      'SELECT COUNT(*) as total FROM tasks WHERE assigned_to = ?',
      [employeeId]
    );
    const [[{ total: completedTasks }]] = await pool.query(
      "SELECT COUNT(*) as total FROM tasks WHERE assigned_to = ? AND status = 'completed'",
      [employeeId]
    );
    const [[{ total: pendingTasks }]] = await pool.query(
      "SELECT COUNT(*) as total FROM tasks WHERE assigned_to = ? AND status IN ('pending', 'in_progress')",
      [employeeId]
    );
    const [[{ total: overdueTasks }]] = await pool.query(
      "SELECT COUNT(*) as total FROM tasks WHERE assigned_to = ? AND status != 'completed' AND due_date < CURDATE()",
      [employeeId]
    );

    // Also fetch the employee's recent tasks for display
    const [recentTasks] = await pool.query(
      `SELECT id, title, description, status, priority, due_date 
       FROM tasks 
       WHERE assigned_to = ? 
       ORDER BY due_date ASC 
       LIMIT 5`,
      [employeeId]
    );

    res.status(200).json({
      status: 'success',
      data: {
        stats: {
          totalTasks,
          completedTasks,
          pendingTasks,
          overdueTasks
        },
        recentTasks
      }
    });
  } catch (error) {
    next(error);
  }
};
