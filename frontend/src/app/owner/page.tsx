'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ownerCarsAPI, bookingsAPI } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import type { Car, Booking } from '@/types';

export default function OwnerDashboard() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [cars, setCars] = useState<Car[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && (!user || user.role !== 'owner')) { router.push('/'); return; }
    if (user?.role === 'owner') {
      Promise.all([ownerCarsAPI.list(), bookingsAPI.list(undefined, 'owned')])
        .then(([c, b]) => { setCars(c); setBookings(b); })
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [user, authLoading, router]);

  if (authLoading || loading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-emerald-200 border-t-emerald-600 rounded-full" />
      </div>
    );
  }

  const approved = cars.filter(c => c.approval_status === 'approved');
  const pending = cars.filter(c => c.approval_status === 'pending');
  const carIds = new Set(cars.map(c => String(c.id)));
  const carBookings = bookings.filter(b => carIds.has(String(b.car)));
  const earnings = carBookings
    .filter(b => b.status === 'confirmed')
    .reduce((sum, b) => sum + Number(b.total_price), 0);

  const stats = [
    { label: 'My Cars', value: cars.length, icon: '🚗', color: 'from-emerald-500 to-emerald-600' },
    { label: 'Approved', value: approved.length, icon: '✅', color: 'from-blue-500 to-blue-600' },
    { label: 'Pending Review', value: pending.length, icon: '⏳', color: 'from-amber-500 to-amber-600' },
    { label: 'Total Earnings', value: `$${earnings.toLocaleString()}`, icon: '💰', color: 'from-purple-500 to-purple-600' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-fade-in">
      <div className="flex items-center justify-between mb-10">
        <div>
          <h1 className="text-3xl font-black text-slate-900">Owner Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">Welcome back, {user?.full_name}</p>
        </div>
        <Link href="/owner/cars/new"
          className="px-5 py-2.5 bg-emerald-600 text-white text-sm font-bold rounded-xl hover:bg-emerald-700 transition shadow-lg shadow-emerald-200">
          + List New Car
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        {stats.map(stat => (
          <div key={stat.label} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm card-hover">
            <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center text-2xl mb-4 shadow-md`}>
              {stat.icon}
            </div>
            <p className="text-sm text-slate-500 font-medium">{stat.label}</p>
            <p className="text-3xl font-black text-slate-900 mt-1">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Link href="/owner/cars" className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm card-hover group">
          <h3 className="text-xl font-bold text-slate-900 group-hover:text-emerald-700 transition mb-2">🚗 My Cars</h3>
          <p className="text-sm text-slate-500">View and manage your car listings. {cars.length} cars registered.</p>
        </Link>
        <Link href="/owner/bookings" className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm card-hover group">
          <h3 className="text-xl font-bold text-slate-900 group-hover:text-emerald-700 transition mb-2">📋 My Bookings</h3>
          <p className="text-sm text-slate-500">See bookings on your cars. {carBookings.length} total bookings.</p>
        </Link>
      </div>
    </div>
  );
}
