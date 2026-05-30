const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: false,
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
});

const sendEmail = async ({ to, subject, html }) => {
  try {
    await transporter.sendMail({
      from: `"BankApp" <${process.env.EMAIL_USER}>`,
      to, subject, html
    });
  } catch (err) {
    console.error('Email error:', err);
  }
};

const otpEmailTemplate = (otp, name) => `
<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:20px;background:#0f172a;color:#fff;border-radius:12px;">
  <h2 style="color:#3b82f6;">BankApp Security</h2>
  <p>Hello ${name},</p>
  <p>Your OTP for verification is:</p>
  <div style="background:#1e3a5f;padding:20px;border-radius:8px;text-align:center;font-size:32px;font-weight:bold;letter-spacing:8px;color:#60a5fa;">${otp}</div>
  <p style="color:#94a3b8;">Valid for 10 minutes. Do not share this with anyone.</p>
</div>`;

const transactionEmailTemplate = (txn, name) => `
<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:20px;background:#0f172a;color:#fff;border-radius:12px;">
  <h2 style="color:#10b981;">Transaction Alert</h2>
  <p>Hello ${name},</p>
  <p>A transaction was processed on your account:</p>
  <table style="width:100%;border-collapse:collapse;">
    <tr><td style="color:#94a3b8;padding:8px;">Transaction ID</td><td>${txn.transactionId}</td></tr>
    <tr><td style="color:#94a3b8;padding:8px;">Amount</td><td style="color:${txn.type==='deposit'?'#10b981':'#ef4444'}">₹${txn.amount}</td></tr>
    <tr><td style="color:#94a3b8;padding:8px;">Type</td><td>${txn.type}</td></tr>
    <tr><td style="color:#94a3b8;padding:8px;">Status</td><td>${txn.status}</td></tr>
    <tr><td style="color:#94a3b8;padding:8px;">Date</td><td>${new Date(txn.createdAt).toLocaleString()}</td></tr>
  </table>
</div>`;

module.exports = { sendEmail, otpEmailTemplate, transactionEmailTemplate };