'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { carsAPI } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import type { Car } from '@/types';

export default function AdminCars() {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);
  const [approvalFilter, setApprovalFilter] = useState('');

  useEffect(() => {
    if (!authLoading && (!user || !user.is_staff)) { router.push('/'); return; }
    if (user?.is_staff) {
      carsAPI.adminList(approvalFilter || undefined)
        .then(setCars)
        .finally(() => setLoading(false));
    }
  }, [user, authLoading, router, approvalFilter]);

  const handleDelete = async (id: string | number, name: string) => {
    if (!confirm(`Delete "${name}"? This action cannot be undone.`)) return;
    try {
      await carsAPI.adminDelete(id);
      setCars(prev => prev.filter(c => String(c.id) !== String(id)));
      showToast(`"${name}" deleted successfully.`, 'success');
    } catch { showToast('Failed to delete car.', 'error'); }
  };

  const handleApproval = async (id: string | number, action: 'approve' | 'reject') => {
    try {
      const res = await carsAPI.adminApprove(id, action);
      setCars(prev => prev.map(c => String(c.id) === String(id) ? { ...c, approval_status: res.approval_status as Car['approval_status'] } : c));
      showToast(res.detail, 'success');
    } catch { showToast('Failed to update.', 'error'); }
  };

  const approvalColors: Record<string, string> = {
    approved: 'bg-emerald-100 text-emerald-800',
    pending: 'bg-amber-100 text-amber-800',
    rejected: 'bg-red-100 text-red-700',
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-amber-200 border-t-amber-600 rounded-full" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <nav className="text-sm text-slate-500 mb-2">
            <Link href="/admin" className="hover:text-blue-700">Admin</Link> / <span className="text-slate-800">Cars</span>
          </nav>
          <h1 className="text-3xl font-black text-slate-900">Car Inventory</h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex gap-2">
            {['', 'pending', 'approved', 'rejected'].map(f => (
              <button key={f} onClick={() => { setApprovalFilter(f); setLoading(true); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition ${
                  approvalFilter === f ? 'bg-blue-700 text-white shadow-md' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}>
                {f || 'All'}
              </button>
            ))}
          </div>
          <Link href="/admin/cars/new" className="px-5 py-2 bg-blue-700 text-white text-sm font-bold rounded-xl hover:bg-blue-800 transition shadow-lg shadow-blue-200">
            + Add Car
          </Link>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="text-left px-6 py-4 text-xs font-bold text-slate-500 uppercase">Vehicle</th>
                <th className="text-left px-6 py-4 text-xs font-bold text-slate-500 uppercase">Owner</th>
                <th className="text-left px-6 py-4 text-xs font-bold text-slate-500 uppercase">Type</th>
                <th className="text-left px-6 py-4 text-xs font-bold text-slate-500 uppercase">Price</th>
                <th className="text-left px-6 py-4 text-xs font-bold text-slate-500 uppercase">Status</th>
                <th className="text-right px-6 py-4 text-xs font-bold text-slate-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody>
              {cars.map(car => (
                <tr key={car.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <img src={car.images?.[0]?.image_url || car.image_url || ''} alt={car.make_model} className="w-16 h-10 object-cover rounded-lg bg-slate-100" />
                      <div>
                        <span className="font-semibold text-slate-900 text-sm">{car.make_model}</span>
                        <p className="text-xs text-slate-400">{car.location} · {car.condition}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">{car.owner_name}</td>
                  <td className="px-6 py-4">
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">{car.car_type}</span>
                  </td>
                  <td className="px-6 py-4 text-sm font-bold text-slate-900">${Number(car.price_per_day)}</td>
                  <td className="px-6 py-4">
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full uppercase ${approvalColors[car.approval_status]}`}>
                      {car.approval_status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      {car.approval_status === 'pending' && (
                        <>
                          <button onClick={() => handleApproval(car.id, 'approve')}
                            className="px-3 py-1.5 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-lg hover:bg-emerald-100 transition">
                            ✓ Approve
                          </button>
                          <button onClick={() => handleApproval(car.id, 'reject')}
                            className="px-3 py-1.5 bg-red-50 text-red-700 text-xs font-bold rounded-lg hover:bg-red-100 transition">
                            ✕ Reject
                          </button>
                        </>
                      )}
                      <Link href={`/admin/cars/${car.id}/edit`}
                        className="px-3 py-1.5 bg-slate-100 text-slate-700 text-xs font-bold rounded-lg hover:bg-slate-200 transition">
                        Edit
                      </Link>
                      <button onClick={() => handleDelete(car.id, car.make_model)}
                        className="px-3 py-1.5 bg-red-50 text-red-700 text-xs font-bold rounded-lg hover:bg-red-100 transition">
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
