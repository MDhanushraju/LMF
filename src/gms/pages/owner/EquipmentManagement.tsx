import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Box,
  Download,
  Dumbbell,
  Edit3,
  Eye,
  FolderPlus,
  HeartPulse,
  IndianRupee,
  Layers,
  Package,
  Plus,
  RotateCcw,
  Search,
  Shield,
  Trash2,
  Wrench,
  Zap,
  CheckCircle2,
  Ban,
} from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useBranchScope } from '../../hooks/useBranchScope';
import {
  DEFAULT_EQUIPMENT_CATEGORIES,
  computeEquipmentMetrics,
  resolveCategoryId,
  statusTone,
} from '../../equipmentUtils';
import type {
  EquipmentCategoryIconKey,
  EquipmentRecord,
  EquipmentStatus,
} from '../../types';
import { exportCsv, formatDateDMY, formatINR, formatINRCompact, todayIso } from '../../utils';
import {
  Field,
  KpiCard,
  Modal,
  PageHeader,
  SectionCard,
  SegmentedControl,
  StatusBadge,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  selectCls,
  selectCompactCls,
  tableTdCls,
  tableThCls,
} from '../../components/UiPrimitives';
import { EquipmentDetailsModal } from './EquipmentDetailsModal';
import { EquipmentMaintenanceView } from './EquipmentMaintenanceView';

type PageView = 'inventory' | 'maintenance' | 'archived';
type SortKey = 'name' | 'cost_desc' | 'cost_asc' | 'qty_desc' | 'lifetime_desc';
type PurchaseWindow = 'ALL' | 'THIS_YEAR' | 'LAST_12M' | 'OLDER';

function CategoryIcon({
  iconKey,
  className = 'h-5 w-5',
}: {
  iconKey: EquipmentCategoryIconKey;
  className?: string;
}) {
  switch (iconKey) {
    case 'dumbbell':
      return <Dumbbell className={className} />;
    case 'heart-pulse':
      return <HeartPulse className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'layers':
      return <Layers className={className} />;
    default:
      return <Box className={className} />;
  }
}

