import type {
  HousekeepingTask, InventoryItem, LostAndFoundItem, MaintenanceAsset,
  PosOrder, PosOutlet, PosProduct, PurchaseOrder, StockMovement, Supplier, Warehouse, WorkOrder,
} from '@/types';
import { makeId } from '@/lib/utils';
import { INVENTORY_ITEMS, LOST_FOUND_ITEMS, POS_MENU, SUPPLIER_NAMES, WORK_ORDER_TITLES } from './pools';
import { at, dayIso, money, nowIso, rng } from './context';
import { rooms } from './seed.property';
import { employees, users } from './seed.people';
import { folios, reservations } from './seed.bookings';

const audit = { createdAt: nowIso(), updatedAt: nowIso() };

const housekeepers = employees.filter((e) => e.departmentName === 'Kat Hizmetleri' && e.status === 'active');
const technicians = employees.filter((e) => e.departmentName === 'Teknik Servis' && e.status === 'active');

/* -------------------------------------------------------------------------- */
/* Kat hizmetleri                                                              */
/* -------------------------------------------------------------------------- */

export const housekeepingTasks: HousekeepingTask[] = (() => {
  const list: HousekeepingTask[] = [];
  let counter = 0;

  // Bugun ve dun icin gorev listesi uretilir.
  [-1, 0, 1].forEach((dayOffset) => {
    rooms.forEach((room) => {
      if (room.status === 'out_of_order') return;
      const departing = room.departureDate === dayIso(dayOffset);
      const occupied = room.status.startsWith('occupied');
      if (!departing && !occupied && !rng.bool(0.25)) return;

      counter += 1;
      const type = departing
        ? 'departure_clean'
        : occupied
          ? rng.weighted([['stayover_clean', 78], ['turndown', 14], ['linen_change', 8]] as const)
          : rng.weighted([['inspection', 55], ['deep_clean', 45]] as const);

      const estimated = { departure_clean: 45, stayover_clean: 25, deep_clean: 90, turndown: 12, inspection: 10, linen_change: 20 }[type];
      const status = dayOffset < 0
        ? 'inspected'
        : dayOffset > 0
          ? 'pending'
          : rng.weighted([['done', 34], ['in_progress', 18], ['pending', 38], ['inspected', 8], ['blocked', 2]] as const);

      const assignee = rng.bool(0.88) ? rng.pick(housekeepers) : undefined;

      list.push({
        id: makeId('hk', counter),
        date: dayIso(dayOffset),
        roomId: room.id,
        roomNumber: room.number,
        floor: room.floor,
        type,
        status,
        priority: departing ? rng.weighted([['high', 55], ['urgent', 15], ['normal', 30]] as const) : 'normal',
        assignedToId: assignee?.id,
        assignedToName: assignee?.fullName,
        estimatedMinutes: estimated,
        actualMinutes: ['done', 'inspected'].includes(status) ? estimated + rng.int(-8, 22) : undefined,
        startedAt: status !== 'pending' ? at(dayOffset, rng.int(8, 15), rng.int(0, 59)) : undefined,
        completedAt: ['done', 'inspected'].includes(status) ? at(dayOffset, rng.int(10, 17), rng.int(0, 59)) : undefined,
        inspectedById: status === 'inspected' ? users[4].id : undefined,
        inspectionScore: status === 'inspected' ? rng.int(78, 100) : undefined,
        guestPresent: occupied && rng.bool(0.2),
        dndActive: occupied && rng.bool(0.1),
        notes: rng.bool(0.12) ? rng.pick(['Banyo silikonu kontrol edilmeli', 'Misafir ek havlu istedi', 'Hali lekesi var', 'Minibar yenilenecek']) : undefined,
        ...audit,
      });
    });
  });

  return list;
})();

