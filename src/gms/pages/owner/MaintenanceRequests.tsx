import { useState } from 'react';
import { Plus, CheckCircle2 } from 'lucide-react';
import { useGms } from '../../GmsContext';
import type { MaintenanceRequest } from '../../types';
import { formatDateDMY, todayIso } from '../../utils';
import { Field, Modal, PageHeader, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls, selectCls } from '../../components/UiPrimitives';

export function MaintenanceRequests() {
  const { db, addMaintenance, updateMaintenance } = useGms();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    branchId: 'BR-KMN',
    equipmentName: '',
    issue: '',
    kind: 'Mechanical' as MaintenanceRequest['kind'],
    priority: 'Medium' as MaintenanceRequest['priority'],
    assignedPerson: 'Jerai Service Desk',
  });

  const branchName = (id: string) => db.branches.find((b) => b.id === id)?.name ?? id;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Facility Service"
        title="Maintenance Requests"
        subtitle="Track equipment, electrical, and facility repairs across both branches."
        actions={<button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}><Plus className="h-4 w-4" /> New Request</button>}
      />

      <div className="gms-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[860px]">
            <thead className="bg-[#151517] border-b border-white/[0.06] text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#7F7F87]">
              <tr>
                <th className="py-3.5 px-4">ID</th>
                <th className="py-3.5 px-4">Branch</th>
                <th className="py-3.5 px-4">Equipment / Area</th>
                <th className="py-3.5 px-4">Issue</th>
                <th className="py-3.5 px-4">Priority</th>
                <th className="py-3.5 px-4">Assigned</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Date / Resolved</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {db.maintenance.map((m) => (
                <tr key={m.id} className="hover:bg-white/[0.03]">
                  <td className="py-3 px-4 font-mono text-xs text-[#D4D4D4] whitespace-nowrap">{m.id}</td>
                  <td className="py-3 px-4 text-[#D4D4D4]">{branchName(m.branchId)}</td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-white">{m.equipmentName}</div>
                    <div className="text-[11px] text-[#A0A0A0]">{m.kind}</div>
                  </td>
                  <td className="py-3 px-4 text-[#D4D4D4] max-w-[220px]">{m.issue}</td>
                  <td className="py-3 px-4">
                    <StatusBadge
                      label={m.priority}
                      tone={m.priority === 'Urgent' || m.priority === 'High' ? 'red' : m.priority === 'Medium' ? 'amber' : 'grey'}
                    />
                  </td>
                  <td className="py-3 px-4 text-[#A0A0A0]">{m.assignedPerson}</td>
                  <td className="py-3 px-4">
                    <StatusBadge
                      label={m.status}
                      tone={m.status === 'Resolved' ? 'green' : m.status === 'In Progress' ? 'blue' : 'amber'}
                    />
                  </td>
                  <td className="py-3 px-4 text-xs text-[#A0A0A0]">
                    <div>{formatDateDMY(m.requestDate)}</div>
                    {m.resolutionDate && <div className="text-emerald-400">Done {formatDateDMY(m.resolutionDate)}</div>}
                  </td>
                  <td className="py-3 px-4 text-right">
                    {m.status !== 'Resolved' && (
                      <button
                        type="button"
                        onClick={() => updateMaintenance(m.id, { status: 'Resolved', resolutionDate: todayIso() })}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 text-xs font-semibold cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Resolve
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} title="Log Maintenance Request" onClose={() => setModalOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addMaintenance({ ...form, requestDate: todayIso(), status: 'Open' });
            setModalOpen(false);
          }}
          className="space-y-4"
        >
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Branch">
              <select className={selectCls} value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
                {db.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </Field>
            <Field label="Type">
              <select className={selectCls} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as MaintenanceRequest['kind'] })}>
                <option value="Mechanical">Mechanical</option>
                <option value="Electrical">Electrical</option>
                <option value="General">General</option>
              </select>
            </Field>
            <Field label="Equipment / Area"><input required className={inputCls} value={form.equipmentName} onChange={(e) => setForm({ ...form, equipmentName: e.target.value })} /></Field>
            <Field label="Priority">
              <select className={selectCls} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as MaintenanceRequest['priority'] })}>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>
            </Field>
          </div>
          <Field label="Assigned Technician"><input required className={inputCls} value={form.assignedPerson} onChange={(e) => setForm({ ...form, assignedPerson: e.target.value })} /></Field>
          <Field label="Issue Description"><textarea required rows={3} className={`${inputCls} h-auto py-3`} value={form.issue} onChange={(e) => setForm({ ...form, issue: e.target.value })} /></Field>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Create Request</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
