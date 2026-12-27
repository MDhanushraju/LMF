import { useEffect, useState } from 'react';
import { useNavigate, Link, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Lock, Mail, ArrowRight, ShieldCheck, ArrowLeft } from 'lucide-react';
import lionMark from '@/assets/images/lmf-lion-mark.png';
import { ROLE_HOME, useAuth } from '@/gms/AuthContext';
import type { UserRole } from '@/gms/types';
import { loginFocusPanel, validationReveal, SPRING } from '@/animations/motionConfig';

const DEMO_ACCOUNTS: {
  role: UserRole;
  title: string;
  email: string;
  password: string;
  scope: string;
  phase: string;
}[] = [
  {
    role: 'owner',
    title: 'Owner / Main Admin',
    email: 'owner@lmfgym.com',
    password: 'Owner@123',
    scope: 'Full access · Both branches',
    phase: 'Phase 1 Live',
  },
  {
    role: 'admin',
    title: 'Vice Admin',
    email: 'admin@lmfgym.com',
    password: 'Admin@123',
    scope: 'Kammanahalli branch only',
    phase: 'Phase 2 Next',
  },
  {
    role: 'trainer',
    title: 'Trainer',
    email: 'trainer@lmfgym.com',
    password: 'Trainer@123',
    scope: 'Assigned members only',
    phase: 'Phase 3 Next',
  },
  {
    role: 'member',
    title: 'Member',
    email: 'member@lmfgym.com',
    password: 'Member@123',
    scope: 'Personal dashboard only',
    phase: 'Phase 4 Next',
  },
];

export function Login() {
  const { user, login, sessionExpired, clearSessionExpired } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const wasExpired = Boolean(
    sessionExpired || (location.state as { sessionExpired?: boolean } | null)?.sessionExpired
  );
  const [email, setEmail] = useState('owner@lmfgym.com');
  const [password, setPassword] = useState('Owner@123');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (sessionExpired) clearSessionExpired();
  }, [sessionExpired, clearSessionExpired]);

  if (user) {
    return <Navigate to={ROLE_HOME[user.role]} replace />;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = login(email, password);
    if (!res.ok || !res.role) {
      setError(res.error ?? 'Unable to sign in.');
      return;
    }
    navigate(ROLE_HOME[res.role]);
  };

  return (
    <div className="min-h-screen w-full bg-[#0B0B0C] text-white flex flex-col lg:flex-row">
      {/* Left Brand Panel */}
      <div className="lg:w-1/2 bg-[#171717] border-b lg:border-b-0 lg:border-r border-white/10 p-8 sm:p-12 lg:p-16 flex flex-col justify-between gap-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <img src={lionMark} alt="LMF" className="h-11 w-11 object-contain" />
            <div>
              <div className="font-display text-3xl font-bold tracking-[0.14em] text-white leading-none">
                L<span className="text-[#E32636]">M</span>F
              </div>
              <div className="text-[10px] uppercase tracking-[0.24em] text-[#A0A0A0] mt-1">
                Gym Management System
              </div>
            </div>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#A0A0A0] hover:text-white transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Website
          </Link>
        </div>

        <div className="space-y-6 max-w-lg">
          <div className="inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.24em] text-[#E32636]">
            <ShieldCheck className="h-4 w-4" />
            Centralized Multi-Branch Platform
          </div>
          <h1 className="font-display text-5xl sm:text-6xl font-extrabold uppercase leading-[0.9] text-white">
            One Platform.
            <br />
            Two <span className="text-[#E32636]">Branches.</span>
            <br />
            Four Roles.
          </h1>
          <p className="text-base text-[#B5B5B5] leading-relaxed">
            Unified command console for Kammanahalli &amp; HRBR Layout — clean demonstration
            dataset persisted locally, ready for real multi-branch gym data.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.role}
              type="button"
              onClick={() => {
                setEmail(acc.email);
                setPassword(acc.password);
                setError(null);
              }}
              className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                email === acc.email
                  ? 'bg-[#202020] border-[#E32636]'
                  : 'bg-[#0B0B0C] border-white/10 hover:border-white/30'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-bold uppercase tracking-[0.12em] text-white">
                  {acc.title}
                </span>
                <span
                  className={`text-[9px] font-bold uppercase tracking-[0.14em] px-1.5 py-0.5 rounded ${
                    acc.role === 'owner'
                      ? 'bg-[#E32636]/20 text-[#ff5b69]'
                      : 'bg-white/10 text-[#A0A0A0]'
                  }`}
                >
                  {acc.phase}
                </span>
              </div>
              <div className="text-xs text-[#A0A0A0] truncate">{acc.email}</div>
              <div className="text-[11px] text-white/55 mt-0.5">{acc.scope}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Right Sign-In Form — Calm Focus Reveal */}
      <div className="lg:w-1/2 p-8 sm:p-12 lg:p-16 flex items-center justify-center">
        <motion.form
          variants={loginFocusPanel}
          initial="hidden"
          animate="visible"
          onSubmit={handleSubmit}
          className="w-full max-w-md bg-[#202020] border border-white/10 rounded-2xl p-8 sm:p-10 space-y-6 shadow-2xl"
        >
          <div>
            <h2 className="font-display text-4xl font-bold uppercase text-white leading-none">
              Portal Sign In
            </h2>
            <p className="mt-2 text-sm text-[#A0A0A0]">
              Demo authentication only — click any role card on the left to autofill.
            </p>
          </div>

          <AnimatePresence>
            {wasExpired && !error && (
              <motion.div
                key="expired"
                variants={validationReveal}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="p-3.5 rounded-lg bg-amber-500/12 border border-amber-500/35 text-sm text-amber-300"
              >
                Your session has expired. Please sign in again to continue.
              </motion.div>
            )}

            {error && (
              <motion.div
                key="error"
                variants={validationReveal}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="p-3.5 rounded-lg bg-[#E32636]/15 border border-[#E32636]/40 text-sm text-[#ff7380]"
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="space-y-2">
            <label htmlFor="login-email" className="block text-xs font-bold uppercase tracking-[0.14em] text-[#D4D4D4]">
              Email Address
            </label>
            <div className="relative">
              <Mail className="h-4 w-4 text-[#A0A0A0] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-12 bg-[#0B0B0C] border border-white/15 focus:border-[#E32636] rounded-lg pl-11 pr-4 text-sm text-white outline-none transition-colors"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="login-password" className="block text-xs font-bold uppercase tracking-[0.14em] text-[#D4D4D4]">
              Password
            </label>
            <div className="relative">
              <Lock className="h-4 w-4 text-[#A0A0A0] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-12 bg-[#0B0B0C] border border-white/15 focus:border-[#E32636] rounded-lg pl-11 pr-4 text-sm text-white outline-none transition-colors"
              />
            </div>
          </div>

          <motion.button
            type="submit"
            whileTap={{ scale: 0.985 }}
            transition={SPRING.BUTTON_TAP}
            className="w-full h-12 bg-[#E32636] hover:bg-[#cf1e2d] text-white rounded-lg text-xs font-bold uppercase tracking-[0.2em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            Sign In to Dashboard
            <ArrowRight className="h-4 w-4" />
          </motion.button>

          <p className="text-[11px] text-center text-[#A0A0A0]">
            Demonstration credentials only · Stored in localStorage
          </p>
        </motion.form>
      </div>
    </div>
  );
}
