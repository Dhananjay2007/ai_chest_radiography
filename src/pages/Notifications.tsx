import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

interface Notification {
  id: string;
  type: 'alert' | 'info' | 'success';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

const Notifications = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    // Generate notifications from analysis history
    const history = JSON.parse(localStorage.getItem('analysisHistory') || '[]');
    const generatedNotifications: Notification[] = [];

    history.forEach((record: any, index: number) => {
      // Safety checks
      if (!record || !record.findings || !Array.isArray(record.findings)) {
        return;
      }

      const hasCriticalFinding = record.findings.some((f: any) => f && f.severity === 'high');
      const date = new Date(record.date);
      const now = new Date();
      const diffHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
      
      let timeAgo = '';
      if (diffHours < 1) {
        timeAgo = 'Just now';
      } else if (diffHours < 24) {
        timeAgo = `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
      } else {
        const diffDays = Math.floor(diffHours / 24);
        timeAgo = `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
      }

      if (hasCriticalFinding && record.findings[0]) {
        generatedNotifications.push({
          id: `alert-${record.id}`,
          type: 'alert',
          title: 'Critical Finding Detected',
          message: `${record.findings[0].label} detected with ${record.findings[0].probability}% confidence for ${record.patientName}. Immediate review recommended.`,
          timestamp: timeAgo,
          read: index > 0
        });
      }

      const imageCount = record.imageCount || (record.images ? record.images.length : 0);
      generatedNotifications.push({
        id: `complete-${record.id}`,
        type: 'success',
        title: 'Analysis Complete',
        message: `AI analysis completed for ${record.patientName}. ${imageCount} images processed with ${record.confidence}% overall confidence.`,
        timestamp: timeAgo,
        read: index > 1
      });
    });

    // Add system notifications if no history
    if (generatedNotifications.length === 0) {
      generatedNotifications.push({
        id: 'welcome',
        type: 'info',
        title: 'Welcome to AI Radiologist',
        message: 'Upload your first medical images to start AI-powered analysis',
        timestamp: 'Now',
        read: false
      });
    }

    setNotifications(generatedNotifications);
  }, []);

  const markAsRead = (id: string) => {
    setNotifications(notifications.map(notif =>
      notif.id === id ? { ...notif, read: true } : notif
    ));
  };

  const markAllAsRead = () => {
    setNotifications(notifications.map(notif => ({ ...notif, read: true })));
  };

  const deleteNotification = (id: string) => {
    setNotifications(notifications.filter(notif => notif.id !== id));
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'alert':
        return 'warning';
      case 'success':
        return 'check_circle';
      default:
        return 'info';
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'alert':
        return 'text-red-600 bg-red-50';
      case 'success':
        return 'text-green-600 bg-green-50';
      default:
        return 'text-blue-600 bg-blue-50';
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="relative flex min-h-screen w-full flex-col bg-white">
      {/* Top App Bar */}
      <header className="sticky top-0 z-10 flex items-center bg-white/80 backdrop-blur-sm p-4 pb-3 border-b border-gray-200">
        <button
          onClick={() => navigate(-1)}
          className="flex size-10 shrink-0 items-center justify-center text-gray-900"
        >
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <h1 className="font-heading text-gray-900 text-lg font-bold flex-1 text-center">
          Notifications
        </h1>
        <button
          onClick={markAllAsRead}
          className="text-blue-600 text-sm font-semibold"
        >
          Mark all read
        </button>
      </header>

      {/* Unread Counter */}
      {unreadCount > 0 && (
        <div className="p-4 bg-blue-50 border-b border-blue-100">
          <p className="text-blue-800 text-sm font-medium">
            You have {unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}
          </p>
        </div>
      )}

      {/* Notifications List */}
      <main className="flex-1">
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 px-4">
            <div className="flex items-center justify-center size-20 rounded-full bg-gray-100 mb-4">
              <span className="material-symbols-outlined text-4xl text-gray-400">notifications_off</span>
            </div>
            <h3 className="font-heading text-gray-900 text-lg font-bold">No Notifications</h3>
            <p className="text-gray-600 text-center mt-2">
              You're all caught up! Check back later for updates.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={`p-4 ${notification.read ? 'bg-white' : 'bg-blue-50/30'} hover:bg-gray-50 transition-colors cursor-pointer`}
                onClick={() => markAsRead(notification.id)}
              >
                <div className="flex gap-3">
                  <div className={`flex items-center justify-center size-10 rounded-full shrink-0 ${getNotificationColor(notification.type)}`}>
                    <span className="material-symbols-outlined text-xl">
                      {getNotificationIcon(notification.type)}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h3 className={`font-semibold ${notification.read ? 'text-gray-900' : 'text-gray-900'}`}>
                        {notification.title}
                      </h3>
                      {!notification.read && (
                        <div className="size-2 rounded-full bg-blue-600 shrink-0 mt-1.5"></div>
                      )}
                    </div>
                    <p className="text-gray-700 text-sm leading-relaxed mb-2">
                      {notification.message}
                    </p>
                    <div className="flex items-center justify-between">
                      <p className="text-gray-500 text-xs">{notification.timestamp}</p>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteNotification(notification.id);
                        }}
                        className="text-gray-400 hover:text-red-600 transition-colors"
                      >
                        <span className="material-symbols-outlined text-lg">delete</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default Notifications;
