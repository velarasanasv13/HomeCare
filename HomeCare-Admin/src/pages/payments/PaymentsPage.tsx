import { useEffect, useState } from 'react';
import { apiClient } from '../../api/client';

export function PaymentsPage() {
  const [payments, setPayments] = useState<any[]>([]);
  const [commission, setCommission] = useState('15.0');
  const [savedMsg, setSavedMsg] = useState('');

  const load = () => {
    apiClient.get('/admin/payments').then((r) => setPayments(r.data.data.content || []));
  };

  useEffect(() => { load(); }, []);

  const refund = async (id: number) => {
    await apiClient.post(`/admin/payments/${id}/refund`, { reason: 'Admin initiated refund' });
    load();
  };

  const updateCommission = async () => {
    await apiClient.put(`/admin/settings/commission?percent=${commission}`);
    setSavedMsg('Commission updated!');
    setTimeout(() => setSavedMsg(''), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-[#0F172A]">Payments & Platform Commission</h1>
        <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-xl border border-slate-200">
          <span className="text-xs font-semibold text-slate-600">Commission %:</span>
          <input value={commission} onChange={(e) => setCommission(e.target.value)} className="w-16 px-2 py-1 border rounded text-sm" />
          <button onClick={updateCommission} className="px-3 py-1 rounded-lg bg-[#0F172A] text-white text-xs font-semibold cursor-pointer">Save</button>
          {savedMsg && <span className="text-xs text-emerald-600 font-semibold">{savedMsg}</span>}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
            <tr>
              <th className="p-4">Booking</th>
              <th className="p-4">Service</th>
              <th className="p-4">Method</th>
              <th className="p-4">Amount</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {payments.map((p) => (
              <tr key={p.id}>
                <td className="p-4 font-mono text-xs">{p.bookingCode}</td>
                <td className="p-4">{p.serviceName}</td>
                <td className="p-4">{p.paymentMethod}</td>
                <td className="p-4 font-semibold">₹{p.amount}</td>
                <td className="p-4">{p.status}</td>
                <td className="p-4 text-right">
                  {p.status === 'PAID' && (
                    <button onClick={() => refund(p.id)} className="px-3 py-1 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer">
                      Refund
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
