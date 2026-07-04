import React, { useState, useEffect, useRef } from 'react';
import api from '../services/api';
import { Bell, Check, Loader2 } from 'lucide-react';

interface Notification {
  id: number;
  message: string;
  is_read: boolean;
  created_at: string;
}

const NotificationPanel: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await api.get('/notifications');
      setNotifications(res.data.data);
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    // Poll every 30 seconds for live updates
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggle = () => {
    setIsOpen(!isOpen);
    if (!isOpen) {
      fetchNotifications();
    }
  };

  const handleMarkAsRead = async (id: number) => {
    try {
      await api.put(`/notifications/${id}/read`);
      // Update local state
      setNotifications(prev => 
        prev.map(n => n.id === id ? { ...n, is_read: true } : n)
      );
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await api.put('/notifications/read-all');
      // Update local state
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div ref={panelRef} style={styles.container}>
      <button style={styles.bellBtn} onClick={handleToggle} aria-label="Notifications">
        <Bell size={20} color={isOpen ? 'var(--primary-color)' : 'var(--text-primary)'} />
        {unreadCount > 0 && (
          <span style={styles.badge}>{unreadCount}</span>
        )}
      </button>

      {isOpen && (
        <div style={styles.dropdown}>
          <div style={styles.dropdownHeader}>
            <span style={styles.title}>Notifications</span>
            {unreadCount > 0 && (
              <button style={styles.readAllBtn} onClick={handleMarkAllAsRead}>
                <Check size={12} /> Mark all read
              </button>
            )}
          </div>

          <div style={styles.list}>
            {loading && notifications.length === 0 ? (
              <div style={styles.loader}>
                <Loader2 size={24} className="spinner" style={styles.spin} />
              </div>
            ) : notifications.length === 0 ? (
              <div style={styles.empty}>No notifications yet.</div>
            ) : (
              notifications.map((notif) => (
                <div 
                  key={notif.id} 
                  style={{
                    ...styles.item,
                    background: notif.is_read ? 'transparent' : 'rgba(99, 102, 241, 0.05)'
                  }}
                  onClick={() => !notif.is_read && handleMarkAsRead(notif.id)}
                >
                  <div style={styles.itemContent}>
                    <p style={{
                      ...styles.itemText,
                      fontWeight: notif.is_read ? '500' : '700',
                      color: notif.is_read ? 'var(--text-secondary)' : 'var(--text-primary)'
                    }}>
                      {notif.message}
                    </p>
                    <span style={styles.time}>
                      {new Date(notif.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(notif.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  {!notif.is_read && (
                    <span style={styles.unreadDot} title="Mark as read" />
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const styles = {
  container: {
    position: 'relative' as const,
    display: 'inline-block',
  },
  bellBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    position: 'relative' as const,
    padding: '8px',
    borderRadius: '8px',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    transition: 'background 0.2s',
    '&:hover': {
      background: 'rgba(255, 255, 255, 0.05)',
    }
  },
  badge: {
    position: 'absolute' as const,
    top: '2px',
    right: '2px',
    background: '#ef4444',
    color: '#ffffff',
    fontSize: '10px',
    fontWeight: '800',
    borderRadius: '10px',
    padding: '2px 6px',
    lineHeight: '1',
    boxShadow: '0 0 8px rgba(239, 68, 68, 0.5)',
  },
  dropdown: {
    position: 'absolute' as const,
    top: '48px',
    right: '0',
    width: '320px',
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: '12px',
    boxShadow: 'var(--card-shadow)',
    backdropFilter: 'blur(10px)',
    overflow: 'hidden',
    zIndex: 1000,
    animation: 'fadeIn 0.2s ease',
  },
  dropdownHeader: {
    padding: '14px 16px',
    borderBottom: '1px solid var(--border-color)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: '14px',
    fontWeight: '800',
    color: 'var(--text-primary)',
  },
  readAllBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--primary-color)',
    fontSize: '11px',
    fontWeight: '700',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
  },
  list: {
    maxHeight: '260px',
    overflowY: 'auto' as const,
  },
  loader: {
    display: 'flex',
    justifyContent: 'center',
    padding: '20px',
  },
  spin: {
    animation: 'spin 1s linear infinite',
  },
  empty: {
    padding: '30px 16px',
    textAlign: 'center' as const,
    color: 'var(--text-muted)',
    fontSize: '13px',
  },
  item: {
    padding: '12px 16px',
    borderBottom: '1px solid var(--border-color)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    cursor: 'pointer',
    transition: 'background 0.2s',
    '&:hover': {
      background: 'rgba(255, 255, 255, 0.02)',
    }
  },
  itemContent: {
    flex: '1',
    paddingRight: '12px',
  },
  itemText: {
    fontSize: '12px',
    lineHeight: '1.4',
    marginBottom: '4px',
  },
  time: {
    fontSize: '10px',
    color: 'var(--text-muted)',
  },
  unreadDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    background: 'var(--primary-color)',
    boxShadow: '0 0 6px var(--primary-color)',
  }
};

export default NotificationPanel;
