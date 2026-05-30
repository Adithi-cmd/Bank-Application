import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { transactionAPI, accountAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { FiSend, FiPlus, FiMinus, FiZap } from 'react-icons/fi';
import './Transfer.css';

const fmt = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
const TABS = [{ id: 'transfer', label: 'Transfer', icon: FiSend },{ id: 'deposit', label: 'Deposit', icon: FiPlus },{ id: 'withdraw', label: 'Withdraw', icon: FiMinus },{ id: 'bill', label: 'Bill Pay', icon: FiZap }];

export default function Transfer() {
  const { account, updateAccount } = useAuth();
  const location = useLocation();
  const defaultTab = new URLSearchParams(location.search).get('tab') || 'transfer';
  const [tab, setTab] = useState(defaultTab);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(null);
  const [tForm, setTForm] = useState({ toAccountNumber: '', amount: '', description: '', method: 'IMPS', remarks: '' });
  const [dForm, setDForm] = useState({ amount: '', description: '' });
  const [wForm, setWForm] = useState({ amount: '', description: '' });
  const [bForm, setBForm] = useState({ billType: 'electricity', billNumber: '', amount: '' });
  const quickAmounts = [500, 1000, 5000, 10000, 25000, 50000];

  const refreshBalance = async () => {
    try { const { data } = await accountAPI.get(); updateAccount(data.account); } catch {}
  };

  const handleTransfer = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      const { data } = await transactionAPI.transfer(tForm);
      setSuccess({ type: 'transfer', txn: data.transaction });
      toast.success('Transfer successful!');
      setTForm({ toAccountNumber: '', amount: '', description: '', method: 'IMPS', remarks: '' });
      refreshBalance();
    } catch (err) { toast.error(err.response?.data?.message || 'Transfer failed'); }
    finally { setLoading(false); }
  };

  const handleDeposit = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      const { data } = await transactionAPI.deposit(dForm);
      setSuccess({ type: 'deposit', txn: data.transaction, balance: data.balance });
      toast.success('Deposit successful!');
      setDForm({ amount: '', description: '' }); refreshBalance();
    } catch (err) { toast.error(err.response?.data?.message || 'Deposit failed'); }
    finally { setLoading(false); }
  };

  const handleWithdraw = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      const { data } = await transactionAPI.withdraw(wForm);
      setSuccess({ type: 'withdrawal', txn: data.transaction, balance: data.balance });
      toast.success('Withdrawal successful!');
      setWForm({ amount: '', description: '' }); refreshBalance();
    } catch (err) { toast.error(err.response?.data?.message || 'Withdrawal failed'); }
    finally { setLoading(false); }
  };

  const handleBillPay = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      const { data } = await transactionAPI.billPayment(bForm);
      setSuccess({ type: 'bill_payment', txn: data.transaction });
      toast.success('Bill paid!');
      setBForm({ billType: 'electricity', billNumber: '', amount: '' }); refreshBalance();
    } catch (err) { toast.error(err.response?.data?.message || 'Bill payment failed'); }
    finally { setLoading(false); }
  };

  return (
    <div className="transfer-page">
      <div className="page-header">
        <div><h2>Money Operations</h2><p className="text-muted">Balance: <strong style={{color:'#10b981'}}>{fmt(account?.balance || 0)}</strong></p></div>
      </div>
      <div className="transfer-layout">
        <div className="transfer-main">
          <div className="tabs">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button key={id} className={`tab-btn ${tab === id ? 'active' : ''}`} onClick={() => { setTab(id); setSuccess(null); }}><Icon size={16} /> {label}</button>
            ))}
          </div>
          {success && (
            <div className="success-card">
              <div className="success-icon">✓</div>
              <h3>{success.type === 'transfer' ? 'Transfer Successful!' : success.type === 'deposit' ? 'Deposit Successful!' : success.type === 'withdrawal' ? 'Withdrawal Successful!' : 'Bill Paid!'}</h3>
              <p>Transaction ID: <code>{success.txn.transactionId}</code></p>
              <p>Amount: <strong>{fmt(success.txn.amount)}</strong></p>
              {success.balance !== undefined && <p>New Balance: <strong style={{color:'#10b981'}}>{fmt(success.balance)}</strong></p>}
              <button className="btn btn-secondary mt-4" onClick={() => setSuccess(null)}>New Transaction</button>
            </div>
          )}
          {!success && tab === 'transfer' && (
            <form className="transfer-form card" onSubmit={handleTransfer}>
              <h3>Fund Transfer</h3>
              <div className="input-group"><label>Recipient Account Number *</label><input className="input" placeholder="10-digit account number" value={tForm.toAccountNumber} onChange={e => setTForm({...tForm, toAccountNumber: e.target.value})} required /></div>
              <div className="input-group">
                <label>Amount (₹) *</label>
                <input className="input" type="number" placeholder="Enter amount" min="1" value={tForm.amount} onChange={e => setTForm({...tForm, amount: e.target.value})} required />
                <div className="quick-amounts">{quickAmounts.map(a => <button key={a} type="button" className="quick-amt-btn" onClick={() => setTForm({...tForm, amount: a})}>₹{a >= 1000 ? `${a/1000}K` : a}</button>)}</div>
              </div>
              <div className="input-group"><label>Method</label><select className="input" value={tForm.method} onChange={e => setTForm({...tForm, method: e.target.value})}>{['IMPS','NEFT','RTGS','UPI'].map(m => <option key={m} value={m}>{m}</option>)}</select></div>
              <div className="input-group"><label>Description</label><input className="input" placeholder="What's this for?" value={tForm.description} onChange={e => setTForm({...tForm, description: e.target.value})} /></div>
              <button type="submit" className="btn btn-primary w-full" disabled={loading}>{loading ? 'Processing...' : 'Send Money'}</button>
            </form>
          )}
          {!success && tab === 'deposit' && (
            <form className="transfer-form card" onSubmit={handleDeposit}>
              <h3>Deposit Funds</h3>
              <div className="input-group">
                <label>Amount (₹) *</label>
                <input className="input" type="number" placeholder="Enter amount" min="1" value={dForm.amount} onChange={e => setDForm({...dForm, amount: e.target.value})} required />
                <div className="quick-amounts">{quickAmounts.map(a => <button key={a} type="button" className="quick-amt-btn" onClick={() => setDForm({...dForm, amount: a})}>₹{a >= 1000 ? `${a/1000}K` : a}</button>)}</div>
              </div>
              <div className="input-group"><label>Description</label><input className="input" placeholder="Source of funds" value={dForm.description} onChange={e => setDForm({...dForm, description: e.target.value})} /></div>
              <button type="submit" className="btn btn-success w-full" disabled={loading}>{loading ? 'Processing...' : 'Deposit'}</button>
            </form>
          )}
          {!success && tab === 'withdraw' && (
            <form className="transfer-form card" onSubmit={handleWithdraw}>
              <h3>Withdraw Funds</h3>
              <div className="input-group">
                <label>Amount (₹) *</label>
                <input className="input" type="number" placeholder="Enter amount" min="1" value={wForm.amount} onChange={e => setWForm({...wForm, amount: e.target.value})} required />
                <div className="quick-amounts">{quickAmounts.map(a => <button key={a} type="button" className="quick-amt-btn" onClick={() => setWForm({...wForm, amount: a})}>₹{a >= 1000 ? `${a/1000}K` : a}</button>)}</div>
              </div>
              <div className="input-group"><label>Description</label><input className="input" placeholder="Reason" value={wForm.description} onChange={e => setWForm({...wForm, description: e.target.value})} /></div>
              <button type="submit" className="btn btn-danger w-full" disabled={loading}>{loading ? 'Processing...' : 'Withdraw'}</button>
            </form>
          )}
          {!success && tab === 'bill' && (
            <form className="transfer-form card" onSubmit={handleBillPay}>
              <h3>Bill Payment</h3>
              <div className="input-group"><label>Bill Type</label><select className="input" value={bForm.billType} onChange={e => setBForm({...bForm, billType: e.target.value})}>{['electricity','water','gas','internet','mobile','dth','insurance','tax'].map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase()+t.slice(1)}</option>)}</select></div>
              <div className="input-group"><label>Bill Number *</label><input className="input" placeholder="Consumer number" value={bForm.billNumber} onChange={e => setBForm({...bForm, billNumber: e.target.value})} required /></div>
              <div className="input-group"><label>Amount (₹) *</label><input className="input" type="number" placeholder="Bill amount" min="1" value={bForm.amount} onChange={e => setBForm({...bForm, amount: e.target.value})} required /></div>
              <button type="submit" className="btn btn-primary w-full" disabled={loading}>{loading ? 'Processing...' : 'Pay Bill'}</button>
            </form>
          )}
        </div>
        <div className="transfer-info">
          <div className="card"><h4>Transfer Limits</h4><div className="limit-row"><span>Daily</span><strong>{fmt(account?.spendingLimit?.daily || 100000)}</strong></div><div className="limit-row"><span>Monthly</span><strong>{fmt(account?.spendingLimit?.monthly || 500000)}</strong></div></div>
          <div className="card tip-card"><p>🔒 All transfers are encrypted and monitored for fraud.</p></div>
        </div>
      </div>
    </div>
  );
}
