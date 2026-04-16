'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { bookingsAPI } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import type { Booking } from '@/types';

export default function AdminBookings() {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && (!user || !user.is_staff)) {
      router.push('/');
      return;
    }
    if (user?.is_staff) {
      bookingsAPI.list(filter || undefined)
        .then(setBookings)
        .finally(() => setLoading(false));
    }
  }, [user, authLoading, router, filter]);

  const statusColors: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-800',
    confirmed: 'bg-emerald-100 text-emerald-800',
    cancelled: 'bg-red-100 text-red-700',
  };

  const refreshBookings = async () => {
    const data = await bookingsAPI.list(filter || undefined);
    setBookings(data);
  };

  const handleCancel = async (bookingId: string) => {
    if (!confirm('Cancel this booking as admin?')) return;

    setCancellingId(bookingId);
    try {
      const result = await bookingsAPI.cancel(bookingId);
      showToast(result.detail, 'success');
      await refreshBookings();
    } catch (err: unknown) {
      const apiError = err as { detail?: string };
      showToast(apiError.detail || 'Failed to cancel booking.', 'error');
    } finally {
      setCancellingId(null);
    }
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
      <nav className="text-sm text-slate-500 mb-4">
        <Link href="/admin" className="hover:text-blue-700">Admin</Link> / <span className="text-slate-800">Bookings</span>
      </nav>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <h1 className="text-3xl font-black text-slate-900">All Bookings</h1>
        <div className="flex gap-2">
          {['', 'pending', 'confirmed', 'cancelled'].map(f => (
            <button
              key={f}
              onClick={() => { setFilter(f); setLoading(true); }}
              className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wide transition ${
                filter === f ? 'bg-blue-700 text-white shadow-md' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {f || 'All'}
            </button>
          ))}
        </div>
      </div>

      {bookings.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-slate-200 shadow-sm">
          <div className="text-5xl mb-4">📋</div>
          <h3 className="text-xl font-bold text-slate-800">No bookings found</h3>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="text-left px-6 py-4 text-xs font-bold text-slate-500 uppercase">Booking ID</th>
                  <th className="text-left px-6 py-4 text-xs font-bold text-slate-500 uppercase">Renter</th>
                  <th className="text-left px-6 py-4 text-xs font-bold text-slate-500 uppercase">Vehicle</th>
                  <th className="text-left px-6 py-4 text-xs font-bold text-slate-500 uppercase">Dates</th>
                  <th className="text-left px-6 py-4 text-xs font-bold text-slate-500 uppercase">Total</th>
                  <th className="text-left px-6 py-4 text-xs font-bold text-slate-500 uppercase">Status</th>
                  <th className="text-right px-6 py-4 text-xs font-bold text-slate-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map(b => (
                  <tr key={b.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                    <td className="px-6 py-4 text-sm font-mono text-blue-700 font-semibold">{b.booking_id}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      <p className="font-medium text-slate-900">{b.renter_name || 'Unknown renter'}</p>
                      {b.renter_email && <p className="text-xs text-slate-500">{b.renter_email}</p>}
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-slate-900">{b.car_detail?.make_model || `Car #${b.car}`}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{b.start_date} → {b.end_date}</td>
                    <td className="px-6 py-4 text-sm font-bold text-slate-900">${Number(b.total_price)}</td>
                    <td className="px-6 py-4">
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-full uppercase ${statusColors[b.status]}`}>{b.status}</span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {(b.status === 'pending' || b.status === 'confirmed') ? (
                        <button
                          onClick={() => handleCancel(b.booking_id)}
                          disabled={cancellingId === b.booking_id || (b.status === 'confirmed' && b.can_cancel === false)}
                          className="px-3 py-1.5 bg-red-50 text-red-700 text-xs font-bold rounded-lg hover:bg-red-100 transition disabled:opacity-50 disabled:cursor-not-allowed"
                          title={b.status === 'confirmed' && b.can_cancel === false ? 'Cannot cancel within 24hrs of pickup' : 'Cancel booking'}
                        >
                          {cancellingId === b.booking_id ? 'Cancelling...' : 'Cancel'}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">No action</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
