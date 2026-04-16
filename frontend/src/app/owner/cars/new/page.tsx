'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ownerCarsAPI } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';

export default function NewCarListing() {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);

  const [form, setForm] = useState({
    make_model: '', car_type: 'Sedan', location: '', price_per_day: '',
    description: '', seats: '5', transmission: 'Automatic',
    fuel: 'Petrol', mileage: '', year: '2024', condition: 'Good',
  });

  if (authLoading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-emerald-200 border-t-emerald-600 rounded-full" />
      </div>
    );
  }

  if (!user || user.role !== 'owner') { router.push('/'); return null; }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length + selectedFiles.length > 10) {
      showToast('Maximum 10 photos allowed.', 'error');
      return;
    }
    setSelectedFiles(prev => [...prev, ...files]);
    setPreviewUrls(prev => [...prev, ...files.map(f => URL.createObjectURL(f))]);
  };

  const removeImage = (idx: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== idx));
    setPreviewUrls(prev => prev.filter((_, i) => i !== idx));
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
    if (files.length + selectedFiles.length > 10) {
      showToast('Maximum 10 photos allowed.', 'error');
      return;
    }
    setSelectedFiles(prev => [...prev, ...files]);
    setPreviewUrls(prev => [...prev, ...files.map(f => URL.createObjectURL(f))]);
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      // Step 1: Create the car listing
      const carData = {
        make_model: form.make_model,
        car_type: form.car_type,
        location: form.location,
        price_per_day: Number(form.price_per_day),
        description: form.description,
        condition: form.condition,
        seats: Number(form.seats),
        transmission: form.transmission,
        fuel: form.fuel,
        mileage: form.mileage,
        year: Number(form.year),
      };

      const car = await ownerCarsAPI.create(carData);

      // Step 2: Upload images if any
      if (selectedFiles.length > 0) {
        const formData = new FormData();
        selectedFiles.forEach(file => formData.append('images', file));
        await ownerCarsAPI.uploadImages(car.id, formData);
      }

      showToast('Car listed successfully! Pending admin approval.', 'success');
      router.push('/owner/cars');
    } catch {
      showToast('Failed to list car. Please check all fields.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const inputClass = "w-full bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-xl p-3 outline-none focus:ring-2 focus:ring-emerald-500 transition";

  const steps = ['Basic Info', 'Specs & Condition', 'Photos & Pricing'];

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 animate-fade-in">
      <nav className="text-sm text-slate-500 mb-4">
        <Link href="/owner" className="hover:text-emerald-700">Dashboard</Link> / <Link href="/owner/cars" className="hover:text-emerald-700">My Cars</Link> / <span className="text-slate-800">New</span>
      </nav>
      <h1 className="text-3xl font-black text-slate-900 mb-2">List Your Car</h1>
      <p className="text-slate-600 mb-8">Fill in the details and upload photos to get started.</p>

      {/* Step indicator */}
      <div className="flex items-center gap-2 mb-10">
        {steps.map((s, i) => (
          <div key={s} className="flex items-center gap-2 flex-1">
            <button
              onClick={() => setStep(i + 1)}
              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition ${
                step > i + 1 ? 'bg-emerald-600 text-white' :
                step === i + 1 ? 'bg-emerald-600 text-white ring-4 ring-emerald-100' :
                'bg-slate-200 text-slate-500'
              }`}
            >
              {step > i + 1 ? '✓' : i + 1}
            </button>
            <span className={`text-xs font-semibold hidden sm:block ${step === i + 1 ? 'text-emerald-700' : 'text-slate-400'}`}>{s}</span>
            {i < steps.length - 1 && <div className={`flex-1 h-0.5 ${step > i + 1 ? 'bg-emerald-400' : 'bg-slate-200'}`} />}
          </div>
        ))}
      </div>

      <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100">
        {/* Step 1: Basic Info */}
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Make & Model *</label>
              <input name="make_model" required value={form.make_model} onChange={handleChange} className={inputClass} placeholder="e.g., Toyota Camry 2024" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Car Type *</label>
                <select name="car_type" value={form.car_type} onChange={handleChange} className={inputClass}>
                  {['Sedan', 'SUV', 'Hatchback', 'Luxury', 'Convertible'].map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Location *</label>
                <input name="location" required value={form.location} onChange={handleChange} className={inputClass} placeholder="e.g., Bangalore" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Description</label>
              <textarea name="description" rows={3} value={form.description} onChange={handleChange} className={inputClass} placeholder="Describe your car's features, comfort level, any special notes..." />
            </div>
            <div className="flex justify-end">
              <button onClick={() => setStep(2)} disabled={!form.make_model || !form.location}
                className="px-6 py-3 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 transition disabled:opacity-50">
                Next: Specs →
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Specs & Condition */}
        {step === 2 && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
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
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Mileage</label>
                <input name="mileage" value={form.mileage} onChange={handleChange} className={inputClass} placeholder="e.g., 15 km/l" />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Condition *</label>
                <select name="condition" value={form.condition} onChange={handleChange} className={inputClass}>
                  {['Excellent', 'Good', 'Fair'].map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="flex justify-between">
              <button onClick={() => setStep(1)} className="px-6 py-3 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition">
                ← Back
              </button>
              <button onClick={() => setStep(3)} className="px-6 py-3 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 transition">
                Next: Photos →
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Photos & Pricing */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Price per Day ($) *</label>
              <input name="price_per_day" type="number" required value={form.price_per_day} onChange={handleChange} className={inputClass} placeholder="e.g., 75" />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-3">Car Photos (up to 10)</label>
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 rounded-2xl p-8 text-center cursor-pointer hover:border-emerald-400 hover:bg-emerald-50/30 transition"
              >
                <div className="text-4xl mb-3">📸</div>
                <p className="text-sm font-semibold text-slate-700">Drag photos here or click to browse</p>
                <p className="text-xs text-slate-400 mt-1">JPEG, PNG up to 10MB each</p>
                <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleFileChange} />
              </div>
            </div>

            {previewUrls.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                {previewUrls.map((url, i) => (
                  <div key={i} className="relative group">
                    <img src={url} alt={`Preview ${i + 1}`} className="w-full h-20 object-cover rounded-xl" />
                    <button
                      onClick={() => removeImage(i)}
                      className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white text-xs rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition shadow-md"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
              <p className="text-sm text-amber-800 font-medium">⏳ Your listing will be reviewed by our team before appearing to renters. This usually takes less than 24 hours.</p>
            </div>

            <div className="flex justify-between">
              <button onClick={() => setStep(2)} className="px-6 py-3 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition">
                ← Back
              </button>
              <button onClick={handleSubmit} disabled={loading || !form.price_per_day}
                className="px-8 py-3 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 transition shadow-lg shadow-emerald-200 disabled:opacity-50">
                {loading ? 'Submitting...' : '🚗 Submit Listing'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
