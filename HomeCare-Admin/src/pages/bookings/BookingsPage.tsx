import { useEffect, useState } from 'react';
import { apiClient } from '../../api/client';

export function BookingsPage() {
  const [bookings, setBookings] = useState<any[]>([]);

  useEffect(() => {
    apiClient.get('/admin/bookings').then((r) => setBookings(r.data.data.content || []));
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[#0F172A]">Bookings Monitor</h1>
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
            <tr>
              <th className="p-4">Code</th>
              <th className="p-4">Service</th>
              <th className="p-4">Customer</th>
              <th className="p-4">Provider</th>
              <th className="p-4">Schedule</th>
              <th className="p-4">Total</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {bookings.map((b) => (
              <tr key={b.id}>
                <td className="p-4 font-mono text-xs font-semibold">{b.bookingCode}</td>
                <td className="p-4">{b.serviceName}</td>
                <td className="p-4">{b.customerName}</td>
                <td className="p-4">{b.providerName}</td>
                <td className="p-4">{b.appointmentDate} · {b.timeSlot}</td>
                <td className="p-4 font-semibold">₹{b.totalAmount}</td>
                <td className="p-4">
                  <span className="px-2.5 py-1 rounded-full bg-[#FFF0E6] text-[#F97316] text-xs font-semibold">
                    {b.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