export function EquipmentManagement() {
  const {
    db,
    addEquipment,
    updateEquipment,
    deleteOrArchiveEquipment,
    restoreEquipment,
    addEquipmentCategory,
  } = useGms();
  const { isOwner, lockedBranchId, accessibleBranches } = useBranchScope();

  const [view, setView] = useState<PageView>('inventory');
  const [branchFilter, setBranchFilter] = useState<string>(lockedBranchId ?? 'ALL');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | EquipmentStatus>('ALL');
  const [purchaseFilter, setPurchaseFilter] = useState<PurchaseWindow>('ALL');
  const [sortBy, setSortBy] = useState<SortKey>('lifetime_desc');

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<EquipmentRecord | null>(null);
  const [viewing, setViewing] = useState<EquipmentRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EquipmentRecord | null>(null);
  const [catModalOpen, setCatModalOpen] = useState(false);

  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const categories = db.equipmentCategories?.length
    ? db.equipmentCategories
    : DEFAULT_EQUIPMENT_CATEGORIES;
  const maintenanceHistory = db.equipmentMaintenanceHistory ?? [];
  const purchaseHistory = db.equipmentPurchaseHistory ?? [];

  const activeBranchFilter = isOwner ? branchFilter : lockedBranchId ?? 'ALL';
  const branchName = (id: string) => db.branches.find((b) => b.id === id)?.name ?? id;

  // All non-archived items within branch scope
  const scopedActive = useMemo(
    () =>
      db.equipment.filter(
        (eq) =>
          !eq.archived &&
          (activeBranchFilter === 'ALL' || eq.branchId === activeBranchFilter)
      ),
    [db.equipment, activeBranchFilter]
  );

  const scopedArchived = useMemo(
    () =>
      db.equipment.filter(
        (eq) =>
          eq.archived &&
          (activeBranchFilter === 'ALL' || eq.branchId === activeBranchFilter)
      ),
    [db.equipment, activeBranchFilter]
  );

  // Enrich active items with live computed availability & lifetime cost metrics
  const enrichedActive = useMemo(
    () =>
      scopedActive.map((eq) => ({
        eq,
        categoryId: resolveCategoryId(eq, categories),
        metrics: computeEquipmentMetrics(eq, maintenanceHistory, purchaseHistory),
      })),
    [scopedActive, categories, maintenanceHistory, purchaseHistory]
  );

  // 6 Dynamic KPI Summary Cards
  const kpis = useMemo(() => {
    const types = enrichedActive.length;
    const totalUnits = enrichedActive.reduce((s, r) => s + r.metrics.quantity, 0);
    const totalInvestment = enrichedActive.reduce((s, r) => s + r.metrics.totalPurchaseCost, 0);
    const totalMaintSpend = enrichedActive.reduce((s, r) => s + r.metrics.totalMaintenanceCost, 0);
    const availableUnits = enrichedActive.reduce((s, r) => s + r.metrics.availableQuantity, 0);
    const maintUnits = enrichedActive.reduce((s, r) => s + r.metrics.underMaintenance, 0);
    const unavailableUnits = enrichedActive.reduce((s, r) => {
      if (r.metrics.status === 'Retired' || r.metrics.status === 'Unavailable') {
        return s + Math.max(0, r.metrics.quantity - r.metrics.underMaintenance);
      }
      return s;
    }, 0);
    return {
      types,
      totalUnits,
      totalInvestment,
      totalMaintSpend,
      availableUnits,
      maintUnits,
      unavailableUnits,
    };
  }, [enrichedActive]);

  // Category Cards Aggregation
  const categoryStats = useMemo(() => {
    return categories.map((cat) => {
      const items = enrichedActive.filter((r) => r.categoryId === cat.id);
      return {
        category: cat,
        types: items.length,
        totalQty: items.reduce((s, r) => s + r.metrics.quantity, 0),
        totalValue: items.reduce((s, r) => s + r.metrics.totalPurchaseCost, 0),
        available: items.reduce((s, r) => s + r.metrics.availableQuantity, 0),
        underMaint: items.reduce((s, r) => s + r.metrics.underMaintenance, 0),
      };
    });
  }, [categories, enrichedActive]);

  // Filtered + Sorted Table Rows
  const tableRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const nowYear = new Date().getFullYear();
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);
    const twelveStr = twelveMonthsAgo.toISOString().slice(0, 10);

    return enrichedActive
      .filter(({ eq, categoryId, metrics }) => {
        if (selectedCategoryId !== 'ALL' && categoryId !== selectedCategoryId) return false;
        if (statusFilter !== 'ALL' && metrics.status !== statusFilter) return false;
        if (purchaseFilter === 'THIS_YEAR' && !eq.purchaseDate.startsWith(String(nowYear))) {
          return false;
        }
        if (purchaseFilter === 'LAST_12M' && eq.purchaseDate < twelveStr) return false;
        if (purchaseFilter === 'OLDER' && eq.purchaseDate >= twelveStr) return false;
        if (
          q &&
          !`${eq.id} ${eq.name} ${eq.brand ?? ''} ${eq.category} ${eq.weightOrCapacity ?? ''} ${eq.description ?? ''}`
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'cost_desc':
            return b.metrics.totalPurchaseCost - a.metrics.totalPurchaseCost;
          case 'cost_asc':
            return a.metrics.totalPurchaseCost - b.metrics.totalPurchaseCost;
          case 'qty_desc':
            return b.metrics.quantity - a.metrics.quantity;
          case 'lifetime_desc':
            return b.metrics.lifetimeCost - a.metrics.lifetimeCost;
          default:
            return a.eq.name.localeCompare(b.eq.name);
        }
      });
  }, [enrichedActive, selectedCategoryId, statusFilter, purchaseFilter, search, sortBy]);

  // Add / Edit Equipment Form State
  const [form, setForm] = useState({
    name: '',
    categoryId: categories[0]?.id ?? 'CAT-STR',
    brand: '',
    quantity: '1',
    weightOrCapacity: '',
    purchaseCost: '0',
    purchaseDate: todayIso(),
    branchId: lockedBranchId ?? 'BR-KMN',
    warranty: '',
    vendor: '',
    invoiceNo: '',
    imageUrl: '',
    description: '',
    condition: 'Excellent' as EquipmentRecord['condition'],
    nextMaintenance: todayIso(),
    issues: 'None',
    retired: false,
  });

  const [catForm, setCatForm] = useState({
    name: '',
    description: '',
    iconKey: 'box' as EquipmentCategoryIconKey,
  });

  const selectedFormCategory = categories.find((c) => c.id === form.categoryId) ?? categories[0];
  const liveTotalCost = Math.max(0, Number(form.quantity) || 0) * Math.max(0, Number(form.purchaseCost) || 0);

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      categoryId: selectedCategoryId !== 'ALL' ? selectedCategoryId : categories[0]?.id ?? 'CAT-STR',
      brand: '',
      quantity: '1',
      weightOrCapacity: '',
      purchaseCost: '',
      purchaseDate: todayIso(),
      branchId: lockedBranchId ?? (activeBranchFilter !== 'ALL' ? activeBranchFilter : 'BR-KMN'),
      warranty: '',
      vendor: '',
      invoiceNo: '',
      imageUrl: '',
      description: '',
      condition: 'Excellent',
      nextMaintenance: todayIso(),
      issues: 'None',
      retired: false,
    });
    setFormOpen(true);
  };

  const openEdit = (eq: EquipmentRecord) => {
    setEditing(eq);
    setForm({
      name: eq.name,
      categoryId: resolveCategoryId(eq, categories),
      brand: eq.brand ?? '',
      quantity: String(eq.quantity ?? 1),
      weightOrCapacity: eq.weightOrCapacity ?? '',
      purchaseCost: String(eq.purchaseCost ?? 0),
      purchaseDate: eq.purchaseDate,
      branchId: eq.branchId,
      warranty: eq.warranty ?? '',
      vendor: '',
      invoiceNo: '',
      imageUrl: eq.imageUrl ?? '',
      description: eq.description ?? '',
      condition: eq.condition,
      nextMaintenance: eq.nextMaintenance,
      issues: eq.issues,
      retired: Boolean(eq.retired),
    });
    setFormOpen(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      showToast('Please choose an image smaller than 1.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((f) => ({ ...f, imageUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveEquipment = (e: React.FormEvent) => {
    e.preventDefault();
    const cat = categories.find((c) => c.id === form.categoryId);
    const payload: Omit<EquipmentRecord, 'id'> = {
      name: form.name.trim(),
      category: cat?.name ?? 'Other Equipment',
      categoryId: form.categoryId,
      brand: form.brand.trim() || 'Commercial Grade',
      quantity: Math.max(1, Number(form.quantity) || 1),
      weightOrCapacity: form.weightOrCapacity.trim() || undefined,
      purchaseCost: Math.max(0, Number(form.purchaseCost) || 0),
      purchaseDate: form.purchaseDate,
      branchId: isOwner ? form.branchId : lockedBranchId ?? form.branchId,
      warranty: form.warranty.trim() || 'Standard warranty',
      description: form.description.trim() || undefined,
      imageUrl: form.imageUrl.trim() || undefined,
      condition: form.condition,
      retired: form.retired,
      lastMaintenance: editing?.lastMaintenance ?? todayIso(),
      nextMaintenance: form.nextMaintenance || todayIso(),
      issues: form.issues.trim() || 'None',
    };

    if (editing) {
      updateEquipment(editing.id, payload);
      showToast(`Updated ${payload.name}`);
    } else {
      addEquipment(payload, { vendor: form.vendor, invoiceNo: form.invoiceNo });
      showToast(`Added ${payload.name} to inventory`);
    }
    setFormOpen(false);
  };

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catForm.name.trim()) return;
    const created = addEquipmentCategory({
      name: catForm.name.trim(),
      description: catForm.description.trim() || 'Custom equipment category.',
      iconKey: catForm.iconKey,
      presets: [],
    });
    setCatModalOpen(false);
    setCatForm({ name: '', description: '', iconKey: 'box' });
    setSelectedCategoryId(created.id);
    showToast(`Created category "${created.name}"`);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const res = deleteOrArchiveEquipment(deleteTarget.id);
    showToast(
      res.mode === 'archived'
        ? `${deleteTarget.name} archived — maintenance & purchase history preserved.`
        : `${deleteTarget.name} removed permanently.`
    );
    setDeleteTarget(null);
  };

  const handleExportCsv = () => {
    exportCsv(
      `lmf-equipment-inventory-${todayIso()}.csv`,
      [
        'Equipment ID',
        'Name',
        'Category',
        'Brand',
        'Quantity',
        'Weight / Capacity',
        'Unit Cost (INR)',
        'Total Purchase Cost (INR)',
        'Maintenance Cost (INR)',
        'Lifetime Cost (INR)',
        'Breakdowns',
        'Purchase Date',
        'Branch',
        'Available Qty',
        'Under Maintenance',
        'Status',
        'Warranty',
      ],
      tableRows.map(({ eq, metrics }) => [
        eq.id,
        eq.name,
        eq.category,
        eq.brand ?? '',
        metrics.quantity,
        eq.weightOrCapacity ?? '',
        metrics.purchaseCost,
        metrics.totalPurchaseCost,
        metrics.totalMaintenanceCost,
        metrics.lifetimeCost,
        metrics.maintenanceCount,
        formatDateDMY(eq.purchaseDate),
        branchName(eq.branchId),
        metrics.availableQuantity,
        metrics.underMaintenance,
        metrics.status,
        eq.warranty ?? '',
      ])
    );
    showToast('Exported filtered inventory to CSV.');
  };

  const deleteHasHistory = deleteTarget
    ? maintenanceHistory.some((m) => m.equipmentId === deleteTarget.id) ||
      purchaseHistory.some((p) => p.equipmentId === deleteTarget.id)
    : false;

  return (
    <div className="space-y-6 w-full">
      {/* Feedback Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-xl bg-[#1C1C1E] border border-[#E32636]/45 text-[14px] font-medium text-white shadow-[0_20px_50px_-10px_rgba(0,0,0,0.9)] flex items-center gap-2.5"
        >
          <CheckCircle2 className="h-4.5 w-4.5 text-emerald-400 shrink-0" />
          {toast}
        </div>
      )}

      {/* Header */}
      <PageHeader
        eyebrow="Facility Inventory"
        title="Equipment Management"
        subtitle="Category-based asset inventory, live availability, repeat-breakdown tracking, and lifetime machine cost."
        actions={
          <>
            {isOwner && (
              <select
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                className={selectCompactCls}
                aria-label="Filter by branch"
              >
                <option value="ALL">All Branches</option>
                {accessibleBranches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            )}
            <button type="button" onClick={() => setCatModalOpen(true)} className={btnSecondaryCls}>
              <FolderPlus className="h-4 w-4" /> New Category
            </button>
            <button type="button" onClick={handleExportCsv} className={btnSecondaryCls}>
              <Download className="h-4 w-4" /> Export CSV
            </button>
            <button type="button" onClick={openAdd} className={btnPrimaryCls}>
              <Plus className="h-4 w-4" /> Add Equipment
            </button>
          </>
        }
      />

      {/* Primary Page View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <SegmentedControl<PageView>
          layoutId="eq-main-view"
          value={view}
          onChange={setView}
          options={[
            { label: 'Inventory', value: 'inventory', icon: <Dumbbell className="h-4 w-4" /> },
            {
              label: `Maintenance History (${maintenanceHistory.filter((m) => activeBranchFilter === 'ALL' || m.branchId === activeBranchFilter).length})`,
              value: 'maintenance',
              icon: <Wrench className="h-4 w-4" />,
            },
            ...(scopedArchived.length > 0
              ? [
                  {
                    label: `Archived (${scopedArchived.length})`,
                    value: 'archived' as PageView,
                    icon: <Archive className="h-4 w-4" />,
                  },
                ]
              : []),
          ]}
        />
      </div>

      {/* VIEW 1: CATEGORY-BASED INVENTORY */}
      {view === 'inventory' && (
        <div className="space-y-6">
          {/* 6 Dynamic Inventory KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 gap-4">
            <KpiCard
              label="Equipment Types"
              value={kpis.types}
              sub={`${categories.length} categories`}
              icon={<Dumbbell className="h-5 w-5" />}
            />
            <KpiCard
              label="Total Units"
              value={kpis.totalUnits}
              sub={activeBranchFilter === 'ALL' ? 'Both clubs' : branchName(activeBranchFilter)}
              icon={<Package className="h-5 w-5" />}
            />
            <KpiCard
              label="Purchase Investment"
              value={formatINRCompact(kpis.totalInvestment)}
              sub={`+${formatINRCompact(kpis.totalMaintSpend)} repairs`}
              icon={<IndianRupee className="h-5 w-5" />}
            />
            <KpiCard
              label="Available Units"
              value={kpis.availableUnits}
              sub="Ready on gym floor"
              icon={<CheckCircle2 className="h-5 w-5" />}
            />
            <KpiCard
              label="Under Maintenance"
              value={kpis.maintUnits}
              sub="Active service tickets"
              icon={<Wrench className="h-5 w-5" />}
              accent={kpis.maintUnits > 0}
            />
            <KpiCard
              label="Unavailable / Retired"
              value={kpis.unavailableUnits}
              sub={`${scopedArchived.length} archived`}
              icon={<Ban className="h-5 w-5" />}
            />
          </div>

          {/* Category Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-7 gap-3.5">
            {/* All Categories Card */}
            <button
              type="button"
              onClick={() => setSelectedCategoryId('ALL')}
              className={`text-left rounded-2xl p-4 border transition-all cursor-pointer flex flex-col justify-between gap-3 relative overflow-hidden ${
                selectedCategoryId === 'ALL'
                  ? 'bg-[#202024] border-[#E32636] ring-1 ring-[#E32636]/40'
                  : 'gms-card hover:border-white/[0.16]'
              }`}
            >
              {selectedCategoryId === 'ALL' && (
                <span className="absolute top-0 inset-x-0 h-[2px] bg-[#E32636]" />
              )}
              <div className="flex items-center justify-between gap-2">
                <span className="h-9 w-9 rounded-xl bg-[#E32636]/14 border border-[#E32636]/30 text-[#E32636] flex items-center justify-center">
                  <Package className="h-4.5 w-4.5" />
                </span>
                <span className="text-[12px] font-semibold text-[#8E8E93] tabular-nums">
                  {kpis.types} types
                </span>
              </div>
              <div>
                <div className="text-[14.5px] font-semibold text-white leading-snug">All Categories</div>
                <div className="mt-1 text-[13px] font-bold text-white tabular-nums">
                  {formatINRCompact(kpis.totalInvestment)}
                </div>
              </div>
              <div className="flex items-center justify-between text-[11.5px] text-[#8E8E93] pt-2 border-t border-white/[0.06]">
                <span>{kpis.availableUnits}/{kpis.totalUnits} avail</span>
                <span className={kpis.maintUnits > 0 ? 'text-amber-300 font-semibold' : ''}>
                  {kpis.maintUnits} maint
                </span>
              </div>
            </button>

            {categoryStats.map(({ category, types, totalQty, totalValue, available, underMaint }) => {
              const active = selectedCategoryId === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => setSelectedCategoryId(category.id)}
                  className={`text-left rounded-2xl p-4 border transition-all cursor-pointer flex flex-col justify-between gap-3 relative overflow-hidden ${
                    active
                      ? 'bg-[#202024] border-[#E32636] ring-1 ring-[#E32636]/40'
                      : 'gms-card hover:border-white/[0.16]'
                  }`}
                >
                  {active && <span className="absolute top-0 inset-x-0 h-[2px] bg-[#E32636]" />}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`h-9 w-9 rounded-xl border flex items-center justify-center ${
                        active
                          ? 'bg-[#E32636]/14 border-[#E32636]/30 text-[#E32636]'
                          : 'bg-white/[0.05] border-white/[0.09] text-[#D4D4D8]'
                      }`}
                    >
                      <CategoryIcon iconKey={category.iconKey} className="h-4.5 w-4.5" />
                    </span>
                    <span className="text-[12px] font-semibold text-[#8E8E93] tabular-nums">
                      {types} {types === 1 ? 'type' : 'types'}
                    </span>
                  </div>
                  <div>
                    <div className="text-[14px] font-semibold text-white leading-snug line-clamp-2 min-h-[38px]">
                      {category.name}
                    </div>
                    <div className="mt-1 text-[13px] font-bold text-white tabular-nums">
                      {formatINRCompact(totalValue)}
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11.5px] text-[#8E8E93] pt-2 border-t border-white/[0.06]">
                    <span>{available}/{totalQty} avail</span>
                    <span className={underMaint > 0 ? 'text-amber-300 font-semibold' : ''}>
                      {underMaint} maint
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Filters & Inventory Table */}
          <SectionCard
            title={
              selectedCategoryId === 'ALL'
                ? 'All Equipment Inventory'
                : categories.find((c) => c.id === selectedCategoryId)?.name ?? 'Equipment'
            }
            subtitle={`${tableRows.length} equipment ${tableRows.length === 1 ? 'type' : 'types'} shown · Click any row for lifetime maintenance & purchase history`}
            padded={false}
          >
            {/* Toolbar */}
            <div className="p-4 sm:p-5 border-b border-white/[0.06] flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[230px]">
                <Search className="h-4 w-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search ID, name, brand, or weight..."
                  className={`${inputCls} h-11 pl-10 text-[14.5px]`}
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                className={selectCompactCls}
                aria-label="Filter by availability"
              >
                <option value="ALL">All Statuses</option>
                <option value="Available">Available</option>
                <option value="Limited Availability">Limited Availability</option>
                <option value="Under Maintenance">Under Maintenance</option>
                <option value="Unavailable">Unavailable</option>
                <option value="Retired">Retired</option>
              </select>

              <select
                value={purchaseFilter}
                onChange={(e) => setPurchaseFilter(e.target.value as PurchaseWindow)}
                className={selectCompactCls}
                aria-label="Filter by purchase date"
              >
                <option value="ALL">All Purchase Dates</option>
                <option value="THIS_YEAR">This Year</option>
                <option value="LAST_12M">Last 12 Months</option>
                <option value="OLDER">Older than 12 Months</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                className={selectCompactCls}
                aria-label="Sort equipment"
              >
                <option value="lifetime_desc">Sort: Lifetime Cost ↓</option>
                <option value="cost_desc">Sort: Purchase Cost ↓</option>
                <option value="cost_asc">Sort: Purchase Cost ↑</option>
                <option value="qty_desc">Sort: Quantity ↓</option>
                <option value="name">Sort: Name A–Z</option>
              </select>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[780px]">
                <thead>
                  <tr>
                    <th className={`${tableThCls} px-4`}>Equipment</th>
                    <th className={`${tableThCls} px-3`}>Units</th>
                    <th className={`${tableThCls} px-3 text-right`}>Investment</th>
                    <th className={`${tableThCls} px-3`}>Branch</th>
                    <th className={`${tableThCls} px-3`}>Status</th>
                    <th className={`${tableThCls} px-4 text-right`}>Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {tableRows.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-[#8E8E93] text-[15px]">
                        No equipment matches the selected category or filters.
                      </td>
                    </tr>
                  ) : (
                    tableRows.map(({ eq, metrics }) => (
                      <tr
                        key={eq.id}
                        onClick={() => setViewing(eq)}
                        className="hover:bg-white/[0.03] transition-colors cursor-pointer"
                      >
                        <td className={`${tableTdCls} px-4 max-w-[320px]`}>
                          <div className="flex items-center gap-3">
                            {eq.imageUrl ? (
                              <img
                                src={eq.imageUrl}
                                alt={eq.name}
                                className="h-10 w-10 rounded-xl object-cover border border-white/10 shrink-0"
                              />
                            ) : (
                              <span className="h-10 w-10 rounded-xl bg-white/[0.045] border border-white/[0.08] flex items-center justify-center text-[#D4D4D8] shrink-0">
                                <Dumbbell className="h-4.5 w-4.5" />
                              </span>
                            )}
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-semibold text-white truncate">{eq.name}</span>
                                {metrics.isRepeatBreakdown && (
                                  <span
                                    title="Repeat breakdown machine"
                                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-500/14 border border-amber-500/30 text-[11px] font-semibold text-amber-300 shrink-0"
                                  >
                                    <AlertTriangle className="h-3 w-3" /> {metrics.maintenanceCount}×
                                  </span>
                                )}
                              </div>
                              <div className="text-[12px] text-[#8E8E93] truncate">
                                <span className="font-mono text-[#A0A0A0]">{eq.id}</span> ·{' '}
                                {eq.brand ?? 'Commercial'}
                                {eq.weightOrCapacity ? ` · ${eq.weightOrCapacity}` : ''}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className={`${tableTdCls} px-3 whitespace-nowrap`}>
                          <div className="font-semibold text-white tabular-nums">
                            {metrics.availableQuantity} / {metrics.quantity}
                          </div>
                          <div className="text-[12px] text-[#8E8E93]">
                            {metrics.underMaintenance > 0 ? (
                              <span className="text-amber-300 font-medium">
                                {metrics.underMaintenance} in maint
                              </span>
                            ) : (
                              'All active'
                            )}
                          </div>
                        </td>
                        <td className={`${tableTdCls} px-3 text-right whitespace-nowrap`}>
                          <div className="font-semibold text-white tabular-nums">
                            {formatINR(metrics.totalPurchaseCost)}
                          </div>
                          <div className="text-[12px] text-[#8E8E93] tabular-nums">
                            {formatINR(metrics.purchaseCost)}/u
                            {metrics.totalMaintenanceCost > 0 && (
                              <span className="text-[#ff6b78]">
                                {' '}
                                · +{formatINRCompact(metrics.totalMaintenanceCost)}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className={`${tableTdCls} px-3 whitespace-nowrap`}>
                          <div className="text-white font-medium text-[13.5px]">{branchName(eq.branchId)}</div>
                          <div className="text-[12px] text-[#8E8E93]">
                            {formatDateDMY(eq.purchaseDate)}
                          </div>
                        </td>
                        <td className={`${tableTdCls} px-3`}>
                          <StatusBadge label={metrics.status} tone={statusTone(metrics.status)} />
                        </td>
                        <td
                          className={`${tableTdCls} px-3 text-right whitespace-nowrap`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              title="View details & history"
                              aria-label={`View ${eq.name}`}
                              onClick={() => setViewing(eq)}
                              className="h-8.5 w-8.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.1] inline-flex items-center justify-center text-[#D4D4D8] hover:text-white cursor-pointer"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              title="Edit equipment"
                              aria-label={`Edit ${eq.name}`}
                              onClick={() => openEdit(eq)}
                              className="h-8.5 w-8.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.1] inline-flex items-center justify-center text-[#D4D4D8] hover:text-white cursor-pointer"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              title="Delete or archive equipment"
                              aria-label={`Delete ${eq.name}`}
                              onClick={() => setDeleteTarget(eq)}
                              className="h-8.5 w-8.5 rounded-lg bg-white/[0.05] hover:bg-[#E32636]/20 border border-white/[0.1] hover:border-[#E32636]/45 inline-flex items-center justify-center text-[#D4D4D8] hover:text-[#ff6b78] cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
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

      {/* VIEW 2: SEPARATE EQUIPMENT MAINTENANCE HISTORY */}
      {view === 'maintenance' && (
        <EquipmentMaintenanceView
          branchFilter={activeBranchFilter}
          onInspectEquipment={(eq) => setViewing(eq)}
        />
      )}

      {/* VIEW 3: ARCHIVED (SOFT-DELETED) ITEMS */}
      {view === 'archived' && (
        <SectionCard
          title="Archived Equipment"
          subtitle="Soft-deleted assets retained so historical maintenance and purchase records stay intact."
          padded={false}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[760px]">
              <thead>
                <tr>
                  <th className={tableThCls}>Equipment</th>
                  <th className={tableThCls}>Branch</th>
                  <th className={tableThCls}>Archived On</th>
                  <th className={`${tableThCls} text-right`}>Lifetime Cost</th>
                  <th className={`${tableThCls} text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {scopedArchived.map((eq) => {
                  const metrics = computeEquipmentMetrics(eq, maintenanceHistory, purchaseHistory);
                  return (
                    <tr key={eq.id} className="hover:bg-white/[0.025]">
                      <td className={tableTdCls}>
                        <div className="font-semibold text-white">{eq.name}</div>
                        <div className="text-[12.5px] text-[#8E8E93]">
                          {eq.id} · {eq.category}
                        </div>
                      </td>
                      <td className={tableTdCls}>{branchName(eq.branchId)}</td>
                      <td className={tableTdCls}>{formatDateDMY(eq.archivedAt)}</td>
                      <td className={`${tableTdCls} text-right tabular-nums font-semibold`}>
                        {formatINR(metrics.lifetimeCost)}
                      </td>
                      <td className={`${tableTdCls} text-right whitespace-nowrap`}>
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setViewing(eq)}
                            className="h-9 px-3 rounded-lg bg-white/[0.06] border border-white/[0.1] text-[13px] text-white cursor-pointer"
                          >
                            History
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              restoreEquipment(eq.id);
                              showToast(`Restored ${eq.name} to active inventory.`);
                            }}
                            className="h-9 px-3 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-[13px] font-semibold text-emerald-300 inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <RotateCcw className="h-3.5 w-3.5" /> Restore
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}

      {/* DETAILS MODAL */}
      <EquipmentDetailsModal
        equipment={viewing}
        onClose={() => setViewing(null)}
        onEdit={(eq) => openEdit(eq)}
      />

      {/* ADD / EDIT EQUIPMENT MODAL */}
      <Modal
        open={formOpen}
        title={editing ? `Edit ${editing.name}` : 'Add New Equipment'}
        subtitle="Total purchase cost is calculated automatically from Quantity × Cost per Unit."
        onClose={() => setFormOpen(false)}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSaveEquipment} className="space-y-5">
          {/* Category + Preset Quick Pick */}
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Category">
              <select
                className={selectCls}
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Equipment Name">
              <input
                required
                placeholder="e.g., Fixed-Weight Hex Dumbbells"
                className={inputCls}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </Field>
          </div>

          {!editing && selectedFormCategory?.presets && selectedFormCategory.presets.length > 0 && (
            <div className="space-y-2">
              <div className="text-[12px] font-medium text-[#8E8E93]">
                Quick-pick presets for {selectedFormCategory.name}
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-[86px] overflow-y-auto pr-1">
                {selectedFormCategory.presets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setForm({ ...form, name: preset })}
                    className={`px-2.5 py-1 rounded-lg text-[12px] border transition-colors cursor-pointer ${
                      form.name === preset
                        ? 'bg-[#E32636]/20 border-[#E32636] text-white'
                        : 'bg-[#121214] border-white/[0.08] text-[#B4B4BC] hover:border-white/[0.25] hover:text-white'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Field label="Brand / Manufacturer">
              <input
                placeholder="e.g., Jerai Fitness"
                className={inputCls}
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
              />
            </Field>
            <Field label="Quantity">
              <input
                type="number"
                min={1}
                required
                className={inputCls}
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              />
            </Field>
            <Field label="Weight / Capacity" hint="Optional">
              <input
                placeholder="e.g., 10 kg or 150 kg max"
                className={inputCls}
                value={form.weightOrCapacity}
                onChange={(e) => setForm({ ...form, weightOrCapacity: e.target.value })}
              />
            </Field>
          </div>

          <div className="grid sm:grid-cols-3 gap-4 items-end">
            <Field label="Purchase Cost / Unit (₹)">
              <input
                type="number"
                min={0}
                required
                placeholder="1500"
                className={inputCls}
                value={form.purchaseCost}
                onChange={(e) => setForm({ ...form, purchaseCost: e.target.value })}
              />
            </Field>
            <Field label="Purchase Date">
              <input
                type="date"
                required
                className={inputCls}
                value={form.purchaseDate}
                onChange={(e) => setForm({ ...form, purchaseDate: e.target.value })}
              />
            </Field>
            <div className="h-12 px-4 rounded-xl bg-[#E32636]/12 border border-[#E32636]/30 flex items-center justify-between">
              <span className="text-[12.5px] font-medium text-[#E4E4E7]">Total Cost</span>
              <span className="text-[16px] font-bold text-white tabular-nums">
                {formatINR(liveTotalCost)}
              </span>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Field label="Branch">
              <select
                disabled={!isOwner}
                className={selectCls}
                value={form.branchId}
                onChange={(e) => setForm({ ...form, branchId: e.target.value })}
              >
                {accessibleBranches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Condition">
              <select
                className={selectCls}
                value={form.condition}
                onChange={(e) =>
                  setForm({ ...form, condition: e.target.value as EquipmentRecord['condition'] })
                }
              >
                <option value="Excellent">Excellent</option>
                <option value="Good">Good</option>
                <option value="Needs Service">Needs Service</option>
                <option value="Out of Order">Out of Order</option>
              </select>
            </Field>
            <Field label="Next Service Due">
              <input
                type="date"
                className={inputCls}
                value={form.nextMaintenance}
                onChange={(e) => setForm({ ...form, nextMaintenance: e.target.value })}
              />
            </Field>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Warranty Information">
              <input
                placeholder="e.g., 2 Years (Exp 15/01/2028)"
                className={inputCls}
                value={form.warranty}
                onChange={(e) => setForm({ ...form, warranty: e.target.value })}
              />
            </Field>
            <Field label="Equipment Image" hint="URL or upload">
              <div className="flex gap-2">
                <input
                  placeholder="https://... or upload"
                  className={inputCls}
                  value={form.imageUrl.startsWith('data:') ? '' : form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                />
                <label className={`${btnSecondaryCls} h-12 shrink-0 px-4`}>
                  Upload
                  <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                </label>
              </div>
            </Field>
          </div>

          {!editing && (
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Vendor / Supplier" hint="Optional">
                <input
                  placeholder="e.g., Jerai Fitness Bengaluru"
                  className={inputCls}
                  value={form.vendor}
                  onChange={(e) => setForm({ ...form, vendor: e.target.value })}
                />
              </Field>
              <Field label="Invoice Number" hint="Optional">
                <input
                  placeholder="e.g., JF/26/104"
                  className={inputCls}
                  value={form.invoiceNo}
                  onChange={(e) => setForm({ ...form, invoiceNo: e.target.value })}
                />
              </Field>
            </div>
          )}

          <Field label="Description / Notes">
            <textarea
              rows={2}
              placeholder="Specs, rack location, usage instructions..."
              className={`${inputCls} h-auto py-3`}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </Field>

          {editing && (
            <label className="flex items-center gap-3 p-3.5 rounded-xl bg-[#121214] border border-white/[0.08] cursor-pointer">
              <input
                type="checkbox"
                checked={form.retired}
                onChange={(e) => setForm({ ...form, retired: e.target.checked })}
                className="h-4 w-4 accent-[#E32636]"
              />
              <span className="text-[14px] text-[#E4E4E7]">
                Mark equipment as <strong>Retired</strong> (sets available quantity to 0 while keeping all records)
              </span>
            </label>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setFormOpen(false)} className={btnSecondaryCls}>
              Cancel
            </button>
            <button type="submit" className={btnPrimaryCls}>
              {editing ? 'Save Changes' : 'Add Equipment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* CREATE CUSTOM CATEGORY MODAL */}
      <Modal
        open={catModalOpen}
        title="Create Equipment Category"
        subtitle="Add custom categories alongside the 6 standard gym equipment groups."
        onClose={() => setCatModalOpen(false)}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleCreateCategory} className="space-y-4">
          <Field label="Category Name">
            <input
              required
              placeholder="e.g., Recovery & Mobility"
              className={inputCls}
              value={catForm.name}
              onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
            />
          </Field>
          <Field label="Description">
            <input
              placeholder="Short description of equipment in this category"
              className={inputCls}
              value={catForm.description}
              onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
            />
          </Field>
          <Field label="Icon">
            <select
              className={selectCls}
              value={catForm.iconKey}
              onChange={(e) =>
                setCatForm({ ...catForm, iconKey: e.target.value as EquipmentCategoryIconKey })
              }
            >
              <option value="dumbbell">Dumbbell (Strength)</option>
              <option value="heart-pulse">Heart Pulse (Cardio)</option>
              <option value="zap">Zap (Functional)</option>
              <option value="shield">Shield (Accessories)</option>
              <option value="layers">Layers (Infrastructure)</option>
              <option value="box">Box (General / Other)</option>
            </select>
          </Field>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setCatModalOpen(false)} className={btnSecondaryCls}>
              Cancel
            </button>
            <button type="submit" className={btnPrimaryCls}>Create Category</button>
          </div>
        </form>
      </Modal>

      {/* DELETE / ARCHIVE CONFIRMATION MODAL */}
      <Modal
        open={Boolean(deleteTarget)}
        title={deleteHasHistory ? 'Archive Equipment?' : 'Delete Equipment?'}
        subtitle={deleteTarget ? `${deleteTarget.id} · ${deleteTarget.name}` : ''}
        onClose={() => setDeleteTarget(null)}
        maxWidth="max-w-md"
      >
        {deleteTarget && (
          <div className="space-y-5">
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[14.5px] text-[#E4E4E7] leading-relaxed">
              {deleteHasHistory ? (
                <>
                  <strong className="text-white">{deleteTarget.name}</strong> has linked
                  maintenance or purchase history. To keep financial &amp; service records intact,
                  it will be <strong className="text-amber-300">archived (soft-deleted)</strong>{' '}
                  and can be restored anytime from the <strong>Archived</strong> tab.
                </>
              ) : (
                <>
                  Are you sure you want to permanently remove{' '}
                  <strong className="text-white">{deleteTarget.name}</strong>? This item has no
                  maintenance or purchase history.
                </>
              )}
            </div>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setDeleteTarget(null)} className={btnSecondaryCls}>
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className={btnPrimaryCls}
              >
                {deleteHasHistory ? 'Archive Equipment' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
