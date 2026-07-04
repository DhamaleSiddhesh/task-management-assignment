import pool from '../config/db.js';
import path from 'path';
import fs from 'fs';
import csvWriterPkg from 'csv-writer';
import XLSX from 'xlsx';

const { createObjectCsvWriter } = csvWriterPkg;

// Helper: Query all tasks with detailed assignee and creator data
const fetchAllTasksForReport = async () => {
  const query = `
    SELECT t.id, t.title, t.description, t.status, t.priority, t.start_date, t.due_date, 
           CONCAT(e.first_name, ' ', e.last_name) as assignee_name, u.email as creator_email, t.created_at
    FROM tasks t
    LEFT JOIN employees e ON t.assigned_to = e.id
    LEFT JOIN users u ON t.created_by = u.id
    ORDER BY t.created_at DESC
  `;
  const [tasks] = await pool.query(query);
  return tasks;
};

// @desc    Export all tasks to CSV
// @route   GET /api/reports/tasks/csv
// @access  Protected (Admin only)
export const exportTasksToCSV = async (req, res, next) => {
  try {
    const tasks = await fetchAllTasksForReport();

    const uploadDir = path.resolve('backend/uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const tempFilePath = path.join(uploadDir, `tasks-report-${Date.now()}.csv`);

    const csvWriter = createObjectCsvWriter({
      path: tempFilePath,
      header: [
        { id: 'id', title: 'Task ID' },
        { id: 'title', title: 'Title' },
        { id: 'description', title: 'Description' },
        { id: 'status', title: 'Status' },
        { id: 'priority', title: 'Priority' },
        { id: 'start_date', title: 'Start Date' },
        { id: 'due_date', title: 'Due Date' },
        { id: 'assignee_name', title: 'Assigned Employee' },
        { id: 'creator_email', title: 'Created By' },
        { id: 'created_at', title: 'Created At' }
      ]
    });

    const records = tasks.map(t => ({
      id: t.id,
      title: t.title,
      description: t.description || 'N/A',
      status: t.status.toUpperCase(),
      priority: t.priority.toUpperCase(),
      start_date: t.start_date ? new Date(t.start_date).toISOString().split('T')[0] : 'N/A',
      due_date: t.due_date ? new Date(t.due_date).toISOString().split('T')[0] : 'N/A',
      assignee_name: t.assignee_name || 'Unassigned',
      creator_email: t.creator_email || 'System',
      created_at: t.created_at ? new Date(t.created_at).toLocaleString() : 'N/A'
    }));

    await csvWriter.writeRecords(records);

    res.download(tempFilePath, 'tasks-report.csv', (err) => {
      if (err) {
        console.error('Error sending CSV download:', err.message);
      }
      // Delete temporary file from backend uploads directory
      fs.unlink(tempFilePath, (unlinkErr) => {
        if (unlinkErr) console.error('Failed to unlink temporary CSV report:', unlinkErr.message);
      });
    });

  } catch (error) {
    next(error);
  }
};

// @desc    Export all tasks to Excel
// @route   GET /api/reports/tasks/excel
// @access  Protected (Admin only)
export const exportTasksToExcel = async (req, res, next) => {
  try {
    const tasks = await fetchAllTasksForReport();

    const data = tasks.map(t => ({
      'Task ID': t.id,
      'Title': t.title,
      'Description': t.description || 'N/A',
      'Status': t.status.toUpperCase(),
      'Priority': t.priority.toUpperCase(),
      'Start Date': t.start_date ? new Date(t.start_date).toISOString().split('T')[0] : 'N/A',
      'Due Date': t.due_date ? new Date(t.due_date).toISOString().split('T')[0] : 'N/A',
      'Assigned Employee': t.assignee_name || 'Unassigned',
      'Created By': t.creator_email || 'System',
      'Created At': t.created_at ? new Date(t.created_at).toLocaleString() : 'N/A'
    }));

    // Create workbook & sheet
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Tasks Log');

    // Compile Excel Sheet in-memory as a binary Buffer
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' });

    // Stream download directly
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="tasks-report.xlsx"');
    res.send(excelBuffer);

  } catch (error) {
    next(error);
  }
};
