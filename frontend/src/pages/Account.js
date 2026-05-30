import React, { useEffect, useState } from 'react';
import { accountAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { FiEye, FiEyeOff, FiShield, FiUser } from 'react-icons/fi';
import './Account.css';

const fmt = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

export default function Account() {
  const { updateAccount } = useAuth();
  const [accountData, setAccountData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCard, setShowCard] = useState(false);
  const [limitForm, setLimitForm] = useState({ daily: '', monthly: '' });
  const [autoSave, setAutoSave] = useState({ enabled: false, amount: '', frequency: 'monthly' });
  const [nominee, setNominee] = useState({ name: '', relation: '', percentage: 100 });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const { data } = await accountAPI.get();
      setAccountData(data.account);
      setLimitForm({ daily: data.account.spendingLimit?.daily || 100000, monthly: data.account.spendingLimit?.monthly || 500000 });
      setAutoSave({ enabled: data.account.autoSave?.enabled || false, amount: data.account.autoSave?.amount || '', frequency: data.account.autoSave?.frequency || 'monthly' });
      updateAccount(data.account);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleBlockCard = async () => {
    if (!window.confirm(accountData.card?.isBlocked ? 'Unblock your card?' : 'Block your card?')) return;
    try { if (accountData.card?.isBlocked) await accountAPI.unblockCard(); else await accountAPI.blockCard(); toast.success(`Card ${accountData.card?.isBlocked ? 'unblocked' : 'blocked'}`); load(); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const handleUpdateLimits = async (e) => {
    e.preventDefault(); setSaving(true);
    try { await accountAPI.updateSpendingLimit(limitForm); toast.success('Spending limits updated'); load(); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed'); } finally { setSaving(false); }
  };

  const handleAutoSave = async (e) => {
    e.preventDefault(); setSaving(true);
    try { await accountAPI.updateAutoSave(autoSave); toast.success('Auto-save settings updated'); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed'); } finally { setSaving(false); }
  };

  const handleAddNominee = async (e) => {
    e.preventDefault(); setSaving(true);
    try { await accountAPI.addNominee(nominee); toast.success('Nominee added'); setNominee({ name: '', relation: '', percentage: 100 }); load(); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed'); } finally { setSaving(false); }
  };

  if (loading) return <div className="account-page">{[...Array(4)].map((_,i) => <div key={i} className="shimmer" style={{height:200,borderRadius:16,marginBottom:16}} />)}</div>;

  return (
    <div className="account-page">
      <div className="page-header"><div><h2>Account Details</h2><p className="text-muted">Manage your account settings</p></div></div>
      <div className="account-grid">
        <div className="card account-info-card">
          {[['Account Number', accountData?.accountNumber],['Account Type', accountData?.accountType],['IFSC Code', accountData?.ifscCode],['UPI ID', accountData?.upiId],['Balance', fmt(accountData?.balance || 0)],['Min Balance', fmt(accountData?.minimumBalance || 0)],['Status', accountData?.isFrozen ? 'Frozen' : 'Active']].map(([k,v]) => (
            <div key={k} className="acc-info-row"><span>{k}</span><strong style={{textTransform:'capitalize'}}>{v}</strong></div>
          ))}
        </div>
        <div>
          <div className={`debit-card ${accountData?.card?.isBlocked ? 'blocked' : ''}`}>
            <div className="dc-top"><span className="dc-bank">BankApp</span></div>
            <div className="dc-number">{showCard ? accountData?.card?.number : '•••• •••• •••• ' + (accountData?.card?.number?.slice(-4) || '****')}</div>
            <div className="dc-bottom">
              <div><p className="dc-label">Valid Thru</p><p className="dc-val">{accountData?.card?.expiry}</p></div>
              <div><p className="dc-label">CVV</p><p className="dc-val">{showCard ? accountData?.card?.cvv : '•••'}</p></div>
            </div>
            {accountData?.card?.isBlocked && <div className="blocked-overlay">BLOCKED</div>}
          </div>
          <div className="card-actions">
            <button className="btn btn-secondary" onClick={() => setShowCard(!showCard)}>{showCard ? <><FiEyeOff size={14}/> Hide</> : <><FiEye size={14}/> Show</>}</button>
            <button className={`btn ${accountData?.card?.isBlocked ? 'btn-success' : 'btn-danger'}`} onClick={handleBlockCard}><FiShield size={14}/> {accountData?.card?.isBlocked ? 'Unblock' : 'Block'}</button>
          </div>
        </div>
        <div className="card">
          <h4>Spending Limits</h4>
          <form onSubmit={handleUpdateLimits} style={{display:'flex',flexDirection:'column',gap:14,marginTop:16}}>
            <div className="input-group"><label>Daily Limit (₹)</label><input className="input" type="number" value={limitForm.daily} onChange={e => setLimitForm({...limitForm, daily: e.target.value})} /></div>
            <div className="input-group"><label>Monthly Limit (₹)</label><input className="input" type="number" value={limitForm.monthly} onChange={e => setLimitForm({...limitForm, monthly: e.target.value})} /></div>
            <button type="submit" className="btn btn-primary" disabled={saving}>Update Limits</button>
          </form>
        </div>
        <div className="card">
          <h4>Auto Save</h4>
          <form onSubmit={handleAutoSave} style={{display:'flex',flexDirection:'column',gap:14,marginTop:16}}>
            <label className="toggle-row"><span>Enable Auto Save</span><div className={`toggle ${autoSave.enabled ? 'on' : ''}`} onClick={() => setAutoSave({...autoSave, enabled: !autoSave.enabled})} /></label>
            {autoSave.enabled && (<>
              <div className="input-group"><label>Amount (₹)</label><input className="input" type="number" placeholder="Amount to save" value={autoSave.amount} onChange={e => setAutoSave({...autoSave, amount: e.target.value})} /></div>
              <div className="input-group"><label>Frequency</label><select className="input" value={autoSave.frequency} onChange={e => setAutoSave({...autoSave, frequency: e.target.value})}><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></div>
            </>)}
            <button type="submit" className="btn btn-primary" disabled={saving}>Save Settings</button>
          </form>
        </div>
        <div className="card">
          <h4><FiUser size={16} /> Nominees</h4>
          {accountData?.nominees?.map((n, i) => (<div key={i} className="nominee-row"><span>{n.name}</span><span style={{color:'var(--text-secondary)'}}>{n.relation}</span><span className="badge badge-info">{n.percentage}%</span></div>))}
          <form onSubmit={handleAddNominee} style={{display:'flex',flexDirection:'column',gap:14,marginTop:12}}>
            <div className="grid-2">
              <div className="input-group"><label>Name</label><input className="input" placeholder="Nominee name" value={nominee.name} onChange={e => setNominee({...nominee, name: e.target.value})} required /></div>
              <div className="input-group"><label>Relation</label><input className="input" placeholder="e.g. Spouse" value={nominee.relation} onChange={e => setNominee({...nominee, relation: e.target.value})} required /></div>
            </div>
            <button type="submit" className="btn btn-secondary" disabled={saving}>Add Nominee</button>
          </form>
        </div>
      </div>
    </div>
  );
}
