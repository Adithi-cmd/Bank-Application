import React, { useEffect, useState } from 'react';
import { notificationAPI } from '../services/api';
import { useSocket } from '../context/SocketContext';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { FiBell, FiTrash2, FiCheck } from 'react-icons/fi';
import './Notifications.css';

const TYPE_ICONS = { transaction:'💳', security:'🔐', loan:'🏦', account:'👤', system:'ℹ️', promotion:'🎁' };
const PRIORITY_COLOR = { critical:'#ef4444', high:'#f59e0b', medium:'#3b82f6', low:'#64748b' };

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unread, setUnread] = useState(0);
  const { setNotifications: setSocketNotifs } = useSocket();

  const load = async () => { try { const { data } = await notificationAPI.getAll({ limit: 50 }); setNotifications(data.notifications); setUnread(data.unread); } catch {} finally { setLoading(false); } };
  useEffect(() => { load(); }, []);

  const markAllRead = async () => { await notificationAPI.readAll(); load(); setSocketNotifs([]); toast.success('All marked as read'); };
  const markRead = async (id) => { await notificationAPI.readOne(id); setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n)); setUnread(u => Math.max(0, u - 1)); };
  const deleteNotif = async (id) => { await notificationAPI.delete(id); setNotifications(prev => prev.filter(n => n._id !== id)); toast.success('Deleted'); };

  return (
    <div className="notifs-page">
      <div className="page-header">
        <div><h2>Notifications</h2><p className="text-muted">{unread} unread</p></div>
        {unread > 0 && <button className="btn btn-secondary" onClick={markAllRead}><FiCheck size={14} /> Mark All Read</button>}
      </div>
      <div className="card notifs-card">
        {loading ? [...Array(6)].map((_,i) => <div key={i} className="shimmer" style={{height:72,marginBottom:8,borderRadius:10}} />) :
        notifications.length === 0 ? (<div className="empty-notifs"><FiBell size={40} /><p>No notifications yet</p></div>) :
        notifications.map(notif => (
          <div key={notif._id} className={`notif-item ${!notif.isRead ? 'unread' : ''}`} onClick={() => !notif.isRead && markRead(notif._id)}>
            <div className="notif-icon" style={{background:`${PRIORITY_COLOR[notif.priority]}22`}}><span>{TYPE_ICONS[notif.type] || 'ℹ️'}</span></div>
            <div className="notif-content">
              <div className="notif-header-row">
                <p className="notif-title">{notif.title}</p>
                <div className="notif-meta">
                  <span className="notif-time">{format(new Date(notif.createdAt), 'MMM dd, hh:mm a')}</span>
                  <button className="del-btn" onClick={(e) => { e.stopPropagation(); deleteNotif(notif._id); }}><FiTrash2 size={14} /></button>
                </div>
              </div>
              <p className="notif-msg">{notif.message}</p>
            </div>
            {!notif.isRead && <div className="unread-dot" />}
          </div>
        ))}
      </div>
    </div>
  );
}
