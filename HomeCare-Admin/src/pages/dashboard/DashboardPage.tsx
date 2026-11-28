import { useEffect, useState } from 'react';
import { apiClient } from '../../api/client';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Users, Wrench, CalendarCheck, IndianRupee, Clock } from 'lucide-react';

interface DashboardStats {
  totalCustomers: number;
  totalProviders: number;
  pendingProviderApprovals: number;
  totalBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  totalRevenue: number;
  monthlyRevenue: number;
}

export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);

  useEffect(() => {
    apiClient.get('/admin/dashboard').then((res) => setStats(res.data.data)).catch(() => {});
  }, []);

  const chartData = [
    { name: 'Completed', count: stats?.completedBookings ?? 0 },
    { name: 'Total', count: stats?.totalBookings ?? 0 },
    { name: 'Cancelled', count: stats?.cancelledBookings ?? 0 },
    { name: 'Pending Prov.', count: stats?.pendingProviderApprovals ?? 0 },
  ];

  const cards = [
    { label: 'Total Customers', value: stats?.totalCustomers ?? 0, icon: Users, bg: 'bg-[#FFF0E6]', color: 'text-[#F97316]' },
    { label: 'Total Providers', value: stats?.totalProviders ?? 0, icon: Wrench, bg: 'bg-teal-50', color: 'text-[#0D9488]' },
    { label: 'Pending Approvals', value: stats?.pendingProviderApprovals ?? 0, icon: Clock, bg: 'bg-amber-50', color: 'text-amber-600' },
    { label: 'Total Bookings', value: stats?.totalBookings ?? 0, icon: CalendarCheck, bg: 'bg-slate-100', color: 'text-[#0F172A]' },
    { label: 'Total Revenue', value: `₹${stats?.totalRevenue ?? 0}`, icon: IndianRupee, bg: 'bg-emerald-50', color: 'text-emerald-600' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">Platform Overview</h1>
        <p className="text-sm text-slate-500">Real-time metrics across customers, technicians, and bookings</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
            <div className={`w-10 h-10 rounded-xl ${c.bg} ${c.color} flex items-center justify-center mb-3`}>
              <c.icon className="w-5 h-5" />
            </div>
            <p className="text-xs font-medium text-slate-500">{c.label}</p>
            <p className="text-2xl font-bold text-[#0F172A] mt-1">{c.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
        <h2 className="text-lg font-semibold text-[#0F172A] mb-4">Booking & Operations Breakdown</h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="count" fill="#F97316" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
