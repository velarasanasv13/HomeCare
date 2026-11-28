import { useEffect, useState } from 'react';
import { apiClient } from '../../api/client';

export function ReportsPage() {
  const [report, setReport] = useState<any>(null);

  useEffect(() => {
    apiClient.get('/admin/reports').then((r) => setReport(r.data.data));
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[#0F172A]">Reports & Audit Logs</h1>
      {report && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-100">
              <p className="text-xs text-slate-500">Revenue</p>
              <p className="text-xl font-bold mt-1">₹{report.totalRevenue}</p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-100">
              <p className="text-xs text-slate-500">Completed Jobs</p>
              <p className="text-xl font-bold mt-1">{report.completedBookings}</p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-100">
              <p className="text-xs text-slate-500">Approved Providers</p>
              <p className="text-xl font-bold mt-1">{report.approvedProviders}</p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-100">
              <p className="text-xs text-slate-500">Cancelled Jobs</p>
              <p className="text-xl font-bold mt-1">{report.cancelledBookings}</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 p-5">
            <h2 className="font-semibold text-[#0F172A] mb-3">Recent Audit Trail</h2>
            <div className="space-y-2 text-xs">
              {(report.recentAuditLogs || []).map((log: any) => (
                <div key={log.id} className="flex justify-between py-2 border-b border-slate-100">
                  <span className="font-semibold">{log.action} · {log.entityType} #{log.entityId}</span>
                  <span className="text-slate-500">{log.details}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
