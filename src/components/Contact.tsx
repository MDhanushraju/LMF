import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import {
  Mail,
  Phone,
  Instagram,
  MapPin,
  Clock,
  ArrowUpRight,
  ChevronDown,
  Lock,
  User,
  LogIn,
  UserPlus,
  Eye,
  EyeOff,
} from 'lucide-react';
import { BRANCHES, BRAND_CONTACT } from '@/data/branches';
import { DepthReveal, MaskHeading, Reveal } from '@/components/MotionPrimitives';
import { Tilt3D } from '@/components/Tilt3D';
import { ROLE_HOME, useAuth } from '@/gms/AuthContext';
import type { BranchId } from '@/gms/types';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(4, 'Please enter your password.'),
});

const signupSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Please enter your full name.'),
    email: z.string().trim().email('Please enter a valid email address.'),
    phone: z
      .string()
      .trim()
      .regex(/^[+\d\s\-()]{8,16}$/, 'Please enter a valid phone number.'),
    branchId: z.enum(['BR-KMN', 'BR-HRBR']),
    password: z.string().min(6, 'Password must be at least 6 characters.'),
    confirmPassword: z.string().min(6, 'Please confirm your password.'),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

type LoginFormValues = z.infer<typeof loginSchema>;
type SignupFormValues = z.infer<typeof signupSchema>;

const DEMO_QUICK_ACCOUNTS = [
  { label: 'Owner', email: 'owner@lmfgym.com', password: 'Owner@123' },
  { label: 'Vice Admin', email: 'admin@lmfgym.com', password: 'Admin@123' },
  { label: 'Trainer', email: 'trainer@lmfgym.com', password: 'Trainer@123' },
  { label: 'Member', email: 'member@lmfgym.com', password: 'Member@123' },
];

