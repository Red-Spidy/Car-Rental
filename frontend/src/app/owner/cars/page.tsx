'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ownerCarsAPI } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import type { Car } from '@/types';

export default function OwnerCars() {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && (!user || user.role !== 'owner')) { router.push('/'); return; }
    if (user?.role === 'owner') {
      ownerCarsAPI.list().then(setCars).finally(() => setLoading(false));
    }
  }, [user, authLoading, router]);

  const handleDelete = async (id: string | number, name: string) => {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    try {
      await ownerCarsAPI.delete(id);
      setCars(prev => prev.filter(c => String(c.id) !== String(id)));
      showToast(`"${name}" deleted.`, 'success');
    } catch { showToast('Failed to delete.', 'error'); }
  };

  const approvalColors: Record<string, string> = {
    approved: 'bg-emerald-100 text-emerald-800',
    pending: 'bg-amber-100 text-amber-800',
    rejected: 'bg-red-100 text-red-700',
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-emerald-200 border-t-emerald-600 rounded-full" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <nav className="text-sm text-slate-500 mb-2">
            <Link href="/owner" className="hover:text-emerald-700">Dashboard</Link> / <span className="text-slate-800">My Cars</span>
          </nav>
          <h1 className="text-3xl font-black text-slate-900">My Cars</h1>
        </div>
        <Link href="/owner/cars/new"
          className="px-5 py-2.5 bg-emerald-600 text-white text-sm font-bold rounded-xl hover:bg-emerald-700 transition shadow-lg shadow-emerald-200">
          + List New Car
        </Link>
      </div>

      {cars.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-slate-200 shadow-sm">
          <div className="text-5xl mb-4">🚗</div>
          <h3 className="text-xl font-bold text-slate-800 mb-2">No cars listed yet</h3>
          <p className="text-slate-500 mb-6">Start earning by listing your first car!</p>
          <Link href="/owner/cars/new" className="px-6 py-3 bg-emerald-600 text-white rounded-xl font-semibold hover:bg-emerald-700 transition">
            List Your First Car
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {cars.map(car => (
            <div key={car.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm card-hover">
              <div className="flex flex-col md:flex-row md:items-center gap-5">
                <img
                  src={car.images?.[0]?.image_url || car.image_url || '/placeholder-car.png'}
                  alt={car.make_model}
                  className="w-full md:w-36 h-24 object-cover rounded-xl bg-slate-100"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-1">
                    <h3 className="font-bold text-slate-900 text-lg">{car.make_model}</h3>
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full uppercase ${approvalColors[car.approval_status]}`}>
                      {car.approval_status}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500">📍 {car.location} · {car.car_type} · {car.condition}</p>
                  <p className="text-sm text-slate-400 mt-1">{car.images?.length || 0} photos uploaded</p>
                </div>
                <div className="flex items-center gap-4">
                  <p className="text-2xl font-black text-slate-900">${Number(car.price_per_day)}<span className="text-sm font-normal text-slate-500">/day</span></p>
                  <div className="flex gap-2">
                    <Link href={`/owner/cars/${car.id}/edit`}
                      className="px-4 py-2 bg-slate-100 text-slate-700 text-sm font-bold rounded-xl hover:bg-slate-200 transition">
                      Edit
                    </Link>
                    <button onClick={() => handleDelete(car.id, car.make_model)}
                      className="px-4 py-2 bg-red-50 text-red-700 text-sm font-bold rounded-xl hover:bg-red-100 transition">
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
