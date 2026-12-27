import { Link, useParams } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useBranchScope } from '../../hooks/useBranchScope';
import { MemberProfile } from '../owner/MemberProfile';
import { TrainerProfile } from '../owner/TrainerProfile';
import { btnSecondaryCls } from '../../components/UiPrimitives';

function BranchDenied({ kind }: { kind: string }) {
  return (
    <div className="gms-card rounded-2xl p-12 text-center space-y-4 max-w-xl mx-auto mt-10">
      <div className="h-14 w-14 mx-auto rounded-2xl bg-[#E32636]/15 border border-[#E32636]/35 flex items-center justify-center text-[#E32636]">
        <ShieldAlert className="h-7 w-7" />
      </div>
      <h2 className="text-[22px] font-semibold text-white">Access Restricted</h2>
      <p className="text-[15px] text-[#A0A0A0] leading-relaxed">
        This {kind} belongs to another branch. Vice Admins can only access records assigned to
        their own club.
      </p>
      <Link to={kind === 'trainer' ? '/admin/trainers' : '/admin/members'} className={btnSecondaryCls}>
        <ArrowLeft className="h-4 w-4" /> Back to Branch {kind === 'trainer' ? 'Trainers' : 'Members'}
      </Link>
    </div>
  );
}

export function AdminMemberProfileGuard() {
  const { id } = useParams();
  const { db } = useGms();
  const { lockedBranchId } = useBranchScope();
  const member = db.members.find((m) => m.id === id);
  if (!member || (lockedBranchId && member.branchId !== lockedBranchId)) {
    return <BranchDenied kind="member" />;
  }
  return <MemberProfile />;
}

export function AdminTrainerProfileGuard() {
  const { id } = useParams();
  const { db } = useGms();
  const { lockedBranchId } = useBranchScope();
  const trainer = db.trainers.find((t) => t.id === id);
  if (!trainer || (lockedBranchId && trainer.branchId !== lockedBranchId)) {
    return <BranchDenied kind="trainer" />;
  }
  return <TrainerProfile />;
}
