import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  LayoutGrid,
  User,
  CreditCard,
  IndianRupee,
  Fingerprint,
  Dumbbell,
  Phone,
  Mail,
  MapPin,
  UserCheck,
  Edit3,
  RefreshCw,
  Plus,
  ArrowUpRight,
} from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useGms } from '../../GmsContext';
import type { PaymentRecord } from '../../types';
import { calcAge, formatDateDMY, formatINR, todayIso } from '../../utils';
import {
  Field,
  Modal,
  SectionCard,
  SegmentedControl,
  StatusBadge,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  selectCls,
  tableTdCls,
  tableThCls,
} from '../../components/UiPrimitives';
import { ActivityHeatmap } from '../../components/ActivityHeatmap';
import { useBranchScope } from '../../hooks/useBranchScope';

type ProfileTab = 'overview' | 'personal' | 'membership' | 'payments' | 'attendance' | 'fitness';

export function MemberProfile() {
  const { id } = useParams();
  const { db, updateMember, renewMembership, addPayment, addProgressRecord } = useGms();
  const { lockedBranchId, isOwner } = useBranchScope();
  const basePath = isOwner ? '/owner' : '/admin';
  const [tab, setTab] = useState<ProfileTab>('overview');

  // Quick Action Modals
  const [editOpen, setEditOpen] = useState(false);
  const [renewOpen, setRenewOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);

  const member = db.members.find((m) => m.id === id);

  const [editForm, setEditForm] = useState({
    fullName: member?.fullName ?? '',
    phone: member?.phone ?? '',
    email: member?.email ?? '',
    address: member?.address ?? '',
    emergencyContact: member?.emergencyContact ?? '',
    fitnessGoal: member?.fitnessGoal ?? '',
    assignedTrainerId: member?.assignedTrainerId ?? '',
  });

  const [renewForm, setRenewForm] = useState({
    planId: member?.planId ?? db.plans[0]?.id ?? '',
    startDate: todayIso(),
    amountPaid: db.plans.find((p) => p.id === (member?.planId ?? db.plans[0]?.id))?.price ?? 0,
    method: 'UPI' as PaymentRecord['method'],
  });

  const [payForm, setPayForm] = useState({
    amount: member?.pendingAmount ?? 0,
    method: 'UPI' as PaymentRecord['method'],
    type: 'Partial' as PaymentRecord['type'],
    notes: '',
  });

  const [weightInput, setWeightInput] = useState(member ? String(member.weightKg) : '');
  const [weightNote, setWeightNote] = useState('');

  const memberPayments = useMemo(
    () => (member ? db.payments.filter((p) => p.memberId === member.id).sort((a, b) => b.date.localeCompare(a.date)) : []),
    [db.payments, member]
  );
  const memberAttendance = useMemo(
    () => (member ? db.attendance.filter((a) => a.memberId === member.id).sort((a, b) => b.date.localeCompare(a.date)) : []),
    [db.attendance, member]
  );
  const memberProgress = useMemo(
    () => (member ? db.progressRecords.filter((pr) => pr.memberId === member.id).sort((a, b) => a.date.localeCompare(b.date)) : []),
    [db.progressRecords, member]
  );
  const memberWorkouts = useMemo(
    () => (member ? db.workoutPlans.filter((w) => w.memberId === member.id) : []),
    [db.workoutPlans, member]
  );

  // Merged recent activity feed (real DB payments + check-ins)
  const recentActivity = useMemo(() => {
    const items: { id: string; date: string; title: string; detail: string; kind: 'pay' | 'att' }[] = [];
    memberPayments.slice(0, 4).forEach((p) =>
      items.push({
        id: `p-${p.id}`,
        date: p.date,
        title: `${p.type} payment · ${formatINR(p.amount)}`,
        detail: `${p.method} · ${p.status}`,
        kind: 'pay',
      })
    );
    memberAttendance.slice(0, 4).forEach((a) =>
      items.push({
        id: `a-${a.id}`,
        date: a.date,
        title: `Checked in at ${a.checkInTime}`,
        detail: `${a.device} · ${a.verificationStatus}`,
        kind: 'att',
      })
    );
    return items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  }, [memberPayments, memberAttendance]);

  if (!member) {
    return (
      <div className="gms-card rounded-2xl p-12 text-center space-y-4">
        <h2 className="text-2xl font-semibold text-white">Member Not Found</h2>
        <Link to={`${basePath}/members`} className={btnSecondaryCls}>
          Back to Members
        </Link>
      </div>
    );
  }

  const branch = db.branches.find((b) => b.id === member.branchId);
  const plan = db.plans.find((p) => p.id === member.planId);
  const trainer = member.assignedTrainerId
    ? db.trainers.find((t) => t.id === member.assignedTrainerId)
    : null;

  const now = new Date();
  const endMs = new Date(`${member.expiryDate}T00:00:00`).getTime();
  const startMs = new Date(`${member.planStartDate}T00:00:00`).getTime();
  const elapsedPct = Math.min(100, Math.max(0, Math.round(((now.getTime() - startMs) / Math.max(1, endMs - startMs)) * 100)));
  const daysLeft = Math.ceil((endMs - now.getTime()) / (1000 * 60 * 60 * 24));
  const paidPct = Math.min(100, Math.round((member.amountPaid / Math.max(1, member.planAmount)) * 100));

  const openEdit = () => {
    setEditForm({
      fullName: member.fullName,
      phone: member.phone,
      email: member.email,
      address: member.address,
      emergencyContact: member.emergencyContact,
      fitnessGoal: member.fitnessGoal,
      assignedTrainerId: member.assignedTrainerId ?? '',
    });
    setEditOpen(true);
  };

  const openRenew = () => {
    const selectedPlan = db.plans.find((p) => p.id === member.planId) ?? db.plans[0];
    setRenewForm({
      planId: selectedPlan?.id ?? '',
      startDate: todayIso(),
      amountPaid: selectedPlan?.price ?? 0,
      method: 'UPI',
    });
    setRenewOpen(true);
  };

  const openPay = () => {
    setPayForm({
      amount: member.pendingAmount || 0,
      method: 'UPI',
      type: member.pendingAmount > 0 ? 'Partial' : 'Membership',
      notes: '',
    });
    setPayOpen(true);
  };

  return (
    <div className="space-y-6 w-full">
      <Link
        to={`${basePath}/members`}
        className="inline-flex items-center gap-2 text-[13px] font-medium text-[#8E8E93] hover:text-white transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Member Directory
      </Link>

      {/* Executive Profile Header w/ Quick Actions */}
      <div className="gms-card rounded-2xl overflow-hidden">
        <div
          className="h-20 w-full relative"
          style={{
            background:
              'linear-gradient(120deg, rgba(227,38,54,0.24) 0%, rgba(28,28,30,0.92) 55%, rgba(17,17,19,1) 100%)',
          }}
        >
          <div className="absolute right-6 top-4 hidden sm:flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-black/45 border border-white/10 text-[11px] font-mono text-white/85">
              {member.id}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-black/45 border border-white/10 text-[11px] font-medium text-white/85">
              {branch?.name}
            </span>
          </div>
        </div>

        <div className="px-6 pb-6 -mt-9 relative flex flex-col xl:flex-row xl:items-end justify-between gap-5">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4">
            <div className="h-20 w-20 rounded-2xl bg-gradient-to-br from-[#E32636] to-[#9E1622] border-4 border-[#1C1C1E] flex items-center justify-center text-2xl font-bold text-white shrink-0 shadow-lg">
              {member.initials}
            </div>
            <div className="pb-0.5 space-y-1.5">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-[1.75rem] sm:text-[2.1rem] font-semibold tracking-[-0.03em] text-white leading-none">
                  {member.fullName}
                </h1>
                <StatusBadge
                  label={member.status}
                  tone={member.status === 'Active' ? 'green' : member.status === 'Expired' ? 'red' : 'grey'}
                />
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[#A0A0A0]">
                <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-[#E32636]" />{branch?.name}</span>
                <span className="inline-flex items-center gap-1.5"><UserCheck className="h-3.5 w-3.5 text-[#E32636]" />{trainer ? trainer.name : 'Unassigned'}</span>
                <span className="inline-flex items-center gap-1.5"><Phone className="h-3.5 w-3.5 text-[#E32636]" />{member.phone}</span>
                <span className="inline-flex items-center gap-1.5"><Mail className="h-3.5 w-3.5 text-[#E32636]" />{member.email}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button type="button" onClick={openEdit} className={btnSecondaryCls}>
              <Edit3 className="h-3.5 w-3.5" /> Edit
            </button>
            <button type="button" onClick={openRenew} className={btnSecondaryCls}>
              <RefreshCw className="h-3.5 w-3.5" /> Renew Membership
            </button>
            <button type="button" onClick={openPay} className={btnPrimaryCls}>
              <IndianRupee className="h-3.5 w-3.5" /> Record Payment
            </button>
          </div>
        </div>
      </div>

      {/* Exact 6 Clean Tabs */}
      <SegmentedControl
        ariaLabel="Member profile sections"
        layoutId="member-profile-tab"
        value={tab}
        onChange={setTab}
        options={[
          { label: 'Overview', value: 'overview', icon: <LayoutGrid className="h-3.5 w-3.5" /> },
          { label: 'Personal Information', value: 'personal', icon: <User className="h-3.5 w-3.5" /> },
          { label: 'Membership', value: 'membership', icon: <CreditCard className="h-3.5 w-3.5" /> },
          { label: 'Payments', value: 'payments', icon: <IndianRupee className="h-3.5 w-3.5" /> },
          { label: 'Attendance', value: 'attendance', icon: <Fingerprint className="h-3.5 w-3.5" /> },
          { label: 'Trainer & Fitness', value: 'fitness', icon: <Dumbbell className="h-3.5 w-3.5" /> },
        ]}
      />

      {/* 1. OVERVIEW */}
      {tab === 'overview' && (
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-5">
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="gms-card rounded-2xl p-5">
                <div className="text-[11.5px] uppercase tracking-[0.07em] text-[#7F7F87]">Membership</div>
                <div className="text-[20px] font-semibold text-white mt-1">{plan?.name ?? '—'}</div>
                <div className="text-[12px] text-[#8E8E93] mt-1">
                  {daysLeft < 0 ? `Expired ${Math.abs(daysLeft)}d ago` : `${daysLeft} days left`}
                </div>
              </div>
              <div className="gms-card rounded-2xl p-5">
                <div className="text-[11.5px] uppercase tracking-[0.07em] text-[#7F7F87]">Total Visits</div>
                <div className="text-[22px] font-semibold text-white tabular-nums mt-1">{member.totalVisits}</div>
                <div className="text-[12px] text-[#8E8E93] mt-1">Last: {formatDateDMY(member.lastVisitDate)}</div>
              </div>
              <div className="gms-card rounded-2xl p-5">
                <div className="text-[11.5px] uppercase tracking-[0.07em] text-[#7F7F87]">Pending Dues</div>
                <div className={`text-[22px] font-semibold tabular-nums mt-1 ${member.pendingAmount > 0 ? 'text-[#ff6b78]' : 'text-emerald-400'}`}>
                  {formatINR(member.pendingAmount)}
                </div>
                <div className="text-[12px] text-[#8E8E93] mt-1">{paidPct}% settled</div>
              </div>
            </div>

            <SectionCard title="Personal Summary">
              <div className="grid sm:grid-cols-2 gap-3 text-[14px]">
                {[
                  ['Member ID', member.id],
                  ['Branch', branch?.name ?? member.branchId],
                  ['Date of Birth', `${formatDateDMY(member.dob)} (${calcAge(member.dob)} yrs)`],
                  ['Fitness Goal', member.fitnessGoal],
                ].map(([k, v]) => (
                  <div key={k} className="gms-well px-4 py-3 rounded-xl flex justify-between gap-2">
                    <span className="text-[#8E8E93]">{k}</span>
                    <span className="text-white font-medium text-right">{v}</span>
                  </div>
                ))}
              </div>
            </SectionCard>
          </div>

          <SectionCard className="lg:col-span-5" title="Recent Activity" subtitle="Payments and check-ins" padded={false}>
            {recentActivity.length === 0 ? (
              <div className="p-6 text-sm text-[#7F7F87]">No activity recorded yet.</div>
            ) : (
              <div className="divide-y divide-white/[0.05]">
                {recentActivity.map((item) => (
                  <div key={item.id} className="px-6 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-medium text-white truncate">{item.title}</div>
                      <div className="text-[12px] text-[#7F7F87] truncate">{item.detail}</div>
                    </div>
                    <span className="text-[12px] text-[#8E8E93] tabular-nums shrink-0">{formatDateDMY(item.date)}</span>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      )}

      {/* 2. PERSONAL INFORMATION */}
      {tab === 'personal' && (
        <SectionCard title="Personal Information">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              ['Full Name', member.fullName],
              ['Phone Number', member.phone],
              ['Email Address', member.email],
              ['Date of Birth', `${formatDateDMY(member.dob)} (${calcAge(member.dob)} yrs)`],
              ['Gender', member.gender],
              ['Emergency Contact', member.emergencyContact],
              ['Registration Date', formatDateDMY(member.registrationDate)],
              ['Home Branch', branch?.name ?? member.branchId],
              ['Address', member.address],
            ].map(([k, v]) => (
              <div key={k} className="gms-well p-4 rounded-xl">
                <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#7F7F87]">{k}</div>
                <div className="mt-1.5 text-[15px] text-white font-medium break-words">{v}</div>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      {/* 3. MEMBERSHIP */}
      {tab === 'membership' && (
        <div className="space-y-5">
          <SectionCard title="Current Membership">
            <div className="space-y-5">
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  ['Current Plan', plan?.name ?? member.planId],
                  ['Duration', `${plan?.durationMonths ?? 0} Months`],
                  ['Start Date', formatDateDMY(member.planStartDate)],
                  ['Expiry Date', formatDateDMY(member.expiryDate)],
                ].map(([k, v]) => (
                  <div key={k} className="gms-well p-4 rounded-xl">
                    <div className="text-[11px] uppercase tracking-[0.08em] text-[#7F7F87]">{k}</div>
                    <div className="mt-1.5 text-[18px] font-semibold text-white tabular-nums">{v}</div>
                  </div>
                ))}
              </div>
              <div className="gms-well p-4 rounded-xl space-y-2">
                <div className="flex justify-between text-[13px]">
                  <span className="text-[#A0A0A0]">Plan Timeline</span>
                  <span className={daysLeft < 0 ? 'text-[#ff6b78]' : 'text-emerald-400'}>
                    {daysLeft < 0 ? `Expired ${Math.abs(daysLeft)} days ago` : `${daysLeft} days remaining`}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-[#E32636] to-emerald-400" style={{ width: `${elapsedPct}%` }} />
                </div>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Renewal & Membership History" padded={false}>
            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[540px]">
                <thead>
                  <tr>
                    <th className={tableThCls}>Date</th>
                    <th className={tableThCls}>Receipt</th>
                    <th className={tableThCls}>Event</th>
                    <th className={tableThCls}>Amount</th>
                    <th className={tableThCls}>Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {memberPayments.filter((p) => p.type !== 'Refund').length === 0 ? (
                    <tr><td colSpan={5} className="py-8 text-center text-sm text-[#7F7F87]">No renewals recorded yet.</td></tr>
                  ) : (
                    memberPayments
                      .filter((p) => p.type !== 'Refund')
                      .map((p) => (
                        <tr key={p.id} className="hover:bg-white/[0.025]">
                          <td className={`${tableTdCls} tabular-nums`}>{formatDateDMY(p.date)}</td>
                          <td className={`${tableTdCls} font-mono text-[13px]`}>{p.receiptNo}</td>
                          <td className={tableTdCls}>{p.notes || p.type}</td>
                          <td className={`${tableTdCls} font-semibold text-emerald-400 tabular-nums`}>{formatINR(p.amount)}</td>
                          <td className={tableTdCls}><StatusBadge label={p.status} tone={p.status === 'Paid' ? 'green' : 'amber'} /></td>
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </div>
      )}

      {/* 4. PAYMENTS */}
      {tab === 'payments' && (
        <div className="space-y-5">
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="gms-card rounded-2xl p-5">
              <div className="text-[11px] uppercase tracking-[0.08em] text-[#7F7F87]">Total Membership Fee</div>
              <div className="text-[28px] font-semibold text-white tabular-nums mt-1">{formatINR(member.planAmount)}</div>
            </div>
            <div className="gms-card rounded-2xl p-5">
              <div className="text-[11px] uppercase tracking-[0.08em] text-[#7F7F87]">Amount Paid</div>
              <div className="text-[28px] font-semibold text-emerald-400 tabular-nums mt-1">{formatINR(member.amountPaid)}</div>
            </div>
            <div className="gms-card rounded-2xl p-5">
              <div className="text-[11px] uppercase tracking-[0.08em] text-[#7F7F87]">Pending Balance</div>
              <div className="text-[28px] font-semibold text-[#ff6b78] tabular-nums mt-1">{formatINR(member.pendingAmount)}</div>
            </div>
          </div>

          <SectionCard title="Payment History" padded={false}>
            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[600px]">
                <thead>
                  <tr>
                    <th className={tableThCls}>Receipt</th>
                    <th className={tableThCls}>Date</th>
                    <th className={tableThCls}>Type</th>
                    <th className={tableThCls}>Method</th>
                    <th className={tableThCls}>Amount</th>
                    <th className={tableThCls}>Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {memberPayments.length === 0 ? (
                    <tr><td colSpan={6} className="py-8 text-center text-sm text-[#7F7F87]">No payments recorded yet.</td></tr>
                  ) : (
                    memberPayments.map((p) => (
                      <tr key={p.id} className="hover:bg-white/[0.025]">
                        <td className={`${tableTdCls} font-mono text-[13px]`}>{p.receiptNo}</td>
                        <td className={`${tableTdCls} tabular-nums`}>{formatDateDMY(p.date)}</td>
                        <td className={tableTdCls}>{p.type}</td>
                        <td className={`${tableTdCls} text-[#A0A0A0]`}>{p.method}</td>
                        <td className={`${tableTdCls} font-semibold tabular-nums ${p.type === 'Refund' ? 'text-[#ff6b78]' : 'text-emerald-400'}`}>
                          {p.type === 'Refund' ? '−' : ''}{formatINR(p.amount)}
                        </td>
                        <td className={tableTdCls}>
                          <StatusBadge
                            label={p.status}
                            tone={p.status === 'Paid' ? 'green' : p.status === 'Partial' ? 'amber' : 'red'}
                          />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </div>
      )}

      {/* 5. ATTENDANCE */}
      {tab === 'attendance' && (
        <div className="space-y-5">
          <ActivityHeatmap
            events={memberAttendance}
            title="Member Activity Heatmap"
            subtitle={`${member.fullName} · Attendance across Kammanahalli & HRBR Layout`}
            lockedBranchId={lockedBranchId}
          />

          <SectionCard title="Daily Attendance Log" padded={false}>
            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[540px]">
                <thead>
                  <tr>
                    <th className={tableThCls}>Date</th>
                    <th className={tableThCls}>Check-In Time</th>
                    <th className={tableThCls}>Branch</th>
                    <th className={tableThCls}>Device</th>
                    <th className={tableThCls}>Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {memberAttendance.length === 0 ? (
                    <tr><td colSpan={5} className="py-8 text-center text-sm text-[#7F7F87]">No check-ins recorded yet.</td></tr>
                  ) : (
                    memberAttendance.map((a) => (
                      <tr key={a.id} className="hover:bg-white/[0.025]">
                        <td className={`${tableTdCls} tabular-nums`}>{formatDateDMY(a.date)}</td>
                        <td className={tableTdCls}>{a.checkInTime}</td>
                        <td className={tableTdCls}>{db.branches.find((b) => b.id === a.branchId)?.name ?? a.branchId}</td>
                        <td className={`${tableTdCls} text-[#A0A0A0]`}>{a.device}</td>
                        <td className={tableTdCls}><StatusBadge label={a.verificationStatus} tone={a.verificationStatus === 'Verified' ? 'green' : 'amber'} /></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </div>
      )}

      {/* 6. TRAINER & FITNESS */}
      {tab === 'fitness' && (
        <div className="space-y-5">
          {trainer && (
            <SectionCard title="Assigned Trainer">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="h-14 w-14 rounded-2xl bg-[#E32636] flex items-center justify-center text-lg font-bold text-white">
                    {trainer.initials}
                  </div>
                  <div>
                    <div className="text-[18px] font-semibold text-white">{trainer.name}</div>
                    <div className="text-[13px] text-[#E32636]">{trainer.specialization}</div>
                    <div className="text-[12.5px] text-[#8E8E93] mt-0.5">{trainer.phone} · {trainer.email}</div>
                  </div>
                </div>
                <Link to={`${basePath}/trainers/${trainer.id}`} className={btnSecondaryCls}>
                  View Trainer <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </SectionCard>
          )}

          <div className="grid lg:grid-cols-12 gap-5">
            <SectionCard className="lg:col-span-7" title="Weight Tracking" subtitle={`Goal: ${member.fitnessGoal} · Target ${member.targetWeightKg} kg`}>
              <div className="h-[240px]">
                {memberProgress.length === 0 ? (
                  <div className="h-full gms-well rounded-xl flex items-center justify-center text-sm text-[#7F7F87]">
                    No weight check-ins logged yet.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={memberProgress}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="date" tickFormatter={formatDateDMY} stroke="#9CA3AF" fontSize={13} tickLine={false} axisLine={false} />
                      <YAxis width={44} stroke="#9CA3AF" fontSize={13} tickLine={false} axisLine={false} domain={['dataMin - 2', 'dataMax + 2']} />
                      <Tooltip contentStyle={{ backgroundColor: '#141416', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '10px' }} />
                      <Line type="monotone" dataKey="weightKg" name="Weight (kg)" stroke="#E32636" strokeWidth={2.5} dot={{ r: 4, fill: '#E32636' }} isAnimationActive={false} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const w = Number(weightInput);
                  if (!Number.isFinite(w) || w <= 0) return;
                  addProgressRecord(member.id, w, weightNote);
                  setWeightNote('');
                }}
                className="mt-4 pt-4 border-t border-white/[0.06] flex flex-wrap gap-2.5"
              >
                <input
                  type="number"
                  step="0.1"
                  required
                  placeholder="Weight (kg)"
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  className={`${inputCls} sm:w-36`}
                />
                <input
                  type="text"
                  placeholder="Progress note..."
                  value={weightNote}
                  onChange={(e) => setWeightNote(e.target.value)}
                  className={`${inputCls} flex-1 min-w-[160px]`}
                />
                <button type="submit" className={btnPrimaryCls}>
                  <Plus className="h-4 w-4" /> Log Weight
                </button>
              </form>
            </SectionCard>

            <SectionCard className="lg:col-span-5" title="Workout Plan" subtitle={memberWorkouts[0]?.schedule ?? 'Assigned exercises'}>
              {memberWorkouts.length === 0 ? (
                <div className="text-sm text-[#7F7F87]">No workout plan assigned yet.</div>
              ) : (
                <div className="space-y-3">
                  <div className="text-[14px] font-semibold text-[#E32636]">{memberWorkouts[0].title}</div>
                  <div className="divide-y divide-white/[0.05]">
                    {memberWorkouts[0].exercises.map((ex) => (
                      <div key={ex.name} className="py-2.5 flex items-center justify-between text-[13.5px]">
                        <span className="text-white">{ex.name}</span>
                        <span className="text-[#8E8E93] tabular-nums">{ex.sets} × {ex.reps}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </SectionCard>
          </div>

          <SectionCard title="Progress History" padded={false}>
            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[480px]">
                <thead>
                  <tr>
                    <th className={tableThCls}>Date</th>
                    <th className={tableThCls}>Weight</th>
                    <th className={tableThCls}>Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {memberProgress.length === 0 ? (
                    <tr><td colSpan={3} className="py-8 text-center text-sm text-[#7F7F87]">No progress history yet.</td></tr>
                  ) : (
                    [...memberProgress].reverse().map((pr) => (
                      <tr key={pr.id} className="hover:bg-white/[0.025]">
                        <td className={`${tableTdCls} tabular-nums`}>{formatDateDMY(pr.date)}</td>
                        <td className={`${tableTdCls} font-semibold text-white tabular-nums`}>{pr.weightKg} kg</td>
                        <td className={`${tableTdCls} text-[#A0A0A0]`}>{pr.note}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </div>
      )}

      {/* QUICK ACTION: EDIT MODAL */}
      <Modal open={editOpen} title={`Edit ${member.fullName}`} onClose={() => setEditOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateMember(member.id, {
              ...editForm,
              assignedTrainerId: editForm.assignedTrainerId || null,
            });
            setEditOpen(false);
          }}
          className="space-y-4"
        >
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Full Name"><input required className={inputCls} value={editForm.fullName} onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })} /></Field>
            <Field label="Phone"><input required className={inputCls} value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} /></Field>
            <Field label="Email"><input type="email" required className={inputCls} value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} /></Field>
            <Field label="Emergency Contact"><input className={inputCls} value={editForm.emergencyContact} onChange={(e) => setEditForm({ ...editForm, emergencyContact: e.target.value })} /></Field>
            <Field label="Fitness Goal"><input className={inputCls} value={editForm.fitnessGoal} onChange={(e) => setEditForm({ ...editForm, fitnessGoal: e.target.value })} /></Field>
            <Field label="Assigned Trainer">
              <select className={selectCls} value={editForm.assignedTrainerId} onChange={(e) => setEditForm({ ...editForm, assignedTrainerId: e.target.value })}>
                <option value="">Unassigned</option>
                {db.trainers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Address"><input className={inputCls} value={editForm.address} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} /></Field>
          <div className="flex justify-end gap-3 pt-3">
            <button type="button" onClick={() => setEditOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Changes</button>
          </div>
        </form>
      </Modal>

      {/* QUICK ACTION: RENEW MEMBERSHIP MODAL */}
      <Modal open={renewOpen} title="Renew Membership" onClose={() => setRenewOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            renewMembership({ memberId: member.id, ...renewForm });
            setRenewOpen(false);
          }}
          className="space-y-4"
        >
          <Field label="Select Plan">
            <select
              className={selectCls}
              value={renewForm.planId}
              onChange={(e) => {
                const pl = db.plans.find((x) => x.id === e.target.value);
                setRenewForm({ ...renewForm, planId: e.target.value, amountPaid: pl?.price ?? 0 });
              }}
            >
              {db.plans.map((p) => (
                <option key={p.id} value={p.id}>{p.name} — {formatINR(p.price)} ({p.durationMonths} mo)</option>
              ))}
            </select>
          </Field>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Start Date"><input type="date" required className={inputCls} value={renewForm.startDate} onChange={(e) => setRenewForm({ ...renewForm, startDate: e.target.value })} /></Field>
            <Field label="Amount Paid Now (INR)"><input type="number" min={0} required className={inputCls} value={renewForm.amountPaid} onChange={(e) => setRenewForm({ ...renewForm, amountPaid: Number(e.target.value) })} /></Field>
          </div>
          <Field label="Payment Method">
            <select className={selectCls} value={renewForm.method} onChange={(e) => setRenewForm({ ...renewForm, method: e.target.value as PaymentRecord['method'] })}>
              <option value="UPI">UPI</option>
              <option value="Card">Card</option>
              <option value="Cash">Cash</option>
              <option value="Bank Transfer">Bank Transfer</option>
            </select>
          </Field>
          <div className="flex justify-end gap-3 pt-3">
            <button type="button" onClick={() => setRenewOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Confirm Renewal</button>
          </div>
        </form>
      </Modal>

      {/* QUICK ACTION: RECORD PAYMENT MODAL */}
      <Modal open={payOpen} title="Record Payment" onClose={() => setPayOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (payForm.amount <= 0) return;
            addPayment({
              memberId: member.id,
              memberName: member.fullName,
              branchId: member.branchId,
              date: todayIso(),
              amount: Number(payForm.amount),
              type: payForm.type,
              method: payForm.method,
              status: payForm.type === 'Refund' ? 'Refunded' : member.pendingAmount - Number(payForm.amount) <= 0 ? 'Paid' : 'Partial',
              notes: payForm.notes || undefined,
            });
            setPayOpen(false);
          }}
          className="space-y-4"
        >
          <div className="gms-well p-3.5 rounded-xl flex justify-between text-sm">
            <span className="text-[#8E8E93]">Current Pending Balance</span>
            <span className="font-semibold text-[#ff6b78] tabular-nums">{formatINR(member.pendingAmount)}</span>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Amount (INR)"><input type="number" min={1} required className={inputCls} value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: Number(e.target.value) })} /></Field>
            <Field label="Method">
              <select className={selectCls} value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value as PaymentRecord['method'] })}>
                <option value="UPI">UPI</option>
                <option value="Card">Card</option>
                <option value="Cash">Cash</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </Field>
          </div>
          <Field label="Type">
            <select className={selectCls} value={payForm.type} onChange={(e) => setPayForm({ ...payForm, type: e.target.value as PaymentRecord['type'] })}>
              <option value="Partial">Partial</option>
              <option value="Membership">Membership</option>
              <option value="Renewal">Renewal</option>
              <option value="Personal Training">Personal Training</option>
              <option value="Refund">Refund</option>
            </select>
          </Field>
          <Field label="Notes (Optional)"><input className={inputCls} value={payForm.notes} onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })} /></Field>
          <div className="flex justify-end gap-3 pt-3">
            <button type="button" onClick={() => setPayOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Payment</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
