import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Users,
  Wrench,
  PlusCircle,
  Receipt,
  FileText,
  CreditCard,
  Package,
  ShieldCheck,
  BarChart3,
  Settings,
  UserCheck,
  LogOut,
  Menu,
  X,
  ExternalLink,
  ChevronRight,
  ChevronLeft,
  MessageSquare,
  Smartphone,
  Bell,
  Sparkles,
  Mic,
  KeyRound,
  Shield,
  CheckCircle2,
  AlertCircle,
  Search,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useVoice } from '../../context/VoiceContext';
import { SUPPORTED_VOICE_LANGUAGES } from '../../services/speechService';
import { cn } from '../../lib/utils';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { CommandPalette } from '../ui/CommandPalette';
import { StaffPinModal } from '../ui/StaffPinModal';

interface NavSection {
  title: string;
  items: {
    label: string;
    path: string;
    icon: React.ComponentType<{ className?: string }>;
    exact?: boolean;
    highlight?: boolean;
    ownerOnly?: boolean;
    managerOnly?: boolean;
    badge?: string;
  }[];
}

export const AdminLayout: React.FC = () => {
  const { currentUser, logout, isOwner, isManager, changePassword } = useAuth();
  const { settings } = useSettings();
  const { openAssistant, activeLanguage } = useVoice();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [staffPinModalOpen, setStaffPinModalOpen] = useState(false);

  // Global Keyboard Shortcuts (Ctrl+K, F2, F3)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      } else if (e.key === 'F2') {
        e.preventDefault();
        navigate('/admin/billing');
      } else if (e.key === 'F3') {
        e.preventDefault();
        navigate('/admin/repairs/new');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate]);

  // My Account & Security Modal
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [passError, setPassError] = useState('');
  const [passSuccess, setPassSuccess] = useState('');
  const [savingPass, setSavingPass] = useState(false);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError('');
    setPassSuccess('');

    if (newPass.length < 4) {
      setPassError('New password must be at least 4 characters long.');
      return;
    }
    if (newPass !== confirmPass) {
      setPassError('New passwords do not match.');
      return;
    }

    setSavingPass(true);
    try {
      const res = await changePassword(newPass, currentPass);
      if (res.success) {
        setPassSuccess('Password updated successfully!');
        setCurrentPass('');
        setNewPass('');
        setConfirmPass('');
        setTimeout(() => setPassSuccess(''), 4000);
      } else {
        setPassError(res.error || 'Failed to update password.');
      }
    } catch (err: any) {
      setPassError(err.message || 'Error updating password.');
    } finally {
      setSavingPass(false);
    }
  };

  const currentVoiceLang =
    SUPPORTED_VOICE_LANGUAGES.find((l) => l.code === activeLanguage) || SUPPORTED_VOICE_LANGUAGES[0];

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  const navSections: NavSection[] = [
    {
      title: 'Counter Desk',
      items: [
        {
          label: 'In-Counter Billing (+)',
          path: '/admin/billing',
          icon: Receipt,
          highlight: true,
          badge: 'POS',
        },
        {
          label: 'Counter Intake (+)',
          path: '/admin/repairs/new',
          icon: PlusCircle,
          highlight: true,
          badge: 'New',
        },
        {
          label: 'Udhar Khata (Credit)',
          path: '/admin/udhar',
          icon: CreditCard,
          highlight: true,
          badge: 'Dues',
        },
      ],
    },
    {
      title: 'Workshop & Repairs',
      items: [
        { label: 'Dashboard', path: '/admin', icon: LayoutDashboard, exact: true },
        { label: 'Repair Jobs', path: '/admin/repairs', icon: Wrench },
        { label: 'Estimates', path: '/admin/estimates', icon: FileText },
        { label: 'Warranties', path: '/admin/warranties', icon: ShieldCheck },
      ],
    },
    {
      title: 'Billing & Ledger',
      items: [
        { label: 'Bills & Invoices', path: '/admin/invoices', icon: FileText },
        { label: 'Payments Ledger', path: '/admin/payments', icon: CreditCard },
        { label: 'Inventory & Parts', path: '/admin/inventory', icon: Package },
      ],
    },
    {
      title: 'CRM & Administration',
      items: [
        { label: 'Customers', path: '/admin/customers', icon: Users },
        { label: 'Repair Enquiries', path: '/admin/enquiries', icon: MessageSquare },
        { label: 'Reports & Analytics', path: '/admin/reports', icon: BarChart3, managerOnly: true },
        { label: 'Staff Management', path: '/admin/staff', icon: UserCheck, ownerOnly: true },
        { label: 'Business Settings', path: '/admin/settings', icon: Settings, ownerOnly: true },
      ],
    },
  ];

  // Precise route matching that eliminates collisions
  const isNavActive = (path: string, exact?: boolean) => {
    if (exact || path === '/admin') {
      return location.pathname === path;
    }
    if (path === '/admin/repairs') {
      return (
        location.pathname === '/admin/repairs' ||
        (location.pathname.startsWith('/admin/repairs/') && location.pathname !== '/admin/repairs/new')
      );
    }
    if (path === '/admin/billing') {
      return location.pathname === '/admin/billing' || location.pathname === '/admin/counter-billing';
    }
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  const filterItem = (item: NavSection['items'][0]) => {
    if (item.ownerOnly && !isOwner) return false;
    if (item.managerOnly && !isManager) return false;
    return true;
  };

  return (
    <div className="h-screen max-h-screen bg-brand-light flex flex-col lg:flex-row text-brand-text overflow-hidden select-none">
      {/* ============================================================== */}
      {/* DESKTOP FIXED SIDEBAR (Sleek Dark Navy Reference Aesthetic)    */}
      {/* ============================================================== */}
      <aside
        className={cn(
          'hidden lg:flex flex-col h-screen sticky top-0 bg-[#0B132B] text-slate-300 shrink-0 border-r border-slate-800/80 z-30 transition-all duration-200 ease-in-out',
          isCollapsed ? 'w-20' : 'w-64'
        )}
      >
        {/* Brand & Wordmark */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800/80 shrink-0">
          <Link to="/admin" className="flex items-center gap-3 group overflow-hidden">
            <div className="w-10 h-10 rounded-2xl bg-blue-600 flex items-center justify-center text-white font-black text-sm shadow-xs shrink-0 group-hover:scale-105 transition-transform">
              <Smartphone className="w-5 h-5 text-white" />
            </div>
            {!isCollapsed && (
              <div className="flex flex-col truncate">
                <span className="font-extrabold text-sm tracking-tight text-white group-hover:text-blue-400 transition-colors truncate">
                  MRH POS System
                </span>
                <span className="text-[10px] text-slate-400 font-semibold tracking-wider truncate uppercase">
                  Dunlop &bull; Kolkata
                </span>
              </div>
            )}
          </Link>

          {/* Collapse/Expand Toggle Button */}
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-1 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Store Selector Pill (From Reference Image) */}
        {!isCollapsed && (
          <div className="px-3.5 pt-3 shrink-0">
            <div className="px-3 py-2 rounded-xl bg-[#070D1E] border border-slate-800/90 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Store</span>
                <span className="text-xs font-bold text-slate-200 truncate block">Dunlop Counter #01</span>
              </div>
            </div>
          </div>
        )}

        {/* Navigation Sections with Smooth Scrolling */}
        <nav className="flex-1 px-3 py-3 space-y-4 overflow-y-auto overscroll-contain scrollbar-thin scrollbar-thumb-slate-800 hover:scrollbar-thumb-slate-700">
          {navSections.map((section) => {
            const visibleItems = section.items.filter(filterItem);
            if (visibleItems.length === 0) return null;

            return (
              <div key={section.title} className="space-y-1">
                {!isCollapsed && (
                  <div className="px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    {section.title}
                  </div>
                )}
                {visibleItems.map((item) => {
                  const active = isNavActive(item.path, item.exact);
                  const Icon = item.icon;

                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      title={isCollapsed ? item.label : undefined}
                      className={cn(
                        'relative flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all group overflow-hidden',
                        active
                          ? 'bg-blue-600 text-white shadow-xs font-bold'
                          : item.highlight
                          ? 'text-blue-400 hover:bg-slate-800/70 font-bold'
                          : 'text-slate-300 hover:bg-slate-800/60 hover:text-white',
                        isCollapsed && 'justify-center px-2 py-2.5'
                      )}
                    >
                      <Icon
                        className={cn(
                          'w-4 h-4 shrink-0 transition-transform group-hover:scale-110',
                          active ? 'text-white' : item.highlight ? 'text-blue-400' : 'text-slate-400 group-hover:text-slate-200'
                        )}
                      />
                      {!isCollapsed && <span className="truncate flex-1">{item.label}</span>}
                      {!isCollapsed && item.badge && !active && (
                        <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-slate-800 text-slate-300 group-hover:bg-slate-700">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* User Info Bar at Bottom (From Reference Image) */}
        {!isCollapsed ? (
          <div className="p-3 border-t border-slate-800/80 shrink-0 space-y-2">
            <div
              role="button"
              tabIndex={0}
              onClick={() => setAccountModalOpen(true)}
              title="My Staff Account & Security"
              className="p-2.5 rounded-xl bg-[#070D1E] hover:bg-slate-800/80 border border-slate-800 flex items-center justify-between shrink-0 cursor-pointer transition-colors group"
            >
              <div className="flex items-center gap-2.5 overflow-hidden">
                <div className="relative shrink-0">
                  <div className="w-8 h-8 rounded-xl bg-slate-800 text-white flex items-center justify-center text-xs font-bold border border-slate-700">
                    {currentUser?.displayName?.[0] || 'D'}
                  </div>
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-[#0B132B]" />
                </div>
                <div className="truncate">
                  <div className="text-xs font-bold text-white group-hover:text-blue-400 transition-colors truncate">
                    {currentUser?.displayName || 'Debasish (Owner)'}
                  </div>
                  <div className="text-[10px] text-slate-400 capitalize font-medium flex items-center gap-1">
                    <span>{currentUser?.role || 'Owner'}</span>
                    <span>&bull;</span>
                    <span className="text-emerald-400 font-semibold">Online</span>
                  </div>
                </div>
              </div>
              <KeyRound className="w-3.5 h-3.5 text-slate-500 group-hover:text-slate-300 transition-colors shrink-0" />
            </div>

            <div className="flex items-center gap-1">
              <Link
                to="/"
                target="_blank"
                title="View Public Website"
                className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                <span className="truncate">Public Site</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign Out"
                className="px-2.5 py-1.5 rounded-xl text-xs text-rose-400 hover:bg-rose-950/40 transition-colors flex items-center gap-1"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Exit</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="p-2 border-t border-slate-800/80 flex flex-col items-center gap-2 shrink-0">
            <div
              role="button"
              tabIndex={0}
              onClick={() => setAccountModalOpen(true)}
              title="My Staff Account & Security"
              className="relative p-1 rounded-xl hover:bg-slate-800 cursor-pointer"
            >
              <div className="w-8 h-8 rounded-xl bg-slate-800 text-white flex items-center justify-center text-xs font-bold border border-slate-700">
                {currentUser?.displayName?.[0] || 'D'}
              </div>
              <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-[#0B132B]" />
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              className="p-1.5 rounded-xl text-rose-400 hover:bg-rose-950/40"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </aside>

      {/* ============================================================== */}
      {/* MAIN VIEWPORT AREA                                             */}
      {/* ============================================================== */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Top Sticky Navbar */}
        <header className="h-16 bg-white/95 backdrop-blur-md border-b border-brand-border px-4 sm:px-6 flex items-center justify-between shadow-xs sticky top-0 z-20 shrink-0 select-auto">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl text-brand-navy hover:bg-brand-light focus:outline-none"
              title="Open Navigation Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping hidden sm:inline-block shrink-0" />
              <div className="text-sm font-bold text-brand-navy tracking-tight truncate">
                {settings.businessName || 'Mobile Repairing House'}{' '}
                <span className="text-brand-secondary font-normal">&mdash; Counter CRM</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Global Search / Command Palette Trigger (Ctrl+K) */}
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-brand-light hover:bg-brand-muted text-brand-secondary hover:text-brand-navy border border-brand-border transition-all text-xs font-medium"
              title="Global Search & Shortcuts (Ctrl+K)"
            >
              <Search className="w-3.5 h-3.5 text-brand-navy" />
              <span className="hidden md:inline">Search (Ctrl+K)</span>
              <kbd className="hidden lg:inline-block text-[10px] font-mono bg-white px-1.5 py-0.2 rounded border border-brand-border text-brand-text">
                ⌘K
              </kbd>
            </button>

            {/* Quick Switch Counter Staff (4-Digit PIN) */}
            <button
              type="button"
              onClick={() => setStaffPinModalOpen(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-brand-navy/5 hover:bg-brand-navy/10 text-brand-navy border border-brand-border transition-all text-xs font-semibold"
              title="Quick Switch Active Counter Staff (4-Digit PIN)"
            >
              <UserCheck className="w-3.5 h-3.5 text-brand-orange" />
              <span className="max-w-[80px] sm:max-w-[120px] truncate">{currentUser?.displayName?.split(' ')[0] || 'Staff'}</span>
              <span className="text-[9px] font-mono font-normal text-brand-secondary bg-white px-1 py-0.2 rounded border border-brand-border">
                PIN
              </span>
            </button>

            {/* Multi-lingual Voice Counter Assistant Trigger */}
            <button
              type="button"
              onClick={() => openAssistant()}
              className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl bg-brand-navy/5 hover:bg-brand-navy text-brand-navy hover:text-white border border-brand-border transition-all text-xs font-bold shadow-2xs group"
              title="Voice Counter Assistant (Bengali বাংলা, Hindi हिन्दी, English -> Auto-translate)"
            >
              <div className="relative">
                <Mic className="w-3.5 h-3.5 text-brand-orange group-hover:text-white transition-colors" />
                <span className="absolute -top-1 -right-1 w-1.5 h-1.5 rounded-full bg-brand-orange animate-ping" />
              </div>
              <span className="hidden md:inline">Voice AI</span>
              <span className="text-[10px] font-mono px-1 py-0.2 rounded bg-brand-orange/10 group-hover:bg-white/20 text-brand-orange group-hover:text-white">
                {currentVoiceLang.nativeLabel}
              </span>
            </button>

            {/* In-Counter Billing Quick Button */}
            <Link to="/admin/billing">
              <Button size="sm" variant="glow" leftIcon={<Receipt className="w-3.5 h-3.5" />}>
                <span className="hidden sm:inline">Make Bill</span>
                <span className="sm:hidden">Bill</span>
              </Button>
            </Link>

            {/* Counter Intake Quick Button */}
            <Link to="/admin/repairs/new">
              <Button size="sm" variant="outline" leftIcon={<PlusCircle className="w-3.5 h-3.5 text-brand-orange" />}>
                <span className="hidden sm:inline">Intake Job</span>
                <span className="sm:hidden">Intake</span>
              </Button>
            </Link>

            <Link
              to="/"
              target="_blank"
              className="hidden lg:inline-flex items-center gap-1.5 text-xs text-brand-secondary hover:text-brand-navy border border-brand-border px-3 py-1.5 rounded-xl hover:bg-brand-light transition-colors font-medium shadow-2xs"
            >
              <ExternalLink className="w-3.5 h-3.5 text-brand-orange" />
              <span>Site</span>
            </Link>
          </div>
        </header>

        {/* Page Content Viewport - Non-scrollable fixed desktop app layout for POS, smooth scroll for other pages */}
        <main
          className={cn(
            'flex-1 select-auto min-h-0',
            location.pathname === '/admin/billing' || location.pathname === '/admin/counter-billing'
              ? 'overflow-hidden p-2 sm:p-2.5 flex flex-col'
              : 'overflow-y-auto p-4 sm:p-6 lg:p-8 overscroll-contain'
          )}
        >
          <div
            className={cn(
              'mx-auto w-full',
              location.pathname === '/admin/billing' || location.pathname === '/admin/counter-billing'
                ? 'h-full flex flex-col min-h-0 max-w-none'
                : 'max-w-7xl pb-12'
            )}
          >
            <Outlet />
          </div>
        </main>
      </div>

      {/* ============================================================== */}
      {/* MOBILE DRAWER WITH ANIMATEPRESENCE                             */}
      {/* ============================================================== */}
      <AnimatePresence>
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-brand-navy/60 backdrop-blur-xs"
              onClick={() => setMobileSidebarOpen(false)}
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 250 }}
              className="fixed inset-y-0 left-0 w-72 bg-brand-navy text-white flex flex-col shadow-2xl z-10 h-full max-h-screen"
            >
              {/* Header */}
              <div className="h-16 px-5 flex items-center justify-between border-b border-white/10 shrink-0">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/images/logo-transparent.webp"
                    alt="MRH Logo"
                    className="w-8 h-8 object-contain bg-white/10 rounded-lg p-0.5 border border-white/10"
                  />
                  <span className="font-extrabold text-sm tracking-tight text-white">Mobile Repairing House</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(false)}
                  className="p-1.5 rounded-lg text-white/70 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* User info in mobile */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => {
                  setMobileSidebarOpen(false);
                  setAccountModalOpen(true);
                }}
                className="px-5 py-3 bg-brand-navy-dark border-b border-white/5 flex items-center justify-between shrink-0 cursor-pointer"
              >
                <div className="flex items-center gap-2.5 truncate">
                  <div className="w-7 h-7 rounded-lg bg-brand-navy-light flex items-center justify-center text-xs font-bold text-brand-orange border border-brand-orange/40 shrink-0">
                    {currentUser?.displayName?.[0] || 'D'}
                  </div>
                  <div className="truncate">
                    <div className="text-xs font-bold text-white truncate">{currentUser?.displayName || 'Debasish'}</div>
                    <div className="text-[10px] text-brand-orange-light capitalize font-medium">{currentUser?.role || 'Owner'}</div>
                  </div>
                </div>
                <KeyRound className="w-3.5 h-3.5 text-white/40 shrink-0" />
              </div>

              {/* Scrollable Nav List */}
              <nav className="flex-1 px-3 py-3 space-y-4 overflow-y-auto overscroll-contain">
                {navSections.map((section) => {
                  const visibleItems = section.items.filter(filterItem);
                  if (visibleItems.length === 0) return null;

                  return (
                    <div key={section.title} className="space-y-1">
                      <div className="px-3 text-[10px] font-bold text-white/40 uppercase tracking-wider mb-1">
                        {section.title}
                      </div>
                      {visibleItems.map((item) => {
                        const active = isNavActive(item.path, item.exact);
                        const Icon = item.icon;

                        return (
                          <Link
                            key={item.path}
                            to={item.path}
                            onClick={() => setMobileSidebarOpen(false)}
                            className={cn(
                              'flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all',
                              active
                                ? 'bg-brand-orange text-white font-bold shadow-glow-orange'
                                : item.highlight
                                ? 'text-brand-orange hover:bg-white/10 font-bold bg-white/5'
                                : 'text-white/80 hover:bg-white/10 hover:text-white'
                            )}
                          >
                            <div className="flex items-center gap-3">
                              <Icon className="w-4 h-4 shrink-0" />
                              <span>{item.label}</span>
                            </div>
                            {item.badge && !active && (
                              <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-brand-orange/20 text-brand-orange-light">
                                {item.badge}
                              </span>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  );
                })}
              </nav>

              {/* Mobile Footer */}
              <div className="p-4 border-t border-white/10 space-y-2 shrink-0 bg-brand-navy-dark/40">
                <Link
                  to="/"
                  target="_blank"
                  onClick={() => setMobileSidebarOpen(false)}
                  className="flex items-center justify-between px-3 py-2 rounded-xl text-xs text-white/70 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <ExternalLink className="w-3.5 h-3.5 text-brand-orange-light" />
                    <span>View Public Website</span>
                  </span>
                  <ChevronRight className="w-3 h-3 text-white/40" />
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs bg-rose-600/20 text-rose-300 hover:bg-rose-600 hover:text-white font-medium transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Staff Account & Change Password Modal */}
      <Modal
        isOpen={accountModalOpen}
        onClose={() => {
          setAccountModalOpen(false);
          setPassError('');
          setPassSuccess('');
          setCurrentPass('');
          setNewPass('');
          setConfirmPass('');
        }}
        title="My Staff Account & Security"
        description="View your workshop staff credentials and update your account password."
      >
        <div className="space-y-5 text-xs">
          {/* Profile Overview */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-brand-navy">
                {currentUser?.displayName}
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                  currentUser?.role === 'owner'
                    ? 'bg-brand-orange-light text-brand-orange border border-brand-orange/30'
                    : currentUser?.role === 'manager'
                    ? 'bg-purple-100 text-purple-800 border border-purple-200'
                    : 'bg-blue-100 text-blue-800 border border-blue-200'
                }`}
              >
                {currentUser?.role || 'Staff'}
              </span>
            </div>
            <div className="text-slate-600 space-y-1">
              <div>Email: <strong className="text-brand-navy">{currentUser?.email}</strong></div>
              {currentUser?.phone && <div>Phone: <strong className="text-brand-navy">{currentUser?.phone}</strong></div>}
              <div>Workshop: <strong className="text-brand-navy">Dunlop, Kolkata</strong></div>
            </div>
          </div>

          {/* Change Password Form */}
          <form onSubmit={handlePasswordSubmit} className="space-y-3.5 border-t border-slate-100 pt-4">
            <h3 className="font-bold text-brand-navy uppercase text-[11px] tracking-wider flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-brand-orange" />
              <span>Change Account Password</span>
            </h3>

            {passSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{passSuccess}</span>
              </div>
            )}

            {passError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{passError}</span>
              </div>
            )}

            <Input
              label="Current Password"
              type="password"
              placeholder="Enter current password (if set)"
              value={currentPass}
              onChange={(e) => setCurrentPass(e.target.value)}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="New Password *"
                type="password"
                required
                placeholder="At least 4 characters"
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
              />

              <Input
                label="Confirm New Password *"
                type="password"
                required
                placeholder="Re-type new password"
                value={confirmPass}
                onChange={(e) => setConfirmPass(e.target.value)}
              />
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAccountModalOpen(false)}
              >
                Close
              </Button>
              <Button
                type="submit"
                variant="primary"
                isLoading={savingPass}
              >
                Update Password
              </Button>
            </div>
          </form>
        </div>
      </Modal>

      {/* Global Command Palette (Ctrl+K) */}
      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        onOpenPinModal={() => setStaffPinModalOpen(true)}
      />

      {/* Quick Staff PIN Switcher Modal */}
      <StaffPinModal
        isOpen={staffPinModalOpen}
        onClose={() => setStaffPinModalOpen(false)}
      />
    </div>
  );
};
