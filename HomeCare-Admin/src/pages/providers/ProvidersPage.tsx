import { useEffect, useState } from 'react';
import { apiClient } from '../../api/client';

export function ProvidersPage() {
  const [providers, setProviders] = useState<any[]>([]);
  const [filter, setFilter] = useState('');

  const load = () => {
    const url = filter ? `/admin/providers?status=${filter}` : '/admin/providers';
    apiClient.get(url).then((res) => setProviders(res.data.data.content || []));
  };

  useEffect(() => {
    load();
  }, [filter]);

  const verify = async (id: number, status: string) => {
    await apiClient.put(`/admin/providers/${id}/verify`, { status, reason: `Updated by admin to ${status}` });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Service Providers</h1>
          <p className="text-sm text-slate-500">Approve registrations, inspect experience, or suspend accounts</p>
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm"
        >
          <option value="">All Statuses</option>
          <option value="PENDING">Pending Approval</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
          <option value="SUSPENDED">Suspended</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
            <tr>
              <th className="p-4">Name</th>
              <th className="p-4">Specialization</th>
              <th className="p-4">Exp / Jobs</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {providers.map((p) => (
              <tr key={p.id}>
                <td className="p-4">
                  <div className="font-semibold text-[#0F172A]">{p.fullName}</div>
                  <div className="text-xs text-slate-500">{p.email}</div>
                </td>
                <td className="p-4">{p.specialization}</td>
                <td className="p-4">{p.experienceYears} yrs · {p.completedJobs} jobs</td>
                <td className="p-4">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                    p.verificationStatus === 'APPROVED' ? 'bg-emerald-50 text-emerald-700' :
                    p.verificationStatus === 'PENDING' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'
                  }`}>
                    {p.verificationStatus}
                  </span>
                </td>
                <td className="p-4 text-right space-x-2">
                  {p.verificationStatus !== 'APPROVED' && (
                    <button onClick={() => verify(p.id, 'APPROVED')} className="px-3 py-1.5 rounded-lg bg-[#0D9488] text-white text-xs font-semibold cursor-pointer">
                      Approve
                    </button>
                  )}
                  {p.verificationStatus === 'PENDING' && (
                    <button onClick={() => verify(p.id, 'REJECTED')} className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer">
                      Reject
                    </button>
                  )}
                  {p.verificationStatus === 'APPROVED' && (
                    <button onClick={() => verify(p.id, 'SUSPENDED')} className="px-3 py-1.5 rounded-lg bg-amber-500 text-white text-xs font-semibold cursor-pointer">
                      Suspend
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
