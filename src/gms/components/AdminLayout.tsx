import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { MOTION_IDS, SPRING } from '@/animations/motionConfig';
import { RolePageFrame } from '@/animations/MotionPrimitives';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  Fingerprint,
  CreditCard,
  IndianRupee,
  Receipt,
  Wallet,
  Dumbbell,
  Package,
  Wrench,
  MessageCircle,
  Cake,
  ClipboardCheck,
  BarChart3,
  History,
  User,
  Settings,
  LogOut,
  Menu,
  X,
  Bell,
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
  MapPin,
  ShieldCheck,
  CheckCheck,
} from 'lucide-react';
import lionMark from '@/assets/images/lmf-lion-mark.png';
import { useAuth } from '../AuthContext';
import { useGms } from '../GmsContext';
import { useBranchScope } from '../hooks/useBranchScope';
import { formatDateDMY } from '../utils';

interface NavGroup {
  label: string;
  items: { label: string; to: string; icon: typeof LayoutDashboard; badgeKey?: 'approvals' }[];
}

const ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [{ label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'Gym Operations',
    items: [
      { label: 'Members', to: '/admin/members', icon: Users },
      { label: 'Trainers', to: '/admin/trainers', icon: UserCheck },
      { label: 'Trainer Workload', to: '/admin/workload', icon: BarChart3 },
      { label: 'Attendance', to: '/admin/attendance', icon: Fingerprint },
      { label: 'Memberships', to: '/admin/memberships', icon: CreditCard },
    ],
  },
  {
    label: 'Finance',
    items: [
      { label: 'Payments', to: '/admin/payments', icon: IndianRupee },
      { label: 'Expenses', to: '/admin/expenses', icon: Receipt },
      { label: 'Trainer Salaries', to: '/admin/salaries', icon: Wallet },
    ],
  },
  {
    label: 'Assets',
    items: [
      { label: 'Equipment', to: '/admin/equipment', icon: Dumbbell },
      { label: 'Products', to: '/admin/products', icon: Package },
      { label: 'Maintenance', to: '/admin/maintenance', icon: Wrench },
    ],
  },
  {
    label: 'Communication',
    items: [
      { label: 'WhatsApp', to: '/admin/whatsapp', icon: MessageCircle },
      { label: 'Birthdays', to: '/admin/birthdays', icon: Cake },
    ],
  },
  {
    label: 'Management',
    items: [
      { label: 'Daily Closing', to: '/admin/daily-closing', icon: ClipboardCheck },
      { label: 'Approvals', to: '/admin/approvals', icon: ShieldCheck, badgeKey: 'approvals' },
      { label: 'Reports', to: '/admin/reports', icon: BarChart3 },
      { label: 'Activity Logs', to: '/admin/activity-logs', icon: History },
    ],
  },
  {
    label: 'Account',
    items: [
      { label: 'My Profile', to: '/admin/profile', icon: User },
      { label: 'Settings', to: '/admin/settings', icon: Settings },
    ],
  },
];

