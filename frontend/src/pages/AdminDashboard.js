import React, { useEffect, useState } from 'react';
import { adminAPI, loanAPI } from '../services/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { FiUsers, FiDollarSign, FiAlertTriangle, FiTrendingUp } from 'react-icons/fi';
import './AdminDashboard.css';

const fmt = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

export default function AdminDashboard() {
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [txns, setTxns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [creditForm, setCreditForm] = useState({ userId: '', amount: '', description: '' });
  const [processing, setProcessing] = useState(false);
  const [showFlagged, setShowFlagged] = useState(false);

  const loadStats = async () => { setLoading(true); try { const { data } = await adminAPI.getStats(); setStats(data); } catch {} finally { setLoading(false); } };
  const loadUsers = async (q = '') => { try { const { data } = await adminAPI.getUsers({ search: q, limit: 30 }); setUsers(data.users); } catch {} };
  const loadTxns = async (flagged = false) => { try { const { data } = await adminAPI.getTransactions({ flagged: flagged ? 'true' : undefined, limit: 30 }); setTxns(data.transactions); } catch {} };

  useEffect(() => { loadStats(); }, []);
  useEffect(() => { if (tab === 'users') loadUsers(search); }, [tab, search]);
  useEffect(() => { if (tab === 'transactions') loadTxns(showFlagged); }, [tab, showFlagged]);

  const handleFreeze = async (userId, frozen) => {
    if (!window.confirm(`${frozen ? 'Unfreeze' : 'Freeze'} this account?`)) return;
    try { await adminAPI.freezeAccount({ userId, reason: 'Admin action' }); toast.success(`Account ${frozen ? 'unfrozen' : 'frozen'}`); loadUsers(search); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const handleCredit = async (e) => {
    e.preventDefault(); setProcessing(true);
    try { await adminAPI.manualCredit(creditForm); toast.success('Credit successful'); setCreditForm({ userId: '', amount: '', description: '' }); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed'); } finally { setProcessing(false); }
  };

  const handleLoan = async (loanId, action) => {
    setProcessing(true);
    try { await loanAPI.process({ loanId, action, adminNote: `${action} by admin` }); toast.success(`Loan ${action}d`); loadStats(); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed'); } finally { setProcessing(false); }
  };

  return (
    <div className="admin-page">
      <div className="page-header"><div><h2>Admin Dashboard</h2><p className="text-muted">Manage users, transactions, and loans</p></div></div>
      <div className="tabs mb-4">
        {['overview','users','transactions','loans','credit'].map(t => (
          <button key={t} className={`tab-btn ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)} style={{textTransform:'capitalize'}}>{t}</button>
        ))}
      </div>
      {tab === 'overview' && (
        <>
          {loading ? <div className="shimmer" style={{height:120,borderRadius:16}} /> : (
            <div className="admin-stats-grid">
              {[{label:'Total Users',val:stats?.stats?.totalUsers,icon:FiUsers,color:'#3b82f6'},{label:'Total Volume',val:fmt(stats?.stats?.totalVolume||0),icon:FiDollarSign,color:'#10b981'},{label:'Active Loans',val:stats?.stats?.totalLoans,icon:FiTrendingUp,color:'#f59e0b'},{label:'Flagged Txns',val:stats?.stats?.flaggedTxns,icon:FiAlertTriangle,color:'#ef4444'}].map(({label,val,icon:Icon,color}) => (
                <div key={label} className="card admin-stat-card"><div className="admin-stat-icon" style={{background:`${color}22`,color}}><Icon size={22} /></div><div><p className="admin-stat-label">{label}</p><p className="admin-stat-val">{val ?? '—'}</p></div></div>
              ))}
            </div>
          )}
          {stats?.pendingLoans?.length > 0 && (
            <>
              <h3 className="section-title">Pending Loans</h3>
              <div className="card">
                {stats.pendingLoans.map(loan => (
                  <div key={loan._id} className="loan-table-row">
                    <div><p className="loan-applicant">{loan.user?.firstName} {loan.user?.lastName}</p><p className="loan-email">{loan.user?.email}</p></div>
                    <span className="badge badge-info" style={{textTransform:'capitalize'}}>{loan.type}</span>
                    <span className="loan-amount">{fmt(loan.amount)}</span>
                    <span className="loan-date">{format(new Date(loan.createdAt), 'MMM dd')}</span>
                    <div className="loan-actions">
                      <button className="btn btn-success" style={{padding:'6px 14px',fontSize:12}} disabled={processing} onClick={() => handleLoan(loan.loanId,'approve')}>Approve</button>
                      <button className="btn btn-danger" style={{padding:'6px 14px',fontSize:12}} disabled={processing} onClick={() => handleLoan(loan.loanId,'reject')}>Reject</button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}
      {tab === 'users' && (
        <>
          <input className="input" placeholder="Search by name, email, phone..." value={search} onChange={e => { setSearch(e.target.value); loadUsers(e.target.value); }} style={{marginBottom:16}} />
          <div className="card users-table-card">
            {users.map(u => (
              <div key={u._id} className="users-table-row">
                <div><p className="user-name-cell">{u.firstName} {u.lastName}</p><p className="user-email-cell">{u.email}</p></div>
                <span className="user-phone">{u.phone}</span>
                <span className="user-joined">{format(new Date(u.createdAt), 'MMM dd, yyyy')}</span>
                <span className={`badge badge-${u.isFrozen ? 'error' : u.isVerified ? 'success' : 'warning'}`}>{u.isFrozen ? 'Frozen' : u.isVerified ? 'Active' : 'Unverified'}</span>
                <button className={`btn ${u.isFrozen ? 'btn-success' : 'btn-danger'}`} style={{padding:'6px 14px',fontSize:12}} onClick={() => handleFreeze(u._id, u.isFrozen)}>{u.isFrozen ? 'Unfreeze' : 'Freeze'}</button>
              </div>
            ))}
            {users.length === 0 && <p className="empty-state">No users found</p>}
          </div>
        </>
      )}
      {tab === 'transactions' && (
        <>
          <label className="toggle-label" style={{marginBottom:12}}><input type="checkbox" checked={showFlagged} onChange={e => setShowFlagged(e.target.checked)} /> Show flagged only</label>
          <div className="card">
            {txns.map(txn => (
              <div key={txn._id} className={`txn-admin-row ${txn.isFlagged ? 'flagged' : ''}`}>
                <span className="txn-id-cell">{txn.transactionId}</span>
                <span className="txn-amt-cell">{fmt(txn.amount)}</span>
                <span className="badge badge-info" style={{textTransform:'capitalize',fontSize:11}}>{txn.type.replace('_',' ')}</span>
                <span className={`badge badge-${txn.status === 'completed' ? 'success' : 'warning'}`}>{txn.status}</span>
                <span>{txn.isFlagged ? <span className="badge badge-error">⚠️ Flagged</span> : '—'}</span>
                <span className="txn-date-sm">{format(new Date(txn.createdAt), 'MMM dd, HH:mm')}</span>
              </div>
            ))}
            {txns.length === 0 && <p className="empty-state">No transactions found</p>}
          </div>
        </>
      )}
      {tab === 'loans' && (
        <div className="card" style={{maxWidth:500}}>
          <h3>Process Loan by ID</h3>
          <div className="input-group" style={{marginTop:16}}><label>Loan ID</label><input className="input" placeholder="e.g. LN1234567890" id="admin-loan-id" /></div>
          <div style={{display:'flex',gap:10,marginTop:12}}>
            <button className="btn btn-success" disabled={processing} onClick={() => { const id = document.getElementById('admin-loan-id').value; if(id) handleLoan(id,'approve'); }}>Approve</button>
            <button className="btn btn-danger" disabled={processing} onClick={() => { const id = document.getElementById('admin-loan-id').value; if(id) handleLoan(id,'reject'); }}>Reject</button>
          </div>
        </div>
      )}
      {tab === 'credit' && (
        <form className="card" style={{maxWidth:500,display:'flex',flexDirection:'column',gap:16}} onSubmit={handleCredit}>
          <h3>Manual Credit</h3>
          <div className="input-group"><label>User ID</label><input className="input" placeholder="MongoDB user _id" value={creditForm.userId} onChange={e => setCreditForm({...creditForm, userId: e.target.value})} required /></div>
          <div className="input-group"><label>Amount (₹)</label><input className="input" type="number" placeholder="Amount" min="1" value={creditForm.amount} onChange={e => setCreditForm({...creditForm, amount: e.target.value})} required /></div>
          <div className="input-group"><label>Description</label><input className="input" placeholder="Reason" value={creditForm.description} onChange={e => setCreditForm({...creditForm, description: e.target.value})} /></div>
          <button type="submit" className="btn btn-primary" disabled={processing}>{processing ? 'Processing...' : 'Credit Account'}</button>
        </form>
      )}
    </div>
  );
}
