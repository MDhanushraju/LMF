import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useAuth } from '../../AuthContext';
import { useBranchScope } from '../../hooks/useBranchScope';
import type { MaintenanceRequest } from '../../types';
import { formatDateDMY, todayIso } from '../../utils';
import { Field, Modal, PageHeader, SectionCard, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls, selectCls, tableTdCls, tableThCls } from '../../components/UiPrimitives';

export function AdminMaintenance() {
  const { db, addMaintenance, logActivity } = useGms();
  const { user } = useAuth();
  const { lockedBranchId } = useBranchScope();
  const branchId = lockedBranchId ?? 'BR-KMN';
  const branch = db.branches.find((b) => b.id === branchId);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    equipmentName: '',
    issue: '',
    kind: 'Mechanical' as MaintenanceRequest['kind'],
    priority: 'Medium' as MaintenanceRequest['priority'],
    assignedPerson: 'Jerai Service Desk',
    photoUrl: '',
  });

  const rows = useMemo(
    () => db.maintenance.filter((m) => m.branchId === branchId).sort((a, b) => b.requestDate.localeCompare(a.requestDate)),
    [db.maintenance, branchId]
  );

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f || f.size > 1_500_000) return;
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' && setForm((p) => ({ ...p, photoUrl: reader.result as string }));
    reader.readAsDataURL(f);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addMaintenance({
      branchId,
      equipmentName: form.equipmentName.trim(),
      issue: form.issue.trim(),
      kind: form.kind,
      priority: form.priority,
      assignedPerson: form.assignedPerson.trim(),
      requestDate: todayIso(),
      status: 'Pending',
      photoUrl: form.photoUrl || undefined,
    });
    logActivity({
      user: user?.name ?? 'Vice Admin',
      role: 'admin',
      branchId,
      action: 'Maintenance Request Created',
      recordId: form.equipmentName,
      summary: `${form.priority} priority ${form.kind} ticket for ${form.equipmentName}.`,
    });
    setModalOpen(false);
    setForm({ equipmentName: '', issue: '', kind: 'Mechanical', priority: 'Medium', assignedPerson: 'Jerai Service Desk', photoUrl: '' });
  };

  const statusTone = (s: MaintenanceRequest['status']) =>
    s === 'Completed' || s === 'Resolved' ? 'green' : s === 'In Progress' ? 'blue' : s === 'Rejected' ? 'red' : 'amber';

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow={`${branch?.name ?? 'Branch'} Facility`}
        title="Maintenance Requests"
        subtitle="Submit equipment, electrical, or facility repair tickets for Owner review and tracking."
        actions={<button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}><Plus className="h-4 w-4" /> New Request</button>}
      />

      <SectionCard padded={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[760px]">
            <thead>
              <tr>
                <th className={tableThCls}>ID / Date</th>
                <th className={tableThCls}>Equipment</th>
                <th className={tableThCls}>Issue</th>
                <th className={tableThCls}>Priority</th>
                <th className={tableThCls}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {rows.length === 0 ? (
                <tr><td colSpan={5} className="py-10 text-center text-[#8E8E93]">No maintenance requests for your branch.</td></tr>
              ) : rows.map((m) => (
                <tr key={m.id} className="hover:bg-white/[0.025]">
                  <td className={tableTdCls}>
                    <div className="font-mono text-[13px] text-white">{m.id}</div>
                    <div className="text-[12px] text-[#8E8E93]">{formatDateDMY(m.requestDate)}</div>
                  </td>
                  <td className={tableTdCls}>
                    <div className="flex items-center gap-3">
                      {m.photoUrl && <img src={m.photoUrl} alt="" className="h-10 w-10 rounded-lg object-cover border border-white/10 shrink-0" />}
                      <div>
                        <div className="font-semibold text-white">{m.equipmentName}</div>
                        <div className="text-[12px] text-[#8E8E93]">{m.kind}</div>
                      </div>
                    </div>
                  </td>
                  <td className={`${tableTdCls} max-w-[260px]`}>{m.issue}</td>
                  <td className={tableTdCls}><StatusBadge label={m.priority} tone={m.priority === 'High' || m.priority === 'Urgent' ? 'red' : m.priority === 'Medium' ? 'amber' : 'grey'} /></td>
                  <td className={tableTdCls}><StatusBadge label={m.status} tone={statusTone(m.status)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <Modal open={modalOpen} title="Submit Maintenance Request" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Equipment / Area"><input required className={inputCls} value={form.equipmentName} onChange={(e) => setForm({ ...form, equipmentName: e.target.value })} /></Field>
            <Field label="Type">
              <select className={selectCls} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as MaintenanceRequest['kind'] })}>
                <option value="Mechanical">Mechanical</option><option value="Electrical">Electrical</option><option value="General">General</option>
              </select>
            </Field>
            <Field label="Priority">
              <select className={selectCls} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as MaintenanceRequest['priority'] })}>
                <option value="Low">Low</option><option value="Medium">Medium</option><option value="High">High</option><option value="Urgent">Urgent</option>
              </select>
            </Field>
            <Field label="Upload Photo (Optional)">
              <input type="file" accept="image/*" className="w-full text-[13px] text-[#A0A0A0] pt-2.5" onChange={handlePhoto} />
            </Field>
          </div>
          <Field label="Issue Description"><textarea required rows={3} className={`${inputCls} h-auto py-3`} value={form.issue} onChange={(e) => setForm({ ...form, issue: e.target.value })} /></Field>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Submit Request</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