export const lostAndFound: LostAndFoundItem[] = Array.from({ length: 34 }, (_, index) => {
  const [description, category] = rng.pick(LOST_FOUND_ITEMS);
  const status = rng.weighted([['stored', 52], ['claimed', 18], ['returned', 24], ['disposed', 6]] as const);
  const offset = -rng.int(0, 90);
  return {
    id: makeId('lf', index + 1),
    code: `KE-${String(index + 1).padStart(4, '0')}`,
    foundAt: at(offset, rng.int(9, 18)),
    roomNumber: rng.bool(0.7) ? rng.pick(rooms).number : undefined,
    location: rng.pick(['Oda', 'Lobi', 'Restoran', 'Havuz', 'Spa', 'Otopark', 'Toplanti salonu']),
    description,
    category,
    foundByName: rng.pick(housekeepers).fullName,
    status,
    storageLocation: `Depo Raf ${rng.pick(['A', 'B', 'C'])}-${rng.int(1, 12)}`,
    claimedAt: ['claimed', 'returned'].includes(status) ? at(offset + rng.int(1, 20), 14) : undefined,
    ...audit,
  } satisfies LostAndFoundItem;
});

/* -------------------------------------------------------------------------- */
/* Teknik servis                                                               */
/* -------------------------------------------------------------------------- */

export const maintenanceAssets: MaintenanceAsset[] = [
  ['Merkezi Klima Unitesi 1', 'HVAC', 'Teknik Kat', 180],
  ['Merkezi Klima Unitesi 2', 'HVAC', 'Teknik Kat', 180],
  ['Jenerator 250 kVA', 'Elektrik', 'Teknik Kat', 90],
  ['Asansor A Blok', 'Asansor', 'A Blok', 30],
  ['Asansor B Blok', 'Asansor', 'B Blok', 30],
  ['Havuz Filtreleme Sistemi', 'Havuz', 'Havuz Makine Dairesi', 60],
  ['Sicak Su Kazani', 'Tesisat', 'Teknik Kat', 120],
  ['Camasirhane Kurutma Makinesi', 'Camasirhane', 'Camasirhane', 90],
  ['Mutfak Sogutma Odasi', 'Mutfak', 'Ana Mutfak', 60],
  ['Yangin Algilama Paneli', 'Guvenlik', 'Lobi', 180],
  ['UPS Sistemi', 'Elektrik', 'Sistem Odasi', 365],
  ['Spa Sauna Unitesi', 'Spa', 'Spa', 90],
].map(([name, category, location, interval], index) => {
  const lastOffset = -rng.int(5, Number(interval));
  return {
    id: makeId('asset', index + 1),
    code: `DVR-${String(index + 1).padStart(4, '0')}`,
    name: String(name),
    category: String(category),
    location: String(location),
    serialNumber: `SN${rng.int(100000, 999999)}`,
    vendor: rng.pick(['Daikin Servis', 'Schindler', 'Bosch Profesyonel', 'Aksa Jenerator', 'Yerel Servis']),
    purchaseDate: dayIso(-rng.int(400, 2500)),
    warrantyUntil: dayIso(rng.int(-300, 700)),
    maintenanceIntervalDays: Number(interval),
    lastMaintenanceAt: dayIso(lastOffset),
    nextMaintenanceAt: dayIso(lastOffset + Number(interval)),
    status: rng.weighted([
      ['operational', 76], ['needs_service', 14], ['under_repair', 8], ['retired', 2],
    ] as const),
    ...audit,
  } satisfies MaintenanceAsset;
});

