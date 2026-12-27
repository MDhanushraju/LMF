import type {
  EquipmentCategoryRecord,
  EquipmentMaintenanceEntry,
  EquipmentPurchaseEntry,
  EquipmentRecord,
  EquipmentStatus,
} from './types';

export const DEFAULT_EQUIPMENT_CATEGORIES: EquipmentCategoryRecord[] = [
  {
    id: 'CAT-STR',
    name: 'Strength Training Equipment',
    description: 'Free weights, racks, cable towers, and plate-loaded machines.',
    iconKey: 'dumbbell',
    presets: [
      'Dumbbells',
      'Fixed-weight dumbbells',
      'Adjustable dumbbells',
      'Barbells',
      'Weight plates',
      'EZ curl bars',
      'Smith machines',
      'Power racks',
      'Squat racks',
      'Bench press machines',
      'Cable crossover machines',
      'Leg press machines',
      'Lat pulldown machines',
      'Chest press machines',
      'Shoulder press machines',
      'Pec deck machines',
      'Leg extension machines',
      'Leg curl machines',
      'Hack squat machines',
      'Functional trainers',
    ],
  },
  {
    id: 'CAT-CARD',
    name: 'Cardio Equipment',
    description: 'Endurance machines for aerobic conditioning and HIIT.',
    iconKey: 'heart-pulse',
    presets: [
      'Treadmills',
      'Exercise bikes',
      'Spin bikes',
      'Elliptical trainers',
      'Rowing machines',
      'Stair climbers',
      'Air bikes',
    ],
  },
  {
    id: 'CAT-FUNC',
    name: 'Functional Training Equipment',
    description: 'Athletic tools for mobility, agility, and metabolic circuits.',
    iconKey: 'zap',
    presets: [
      'Kettlebells',
      'Resistance bands',
      'Medicine balls',
      'Battle ropes',
      'Suspension trainers',
      'Plyometric boxes',
      'Gym mats',
      'Foam rollers',
      'Agility ladders',
      'Weighted sleds',
    ],
  },
  {
    id: 'CAT-FREE',
    name: 'Free Weights and Accessories',
    description: 'Support gear, collars, racks, and lifting accessories.',
    iconKey: 'shield',
    presets: [
      'Weightlifting belts',
      'Lifting straps',
      'Wrist wraps',
      'Ankle weights',
      'Dumbbell racks',
      'Weight plate racks',
      'Barbell collars',
      'Gym gloves',
    ],
  },
  {
    id: 'CAT-INFRA',
    name: 'Flooring and Infrastructure',
    description: 'Gym flooring, storage systems, mirrors, and lockers.',
    iconKey: 'layers',
    presets: [
      'Rubber flooring',
      'Gym mirrors',
      'Storage racks',
      'Gym lockers',
      'Equipment stands',
    ],
  },
  {
    id: 'CAT-OTHER',
    name: 'Other Equipment',
    description: 'Miscellaneous gear and custom facility additions.',
    iconKey: 'box',
    presets: [],
  },
];

export function resolveCategoryId(
  eq: EquipmentRecord,
  categories: EquipmentCategoryRecord[]
): string {
  if (eq.categoryId && categories.some((c) => c.id === eq.categoryId)) {
    return eq.categoryId;
  }
  const lower = eq.category.toLowerCase();
  const exact = categories.find((c) => c.name.toLowerCase() === lower);
  if (exact) return exact.id;
  if (lower.includes('strength')) return 'CAT-STR';
  if (lower.includes('cardio')) return 'CAT-CARD';
  if (lower.includes('functional')) return 'CAT-FUNC';
  if (lower.includes('accessor') || lower.includes('free weight')) return 'CAT-FREE';
  if (lower.includes('floor') || lower.includes('infra')) return 'CAT-INFRA';
  return 'CAT-OTHER';
}

export interface ComputedEquipmentMetrics {
  quantity: number;
  purchaseCost: number;
  totalPurchaseCost: number;
  underMaintenance: number;
  availableQuantity: number;
  status: EquipmentStatus;
  maintenanceCount: number;
  openMaintenanceCount: number;
  totalMaintenanceCost: number;
  lifetimeCost: number;
  isRepeatBreakdown: boolean;
}

export function computeEquipmentMetrics(
  eq: EquipmentRecord,
  maintenanceHistory: EquipmentMaintenanceEntry[],
  purchaseHistory: EquipmentPurchaseEntry[]
): ComputedEquipmentMetrics {
  const itemMaint = maintenanceHistory.filter((m) => m.equipmentId === eq.id);
  const openMaint = itemMaint.filter((m) => m.status !== 'Resolved');

  const itemPurchases = purchaseHistory.filter((p) => p.equipmentId === eq.id);
  const fallbackQty = Math.max(0, eq.quantity ?? 1);
  const fallbackCost = Math.max(0, eq.purchaseCost ?? 0);

  const quantity = fallbackQty;
  const purchaseCost = fallbackCost;

  // Prefer actual purchase ledger total if entries exist; otherwise Qty × Unit Cost
  const totalPurchaseCost =
    itemPurchases.length > 0
      ? itemPurchases.reduce((sum, p) => sum + p.totalCost, 0)
      : quantity * purchaseCost;

  const rawMaintUnits = openMaint.reduce(
    (sum, m) => sum + Math.max(1, m.unitsAffected || 1),
    0
  );
  const underMaintenance = Math.min(quantity, rawMaintUnits);
  const availableQuantity = eq.retired || eq.archived
    ? 0
    : Math.max(0, quantity - underMaintenance);

  let status: EquipmentStatus;
  if (eq.retired) {
    status = 'Retired';
  } else if (availableQuantity === 0 && underMaintenance > 0) {
    status = 'Under Maintenance';
  } else if (availableQuantity === 0) {
    status = 'Unavailable';
  } else if (
    underMaintenance > 0 ||
    (quantity > 1 && availableQuantity <= Math.floor(quantity * 0.35))
  ) {
    status = 'Limited Availability';
  } else {
    status = 'Available';
  }

  const totalMaintenanceCost = itemMaint.reduce((sum, m) => sum + Math.max(0, m.cost || 0), 0);
  const lifetimeCost = totalPurchaseCost + totalMaintenanceCost;

  return {
    quantity,
    purchaseCost,
    totalPurchaseCost,
    underMaintenance,
    availableQuantity,
    status,
    maintenanceCount: itemMaint.length,
    openMaintenanceCount: openMaint.length,
    totalMaintenanceCost,
    lifetimeCost,
    isRepeatBreakdown: itemMaint.length >= 2,
  };
}

export function statusTone(
  status: EquipmentStatus
): 'green' | 'amber' | 'red' | 'grey' {
  switch (status) {
    case 'Available':
      return 'green';
    case 'Limited Availability':
      return 'amber';
    case 'Under Maintenance':
      return 'red';
    case 'Unavailable':
      return 'red';
    case 'Retired':
      return 'grey';
  }
}
