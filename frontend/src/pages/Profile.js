import React, { useState } from 'react';
import { authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { FiUser, FiLock, FiBell } from 'react-icons/fi';
import './Profile.css';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [tab, setTab] = useState('profile');
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState({ firstName: user?.firstName || '', lastName: user?.lastName || '', phone: user?.phone || '', address: { street: user?.address?.street || '', city: user?.address?.city || '', state: user?.address?.state || '', pincode: user?.address?.pincode || '' } });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [prefs, setPrefs] = useState({ language: user?.preferences?.language || 'en', theme: user?.preferences?.theme || 'dark', notifications: { email: user?.preferences?.notifications?.email ?? true, sms: user?.preferences?.notifications?.sms ?? true } });

  const handleProfileSave = async (e) => {
    e.preventDefault(); setSaving(true);
    try { const { data } = await authAPI.updateProfile({ ...profile, preferences: prefs }); setUser(data.user); toast.success('Profile updated'); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed'); } finally { setSaving(false); }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) return toast.error('Passwords do not match');
    if (passwords.newPassword.length < 8) return toast.error('Minimum 8 characters');
    setSaving(true);
    try { await authAPI.changePassword({ currentPassword: passwords.currentPassword, newPassword: passwords.newPassword }); toast.success('Password changed'); setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' }); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed'); } finally { setSaving(false); }
  };

  return (
    <div className="profile-page">
      <div className="page-header"><div><h2>Profile</h2><p className="text-muted">Manage your personal information</p></div></div>
      <div className="card profile-hero">
        <div className="profile-avatar">{user?.firstName?.[0]}{user?.lastName?.[0]}</div>
        <div><h3>{user?.firstName} {user?.lastName}</h3><p>{user?.email}</p><span className={`badge badge-${user?.role === 'admin' ? 'warning' : 'info'}`} style={{marginTop:6}}>{user?.role}</span></div>
      </div>
      <div className="tabs mb-4">
        {[{id:'profile',label:'Personal Info',icon:FiUser},{id:'security',label:'Security',icon:FiLock},{id:'prefs',label:'Preferences',icon:FiBell}].map(({id,label,icon:Icon}) => (
          <button key={id} className={`tab-btn ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)}><Icon size={15} /> {label}</button>
        ))}
      </div>
      {tab === 'profile' && (
        <form className="card profile-form" onSubmit={handleProfileSave}>
          <h4>Personal Information</h4>
          <div className="grid-2">
            <div className="input-group"><label>First Name</label><input className="input" value={profile.firstName} onChange={e => setProfile({...profile, firstName: e.target.value})} /></div>
            <div className="input-group"><label>Last Name</label><input className="input" value={profile.lastName} onChange={e => setProfile({...profile, lastName: e.target.value})} /></div>
          </div>
          <div className="input-group"><label>Phone</label><input className="input" value={profile.phone} onChange={e => setProfile({...profile, phone: e.target.value})} /></div>
          <div className="grid-2">
            <div className="input-group"><label>City</label><input className="input" value={profile.address.city} onChange={e => setProfile({...profile, address: {...profile.address, city: e.target.value}})} /></div>
            <div className="input-group"><label>State</label><input className="input" value={profile.address.state} onChange={e => setProfile({...profile, address: {...profile.address, state: e.target.value}})} /></div>
          </div>
          <button type="submit" className="btn btn-primary" style={{width:'auto'}} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
        </form>
      )}
      {tab === 'security' && (
        <form className="card profile-form" onSubmit={handlePasswordChange}>
          <h4>Change Password</h4>
          <div className="input-group"><label>Current Password</label><input className="input" type="password" value={passwords.currentPassword} onChange={e => setPasswords({...passwords, currentPassword: e.target.value})} required /></div>
          <div className="input-group"><label>New Password</label><input className="input" type="password" value={passwords.newPassword} onChange={e => setPasswords({...passwords, newPassword: e.target.value})} required /></div>
          <div className="input-group"><label>Confirm New Password</label><input className="input" type="password" value={passwords.confirmPassword} onChange={e => setPasswords({...passwords, confirmPassword: e.target.value})} required /></div>
          <button type="submit" className="btn btn-primary" style={{width:'auto'}} disabled={saving}>{saving ? 'Changing...' : 'Change Password'}</button>
        </form>
      )}
      {tab === 'prefs' && (
        <div className="card profile-form">
          <h4>Preferences</h4>
          <div className="grid-2">
            <div className="input-group"><label>Language</label><select className="input" value={prefs.language} onChange={e => setPrefs({...prefs, language: e.target.value})}><option value="en">English</option><option value="hi">Hindi</option><option value="ta">Tamil</option></select></div>
            <div className="input-group"><label>Theme</label><select className="input" value={prefs.theme} onChange={e => setPrefs({...prefs, theme: e.target.value})}><option value="dark">Dark</option><option value="light">Light</option></select></div>
          </div>
          <div className="pref-toggles">
            <h4>Notifications</h4>
            {[{key:'email',label:'Email Notifications'},{key:'sms',label:'SMS Notifications'}].map(({key,label}) => (
              <label key={key} className="pref-toggle-row"><span>{label}</span><div className={`toggle ${prefs.notifications[key] ? 'on' : ''}`} onClick={() => setPrefs({...prefs, notifications: {...prefs.notifications, [key]: !prefs.notifications[key]}})} /></label>
            ))}
          </div>
          <button className="btn btn-primary" style={{width:'auto'}} disabled={saving}
            onClick={async () => { setSaving(true); try { const { data } = await authAPI.updateProfile({ preferences: prefs }); setUser(data.user); toast.success('Saved'); } catch { toast.error('Failed'); } finally { setSaving(false); } }}>
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      )}
    </div>
  );
}
