import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  Building2,
  Users,
  UserCheck,
  CreditCard,
  Fingerprint,
  IndianRupee,
  Receipt,
  Wallet,
  Dumbbell,
  Package,
  Wrench,
  MessageCircle,
  Cake,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  Bell,
  RotateCcw,
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
  ShieldCheck,
} from 'lucide-react';
import lionMark from '@/assets/images/lmf-lion-mark.png';
import { useAuth } from '../AuthContext';
import { useGms } from '../GmsContext';

interface NavGroup {
  label: string;
  items: { label: string; to: string; icon: typeof LayoutDashboard }[];
}

const OWNER_NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard', to: '/owner/dashboard', icon: LayoutDashboard },
      { label: 'Reports & Analytics', to: '/owner/reports', icon: BarChart3 },
    ],
  },
  {
    label: 'Operations',
    items: [
      { label: 'Branch Management', to: '/owner/branches', icon: Building2 },
      { label: 'Member Management', to: '/owner/members', icon: Users },
      { label: 'Trainer Management', to: '/owner/trainers', icon: UserCheck },
      { label: 'Membership Plans', to: '/owner/plans', icon: CreditCard },
      { label: 'Attendance', to: '/owner/attendance', icon: Fingerprint },
    ],
  },
  {
    label: 'Finance',
    items: [
      { label: 'Payments & Revenue', to: '/owner/payments', icon: IndianRupee },
      { label: 'Expenses', to: '/owner/expenses', icon: Receipt },
      { label: 'Trainer Salaries', to: '/owner/salaries', icon: Wallet },
    ],
  },
  {
    label: 'Facility',
    items: [
      { label: 'Equipment', to: '/owner/equipment', icon: Dumbbell },
      { label: 'Products & Services', to: '/owner/products', icon: Package },
      { label: 'Maintenance', to: '/owner/maintenance', icon: Wrench },
    ],
  },
  {
    label: 'Engagement',
    items: [
      { label: 'WhatsApp Desk', to: '/owner/whatsapp', icon: MessageCircle },
      { label: 'Birthday Reminders', to: '/owner/birthdays', icon: Cake },
    ],
  },
  {
    label: 'System',
    items: [
      { label: 'Approvals & Closings', to: '/owner/approvals', icon: ShieldCheck },
      { label: 'Settings', to: '/owner/settings', icon: Settings },
    ],
  },
];

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export function OwnerLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const { db, resetDemoData } = useGms();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  const notifRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const unreadAlerts = db.notifications.filter(
    (n) => !n.read && !dismissedIds.includes(n.id)
  );
  const firstName = (user?.name ?? 'Owner').split(' ')[0];
  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const renderSidebarContent = (isMobile = false) => {
    const mini = !isMobile && collapsed;
    return (
      <div className="flex flex-col h-full bg-[#111113] border-r border-white/[0.07] select-none">
        {/* Brand Header */}
        <div
          className={`h-[78px] border-b border-white/[0.07] flex items-center shrink-0 ${
            mini ? 'justify-center px-2' : 'justify-between px-5'
          }`}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="h-11 w-11 rounded-xl bg-[#1C1C1E] border border-white/[0.1] flex items-center justify-center shrink-0 shadow-sm">
              <img src={lionMark} alt="LMF" className="h-7 w-7 object-contain" />
            </div>
            {!mini && (
              <div className="min-w-0 leading-tight">
                <div className="text-[19px] font-bold tracking-[-0.02em] text-white flex items-center gap-2">
                  <span>
                    L<span className="text-[#E32636]">M</span>F
                  </span>
                  <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] px-1.5 py-0.5 rounded bg-white/[0.07] text-[#B4B4BC] border border-white/[0.08]">
                    Cloud
                  </span>
                </div>
                <div className="text-[12px] text-[#8E8E93] truncate mt-0.5">Owner Console</div>
              </div>
            )}
          </div>
          {isMobile && (
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="h-9 w-9 rounded-lg border border-white/[0.12] flex items-center justify-center text-[#A0A0A0] hover:text-white cursor-pointer"
              aria-label="Close sidebar"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          )}
        </div>

        {/* Grouped Navigation */}
        <nav
          aria-label="Owner Navigation"
          className="flex-1 overflow-y-auto px-3 py-4 space-y-5"
        >
          {OWNER_NAV_GROUPS.map((group) => (
            <div key={group.label}>
              {!mini && (
                <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.13em] text-[#6E6E77]">
                  {group.label}
                </div>
              )}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      title={mini ? item.label : undefined}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `relative group flex items-center rounded-xl text-[15px] font-medium transition-all whitespace-nowrap ${
                          mini ? 'justify-center h-11 w-full' : 'gap-3 px-3.5 py-2.5'
                        } ${
                          isActive
                            ? 'bg-[#E32636]/[0.12] text-white border border-[#E32636]/25'
                            : 'text-[#A0A0A8] hover:bg-white/[0.045] hover:text-white border border-transparent'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <motion.span
                              layoutId={isMobile ? 'sidebar-pill-mob' : 'sidebar-pill-desk'}
                              transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                              className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-[#E32636]"
                            />
                          )}
                          <Icon
                            className={`h-[19px] w-[19px] shrink-0 transition-colors ${
                              isActive
                                ? 'text-[#E32636]'
                                : 'text-[#80808A] group-hover:text-white'
                            }`}
                          />
                          {!mini && <span className="truncate">{item.label}</span>}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom User Strip + Collapse */}
        <div className="p-3 border-t border-white/[0.07] space-y-2 shrink-0 bg-[#0E0E10]">
          {!isMobile && (
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className={`w-full flex items-center rounded-xl px-3 py-2 text-[13.5px] font-medium text-[#8E8E93] hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer ${
                mini ? 'justify-center' : 'gap-2.5'
              }`}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-[18px] w-[18px] shrink-0" />
              ) : (
                <>
                  <PanelLeftClose className="h-[18px] w-[18px] shrink-0" />
                  <span>Collapse Sidebar</span>
                </>
              )}
            </button>
          )}

          <div
            className={`flex items-center rounded-xl bg-[#18181B] border border-white/[0.08] p-2.5 ${
              mini ? 'justify-center' : 'justify-between gap-2.5'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-[#E32636] to-[#9E1622] flex items-center justify-center text-[12px] font-bold text-white shrink-0">
                {user?.avatarInitials ?? 'AK'}
              </div>
              {!mini && (
                <div className="min-w-0 leading-tight">
                  <div className="text-[14px] font-semibold text-white truncate">
                    {user?.name?.replace(' (Owner)', '') ?? 'Owner'}
                  </div>
                  <div className="text-[12px] text-[#8E8E93] flex items-center gap-1 mt-0.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#E32636]" /> Main Admin
                  </div>
                </div>
              )}
            </div>
            {!mini && (
              <button
                type="button"
                onClick={handleLogout}
                title="Logout"
                aria-label="Logout"
                className="h-8 w-8 rounded-lg flex items-center justify-center text-[#8E8E93] hover:text-[#ff6b78] hover:bg-[#E32636]/12 transition-colors cursor-pointer shrink-0"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="gms-console min-h-screen w-full text-white flex overflow-x-clip">
      {/* Desktop Fixed Collapsible Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 fixed inset-y-0 left-0 z-30 transition-[width] duration-200 ${
          collapsed ? 'w-[80px]' : 'w-[284px]'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 lg:hidden bg-black/75 backdrop-blur-xs flex"
            onClick={() => setSidebarOpen(false)}
          >
            <motion.div
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="w-[292px] max-w-[86vw] h-full"
              onClick={(e) => e.stopPropagation()}
            >
              {renderSidebarContent(true)}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Shell */}
      <div
        className={`flex-1 min-w-0 flex flex-col min-h-screen transition-[padding-left] duration-200 ${
          collapsed ? 'lg:pl-[80px]' : 'lg:pl-[284px]'
        }`}
      >
        {/* Executive Top Navbar */}
        <header className="sticky top-0 z-20 h-[78px] bg-[#0B0B0C]/92 backdrop-blur-md border-b border-white/[0.07] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden h-10 w-10 rounded-xl border border-white/[0.12] bg-[#161618] flex items-center justify-center text-white cursor-pointer shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="text-[16px] sm:text-[18px] font-semibold text-white truncate">
                <span className="sm:hidden">LMF Console</span>
                <span className="hidden sm:inline">
                  {getGreeting()}, {firstName}
                </span>
              </div>
              <div className="text-[13px] text-[#8E8E93] hidden sm:flex items-center gap-2.5 truncate mt-0.5">
                <span>{todayFormatted}</span>
                <span className="text-white/25">•</span>
                <span>Kammanahalli &amp; HRBR Layout</span>
                <span className="text-white/25">•</span>
                <span className="text-emerald-400 inline-flex items-center gap-1.5 font-medium">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  {db.members.length} {db.members.length === 1 ? 'Member' : 'Members'} · Demo
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Public Site quick button */}
            <Link
              to="/explore"
              className="hidden md:inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.09] text-[14px] font-medium text-[#D4D4D8] hover:text-white transition-colors"
            >
              <ExternalLink className="h-4 w-4" />
              Website
            </Link>

            {/* Notification Centre */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                aria-label="Alerts"
                className="relative h-10 w-10 rounded-xl bg-[#161618] border border-white/[0.1] hover:border-white/[0.22] flex items-center justify-center text-[#E4E4E7] hover:text-white transition-colors cursor-pointer"
              >
                <Bell className="h-[19px] w-[19px]" />
                {unreadAlerts.length > 0 && (
                  <span className="absolute -top-1 -right-1 h-5 min-w-[20px] px-1 rounded-full bg-[#E32636] text-[11px] font-bold text-white flex items-center justify-center ring-2 ring-[#0B0B0C]">
                    {unreadAlerts.length}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 mt-2.5 w-[350px] max-w-[90vw] rounded-2xl bg-[#18181B] border border-white/[0.12] shadow-[0_24px_60px_-16px_rgba(0,0,0,0.92)] overflow-hidden z-40"
                  >
                    <div className="px-4 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
                      <span className="text-[15px] font-semibold text-white">Notifications</span>
                      {unreadAlerts.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setDismissedIds(db.notifications.map((n) => n.id))}
                          className="text-[12.5px] font-medium text-[#E32636] hover:underline cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-[320px] overflow-y-auto divide-y divide-white/[0.06]">
                      {db.notifications.map((n) => (
                        <div key={n.id} className="px-4 py-3.5 hover:bg-white/[0.03]">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[14px] font-semibold text-white">{n.title}</span>
                            {!n.read && !dismissedIds.includes(n.id) && (
                              <span className="h-2 w-2 rounded-full bg-[#E32636] shrink-0" />
                            )}
                          </div>
                          <p className="text-[13.5px] text-[#9B9BA4] mt-1 leading-snug">{n.body}</p>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Profile Menu */}
            <div ref={profileRef} className="relative pl-1">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 h-10 pl-1.5 pr-3 rounded-xl bg-[#161618] border border-white/[0.1] hover:border-white/[0.22] transition-colors cursor-pointer"
              >
                <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-[#E32636] to-[#9E1622] flex items-center justify-center text-[11.5px] font-bold text-white shrink-0">
                  {user?.avatarInitials ?? 'AK'}
                </div>
                <span className="hidden sm:inline text-[14px] font-semibold text-white">
                  {firstName}
                </span>
                <ChevronDown className="h-4 w-4 text-[#8E8E93] hidden sm:inline" />
              </button>

              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 mt-2.5 w-[250px] rounded-2xl bg-[#18181B] border border-white/[0.12] shadow-[0_24px_60px_-16px_rgba(0,0,0,0.92)] overflow-hidden z-40 p-2"
                  >
                    <div className="px-3 py-2.5 border-b border-white/[0.08] mb-1">
                      <div className="text-[14.5px] font-semibold text-white truncate">
                        {user?.name ?? 'Owner'}
                      </div>
                      <div className="text-[12.5px] text-[#8E8E93] truncate">
                        {user?.email ?? 'owner@lmfgym.com'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate('/owner/settings');
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[14px] text-[#E4E4E7] hover:bg-white/[0.06] cursor-pointer"
                    >
                      <Settings className="h-4 w-4 text-[#8E8E93]" /> Settings
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        if (window.confirm('Reset demo data back to the clean initial dataset?')) {
                          resetDemoData();
                        }
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[14px] text-[#E4E4E7] hover:bg-white/[0.06] cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4 text-[#8E8E93]" /> Reset Demo Data
                    </button>
                    <div className="my-1 border-t border-white/[0.07]" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[14px] font-semibold text-[#ff6b78] hover:bg-[#E32636]/12 cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" /> Sign Out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Active Page Canvas */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8 w-full min-w-0">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="w-full min-w-0"
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
