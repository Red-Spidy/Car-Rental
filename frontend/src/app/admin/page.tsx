'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { carsAPI, bookingsAPI, adminUsersAPI } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import type { Car, Booking, AdminUser } from '@/types';

export default function AdminDashboard() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [cars, setCars] = useState<Car[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && (!user || !user.is_staff)) { router.push('/'); return; }
    if (user?.is_staff) {
      Promise.all([carsAPI.adminList(), bookingsAPI.list(), adminUsersAPI.list()])
        .then(([c, b, u]) => { setCars(c); setBookings(b); setUsers(u); })
        .finally(() => setLoading(false));
    }
  }, [user, authLoading, router]);

  if (authLoading || loading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-amber-200 border-t-amber-600 rounded-full" />
      </div>
    );
  }

  const confirmed = bookings.filter(b => b.status === 'confirmed');
  const revenue = confirmed.reduce((sum, b) => sum + Number(b.total_price), 0);
  const pendingCars = cars.filter(c => c.approval_status === 'pending');

  const stats = [
    { label: 'Total Users', value: users.length, icon: '👥', color: 'from-indigo-500 to-indigo-600' },
    { label: 'Total Cars', value: cars.length, icon: '🚗', color: 'from-blue-500 to-blue-600' },
    { label: 'Pending Approvals', value: pendingCars.length, icon: '⏳', color: 'from-amber-500 to-amber-600' },
    { label: 'Active Bookings', value: confirmed.length, icon: '📋', color: 'from-emerald-500 to-emerald-600' },
    { label: 'Total Revenue', value: `$${revenue.toLocaleString()}`, icon: '💰', color: 'from-purple-500 to-purple-600' },
    { label: 'Car Owners', value: users.filter(u => u.role === 'owner').length, icon: '🏠', color: 'from-teal-500 to-teal-600' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-fade-in">
      <div className="flex items-center justify-between mb-10">
        <div>
          <h1 className="text-3xl font-black text-slate-900">Admin Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">Platform overview & management</p>
        </div>
        <Link href="/admin/cars/new"
          className="px-5 py-2.5 bg-blue-700 text-white text-sm font-bold rounded-xl hover:bg-blue-800 transition shadow-lg shadow-blue-200">
          + Add New Car
        </Link>
      </div>

      {pendingCars.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 mb-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">⏳</span>
            <div>
              <p className="font-bold text-amber-800">{pendingCars.length} car{pendingCars.length > 1 ? 's' : ''} pending approval</p>
              <p className="text-sm text-amber-600">Owner-submitted listings need your review</p>
            </div>
          </div>
          <Link href="/admin/cars" className="px-4 py-2 bg-amber-600 text-white text-sm font-bold rounded-xl hover:bg-amber-700 transition">
            Review Now
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link href="/admin/cars" className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm card-hover group">
          <h3 className="text-xl font-bold text-slate-900 group-hover:text-blue-700 transition mb-2">🚗 Manage Cars</h3>
          <p className="text-sm text-slate-500">Inventory, approvals, CRUD. {cars.length} cars.</p>
        </Link>
        <Link href="/admin/bookings" className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm card-hover group">
          <h3 className="text-xl font-bold text-slate-900 group-hover:text-blue-700 transition mb-2">📋 Manage Bookings</h3>
          <p className="text-sm text-slate-500">View all bookings. {bookings.length} total.</p>
        </Link>
        <Link href="/admin/users" className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm card-hover group">
          <h3 className="text-xl font-bold text-slate-900 group-hover:text-blue-700 transition mb-2">👥 Manage Users</h3>
          <p className="text-sm text-slate-500">Roles, status, accounts. {users.length} users.</p>
        </Link>
      </div>
    </div>
  );
}
