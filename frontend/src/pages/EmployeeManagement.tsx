import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { 
  Users, User, UserPlus, Search, ArrowUpDown, ChevronLeft, ChevronRight, 
  Edit3, Trash2, X, Phone, Mail, Building, Key, Loader2, ArrowLeft 
} from 'lucide-react';

interface Employee {
  id: number;
  user_id: number;
  first_name: string;
  last_name: string;
  email: string;
  department: string | null;
  phone: string | null;
  role: 'admin' | 'employee';
}

const EmployeeManagement: React.FC = () => {
  // Lists & pagination
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Search & Filter state
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState<'ASC' | 'DESC'>('DESC');

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<number | null>(null);

  // Form states
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState('');
  const [password, setPassword] = useState('');
  const [selectedEmpId, setSelectedEmpId] = useState<number | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  const [formErrors, setFormErrors] = useState<string[]>([]);

  // Fetch employees
  const fetchEmployees = async () => {
    try {
      setIsLoading(true);
      const res = await api.get('/employees', {
        params: {
          search: search || undefined,
          sortBy,
          sortOrder,
          page,
          limit: 6
        }
      });
      setEmployees(res.data.data.employees);
      setTotalPages(res.data.data.pagination.totalPages);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch employee list.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, [search, page, sortBy, sortOrder]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setPage(1); // Reset page to 1 on search change
  };

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'ASC' ? 'DESC' : 'ASC');
    } else {
      setSortBy(field);
      setSortOrder('ASC');
    }
    setPage(1);
  };

  // Reset form states
  const clearForm = () => {
    setFirstName('');
    setLastName('');
    setEmail('');
    setPhone('');
    setDepartment('');
    setPassword('');
    setSelectedEmpId(null);
    setFormErrors([]);
  };

  // Create employee
  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: string[] = [];

    if (!firstName.trim()) errors.push('First name is required.');
    if (!lastName.trim()) errors.push('Last name is required.');
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) errors.push('A valid email is required.');
    if (!password || password.length < 6) errors.push('Password must be at least 6 characters.');

    if (errors.length > 0) {
      setFormErrors(errors);
      return;
    }

    try {
      setFormLoading(true);
      setFormErrors([]);
      await api.post('/employees', {
        email, password, firstName, lastName, phone, department
      });
      setShowAddModal(false);
      clearForm();
      fetchEmployees();
    } catch (err: any) {
      setFormErrors([err.response?.data?.message || 'Failed to create employee.']);
    } finally {
      setFormLoading(false);
    }
  };

  // Open edit modal
  const openEditModal = (emp: Employee) => {
    setSelectedEmpId(emp.id);
    setFirstName(emp.first_name);
    setLastName(emp.last_name);
    setEmail(emp.email);
    setPhone(emp.phone || '');
    setDepartment(emp.department || '');
    setPassword(''); // Leave password empty
    setFormErrors([]);
    setShowEditModal(true);
  };

  // Update employee
  const handleEditEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: string[] = [];

    if (!firstName.trim()) errors.push('First name is required.');
    if (!lastName.trim()) errors.push('Last name is required.');
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) errors.push('A valid email is required.');
    if (password && password.length < 6) errors.push('If changing password, it must be at least 6 characters.');

    if (errors.length > 0) {
      setFormErrors(errors);
      return;
    }

    try {
      setFormLoading(true);
      setFormErrors([]);
      await api.put(`/employees/${selectedEmpId}`, {
        email, firstName, lastName, phone, department, 
        password: password.trim() ? password : undefined
      });
      setShowEditModal(false);
      clearForm();
      fetchEmployees();
    } catch (err: any) {
      setFormErrors([err.response?.data?.message || 'Failed to update employee.']);
    } finally {
      setFormLoading(false);
    }
  };

  // Delete employee
  const handleDeleteEmployee = async (id: number) => {
    try {
      setIsLoading(true);
      await api.delete(`/employees/${id}`);
      setShowDeleteConfirm(null);
      fetchEmployees();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete employee.');
      setIsLoading(false);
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
              <Users size={24} color="var(--primary-color)" />
            </div>
            <div>
              <h1 style={styles.title}>Employee Registry</h1>
              <p style={styles.subtitle}>Configure user profiles, access credentials, and departments</p>
            </div>
          </div>
        </div>
        <button style={styles.addBtn} onClick={() => { clearForm(); setShowAddModal(true); }}>
          <UserPlus size={16} /> Add Employee
        </button>
      </div>

      {error && (
        <div style={styles.errorBox}>
          <p style={styles.errorText}>• {error}</p>
        </div>
      )}

      {/* Controls: Search */}
      <div style={styles.controlsRow}>
        <div style={styles.searchWrapper}>
          <Search size={18} color="var(--text-secondary)" style={styles.searchIcon} />
          <input
            type="text"
            placeholder="Search by name, email, department..."
            value={search}
            onChange={handleSearchChange}
            style={styles.searchInput}
          />
        </div>
      </div>

      {/* Employee List Table */}
      {isLoading ? (
        <div style={styles.loaderArea}>
          <Loader2 size={36} className="spinner" style={styles.spin} />
          <p style={{ marginTop: '12px', color: 'var(--text-secondary)' }}>Loading registry records...</p>
        </div>
      ) : (
        <div style={styles.tableCard}>
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th} onClick={() => handleSort('first_name')}>
                    Name <ArrowUpDown size={12} style={styles.sortIcon} />
                  </th>
                  <th style={styles.th} onClick={() => handleSort('department')}>
                    Department <ArrowUpDown size={12} style={styles.sortIcon} />
                  </th>
                  <th style={styles.th}>Email Address</th>
                  <th style={styles.th}>Phone Number</th>
                  <th style={styles.th}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {employees.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={styles.tdEmpty}>No records found matching search filters.</td>
                  </tr>
                ) : (
                  employees.map((emp) => (
                    <tr key={emp.id} style={styles.tr}>
                      <td style={styles.tdName}>
                        {emp.first_name} {emp.last_name}
                        {emp.role === 'admin' && <span style={styles.adminBadge}>ADMIN</span>}
                      </td>
                      <td style={styles.td}>{emp.department || '-'}</td>
                      <td style={styles.td}>{emp.email}</td>
                      <td style={styles.td}>{emp.phone || '-'}</td>
                      <td style={styles.tdActions}>
                        <button style={styles.editActionBtn} onClick={() => openEditModal(emp)}>
                          <Edit3 size={14} /> Edit
                        </button>
                        <button 
                          style={styles.deleteActionBtn}
                          onClick={() => setShowDeleteConfirm(emp.id)}
                          disabled={emp.email === 'admin@company.com'} // Protect master admin
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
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
        </div>
      )}

      {/* --- ADD MODAL --- */}
      {showAddModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>Register New Employee</h3>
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

            <form onSubmit={handleAddEmployee} style={styles.modalForm}>
              <div style={styles.formRow}>
                <div style={styles.modalInputGroup}>
                  <label style={styles.modalLabel}><User size={12} /> First Name</label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    style={styles.modalInput}
                    placeholder="John"
                  />
                </div>
                <div style={styles.modalInputGroup}>
                  <label style={styles.modalLabel}><User size={12} /> Last Name</label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    style={styles.modalInput}
                    placeholder="Doe"
                  />
                </div>
              </div>

              <div style={styles.modalInputGroup}>
                <label style={styles.modalLabel}><Mail size={12} /> Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={styles.modalInput}
                  placeholder="john.doe@company.com"
                />
              </div>

              <div style={styles.formRow}>
                <div style={styles.modalInputGroup}>
                  <label style={styles.modalLabel}><Phone size={12} /> Phone Number</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    style={styles.modalInput}
                    placeholder="+1 (555) 123-4567"
                  />
                </div>
                <div style={styles.modalInputGroup}>
                  <label style={styles.modalLabel}><Building size={12} /> Department</label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    style={styles.modalInput}
                    placeholder="Engineering"
                  />
                </div>
              </div>

              <div style={styles.modalInputGroup}>
                <label style={styles.modalLabel}><Key size={12} /> Account Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={styles.modalInput}
                  placeholder="••••••••"
                />
              </div>

              <div style={styles.modalFooter}>
                <button type="button" style={styles.cancelBtn} onClick={() => setShowAddModal(false)}>
                  Cancel
                </button>
                <button type="submit" style={styles.saveBtn} disabled={formLoading}>
                  {formLoading ? <Loader2 size={16} className="spinner" style={styles.spin} /> : 'Save Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- EDIT MODAL --- */}
      {showEditModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>Update Employee Details</h3>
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

            <form onSubmit={handleEditEmployee} style={styles.modalForm}>
              <div style={styles.formRow}>
                <div style={styles.modalInputGroup}>
                  <label style={styles.modalLabel}><User size={12} /> First Name</label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    style={styles.modalInput}
                  />
                </div>
                <div style={styles.modalInputGroup}>
                  <label style={styles.modalLabel}><User size={12} /> Last Name</label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    style={styles.modalInput}
                  />
                </div>
              </div>

              <div style={styles.modalInputGroup}>
                <label style={styles.modalLabel}><Mail size={12} /> Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={styles.modalInput}
                />
              </div>

              <div style={styles.formRow}>
                <div style={styles.modalInputGroup}>
                  <label style={styles.modalLabel}><Phone size={12} /> Phone Number</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    style={styles.modalInput}
                  />
                </div>
                <div style={styles.modalInputGroup}>
                  <label style={styles.modalLabel}><Building size={12} /> Department</label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    style={styles.modalInput}
                  />
                </div>
              </div>

              <div style={styles.modalInputGroup}>
                <label style={styles.modalLabel}><Key size={12} /> Update Password (optional)</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={styles.modalInput}
                  placeholder="Leave blank to keep current password"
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
            <h3 style={styles.confirmTitle}>Delete Employee Profile?</h3>
            <p style={styles.confirmText}>
              Are you sure you want to delete this employee? This action will permanently remove their credentials, tasks dependencies, and profile records. This cannot be undone.
            </p>
            <div style={styles.confirmFooter}>
              <button style={styles.cancelBtn} onClick={() => setShowDeleteConfirm(null)}>
                Keep Employee
              </button>
              <button 
                style={{ ...styles.saveBtn, background: '#ef4444' }} 
                onClick={() => handleDeleteEmployee(showDeleteConfirm)}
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
  controlsRow: {
    marginBottom: '20px',
  },
  searchWrapper: {
    position: 'relative' as const,
    maxWidth: '400px',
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
    padding: '12px 16px 12px 46px',
    borderRadius: '8px',
    background: 'var(--card-bg)',
    border: '1px solid var(--border-color)',
    color: 'var(--text-primary)',
    fontSize: '14px',
    outline: 'none',
  },
  tableCard: {
    background: 'var(--card-bg)',
    backdropFilter: 'blur(10px)',
    border: '1px solid var(--border-color)',
    borderRadius: '16px',
    boxShadow: 'var(--card-shadow)',
    overflow: 'hidden',
  },
  tableWrapper: {
    overflowX: 'auto' as const,
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse' as const,
    textAlign: 'left' as const,
    fontSize: '14px',
  },
  th: {
    padding: '16px 24px',
    background: 'rgba(255, 255, 255, 0.02)',
    color: 'var(--text-secondary)',
    fontWeight: '600',
    borderBottom: '1px solid var(--border-color)',
    cursor: 'pointer',
    userSelect: 'none' as const,
  },
  sortIcon: {
    display: 'inline-block',
    verticalAlign: 'middle',
    marginLeft: '4px',
  },
  tr: {
    borderBottom: '1px solid var(--border-color)',
    transition: 'background 0.2s',
    '&:hover': {
      background: 'rgba(255, 255, 255, 0.01)',
    }
  },
  td: {
    padding: '16px 24px',
    color: 'var(--text-primary)',
  },
  tdName: {
    padding: '16px 24px',
    color: 'var(--text-primary)',
    fontWeight: '700',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  adminBadge: {
    background: 'rgba(99, 102, 241, 0.15)',
    color: 'var(--primary-color)',
    fontSize: '10px',
    fontWeight: '800',
    padding: '2px 6px',
    borderRadius: '4px',
  },
  tdEmpty: {
    padding: '40px',
    textAlign: 'center' as const,
    color: 'var(--text-secondary)',
  },
  tdActions: {
    padding: '16px 24px',
    display: 'flex',
    gap: '12px',
  },
  editActionBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--primary-color)',
    fontWeight: '600',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
  },
  deleteActionBtn: {
    background: 'none',
    border: 'none',
    color: '#ef4444',
    fontWeight: '600',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    opacity: 0.8,
    '&:disabled': {
      opacity: 0.3,
      cursor: 'not-allowed',
    }
  },
  pagination: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 24px',
    background: 'rgba(255, 255, 255, 0.01)',
    borderTop: '1px solid var(--border-color)',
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
    transition: 'all 0.2s',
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

  // Modals Styling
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
    maxWidth: '520px',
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
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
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
    maxWidth: '420px',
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

export default EmployeeManagement;
