'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { adminUsersAPI } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import type { AdminUser } from '@/types';

export default function AdminUsers() {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('');

  useEffect(() => {
    if (!authLoading && (!user || !user.is_staff)) { router.push('/'); return; }
    if (user?.is_staff) {
      adminUsersAPI.list(roleFilter || undefined)
        .then(setUsers)
        .finally(() => setLoading(false));
    }
  }, [user, authLoading, router, roleFilter]);

  const handleRoleChange = async (userId: string | number, newRole: string) => {
    try {
      const updated = await adminUsersAPI.update(userId, { role: newRole });
      setUsers(prev => prev.map(u => String(u.id) === String(userId) ? updated : u));
      showToast(`Role updated to ${newRole}.`, 'success');
    } catch { showToast('Failed to update role.', 'error'); }
  };

  const handleToggleActive = async (userId: string | number, isActive: boolean) => {
    try {
      const updated = await adminUsersAPI.update(userId, { is_active: !isActive });
      setUsers(prev => prev.map(u => String(u.id) === String(userId) ? updated : u));
      showToast(isActive ? 'User deactivated.' : 'User activated.', 'success');
    } catch { showToast('Failed to update.', 'error'); }
  };

  const roleBadge: Record<string, string> = {
    renter: 'bg-blue-100 text-blue-700',
    owner: 'bg-emerald-100 text-emerald-700',
    admin: 'bg-amber-100 text-amber-700',
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-amber-200 border-t-amber-600 rounded-full" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-fade-in">
      <nav className="text-sm text-slate-500 mb-4">
        <Link href="/admin" className="hover:text-blue-700">Admin</Link> / <span className="text-slate-800">Users</span>
      </nav>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <h1 className="text-3xl font-black text-slate-900">User Management</h1>
        <div className="flex gap-2">
          {['', 'renter', 'owner', 'admin'].map(f => (
            <button key={f} onClick={() => { setRoleFilter(f); setLoading(true); }}
              className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wide transition ${
                roleFilter === f ? 'bg-blue-700 text-white shadow-md' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}>
              {f || 'All'}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="text-left px-6 py-4 text-xs font-bold text-slate-500 uppercase">User</th>
                <th className="text-left px-6 py-4 text-xs font-bold text-slate-500 uppercase">Role</th>
                <th className="text-left px-6 py-4 text-xs font-bold text-slate-500 uppercase">Stats</th>
                <th className="text-left px-6 py-4 text-xs font-bold text-slate-500 uppercase">Status</th>
                <th className="text-right px-6 py-4 text-xs font-bold text-slate-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-600 to-blue-400 flex items-center justify-center text-white text-xs font-bold overflow-hidden">
                        {u.profile_picture_url ? (
                          <img src={u.profile_picture_url} alt="" className="w-full h-full object-cover" />
                        ) : u.full_name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900 text-sm">{u.full_name}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <select value={u.role} onChange={(e) => handleRoleChange(u.id, e.target.value)}
                      className={`text-xs font-bold px-2.5 py-1.5 rounded-full border-none outline-none cursor-pointer ${roleBadge[u.role]}`}>
                      <option value="renter">Renter</option>
                      <option value="owner">Owner</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">
                    <span className="mr-3">📋 {u.total_bookings}</span>
                    {u.role === 'owner' && <span>🚗 {u.total_cars}</span>}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${u.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                      {u.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button onClick={() => handleToggleActive(u.id, u.is_active)}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                        u.is_active ? 'bg-red-50 text-red-700 hover:bg-red-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }`}>
                      {u.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
