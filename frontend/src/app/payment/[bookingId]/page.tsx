'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { bookingsAPI, paymentsAPI } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import type { Booking } from '@/types';

export default function PaymentPage() {
  const params = useParams();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();

  const bookingId = params.bookingId as string;
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  // Card fields
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [cardHolder, setCardHolder] = useState('');

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
      return;
    }
    if (bookingId && user) {
      bookingsAPI.detail(bookingId)
        .then(setBooking)
        .catch(() => { showToast('Booking not found.', 'error'); router.push('/dashboard'); })
        .finally(() => setLoading(false));
    }
  }, [bookingId, user, authLoading, router, showToast]);

  const formatCardNumber = (val: string) => {
    const nums = val.replace(/\D/g, '').slice(0, 16);
    return nums.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  const formatExpiry = (val: string) => {
    const nums = val.replace(/\D/g, '').slice(0, 4);
    if (nums.length >= 3) return `${nums.slice(0, 2)}/${nums.slice(2)}`;
    return nums;
  };

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking) return;

    setError('');
    setProcessing(true);

    try {
      await paymentsAPI.process({
        booking_id: booking.booking_id,
        card_number: cardNumber.replace(/\s/g, ''),
        expiry,
        cvv,
        card_holder: cardHolder,
      });
      setSuccess(true);
      showToast('Payment successful! Booking confirmed!', 'success');
    } catch (err: unknown) {
      const apiError = err as { detail?: string };
      setError(apiError.detail || 'Payment failed. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  if (loading || authLoading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-blue-200 border-t-blue-700 rounded-full" />
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center py-12 px-4">
        <div className="max-w-md w-full text-center bg-white p-10 rounded-3xl shadow-xl border border-slate-100 animate-slide-up">
          <div className="w-20 h-20 mx-auto bg-emerald-100 rounded-full flex items-center justify-center mb-6">
            <svg className="w-10 h-10 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-black text-slate-900 mb-2">Booking Confirmed!</h2>
          <p className="text-slate-600 mb-2">Your booking ID is</p>
          <p className="text-xl font-mono font-bold text-blue-700 bg-blue-50 px-4 py-2 rounded-xl inline-block mb-6">{bookingId}</p>
          <div className="flex flex-col gap-3">
            <button onClick={() => router.push('/dashboard')} className="w-full py-3 px-6 bg-blue-700 text-white font-bold rounded-xl hover:bg-blue-800 transition shadow-lg shadow-blue-200">
              View My Bookings
            </button>
            <button onClick={() => router.push('/')} className="w-full py-3 px-6 bg-slate-100 text-slate-700 font-semibold rounded-xl hover:bg-slate-200 transition">
              Browse More Cars
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!booking) return null;

  return (
    <div className="min-h-[80vh] flex items-center justify-center py-12 px-4">
      <div className="max-w-lg w-full animate-slide-up">
        {/* Booking summary */}
        <div className="bg-white p-6 rounded-2xl shadow-lg border border-slate-100 mb-6">
          <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wide mb-3">Booking Summary</h3>
          <div className="flex items-center gap-4 mb-4">
            {(booking.car_detail || booking.car_details) && (
              <div className="w-24 h-16 rounded-xl bg-slate-100 overflow-hidden">
                {((booking.car_detail || booking.car_details)?.image_url || (booking.car_detail || booking.car_details)?.images?.[0]?.image_url) && (
                  <img
                    src={(booking.car_detail || booking.car_details)?.image_url || (booking.car_detail || booking.car_details)?.images?.[0]?.image_url || ''}
                    alt="Car"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
            )}
            <div>
              <h4 className="font-bold text-slate-900">{(booking.car_detail || booking.car_details)?.make_model || 'Car Booking'}</h4>
              <p className="text-sm text-slate-500">{new Date(booking.start_date).toLocaleDateString()} → {new Date(booking.end_date).toLocaleDateString()}</p>
            </div>
          </div>
          <div className="flex justify-between items-center pt-4 border-t border-slate-100">
            <span className="font-bold text-slate-900">Total Amount</span>
            <span className="text-2xl font-black text-blue-700">${Number(booking.total_price)}</span>
          </div>
        </div>

        {/* Payment form */}
        <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-400 rounded-xl flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
              </svg>
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900">Payment Details</h2>
              <p className="text-xs text-slate-500">Secure mock payment • Test card: 4242 4242 4242 4242 • Future expiry like 12/30</p>
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm font-medium px-4 py-3 rounded-xl mb-4 animate-slide-up">
              {error}
            </div>
          )}

          <form onSubmit={handlePayment} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Card Holder Name</label>
              <input
                type="text"
                required
                placeholder="John Doe"
                className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500 transition text-sm"
                value={cardHolder}
                onChange={(e) => setCardHolder(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Card Number</label>
              <input
                type="text"
                required
                placeholder="4242 4242 4242 4242"
                className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500 transition text-sm font-mono tracking-wider"
                value={cardNumber}
                onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                maxLength={19}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Expiry</label>
                <input
                  type="text"
                  required
                  placeholder="MM/YY"
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500 transition text-sm font-mono"
                  value={expiry}
                  onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                  maxLength={5}
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">CVV</label>
                <input
                  type="password"
                  required
                  placeholder="•••"
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500 transition text-sm font-mono"
                  value={cvv}
                  onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  maxLength={4}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={processing}
              className="w-full py-4 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl transition shadow-lg shadow-blue-200 disabled:opacity-50 text-base mt-2"
            >
              {processing ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Processing...
                </span>
              ) : `Pay $${Number(booking.total_price)}`}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
