import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  ShoppingCart,
  ClipboardList,
  Activity,
  Package,
  Truck,
  Settings,
  ChevronLeft,
  ChevronRight,
  Leaf,
  X,
} from 'lucide-react';

const MENU_GROUPS = [
  {
    label: 'DASHBOARD',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    ],
  },
  {
    label: 'OPERASIONAL',
    items: [
      { to: '/supplier', label: 'Supplier Kedelai', icon: Users },
      { to: '/pembelian', label: 'Pembelian Kedelai', icon: ShoppingCart },
      { to: '/rencana-produksi', label: 'Rencana Produksi', icon: ClipboardList },
      { to: '/monitoring-produksi', label: 'Monitoring Produksi', icon: Activity },
      { to: '/persediaan', label: 'Persediaan', icon: Package },
      { to: '/pengiriman', label: 'Pengiriman', icon: Truck },
    ],
  },
  {
    label: 'PENGATURAN',
    items: [
      { to: '/pengaturan', label: 'Pengaturan', icon: Settings },
    ],
  },
];

export default function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const showLabels = !collapsed || mobileOpen;
  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col bg-[#0D3528] text-white transition-all duration-200 ease-in-out lg:static ${
          collapsed ? 'lg:w-[72px]' : 'lg:w-64'
        } ${
          mobileOpen ? 'translate-x-0 w-64' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Logo */}
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#087C50] text-white shadow-xs">
              <Leaf className="h-5 w-5" />
            </div>
            {showLabels && (
              <div className="flex flex-col leading-tight whitespace-nowrap">
                <span className="text-sm font-bold tracking-wide text-white">
                  SENTRA SCM
                </span>
                <span className="text-[11px] text-emerald-200/75">
                  Pabrik Tempe Terpadu
                </span>
              </div>
            )}
          </div>

          {/* Mobile close button */}
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-emerald-100/70 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
          {MENU_GROUPS.map((group) => (
            <div key={group.label}>
              {showLabels ? (
                <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-emerald-200/50">
                  {group.label}
                </p>
              ) : (
                <div className="mb-2 border-t border-white/10 mx-2" />
              )}

              <ul className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.end}
                        onClick={onCloseMobile}
                        title={collapsed && !mobileOpen ? item.label : undefined}
                        className={({ isActive }) =>
                          `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                            isActive
                              ? 'bg-[#087C50] text-white shadow-xs'
                              : 'text-emerald-100/80 hover:bg-white/10 hover:text-white'
                          } ${collapsed && !mobileOpen ? 'justify-center px-0' : ''}`
                        }
                      >
                        <Icon className="h-4.5 w-4.5 shrink-0" />
                        {showLabels && (
                          <span className="truncate">{item.label}</span>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Collapse Toggle (Desktop) */}
        <div className="hidden border-t border-white/10 p-3 lg:block">
          <button
            type="button"
            onClick={onToggleCollapse}
            className="flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-emerald-100/75 hover:bg-white/10 hover:text-white transition-colors"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <>
                <ChevronLeft className="h-4 w-4" />
                <span>Tutup Sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
