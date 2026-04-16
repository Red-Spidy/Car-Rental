'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { carsAPI } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';

export default function NewCar() {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    make_model: '', car_type: 'Sedan', location: '', price_per_day: '',
    description: '', image_url: '', seats: '5', transmission: 'Automatic',
    fuel: 'Petrol', mileage: '', year: '2024', rating: '4.5',
  });

  if (authLoading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-amber-200 border-t-amber-600 rounded-full" />
      </div>
    );
  }

  if (!user?.is_staff) { router.push('/'); return null; }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await carsAPI.adminCreate({
        make_model: form.make_model,
        car_type: form.car_type,
        location: form.location,
        price_per_day: Number(form.price_per_day),
        description: form.description,
        image_url: form.image_url || undefined,
        rating: Number(form.rating),
        seats: Number(form.seats),
        transmission: form.transmission,
        fuel: form.fuel,
        mileage: form.mileage,
        year: Number(form.year),
      } as unknown as Partial<import('@/types').Car>);
      showToast('Car added successfully!', 'success');
      router.push('/admin/cars');
    } catch {
      showToast('Failed to add car.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const inputClass = "w-full bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500 transition";

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 animate-fade-in">
      <nav className="text-sm text-slate-500 mb-4">
        <Link href="/admin" className="hover:text-blue-700">Admin</Link> / <Link href="/admin/cars" className="hover:text-blue-700">Cars</Link> / <span className="text-slate-800">New</span>
      </nav>
      <h1 className="text-3xl font-black text-slate-900 mb-8">Add New Car</h1>
      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Make & Model *</label>
            <input name="make_model" required value={form.make_model} onChange={handleChange} className={inputClass} placeholder="e.g., Tesla Model S" />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Car Type *</label>
            <select name="car_type" value={form.car_type} onChange={handleChange} className={inputClass}>
              {['Sedan', 'SUV', 'Hatchback', 'Luxury', 'Convertible'].map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Location *</label>
            <input name="location" required value={form.location} onChange={handleChange} className={inputClass} placeholder="e.g., Chennai" />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Price per Day ($) *</label>
            <input name="price_per_day" type="number" required value={form.price_per_day} onChange={handleChange} className={inputClass} placeholder="e.g., 150" />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Image URL *</label>
            <input name="image_url" required value={form.image_url} onChange={handleChange} className={inputClass} placeholder="https://..." />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Rating</label>
            <input name="rating" type="number" step="0.1" min="1" max="5" value={form.rating} onChange={handleChange} className={inputClass} />
          </div>
        </div>
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">Description</label>
          <textarea name="description" rows={3} value={form.description} onChange={handleChange} className={inputClass} placeholder="Describe the vehicle..." />
        </div>
        <h3 className="text-lg font-bold text-slate-900 pt-2">Specifications</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Seats</label>
            <input name="seats" type="number" value={form.seats} onChange={handleChange} className={inputClass} />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Transmission</label>
            <select name="transmission" value={form.transmission} onChange={handleChange} className={inputClass}>
              <option>Automatic</option><option>Manual</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Fuel</label>
            <select name="fuel" value={form.fuel} onChange={handleChange} className={inputClass}>
              {['Petrol', 'Diesel', 'Electric', 'Hybrid'].map(f => <option key={f}>{f}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Year</label>
            <input name="year" type="number" value={form.year} onChange={handleChange} className={inputClass} />
          </div>
        </div>
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">Mileage</label>
          <input name="mileage" value={form.mileage} onChange={handleChange} className={inputClass} placeholder="e.g., 15 km/l" />
        </div>
        <div className="flex gap-4 pt-4">
          <button type="submit" disabled={loading} className="px-8 py-3 bg-blue-700 text-white font-bold rounded-xl hover:bg-blue-800 transition shadow-lg shadow-blue-200 disabled:opacity-50">
            {loading ? 'Adding...' : 'Add Car'}
          </button>
          <button type="button" onClick={() => router.push('/admin/cars')} className="px-8 py-3 bg-slate-100 text-slate-700 font-semibold rounded-xl hover:bg-slate-200 transition">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
