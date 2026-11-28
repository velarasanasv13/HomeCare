import { useEffect, useState } from 'react';
import { apiClient } from '../../api/client';

export function ComplaintsPage() {
  const [complaints, setComplaints] = useState<any[]>([]);

  const load = () => {
    apiClient.get('/admin/complaints').then((r) => setComplaints(r.data.data.content || []));
  };

  useEffect(() => { load(); }, []);

  const resolve = async (id: number) => {
    await apiClient.put(`/admin/complaints/${id}/resolve`, { response: 'Issue investigated and resolved by HomeCare Support.' });
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[#0F172A]">Customer Complaints</h1>
      <div className="space-y-3">
        {complaints.length === 0 && (
          <div className="bg-white rounded-2xl p-8 text-center text-slate-500 border border-slate-100">No complaints recorded.</div>
        )}
        {complaints.map((c) => (
          <div key={c.id} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex items-center justify-between gap-4">
            <div>
              <h3 className="font-semibold text-[#0F172A]">{c.subject}</h3>
              <p className="text-sm text-slate-600 mt-1">{c.description}</p>
              <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100">{c.status}</span>
            </div>
            {c.status !== 'RESOLVED' && (
              <button onClick={() => resolve(c.id)} className="px-4 py-2 rounded-xl bg-[#0D9488] text-white text-xs font-semibold cursor-pointer">
                Mark Resolved
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
