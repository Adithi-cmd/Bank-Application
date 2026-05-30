import axios from 'axios';

const API = axios.create({ baseURL: 'http://localhost:5000/api' });

// Attach token
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auto refresh on 401
API.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const refreshToken = localStorage.getItem('refreshToken');
        const { data } = await axios.post('http://localhost:5000/api/auth/refresh-token', { refreshToken });
        localStorage.setItem('accessToken', data.accessToken);
        original.headers.Authorization = `Bearer ${data.accessToken}`;
        return API(original);
      } catch {
        localStorage.clear();
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

// Auth
export const authAPI = {
  register: (data) => API.post('/auth/register', data),
  verifyOTP: (data) => API.post('/auth/verify-otp', data),
  login: (data) => API.post('/auth/login', data),
  logout: () => API.post('/auth/logout'),
  forgotPassword: (data) => API.post('/auth/forgot-password', data),
  resetPassword: (data) => API.post('/auth/reset-password', data),
  getProfile: () => API.get('/auth/profile'),
  updateProfile: (data) => API.put('/auth/profile', data),
  changePassword: (data) => API.put('/auth/change-password', data),
};

// Account
export const accountAPI = {
  get: () => API.get('/accounts'),
  getBalance: () => API.get('/accounts/balance'),
  getStatement: (params) => API.get('/accounts/statement', { params }),
  blockCard: () => API.post('/accounts/block-card'),
  unblockCard: () => API.post('/accounts/unblock-card'),
  updateSpendingLimit: (data) => API.put('/accounts/spending-limit', data),
  updateAutoSave: (data) => API.put('/accounts/auto-save', data),
  addNominee: (data) => API.post('/accounts/nominee', data),
};

// Transactions
export const transactionAPI = {
  transfer: (data) => API.post('/transactions/transfer', data),
  deposit: (data) => API.post('/transactions/deposit', data),
  withdraw: (data) => API.post('/transactions/withdraw', data),
  billPayment: (data) => API.post('/transactions/bill-payment', data),
  getAll: (params) => API.get('/transactions', { params }),
  getOne: (id) => API.get(`/transactions/${id}`),
};

// Loans
export const loanAPI = {
  apply: (data) => API.post('/loans/apply', data),
  getMyLoans: () => API.get('/loans/my'),
  getOne: (id) => API.get(`/loans/${id}`),
  repay: (data) => API.post('/loans/repay', data),
  process: (data) => API.post('/loans/process', data),
};

// Analytics
export const analyticsAPI = {
  dashboard: () => API.get('/analytics/dashboard'),
  spending: (params) => API.get('/analytics/spending', { params }),
};

// Notifications
export const notificationAPI = {
  getAll: (params) => API.get('/notifications', { params }),
  readAll: () => API.put('/notifications/read-all'),
  readOne: (id) => API.put(`/notifications/${id}/read`),
  delete: (id) => API.delete(`/notifications/${id}`),
};

// Admin
export const adminAPI = {
  getStats: () => API.get('/admin/stats'),
  getUsers: (params) => API.get('/admin/users', { params }),
  getUserDetails: (id) => API.get(`/admin/users/${id}`),
  freezeAccount: (data) => API.post('/admin/freeze-account', data),
  getTransactions: (params) => API.get('/admin/transactions', { params }),
  manualCredit: (data) => API.post('/admin/manual-credit', data),
};

export default API;