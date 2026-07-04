import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { logout } from '../store/slices/authSlice';
import api from '../services/api';
import { ClipboardList, CheckCircle2, Clock, AlertTriangle, LogOut, Loader2, User, Calendar } from 'lucide-react';
import NotificationPanel from '../components/NotificationPanel';

interface Task {
  id: number;
  title: string;
  description: string;
  status: 'pending' | 'in_progress' | 'completed';
  priority: 'low' | 'medium' | 'high';
  due_date: string;
}

interface Stats {
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  overdueTasks: number;
}

const EmployeeDashboard: React.FC = () => {
  const [stats, setStats] = useState<Stats | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { user } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setIsLoading(true);
        const response = await api.get('/dashboard/employee');
        setStats(response.data.data.stats);
        setTasks(response.data.data.recentTasks);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to load employee dashboard.');
      } finally {
        setIsLoading(false);
      }
    };
    fetchStats();
  }, []);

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
      <header style={styles.header}>
        <div style={styles.userInfo}>
          <div style={styles.avatar}>
            <User size={24} color="var(--primary-color)" />
          </div>
          <div>
            <h1 style={styles.welcomeText}>Employee Space</h1>
            <p style={styles.subWelcome}>Logged in as {user?.firstName} {user?.lastName} ({user?.department ?? 'General'})</p>
          </div>
        </div>
        <div style={styles.navActions}>
          <Link to="/tasks" style={styles.navLink}>
            <ClipboardList size={16} /> My Tasks
          </Link>
          <NotificationPanel />
          <button style={styles.logoutBtn} onClick={() => dispatch(logout())}>
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </header>

      {error && (
        <div style={styles.errorBox}>
          <p style={styles.errorText}>• {error}</p>
        </div>
      )}

      {isLoading ? (
        <div style={styles.loaderArea}>
          <Loader2 size={36} className="spinner" style={styles.spin} />
          <p style={{ marginTop: '12px', color: 'var(--text-secondary)' }}>Loading Dashboard Analytics...</p>
        </div>
      ) : (
        <>
          {/* Summary Grid */}
          <div style={styles.dashboardGrid}>
            <div style={styles.card}>
              <div style={{ ...styles.cardIconWrapper, background: 'rgba(99, 102, 241, 0.1)' }}>
                <ClipboardList size={28} color="var(--primary-color)" />
              </div>
              <div style={styles.cardDetails}>
                <span style={styles.cardLabel}>My Tasks</span>
                <h2 style={styles.cardVal}>{stats?.totalTasks ?? 0}</h2>
              </div>
            </div>

            <div style={styles.card}>
              <div style={{ ...styles.cardIconWrapper, background: 'rgba(16, 185, 129, 0.1)' }}>
                <CheckCircle2 size={28} color="#10b981" />
              </div>
              <div style={styles.cardDetails}>
                <span style={styles.cardLabel}>Completed</span>
                <h2 style={styles.cardVal}>{stats?.completedTasks ?? 0}</h2>
              </div>
            </div>

            <div style={styles.card}>
              <div style={{ ...styles.cardIconWrapper, background: 'rgba(245, 158, 11, 0.1)' }}>
                <Clock size={28} color="#f59e0b" />
              </div>
              <div style={styles.cardDetails}>
                <span style={styles.cardLabel}>Pending</span>
                <h2 style={styles.cardVal}>{stats?.pendingTasks ?? 0}</h2>
              </div>
            </div>

            <div style={styles.card}>
              <div style={{ ...styles.cardIconWrapper, background: 'rgba(239, 68, 68, 0.1)' }}>
                <AlertTriangle size={28} color="#ef4444" />
              </div>
              <div style={styles.cardDetails}>
                <span style={styles.cardLabel}>Overdue</span>
                <h2 style={styles.cardVal}>{stats?.overdueTasks ?? 0}</h2>
              </div>
            </div>
          </div>

          {/* Tasks List */}
          <div style={styles.tasksSection}>
            <h2 style={styles.sectionTitle}>Assigned Tasks</h2>
            {tasks.length === 0 ? (
              <div style={styles.emptyState}>
                <ClipboardList size={48} color="var(--text-muted)" />
                <p style={{ marginTop: '12px' }}>You have no tasks assigned at the moment.</p>
              </div>
            ) : (
              <div style={styles.tasksGrid}>
                {tasks.map((task) => (
                  <div key={task.id} style={styles.taskCard}>
                    <div style={styles.taskHeader}>
                      <span style={styles.taskTitle}>{task.title}</span>
                      <div style={styles.badgesRow}>
                        {getPriorityBadge(task.priority)}
                        {getStatusBadge(task.status, task.due_date)}
                      </div>
                    </div>
                    <p style={styles.taskDesc}>{task.description || 'No description provided.'}</p>
                    <div style={styles.taskFooter}>
                      <Calendar size={14} color="var(--text-secondary)" />
                      <span style={styles.taskDate}>Due: {new Date(task.due_date).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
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
    background: 'var(--card-bg)',
    backdropFilter: 'blur(10px)',
    border: '1px solid var(--border-color)',
    borderRadius: '16px',
    padding: '20px 30px',
    marginBottom: '40px',
    boxShadow: 'var(--card-shadow)',
    position: 'relative' as const,
    zIndex: 100,
  },
  userInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
  },
  avatar: {
    background: 'rgba(99, 102, 241, 0.1)',
    width: '48px',
    height: '48px',
    borderRadius: '12px',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
  },
  welcomeText: {
    fontSize: '20px',
    fontWeight: '800',
    color: 'var(--text-primary)',
  },
  subWelcome: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
    marginTop: '2px',
  },
  logoutBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 16px',
    borderRadius: '8px',
    background: 'rgba(239, 68, 68, 0.1)',
    border: '1px solid rgba(239, 68, 68, 0.2)',
    color: '#ef4444',
    fontWeight: '600',
    fontSize: '13px',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  navActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  navLink: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 16px',
    borderRadius: '8px',
    background: 'rgba(99, 102, 241, 0.08)',
    border: '1px solid rgba(99, 102, 241, 0.15)',
    color: 'var(--primary-color)',
    fontWeight: '600',
    fontSize: '13px',
    textDecoration: 'none',
    transition: 'all 0.2s',
  },
  dashboardGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '24px',
    marginBottom: '40px',
  },
  card: {
    background: 'var(--card-bg)',
    backdropFilter: 'blur(10px)',
    border: '1px solid var(--border-color)',
    borderRadius: '16px',
    padding: '24px',
    boxShadow: 'var(--card-shadow)',
    display: 'flex',
    alignItems: 'center',
    gap: '20px',
  },
  cardIconWrapper: {
    width: '56px',
    height: '56px',
    borderRadius: '12px',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardDetails: {
    display: 'flex',
    flexDirection: 'column' as const,
  },
  cardLabel: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
    fontWeight: '500',
  },
  cardVal: {
    fontSize: '28px',
    fontWeight: '800',
    color: 'var(--text-primary)',
    marginTop: '4px',
  },
  tasksSection: {
    marginTop: '20px',
  },
  sectionTitle: {
    fontSize: '20px',
    fontWeight: '800',
    color: 'var(--text-primary)',
    marginBottom: '20px',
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
  tasksGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
    gap: '20px',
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
    gap: '12px',
    transition: 'transform 0.2s',
  },
  taskHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '12px',
  },
  taskTitle: {
    fontSize: '16px',
    fontWeight: '700',
    color: 'var(--text-primary)',
  },
  badgesRow: {
    display: 'flex',
    gap: '6px',
    flexWrap: 'wrap' as const,
  },
  badge: {
    padding: '2px 8px',
    borderRadius: '6px',
    fontSize: '10px',
    fontWeight: '700',
    letterSpacing: '0.5px',
  },
  taskDesc: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
    lineHeight: '1.5',
    flex: '1',
  },
  taskFooter: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    borderTop: '1px solid var(--border-color)',
    paddingTop: '12px',
    marginTop: '4px',
  },
  taskDate: {
    fontSize: '12px',
    color: 'var(--text-secondary)',
    fontWeight: '500',
  },
  loaderArea: {
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    justifyContent: 'center',
    padding: '60px 0',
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
  }
};

export default EmployeeDashboard;