export const workOrders: WorkOrder[] = Array.from({ length: 78 }, (_, index) => {
  const [title, category] = rng.pick(WORK_ORDER_TITLES);
  const room = rng.bool(0.72) ? rng.pick(rooms) : undefined;
  const status = rng.weighted([
    ['open', 18], ['assigned', 14], ['in_progress', 16], ['on_hold', 6], ['resolved', 22], ['closed', 24],
  ] as const);
  const reportedOffset = -rng.int(0, 45);
  const assignee = ['open'].includes(status) ? undefined : rng.pick(technicians);
  const priority = rng.weighted([['low', 18], ['normal', 48], ['high', 24], ['critical', 10]] as const);

  return {
    id: makeId('wo', index + 1),
    code: `IS-${String(index + 1).padStart(5, '0')}`,
    title,
    description: `${title}. ${room ? `Oda ${room.number}` : 'Genel alan'} icin bildirim olusturuldu.`,
    category: category as WorkOrder['category'],
    priority,
    status,
    roomId: room?.id,
    roomNumber: room?.number,
    location: room ? `${room.floor}. Kat` : rng.pick(['Lobi', 'Restoran', 'Havuz', 'Spa', 'Otopark', 'Mutfak']),
    assetId: !room && rng.bool(0.5) ? rng.pick(maintenanceAssets).id : undefined,
    reportedById: rng.pick(users).id,
    reportedByName: rng.pick(users).fullName,
    reportedAt: at(reportedOffset, rng.int(7, 22), rng.int(0, 59)),
    assignedToId: assignee?.id,
    assignedToName: assignee?.fullName,
    dueAt: at(reportedOffset + rng.int(1, 5), 18),
    resolvedAt: ['resolved', 'closed'].includes(status) ? at(reportedOffset + rng.int(0, 4), rng.int(9, 19)) : undefined,
    blocksRoom: priority === 'critical' && rng.bool(0.6),
    laborMinutes: ['resolved', 'closed'].includes(status) ? rng.int(15, 240) : undefined,
    partsCost: ['resolved', 'closed'].includes(status) ? money(rng.int(0, 40) * 50) : undefined,
    resolutionNote: ['resolved', 'closed'].includes(status)
      ? rng.pick(['Parca degistirildi', 'Ayar yapildi', 'Temizlik sonrasi duzeldi', 'Yedek parca ile onarildi'])
      : undefined,
    photoUrls: [],
    ...audit,
  } satisfies WorkOrder;
});

// Odayi bloke eden acik is emirleri ilgili odanin durumunu da etkiler.
workOrders
  .filter((wo) => wo.blocksRoom && !['resolved', 'closed'].includes(wo.status) && wo.roomId)
  .forEach((wo) => {
    const room = rooms.find((r) => r.id === wo.roomId);
    if (room && !room.currentStayId) {
      room.status = 'out_of_order';
      room.outOfOrderReason = wo.title;
      room.outOfOrderUntil = dayIso(rng.int(1, 7));
    }
  });

/* -------------------------------------------------------------------------- */
/* Satis noktalari                                                             */
/* -------------------------------------------------------------------------- */

export const posOutlets: PosOutlet[] = [
  { id: makeId('out', 1), code: 'REST', name: 'Akdeniz Restoran', type: 'restaurant', defaultTaxRate: 10, isActive: true, openTime: '07:00', closeTime: '23:00', ...audit },
  { id: makeId('out', 2), code: 'BAR', name: 'Lobi Bar', type: 'bar', defaultTaxRate: 10, isActive: true, openTime: '10:00', closeTime: '02:00', ...audit },
  { id: makeId('out', 3), code: 'SPA', name: 'Mavi Spa', type: 'spa', defaultTaxRate: 20, isActive: true, openTime: '09:00', closeTime: '21:00', ...audit },
  { id: makeId('out', 4), code: 'MINI', name: 'Minibar', type: 'minibar', defaultTaxRate: 10, isActive: true, openTime: '00:00', closeTime: '23:59', ...audit },
];

export const posProducts: PosProduct[] = posOutlets.flatMap((outlet) =>
  (POS_MENU[outlet.code] ?? []).map(([name, price, categoryName], index) => ({
    id: makeId(`prod-${outlet.code}`, index + 1),
    outletId: outlet.id,
    categoryName,
    code: `${outlet.code}-${String(index + 1).padStart(3, '0')}`,
    name,
    price,
    taxRate: outlet.defaultTaxRate,
    isActive: true,
    ...audit,
  })),
);

