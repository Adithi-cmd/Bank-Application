import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (!user) return;
    const s = io('http://localhost:5000', { transports: ['websocket'] });
    s.on('connect', () => {
      s.emit('join', user._id || user.id);
    });
    s.on('notification', (notif) => {
      setNotifications((prev) => [notif, ...prev]);
      const icons = { transaction: '💳', security: '🔐', loan: '🏦', account: '👤', system: 'ℹ️' };
      toast(notif.message, {
        icon: icons[notif.type] || 'ℹ️',
        style: {
          background: '#0f1f38', color: '#f0f6ff',
          border: '1px solid #1e3a5f', borderRadius: '12px'
        },
        duration: 5000
      });
    });
    setSocket(s);
    return () => s.disconnect();
  }, [user]);

  const clearNotification = (id) => setNotifications((p) => p.filter((n) => n._id !== id));

  return (
    <SocketContext.Provider value={{ socket, notifications, setNotifications, clearNotification }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);