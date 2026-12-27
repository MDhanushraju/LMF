import { useState } from 'react';
import { Plus, Edit3, Check, Power } from 'lucide-react';
import { useGms } from '../../GmsContext';
import type { MembershipPlan } from '../../types';
import { formatINR } from '../../utils';
import { Field, Modal, PageHeader, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls, selectCls } from '../../components/UiPrimitives';

export function MembershipPlans() {
  const { db, addPlan, updatePlan } = useGms();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MembershipPlan | null>(null);
  const [form, setForm] = useState({
    name: '',
    durationMonths: 1,
    price: 2500,
    category: 'Standard' as MembershipPlan['category'],
    benefitsText: '',
    active: true,
  });

  const openAdd = () => {
    setEditing(null);
    setForm({ name: '', durationMonths: 1, price: 2500, category: 'Standard', benefitsText: 'Full gym access\nCardio zone', active: true });
    setModalOpen(true);
  };

  const openEdit = (p: MembershipPlan) => {
    setEditing(p);
    setForm({ name: p.name, durationMonths: p.durationMonths, price: p.price, category: p.category, benefitsText: p.benefits.join('\n'), active: p.active });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      durationMonths: form.durationMonths,
      price: form.price,
      category: form.category,
      benefits: form.benefitsText.split('\n').map((s) => s.trim()).filter(Boolean),
      active: form.active,
    };
    if (editing) updatePlan(editing.id, payload);
    else addPlan(payload);
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Pricing Catalog"
        title="Membership Plans"
        subtitle="Create, price, and activate standard & personal training plans."
        actions={
          <button type="button" onClick={openAdd} className={btnPrimaryCls}>
            <Plus className="h-4 w-4" /> Create Plan
          </button>
        }
      />

      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {db.plans.map((p) => {
          const enrolled = db.members.filter((m) => m.planId === p.id).length;
          return (
            <div key={p.id} className="gms-card rounded-2xl p-6 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E32636]">{p.category}</div>
                    <h2 className="text-[22px] font-semibold tracking-[-0.025em] text-white leading-tight mt-1">{p.name}</h2>
                  </div>
                  <StatusBadge label={p.active ? 'Active' : 'Inactive'} tone={p.active ? 'green' : 'grey'} />
                </div>

                <div className="flex items-baseline gap-2">
                  <span className="text-[32px] font-semibold tracking-[-0.03em] tabular-nums text-white">{formatINR(p.price)}</span>
                  <span className="text-xs text-[#A0A0A0]">/ {p.durationMonths} mo</span>
                </div>

                <ul className="space-y-2 text-sm text-[#D4D4D4]">
                  {p.benefits.map((b) => (
                    <li key={b} className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-[#E32636] shrink-0" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-white/10 space-y-3">
                <div className="text-xs text-[#A0A0A0]">
                  Currently enrolled: <strong className="text-white">{enrolled} {enrolled === 1 ? 'member' : 'members'}</strong>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => openEdit(p)} className={btnSecondaryCls}>
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button type="button" onClick={() => updatePlan(p.id, { active: !p.active })} className={btnPrimaryCls}>
                    <Power className="h-3.5 w-3.5" /> {p.active ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={modalOpen} title={editing ? 'Edit Membership Plan' : 'Create Membership Plan'} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Plan Name"><input required className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Category">
              <select className={selectCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as MembershipPlan['category'] })}>
                <option value="Standard">Standard</option>
                <option value="Personal Training">Personal Training</option>
              </select>
            </Field>
            <Field label="Price (INR)"><input type="number" required className={inputCls} value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} /></Field>
            <Field label="Duration (Months)"><input type="number" min={1} required className={inputCls} value={form.durationMonths} onChange={(e) => setForm({ ...form, durationMonths: Number(e.target.value) })} /></Field>
          </div>
          <Field label="Benefits (one per line)">
            <textarea rows={4} className={`${inputCls} h-auto py-3`} value={form.benefitsText} onChange={(e) => setForm({ ...form, benefitsText: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Plan</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