export const posOrders: PosOrder[] = Array.from({ length: 140 }, (_, index) => {
  const outlet = rng.weighted(posOutlets.map((o) => [o, o.code === 'REST' ? 5 : o.code === 'BAR' ? 4 : 2] as const));
  const products = posProducts.filter((p) => p.outletId === outlet.id);
  const lineCount = rng.int(1, 6);
  const offset = -rng.int(0, 20);

  const lines = Array.from({ length: lineCount }, (_, lineIndex) => {
    const product = rng.pick(products);
    const quantity = rng.int(1, 3);
    const base = product.price * quantity;
    return {
      id: makeId(`pol-${index}`, lineIndex + 1),
      productId: product.id,
      productName: product.name,
      quantity,
      unitPrice: product.price,
      taxRate: product.taxRate,
      discount: 0,
      total: money(base * (1 + product.taxRate / 100)),
    };
  });

  const subtotal = money(lines.reduce((acc, l) => acc + l.unitPrice * l.quantity, 0));
  const taxTotal = money(lines.reduce((acc, l) => acc + l.unitPrice * l.quantity * (l.taxRate / 100), 0));
  const inHouse = reservations.filter((r) => r.status === 'checked_in');
  const chargeToRoom = rng.bool(0.62) && inHouse.length > 0;
  const guest = chargeToRoom ? rng.pick(inHouse) : undefined;
  const status = offset === 0 && rng.bool(0.25) ? 'open' : rng.weighted([['closed', 95], ['voided', 5]] as const);

  return {
    id: makeId('pos', index + 1),
    code: `ADS-${String(index + 1).padStart(5, '0')}`,
    outletId: outlet.id,
    outletName: outlet.name,
    tableName: outlet.type === 'restaurant' || outlet.type === 'bar' ? `Masa ${rng.int(1, 24)}` : undefined,
    openedAt: at(offset, rng.int(8, 22), rng.int(0, 59)),
    closedAt: status === 'open' ? undefined : at(offset, rng.int(9, 23), rng.int(0, 59)),
    status,
    lines,
    subtotal,
    taxTotal,
    discountTotal: 0,
    grandTotal: money(subtotal + taxTotal),
    chargeToFolioId: guest?.folioId,
    roomNumber: guest?.roomStays[0]?.roomNumber,
    guestName: guest?.primaryGuest.fullName,
    paymentMethod: chargeToRoom ? 'Odaya aktarildi' : rng.pick(['Nakit', 'Kredi karti', 'Online']),
    waiterName: rng.pick(employees.filter((e) => e.departmentName === 'Yiyecek Icecek')).fullName,
    covers: rng.int(1, 6),
    ...audit,
  } satisfies PosOrder;
});

/* -------------------------------------------------------------------------- */
/* Stok ve satin alma                                                          */
/* -------------------------------------------------------------------------- */

export const warehouses: Warehouse[] = [
  { id: makeId('wh', 1), code: 'ANA', name: 'Ana Depo', responsibleName: users[10].fullName, isActive: true, ...audit },
  { id: makeId('wh', 2), code: 'MUT', name: 'Mutfak Deposu', responsibleName: 'Sef Ahmet Kaya', isActive: true, ...audit },
  { id: makeId('wh', 3), code: 'KAT', name: 'Kat Hizmetleri Deposu', responsibleName: users[4].fullName, isActive: true, ...audit },
  { id: makeId('wh', 4), code: 'TEK', name: 'Teknik Depo', responsibleName: users[5].fullName, isActive: true, ...audit },
];

export const suppliers: Supplier[] = SUPPLIER_NAMES.map(([name, category], index) => ({
  id: makeId('sup', index + 1),
  code: `TED-${String(index + 1).padStart(4, '0')}`,
  name,
  category,
  contactName: rng.pick(employees).fullName,
  phone: `+90 2${rng.int(12, 62)} ${rng.int(200, 999)} ${rng.int(10, 99)} ${rng.int(10, 99)}`,
  email: `siparis@tedarik${index + 1}.com`,
  address: 'Antalya Organize Sanayi Bolgesi',
  taxNumber: String(rng.int(1_000_000_000, 9_999_999_999)),
  paymentTermDays: rng.pick([15, 30, 45]),
  currentBalance: money(rng.int(0, 400) * 1000),
  rating: rng.float(3, 5, 1),
  isActive: rng.bool(0.92),
  ...audit,
}));

