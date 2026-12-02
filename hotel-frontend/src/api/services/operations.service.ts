import type {
  HousekeepingTask,
  HousekeepingTaskStatus,
  InventoryItem,
  LostAndFoundItem,
  MaintenanceAsset,
  Paginated,
  PosOrder,
  PosOutlet,
  PosProduct,
  PurchaseOrder,
  StockMovement,
  Supplier,
  Warehouse,
  WorkOrder,
  WorkOrderStatus,
} from '@/types';
import { matchesSearch, paginate } from '@/lib/utils';
import { dayIso } from '../mock/context';
import { endpoints } from '../endpoints';
import { request } from '../http';
import { db } from '../mock/db';
import { mock, sortBy } from './core';

export interface HousekeeperWorkload {
  employeeId: string;
  employeeName: string;
  assigned: number;
  done: number;
  pending: number;
  estimatedMinutes: number;
  actualMinutes: number;
  efficiency: number;
}

export const housekeepingApi = {
  tasks: (params: { date?: string; status?: string; floor?: number; assignedToId?: string; search?: string } = {}) =>
    request<HousekeepingTask[]>({ method: 'GET', url: endpoints.housekeeping.tasks, params }, () =>
      mock(() => {
        const date = params.date ?? dayIso(0);
        return sortBy(
          db.housekeepingTasks.filter((task) => {
            if (task.date !== date) return false;
            if (params.status && task.status !== params.status) return false;
            if (params.floor && task.floor !== params.floor) return false;
            if (params.assignedToId && task.assignedToId !== params.assignedToId) return false;
            return matchesSearch([task.roomNumber, task.assignedToName], params.search);
          }),
          (task) => Number(task.roomNumber),
        );
      }),
    ),

  updateStatus: (id: string, status: HousekeepingTaskStatus) =>
    request<HousekeepingTask>({ method: 'POST', url: endpoints.housekeeping.updateStatus(id), data: { status } }, () =>
      mock(() => {
        const task = db.housekeepingTasks.find((t) => t.id === id)!;
        task.status = status;
        task.updatedAt = new Date().toISOString();
        if (status === 'in_progress') task.startedAt = task.updatedAt;
        if (status === 'done' || status === 'inspected') {
          task.completedAt = task.updatedAt;
          task.actualMinutes ||= task.estimatedMinutes;
          const room = db.rooms.find((r) => r.id === task.roomId);
          if (room) {
            room.housekeepingStatus = status === 'inspected' ? 'inspected' : 'clean';
            room.status = room.currentStayId ? 'occupied_clean' : status === 'inspected' ? 'inspected' : 'vacant_clean';
            room.lastCleanedAt = task.updatedAt;
          }
        }
        return task;
      }, 260),
    ),

  assign: (taskIds: string[], employeeId: string) =>
    request<{ updated: number }>(
      { method: 'POST', url: endpoints.housekeeping.assign, data: { taskIds, employeeId } },
      () =>
        mock(() => {
          const employee = db.employees.find((e) => e.id === employeeId)!;
          let updated = 0;
          db.housekeepingTasks.forEach((task) => {
            if (!taskIds.includes(task.id)) return;
            task.assignedToId = employee.id;
            task.assignedToName = employee.fullName;
            updated += 1;
          });
          return { updated };
        }, 380),
    ),

  workload: (date = dayIso(0)) =>
    request<HousekeeperWorkload[]>({ method: 'GET', url: endpoints.housekeeping.workload, params: { date } }, () =>
      mock(() => {
        const map = new Map<string, HousekeeperWorkload>();
        db.housekeepingTasks
          .filter((task) => task.date === date && task.assignedToId)
          .forEach((task) => {
            const entry = map.get(task.assignedToId!) ?? {
              employeeId: task.assignedToId!,
              employeeName: task.assignedToName!,
              assigned: 0,
              done: 0,
              pending: 0,
              estimatedMinutes: 0,
              actualMinutes: 0,
              efficiency: 0,
            };
            entry.assigned += 1;
            entry.estimatedMinutes += task.estimatedMinutes;
            entry.actualMinutes += task.actualMinutes ?? 0;
            if (['done', 'inspected'].includes(task.status)) entry.done += 1;
            else entry.pending += 1;
            map.set(task.assignedToId!, entry);
          });

        return [...map.values()]
          .map((entry) => ({
            ...entry,
            efficiency: entry.actualMinutes ? Math.round((entry.estimatedMinutes / entry.actualMinutes) * 100) : 100,
          }))
          .sort((a, b) => b.assigned - a.assigned);
      }, 300),
    ),

  lostAndFound: (params: { search?: string; status?: string } = {}) =>
    request<LostAndFoundItem[]>({ method: 'GET', url: endpoints.housekeeping.lostFound, params }, () =>
      mock(() =>
        sortBy(
          db.lostAndFound.filter((item) => {
            if (params.status && item.status !== params.status) return false;
            return matchesSearch([item.description, item.code, item.roomNumber, item.location], params.search);
          }),
          'foundAt',
          'desc',
        ),
      ),
    ),
};

