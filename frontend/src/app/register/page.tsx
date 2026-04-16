'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';

export default function Register() {
  const [step, setStep] = useState<'role' | 'details'>('role');
  const [role, setRole] = useState<'renter' | 'owner'>('renter');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();

  const validate = () => {
    const errs: Record<string, string> = {};
    if (fullName.trim().length < 2) errs.fullName = 'Name must be at least 2 characters.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = 'Please enter a valid email.';
    if (password.length < 8) errs.password = 'Password must be at least 8 characters.';
    if (password !== confirmPassword) errs.confirmPassword = 'Passwords do not match.';
    return errs;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setLoading(true);
    try {
      await register(email, fullName, password, confirmPassword, role);
      showToast('Account created successfully!', 'success');
      router.push(role === 'owner' ? '/owner' : '/dashboard');
    } catch (err: unknown) {
      const apiError = err as Record<string, string | string[]>;
      const newErrors: Record<string, string> = {};
      Object.entries(apiError).forEach(([key, value]) => {
        newErrors[key] = Array.isArray(value) ? value[0] : String(value);
      });
      setErrors(newErrors);
    } finally {
      setLoading(false);
    }
  };

  const inputClass = (field: string) =>
    `appearance-none rounded-xl block w-full px-4 py-3 border ${
      errors[field] ? 'border-red-400 ring-1 ring-red-400' : 'border-slate-300'
    } placeholder-slate-400 text-slate-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm transition`;

  // Step 1: Role selection
  if (step === 'role') {
    return (
      <div className="min-h-[85vh] flex items-center justify-center py-12 px-4">
        <div className="max-w-2xl w-full space-y-8 animate-slide-up">
          <div className="text-center">
            <h2 className="text-4xl font-black text-slate-900 mb-3">Join SwiftRentals</h2>
            <p className="text-lg text-slate-600">How would you like to use our platform?</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Renter card */}
            <button
              onClick={() => { setRole('renter'); setStep('details'); }}
              className={`group p-8 rounded-3xl border-2 transition-all duration-300 text-left card-hover ${
                role === 'renter'
                  ? 'border-blue-600 bg-blue-50 shadow-xl shadow-blue-100'
                  : 'border-slate-200 bg-white hover:border-blue-400 hover:shadow-lg'
              }`}
            >
              <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-blue-400 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-blue-200 group-hover:scale-110 transition-transform">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <h3 className="text-xl font-black text-slate-900 mb-2">I want to rent a car</h3>
              <p className="text-sm text-slate-600 leading-relaxed">Browse our fleet, find the perfect vehicle for your trip, and book easily with secure payments.</p>
              <div className="mt-4 flex items-center text-blue-600 text-sm font-bold">
                <span>Continue as Renter</span>
                <svg className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </button>

            {/* Owner card */}
            <button
              onClick={() => { setRole('owner'); setStep('details'); }}
              className={`group p-8 rounded-3xl border-2 transition-all duration-300 text-left card-hover ${
                role === 'owner'
                  ? 'border-emerald-600 bg-emerald-50 shadow-xl shadow-emerald-100'
                  : 'border-slate-200 bg-white hover:border-emerald-400 hover:shadow-lg'
              }`}
            >
              <div className="w-16 h-16 bg-gradient-to-br from-emerald-600 to-emerald-400 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-emerald-200 group-hover:scale-110 transition-transform">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-xl font-black text-slate-900 mb-2">I want to list my car</h3>
              <p className="text-sm text-slate-600 leading-relaxed">List your vehicles, upload photos, set your own rates, and start earning from your idle cars.</p>
              <div className="mt-4 flex items-center text-emerald-600 text-sm font-bold">
                <span>Continue as Car Owner</span>
                <svg className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </button>
          </div>

          <p className="text-center text-sm text-slate-500">
            Already have an account?{' '}
            <Link href="/login" className="font-semibold text-blue-600 hover:text-blue-500 transition">Sign in here</Link>
          </p>
        </div>
      </div>
    );
  }

  // Step 2: Registration form
  const isOwner = role === 'owner';

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-white p-10 rounded-3xl shadow-xl border border-slate-100 animate-slide-up">
        <div>
          <button onClick={() => setStep('role')} className="text-sm text-slate-500 hover:text-blue-600 transition mb-4 flex items-center gap-1">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
            Change role
          </button>
          <div className={`w-16 h-16 mx-auto bg-gradient-to-br ${isOwner ? 'from-emerald-500 to-teal-400' : 'from-blue-600 to-blue-400'} rounded-2xl flex items-center justify-center shadow-lg ${isOwner ? 'shadow-emerald-200' : 'shadow-blue-200'} mb-6`}>
            {isOwner ? (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
            )}
          </div>
          <h2 className="text-center text-3xl font-black text-slate-900">
            {isOwner ? 'Car Owner Sign Up' : 'Create your account'}
          </h2>
          <div className={`text-center mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
            isOwner ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
          } mx-auto block w-fit`}>
            {isOwner ? '🚗 Car Owner' : '🔍 Renter'}
          </div>
        </div>

        {errors.detail && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm font-medium px-4 py-3 rounded-xl">
            {errors.detail}
          </div>
        )}

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="full-name" className="block text-sm font-bold text-slate-700 mb-2">Full name</label>
            <input id="full-name" type="text" required className={inputClass('fullName')}
              placeholder="John Doe" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            {errors.fullName && <p className="text-red-500 text-xs mt-1.5">{errors.fullName}</p>}
          </div>
          <div>
            <label htmlFor="email" className="block text-sm font-bold text-slate-700 mb-2">Email address</label>
            <input id="email" type="email" required className={inputClass('email')}
              placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            {errors.email && <p className="text-red-500 text-xs mt-1.5">{errors.email}</p>}
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-bold text-slate-700 mb-2">Password</label>
            <input id="password" type="password" required className={inputClass('password')}
              placeholder="Min. 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} />
            {errors.password && <p className="text-red-500 text-xs mt-1.5">{errors.password}</p>}
          </div>
          <div>
            <label htmlFor="confirm-password" className="block text-sm font-bold text-slate-700 mb-2">Confirm password</label>
            <input id="confirm-password" type="password" required className={inputClass('confirmPassword')}
              placeholder="Repeat your password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
            {errors.confirmPassword && <p className="text-red-500 text-xs mt-1.5">{errors.confirmPassword}</p>}
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full flex justify-center py-3.5 px-4 text-sm font-bold rounded-xl text-white transition shadow-lg disabled:opacity-50 disabled:cursor-not-allowed ${
              isOwner
                ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200'
                : 'bg-blue-700 hover:bg-blue-800 shadow-blue-200'
            }`}
          >
            {loading ? (
              <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : isOwner ? 'Create Owner Account' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-blue-600 hover:text-blue-500 transition">Sign in here</Link>
        </p>
      </div>
    </div>
  );
}
