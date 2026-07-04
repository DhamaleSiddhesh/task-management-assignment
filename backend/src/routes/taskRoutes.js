import express from 'express';
import { 
  getTasks, 
  getTaskById, 
  createTask, 
  updateTask, 
  deleteTask,
  downloadTaskFile
} from '../controllers/taskController.js';
import { protect, isAdmin } from '../middleware/authMiddleware.js';
import { uploadSingle } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.route('/')
  .get(protect, getTasks)
  .post(protect, uploadSingle, createTask);

router.route('/:id')
  .get(protect, getTaskById)
  .put(protect, uploadSingle, updateTask)
  .delete(protect, isAdmin, deleteTask);

router.get('/:id/download', protect, downloadTaskFile);

export default router;
