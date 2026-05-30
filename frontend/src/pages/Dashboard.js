import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { analyticsAPI, accountAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { FiArrowUpRight, FiArrowDownLeft, FiTrendingUp, FiCreditCard, FiSend, FiPlus, FiRepeat } from 'react-icons/fi';
import { format } from 'date-fns';
import './Dashboard.css';

const fmt = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

export default function Dashboard() {
  const { user, account, updateAccount } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [{ data: dash }, { data: acc }] = await Promise.all([
          analyticsAPI.dashboard(),
          accountAPI.get()
        ]);
        setStats(dash);
        updateAccount(acc.account);
      } catch {} finally { setLoading(false); }
    };
    load();
  }, []);

  if (loading) return (
    <div className="dashboard">
      {[...Array(6)].map((_, i) => <div key={i} className="shimmer" style={{height: 120, borderRadius: 16}} />)}
    </div>
  );

  const quickActions = [
    { label: 'Transfer', icon: FiSend, path: '/transfer', color: '#3b82f6' },
    { label: 'Deposit',  icon: FiPlus, path: '/transfer?tab=deposit', color: '#10b981' },
    { label: 'Pay Bill', icon: FiRepeat, path: '/transfer?tab=bill', color: '#8b5cf6' },
    { label: 'Loans',    icon: FiCreditCard, path: '/loans', color: '#f59e0b' },
  ];

  return (
    <div className="dashboard">
      <div className="page-header">
        <div>
          <h2>Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 17 ? 'Afternoon' : 'Evening'}, {user?.firstName} 👋</h2>
          <p className="text-muted">{format(new Date(), 'EEEE, MMMM do yyyy')}</p>
        </div>
      </div>

      {/* Balance Card */}
      <div className="balance-card">
        <div className="balance-bg" />
        <div className="balance-content">
          <div>
            <p className="balance-label">Total Balance</p>
            <h1 className="balance-amount">{fmt(stats?.balance || 0)}</h1>
            <p className="account-number">A/C: {account?.accountNumber} · {account?.accountType?.toUpperCase()}</p>
          </div>
          <div className="balance-stats">
            <div className="bal-stat">
              <FiArrowDownLeft className="icon-green" />
              <div>
                <p className="bal-stat-label">Income this month</p>
                <p className="bal-stat-val amount-positive">{fmt(stats?.monthlyReceived || 0)}</p>
              </div>
            </div>
            <div className="bal-stat">
              <FiArrowUpRight className="icon-red" />
              <div>
                <p className="bal-stat-label">Spent this month</p>
                <p className="bal-stat-val amount-negative">{fmt(stats?.monthlySpent || 0)}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="section-header"><h3>Quick Actions</h3></div>
      <div className="quick-actions">
        {quickActions.map(({ label, icon: Icon, path, color }) => (
          <button key={label} className="quick-action-btn" onClick={() => navigate(path)}>
            <div className="qa-icon" style={{ background: `${color}22`, color }}>
              <Icon size={22} />
            </div>
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Stats Row */}
      <div className="grid-3 mt-4">
        <div className="card stat-card">
          <FiTrendingUp className="stat-icon" style={{color: '#10b981'}} />
          <p className="stat-label">Net this month</p>
          <p className="stat-value" style={{color: (stats?.monthlyReceived - stats?.monthlySpent) >= 0 ? '#10b981' : '#ef4444'}}>
            {fmt((stats?.monthlyReceived || 0) - (stats?.monthlySpent || 0))}
          </p>
        </div>
        <div className="card stat-card">
          <FiCreditCard className="stat-icon" style={{color: '#f59e0b'}} />
          <p className="stat-label">Active Loans</p>
          <p className="stat-value">{stats?.activeLoans?.length || 0}</p>
        </div>
        <div className="card stat-card">
          <FiCreditCard className="stat-icon" style={{color: stats?.cardStatus === 'active' ? '#10b981' : '#ef4444'}} />
          <p className="stat-label">Card Status</p>
          <p className="stat-value" style={{color: stats?.cardStatus === 'active' ? '#10b981' : '#ef4444', textTransform:'capitalize'}}>
            {stats?.cardStatus || 'Active'}
          </p>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="section-header mt-4">
        <h3>Recent Transactions</h3>
        <button className="btn btn-secondary" style={{padding: '8px 16px', fontSize: 13}} onClick={() => navigate('/transactions')}>View All</button>
      </div>
      <div className="card">
        {stats?.recentTransactions?.length === 0 && (
          <p className="empty-state">No transactions yet</p>
        )}
        {stats?.recentTransactions?.map((txn) => {
          const isCredit = txn.toUser === (user._id || user.id);
          return (
            <div key={txn._id} className="txn-row">
              <div className="txn-icon-wrap" style={{background: isCredit ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)'}}>
                {isCredit ? <FiArrowDownLeft color="#10b981" /> : <FiArrowUpRight color="#ef4444" />}
              </div>
              <div className="txn-info">
                <p className="txn-desc">{txn.description || txn.type}</p>
                <p className="txn-date">{format(new Date(txn.createdAt), 'MMM dd, hh:mm a')}</p>
              </div>
              <div className="txn-amount">
                <p className={isCredit ? 'amount-positive' : 'amount-negative'}>
                  {isCredit ? '+' : '-'}{fmt(txn.amount)}
                </p>
                <span className={`badge badge-${txn.status === 'completed' ? 'success' : 'warning'}`}>{txn.status}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Loans */}
      {stats?.activeLoans?.length > 0 && (
        <>
          <div className="section-header mt-4"><h3>Active Loans</h3></div>
          <div className="grid-2">
            {stats.activeLoans.map(loan => (
              <div key={loan._id} className="card loan-mini-card">
                <div className="flex justify-between items-center">
                  <span className="badge badge-warning" style={{textTransform:'capitalize'}}>{loan.type}</span>
                  <span className="loan-emi">EMI: {fmt(loan.emi)}/mo</span>
                </div>
                <p className="loan-remaining mt-4">Remaining: <strong>{fmt(loan.remainingAmount)}</strong></p>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}