import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';
import './Auth.css';

export default function Register() {
  const [step, setStep] = useState(1);
  const [userId, setUserId] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', phone: '', password: '', confirmPassword: ''
  });
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) return toast.error('Passwords do not match');
    if (form.password.length < 8) return toast.error('Password must be at least 8 characters');
    setLoading(true);
    try {
      const { data } = await authAPI.register(form);
      setUserId(data.userId);
      setStep(2);
      toast.success('OTP sent to your email!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authAPI.verifyOTP({ userId, otp });
      toast.success('Account verified! Please login.');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-bg">
        <div className="auth-orb auth-orb-1" /><div className="auth-orb auth-orb-2" />
      </div>
      <div className="auth-container">
        <div className="auth-card">
          <div className="auth-logo">
            <div className="auth-logo-icon">B</div>
            <h1>BankApp</h1>
          </div>

          {step === 1 ? (
            <>
              <p className="auth-subtitle">Open your account in minutes</p>
              <form onSubmit={handleRegister} className="auth-form">
                <div className="grid-2">
                  <div className="input-group">
                    <label>First Name</label>
                    <input className="input" placeholder="John" value={form.firstName}
                      onChange={e => setForm({...form, firstName: e.target.value})} required />
                  </div>
                  <div className="input-group">
                    <label>Last Name</label>
                    <input className="input" placeholder="Doe" value={form.lastName}
                      onChange={e => setForm({...form, lastName: e.target.value})} required />
                  </div>
                </div>
                <div className="input-group">
                  <label>Email</label>
                  <input className="input" type="email" placeholder="you@email.com" value={form.email}
                    onChange={e => setForm({...form, email: e.target.value})} required />
                </div>
                <div className="input-group">
                  <label>Phone</label>
                  <input className="input" type="tel" placeholder="+91 9876543210" value={form.phone}
                    onChange={e => setForm({...form, phone: e.target.value})} required />
                </div>
                <div className="input-group">
                  <label>Password</label>
                  <input className="input" type="password" placeholder="Min 8 characters" value={form.password}
                    onChange={e => setForm({...form, password: e.target.value})} required />
                </div>
                <div className="input-group">
                  <label>Confirm Password</label>
                  <input className="input" type="password" placeholder="Repeat password" value={form.confirmPassword}
                    onChange={e => setForm({...form, confirmPassword: e.target.value})} required />
                </div>
                <button type="submit" className="btn btn-primary w-full" disabled={loading}>
                  {loading ? 'Creating Account...' : 'Create Account'}
                </button>
              </form>
              <p className="auth-footer">Already have an account? <Link to="/login" className="auth-link">Sign in</Link></p>
            </>
          ) : (
            <>
              <p className="auth-subtitle">Enter the OTP sent to <strong>{form.email}</strong></p>
              <form onSubmit={handleVerify} className="auth-form">
                <div className="input-group">
                  <label>OTP Code</label>
                  <input className="input otp-input" placeholder="6-digit code" value={otp}
                    onChange={e => setOtp(e.target.value)} maxLength={6} required />
                </div>
                <button type="submit" className="btn btn-primary w-full" disabled={loading}>
                  {loading ? 'Verifying...' : 'Verify & Activate'}
                </button>
                <button type="button" className="btn btn-secondary w-full"
                  onClick={() => { setStep(1); setOtp(''); }}>
                  Back
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}