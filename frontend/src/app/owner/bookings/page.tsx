'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { bookingsAPI } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import { TableSkeleton } from '@/components/LoadingSkeleton';
import type { Booking } from '@/types';

export default function OwnerBookings() {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && (!user || user.role !== 'owner')) {
      router.push('/');
      return;
    }

    if (user?.role === 'owner') {
      bookingsAPI.list(filter || undefined, 'owned')
        .then(setBookings)
        .catch(() => setBookings([]))
        .finally(() => setLoading(false));
    }
  }, [user, authLoading, router, filter]);

  const refreshBookings = async () => {
    const updated = await bookingsAPI.list(filter || undefined, 'owned');
    setBookings(updated);
  };

  const handleCancel = async (bookingId: string) => {
    if (!confirm('Cancel this renter booking? The renter will be notified.')) return;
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

  const statusColors: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-800',
    confirmed: 'bg-emerald-100 text-emerald-800',
    cancelled: 'bg-red-100 text-red-700',
  };

  if (authLoading || loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <TableSkeleton rows={5} />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-fade-in">
      <nav className="text-sm text-slate-500 mb-4">
        <Link href="/owner" className="hover:text-emerald-700">Owner Dashboard</Link> / <span className="text-slate-800">Bookings</span>
      </nav>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-black text-slate-900">Bookings on My Cars</h1>
          <p className="text-sm text-slate-500 mt-1">Track renter reservations, payment status, and cancellations.</p>
        </div>
        <div className="flex gap-2">
          {['', 'pending', 'confirmed', 'cancelled'].map(f => (
            <button
              key={f}
              onClick={() => { setFilter(f); setLoading(true); }}
              className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wide transition ${
                filter === f ? 'bg-emerald-600 text-white shadow-md' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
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
          <h3 className="text-xl font-bold text-slate-800 mb-2">No bookings yet</h3>
          <p className="text-slate-500 mb-6">
            {filter ? 'No bookings match this status.' : 'Bookings will appear here once renters reserve your cars.'}
          </p>
          <Link href="/owner/cars" className="px-6 py-3 bg-emerald-600 text-white rounded-xl font-semibold hover:bg-emerald-700 transition">
            Manage My Cars
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map(booking => {
            const car = booking.car_detail || booking.car_details;
            return (
              <div key={booking.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm card-hover">
                <div className="flex flex-col md:flex-row md:items-center gap-5">
                  {car && (
                    <img
                      src={car.image_url || car.images?.[0]?.image_url || ''}
                      alt={car.make_model}
                      className="w-full md:w-32 h-24 object-cover rounded-xl bg-slate-100"
                    />
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-3 mb-1">
                      <h3 className="font-bold text-slate-900 text-lg">{car?.make_model || `Car #${booking.car}`}</h3>
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-full uppercase ${statusColors[booking.status]}`}>
                        {booking.status}
                      </span>
                    </div>
                    <p className="text-sm text-slate-500 mb-1">
                      📅 {new Date(booking.start_date).toLocaleDateString()} → {new Date(booking.end_date).toLocaleDateString()}
                    </p>
                    {(booking.renter_name || booking.renter_email) && (
                      <p className="text-xs text-slate-500">
                        Renter: {booking.renter_name || 'Guest'}{booking.renter_email ? ` • ${booking.renter_email}` : ''}
                      </p>
                    )}
                    <p className="text-xs text-slate-400 font-mono">Booking ID: {booking.booking_id}</p>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-2xl font-black text-slate-900">${Number(booking.total_price)}</p>
                      <p className="text-xs text-slate-400">{booking.num_days || 0} day{booking.num_days === 1 ? '' : 's'}</p>
                    </div>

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

                {booking.status === 'confirmed' && booking.can_cancel === false && (
                  <p className="text-xs text-amber-600 mt-3 bg-amber-50 px-3 py-2 rounded-lg">
                    ⚠ Cancellation not allowed — pickup is within 24 hours.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