export function Contact() {
  const { login, signup } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [showPass, setShowPass] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: 'owner@lmfgym.com', password: 'Owner@123' },
  });

  const signupForm = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { branchId: 'BR-KMN' },
  });

  const handleLogin = (data: LoginFormValues) => {
    setAuthError(null);
    const res = login(data.email, data.password);
    if (!res.ok || !res.role) {
      setAuthError(res.error ?? 'Unable to sign in.');
      return;
    }
    navigate(ROLE_HOME[res.role]);
  };

  const handleSignup = (data: SignupFormValues) => {
    setAuthError(null);
    const res = signup({
      fullName: data.fullName,
      email: data.email,
      phone: data.phone,
      password: data.password,
      branchId: data.branchId as BranchId,
    });
    if (!res.ok || !res.role) {
      setAuthError(res.error ?? 'Unable to create account.');
      return;
    }
    navigate(ROLE_HOME[res.role]);
  };

  const switchMode = (next: 'login' | 'signup') => {
    setMode(next);
    setAuthError(null);
  };

  return (
    <section
      id="contact"
      className="relative w-full scroll-mt-[96px] bg-[#0B0B0C] py-16 md:py-24 border-t border-white/10 overflow-hidden"
    >
      {/* Zero-cost CSS radial ambient light (replaces expensive blur filter) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 88% 12%, rgba(227,38,54,0.08) 0%, transparent 42%)',
        }}
      />

      <div className="relative mx-auto w-full max-w-[1680px] px-5 sm:px-8 lg:px-14 xl:px-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 xl:gap-16 items-stretch">
          {/* LEFT COLUMN — Commanding Contact Experience & Large 3D Branch Cards */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-10">
            <div className="space-y-8">
              <div>
                <Reveal y={16}>
                  <div className="flex items-center gap-4 mb-5">
                    <span className="h-[2px] w-10 bg-[#E32636]" />
                    <span className="text-[13px] font-semibold uppercase tracking-[0.26em] text-[#E32636]">
                      Contact Us
                    </span>
                  </div>
                </Reveal>
                <MaskHeading
                  as="h2"
                  className="font-display text-[clamp(3rem,5vw,4.25rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.015em] text-white"
                  lines={[
                    'Start The',
                    <>
                      <span className="text-[#E32636]">Conversation.</span>
                    </>,
                  ]}
                />
                <Reveal delay={0.12}>
                  <p className="mt-6 text-[17px] sm:text-lg lg:text-[19px] text-[#B8B8B8] leading-[1.68] max-w-xl">
                    Direct enquiries for memberships, personal coaching availability, and private
                    club walk-throughs across both locations.
                  </p>
                </Reveal>
              </div>

              {/* Large Premium Contact Rows */}
              <div className="border-y border-white/12 divide-y divide-white/10">
                <a
                  href={`mailto:${BRAND_CONTACT.email}`}
                  className="py-5 sm:py-6 flex items-center justify-between gap-5 group"
                >
                  <div className="flex items-center gap-5 min-w-0">
                    <span className="h-13 w-13 bg-[#171717] border border-white/12 group-hover:border-[#E32636] group-hover:bg-[#E32636]/12 flex items-center justify-center shrink-0 transition-colors rounded-[3px]">
                      <Mail className="h-5 w-5 text-[#E32636]" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#A0A0A0]">
                        Email
                      </div>
                      <div className="mt-1 text-[17px] sm:text-[19px] font-medium text-white truncate group-hover:text-[#E32636] transition-colors">
                        {BRAND_CONTACT.email}
                      </div>
                    </div>
                  </div>
                  <ArrowUpRight className="h-5 w-5 text-white/40 group-hover:text-[#E32636] shrink-0 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>

                <a
                  href={BRAND_CONTACT.phoneHref}
                  className="py-5 sm:py-6 flex items-center justify-between gap-5 group"
                >
                  <div className="flex items-center gap-5">
                    <span className="h-13 w-13 bg-[#171717] border border-white/12 group-hover:border-[#E32636] group-hover:bg-[#E32636]/12 flex items-center justify-center shrink-0 transition-colors rounded-[3px]">
                      <Phone className="h-5 w-5 text-[#E32636]" />
                    </span>
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#A0A0A0]">
                        Phone / Enquiries
                      </div>
                      <div className="mt-1 text-[17px] sm:text-[19px] font-medium text-white group-hover:text-[#E32636] transition-colors">
                        {BRAND_CONTACT.phoneDisplay}
                      </div>
                    </div>
                  </div>
                  <ArrowUpRight className="h-5 w-5 text-white/40 group-hover:text-[#E32636] shrink-0 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>

                <a
                  href={BRAND_CONTACT.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-5 sm:py-6 flex items-center justify-between gap-5 group"
                >
                  <div className="flex items-center gap-5">
                    <span className="h-13 w-13 bg-[#171717] border border-white/12 group-hover:border-[#E32636] group-hover:bg-[#E32636]/12 flex items-center justify-center shrink-0 transition-colors rounded-[3px]">
                      <Instagram className="h-5 w-5 text-[#E32636]" />
                    </span>
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#A0A0A0]">
                        Instagram
                      </div>
                      <div className="mt-1 text-[17px] sm:text-[19px] font-medium text-white group-hover:text-[#E32636] transition-colors">
                        {BRAND_CONTACT.instagramHandle}
                      </div>
                    </div>
                  </div>
                  <ArrowUpRight className="h-5 w-5 text-white/40 group-hover:text-[#E32636] shrink-0 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
              </div>
            </div>

            {/* Large 3D Branch Location Cards */}
            <div className="grid sm:grid-cols-2 gap-5">
              {BRANCHES.map((branch, idx) => (
                <DepthReveal key={branch.id} delay={idx * 0.08} tiltFrom={6} className="h-full">
                  <Tilt3D maxTilt={6} className="h-full">
                    <div className="h-full bg-[#171717] border border-white/12 hover:border-[#E32636]/75 p-6 sm:p-7 flex flex-col justify-between gap-5 transition-colors relative overflow-hidden">
                      <div className="absolute top-0 left-0 right-0 h-[3px] bg-[#E32636]" />
                      <div className="space-y-3" style={{ transform: 'translateZ(20px)' }}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#E32636]">
                            Club {branch.index}
                          </span>
                          <MapPin className="h-4 w-4 text-[#E32636]" />
                        </div>
                        <h3 className="font-display text-3xl font-bold uppercase text-white leading-none">
                          {branch.name}
                        </h3>
                        <p className="text-[15px] text-[#B8B8B8] leading-[1.6]">
                          {branch.address}
                        </p>
                      </div>
                      <div
                        style={{ transform: 'translateZ(16px)' }}
                        className="pt-4 border-t border-white/10 flex items-center gap-2.5 text-[13px] font-semibold uppercase tracking-[0.16em] text-white/90"
                      >
                        <Clock className="h-4 w-4 text-[#E32636]" />
                        <span>Open {branch.hours}</span>
                      </div>
                    </div>
                  </Tilt3D>
                </DepthReveal>
              ))}
            </div>
          </div>

          {/* RIGHT COLUMN — Monumental Luxury Login & Signup Panel */}
          <div className="lg:col-span-6 flex">
            <DepthReveal delay={0.1} tiltFrom={5} className="w-full flex">
              <div className="w-full bg-[#171717] border border-white/15 p-7 sm:p-10 xl:p-12 flex flex-col justify-between gap-6 shadow-[0_36px_80px_-28px_rgba(0,0,0,0.95)] relative">
                <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#E32636] via-[#E32636]/70 to-transparent" />

                <div className="flex-1 flex flex-col gap-7">
                  {/* Heading + Mode Switcher */}
                  <div className="border-b border-white/12 pb-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h3 className="font-display text-4xl sm:text-[2.7rem] font-extrabold uppercase text-white leading-none">
                        {mode === 'login' ? 'Member & Staff Login' : 'Create Account'}
                      </h3>
                      <p className="mt-1.5 text-[12px] font-semibold uppercase tracking-[0.2em] text-[#A0A0A0]">
                        {mode === 'login'
                          ? 'Access Your LMF Portal Dashboard'
                          : 'Demo Member Registration · Stored Locally'}
                      </p>
                    </div>

                    <div className="inline-flex bg-[#0B0B0C] border border-white/12 p-1 rounded-[3px]" role="tablist" aria-label="Authentication mode">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={mode === 'login'}
                        onClick={() => switchMode('login')}
                        className={`px-4 py-2 text-[12px] font-bold uppercase tracking-[0.16em] rounded-[2px] transition-colors cursor-pointer ${
                          mode === 'login'
                            ? 'bg-[#E32636] text-white'
                            : 'text-[#A0A0A0] hover:text-white'
                        }`}
                      >
                        Login
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={mode === 'signup'}
                        onClick={() => switchMode('signup')}
                        className={`px-4 py-2 text-[12px] font-bold uppercase tracking-[0.16em] rounded-[2px] transition-colors cursor-pointer ${
                          mode === 'signup'
                            ? 'bg-[#E32636] text-white'
                            : 'text-[#A0A0A0] hover:text-white'
                        }`}
                      >
                        Sign Up
                      </button>
                    </div>
                  </div>

                  {authError && (
                    <div className="p-3.5 rounded-[3px] bg-[#E32636]/15 border border-[#E32636]/45 text-[14px] text-[#ff6b78]">
                      {authError}
                    </div>
                  )}

                  {mode === 'login' ? (
                    <form
                      key="login-form"
                      onSubmit={loginForm.handleSubmit(handleLogin)}
                      noValidate
                      className="flex-1 flex flex-col justify-between gap-6"
                    >
                      <div className="space-y-6">
                        {/* Quick-fill demo role buttons */}
                        <div className="space-y-2.5">
                          <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#A0A0A0]">
                            Quick-Fill Demo Accounts
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                            {DEMO_QUICK_ACCOUNTS.map((acc) => {
                              const active =
                                loginForm.watch('email').toLowerCase() === acc.email.toLowerCase();
                              return (
                                <button
                                  key={acc.label}
                                  type="button"
                                  onClick={() => {
                                    loginForm.setValue('email', acc.email, { shouldValidate: true });
                                    loginForm.setValue('password', acc.password, { shouldValidate: true });
                                    setAuthError(null);
                                  }}
                                  className={`px-3 py-3 rounded-[3px] border text-[12px] font-bold uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                                    active
                                      ? 'bg-[#E32636]/15 border-[#E32636] text-white'
                                      : 'bg-[#0B0B0C] border-white/12 text-[#B8B8B8] hover:border-white/30 hover:text-white'
                                  }`}
                                >
                                  {acc.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="login-email"
                            className="block text-[13px] font-bold uppercase tracking-[0.18em] text-white/90 mb-2.5"
                          >
                            Email Address *
                          </label>
                          <div className="relative">
                            <Mail className="h-4.5 w-4.5 text-[#A0A0A0] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              id="login-email"
                              type="email"
                              placeholder="you@lmfgym.com"
                              {...loginForm.register('email')}
                              className="w-full h-[60px] bg-[#0B0B0C] border border-white/18 focus:border-[#E32636] pl-12 pr-5 text-[16px] sm:text-[17px] text-white placeholder:text-white/35 outline-none transition-colors rounded-[3px]"
                            />
                          </div>
                          {loginForm.formState.errors.email && (
                            <p className="mt-2 text-[14px] text-[#E32636]">
                              {loginForm.formState.errors.email.message}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="login-password"
                            className="block text-[13px] font-bold uppercase tracking-[0.18em] text-white/90 mb-2.5"
                          >
                            Password *
                          </label>
                          <div className="relative">
                            <Lock className="h-4.5 w-4.5 text-[#A0A0A0] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              id="login-password"
                              type={showPass ? 'text' : 'password'}
                              placeholder="Enter your password"
                              {...loginForm.register('password')}
                              className="w-full h-[60px] bg-[#0B0B0C] border border-white/18 focus:border-[#E32636] pl-12 pr-12 text-[16px] sm:text-[17px] text-white placeholder:text-white/35 outline-none transition-colors rounded-[3px]"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPass((s) => !s)}
                              aria-label={showPass ? 'Hide password' : 'Show password'}
                              className="absolute right-4 top-1/2 -translate-y-1/2 text-[#A0A0A0] hover:text-white cursor-pointer"
                            >
                              {showPass ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                            </button>
                          </div>
                          {loginForm.formState.errors.password && (
                            <p className="mt-2 text-[14px] text-[#E32636]">
                              {loginForm.formState.errors.password.message}
                            </p>
                          )}
                        </div>

                        {/* Role Access Overview Strip */}
                        <div className="grid sm:grid-cols-3 gap-3 pt-2">
                          {[
                            ['Multi-Branch', 'Kammanahalli & HRBR'],
                            ['Live Tracking', 'Attendance & Streaks'],
                            ['Role Dashboards', 'Owner, Admin, Coach'],
                          ].map(([k, v]) => (
                            <div key={k} className="bg-[#0B0B0C]/80 border border-white/10 p-3.5 rounded-[3px]">
                              <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E32636]">{k}</div>
                              <div className="mt-1 text-[13px] text-[#C8C8C8]">{v}</div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-4 pt-2">
                        <div style={{ perspective: '800px' }}>
                          <motion.button
                            whileHover={{ y: -2, rotateX: 6, scale: 1.01 }}
                            whileTap={{ scale: 0.99 }}
                            type="submit"
                            className="w-full h-[64px] inline-flex items-center justify-center gap-3 bg-[#E32636] hover:bg-[#cf1e2d] text-white px-8 text-[14px] font-bold uppercase tracking-[0.22em] transition-colors rounded-[3px] shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_14px_34px_-12px_rgba(227,38,54,0.75)] cursor-pointer will-change-transform"
                          >
                            <LogIn className="h-4.5 w-4.5" />
                            Sign In To Portal
                          </motion.button>
                        </div>

                        <p className="text-center text-[13.5px] text-[#A0A0A0]">
                          New to LMF?{' '}
                          <button
                            type="button"
                            onClick={() => switchMode('signup')}
                            className="text-[#E32636] font-semibold hover:text-white transition-colors cursor-pointer"
                          >
                            Create a member account
                          </button>
                        </p>
                      </div>
                    </form>
                  ) : (
                    <form
                      key="signup-form"
                      onSubmit={signupForm.handleSubmit(handleSignup)}
                      noValidate
                      className="flex-1 flex flex-col justify-between gap-6"
                    >
                      <div className="space-y-5">
                        <div className="grid sm:grid-cols-2 gap-5">
                          <div>
                            <label
                              htmlFor="signup-fullName"
                              className="block text-[13px] font-bold uppercase tracking-[0.18em] text-white/90 mb-2.5"
                            >
                              Full Name *
                            </label>
                            <div className="relative">
                              <User className="h-4.5 w-4.5 text-[#A0A0A0] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                id="signup-fullName"
                                type="text"
                                placeholder="Enter your full name"
                                {...signupForm.register('fullName')}
                                className="w-full h-[60px] bg-[#0B0B0C] border border-white/18 focus:border-[#E32636] pl-12 pr-4 text-[16px] text-white placeholder:text-white/35 outline-none transition-colors rounded-[3px]"
                              />
                            </div>
                            {signupForm.formState.errors.fullName && (
                              <p className="mt-1.5 text-[13px] text-[#E32636]">
                                {signupForm.formState.errors.fullName.message}
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="signup-phone"
                              className="block text-[13px] font-bold uppercase tracking-[0.18em] text-white/90 mb-2.5"
                            >
                              Phone Number *
                            </label>
                            <div className="relative">
                              <Phone className="h-4.5 w-4.5 text-[#A0A0A0] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                id="signup-phone"
                                type="tel"
                                placeholder="+91 98XXX XXXXX"
                                {...signupForm.register('phone')}
                                className="w-full h-[60px] bg-[#0B0B0C] border border-white/18 focus:border-[#E32636] pl-12 pr-4 text-[16px] text-white placeholder:text-white/35 outline-none transition-colors rounded-[3px]"
                              />
                            </div>
                            {signupForm.formState.errors.phone && (
                              <p className="mt-1.5 text-[13px] text-[#E32636]">
                                {signupForm.formState.errors.phone.message}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-5">
                          <div>
                            <label
                              htmlFor="signup-email"
                              className="block text-[13px] font-bold uppercase tracking-[0.18em] text-white/90 mb-2.5"
                            >
                              Email Address *
                            </label>
                            <input
                              id="signup-email"
                              type="email"
                              placeholder="name@example.com"
                              {...signupForm.register('email')}
                              className="w-full h-[60px] bg-[#0B0B0C] border border-white/18 focus:border-[#E32636] px-4 text-[16px] text-white placeholder:text-white/35 outline-none transition-colors rounded-[3px]"
                            />
                            {signupForm.formState.errors.email && (
                              <p className="mt-1.5 text-[13px] text-[#E32636]">
                                {signupForm.formState.errors.email.message}
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="signup-branch"
                              className="block text-[13px] font-bold uppercase tracking-[0.18em] text-white/90 mb-2.5"
                            >
                              Home Branch *
                            </label>
                            <div className="relative">
                              <select
                                id="signup-branch"
                                {...signupForm.register('branchId')}
                                className="w-full h-[60px] appearance-none bg-[#0B0B0C] border border-white/18 focus:border-[#E32636] pl-4 pr-11 text-[16px] text-white outline-none transition-colors rounded-[3px] cursor-pointer"
                              >
                                <option value="BR-KMN">Kammanahalli</option>
                                <option value="BR-HRBR">HRBR Layout</option>
                              </select>
                              <ChevronDown className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-[#A0A0A0]" />
                            </div>
                          </div>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-5">
                          <div>
                            <label
                              htmlFor="signup-password"
                              className="block text-[13px] font-bold uppercase tracking-[0.18em] text-white/90 mb-2.5"
                            >
                              Password *
                            </label>
                            <input
                              id="signup-password"
                              type={showPass ? 'text' : 'password'}
                              placeholder="Min. 6 characters"
                              {...signupForm.register('password')}
                              className="w-full h-[60px] bg-[#0B0B0C] border border-white/18 focus:border-[#E32636] px-4 text-[16px] text-white placeholder:text-white/35 outline-none transition-colors rounded-[3px]"
                            />
                            {signupForm.formState.errors.password && (
                              <p className="mt-1.5 text-[13px] text-[#E32636]">
                                {signupForm.formState.errors.password.message}
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="signup-confirmPassword"
                              className="block text-[13px] font-bold uppercase tracking-[0.18em] text-white/90 mb-2.5"
                            >
                              Confirm Password *
                            </label>
                            <input
                              id="signup-confirmPassword"
                              type={showPass ? 'text' : 'password'}
                              placeholder="Re-enter password"
                              {...signupForm.register('confirmPassword')}
                              className="w-full h-[60px] bg-[#0B0B0C] border border-white/18 focus:border-[#E32636] px-4 text-[16px] text-white placeholder:text-white/35 outline-none transition-colors rounded-[3px]"
                            />
                            {signupForm.formState.errors.confirmPassword && (
                              <p className="mt-1.5 text-[13px] text-[#E32636]">
                                {signupForm.formState.errors.confirmPassword.message}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Included With Every Member Account */}
                        <div className="grid sm:grid-cols-3 gap-3 pt-2">
                          {[
                            ['Attendance', 'Monthly Activity Grid'],
                            ['Payments', 'Receipts & Due Tracker'],
                            ['Coaching', 'Plans & Weight Logs'],
                          ].map(([k, v]) => (
                            <div key={k} className="bg-[#0B0B0C]/80 border border-white/10 p-3.5 rounded-[3px]">
                              <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E32636]">{k}</div>
                              <div className="mt-1 text-[13px] text-[#C8C8C8]">{v}</div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-4 pt-2">
                        <div style={{ perspective: '800px' }}>
                          <motion.button
                            whileHover={{ y: -2, rotateX: 6, scale: 1.01 }}
                            whileTap={{ scale: 0.99 }}
                            type="submit"
                            className="w-full h-[64px] inline-flex items-center justify-center gap-3 bg-[#E32636] hover:bg-[#cf1e2d] text-white px-8 text-[14px] font-bold uppercase tracking-[0.22em] transition-colors rounded-[3px] shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_14px_34px_-12px_rgba(227,38,54,0.75)] cursor-pointer will-change-transform"
                          >
                            <UserPlus className="h-4.5 w-4.5" />
                            Create Member Account
                          </motion.button>
                        </div>

                        <p className="text-center text-[13.5px] text-[#A0A0A0]">
                          Already registered?{' '}
                          <button
                            type="button"
                            onClick={() => switchMode('login')}
                            className="text-[#E32636] font-semibold hover:text-white transition-colors cursor-pointer"
                          >
                            Sign in to your account
                          </button>
                        </p>
                      </div>
                    </form>
                  )}
                </div>

                <div className="pt-4 border-t border-white/10 text-[12px] uppercase tracking-[0.16em] text-[#A0A0A0] flex flex-wrap items-center justify-between gap-2">
                  <span>Centralized LMF Demo Portal</span>
                  <span className="text-white/60">Persisted locally via localStorage</span>
                </div>
              </div>
            </DepthReveal>
          </div>
        </div>
      </div>
    </section>
  );
}
