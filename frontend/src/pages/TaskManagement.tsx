import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAppSelector } from '../store/hooks';
import api from '../services/api';
import { 
  ClipboardList, Plus, Search, Calendar, ChevronLeft, ChevronRight, 
  CheckCircle2, Clock, Trash2, Edit3, X, Loader2, ArrowLeft, User, Download,
  FileSpreadsheet, FileText
} from 'lucide-react';

interface Task {
  id: number;
  title: string;
  description: string | null;
  assigned_to: number | null;
  status: 'pending' | 'in_progress' | 'completed';
  priority: 'low' | 'medium' | 'high';
  start_date: string;
  due_date: string;
  file_path: string | null;
  first_name: string | null;
  last_name: string | null;
  department: string | null;
  creator_email: string | null;
}

interface EmployeeOption {
  id: number;
  first_name: string;
  last_name: string;
  department: string | null;
}

const TaskManagement: React.FC = () => {
  const { user } = useAppSelector((state) => state.auth);
  const isAdmin = user?.role === 'admin';

  // Task list and filters
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const sortBy = 'due_date';
  const sortOrder = 'ASC';

  // Employee options for assignment dropdown
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<number | null>(null);

  // Form states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedTo, setAssignedTo] = useState<string>('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [status, setStatus] = useState<Task['status']>('pending');
  const [startDate, setStartDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [file, setFile] = useState<File | null>(null);

  const fetchTasks = async () => {
    try {
      setIsLoading(true);
      const res = await api.get('/tasks', {
        params: {
          search: search || undefined,
          status: statusFilter || undefined,
          priority: priorityFilter || undefined,
          assignedTo: assigneeFilter || undefined,
          sortBy,
          sortOrder,
          page,
          limit: 6
        }
      });
      setTasks(res.data.data.tasks);
      setTotalPages(res.data.data.pagination.totalPages);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load tasks list.');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchEmployeeOptions = async () => {
    if (!isAdmin) return;
    try {
      // Query with a high limit to get all employees for dropdown options
      const res = await api.get('/employees', { params: { limit: 1000 } });
      setEmployees(res.data.data.employees);
    } catch (err) {
      console.error('Failed to load employee list for selection options.');
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [search, statusFilter, priorityFilter, assigneeFilter, page, sortBy, sortOrder]);

  useEffect(() => {
    fetchEmployeeOptions();
  }, []);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setPage(1);
  };


  const clearForm = () => {
    setTitle('');
    setDescription('');
    setAssignedTo('');
    setPriority('medium');
    setStatus('pending');
    setStartDate('');
    setDueDate('');
    setSelectedTaskId(null);
    setFormErrors([]);
    setFile(null);
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: string[] = [];

    if (!title.trim()) errors.push('Task title is required.');
    if (!startDate) errors.push('Start date is required.');
    if (!dueDate) errors.push('Due date is required.');
    if (startDate && dueDate && new Date(dueDate) < new Date(startDate)) {
      errors.push('Due date cannot be earlier than start date.');
    }

    if (errors.length > 0) {
      setFormErrors(errors);
      return;
    }

    try {
      setFormLoading(true);
      setFormErrors([]);

      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      if (assignedTo) formData.append('assignedTo', assignedTo);
      formData.append('priority', priority);
      formData.append('startDate', startDate);
      formData.append('dueDate', dueDate);
      if (file) {
        formData.append('file', file);
      }

      await api.post('/tasks', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setShowAddModal(false);
      clearForm();
      fetchTasks();
    } catch (err: any) {
      setFormErrors([err.response?.data?.message || 'Failed to create task.']);
    } finally {
      setFormLoading(false);
    }
  };

  const openEditModal = (task: Task) => {
    setSelectedTaskId(task.id);
    setTitle(task.title);
    setDescription(task.description || '');
    setAssignedTo(task.assigned_to ? task.assigned_to.toString() : '');
    setPriority(task.priority);
    setStatus(task.status);
    
    // Format dates to YYYY-MM-DD
    setStartDate(task.start_date.split('T')[0]);
    setDueDate(task.due_date.split('T')[0]);
    
    setFormErrors([]);
    setShowEditModal(true);
  };

  const handleEditTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: string[] = [];

    if (!title.trim()) errors.push('Task title is required.');
    if (!startDate) errors.push('Start date is required.');
    if (!dueDate) errors.push('Due date is required.');
    if (startDate && dueDate && new Date(dueDate) < new Date(startDate)) {
      errors.push('Due date cannot be earlier than start date.');
    }

    if (errors.length > 0) {
      setFormErrors(errors);
      return;
    }

    try {
      setFormLoading(true);
      setFormErrors([]);

      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      if (assignedTo) formData.append('assignedTo', assignedTo);
      formData.append('priority', priority);
      formData.append('status', status);
      formData.append('startDate', startDate);
      formData.append('dueDate', dueDate);
      if (file) {
        formData.append('file', file);
      }

      await api.put(`/tasks/${selectedTaskId}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setShowEditModal(false);
      clearForm();
      fetchTasks();
    } catch (err: any) {
      setFormErrors([err.response?.data?.message || 'Failed to update task.']);
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteTask = async (id: number) => {
    try {
      setIsLoading(true);
      await api.delete(`/tasks/${id}`);
      setShowDeleteConfirm(null);
      fetchTasks();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete task.');
      setIsLoading(false);
    }
  };

  const handleDownload = (taskId: number, originalPath: string | null) => {
    if (!originalPath) return;
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    const baseUrl = api.defaults.baseURL || 'http://localhost:5000/api';
    window.location.href = `${baseUrl}/tasks/${taskId}/download?token=${token}`;
  };

  const handleExportCSV = () => {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    const baseUrl = api.defaults.baseURL || 'http://localhost:5000/api';
    window.location.href = `${baseUrl}/reports/tasks/csv?token=${token}`;
  };

  const handleExportExcel = () => {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    const baseUrl = api.defaults.baseURL || 'http://localhost:5000/api';
    window.location.href = `${baseUrl}/reports/tasks/excel?token=${token}`;
  };

  // Quick status updates for employees
  const handleUpdateStatus = async (id: number, nextStatus: Task['status']) => {
    try {
      await api.put(`/tasks/${id}`, { status: nextStatus });
      fetchTasks();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update task status.');
    }
  };

  const getStatusBadge = (status: Task['status'], dueDate: string) => {
    const isOverdue = status !== 'completed' && new Date(dueDate) < new Date();
    if (isOverdue) {
      return <span style={{ ...styles.badge, background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444' }}>OVERDUE</span>;
    }
    switch (status) {
      case 'completed':
        return <span style={{ ...styles.badge, background: 'rgba(16, 185, 129, 0.15)', color: '#10b981' }}>COMPLETED</span>;
      case 'in_progress':
        return <span style={{ ...styles.badge, background: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6' }}>IN PROGRESS</span>;
      default:
        return <span style={{ ...styles.badge, background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b' }}>PENDING</span>;
    }
  };

  const getPriorityBadge = (priority: Task['priority']) => {
    switch (priority) {
      case 'high':
        return <span style={{ ...styles.badge, background: 'rgba(239, 68, 68, 0.1)', color: '#f87171' }}>HIGH</span>;
      case 'medium':
        return <span style={{ ...styles.badge, background: 'rgba(59, 130, 246, 0.1)', color: '#60a5fa' }}>MEDIUM</span>;
      default:
        return <span style={{ ...styles.badge, background: 'rgba(16, 185, 129, 0.1)', color: '#34d399' }}>LOW</span>;
    }
  };

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerTitleArea}>
          <Link to="/dashboard" style={styles.backLink}>
            <ArrowLeft size={16} /> Back to Dashboard
          </Link>
          <div style={styles.headerTitleRow}>
            <div style={styles.iconBox}>
              <ClipboardList size={24} color="var(--primary-color)" />
            </div>
            <div>
              <h1 style={styles.title}>Project Tasks</h1>
              <p style={styles.subtitle}>
                {isAdmin ? 'Manage, assign, and review project workflows' : 'Track and update your personal assignments'}
              </p>
            </div>
          </div>
        </div>
        <div style={styles.headerActionsGroup}>
          {isAdmin && (
            <>
              <button style={styles.exportBtn} onClick={handleExportCSV} title="Export CSV Report">
                <FileText size={16} /> Export CSV
              </button>
              <button style={styles.exportBtn} onClick={handleExportExcel} title="Export Excel Report">
                <FileSpreadsheet size={16} /> Export Excel
              </button>
            </>
          )}
          <button style={styles.addBtn} onClick={() => { clearForm(); setShowAddModal(true); }}>
            <Plus size={16} /> Create Task
          </button>
        </div>
      </div>

      {error && (
        <div style={styles.errorBox}>
          <p style={styles.errorText}>• {error}</p>
        </div>
      )}

      {/* Filter Row */}
      <div style={styles.filterRow}>
        <div style={styles.searchWrapper}>
          <Search size={16} color="var(--text-secondary)" style={styles.searchIcon} />
          <input
            type="text"
            placeholder="Search by title, description..."
            value={search}
            onChange={handleSearchChange}
            style={styles.searchInput}
          />
        </div>

        <div style={styles.filtersGroup}>
          <select 
            value={statusFilter} 
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            style={styles.select}
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>

          <select 
            value={priorityFilter} 
            onChange={(e) => { setPriorityFilter(e.target.value); setPage(1); }}
            style={styles.select}
          >
            <option value="">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>

          {isAdmin && (
            <select 
              value={assigneeFilter} 
              onChange={(e) => { setAssigneeFilter(e.target.value); setPage(1); }}
              style={styles.select}
            >
              <option value="">All Assignees</option>
              {employees.map(emp => (
                <option key={emp.id} value={emp.id}>
                  {emp.first_name} {emp.last_name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Main Grid */}
      {isLoading ? (
        <div style={styles.loaderArea}>
          <Loader2 size={36} className="spinner" style={styles.spin} />
          <p style={{ marginTop: '12px', color: 'var(--text-secondary)' }}>Loading project tasks...</p>
        </div>
      ) : tasks.length === 0 ? (
        <div style={styles.emptyState}>
          <ClipboardList size={48} color="var(--text-muted)" />
          <p style={{ marginTop: '12px' }}>No tasks found matching criteria.</p>
        </div>
      ) : (
        <>
          <div style={styles.taskGrid}>
            {tasks.map((task) => {
              const isOverdue = task.status !== 'completed' && new Date(task.due_date) < new Date();
              return (
                <div key={task.id} style={styles.taskCard}>
                  <div style={styles.cardHeader}>
                    <span style={styles.cardTitle}>{task.title}</span>
                    <div style={styles.badgesCol}>
                      {getPriorityBadge(task.priority)}
                      {getStatusBadge(task.status, task.due_date)}
                    </div>
                  </div>

                  <p style={styles.cardDesc}>{task.description || 'No description provided.'}</p>

                  <div style={styles.cardInfoCol}>
                    <div style={styles.infoRow}>
                      <Calendar size={14} color="var(--text-secondary)" />
                      <span style={styles.infoText}>
                        Start: {new Date(task.start_date).toLocaleDateString()}
                      </span>
                    </div>
                    <div style={styles.infoRow}>
                      <Calendar size={14} color={isOverdue ? '#f87171' : 'var(--text-secondary)'} />
                      <span style={{ ...styles.infoText, color: isOverdue ? '#f87171' : 'var(--text-primary)' }}>
                        Due: {new Date(task.due_date).toLocaleDateString()}
                      </span>
                    </div>
                    {isAdmin && (
                      <div style={styles.infoRow}>
                        <User size={14} color="var(--text-secondary)" />
                        <span style={styles.infoText}>
                          Assignee: {task.first_name ? `${task.first_name} ${task.last_name}` : <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>}
                        </span>
                      </div>
                    )}
                    {task.file_path && (
                      <div style={styles.infoRow}>
                        <Download size={14} color="var(--primary-color)" />
                        <button
                          type="button"
                          onClick={() => handleDownload(task.id, task.file_path)}
                          style={styles.downloadLinkBtn}
                        >
                          Download Attachment
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Action Controls */}
                  <div style={styles.cardFooter}>
                    {isAdmin ? (
                      <div style={styles.adminActions}>
                        <button 
                          style={styles.editActionBtn} 
                          onClick={() => openEditModal(task)}
                          disabled={task.status === 'completed'}
                          title={task.status === 'completed' ? 'Completed tasks cannot be edited' : ''}
                        >
                          <Edit3 size={14} /> Edit
                        </button>
                        <button style={styles.deleteActionBtn} onClick={() => setShowDeleteConfirm(task.id)}>
                          <Trash2 size={14} /> Delete
                        </button>
                      </div>
                    ) : (
                      // Employee Controls
                      <div style={styles.empActions}>
                        {task.status === 'pending' && (
                          <button 
                            style={{ ...styles.actionBtn, background: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa' }}
                            onClick={() => handleUpdateStatus(task.id, 'in_progress')}
                          >
                            <Clock size={12} /> Start Progress
                          </button>
                        )}
                        {task.status === 'in_progress' && (
                          <button 
                            style={{ ...styles.actionBtn, background: 'rgba(16, 185, 129, 0.15)', color: '#34d399' }}
                            onClick={() => handleUpdateStatus(task.id, 'completed')}
                          >
                            <CheckCircle2 size={12} /> Complete Task
                          </button>
                        )}
                        {task.status === 'completed' && (
                          <span style={styles.lockedText}>Locked (Completed)</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div style={styles.pagination}>
              <button 
                style={styles.pageBtn} 
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                <ChevronLeft size={16} /> Prev
              </button>
              <span style={styles.pageIndicator}>Page {page} of {totalPages}</span>
              <button 
                style={styles.pageBtn} 
                disabled={page === totalPages}
                onClick={() => setPage(page + 1)}
              >
                Next <ChevronRight size={16} />
              </button>
            </div>
          )}
        </>
      )}

      {/* --- ADD TASK MODAL --- */}
      {showAddModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>Create New Task</h3>
              <button style={styles.closeBtn} onClick={() => setShowAddModal(false)}>
                <X size={20} />
              </button>
            </div>

            {formErrors.length > 0 && (
              <div style={styles.modalErrorBox}>
                {formErrors.map((err, idx) => (
                  <p key={idx} style={styles.errorText}>• {err}</p>
                ))}
              </div>
            )}

            <form onSubmit={handleCreateTask} style={styles.modalForm}>
              <div style={styles.modalInputGroup}>
                <label style={styles.modalLabel}>Task Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  style={styles.modalInput}
                  placeholder="Task specifications summary"
                />
              </div>

              <div style={styles.modalInputGroup}>
                <label style={styles.modalLabel}>Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  style={{ ...styles.modalInput, height: '80px', resize: 'vertical' }}
                  placeholder="Enter details on what is expected..."
                />
              </div>

              <div style={styles.formRow}>
                {isAdmin ? (
                  <div style={styles.modalInputGroup}>
                    <label style={styles.modalLabel}>Assignee</label>
                    <select
                      value={assignedTo}
                      onChange={(e) => setAssignedTo(e.target.value)}
                      style={styles.modalInput}
                    >
                      <option value="">Unassigned</option>
                      {employees.map(emp => (
                        <option key={emp.id} value={emp.id}>
                          {emp.first_name} {emp.last_name} ({emp.department || 'General'})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div style={styles.modalInputGroup}>
                    <label style={styles.modalLabel}>Assignee</label>
                    <input
                      type="text"
                      value="Assigned to Self (Auto)"
                      disabled
                      style={{ ...styles.modalInput, opacity: 0.7, background: 'rgba(255, 255, 255, 0.05)' }}
                    />
                  </div>
                )}
                <div style={styles.modalInputGroup}>
                  <label style={styles.modalLabel}>Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as any)}
                    style={styles.modalInput}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <div style={styles.formRow}>
                <div style={styles.modalInputGroup}>
                  <label style={styles.modalLabel}>Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    style={styles.modalInput}
                  />
                </div>
                <div style={styles.modalInputGroup}>
                  <label style={styles.modalLabel}>Due Date</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    style={styles.modalInput}
                  />
                </div>
              </div>

              <div style={styles.modalInputGroup}>
                <label style={styles.modalLabel}>Attachment Document (Optional, PDF/ZIP/Images max 5MB)</label>
                <input
                  type="file"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  style={styles.modalInput}
                />
              </div>

              <div style={styles.modalFooter}>
                <button type="button" style={styles.cancelBtn} onClick={() => setShowAddModal(false)}>
                  Cancel
                </button>
                <button type="submit" style={styles.saveBtn} disabled={formLoading}>
                  {formLoading ? <Loader2 size={16} className="spinner" style={styles.spin} /> : 'Save Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- EDIT TASK MODAL --- */}
      {showEditModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>Update Task Specifications</h3>
              <button style={styles.closeBtn} onClick={() => setShowEditModal(false)}>
                <X size={20} />
              </button>
            </div>

            {formErrors.length > 0 && (
              <div style={styles.modalErrorBox}>
                {formErrors.map((err, idx) => (
                  <p key={idx} style={styles.errorText}>• {err}</p>
                ))}
              </div>
            )}

            <form onSubmit={handleEditTask} style={styles.modalForm}>
              <div style={styles.modalInputGroup}>
                <label style={styles.modalLabel}>Task Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  style={styles.modalInput}
                />
              </div>

              <div style={styles.modalInputGroup}>
                <label style={styles.modalLabel}>Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  style={{ ...styles.modalInput, height: '80px', resize: 'vertical' }}
                />
              </div>

              <div style={styles.formRow}>
                <div style={styles.modalInputGroup}>
                  <label style={styles.modalLabel}>Assignee</label>
                  <select
                    value={assignedTo}
                    onChange={(e) => setAssignedTo(e.target.value)}
                    style={styles.modalInput}
                  >
                    <option value="">Unassigned</option>
                    {employees.map(emp => (
                      <option key={emp.id} value={emp.id}>
                        {emp.first_name} {emp.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div style={styles.modalInputGroup}>
                  <label style={styles.modalLabel}>Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as any)}
                    style={styles.modalInput}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <div style={styles.formRow}>
                <div style={styles.modalInputGroup}>
                  <label style={styles.modalLabel}>Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    style={styles.modalInput}
                  />
                </div>
                <div style={styles.modalInputGroup}>
                  <label style={styles.modalLabel}>Due Date</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    style={styles.modalInput}
                  />
                </div>
              </div>

              <div style={styles.modalInputGroup}>
                <label style={styles.modalLabel}>Task Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  style={styles.modalInput}
                >
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed (Locks edits)</option>
                </select>
              </div>

              <div style={styles.modalInputGroup}>
                <label style={styles.modalLabel}>Replace Attachment Document (Optional)</label>
                <input
                  type="file"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  style={styles.modalInput}
                />
              </div>

              <div style={styles.modalFooter}>
                <button type="button" style={styles.cancelBtn} onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" style={styles.saveBtn} disabled={formLoading}>
                  {formLoading ? <Loader2 size={16} className="spinner" style={styles.spin} /> : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- DELETE CONFIRM MODAL --- */}
      {showDeleteConfirm && (
        <div style={styles.modalOverlay}>
          <div style={styles.confirmCard}>
            <h3 style={styles.confirmTitle}>Delete Task permanently?</h3>
            <p style={styles.confirmText}>
              Are you sure you want to delete this task? This action will permanently remove it from the system records. This cannot be undone.
            </p>
            <div style={styles.confirmFooter}>
              <button style={styles.cancelBtn} onClick={() => setShowDeleteConfirm(null)}>
                Cancel
              </button>
              <button 
                style={{ ...styles.saveBtn, background: '#ef4444' }} 
                onClick={() => handleDeleteTask(showDeleteConfirm)}
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const styles = {
  container: {
    padding: '20px 0',
    width: '100%',
    animation: 'fadeIn 0.5s ease',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '30px',
  },
  headerTitleArea: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '8px',
  },
  backLink: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    color: 'var(--primary-color)',
    textDecoration: 'none',
    fontSize: '13px',
    fontWeight: '600',
  },
  headerTitleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
  },
  iconBox: {
    background: 'rgba(99, 102, 241, 0.1)',
    width: '48px',
    height: '48px',
    borderRadius: '12px',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: '24px',
    fontWeight: '800',
    color: 'var(--text-primary)',
  },
  subtitle: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
    marginTop: '2px',
  },
  addBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '12px 20px',
    borderRadius: '8px',
    background: 'var(--primary-color)',
    color: '#ffffff',
    border: 'none',
    fontWeight: '700',
    fontSize: '14px',
    cursor: 'pointer',
    transition: 'background var(--transition-speed)',
  },
  filterRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '20px',
    marginBottom: '30px',
    flexWrap: 'wrap' as const,
  },
  searchWrapper: {
    position: 'relative' as const,
    maxWidth: '360px',
    width: '100%',
  },
  searchIcon: {
    position: 'absolute' as const,
    left: '16px',
    top: '50%',
    transform: 'translateY(-50%)',
  },
  searchInput: {
    width: '100%',
    padding: '10px 16px 10px 42px',
    borderRadius: '8px',
    background: 'var(--card-bg)',
    border: '1px solid var(--border-color)',
    color: 'var(--text-primary)',
    fontSize: '14px',
    outline: 'none',
  },
  filtersGroup: {
    display: 'flex',
    gap: '12px',
    flexWrap: 'wrap' as const,
  },
  select: {
    padding: '10px 16px',
    borderRadius: '8px',
    background: 'var(--card-bg)',
    border: '1px solid var(--border-color)',
    color: 'var(--text-primary)',
    fontSize: '13px',
    outline: 'none',
    cursor: 'pointer',
  },
  taskGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
    gap: '24px',
    marginBottom: '30px',
  },
  taskCard: {
    background: 'var(--card-bg)',
    backdropFilter: 'blur(10px)',
    border: '1px solid var(--border-color)',
    borderRadius: '16px',
    padding: '24px',
    boxShadow: 'var(--card-shadow)',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '16px',
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '16px',
  },
  cardTitle: {
    fontSize: '17px',
    fontWeight: '750',
    color: 'var(--text-primary)',
    lineHeight: '1.4',
  },
  badgesCol: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '6px',
    alignItems: 'flex-end',
  },
  badge: {
    padding: '2px 8px',
    borderRadius: '6px',
    fontSize: '10px',
    fontWeight: '800',
    letterSpacing: '0.5px',
  },
  cardDesc: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
    lineHeight: '1.5',
    flex: '1',
  },
  cardInfoCol: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '8px',
    background: 'rgba(255, 255, 255, 0.01)',
    borderRadius: '8px',
    padding: '12px 16px',
    border: '1px solid var(--border-color)',
  },
  infoText: {
    fontSize: '12px',
    fontWeight: '550',
    color: 'var(--text-primary)',
  },
  cardFooter: {
    borderTop: '1px solid var(--border-color)',
    paddingTop: '16px',
  },
  adminActions: {
    display: 'flex',
    justifyContent: 'space-between',
  },
  editActionBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--primary-color)',
    fontWeight: '600',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '13px',
    '&:disabled': {
      opacity: 0.3,
      cursor: 'not-allowed',
    }
  },
  downloadLinkBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--primary-color)',
    fontSize: '12px',
    fontWeight: '600',
    cursor: 'pointer',
    padding: '0',
    textDecoration: 'underline',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
  },
  headerActionsGroup: {
    display: 'flex',
    gap: '12px',
    alignItems: 'center',
  },
  exportBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '12px 20px',
    borderRadius: '8px',
    background: 'var(--secondary-color)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-color)',
    fontWeight: '700',
    fontSize: '14px',
    cursor: 'pointer',
    transition: 'all var(--transition-speed)',
    '&:hover': {
      background: 'rgba(255, 255, 255, 0.03)',
    }
  },
  deleteActionBtn: {
    background: 'none',
    border: 'none',
    color: '#ef4444',
    fontWeight: '600',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '13px',
  },
  empActions: {
    display: 'flex',
    justifyContent: 'center',
  },
  actionBtn: {
    padding: '8px 16px',
    borderRadius: '8px',
    border: 'none',
    fontWeight: '600',
    fontSize: '13px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    transition: 'all 0.2s',
  },
  lockedText: {
    fontSize: '12px',
    color: 'var(--text-muted)',
    fontWeight: '600',
  },
  pagination: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 24px',
    background: 'var(--card-bg)',
    border: '1px solid var(--border-color)',
    borderRadius: '12px',
  },
  pageBtn: {
    background: 'var(--secondary-color)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-color)',
    borderRadius: '8px',
    padding: '8px 16px',
    fontWeight: '600',
    fontSize: '13px',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    cursor: 'pointer',
    '&:disabled': {
      opacity: 0.4,
      cursor: 'not-allowed',
    }
  },
  pageIndicator: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
  },
  loaderArea: {
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    justifyContent: 'center',
    padding: '80px 0',
  },
  spin: {
    animation: 'spin 1s linear infinite',
  },
  errorBox: {
    background: 'rgba(239, 68, 68, 0.1)',
    border: '1px solid rgba(239, 68, 68, 0.2)',
    borderRadius: '8px',
    padding: '12px 16px',
    marginBottom: '20px',
  },
  errorText: {
    color: '#f87171',
    fontSize: '13px',
  },
  infoRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  emptyState: {
    background: 'var(--card-bg)',
    border: '1px dashed var(--border-color)',
    borderRadius: '16px',
    padding: '60px 20px',
    textAlign: 'center' as const,
    color: 'var(--text-secondary)',
    fontSize: '14px',
  },

  // Modals
  modalOverlay: {
    position: 'fixed' as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(5, 5, 10, 0.75)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
    padding: '20px',
  },
  modalCard: {
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border-color)',
    boxShadow: 'var(--card-shadow)',
    borderRadius: '16px',
    maxWidth: '500px',
    width: '100%',
    padding: '30px',
    position: 'relative' as const,
    animation: 'fadeIn 0.3s ease',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
  },
  modalTitle: {
    fontSize: '18px',
    fontWeight: '800',
    color: 'var(--text-primary)',
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
  },
  modalForm: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '16px',
  },
  formRow: {
    display: 'flex',
    gap: '16px',
  },
  modalInputGroup: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '6px',
    flex: 1,
  },
  modalLabel: {
    fontSize: '12px',
    fontWeight: '600',
    color: 'var(--text-secondary)',
  },
  modalInput: {
    width: '100%',
    padding: '10px 14px',
    borderRadius: '8px',
    background: 'rgba(255, 255, 255, 0.02)',
    border: '1px solid var(--border-color)',
    color: 'var(--text-primary)',
    fontSize: '14px',
    outline: 'none',
  },
  modalFooter: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '12px',
    marginTop: '20px',
    borderTop: '1px solid var(--border-color)',
    paddingTop: '20px',
  },
  cancelBtn: {
    background: 'var(--secondary-color)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-color)',
    borderRadius: '8px',
    padding: '10px 20px',
    fontWeight: '600',
    fontSize: '14px',
    cursor: 'pointer',
  },
  saveBtn: {
    background: 'var(--primary-color)',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    padding: '10px 20px',
    fontWeight: '700',
    fontSize: '14px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  modalErrorBox: {
    background: 'rgba(239, 68, 68, 0.08)',
    border: '1px solid rgba(239, 68, 68, 0.15)',
    borderRadius: '8px',
    padding: '10px 14px',
    marginBottom: '16px',
  },

  // Confirm delete modal
  confirmCard: {
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: '16px',
    maxWidth: '400px',
    width: '100%',
    padding: '30px',
    textAlign: 'center' as const,
    boxShadow: 'var(--card-shadow)',
  },
  confirmTitle: {
    fontSize: '18px',
    fontWeight: '800',
    color: 'var(--text-primary)',
    marginBottom: '12px',
  },
  confirmText: {
    fontSize: '14px',
    color: 'var(--text-secondary)',
    lineHeight: '1.5',
    marginBottom: '24px',
  },
  confirmFooter: {
    display: 'flex',
    justifyContent: 'center',
    gap: '12px',
  }
};

export default TaskManagement;
