import React, { useEffect, useState } from 'react';
import { loanAPI } from '../services/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import './Loans.css';

const fmt = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
const LOAN_RATES = { personal: 10.5, home: 8.5, car: 9.0, education: 7.5, business: 11.0 };
const calcEMI = (p, r, n) => { const monthly = r / 12 / 100; if (monthly === 0) return p / n; return Math.round(p * monthly * Math.pow(1 + monthly, n) / (Math.pow(1 + monthly, n) - 1)); };

export default function Loans() {
  const [tab, setTab] = useState('my');
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [repaying, setRepaying] = useState(false);
  const [repayLoanId, setRepayLoanId] = useState('');
  const [repayAmount, setRepayAmount] = useState('');
  const [form, setForm] = useState({ type: 'personal', amount: '', tenure: 12, purpose: '', collateral: '' });
  const [emiPreview, setEmiPreview] = useState(null);

  const loadLoans = async () => { setLoading(true); try { const { data } = await loanAPI.getMyLoans(); setLoans(data.loans); } catch {} finally { setLoading(false); } };
  useEffect(() => { loadLoans(); }, []);
  useEffect(() => {
    if (form.amount && form.tenure) {
      const rate = LOAN_RATES[form.type] || 10;
      const emi = calcEMI(parseFloat(form.amount), rate, parseInt(form.tenure));
      setEmiPreview({ emi, total: emi * form.tenure, interest: emi * form.tenure - parseFloat(form.amount) });
    } else { setEmiPreview(null); }
  }, [form.amount, form.tenure, form.type]);

  const handleApply = async (e) => {
    e.preventDefault(); setApplying(true);
    try { await loanAPI.apply(form); toast.success('Loan application submitted!'); setForm({ type: 'personal', amount: '', tenure: 12, purpose: '', collateral: '' }); setTab('my'); loadLoans(); }
    catch (err) { toast.error(err.response?.data?.message || 'Application failed'); }
    finally { setApplying(false); }
  };

  const handleRepay = async (e) => {
    e.preventDefault(); setRepaying(true);
    try { await loanAPI.repay({ loanId: repayLoanId, amount: repayAmount }); toast.success('Repayment successful!'); setRepayLoanId(''); setRepayAmount(''); loadLoans(); }
    catch (err) { toast.error(err.response?.data?.message || 'Repayment failed'); }
    finally { setRepaying(false); }
  };

  const statusColor = { pending:'warning', under_review:'info', approved:'success', rejected:'error', active:'success', closed:'info', defaulted:'error' };

  return (
    <div className="loans-page">
      <div className="page-header"><div><h2>Loans</h2><p className="text-muted">Manage your loan applications</p></div></div>
      <div className="tabs mb-4">
        {[{id:'my',label:'My Loans'},{id:'apply',label:'Apply'},{id:'repay',label:'Repay'}].map(t => (
          <button key={t.id} className={`tab-btn ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </div>
      {tab === 'my' && (
        <div className="loans-grid">
          {loading ? [...Array(3)].map((_,i) => <div key={i} className="shimmer" style={{height:200,borderRadius:16}} />) :
          loans.length === 0 ? (<div className="card empty-state-card"><p>No loans found.</p><button className="btn btn-primary mt-4" onClick={() => setTab('apply')}>Apply for a Loan</button></div>) :
          loans.map(loan => (
            <div key={loan._id} className="card loan-card">
              <div className="loan-header"><div><span className="loan-type">{loan.type} Loan</span><p className="loan-id">{loan.loanId}</p></div><span className={`badge badge-${statusColor[loan.status] || 'info'}`}>{loan.status.replace('_',' ')}</span></div>
              <div className="loan-amounts">
                <div className="loan-amt-item"><p className="amt-label">Amount</p><p className="amt-val">{fmt(loan.approvedAmount || loan.amount)}</p></div>
                <div className="loan-amt-item"><p className="amt-label">EMI</p><p className="amt-val">{fmt(loan.emi || 0)}/mo</p></div>
                <div className="loan-amt-item"><p className="amt-label">Remaining</p><p className="amt-val" style={{color:'#ef4444'}}>{fmt(loan.remainingAmount || 0)}</p></div>
                <div className="loan-amt-item"><p className="amt-label">Rate</p><p className="amt-val">{loan.interestRate}%</p></div>
              </div>
              {loan.status === 'active' && (<div className="loan-progress"><div className="progress-bar"><div className="progress-fill" style={{width:`${((loan.totalPaid||0)/(loan.approvedAmount||loan.amount))*100}%`}} /></div><p className="progress-label">Paid {fmt(loan.totalPaid||0)} of {fmt(loan.approvedAmount||loan.amount)}</p></div>)}
              {loan.status === 'active' && (<button className="btn btn-secondary mt-4" style={{width:'100%'}} onClick={() => { setRepayLoanId(loan.loanId); setRepayAmount(loan.emi); setTab('repay'); }}>Make Repayment</button>)}
              {loan.adminNote && <p className="admin-note">{loan.adminNote}</p>}
            </div>
          ))}
        </div>
      )}
      {tab === 'apply' && (
        <div className="apply-layout">
          <form className="card apply-form" onSubmit={handleApply}>
            <h3>Loan Application</h3>
            <div className="grid-2">
              <div className="input-group"><label>Loan Type</label><select className="input" value={form.type} onChange={e => setForm({...form, type: e.target.value})}>{Object.keys(LOAN_RATES).map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase()+t.slice(1)} — {LOAN_RATES[t]}%</option>)}</select></div>
              <div className="input-group"><label>Amount (₹)</label><input className="input" type="number" placeholder="e.g. 100000" min="1000" value={form.amount} onChange={e => setForm({...form, amount: e.target.value})} required /></div>
              <div className="input-group"><label>Tenure (months)</label><select className="input" value={form.tenure} onChange={e => setForm({...form, tenure: e.target.value})}>{[6,12,18,24,36,48,60,84,120].map(t => <option key={t} value={t}>{t} months</option>)}</select></div>
              <div className="input-group"><label>Purpose</label><input className="input" placeholder="What's the loan for?" value={form.purpose} onChange={e => setForm({...form, purpose: e.target.value})} /></div>
            </div>
            <button type="submit" className="btn btn-primary w-full" disabled={applying}>{applying ? 'Submitting...' : 'Submit Application'}</button>
          </form>
          {emiPreview && (
            <div className="card emi-preview">
              <h4>EMI Preview</h4>
              <div className="emi-big">{fmt(emiPreview.emi)}<span>/month</span></div>
              <div className="emi-breakdown">
                <div className="emi-row"><span>Principal</span><strong>{fmt(parseFloat(form.amount))}</strong></div>
                <div className="emi-row"><span>Total Interest</span><strong style={{color:'#f59e0b'}}>{fmt(emiPreview.interest)}</strong></div>
                <div className="emi-row"><span>Total Payable</span><strong style={{color:'#ef4444'}}>{fmt(emiPreview.total)}</strong></div>
                <div className="emi-row"><span>Rate</span><strong>{LOAN_RATES[form.type]}% p.a.</strong></div>
              </div>
            </div>
          )}
        </div>
      )}
      {tab === 'repay' && (
        <div className="card" style={{maxWidth:500}}>
          <h3>Loan Repayment</h3>
          <form onSubmit={handleRepay} style={{display:'flex',flexDirection:'column',gap:16,marginTop:16}}>
            <div className="input-group"><label>Loan ID</label><select className="input" value={repayLoanId} onChange={e => setRepayLoanId(e.target.value)} required><option value="">Select loan</option>{loans.filter(l => l.status === 'active').map(l => <option key={l._id} value={l.loanId}>{l.loanId} — {fmt(l.remainingAmount)} remaining</option>)}</select></div>
            <div className="input-group"><label>Amount (₹)</label><input className="input" type="number" placeholder="Enter amount" min="1" value={repayAmount} onChange={e => setRepayAmount(e.target.value)} required /></div>
            <button type="submit" className="btn btn-primary w-full" disabled={repaying}>{repaying ? 'Processing...' : 'Make Repayment'}</button>
          </form>
        </div>
      )}
    </div>
  );
}
