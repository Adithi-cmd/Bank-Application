import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { FiHome, FiCreditCard, FiSend, FiDollarSign, FiBarChart2, FiBell, FiUser, FiShield, FiLogOut, FiMenu, FiX } from 'react-icons/fi';
import './Layout.css';

const NAV = [
  { to: '/dashboard', icon: FiHome, label: 'Dashboard' },
  { to: '/transactions', icon: FiCreditCard, label: 'Transactions' },
  { to: '/transfer', icon: FiSend, label: 'Transfer' },
  { to: '/loans', icon: FiDollarSign, label: 'Loans' },
  { to: '/account', icon: FiCreditCard, label: 'Account' },
  { to: '/analytics', icon: FiBarChart2, label: 'Analytics' },
  { to: '/notifications', icon: FiBell, label: 'Notifications' },
  { to: '/profile', icon: FiUser, label: 'Profile' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div className="layout">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-logo">
          <div className="logo-icon">B</div>
          <span>BankApp</span>
          <button className="sidebar-close" onClick={() => setOpen(false)}><FiX /></button>
        </div>
        <nav className="sidebar-nav">
          {NAV.map(({ to, icon: Icon, label }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} onClick={() => setOpen(false)}>
              <Icon size={18} /><span>{label}</span>
            </NavLink>
          ))}
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} onClick={() => setOpen(false)}>
              <FiShield size={18} /><span>Admin</span>
            </NavLink>
          )}
        </nav>
        <button className="nav-item logout-btn" onClick={handleLogout}><FiLogOut size={18} /><span>Logout</span></button>
      </aside>
      {open && <div className="sidebar-overlay" onClick={() => setOpen(false)} />}
      <div className="main-wrap">
        <header className="topbar">
          <button className="menu-btn" onClick={() => setOpen(true)}><FiMenu size={22} /></button>
          <div className="topbar-right">
            <span className="user-greeting">Hi, {user?.firstName}</span>
            <div className="user-avatar">{user?.firstName?.[0]}{user?.lastName?.[0]}</div>
          </div>
        </header>
        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
