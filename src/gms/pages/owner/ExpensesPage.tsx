import { useMemo, useState } from 'react';
import { Plus, Trash2, Inbox } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { useGms } from '../../GmsContext';
import type { ExpenseCategory } from '../../types';
import { formatDateDMY, formatINR, todayIso } from '../../utils';
import {
  Field,
  Modal,
  PageHeader,
  SectionCard,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  selectCls,
  selectCompactCls,
  tableTdCls,
  tableThCls,
} from '../../components/UiPrimitives';

const CATEGORIES: ExpenseCategory[] = [
  'Rent',
  'Electricity',
  'Maintenance',
  'Equipment Repair',
  'Cleaning',
  'Staff Salaries',
  'Other',
];
const DONUT_COLORS = ['#E32636', '#F59E0B', '#38BDF8', '#10B981', '#A855F7', '#FB7185', '#71717A'];

export function ExpensesPage() {
  const { db, addExpense, deleteExpense } = useGms();
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    branchId: 'BR-KMN',
    category: 'Electricity' as ExpenseCategory,
    description: '',
    amount: 5000,
    date: todayIso(),
    paidTo: '',
  });

  const scoped = useMemo(
    () => db.expenses.filter((e) => branchFilter === 'ALL' || e.branchId === branchFilter),
    [db.expenses, branchFilter]
  );

  const byCategory = useMemo(() => {
    const map: Record<string, number> = {};
    scoped.forEach((e) => {
      map[e.category] = (map[e.category] ?? 0) + e.amount;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [scoped]);

  const branchName = (id: string) => db.branches.find((b) => b.id === id)?.name ?? id;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    addExpense({ ...form, amount: Number(form.amount) });
    setModalOpen(false);
    setForm({ ...form, description: '', paidTo: '', amount: 5000 });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operating Costs"
        title="Expenses"
        subtitle={`Total recorded: ${formatINR(scoped.reduce((s, e) => s + e.amount, 0))}`}
        actions={
          <>
            <select
              aria-label="Filter expenses by branch"
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className={selectCompactCls}
            >
              <option value="ALL">All Branches</option>
              {db.branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}>
              <Plus className="h-4 w-4" /> Add Expense
            </button>
          </>
        }
      />

      <SectionCard title="Expense Categories" subtitle="Proportion of recorded expenses by category">
        {byCategory.length === 0 ? (
          <div className="h-[220px] gms-well rounded-xl flex flex-col items-center justify-center text-center">
            <Inbox className="h-7 w-7 text-[#5F5F67] mb-2" />
            <div className="text-[14px] font-medium text-white">No expenses recorded</div>
            <p className="text-[12.5px] text-[#7F7F87] mt-1">
              Expenses added for this branch will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie isAnimationActive={false} data={byCategory} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={3} stroke="none">
                  {byCategory.map((entry, idx) => (
                    <Cell key={entry.name} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#141416',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '10px',
                  }}
                  formatter={(v) => formatINR(Number(v))}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </SectionCard>

      <SectionCard title="Expense History" padded={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[740px]">
            <thead>
              <tr>
                <th className={tableThCls}>Date</th>
                <th className={tableThCls}>Branch</th>
                <th className={tableThCls}>Category</th>
                <th className={tableThCls}>Description</th>
                <th className={tableThCls}>Paid To</th>
                <th className={`${tableThCls} text-right`}>Amount</th>
                <th className={`${tableThCls} text-right`}>Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {scoped.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-[#7F7F87]">
                    No expenses recorded for this branch.
                  </td>
                </tr>
              ) : (
                scoped.map((e) => (
                  <tr key={e.id} className="hover:bg-white/[0.025]">
                    <td className={`${tableTdCls} text-[#A0A0A0] tabular-nums`}>{formatDateDMY(e.date)}</td>
                    <td className={tableTdCls}>{branchName(e.branchId)}</td>
                    <td className={`${tableTdCls} font-medium text-white`}>{e.category}</td>
                    <td className={`${tableTdCls} text-[#A0A0A0]`}>{e.description}</td>
                    <td className={tableTdCls}>{e.paidTo}</td>
                    <td className={`${tableTdCls} text-right font-semibold text-[#ff6b78] tabular-nums`}>
                      {formatINR(e.amount)}
                    </td>
                    <td className={`${tableTdCls} text-right`}>
                      <button
                        type="button"
                        onClick={() => deleteExpense(e.id)}
                        title="Delete expense"
                        className="h-8 w-8 rounded-lg bg-[#141416] border border-white/[0.08] hover:border-[#E32636] inline-flex items-center justify-center text-[#ff6b78] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <Modal open={modalOpen} title="Add Expense" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Branch">
              <select className={selectCls} value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
                {db.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Category">
              <select className={selectCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ExpenseCategory })}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Amount (INR)">
              <input type="number" min={1} required className={inputCls} value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} />
            </Field>
            <Field label="Date">
              <input type="date" required className={inputCls} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </Field>
          </div>
          <Field label="Description">
            <input required className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
          <Field label="Paid To">
            <input required className={inputCls} value={form.paidTo} onChange={(e) => setForm({ ...form, paidTo: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>
              Cancel
            </button>
            <button type="submit" className={btnPrimaryCls}>
              Save Expense
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
