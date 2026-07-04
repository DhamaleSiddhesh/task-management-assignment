import pool from '../config/db.js';

// Internal Helper: Create a notification
export const createNotificationHelper = async (userId, message) => {
  try {
    await pool.query(
      'INSERT INTO notifications (user_id, message, is_read) VALUES (?, ?, ?)',
      [userId, message, false]
    );
    console.log(`Notification created for user ${userId}: "${message}"`);
  } catch (error) {
    console.error('Error creating notification:', error.message);
  }
};

// @desc    Get all notifications for current user (runs dynamic deadline sweep first)
// @route   GET /api/notifications
// @access  Protected
export const getNotifications = async (req, res, next) => {
  const { id: userId, role, employeeId } = req.user;

  try {
    // 1. Run dynamic "due within 1 day" sweep if the user is an Employee
    if (role === 'employee' && employeeId) {
      const [dueSoonTasks] = await pool.query(
        `SELECT id, title, due_date 
         FROM tasks 
         WHERE assigned_to = ? 
           AND status != 'completed' 
           AND due_date = DATE_ADD(CURDATE(), INTERVAL 1 DAY)`,
        [employeeId]
      );

      for (const task of dueSoonTasks) {
        const deadlineMessage = `Urgent Alert: Task "${task.title}" is due tomorrow!`;
        
        // Check if this deadline notification already exists
        const [existing] = await pool.query(
          'SELECT id FROM notifications WHERE user_id = ? AND message = ?',
          [userId, deadlineMessage]
        );

        if (existing.length === 0) {
          await createNotificationHelper(userId, deadlineMessage);
        }
      }
    }

    // 2. Fetch all notifications
    const [notifications] = await pool.query(
      'SELECT id, message, is_read, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    );

    res.status(200).json({
      status: 'success',
      data: notifications
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark a notification as read
// @route   PUT /api/notifications/:id/read
// @access  Protected
export const markAsRead = async (req, res, next) => {
  const { id } = req.params;
  const userId = req.user.id;

  try {
    const [result] = await pool.query(
      'UPDATE notifications SET is_read = TRUE WHERE id = ? AND user_id = ?',
      [id, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Notification not found or access denied.'
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Notification marked as read.'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark all notifications of the user as read
// @route   PUT /api/notifications/read-all
// @access  Protected
export const markAllAsRead = async (req, res, next) => {
  const userId = req.user.id;

  try {
    await pool.query(
      'UPDATE notifications SET is_read = TRUE WHERE user_id = ?',
      [userId]
    );

    res.status(200).json({
      status: 'success',
      message: 'All notifications marked as read.'
    });
  } catch (error) {
    next(error);
  }
};