export function AdminLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const { db, markNotificationRead } = useGms();
  const { lockedBranchId } = useBranchScope();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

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

  const branch = db.branches.find((b) => b.id === lockedBranchId);
  const pendingApprovals = (db.approvalRequests ?? []).filter(
    (r) => r.branchId === lockedBranchId && r.status === 'Pending'
  ).length;

  // Notifications scoped strictly to Vice Admin + their assigned branch
  const adminNotifications = db.notifications.filter(
    (n) =>
      (n.roleScope === 'admin' || n.roleScope === 'all') &&
      (!n.branchId || n.branchId === lockedBranchId)
  );
  const unreadCount = adminNotifications.filter((n) => !n.read).length;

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

  const renderSidebar = (isMobile: boolean) => {
    const mini = !isMobile && collapsed;
    return (
      <div className="h-full bg-[#111113] border-r border-white/[0.07] flex flex-col">
        {/* Brand Header */}
        <div
          className={`h-[78px] border-b border-white/[0.07] flex items-center shrink-0 ${
            mini ? 'justify-center px-2' : 'justify-between px-5'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <img src={lionMark} alt="LMF" className="h-9 w-9 object-contain shrink-0" />
            {!mini && (
              <div className="leading-none min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-sans text-[19px] font-extrabold tracking-[0.06em] text-white">
                    L<span className="text-[#E32636]">M</span>F
                  </span>
                  <span className="px-2 py-0.5 rounded bg-white/[0.07] border border-white/[0.1] text-[10px] font-bold uppercase tracking-[0.14em] text-[#D4D4D8]">
                    Branch
                  </span>
                </div>
                <div className="text-[12px] text-[#8E8E93] mt-1 truncate">
                  {branch?.name ?? 'Vice Admin'} Console
                </div>
              </div>
            )}
          </div>
          {isMobile && (
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="h-9 w-9 rounded-lg border border-white/10 flex items-center justify-center text-[#A0A0A0] hover:text-white cursor-pointer"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          )}
        </div>

        {/* Grouped Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {ADMIN_NAV_GROUPS.map((group) => (
            <div key={group.label} className="space-y-1">
              {!mini && (
                <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.13em] text-[#6E6E77]">
                  {group.label}
                </div>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  location.pathname === item.to ||
                  (item.to === '/admin/members' && location.pathname.startsWith('/admin/members/')) ||
                  (item.to === '/admin/trainers' && location.pathname.startsWith('/admin/trainers/'));
                const badge = item.badgeKey === 'approvals' ? pendingApprovals : 0;

                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    title={mini ? item.label : undefined}
                    className={`group relative flex items-center rounded-xl transition-all duration-150 ${
                      mini ? 'justify-center h-11 w-11 mx-auto' : 'justify-between px-3.5 h-11 gap-3'
                    } ${
                      active
                        ? 'bg-[#E32636]/12 text-white border border-[#E32636]/30'
                        : 'text-[#A6A6AE] hover:text-white hover:bg-white/[0.045] border border-transparent'
                    }`}
                  >
                    {active && !mini && (
                      <motion.span
                        layoutId={MOTION_IDS.ADMIN_SIDEBAR_ACTIVE}
                        transition={SPRING.SIDEBAR_PILL}
                        aria-hidden="true"
                        className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r bg-[#E32636]"
                      />
                    )}
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={`h-[19px] w-[19px] shrink-0 transition-colors ${
                          active ? 'text-[#E32636]' : 'text-[#8E8E93] group-hover:text-white'
                        }`}
                      />
                      {!mini && (
                        <span className="text-[14.5px] font-medium truncate">{item.label}</span>
                      )}
                    </span>
                    {!mini && badge > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-[#E32636]/20 border border-[#E32636]/40 text-[11px] font-bold text-[#ff6b78] tabular-nums">
                        {badge}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Bottom Footer Controls */}
        <div className="p-3 border-t border-white/[0.07] space-y-2 shrink-0">
          {!isMobile && (
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className={`w-full h-10 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.07] flex items-center text-[13.5px] text-[#A0A0A0] hover:text-white transition-colors cursor-pointer ${
                mini ? 'justify-center' : 'px-3.5 gap-2.5'
              }`}
            >
              {mini ? (
                <PanelLeftOpen className="h-4.5 w-4.5" />
              ) : (
                <>
                  <PanelLeftClose className="h-4.5 w-4.5" />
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
                {user?.avatarInitials ?? 'VA'}
              </div>
              {!mini && (
                <div className="min-w-0 leading-tight">
                  <div className="text-[14px] font-semibold text-white truncate">
                    {user?.name ?? 'Vice Admin'}
                  </div>
                  <div className="text-[12px] text-[#8E8E93] flex items-center gap-1 mt-0.5 truncate">
                    <MapPin className="h-3.5 w-3.5 text-[#E32636] shrink-0" />
                    {branch?.name ?? 'Assigned Branch'}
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
      {/* Desktop Fixed Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 fixed inset-y-0 left-0 z-30 transition-[width] duration-200 ${
          collapsed ? 'w-[80px]' : 'w-[284px]'
        }`}
      >
        {renderSidebar(false)}
      </aside>

      {/* Mobile Drawer */}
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
              {renderSidebar(true)}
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
        {/* Top Bar */}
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
              <div className="text-[16px] sm:text-[18px] font-semibold text-white truncate flex items-center gap-2.5">
                <span className="sm:hidden">{branch?.name ?? 'Branch'}</span>
                <span className="hidden sm:inline">{branch?.name ?? 'Branch'} Operations</span>
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-500/25 text-[11.5px] font-semibold text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Open · 5 AM – 10 PM
                </span>
              </div>
              <div className="text-[13px] text-[#8E8E93] hidden sm:flex items-center gap-2 truncate mt-0.5">
                <span>{todayFormatted}</span>
                <span className="text-white/25">•</span>
                <span className="truncate">{branch?.address}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/explore"
              className="hidden md:inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.09] text-[14px] font-medium text-[#D4D4D8] hover:text-white transition-colors"
            >
              <ExternalLink className="h-4 w-4" />
              Website
            </Link>

            {/* Notification Centre (includes Owner approval updates) */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className="relative h-10 w-10 rounded-xl border border-white/[0.1] bg-[#161618] hover:bg-white/[0.09] flex items-center justify-center text-[#D4D4D8] hover:text-white transition-colors cursor-pointer"
              >
                <Bell className="h-4.5 w-4.5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-5 min-w-[20px] px-1 rounded-full bg-[#E32636] text-[11px] font-bold text-white flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-[340px] max-w-[90vw] rounded-2xl bg-[#18181B] border border-white/[0.12] shadow-[0_24px_70px_-16px_rgba(0,0,0,0.95)] overflow-hidden z-40">
                  <div className="px-4 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
                    <span className="text-[14px] font-semibold text-white">Branch Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          adminNotifications
                            .filter((n) => !n.read)
                            .forEach((n) => markNotificationRead(n.id))
                        }
                        className="text-[12px] font-medium text-[#E32636] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-[340px] overflow-y-auto divide-y divide-white/[0.06]">
                    {adminNotifications.length === 0 ? (
                      <div className="p-6 text-center text-[13.5px] text-[#8E8E93]">
                        No notifications for {branch?.name ?? 'your branch'}.
                      </div>
                    ) : (
                      adminNotifications.slice(0, 8).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => markNotificationRead(n.id)}
                          className={`w-full text-left p-4 transition-colors cursor-pointer ${
                            n.read ? 'hover:bg-white/[0.03]' : 'bg-[#E32636]/[0.06] hover:bg-[#E32636]/[0.1]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-[13.5px] font-semibold text-white">{n.title}</span>
                            {!n.read && <span className="h-2 w-2 rounded-full bg-[#E32636] mt-1.5 shrink-0" />}
                          </div>
                          <p className="text-[12.5px] text-[#A0A0A0] mt-1 leading-snug">{n.body}</p>
                          <div className="text-[11px] text-[#6E6E77] mt-1.5">{formatDateDMY(n.date)}</div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="h-10 pl-2 pr-3 rounded-xl border border-white/[0.1] bg-[#161618] hover:bg-white/[0.08] flex items-center gap-2.5 cursor-pointer transition-colors"
              >
                <span className="h-7 w-7 rounded-lg bg-[#E32636] text-[11px] font-bold text-white flex items-center justify-center">
                  {user?.avatarInitials ?? 'VA'}
                </span>
                <span className="hidden sm:inline text-[14px] font-medium text-white">
                  {user?.name?.split(' ')[0] ?? 'Admin'}
                </span>
                <ChevronDown className="h-4 w-4 text-[#8E8E93]" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-[#18181B] border border-white/[0.12] shadow-2xl overflow-hidden py-1.5 z-40">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/admin/profile');
                    }}
                    className="w-full px-4 py-2.5 text-left text-[14px] text-[#E4E4E7] hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer"
                  >
                    <User className="h-4 w-4 text-[#8E8E93]" /> My Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/admin/settings');
                    }}
                    className="w-full px-4 py-2.5 text-left text-[14px] text-[#E4E4E7] hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer"
                  >
                    <Settings className="h-4 w-4 text-[#8E8E93]" /> Preferences
                  </button>
                  <div className="my-1 border-t border-white/[0.07]" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full px-4 py-2.5 text-left text-[14px] text-[#ff6b78] hover:bg-[#E32636]/12 flex items-center gap-2.5 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Full-width workspace */}
        <main className="flex-1 w-full p-4 sm:p-6 lg:p-8">
          <RolePageFrame role="admin" routeKey={location.pathname}>
            {children}
          </RolePageFrame>
        </main>
      </div>
    </div>
  );
}
