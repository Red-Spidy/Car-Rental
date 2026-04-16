'use client';

import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useState } from 'react';
import { usePathname } from 'next/navigation';

export default function Navbar() {
  const { user, logout, loading } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  const isActive = (path: string) => pathname === path;

  const roleBadge = {
    renter: { label: 'Renter', color: 'bg-blue-100 text-blue-700' },
    owner: { label: 'Owner', color: 'bg-emerald-100 text-emerald-700' },
    admin: { label: 'Admin', color: 'bg-amber-100 text-amber-700' },
  };

  return (
    <nav className="bg-white/80 backdrop-blur-xl shadow-sm border-b border-slate-200/60 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Logo */}
          <Link href="/" className="text-2xl font-black tracking-tighter group">
            <span className="text-blue-700 group-hover:text-blue-600 transition">Swift</span>
            <span className="text-slate-900">Rentals</span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-2">
            <Link href="/"
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                isActive('/') ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:text-blue-700 hover:bg-slate-50'
              }`}>
              Browse Cars
            </Link>

            {!loading && user ? (
              <>
                {/* Renter: My Bookings */}
                <Link href="/dashboard"
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                    isActive('/dashboard') ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:text-blue-700 hover:bg-slate-50'
                  }`}>
                  My Bookings
                </Link>

                {/* Owner: My Cars */}
                {user.role === 'owner' && (
                  <Link href="/owner"
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                      pathname.startsWith('/owner') ? 'bg-emerald-50 text-emerald-700' : 'text-slate-600 hover:text-emerald-700 hover:bg-slate-50'
                    }`}>
                    My Cars
                  </Link>
                )}

                {/* Admin */}
                {user.is_staff && (
                  <Link href="/admin"
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                      pathname.startsWith('/admin') ? 'bg-amber-50 text-amber-700' : 'text-slate-600 hover:text-amber-700 hover:bg-slate-50'
                    }`}>
                    Admin Panel
                  </Link>
                )}

                <div className="h-6 w-px bg-slate-200 mx-2" />

                <div className="flex items-center gap-3">
                  <Link href="/profile" className="flex items-center gap-2 group">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-600 to-blue-400 flex items-center justify-center text-white text-xs font-bold shadow-md overflow-hidden">
                      {user.profile_picture_url ? (
                        <img src={user.profile_picture_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        user.full_name.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div className="hidden lg:block">
                      <span className="text-sm font-semibold text-slate-700 group-hover:text-blue-700 transition block leading-tight">
                        {user.full_name}
                      </span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${roleBadge[user.role]?.color || ''}`}>
                        {roleBadge[user.role]?.label}
                      </span>
                    </div>
                  </Link>
                  <button onClick={logout}
                    className="text-sm font-medium text-slate-500 hover:text-red-600 transition px-3 py-1.5 rounded-lg hover:bg-red-50">
                    Log out
                  </button>
                </div>
              </>
            ) : !loading ? (
              <>
                <Link href="/login"
                  className="text-sm font-semibold text-slate-600 hover:text-blue-700 transition px-4 py-2 rounded-lg hover:bg-slate-50">
                  Log in
                </Link>
                <Link href="/register"
                  className="text-sm font-semibold bg-blue-700 hover:bg-blue-800 text-white px-5 py-2.5 rounded-xl transition shadow-md shadow-blue-200">
                  Sign up
                </Link>
              </>
            ) : null}
          </div>

          {/* Mobile hamburger */}
          <button className="md:hidden p-2 rounded-lg hover:bg-slate-100 transition" onClick={() => setMenuOpen(!menuOpen)}>
            <div className="w-5 h-4 flex flex-col justify-between">
              <span className={`block h-0.5 bg-slate-700 rounded transition-all ${menuOpen ? 'rotate-45 translate-y-[7px]' : ''}`} />
              <span className={`block h-0.5 bg-slate-700 rounded transition-all ${menuOpen ? 'opacity-0' : ''}`} />
              <span className={`block h-0.5 bg-slate-700 rounded transition-all ${menuOpen ? '-rotate-45 -translate-y-[7px]' : ''}`} />
            </div>
          </button>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="md:hidden border-t border-slate-200 py-4 space-y-2 animate-slide-up">
            <Link href="/" onClick={() => setMenuOpen(false)} className="block px-4 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50">
              Browse Cars
            </Link>
            {user ? (
              <>
                <Link href="/dashboard" onClick={() => setMenuOpen(false)} className="block px-4 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50">
                  My Bookings
                </Link>
                {user.role === 'owner' && (
                  <Link href="/owner" onClick={() => setMenuOpen(false)} className="block px-4 py-2 rounded-lg text-sm font-medium text-emerald-700 hover:bg-emerald-50">
                    My Cars
                  </Link>
                )}
                <Link href="/profile" onClick={() => setMenuOpen(false)} className="block px-4 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50">
                  Profile
                </Link>
                {user.is_staff && (
                  <Link href="/admin" onClick={() => setMenuOpen(false)} className="block px-4 py-2 rounded-lg text-sm font-medium text-amber-700 hover:bg-amber-50">
                    Admin Panel
                  </Link>
                )}
                <button onClick={() => { logout(); setMenuOpen(false); }}
                  className="block w-full text-left px-4 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50">
                  Log out ({user.full_name})
                </button>
              </>
            ) : (
              <>
                <Link href="/login" onClick={() => setMenuOpen(false)} className="block px-4 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50">Log in</Link>
                <Link href="/register" onClick={() => setMenuOpen(false)} className="block px-4 py-2 rounded-lg text-sm font-semibold bg-blue-700 text-white text-center mx-4 py-2.5 rounded-xl">Sign up</Link>
              </>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}