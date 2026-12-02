import type { AuditFields, DateOnly, DateTime, ID } from './common';

/* ==========================================================================
   Kat hizmetleri (Housekeeping)
   ========================================================================== */

export const HK_TASK_TYPES = ['departure_clean', 'stayover_clean', 'deep_clean', 'turndown', 'inspection', 'linen_change'] as const;
export type HousekeepingTaskType = (typeof HK_TASK_TYPES)[number];

export const HK_TASK_STATUSES = ['pending', 'in_progress', 'done', 'inspected', 'blocked'] as const;
export type HousekeepingTaskStatus = (typeof HK_TASK_STATUSES)[number];

export interface HousekeepingTask extends AuditFields {
  id: ID;
  date: DateOnly;
  roomId: ID;
  roomNumber: string;
  floor: number;
  type: HousekeepingTaskType;
  status: HousekeepingTaskStatus;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  assignedToId?: ID;
  assignedToName?: string;
  /** Standart sure, personel yuk dengelemesi bu dakikalara gore yapilir. */
  estimatedMinutes: number;
  actualMinutes?: number;
  startedAt?: DateTime;
  completedAt?: DateTime;
  inspectedById?: ID;
  inspectionScore?: number;
  guestPresent: boolean;
  dndActive: boolean;
  notes?: string;
}

export interface LostAndFoundItem extends AuditFields {
  id: ID;
  code: string;
  foundAt: DateTime;
  roomNumber?: string;
  location: string;
  description: string;
  category: string;
  foundByName: string;
  guestId?: ID;
  guestName?: string;
  status: 'stored' | 'claimed' | 'returned' | 'disposed';
  storageLocation: string;
  claimedAt?: DateTime;
  photoUrl?: string;
}

/* ==========================================================================
   Teknik servis (Maintenance)
   ========================================================================== */

export const WORK_ORDER_STATUSES = ['open', 'assigned', 'in_progress', 'on_hold', 'resolved', 'closed'] as const;
export type WorkOrderStatus = (typeof WORK_ORDER_STATUSES)[number];

export const WORK_ORDER_CATEGORIES = ['electrical', 'plumbing', 'hvac', 'furniture', 'electronics', 'it', 'painting', 'other'] as const;
export type WorkOrderCategory = (typeof WORK_ORDER_CATEGORIES)[number];

export interface WorkOrder extends AuditFields {
  id: ID;
  code: string;
  title: string;
  description: string;
  category: WorkOrderCategory;
  priority: 'low' | 'normal' | 'high' | 'critical';
  status: WorkOrderStatus;
  /** Ariza odada ise oda satisa kapatilabilir. */
  roomId?: ID;
  roomNumber?: string;
  location?: string;
  assetId?: ID;
  assetName?: string;
  reportedById: ID;
  reportedByName: string;
  reportedAt: DateTime;
  assignedToId?: ID;
  assignedToName?: string;
  dueAt?: DateTime;
  resolvedAt?: DateTime;
  /** Isin oda satisini engelleyip engellemedigi. */
  blocksRoom: boolean;
  laborMinutes?: number;
  partsCost?: number;
  resolutionNote?: string;
  photoUrls: string[];
}

export interface MaintenanceAsset extends AuditFields {
  id: ID;
  code: string;
  name: string;
  category: string;
  location: string;
  serialNumber?: string;
  vendor?: string;
  purchaseDate?: DateOnly;
  warrantyUntil?: DateOnly;
  /** Periyodik bakim araligi, gun cinsinden. */
  maintenanceIntervalDays: number;
  lastMaintenanceAt?: DateOnly;
  nextMaintenanceAt?: DateOnly;
  status: 'operational' | 'needs_service' | 'under_repair' | 'retired';
}

/* ==========================================================================
   Satis noktasi (POS) — restoran, bar, spa
   ========================================================================== */

export interface PosOutlet extends AuditFields {
  id: ID;
  code: string;
  name: string;
  type: 'restaurant' | 'bar' | 'spa' | 'minibar' | 'room_service' | 'shop';
  /** Varsayilan KDV orani. */
  defaultTaxRate: number;
  isActive: boolean;
  openTime: string;
  closeTime: string;
}

export interface PosProduct extends AuditFields {
  id: ID;
  outletId: ID;
  categoryName: string;
  code: string;
  name: string;
  price: number;
  taxRate: number;
  /** Bu urunun tuketimi hangi stok kalemini dusurur. */
  inventoryItemId?: ID;
  inventoryQtyPerUnit?: number;
  isActive: boolean;
}

export interface PosOrderLine {
  id: ID;
  productId: ID;
  productName: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
  discount: number;
  total: number;
  note?: string;
}

export interface PosOrder extends AuditFields {
  id: ID;
  code: string;
  outletId: ID;
  outletName: string;
  tableName?: string;
  openedAt: DateTime;
  closedAt?: DateTime;
  status: 'open' | 'closed' | 'voided';
  lines: PosOrderLine[];
  subtotal: number;
  taxTotal: number;
  discountTotal: number;
  grandTotal: number;
  /** Odanin folyosuna aktarildiysa ilgili folyo. */
  chargeToFolioId?: ID;
  roomNumber?: string;
  guestName?: string;
  paymentMethod?: string;
  waiterName: string;
  covers: number;
}

/* ==========================================================================
   Stok ve satin alma
   ========================================================================== */

export interface Warehouse extends AuditFields {
  id: ID;
  code: string;
  name: string;
  responsibleName: string;
  isActive: boolean;
}

export interface InventoryItem extends AuditFields {
  id: ID;
  code: string;
  name: string;
  category: string;
  unit: 'adet' | 'kg' | 'lt' | 'paket' | 'kutu';
  warehouseId: ID;
  warehouseName: string;
  quantity: number;
  /** Bu seviyenin altina dusunce otomatik satin alma talebi onerilir. */
  minQuantity: number;
  maxQuantity: number;
  averageCost: number;
  lastPurchasePrice: number;
  totalValue: number;
  supplierId?: ID;
  supplierName?: string;
  expiryDate?: DateOnly;
  isActive: boolean;
}

export interface StockMovement {
  id: ID;
  date: DateTime;
  itemId: ID;
  itemName: string;
  warehouseId: ID;
  type: 'in' | 'out' | 'transfer' | 'waste' | 'count_adjustment';
  quantity: number;
  unitCost: number;
  totalCost: number;
  /** Cikisin nedeni: POS tuketimi, departman talebi, fire. */
  referenceType?: 'purchase_order' | 'pos_order' | 'department_request' | 'manual';
  referenceId?: ID;
  departmentName?: string;
  note?: string;
  createdByName: string;
}

export interface Supplier extends AuditFields {
  id: ID;
  code: string;
  name: string;
  category: string;
  contactName: string;
  phone: string;
  email: string;
  address: string;
  taxNumber: string;
  paymentTermDays: number;
  currentBalance: number;
  rating: number;
  isActive: boolean;
}

export interface PurchaseOrder extends AuditFields {
  id: ID;
  code: string;
  supplierId: ID;
  supplierName: string;
  orderDate: DateOnly;
  expectedDate: DateOnly;
  status: 'draft' | 'sent' | 'partially_received' | 'received' | 'cancelled';
  lines: {
    itemId: ID;
    itemName: string;
    quantity: number;
    receivedQuantity: number;
    unitPrice: number;
    taxRate: number;
    total: number;
  }[];
  subtotal: number;
  taxTotal: number;
  grandTotal: number;
  requestedByName: string;
  approvedByName?: string;
  note?: string;
}
