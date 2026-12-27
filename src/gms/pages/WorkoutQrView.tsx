import { Link, useParams } from 'react-router-dom';
import { Dumbbell, ShieldAlert, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { useGms } from '../GmsContext';
import { StatusBadge, btnSecondaryCls } from '../components/UiPrimitives';

/**
 * Auth-verified Workout Plan QR viewer (/workout/:qrToken).
 * Never exposes private member data to unauthorized users.
 */
export function WorkoutQrView() {
  const { qrToken } = useParams();
  const { user } = useAuth();
  const { db } = useGms();

  if (!user) {
    return (
      <div className="min-h-screen bg-[#0B0B0C] text-white flex items-center justify-center p-6">
        <div className="gms-card rounded-2xl p-10 text-center max-w-md space-y-4">
          <ShieldAlert className="h-10 w-10 text-[#E32636] mx-auto" />
          <h1 className="text-[22px] font-bold">Authentication Required</h1>
          <p className="text-[14.5px] text-[#A0A0A0]">Please sign in to verify access to this workout QR code.</p>
          <Link to="/login" className={btnSecondaryCls}>Go to Login</Link>
        </div>
      </div>
    );
  }

  const plan = db.workoutPlans.find((p) => p.qrToken === qrToken);
  const authorized =
    plan &&
    (user.role === 'owner' ||
      (user.role === 'admin' && plan.branchId === user.branchId) ||
      (user.role === 'trainer' && plan.trainerId === user.linkedTrainerId) ||
      (user.role === 'member' && plan.memberId === user.linkedMemberId));

  if (!plan || !authorized) {
    return (
      <div className="min-h-screen bg-[#0B0B0C] text-white flex items-center justify-center p-6">
        <div className="gms-card rounded-2xl p-10 text-center max-w-md space-y-4">
          <ShieldAlert className="h-10 w-10 text-[#E32636] mx-auto" />
          <h1 className="text-[22px] font-bold">Access Restricted</h1>
          <p className="text-[14.5px] text-[#A0A0A0]">This QR code is invalid, regenerated, or does not belong to your account.</p>
          <Link to="/" className={btnSecondaryCls}><ArrowLeft className="h-4 w-4" /> Back</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0B0C] text-white p-6 sm:p-10 flex justify-center">
      <div className="w-full max-w-2xl space-y-6">
        <div className="gms-card rounded-2xl p-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#E32636]">Verified Workout QR</span>
            <StatusBadge label={`v${plan.version ?? 1}`} tone="green" />
          </div>
          <h1 className="text-[26px] font-bold">{plan.title}</h1>
          <p className="text-[14px] text-[#A0A0A0]">{plan.schedule} · {plan.fitnessGoal}</p>
        </div>

        <div className="gms-card rounded-2xl p-6 space-y-3">
          {plan.exercises.map((ex, i) => (
            <div key={i} className="gms-well rounded-xl p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Dumbbell className="h-4.5 w-4.5 text-[#E32636]" />
                <div>
                  <div className="font-semibold text-white">{ex.name}</div>
                  {ex.notes && <div className="text-[12.5px] text-[#A0A0A0]">{ex.notes}</div>}
                </div>
              </div>
              <div className="text-[13.5px] font-semibold text-emerald-300 tabular-nums whitespace-nowrap">
                {ex.sets} × {ex.reps}{ex.weight ? ` · ${ex.weight}` : ''}
              </div>
            </div>
          ))}
          <div className="pt-3 flex items-center gap-2 text-[12.5px] text-emerald-400">
            <CheckCircle2 className="h-4 w-4" /> Authenticated view for {user.name} ({user.role})
          </div>
        </div>
      </div>
    </div>
  );
}
