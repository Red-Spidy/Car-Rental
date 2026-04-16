'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { authAPI } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';

export default function Profile() {
  const { user, loading: authLoading, refreshUser } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || '');
  const [saving, setSaving] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  useEffect(() => {
    if (!user) return;
    setFullName(user.full_name || '');
    setPhone(user.phone || '');
    setAddress(user.address || '');
  }, [user]);

  if (authLoading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-blue-200 border-t-blue-700 rounded-full" />
      </div>
    );
  }

  if (!user) { router.push('/login'); return null; }

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('full_name', fullName);
      formData.append('phone', phone);
      formData.append('address', address);
      if (selectedFile) formData.append('profile_picture', selectedFile);

      await authAPI.updateProfile(formData);
      await refreshUser();
      showToast('Profile updated successfully!', 'success');
    } catch {
      showToast('Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const roleBadge = {
    renter: { label: '🔍 Renter', bg: 'bg-blue-100 text-blue-700' },
    owner: { label: '🚗 Car Owner', bg: 'bg-emerald-100 text-emerald-700' },
    admin: { label: '⚡ Admin', bg: 'bg-amber-100 text-amber-700' },
  };

  const badge = roleBadge[user.role] || roleBadge.renter;

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 animate-fade-in">
      <h1 className="text-3xl font-black text-slate-900 mb-8">My Profile</h1>

      <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">
        {/* Header banner */}
        <div className="bg-gradient-to-r from-blue-700 to-blue-500 h-32 relative">
          <div className="absolute -bottom-12 left-8">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-24 h-24 rounded-2xl bg-white shadow-xl border-4 border-white flex items-center justify-center overflow-hidden group cursor-pointer relative"
            >
              {previewUrl || user.profile_picture_url ? (
                <img src={previewUrl || user.profile_picture_url!} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <span className="text-3xl font-black text-blue-600">{user.full_name.charAt(0).toUpperCase()}</span>
              )}
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                <span className="text-white text-xs font-bold">Change</span>
              </div>
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />
          </div>
        </div>

        {/* Profile form */}
        <form onSubmit={handleSave} className="pt-16 pb-8 px-8 space-y-6">
          <div className="flex items-center gap-3">
            <span className={`text-xs font-bold px-3 py-1.5 rounded-full ${badge.bg}`}>{badge.label}</span>
            <span className="text-xs text-slate-400">Member since {new Date(user.created_at || user.createdAt || '').toLocaleDateString()}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Full Name</label>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500 transition" />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Email</label>
              <input value={user.email} disabled
                className="w-full bg-slate-100 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-500 cursor-not-allowed" />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Phone</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 ..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500 transition" />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Address</label>
              <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Your address"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500 transition" />
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <button type="submit" disabled={saving}
              className="px-8 py-3 bg-blue-700 text-white font-bold rounded-xl hover:bg-blue-800 transition shadow-lg shadow-blue-200 disabled:opacity-50">
              {saving ? 'Saving...' : 'Save Changes'}
            </button>

            {user.role === 'owner' && (
              <Link href="/owner"
                className="px-8 py-3 bg-emerald-50 text-emerald-700 font-bold rounded-xl hover:bg-emerald-100 transition">
                My Listed Cars →
              </Link>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
