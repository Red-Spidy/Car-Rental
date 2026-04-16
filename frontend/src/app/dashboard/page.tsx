'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { bookingsAPI } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import { TableSkeleton } from '@/components/LoadingSkeleton';
import type { Booking } from '@/types';

export default function Dashboard() {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
      return;
    }
    if (user) {
      bookingsAPI.list(filter || undefined)
        .then(setBookings)
        .catch(() => setBookings([]))
        .finally(() => setLoading(false));
    }
  }, [user, authLoading, router, filter]);

  const handleCancel = async (bookingId: string) => {
    if (!confirm('Are you sure you want to cancel this booking?')) return;
    setCancellingId(bookingId);
    try {
      const result = await bookingsAPI.cancel(bookingId);
      showToast(result.detail, 'success');
      // Refresh
      const updated = await bookingsAPI.list(filter || undefined);
      setBookings(updated);
    } catch (err: unknown) {
      const apiError = err as { detail?: string };
      showToast(apiError.detail || 'Failed to cancel booking.', 'error');
    } finally {
      setCancellingId(null);
    }
  };

  const statusColors: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-800',
    confirmed: 'bg-emerald-100 text-emerald-800',
    cancelled: 'bg-red-100 text-red-700',
  };

  if (authLoading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-blue-200 border-t-blue-700 rounded-full" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-black text-slate-900">My Bookings</h1>
          <p className="text-sm text-slate-500 mt-1">Welcome back, {user?.full_name}</p>
        </div>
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

      {loading ? (
        <TableSkeleton rows={4} />
      ) : bookings.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-slate-200 shadow-sm">
          <div className="text-5xl mb-4">📋</div>
          <h3 className="text-xl font-bold text-slate-800 mb-2">No bookings found</h3>
          <p className="text-slate-500 mb-6">
            {filter ? 'No bookings match this filter.' : 'You haven\'t made any bookings yet.'}
          </p>
          <button onClick={() => router.push('/')} className="px-6 py-3 bg-blue-700 text-white rounded-xl font-semibold hover:bg-blue-800 transition">
            Browse Cars
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map(booking => (
            <div key={booking.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm card-hover">
              <div className="flex flex-col md:flex-row md:items-center gap-5">
                {/* Car image */}
                {(booking.car_detail || booking.car_details) && (
                  <img
                    src={(booking.car_detail || booking.car_details)?.image_url || (booking.car_detail || booking.car_details)?.images?.[0]?.image_url || ''}
                    alt={(booking.car_detail || booking.car_details)?.make_model || 'Car'}
                    className="w-full md:w-32 h-24 object-cover rounded-xl bg-slate-100"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                )}

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-1">
                    <h3 className="font-bold text-slate-900 text-lg">{(booking.car_detail || booking.car_details)?.make_model || 'Car Booking'}</h3>
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full uppercase ${statusColors[booking.status]}`}>
                      {booking.status}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500 mb-1">
                    📅 {new Date(booking.start_date).toLocaleDateString()} → {new Date(booking.end_date).toLocaleDateString()}
                  </p>
                  <p className="text-xs text-slate-400 font-mono">ID: {booking.booking_id}</p>
                </div>

                {/* Price & Actions */}
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-2xl font-black text-slate-900">${Number(booking.total_price)}</p>
                  </div>

                  <div className="flex gap-2">
                    {booking.status === 'pending' && (
                      <button
                        onClick={() => router.push(`/payment/${booking.booking_id}`)}
                        className="px-4 py-2 bg-blue-700 text-white text-sm font-bold rounded-xl hover:bg-blue-800 transition shadow-md"
                      >
                        Pay Now
                      </button>
                    )}
                    {(booking.status === 'confirmed' || booking.status === 'pending') && (
                      <button
                        onClick={() => handleCancel(booking.booking_id)}
                        disabled={cancellingId === booking.booking_id || (booking.status === 'confirmed' && booking.can_cancel === false)}
                        className="px-4 py-2 bg-red-50 text-red-700 text-sm font-bold rounded-xl hover:bg-red-100 transition disabled:opacity-50 disabled:cursor-not-allowed"
                        title={booking.status === 'confirmed' && booking.can_cancel === false ? 'Cannot cancel within 24hrs of pickup' : 'Cancel this booking'}
                      >
                        {cancellingId === booking.booking_id ? 'Cancelling...' : 'Cancel'}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {booking.status === 'confirmed' && !booking.can_cancel && (
                <p className="text-xs text-amber-600 mt-3 bg-amber-50 px-3 py-2 rounded-lg">
                  ⚠️ Cancellation not allowed — pickup is within 24 hours.
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
