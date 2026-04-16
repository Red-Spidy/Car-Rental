'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { carsAPI, bookingsAPI } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import { DetailSkeleton } from '@/components/LoadingSkeleton';
import type { Car } from '@/types';

export default function CarDetails() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [car, setCar] = useState<Car | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    if (params.id) {
      carsAPI.detail(String(params.id))
        .then((data) => {
          setCar(data);
          setSelectedImage(data.image_url || data.images?.[0]?.image_url || null);
        })
        .catch(() => setCar(null))
        .finally(() => setLoading(false));
    }
  }, [params.id]);

  useEffect(() => {
    if (!params.id || !startDate || !endDate || startDate >= endDate) return;

    setCheckingAvailability(true);
    carsAPI.detail(String(params.id), { start_date: startDate, end_date: endDate })
      .then((data) => {
        setCar(data);
        setSelectedImage(prev => prev || data.image_url || data.images?.[0]?.image_url || null);
      })
      .catch(() => showToast('Could not refresh availability for these dates.', 'error'))
      .finally(() => setCheckingAvailability(false));
  }, [params.id, startDate, endDate, showToast]);

  const numDays = startDate && endDate
    ? Math.max(0, (new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24))
    : 0;

  const totalPrice = car ? numDays * Number(car.price_per_day) : 0;

  const handleBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Please log in to book a car.', 'error');
      router.push('/login');
      return;
    }
    if (!car) return;
    const isAvailable = car.is_available ?? car._is_available ?? true;
    if (!isAvailable) {
      showToast('This car is unavailable for the selected dates.', 'error');
      return;
    }

    setBooking(true);
    try {
      const result = await bookingsAPI.create({
        car_id: car.id,
        start_date: startDate,
        end_date: endDate,
      });
      showToast('Booking created! Redirecting to payment...', 'success');
      router.push(`/payment/${result.booking_id}`);
    } catch (err: unknown) {
      const apiError = err as { detail?: string };
      showToast(apiError.detail || 'Booking failed. Please try again.', 'error');
    } finally {
      setBooking(false);
    }
  };

  const today = new Date().toISOString().split('T')[0];

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <DetailSkeleton />
      </div>
    );
  }

  if (!car) {
    return (
      <div className="text-center py-32">
        <div className="text-6xl mb-4">🚫</div>
        <h2 className="text-2xl font-bold text-slate-800 mb-2">Car not found</h2>
        <p className="text-slate-500 mb-6">This vehicle may no longer be available.</p>
        <button onClick={() => router.push('/')} className="px-6 py-3 bg-blue-700 text-white rounded-xl font-semibold hover:bg-blue-800 transition">
          Browse all cars
        </button>
      </div>
    );
  }

  const carImages = Array.from(
    new Set([car.image_url, ...(car.images || []).map(image => image.image_url)].filter(Boolean))
  ) as string[];
  const activeImage = selectedImage || carImages[0] || null;
  const isAvailable = car.is_available ?? car._is_available ?? true;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-fade-in">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-slate-500 mb-8">
        <button onClick={() => router.push('/')} className="hover:text-blue-700 transition">Cars</button>
        <span>/</span>
        <span className="text-slate-800 font-medium">{car.make_model}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Left column */}
        <div className="lg:col-span-2">
          <div className="rounded-3xl overflow-hidden shadow-lg border border-slate-200 mb-8 h-[400px] relative">
            {activeImage ? (
              <img src={activeImage} alt={car.make_model} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center">
                <span className="text-8xl">🚗</span>
              </div>
            )}
            {!isAvailable && (
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                <span className="bg-red-600 text-white text-lg font-bold px-6 py-3 rounded-2xl">Currently Unavailable</span>
              </div>
            )}
          </div>

          {carImages.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-3 mb-8">
              {carImages.map((imageUrl, index) => (
                <button
                  key={imageUrl}
                  type="button"
                  onClick={() => setSelectedImage(imageUrl)}
                  className={`h-20 rounded-xl overflow-hidden border-2 transition ${
                    activeImage === imageUrl ? 'border-blue-700 shadow-md shadow-blue-100' : 'border-slate-200 hover:border-blue-300'
                  }`}
                >
                  <img src={imageUrl} alt={`${car.make_model} photo ${index + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          <div className="flex items-start justify-between mb-2">
            <h1 className="text-3xl sm:text-4xl font-black text-slate-900">{car.make_model}</h1>
            <div className="flex items-center gap-1 bg-amber-50 px-3 py-1.5 rounded-full">
              <svg className="w-4 h-4 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
              <span className="font-bold text-amber-700 text-sm">{car.rating}</span>
            </div>
          </div>

          <p className="text-lg text-slate-500 mb-6 flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            </svg>
            {car.car_type} • {car.location}
          </p>

          {car.description && (
            <div className="mb-8">
              <h3 className="text-lg font-bold text-slate-900 mb-3">About this vehicle</h3>
              <p className="text-slate-600 leading-relaxed">{car.description}</p>
            </div>
          )}

          <h3 className="text-lg font-bold text-slate-900 mb-4">Specifications</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
            {[
              { icon: '💺', label: 'Seats', value: car.specs?.seats || 5 },
              { icon: '⚙️', label: 'Transmission', value: car.specs?.transmission || 'Auto' },
              { icon: '⛽', label: 'Fuel', value: car.specs?.fuel || 'Petrol' },
              { icon: '📏', label: 'Mileage', value: car.specs?.mileage || 'N/A' },
              { icon: '📅', label: 'Year', value: car.specs?.year || 'N/A' },
            ].map((spec) => (
              <div key={spec.label} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm text-center card-hover">
                <span className="block text-2xl mb-1.5">{spec.icon}</span>
                <span className="block text-xs text-slate-500 uppercase tracking-wide mb-0.5">{spec.label}</span>
                <span className="block text-sm font-bold text-slate-800">{spec.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right column - Booking */}
        <div className="lg:col-span-1">
          <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-200 sticky top-24">
            <div className="mb-6 pb-6 border-b border-slate-100">
              <span className="text-4xl font-black text-slate-900">${Number(car.price_per_day)}</span>
              <span className="text-slate-500 font-medium"> / day</span>
            </div>

            <form onSubmit={handleBooking} className="flex flex-col gap-5">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Pick-up Date</label>
                <input
                  type="date"
                  required
                  min={today}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500 transition text-sm"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Drop-off Date</label>
                <input
                  type="date"
                  required
                  min={startDate || today}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500 transition text-sm"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>

              {numDays > 0 && (
                <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 animate-slide-up">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-slate-600">${Number(car.price_per_day)} × {numDays} day{numDays !== 1 ? 's' : ''}</span>
                    <span className="font-bold text-slate-800">${totalPrice}</span>
                  </div>
                  <div className="border-t border-blue-200 pt-2 flex justify-between">
                    <span className="font-bold text-slate-900">Total</span>
                    <span className="text-xl font-black text-blue-700">${totalPrice}</span>
                  </div>
                </div>
              )}

              {startDate && endDate && (
                <div className={`p-3 rounded-xl border text-sm font-semibold ${
                  isAvailable
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-red-50 border-red-200 text-red-700'
                }`}>
                  {checkingAvailability
                    ? 'Checking availability...'
                    : isAvailable
                      ? 'Available for your selected dates.'
                      : 'No cars available for selected dates.'}
                </div>
              )}

              <button
                type="submit"
                disabled={!isAvailable || booking || numDays <= 0 || checkingAvailability}
                className={`mt-2 py-4 rounded-xl font-bold text-base transition duration-200 w-full ${
                  isAvailable && numDays > 0
                    ? 'bg-blue-700 hover:bg-blue-800 text-white shadow-lg shadow-blue-200'
                    : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                }`}
              >
                {booking ? (
                  <svg className="animate-spin h-5 w-5 text-white mx-auto" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                ) : checkingAvailability ? 'Checking...' : !isAvailable ? 'Not Available' : numDays <= 0 ? 'Select dates to book' : 'Reserve Now →'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
