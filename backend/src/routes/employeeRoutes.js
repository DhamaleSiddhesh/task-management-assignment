import express from 'express';
import { 
  getEmployees, 
  getEmployeeById, 
  createEmployee, 
  updateEmployee, 
  deleteEmployee 
} from '../controllers/employeeController.js';
import { protect, isAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/')
  .get(protect, isAdmin, getEmployees)
  .post(protect, isAdmin, createEmployee);

router.route('/:id')
  .get(protect, isAdmin, getEmployeeById)
  .put(protect, isAdmin, updateEmployee)
  .delete(protect, isAdmin, deleteEmployee);

export default router;