export const inventoryItems: InventoryItem[] = INVENTORY_ITEMS.map(([name, category, unit], index) => {
  const warehouse = category === 'Yiyecek' || category === 'Icecek'
    ? warehouses[1]
    : category === 'Tekstil' || category === 'Misafir malzemesi' || category === 'Temizlik'
      ? warehouses[2]
      : category === 'Teknik' ? warehouses[3] : warehouses[0];
  const minQuantity = rng.int(20, 200);
  const quantity = rng.bool(0.22) ? rng.int(0, minQuantity) : rng.int(minQuantity, minQuantity * 6);
  const cost = money(rng.float(8, 900, 2));
  const supplier = rng.pick(suppliers);

  return {
    id: makeId('inv', index + 1),
    code: `STK-${String(index + 1).padStart(4, '0')}`,
    name,
    category,
    unit,
    warehouseId: warehouse.id,
    warehouseName: warehouse.name,
    quantity,
    minQuantity,
    maxQuantity: minQuantity * 8,
    averageCost: cost,
    lastPurchasePrice: money(cost * rng.float(0.92, 1.12)),
    totalValue: money(cost * quantity),
    supplierId: supplier.id,
    supplierName: supplier.name,
    expiryDate: category === 'Yiyecek' || category === 'Icecek' ? dayIso(rng.int(10, 400)) : undefined,
    isActive: true,
    ...audit,
  } satisfies InventoryItem;
});

export const stockMovements: StockMovement[] = Array.from({ length: 220 }, (_, index) => {
  const item = rng.pick(inventoryItems);
  const type = rng.weighted([['out', 52], ['in', 30], ['transfer', 8], ['waste', 6], ['count_adjustment', 4]] as const);
  const quantity = rng.int(1, 60);
  return {
    id: makeId('mov', index + 1),
    date: at(-rng.int(0, 60), rng.int(8, 19), rng.int(0, 59)),
    itemId: item.id,
    itemName: item.name,
    warehouseId: item.warehouseId,
    type,
    quantity,
    unitCost: item.averageCost,
    totalCost: money(item.averageCost * quantity),
    referenceType: type === 'in' ? 'purchase_order' : type === 'out' ? rng.pick(['department_request', 'pos_order'] as const) : 'manual',
    departmentName: rng.pick(['Kat Hizmetleri', 'Yiyecek Icecek', 'Teknik Servis', 'On Buro']),
    note: type === 'waste' ? rng.pick(['Son kullanma tarihi gecti', 'Kirilma', 'Hasarli teslimat']) : undefined,
    createdByName: rng.pick(users).fullName,
  } satisfies StockMovement;
});

export const purchaseOrders: PurchaseOrder[] = Array.from({ length: 46 }, (_, index) => {
  const supplier = rng.pick(suppliers);
  const lineCount = rng.int(2, 7);
  const status = rng.weighted([
    ['draft', 10], ['sent', 22], ['partially_received', 14], ['received', 48], ['cancelled', 6],
  ] as const);
  const orderOffset = -rng.int(0, 70);

  const lines = Array.from({ length: lineCount }, () => {
    const item = rng.pick(inventoryItems);
    const quantity = rng.int(10, 300);
    const unitPrice = item.lastPurchasePrice;
    const received = status === 'received' ? quantity : status === 'partially_received' ? rng.int(1, quantity) : 0;
    return {
      itemId: item.id,
      itemName: item.name,
      quantity,
      receivedQuantity: received,
      unitPrice,
      taxRate: 20,
      total: money(quantity * unitPrice * 1.2),
    };
  });

  const subtotal = money(lines.reduce((acc, l) => acc + l.quantity * l.unitPrice, 0));
  return {
    id: makeId('po', index + 1),
    code: `SAS-${String(index + 1).padStart(5, '0')}`,
    supplierId: supplier.id,
    supplierName: supplier.name,
    orderDate: dayIso(orderOffset),
    expectedDate: dayIso(orderOffset + rng.int(3, 15)),
    status,
    lines,
    subtotal,
    taxTotal: money(subtotal * 0.2),
    grandTotal: money(subtotal * 1.2),
    requestedByName: users[10].fullName,
    approvedByName: status === 'draft' ? undefined : users[6].fullName,
    ...audit,
  } satisfies PurchaseOrder;
});

/* Acik adisyonlarin folyo bakiyelerine yansimasi icin kucuk bir tutarlilik adimi. */
posOrders
  .filter((order) => order.chargeToFolioId && order.status === 'closed')
  .slice(0, 40)
  .forEach((order) => {
    const folio = folios.find((f) => f.id === order.chargeToFolioId);
    if (folio && folio.status === 'open') {
      folio.chargesTotal = money(folio.chargesTotal + order.subtotal);
      folio.taxTotal = money(folio.taxTotal + order.taxTotal);
      folio.balance = money(folio.chargesTotal + folio.taxTotal - folio.paymentsTotal);
    }
  });
