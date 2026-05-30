import React, { useState, useCallback } from 'react';
import { transactionAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { FiArrowUpRight, FiArrowDownLeft, FiFilter, FiDownload } from 'react-icons/fi';
import { format } from 'date-fns';
import './Transactions.css';

const fmt = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
const TYPES = ['all','transfer','deposit','withdrawal','bill_payment','loan_repayment','loan_disbursement'];
const CATEGORIES = ['all','food','shopping','transport','utilities','entertainment','health','education','salary','investment','other'];

export default function Transactions() {
  const { user, account } = useAuth();
  const [txns, setTxns] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [page, setPage] = React.useState(1);
  const [total, setTotal] = React.useState(0);
  const [pages, setPages] = React.useState(1);
  const [filters, setFilters] = React.useState({ type: 'all', category: 'all', startDate: '', endDate: '' });
  const [showFilters, setShowFilters] = React.useState(false);
  const [selected, setSelected] = React.useState(null);
  const limit = 15;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit };
      if (filters.type !== 'all') params.type = filters.type;
      if (filters.category !== 'all') params.category = filters.category;
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;
      const { data } = await transactionAPI.getAll(params);
      setTxns(data.transactions);
      setTotal(data.total);
      setPages(data.pages);
    } catch {} finally { setLoading(false); }
  }, [page, filters]);

  React.useEffect(() => { load(); }, [load]);

  const isCredit = (txn) => txn.toUser?._id === (user._id || user.id) || txn.type === 'deposit' || txn.type === 'loan_disbursement';

  const exportCSV = () => {
    const headers = ['Date','Type','Amount','Description','Status','Transaction ID'];
    const rows = txns.map(t => [format(new Date(t.createdAt), 'yyyy-MM-dd HH:mm'), t.type, t.amount, t.description || '', t.status, t.transactionId]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'transactions.csv'; a.click();
  };

  return (
    <div className="txns-page">
      <div className="page-header">
        <div><h2>Transactions</h2><p className="text-muted">{total} total transactions</p></div>
        <div className="flex gap-2">
          <button className="btn btn-secondary" onClick={() => setShowFilters(!showFilters)}><FiFilter size={15} /> Filters</button>
          <button className="btn btn-secondary" onClick={exportCSV}><FiDownload size={15} /> Export</button>
        </div>
      </div>
      {showFilters && (
        <div className="card filters-card">
          <div className="filters-grid">
            <div className="input-group">
              <label>Type</label>
              <select className="input" value={filters.type} onChange={e => { setFilters({...filters, type: e.target.value}); setPage(1); }}>
                {TYPES.map(t => <option key={t} value={t}>{t === 'all' ? 'All Types' : t.replace('_',' ')}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label>Category</label>
              <select className="input" value={filters.category} onChange={e => { setFilters({...filters, category: e.target.value}); setPage(1); }}>
                {CATEGORIES.map(c => <option key={c} value={c}>{c === 'all' ? 'All Categories' : c}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label>From Date</label>
              <input type="date" className="input" value={filters.startDate} onChange={e => { setFilters({...filters, startDate: e.target.value}); setPage(1); }} />
            </div>
            <div className="input-group">
              <label>To Date</label>
              <input type="date" className="input" value={filters.endDate} onChange={e => { setFilters({...filters, endDate: e.target.value}); setPage(1); }} />
            </div>
          </div>
          <button className="btn btn-secondary mt-4" style={{width:'auto'}} onClick={() => { setFilters({ type:'all', category:'all', startDate:'', endDate:'' }); setPage(1); }}>Clear Filters</button>
        </div>
      )}
      <div className="card txns-table-card">
        {loading ? ([...Array(8)].map((_, i) => <div key={i} className="shimmer" style={{height: 60, marginBottom: 8}} />)) :
        txns.length === 0 ? (<p className="empty-state">No transactions found</p>) : (
          <>
            <div className="txns-table">
              <div className="table-header">
                <span>Transaction</span><span className="hide-sm">Date</span><span className="hide-sm">Type</span><span>Amount</span><span className="hide-sm">Status</span>
              </div>
              {txns.map(txn => (
                <div key={txn._id} className="table-row" onClick={() => setSelected(selected?._id === txn._id ? null : txn)}>
                  <div className="txn-cell-main">
                    <div className="txn-dot" style={{background: '#3b82f6'}} />
                    <div>
                      <p className="txn-title">{txn.description || txn.type.replace(/_/g,' ')}</p>
                      <p className="txn-sub hide-md">{isCredit(txn) ? `From: ${txn.fromUser?.firstName || 'System'}` : `To: ${txn.toUser?.firstName || 'System'}`}</p>
                    </div>
                  </div>
                  <span className="hide-sm txn-date-cell">{format(new Date(txn.createdAt), 'MMM dd, yyyy')}</span>
                  <span className="hide-sm"><span className="badge badge-info" style={{textTransform:'capitalize',fontSize:11}}>{txn.type.replace(/_/g,' ')}</span></span>
                  <span className={`txn-amt ${isCredit(txn) ? 'amount-positive' : 'amount-negative'}`}>{isCredit(txn) ? '+' : '-'}{fmt(txn.amount)}</span>
                  <span className="hide-sm"><span className={`badge badge-${txn.status === 'completed' ? 'success' : txn.status === 'failed' ? 'error' : 'warning'}`}>{txn.status}</span></span>
                </div>
              ))}
            </div>
            {selected && (
              <div className="txn-detail-panel">
                <h4>Transaction Details</h4>
                <div className="detail-grid">
                  {[['ID', selected.transactionId],['Amount', fmt(selected.amount)],['Type', selected.type],['Method', selected.method || '—'],['Status', selected.status],['Date', format(new Date(selected.createdAt), 'PPpp')],['Description', selected.description || '—']].map(([k, v]) => (
                    <div key={k} className="detail-row"><span className="detail-key">{k}</span><span className="detail-val">{v}</span></div>
                  ))}
                </div>
              </div>
            )}
            <div className="pagination">
              <button className="btn btn-secondary" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <span className="page-info">Page {page} of {pages}</span>
              <button className="btn btn-secondary" disabled={page === pages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
