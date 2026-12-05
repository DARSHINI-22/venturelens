import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  Bot,
  Briefcase,
  ChevronDown,
  FileText,
  Gauge,
  GitCompare,
  LayoutDashboard,
  LogOut,
  Menu,
  Play,
  Plus,
  Settings,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatDateTime } from '../lib/format';

const NAV_ITEMS = [
  { to: '/app', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/app/businesses', label: 'My Businesses', icon: Briefcase },
  { to: '/app/inputs', label: 'Business Inputs', icon: SlidersHorizontal },
  { to: '/app/simulate', label: 'New Simulation', icon: Play },
  { to: '/app/financials', label: 'Financial Analysis', icon: BarChart3 },
  { to: '/app/survival', label: 'Business Survival', icon: Activity },
  { to: '/app/failure-points', label: 'Failure Point Finder', icon: ShieldAlert },
  { to: '/app/operational-risks', label: 'Operational Risks', icon: AlertTriangle },
  { to: '/app/scenarios', label: 'Scenario Comparison', icon: GitCompare },
  { to: '/app/ai-assistant', label: 'AI Assistant', icon: Bot },
  { to: '/app/optimizer', label: 'Decision Optimizer', icon: Sparkles },
  { to: '/app/reports', label: 'Reports', icon: FileText },
  { to: '/app/settings', label: 'Settings', icon: Settings },
];

export default function AppShell() {
  const {
    user,
    businesses,
    selectedBusiness,
    selectBusiness,
    notifications,
    markAllNotificationsRead,
    logout,
  } = useAuth();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#0B0D10] text-[#F4F5F7] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#101318] border-r border-white/[0.08]">
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/[0.08]">
          <Link to="/app" className="font-display text-lg font-semibold tracking-tight text-white">
            Venture<span className="text-[#D4AF37]">Lens</span>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#D4AF37]/15 text-[#E5C158] border border-[#D4AF37]/30'
                      : 'text-[#9CA3AF] hover:text-white hover:bg-white/[0.04] border border-transparent'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/[0.08]">
          <button
            onClick={() => navigate('/app/businesses/new')}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-[#D4AF37] text-[#0B0D10] text-sm font-semibold hover:bg-[#E5C158] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Business</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#101318] border-r border-white/[0.08] flex flex-col z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-white/[0.08]">
              <span className="font-display text-lg font-semibold text-white">
                Venture<span className="text-[#D4AF37]">Lens</span>
              </span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-[#9CA3AF] hover:text-white"
                aria-label="Close navigation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-[#D4AF37]/15 text-[#E5C158] border border-[#D4AF37]/30'
                          : 'text-[#9CA3AF] hover:text-white hover:bg-white/[0.04]'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-[#0B0D10]/95 backdrop-blur border-b border-white/[0.08] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-white/[0.05]"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Business Selector */}
            <div className="flex items-center gap-2 min-w-0">
              <Gauge className="w-4 h-4 text-[#D4AF37] shrink-0 hidden sm:block" />
              <select
                aria-label="Select business profile"
                value={selectedBusiness?.id ?? ''}
                onChange={(e) => {
                  if (e.target.value === '__new__') {
                    navigate('/app/businesses/new');
                  } else if (e.target.value) {
                    selectBusiness(e.target.value);
                  }
                }}
                className="bg-[#141820] border border-white/[0.1] rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-[#D4AF37] max-w-[240px] sm:max-w-[300px] truncate cursor-pointer"
              >
                {businesses.length === 0 ? (
                  <option value="">No business profiles</option>
                ) : (
                  businesses.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))
                )}
                <option value="__new__">+ Create New Business</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                className="relative p-2 rounded-lg bg-[#141820] border border-white/[0.08] text-[#9CA3AF] hover:text-white transition-colors cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D4AF37] text-[#0B0D10] text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-[#141820] border border-white/[0.1] rounded-xl shadow-2xl z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between">
                    <span className="text-sm font-semibold text-white">Risk & Simulation Alerts</span>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllNotificationsRead}
                        className="text-xs text-[#D4AF37] hover:text-[#E5C158] cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-white/[0.06]">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-xs text-[#9CA3AF]">No alerts recorded yet.</div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-3.5 text-xs ${n.isRead ? 'opacity-65' : 'bg-white/[0.02]'}`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span
                              className={`font-semibold ${
                                n.severity === 'critical'
                                  ? 'text-[#EF4444]'
                                  : n.severity === 'warning'
                                  ? 'text-[#F59E0B]'
                                  : 'text-[#10B981]'
                              }`}
                            >
                              {n.title}
                            </span>
                            <span className="text-[11px] text-[#6B7280]">
                              {formatDateTime(n.createdAt)}
                            </span>
                          </div>
                          <p className="text-[#D1D5DB] leading-relaxed">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile */}
            <div className="relative">
              <button
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#141820] border border-white/[0.08] text-sm text-white hover:border-white/[0.16] transition-colors cursor-pointer"
              >
                <User className="w-4 h-4 text-[#D4AF37]" />
                <span className="hidden sm:inline max-w-[140px] truncate">{user?.name}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#9CA3AF]" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-[#141820] border border-white/[0.1] rounded-xl shadow-2xl z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-white/[0.08]">
                    <p className="text-sm font-medium text-white truncate">{user?.name}</p>
                    <p className="text-xs text-[#9CA3AF] truncate">{user?.email}</p>
                  </div>
                  <div className="p-1.5">
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        navigate('/app/settings');
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-[#D1D5DB] hover:bg-white/[0.05] rounded-lg cursor-pointer"
                    >
                      <Settings className="w-4 h-4" />
                      <span>Account Settings</span>
                    </button>
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-[#EF4444] hover:bg-[#EF4444]/10 rounded-lg cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
