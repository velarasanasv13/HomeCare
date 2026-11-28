import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { HomeCareLogo } from '../../components/HomeCareLogo';

export function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@homecare.in');
  const [password, setPassword] = useState('Admin@123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiClient.post('/auth/login', { email, password });
      const { accessToken, user } = res.data.data;
      if (user.role !== 'ADMIN') {
        setError('Access denied: Administrator role required.');
        setLoading(false);
        return;
      }
      localStorage.setItem('hc_admin_token', accessToken);
      localStorage.setItem('hc_admin_user', JSON.stringify(user));
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed. Check backend connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#FCEEE5] via-[#F8F9FA] to-[#FFF0E6] p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-100 p-8">
        <div className="flex justify-center mb-6">
          <HomeCareLogo size={44} />
        </div>
        <h1 className="text-2xl font-bold text-center text-[#0F172A]">Admin Sign In</h1>
        <p className="text-sm text-center text-slate-500 mt-1 mb-6">
          Manage providers, bookings, payments & analytics
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 text-red-700 text-sm border border-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Admin Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-[#F97316]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-[#F97316]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-full bg-[#0F172A] text-white font-semibold hover:bg-slate-800 transition cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Signing In...' : 'Sign In to Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
}