export const maintenanceApi = {
  workOrders: (
    params: {
      status?: string;
      priority?: string;
      category?: string;
      search?: string;
      page?: number;
      pageSize?: number;
    } = {},
  ) =>
    request<Paginated<WorkOrder>>({ method: 'GET', url: endpoints.maintenance.workOrders, params }, () =>
      mock(() => {
        const filtered = db.workOrders.filter((order) => {
          if (params.status && order.status !== params.status) return false;
          if (params.priority && order.priority !== params.priority) return false;
          if (params.category && order.category !== params.category) return false;
          return matchesSearch(
            [order.code, order.title, order.roomNumber, order.assignedToName, order.location],
            params.search,
          );
        });
        return paginate(sortBy(filtered, 'reportedAt', 'desc'), params.page, params.pageSize ?? 20);
      }),
    ),

  updateStatus: (id: string, payload: { status: WorkOrderStatus; resolutionNote?: string; assignedToId?: string }) =>
    request<WorkOrder>({ method: 'POST', url: endpoints.maintenance.updateStatus(id), data: payload }, () =>
      mock(() => {
        const order = db.workOrders.find((w) => w.id === id)!;
        order.status = payload.status;
        order.updatedAt = new Date().toISOString();
        if (payload.resolutionNote) order.resolutionNote = payload.resolutionNote;
        if (payload.assignedToId) {
          const employee = db.employees.find((e) => e.id === payload.assignedToId);
          order.assignedToId = employee?.id;
          order.assignedToName = employee?.fullName;
        }
        if (['resolved', 'closed'].includes(payload.status)) {
          order.resolvedAt = order.updatedAt;
          if (order.blocksRoom && order.roomId) {
            const room = db.rooms.find((r) => r.id === order.roomId);
            if (room && room.status === 'out_of_order') {
              room.status = 'vacant_dirty';
              room.housekeepingStatus = 'dirty';
              room.outOfOrderReason = undefined;
              room.outOfOrderUntil = undefined;
            }
          }
        }
        return order;
      }, 320),
    ),

  assets: () =>
    request<MaintenanceAsset[]>({ method: 'GET', url: endpoints.maintenance.assets }, () =>
      mock(() => db.maintenanceAssets, 180),
    ),
};

export const posApi = {
  outlets: () =>
    request<PosOutlet[]>({ method: 'GET', url: endpoints.pos.outlets }, () => mock(() => db.posOutlets, 140)),
  products: (outletId?: string) =>
    request<PosProduct[]>({ method: 'GET', url: endpoints.pos.products, params: { outletId } }, () =>
      mock(() => db.posProducts.filter((p) => !outletId || p.outletId === outletId), 160),
    ),
  orders: (params: { outletId?: string; status?: string; search?: string; page?: number; pageSize?: number } = {}) =>
    request<Paginated<PosOrder>>({ method: 'GET', url: endpoints.pos.orders, params }, () =>
      mock(() => {
        const filtered = db.posOrders.filter((order) => {
          if (params.outletId && order.outletId !== params.outletId) return false;
          if (params.status && order.status !== params.status) return false;
          return matchesSearch(
            [order.code, order.roomNumber, order.guestName, order.tableName, order.waiterName],
            params.search,
          );
        });
        return paginate(sortBy(filtered, 'openedAt', 'desc'), params.page, params.pageSize ?? 20);
      }),
    ),
  chargeToRoom: (orderId: string, folioId: string) =>
    request<PosOrder>({ method: 'POST', url: endpoints.pos.chargeToRoom(orderId), data: { folioId } }, () =>
      mock(() => {
        const order = db.posOrders.find((o) => o.id === orderId)!;
        const folio = db.folios.find((f) => f.id === folioId)!;
        order.chargeToFolioId = folio.id;
        order.roomNumber = folio.roomNumber;
        order.guestName = folio.guestName;
        order.status = 'closed';
        order.closedAt = new Date().toISOString();
        folio.chargesTotal += order.subtotal;
        folio.taxTotal += order.taxTotal;
        folio.balance = folio.chargesTotal + folio.taxTotal - folio.paymentsTotal;
        return order;
      }, 420),
    ),
};

