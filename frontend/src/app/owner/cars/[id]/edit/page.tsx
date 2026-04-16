'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ownerCarsAPI } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import type { CarImage } from '@/types';

export default function EditOwnerCar() {
  const params = useParams();
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [existingImages, setExistingImages] = useState<CarImage[]>([]);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [newPreviews, setNewPreviews] = useState<string[]>([]);

  const [form, setForm] = useState({
    make_model: '', car_type: 'Sedan', location: '', price_per_day: '',
    description: '', seats: '5', transmission: 'Automatic',
    fuel: 'Petrol', mileage: '', year: '2024', condition: 'Good',
  });

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== 'owner') { router.push('/'); return; }
    ownerCarsAPI.detail(Number(params.id)).then(car => {
      setForm({
        make_model: car.make_model, car_type: car.car_type, location: car.location,
        price_per_day: String(car.price_per_day), description: car.description || '',
        seats: String(car.specs?.seats || car.seats || 5),
        transmission: car.specs?.transmission || car.transmission || 'Automatic',
        fuel: car.specs?.fuel || car.fuel || 'Petrol',
        mileage: car.specs?.mileage || car.mileage || '',
        year: String(car.specs?.year || car.year || 2024),
        condition: car.condition || 'Good',
      });
      setExistingImages(car.images || []);
    }).catch(() => showToast('Car not found.', 'error'))
      .finally(() => setLoading(false));
  }, [params.id, user, authLoading, router, showToast]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleNewFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setNewFiles(prev => [...prev, ...files]);
    setNewPreviews(prev => [...prev, ...files.map(f => URL.createObjectURL(f))]);
  };

  const deleteExistingImage = async (imgId: string | number) => {
    try {
      await ownerCarsAPI.deleteImage(Number(params.id), imgId);
      setExistingImages(prev => prev.filter(i => String(i.id) !== String(imgId)));
      showToast('Photo removed.', 'success');
    } catch { showToast('Failed to delete photo.', 'error'); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await ownerCarsAPI.update(Number(params.id), {
        ...form, price_per_day: Number(form.price_per_day),
        seats: Number(form.seats), year: Number(form.year),
      });
      if (newFiles.length > 0) {
        const formData = new FormData();
        newFiles.forEach(f => formData.append('images', f));
        await ownerCarsAPI.uploadImages(Number(params.id), formData);
      }
      showToast('Car updated!', 'success');
      router.push('/owner/cars');
    } catch {
      showToast('Failed to update.', 'error');
    } finally { setSaving(false); }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-emerald-200 border-t-emerald-600 rounded-full" />
      </div>
    );
  }

  const inputClass = "w-full bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-xl p-3 outline-none focus:ring-2 focus:ring-emerald-500 transition";

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 animate-fade-in">
      <nav className="text-sm text-slate-500 mb-4">
        <Link href="/owner" className="hover:text-emerald-700">Dashboard</Link> / <Link href="/owner/cars" className="hover:text-emerald-700">My Cars</Link> / <span className="text-slate-800">Edit</span>
      </nav>
      <h1 className="text-3xl font-black text-slate-900 mb-8">Edit Car Listing</h1>

      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Make & Model</label>
            <input name="make_model" required value={form.make_model} onChange={handleChange} className={inputClass} />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Car Type</label>
            <select name="car_type" value={form.car_type} onChange={handleChange} className={inputClass}>
              {['Sedan', 'SUV', 'Hatchback', 'Luxury', 'Convertible'].map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Location</label>
            <input name="location" required value={form.location} onChange={handleChange} className={inputClass} />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Price/Day ($)</label>
            <input name="price_per_day" type="number" required value={form.price_per_day} onChange={handleChange} className={inputClass} />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Condition</label>
            <select name="condition" value={form.condition} onChange={handleChange} className={inputClass}>
              {['Excellent', 'Good', 'Fair'].map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Year</label>
            <input name="year" type="number" value={form.year} onChange={handleChange} className={inputClass} />
          </div>
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">Description</label>
          <textarea name="description" rows={3} value={form.description} onChange={handleChange} className={inputClass} />
        </div>

        {/* Photos */}
        <h3 className="text-lg font-bold text-slate-900 pt-2">Photos</h3>
        {existingImages.length > 0 && (
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
            {existingImages.map(img => (
              <div key={img.id} className="relative group">
                <img src={img.image_url} alt="" className="w-full h-20 object-cover rounded-xl" />
                <button type="button" onClick={() => deleteExistingImage(img.id)}
                  className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white text-xs rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition shadow-md">
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}

        {newPreviews.length > 0 && (
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
            {newPreviews.map((url, i) => (
              <div key={i} className="relative group">
                <img src={url} alt="" className="w-full h-20 object-cover rounded-xl border-2 border-emerald-300" />
                <button type="button" onClick={() => {
                  setNewFiles(prev => prev.filter((_, j) => j !== i));
                  setNewPreviews(prev => prev.filter((_, j) => j !== i));
                }} className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white text-xs rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}

        <button type="button" onClick={() => fileInputRef.current?.click()}
          className="px-4 py-2 bg-slate-100 text-slate-700 text-sm font-bold rounded-xl hover:bg-slate-200 transition">
          📸 Add More Photos
        </button>
        <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleNewFiles} />

        <div className="flex gap-4 pt-4">
          <button type="submit" disabled={saving}
            className="px-8 py-3 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 transition shadow-lg shadow-emerald-200 disabled:opacity-50">
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
          <button type="button" onClick={() => router.push('/owner/cars')}
            className="px-8 py-3 bg-slate-100 text-slate-700 font-semibold rounded-xl hover:bg-slate-200 transition">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
