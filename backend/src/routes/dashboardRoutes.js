import express from 'express';
import { getAdminStats, getEmployeeStats } from '../controllers/dashboardController.js';
import { protect, isAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/admin', protect, isAdmin, getAdminStats);
router.get('/employee', protect, getEmployeeStats);

export default router;
