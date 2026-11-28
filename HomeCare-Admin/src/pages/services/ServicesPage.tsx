import { useEffect, useState } from 'react';
import { apiClient } from '../../api/client';

export function ServicesPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [catName, setCatName] = useState('');
  const [svcName, setSvcName] = useState('');
  const [svcCategoryId, setSvcCategoryId] = useState('');
  const [svcPrice, setSvcPrice] = useState('499');

  const load = () => {
    apiClient.get('/categories').then((r) => {
      setCategories(r.data.data || []);
      if (!svcCategoryId && r.data.data?.length) setSvcCategoryId(String(r.data.data[0].id));
    });
    apiClient.get('/services').then((r) => setServices(r.data.data || []));
  };

  useEffect(() => { load(); }, []);

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    await apiClient.post('/categories', { name: catName, description: `${catName} services`, iconName: 'wrench', displayOrder: categories.length + 1 });
    setCatName('');
    load();
  };

  const addService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!svcName.trim() || !svcCategoryId) return;
    await apiClient.post('/services', {
      categoryId: Number(svcCategoryId),
      name: svcName,
      description: `Professional ${svcName}`,
      basePrice: Number(svcPrice),
      estimatedDurationMinutes: 60,
    });
    setSvcName('');
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[#0F172A]">Categories & Services</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={addCategory} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm space-y-3">
          <h2 className="font-semibold text-[#0F172A]">Add Service Category</h2>
          <div className="flex gap-2">
            <input value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="Category name (e.g. Solar Care)" className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#0F172A] text-white text-sm font-semibold cursor-pointer">Add</button>
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            {categories.map((c) => (
              <span key={c.id} className="px-3 py-1 rounded-full bg-[#FFF0E6] text-[#F97316] text-xs font-semibold">{c.name}</span>
            ))}
          </div>
        </form>

        <form onSubmit={addService} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm space-y-3">
          <h2 className="font-semibold text-[#0F172A]">Add Service</h2>
          <div className="grid grid-cols-3 gap-2">
            <select value={svcCategoryId} onChange={(e) => setSvcCategoryId(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-sm">
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input value={svcName} onChange={(e) => setSvcName(e.target.value)} placeholder="Service name" className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            <input type="number" value={svcPrice} onChange={(e) => setSvcPrice(e.target.value)} placeholder="Base ₹" className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <button type="submit" className="px-4 py-2 rounded-xl bg-[#F97316] text-white text-sm font-semibold cursor-pointer">Create Service</button>
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
            <tr>
              <th className="p-4">Service</th>
              <th className="p-4">Category</th>
              <th className="p-4">Base Price</th>
              <th className="p-4">Duration</th>
              <th className="p-4">Rating</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {services.map((s) => (
              <tr key={s.id}>
                <td className="p-4 font-semibold">{s.name}</td>
                <td className="p-4">{s.category?.name}</td>
                <td className="p-4 font-semibold text-[#F97316]">₹{s.basePrice}</td>
                <td className="p-4">{s.estimatedDurationMinutes} mins</td>
                <td className="p-4">★ {s.averageRating}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
