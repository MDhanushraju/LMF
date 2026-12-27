import { useMemo, useState } from 'react';
import { ShoppingBag, AlertTriangle } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useAuth } from '../../AuthContext';
import { useBranchScope } from '../../hooks/useBranchScope';
import { formatDateDMY, formatINR, todayIso } from '../../utils';
import { Field, Modal, PageHeader, SectionCard, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls, selectCls, tableTdCls, tableThCls } from '../../components/UiPrimitives';

export function AdminProducts() {
  const { db, recordProductSale } = useGms();
  const { user } = useAuth();
  const { lockedBranchId } = useBranchScope();
  const branchId = lockedBranchId ?? 'BR-KMN';
  const lowThreshold = db.settings.policy?.lowStockThreshold ?? 5;

  const [saleTarget, setSaleTarget] = useState<string | null>(null);
  const [saleForm, setSaleForm] = useState({ qty: '1', memberName: '', method: 'UPI' as 'Cash' | 'UPI' | 'Card' | 'Bank Transfer' | 'Other' });

  const catalog = useMemo(
    () => db.products.filter((p) => p.branchAvailability === 'Both' || p.branchAvailability === branchId),
    [db.products, branchId]
  );
  const sales = useMemo(() => (db.productSales ?? []).filter((s) => s.branchId === branchId), [db.productSales, branchId]);

  const handleSale = (e: React.FormEvent) => {
    e.preventDefault();
    const p = catalog.find((x) => x.id === saleTarget);
    if (!p) return;
    recordProductSale({
      productId: p.id,
      productName: p.name,
      kind: p.kind,
      branchId,
      memberName: saleForm.memberName.trim() || 'Walk-in',
      quantity: Math.max(1, Number(saleForm.qty) || 1),
      unitPrice: p.price,
      paymentMethod: saleForm.method,
      date: todayIso(),
      recordedBy: user?.name ?? 'Vice Admin',
    });
    setSaleTarget(null);
    setSaleForm({ qty: '1', memberName: '', method: 'UPI' });
  };

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Retail & Add-ons"
        title="Products & Services"
        subtitle={`Record sales and monitor stock levels (low-stock alert threshold: ${lowThreshold} units). Global pricing is managed by the Owner.`}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {catalog.map((p) => {
          const stock = p.stockQty ?? (p.kind === 'Product' ? parseInt(p.stockOrDuration, 10) || 0 : undefined);
          const isLow = stock !== undefined && stock <= lowThreshold;
          return (
            <div key={p.id} className="gms-card rounded-2xl p-6 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#E32636]">{p.kind}</span>
                  <h3 className="text-[18px] font-semibold text-white mt-1">{p.name}</h3>
                </div>
                <StatusBadge label={isLow ? 'Low Stock' : p.active ? 'Available' : 'Paused'} tone={isLow ? 'red' : 'green'} />
              </div>
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-[24px] font-bold text-white tabular-nums">{formatINR(p.price)}</div>
                  <div className="text-[13px] text-[#8E8E93] mt-0.5 inline-flex items-center gap-1.5">
                    {isLow && <AlertTriangle className="h-3.5 w-3.5 text-[#E32636]" />}
                    {p.kind === 'Product' ? `${stock ?? 0} units in stock` : p.stockOrDuration}
                  </div>
                </div>
                <button type="button" onClick={() => setSaleTarget(p.id)} className={btnPrimaryCls}>
                  <ShoppingBag className="h-4 w-4" /> Sell
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <SectionCard title="Branch Sales History" padded={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[680px]">
            <thead>
              <tr>
                <th className={tableThCls}>Date</th>
                <th className={tableThCls}>Item</th>
                <th className={tableThCls}>Buyer</th>
                <th className={tableThCls}>Method</th>
                <th className={`${tableThCls} text-right`}>Qty</th>
                <th className={`${tableThCls} text-right`}>Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {sales.length === 0 ? (
                <tr><td colSpan={6} className="py-8 text-center text-[#8E8E93]">No sales recorded yet.</td></tr>
              ) : sales.map((s) => (
                <tr key={s.id} className="hover:bg-white/[0.025]">
                  <td className={tableTdCls}>{formatDateDMY(s.date)}</td>
                  <td className={`${tableTdCls} font-semibold text-white`}>{s.productName}</td>
                  <td className={tableTdCls}>{s.memberName ?? 'Walk-in'}</td>
                  <td className={tableTdCls}>{s.paymentMethod}</td>
                  <td className={`${tableTdCls} text-right tabular-nums`}>{s.quantity}</td>
                  <td className={`${tableTdCls} text-right font-bold text-emerald-400 tabular-nums`}>{formatINR(s.totalAmount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <Modal open={Boolean(saleTarget)} title="Record Sale" onClose={() => setSaleTarget(null)} maxWidth="max-w-md">
        <form onSubmit={handleSale} className="space-y-4">
          <Field label="Quantity"><input type="number" min={1} required className={inputCls} value={saleForm.qty} onChange={(e) => setSaleForm({ ...saleForm, qty: e.target.value })} /></Field>
          <Field label="Member / Buyer Name"><input className={inputCls} placeholder="Walk-in or member name" value={saleForm.memberName} onChange={(e) => setSaleForm({ ...saleForm, memberName: e.target.value })} /></Field>
          <Field label="Payment Method">
            <select className={selectCls} value={saleForm.method} onChange={(e) => setSaleForm({ ...saleForm, method: e.target.value as typeof saleForm.method })}>
              <option value="UPI">UPI</option><option value="Cash">Cash</option><option value="Card">Card</option><option value="Bank Transfer">Bank Transfer</option><option value="Other">Other</option>
            </select>
          </Field>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setSaleTarget(null)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Record Sale</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