export const inventoryApi = {
  items: (
    params: { search?: string; warehouseId?: string; lowStock?: boolean; page?: number; pageSize?: number } = {},
  ) =>
    request<Paginated<InventoryItem>>({ method: 'GET', url: endpoints.inventory.items, params }, () =>
      mock(() => {
        const filtered = db.inventoryItems.filter((item) => {
          if (params.warehouseId && item.warehouseId !== params.warehouseId) return false;
          if (params.lowStock && item.quantity >= item.minQuantity) return false;
          return matchesSearch([item.name, item.code, item.category, item.supplierName], params.search);
        });
        return paginate(filtered, params.page, params.pageSize ?? 20);
      }),
    ),

  warehouses: () =>
    request<Warehouse[]>({ method: 'GET', url: endpoints.inventory.warehouses }, () => mock(() => db.warehouses, 140)),

  movements: (params: { itemId?: string; type?: string; page?: number; pageSize?: number } = {}) =>
    request<Paginated<StockMovement>>({ method: 'GET', url: endpoints.inventory.movements, params }, () =>
      mock(() => {
        const filtered = db.stockMovements.filter((movement) => {
          if (params.itemId && movement.itemId !== params.itemId) return false;
          if (params.type && movement.type !== params.type) return false;
          return true;
        });
        return paginate(sortBy(filtered, 'date', 'desc'), params.page, params.pageSize ?? 25);
      }),
    ),

  purchaseOrders: (params: { status?: string; search?: string; page?: number; pageSize?: number } = {}) =>
    request<Paginated<PurchaseOrder>>({ method: 'GET', url: endpoints.inventory.purchaseOrders, params }, () =>
      mock(() => {
        const filtered = db.purchaseOrders.filter((order) => {
          if (params.status && order.status !== params.status) return false;
          return matchesSearch([order.code, order.supplierName], params.search);
        });
        return paginate(sortBy(filtered, 'orderDate', 'desc'), params.page, params.pageSize ?? 20);
      }),
    ),

  suppliers: (params: { search?: string; page?: number; pageSize?: number } = {}) =>
    request<Paginated<Supplier>>({ method: 'GET', url: endpoints.accounting.suppliers, params }, () =>
      mock(() => {
        const filtered = db.suppliers.filter((supplier) =>
          matchesSearch([supplier.name, supplier.code, supplier.category, supplier.contactName], params.search),
        );
        return paginate(filtered, params.page, params.pageSize ?? 20);
      }),
    ),

  adjustStock: (itemId: string, payload: { quantity: number; type: StockMovement['type']; note?: string }) =>
    request<InventoryItem>({ method: 'POST', url: endpoints.inventory.itemDetail(itemId), data: payload }, () =>
      mock(() => {
        const item = db.inventoryItems.find((i) => i.id === itemId)!;
        const delta = payload.type === 'in' ? payload.quantity : -payload.quantity;
        item.quantity = Math.max(0, item.quantity + delta);
        item.totalValue = Math.round(item.quantity * item.averageCost * 100) / 100;
        item.updatedAt = new Date().toISOString();
        db.stockMovements.unshift({
          id: `mov-${Date.now()}`,
          date: item.updatedAt,
          itemId: item.id,
          itemName: item.name,
          warehouseId: item.warehouseId,
          type: payload.type,
          quantity: payload.quantity,
          unitCost: item.averageCost,
          totalCost: Math.round(item.averageCost * payload.quantity * 100) / 100,
          referenceType: 'manual',
          note: payload.note,
          createdByName: db.demoUser.fullName,
        });
        return item;
      }, 380),
    ),
};
