import { useState } from 'react';
import { Plus, Edit3, Power } from 'lucide-react';
import { useGms } from '../../GmsContext';
import type { ProductServiceRecord } from '../../types';
import { formatINR } from '../../utils';
import { Field, Modal, PageHeader, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls, selectCls } from '../../components/UiPrimitives';

export function ProductsServices() {
  const { db, addProduct, updateProduct } = useGms();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProductServiceRecord | null>(null);
  const [form, setForm] = useState({
    name: '',
    kind: 'Product' as ProductServiceRecord['kind'],
    price: 1000,
    branchAvailability: 'Both' as ProductServiceRecord['branchAvailability'],
    stockOrDuration: '20 units',
    active: true,
  });

  const openAdd = () => {
    setEditing(null);
    setForm({ name: '', kind: 'Product', price: 1000, branchAvailability: 'Both', stockOrDuration: '10 units', active: true });
    setModalOpen(true);
  };

  const openEdit = (p: ProductServiceRecord) => {
    setEditing(p);
    setForm({ name: p.name, kind: p.kind, price: p.price, branchAvailability: p.branchAvailability, stockOrDuration: p.stockOrDuration, active: p.active });
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Retail & Add-ons"
        title="Products & Services"
        subtitle="Manage gym supplements, apparel, add-on services, pricing, and branch availability."
        actions={<button type="button" onClick={openAdd} className={btnPrimaryCls}><Plus className="h-4 w-4" /> Add Item</button>}
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {db.products.map((p) => (
          <div key={p.id} className="gms-card rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <StatusBadge label={p.kind} tone={p.kind === 'Product' ? 'blue' : 'amber'} />
                <StatusBadge label={p.active ? 'Active' : 'Hidden'} tone={p.active ? 'green' : 'grey'} />
              </div>
              <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-white leading-tight">{p.name}</h2>
              <div className="font-display text-3xl font-bold text-[#E32636]">{formatINR(p.price)}</div>
              <div className="text-xs text-[#A0A0A0]">
                {p.stockOrDuration} · Availability: <strong className="text-white">{p.branchAvailability === 'Both' ? 'Both Branches' : p.branchAvailability === 'BR-KMN' ? 'Kammanahalli' : 'HRBR Layout'}</strong>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-white/10">
              <button type="button" onClick={() => openEdit(p)} className={btnSecondaryCls}><Edit3 className="h-3.5 w-3.5" /> Edit</button>
              <button type="button" onClick={() => updateProduct(p.id, { active: !p.active })} className={btnPrimaryCls}><Power className="h-3.5 w-3.5" /> {p.active ? 'Disable' : 'Enable'}</button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={modalOpen} title={editing ? `Edit ${editing.name}` : 'Add Product / Service'} onClose={() => setModalOpen(false)}>
        <form onSubmit={(e) => { e.preventDefault(); editing ? updateProduct(editing.id, form) : addProduct(form); setModalOpen(false); }} className="space-y-4">
          <Field label="Name"><input required className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Type">
              <select className={selectCls} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as ProductServiceRecord['kind'] })}>
                <option value="Product">Product</option>
                <option value="Service">Service</option>
              </select>
            </Field>
            <Field label="Price (INR)"><input type="number" required className={inputCls} value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} /></Field>
            <Field label="Availability">
              <select className={selectCls} value={form.branchAvailability} onChange={(e) => setForm({ ...form, branchAvailability: e.target.value as ProductServiceRecord['branchAvailability'] })}>
                <option value="Both">Both Branches</option>
                <option value="BR-KMN">Kammanahalli Only</option>
                <option value="BR-HRBR">HRBR Layout Only</option>
              </select>
            </Field>
            <Field label="Stock / Duration"><input required className={inputCls} value={form.stockOrDuration} onChange={(e) => setForm({ ...form, stockOrDuration: e.target.value })} /></Field>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Item</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
