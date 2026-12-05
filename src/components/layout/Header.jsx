import { useState, useRef, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { Bell, Menu, ChevronRight, Check, User, LogOut, Settings } from 'lucide-react';
import useApp from '../../context/useApp';

const ROUTE_META = {
  '/': { group: 'Dashboard', title: 'Dashboard' },
  '/supplier': { group: 'Operasional', title: 'Supplier Kedelai' },
  '/pembelian': { group: 'Operasional', title: 'Pembelian Kedelai' },
  '/rencana-produksi': { group: 'Operasional', title: 'Rencana Produksi' },
  '/monitoring-produksi': { group: 'Operasional', title: 'Monitoring Produksi' },
  '/persediaan': { group: 'Operasional', title: 'Persediaan' },
  '/pengiriman': { group: 'Operasional', title: 'Pengiriman' },
  '/pengaturan': { group: 'Pengaturan', title: 'Pengaturan' },
};

export default function Header({ onOpenMobileMenu }) {
  const location = useLocation();
  const { notifications, markAllNotificationsRead, userProfile, showToast } = useApp();
  const initials = userProfile.name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const meta = ROUTE_META[location.pathname] || { group: 'Dashboard', title: 'Dashboard' };
  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between border-b border-slate-200/80 bg-white px-4 sm:px-6">
      {/* Left: Mobile Menu Button & Breadcrumb */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
          aria-label="Buka menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
          <Link
            to="/"
            className="font-medium text-slate-400 hover:text-slate-600 transition-colors"
          >
            SENTRA SCM
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
          {meta.group !== meta.title && (
            <>
              <span className="hidden sm:inline text-slate-400">{meta.group}</span>
              <ChevronRight className="hidden sm:inline h-3.5 w-3.5 text-slate-300" />
            </>
          )}
          <span className="font-semibold text-slate-800">{meta.title}</span>
        </nav>
      </div>

      {/* Right: Notifications & User Profile */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Notifications Dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            aria-label="Notifikasi"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white shadow-lg overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <span className="text-sm font-semibold text-slate-800">
                  Notifikasi ({unreadCount})
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      markAllNotificationsRead();
                      showToast('Notifikasi diperbarui', 'Semua notifikasi ditandai sudah dibaca.');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#087C50] hover:underline"
                  >
                    <Check className="h-3 w-3" />
                    Tandai dibaca
                  </button>
                )}
              </div>
              <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-slate-400">
                    Tidak ada notifikasi.
                  </p>
                ) : (
                  notifications.map((item) => (
                    <div
                      key={item.id}
                      className={`px-4 py-3 text-xs transition-colors ${
                        item.read ? 'bg-white' : 'bg-emerald-50/40'
                      }`}
                    >
                      <p className="font-medium text-slate-800">{item.title}</p>
                      <p className="mt-0.5 text-slate-500">{item.message}</p>
                      <p className="mt-1 text-[11px] text-slate-400">{item.time}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="h-6 w-px bg-slate-200 hidden sm:block" />

        {/* Profile Dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2.5 rounded-lg py-1.5 pl-1.5 pr-2.5 hover:bg-slate-100 transition-colors"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0D3528] text-xs font-semibold text-white">
              {initials}
            </div>
            <div className="hidden text-left sm:block">
              <p className="text-xs font-semibold text-slate-800 leading-tight">
                {userProfile.name}
              </p>
              <p className="text-[11px] text-slate-500 leading-tight">
                {userProfile.role}
              </p>
            </div>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-52 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg">
              <div className="border-b border-slate-100 px-4 py-2.5 sm:hidden">
                <p className="text-xs font-semibold text-slate-800">{userProfile.name}</p>
                <p className="text-[11px] text-slate-500">{userProfile.role}</p>
              </div>
              <Link
                to="/pengaturan"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2 text-xs text-slate-700 hover:bg-slate-50"
              >
                <User className="h-3.5 w-3.5 text-slate-400" />
                Profil & Akun
              </Link>
              <Link
                to="/pengaturan"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2 text-xs text-slate-700 hover:bg-slate-50"
              >
                <Settings className="h-3.5 w-3.5 text-slate-400" />
                Pengaturan Pabrik
              </Link>
              <div className="my-1 border-t border-slate-100" />
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  showToast('Sesi aktif', 'Mode demo lokal sedang aktif (belum terhubung ke database).');
                }}
                className="flex w-full items-center gap-2.5 px-4 py-2 text-xs text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                Keluar
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
