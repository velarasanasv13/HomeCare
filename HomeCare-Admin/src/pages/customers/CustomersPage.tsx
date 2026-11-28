import { useEffect, useState } from 'react';
import { apiClient } from '../../api/client';

export function CustomersPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [search, setSearch] = useState('');

  const load = () => {
    apiClient.get('/admin/customers').then((res) => setCustomers(res.data.data.content || []));
  };

  useEffect(() => { load(); }, []);

  const toggleBlock = async (id: number, blocked: boolean) => {
    await apiClient.put(`/admin/users/${id}/block?blocked=${!blocked}`);
    load();
  };

  const filtered = customers.filter((c) =>
    `${c.firstName} ${c.lastName} ${c.email}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Customers</h1>
          <p className="text-sm text-slate-500">View registered homeowners and manage account access</p>
        </div>
        <input
          placeholder="Search customers..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm w-64"
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
            <tr>
              <th className="p-4">Customer</th>
              <th className="p-4">Mobile</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((c) => (
              <tr key={c.id}>
                <td className="p-4">
                  <div className="font-semibold">{c.firstName} {c.lastName}</div>
                  <div className="text-xs text-slate-500">{c.email}</div>
                </td>
                <td className="p-4">{c.mobileNumber}</td>
                <td className="p-4">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${c.blocked ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
                    {c.blocked ? 'BLOCKED' : 'ACTIVE'}
                  </span>
                </td>
                <td className="p-4 text-right">
                  <button
                    onClick={() => toggleBlock(c.id, c.blocked)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer ${c.blocked ? 'bg-[#0D9488]' : 'bg-red-600'}`}
                  >
                    {c.blocked ? 'Unblock' : 'Block'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
