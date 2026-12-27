import { useNavigate } from 'react-router-dom';
import { Shield, LogOut } from 'lucide-react';
import { useAuth } from '../AuthContext';

export function PhasePending({ roleLabel, phase }: { roleLabel: string; phase: string }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen w-full bg-[#0B0B0C] text-white flex items-center justify-center p-6">
      <div className="max-w-lg w-full bg-[#202020] border border-white/10 rounded-2xl p-10 text-center space-y-6">
        <div className="h-14 w-14 mx-auto rounded-xl bg-[#E32636]/15 border border-[#E32636]/40 flex items-center justify-center text-[#E32636]">
          <Shield className="h-7 w-7" />
        </div>
        <div>
          <div className="text-[13px] font-semibold uppercase tracking-[0.2em] text-[#E32636]">{phase}</div>
          <h1 className="mt-2 text-[2rem] font-bold tracking-[-0.025em] text-white">
            {roleLabel} Dashboard
          </h1>
          <p className="mt-3 text-[15.5px] text-[#A0A0A0] leading-relaxed">
            Signed in as <strong className="text-white">{user?.email}</strong>. Per your strict
            four-phase rollout, <strong className="text-white">Phase 1: Owner / Main Admin</strong>{' '}
            is fully implemented first. This dashboard is scheduled for {phase}.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/login');
          }}
          className="inline-flex items-center gap-2 bg-[#E32636] hover:bg-[#cf1e2d] text-white px-6 h-11 rounded-xl text-[14.5px] font-semibold transition-colors cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          Back to Login
        </button>
      </div>
    </div>
  );
}
