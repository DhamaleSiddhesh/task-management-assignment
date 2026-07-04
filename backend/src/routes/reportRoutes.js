import express from 'express';
import { 
  exportTasksToCSV, 
  exportTasksToExcel 
} from '../controllers/reportController.js';
import { protect, isAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/tasks/csv', protect, isAdmin, exportTasksToCSV);
router.get('/tasks/excel', protect, isAdmin, exportTasksToExcel);

export default router;
