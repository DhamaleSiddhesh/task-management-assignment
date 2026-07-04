import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { logout } from '../store/slices/authSlice';
import api from '../services/api';
import { Users, ClipboardList, CheckCircle2, Clock, LogOut, Loader2, Shield, FileText, FileSpreadsheet } from 'lucide-react';
import NotificationPanel from '../components/NotificationPanel';

interface StatsData {
  totalEmployees: number;
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
}

const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<StatsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { user } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();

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

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setIsLoading(true);
        const response = await api.get('/dashboard/admin');
        setStats(response.data.data);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to load statistics.');
      } finally {
        setIsLoading(false);
      }
    };
    fetchStats();
  }, []);

  return (
    <div style={styles.container}>
      {/* Header */}
      <header style={styles.header}>
        <div style={styles.userInfo}>
          <div style={styles.avatar}>
            <Shield size={24} color="var(--primary-color)" />
          </div>
          <div>
            <h1 style={styles.welcomeText}>Admin Command Center</h1>
            <p style={styles.subWelcome}>Logged in as {user?.firstName} {user?.lastName} ({user?.email})</p>
          </div>
        </div>
        <div style={styles.navActions}>
          <Link to="/employees" style={styles.navLink}>
            <Users size={16} /> Manage Employees
          </Link>
          <Link to="/tasks" style={styles.navLink}>
            <ClipboardList size={16} /> Manage Tasks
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

      {/* Main Content Area */}
      {isLoading ? (
        <div style={styles.loaderArea}>
          <Loader2 size={36} className="spinner" style={styles.spin} />
          <p style={{ marginTop: '12px', color: 'var(--text-secondary)' }}>Loading Dashboard Analytics...</p>
        </div>
      ) : (
        <>
          <div style={styles.dashboardGrid}>
            {/* Card 1 */}
            <div style={styles.card}>
              <div style={{ ...styles.cardIconWrapper, background: 'rgba(99, 102, 241, 0.1)' }}>
                <Users size={28} color="var(--primary-color)" />
              </div>
              <div style={styles.cardDetails}>
                <span style={styles.cardLabel}>Total Employees</span>
                <h2 style={styles.cardVal}>{stats?.totalEmployees ?? 0}</h2>
              </div>
            </div>

            {/* Card 2 */}
            <div style={styles.card}>
              <div style={{ ...styles.cardIconWrapper, background: 'rgba(59, 130, 246, 0.1)' }}>
                <ClipboardList size={28} color="#3b82f6" />
              </div>
              <div style={styles.cardDetails}>
                <span style={styles.cardLabel}>Total Tasks</span>
                <h2 style={styles.cardVal}>{stats?.totalTasks ?? 0}</h2>
              </div>
            </div>

            {/* Card 3 */}
            <div style={styles.card}>
              <div style={{ ...styles.cardIconWrapper, background: 'rgba(16, 185, 129, 0.1)' }}>
                <CheckCircle2 size={28} color="#10b981" />
              </div>
              <div style={styles.cardDetails}>
                <span style={styles.cardLabel}>Completed Tasks</span>
                <h2 style={styles.cardVal}>{stats?.completedTasks ?? 0}</h2>
              </div>
            </div>

            {/* Card 4 */}
            <div style={styles.card}>
              <div style={{ ...styles.cardIconWrapper, background: 'rgba(245, 158, 11, 0.1)' }}>
                <Clock size={28} color="#f59e0b" />
              </div>
              <div style={styles.cardDetails}>
                <span style={styles.cardLabel}>Pending Tasks</span>
                <h2 style={styles.cardVal}>{stats?.pendingTasks ?? 0}</h2>
              </div>
            </div>
          </div>

          {/* Quick Exports Section */}
          <div style={styles.reportsSection}>
            <h2 style={styles.sectionTitle}>System Reports</h2>
            <div style={styles.reportsGrid}>
              <div style={styles.reportCard}>
                <div style={styles.reportDetails}>
                  <h3 style={styles.reportTitle}>Export Tasks Spreadsheet</h3>
                  <p style={styles.reportDesc}>Generate a comprehensive log of all project schedules, assignments, priorities, and status in CSV or Excel workbook files.</p>
                </div>
                <div style={styles.reportActions}>
                  <button style={styles.reportBtn} onClick={handleExportCSV}>
                    <FileText size={16} /> Export CSV
                  </button>
                  <button style={{ ...styles.reportBtn, background: 'var(--primary-color)', color: '#ffffff', border: 'none' }} onClick={handleExportExcel}>
                    <FileSpreadsheet size={16} /> Export Excel
                  </button>
                </div>
              </div>
            </div>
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
    transition: 'transform 0.2s, border-color 0.2s',
    cursor: 'default',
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
  },
  reportsSection: {
    marginTop: '40px',
  },
  sectionTitle: {
    fontSize: '20px',
    fontWeight: '800',
    color: 'var(--text-primary)',
    marginBottom: '20px',
  },
  reportsGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr',
    gap: '24px',
  },
  reportCard: {
    background: 'var(--card-bg)',
    backdropFilter: 'blur(10px)',
    border: '1px solid var(--border-color)',
    borderRadius: '16px',
    padding: '24px 30px',
    boxShadow: 'var(--card-shadow)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap' as const,
    gap: '20px',
  },
  reportDetails: {
    flex: '1',
    minWidth: '260px',
  },
  reportTitle: {
    fontSize: '17px',
    fontWeight: '700',
    color: 'var(--text-primary)',
  },
  reportDesc: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
    marginTop: '6px',
    lineHeight: '1.5',
  },
  reportActions: {
    display: 'flex',
    gap: '12px',
  },
  reportBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 20px',
    borderRadius: '8px',
    background: 'var(--secondary-color)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-color)',
    fontWeight: '600',
    fontSize: '13px',
    cursor: 'pointer',
    transition: 'all var(--transition-speed)',
  }
};

export default AdminDashboard;
