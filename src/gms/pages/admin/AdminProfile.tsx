import { useState } from 'react';
import { MapPin, Mail, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../AuthContext';
import { useGms } from '../../GmsContext';
import { useBranchScope } from '../../hooks/useBranchScope';
import { Field, PageHeader, SectionCard, btnPrimaryCls, inputCls } from '../../components/UiPrimitives';
import { RoleProfileCard } from '@/animations/MotionPrimitives';

export function AdminProfile() {
  const { user } = useAuth();
  const { db } = useGms();
  const { lockedBranchId } = useBranchScope();
  const branch = db.branches.find((b) => b.id === lockedBranchId);
  const [phone, setPhone] = useState(branch?.adminPhone ?? '+91 98867 81901');
  const [saved, setSaved] = useState(false);

  return (
    <div className="space-y-6 w-full max-w-4xl">
      <PageHeader eyebrow="Account" title="My Profile" subtitle="View your assigned branch and update permitted contact details." />

      <RoleProfileCard role="admin">
      <SectionCard>
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-white/[0.07]">
          <div className="h-18 w-18 rounded-2xl bg-gradient-to-br from-[#E32636] to-[#9E1622] flex items-center justify-center text-2xl font-bold text-white shrink-0">
            {user?.avatarInitials ?? 'VA'}
          </div>
          <div>
            <h2 className="text-[22px] font-bold text-white">{user?.name}</h2>
            <div className="text-[14px] text-[#E32636] font-medium">Vice Admin · {branch?.name}</div>
            <div className="text-[13.5px] text-[#8E8E93] mt-1 inline-flex items-center gap-2"><Mail className="h-3.5 w-3.5" /> {user?.email}</div>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSaved(true);
            window.setTimeout(() => setSaved(false), 3000);
          }}
          className="pt-6 space-y-4"
        >
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Assigned Branch (Locked)"><input disabled className={`${inputCls} opacity-60`} value={`${branch?.name} (${branch?.code})`} /></Field>
            <Field label="Role (Locked)"><input disabled className={`${inputCls} opacity-60`} value="Vice Admin / Branch Admin" /></Field>
            <Field label="Contact Phone"><input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
            <Field label="Session Status"><input disabled className={`${inputCls} opacity-60`} value="Active (Local Demo Session · 24h expiry)" /></Field>
          </div>
          <div className="flex items-center gap-3 pt-2">
            <button type="submit" className={btnPrimaryCls}>Save Contact Info</button>
            {saved && <span className="text-[13.5px] text-emerald-400 inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4" /> Saved</span>}
          </div>
        </form>
      </SectionCard>

      <SectionCard title="Assigned Branch Details">
        <div className="grid sm:grid-cols-2 gap-4 text-[14px]">
          <div className="gms-well rounded-xl p-4"><div className="text-[#8E8E93] text-[12px]">Address</div><div className="text-white mt-1 flex items-start gap-2"><MapPin className="h-4 w-4 text-[#E32636] mt-0.5 shrink-0" /> {branch?.address}</div></div>
          <div className="gms-well rounded-xl p-4"><div className="text-[#8E8E93] text-[12px]">Permission Scope</div><div className="text-white mt-1 flex items-start gap-2"><ShieldCheck className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" /> Restricted strictly to {branch?.name}. Global settings &amp; other branches are Owner-only.</div></div>
        </div>
      </SectionCard>
      </RoleProfileCard>
    </div>
  );
}
