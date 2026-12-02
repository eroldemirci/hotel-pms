import type {
  Company, Department, Employee, Guest, Position, Role, ShiftTemplate, User,
} from '@/types';
import { PERMISSIONS } from '@/types';
import { makeId } from '@/lib/utils';
import {
  CITIES, COMPANY_NAMES, COUNTRY_NAMES, DEPARTMENTS, GUEST_PREFERENCES,
  INTL_GUESTS, POSITIONS, TR_FIRST_NAMES, TR_LAST_NAMES,
} from './pools';
import { dayIso, nowIso, rng } from './context';

const audit = { createdAt: nowIso(), updatedAt: nowIso() };

const slug = (value: string) =>
  value
    .toLowerCase()
    .replace(/[çğıöşü]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[c] ?? c)
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.|\.$/g, '');

/* -------------------------------------------------------------------------- */
/* Roller ve izinler                                                          */
/* -------------------------------------------------------------------------- */

const ROLE_SEED: [string, string, string, string[]][] = [
  ['owner', 'Isletme Sahibi', 'Tum modullere sinirsiz erisim.', ['*']],
  ['general_manager', 'Genel Mudur', 'Operasyon ve finans raporlarinin tamamini gorur.', ['*']],
  ['front_office_manager', 'On Buro Muduru', 'Rezervasyon, on buro, fiyat ve misafir yonetimi.', [
    'dashboard:view', 'reservation:', 'frontdesk:', 'room:', 'rate:', 'guest:', 'billing:view', 'billing:post', 'report:view', 'housekeeping:view',
  ]],
  ['receptionist', 'Resepsiyonist', 'Gunluk giris cikis ve rezervasyon islemleri.', [
    'dashboard:view', 'reservation:view', 'reservation:create', 'reservation:update', 'frontdesk:', 'room:view', 'guest:view', 'guest:update', 'billing:view', 'billing:post', 'housekeeping:view',
  ]],
  ['housekeeping_supervisor', 'Kat Hizmetleri Sefi', 'Temizlik gorevlerini planlar ve denetler.', [
    'dashboard:view', 'housekeeping:', 'room:', 'maintenance:view', 'maintenance:update', 'inventory:view', 'report:view',
  ]],
  ['housekeeper', 'Oda Gorevlisi', 'Kendisine atanan temizlik gorevlerini yonetir.', ['housekeeping:view', 'housekeeping:update', 'room:view']],
  ['technician', 'Teknisyen', 'Ariza kayitlarini gorur ve gunceller.', ['maintenance:', 'room:view', 'housekeeping:view']],
  ['accountant', 'Muhasebe Uzmani', 'Muhasebe, fatura ve tahsilat islemleri.', [
    'dashboard:view', 'accounting:', 'billing:', 'report:', 'inventory:view', 'guest:view',
  ]],
  ['hr_manager', 'Insan Kaynaklari Muduru', 'Personel, izin ve bordro yonetimi.', ['dashboard:view', 'hr:', 'report:view', 'user:view']],
  ['pos_cashier', 'Satis Noktasi Kasiyeri', 'Adisyon acar, odaya aktarir, tahsilat yapar.', ['pos:', 'billing:view', 'billing:post', 'guest:view']],
  ['revenue_manager', 'Gelir Yonetim Uzmani', 'Fiyat, kanal ve talep yonetimi.', [
    'dashboard:view', 'rate:', 'channel:', 'report:', 'reservation:view', 'room:view',
  ]],
  ['storekeeper', 'Depo Sorumlusu', 'Stok ve satin alma islemleri.', ['inventory:', 'report:view', 'accounting:view']],
];

function expandPermissions(patterns: string[]) {
  if (patterns.includes('*')) return [...PERMISSIONS];
  return PERMISSIONS.filter((permission) =>
    patterns.some((pattern) => (pattern.endsWith(':') ? permission.startsWith(pattern) : permission === pattern)),
  );
}

export const roles: Role[] = ROLE_SEED.map(([key, name, description, patterns], index) => ({
  id: makeId('role', index + 1),
  key,
  name,
  description,
  permissions: expandPermissions(patterns),
  isSystem: key === 'owner',
  userCount: 0,
  ...audit,
}));

/* -------------------------------------------------------------------------- */
/* Departmanlar ve pozisyonlar                                                */
/* -------------------------------------------------------------------------- */

export const departments: Department[] = DEPARTMENTS.map(([code, name], index) => ({
  id: makeId('dept', index + 1),
  code,
  name,
  employeeCount: 0,
  costCenterId: makeId('cc', index + 1),
  isActive: true,
  ...audit,
}));

export const positions: Position[] = departments.flatMap((department) =>
  (POSITIONS[department.code] ?? []).map((title, index) => ({
    id: makeId(`pos-${department.code}`, index + 1),
    title,
    departmentId: department.id,
    departmentName: department.name,
    minSalary: index === 0 ? 95_000 : 32_000 + index * 4_000,
    maxSalary: index === 0 ? 160_000 : 48_000 + index * 6_000,
    headcount: index === 0 ? 1 : rng.int(2, 9),
    filledCount: 0,
    ...audit,
  })),
);

/* -------------------------------------------------------------------------- */
/* Personel                                                                    */
/* -------------------------------------------------------------------------- */

const EMPLOYEE_COUNT = 96;

export const employees: Employee[] = Array.from({ length: EMPLOYEE_COUNT }, (_, index) => {
  const department = rng.weighted(
    departments.map((d) => [d, d.code === 'HK' ? 5 : d.code === 'FB' ? 6 : d.code === 'ON' ? 4 : 2] as const),
  );
  const departmentPositions = positions.filter((p) => p.departmentId === department.id);
  const position = index < departments.length
    ? departmentPositions[0]
    : rng.pick(departmentPositions.slice(1).length ? departmentPositions.slice(1) : departmentPositions);

  const firstName = rng.pick(TR_FIRST_NAMES);
  const lastName = rng.pick(TR_LAST_NAMES);
  const fullName = `${firstName} ${lastName}`;
  const isManager = position.title.includes('Mudur');
  const gross = isManager ? rng.int(95_000, 155_000) : rng.int(33_000, 62_000);
  const entitlement = rng.pick([14, 14, 20, 26]);
  const used = rng.int(0, entitlement);
  const status = rng.weighted([
    ['active', 82], ['on_leave', 6], ['probation', 6], ['notice_period', 3], ['terminated', 3],
  ] as const);

  return {
    id: makeId('emp', index + 1),
    code: `SC-${String(1000 + index).padStart(5, '0')}`,
    firstName,
    lastName,
    fullName,
    identityNumber: String(rng.int(10_000_000_000, 99_999_999_999)),
    birthDate: dayIso(-rng.int(7500, 18_000)),
    gender: rng.weighted([['female', 45], ['male', 53], ['other', 2]] as const),
    email: `${slug(fullName)}${index}@kestrelbay.example`,
    phone: `+90 5${rng.int(30, 55)} ${rng.int(100, 999)} ${rng.int(10, 99)} ${rng.int(10, 99)}`,
    address: `${rng.pick(['Bahcelievler', 'Yesilbahce', 'Liman', 'Uncali', 'Sirinyali'])} Mah. ${rng.int(1, 90)}. Sok. No ${rng.int(1, 60)}`,
    city: 'Antalya',
    emergencyContactName: `${rng.pick(TR_FIRST_NAMES)} ${lastName}`,
    emergencyContactPhone: `+90 5${rng.int(30, 55)} ${rng.int(100, 999)} ${rng.int(10, 99)} ${rng.int(10, 99)}`,
    departmentId: department.id,
    departmentName: department.name,
    positionId: position.id,
    positionTitle: position.title,
    employmentType: rng.weighted([
      ['full_time', 68], ['seasonal', 20], ['part_time', 7], ['intern', 3], ['contractor', 2],
    ] as const),
    status,
    hireDate: dayIso(-rng.int(40, 2600)),
    terminationDate: status === 'terminated' ? dayIso(-rng.int(1, 60)) : undefined,
    grossSalary: gross,
    netSalary: Math.round(gross * 0.715),
    iban: `TR${rng.int(10, 99)}0006${rng.int(100000, 999999)}${rng.int(1000000, 9999999)}00`,
    sgkNumber: String(rng.int(1_000_000_000, 9_999_999_999)),
    annualLeaveEntitlement: entitlement,
    annualLeaveUsed: used,
    annualLeaveRemaining: entitlement - used,
    documents: [
      { name: 'Is sozlesmesi.pdf', type: 'contract', uploadedAt: nowIso(), url: '#' },
      { name: 'Kimlik fotokopisi.pdf', type: 'identity', uploadedAt: nowIso(), url: '#' },
      ...(rng.bool(0.5) ? [{ name: 'Saglik raporu.pdf', type: 'health', uploadedAt: nowIso(), url: '#' }] : []),
    ],
    ...audit,
  } satisfies Employee;
});

// Departman ve pozisyon sayaclarini gercek kayitlardan hesapla.
departments.forEach((department) => {
  department.employeeCount = employees.filter((e) => e.departmentId === department.id && e.status !== 'terminated').length;
  const manager = employees.find((e) => e.departmentId === department.id && e.positionTitle.includes('Mudur'));
  department.managerId = manager?.id;
  department.managerName = manager?.fullName;
});
positions.forEach((position) => {
  position.filledCount = employees.filter((e) => e.positionId === position.id && e.status !== 'terminated').length;
  position.headcount = Math.max(position.headcount, position.filledCount);
});
employees.forEach((employee) => {
  const manager = employees.find((e) => e.departmentId === employee.departmentId && e.positionTitle.includes('Mudur'));
  if (manager && manager.id !== employee.id) {
    employee.managerId = manager.id;
    employee.managerName = manager.fullName;
  }
});

export const shiftTemplates: ShiftTemplate[] = [
  { id: makeId('sht', 1), name: 'Sabah (08-16)', type: 'morning', startTime: '08:00', endTime: '16:00', breakMinutes: 45, color: '#38bdf8' },
  { id: makeId('sht', 2), name: 'Aksam (16-00)', type: 'evening', startTime: '16:00', endTime: '00:00', breakMinutes: 45, color: '#f59e0b' },
  { id: makeId('sht', 3), name: 'Gece (00-08)', type: 'night', startTime: '00:00', endTime: '08:00', breakMinutes: 60, color: '#6366f1' },
  { id: makeId('sht', 4), name: 'Bolunmus (10-14 / 18-22)', type: 'split', startTime: '10:00', endTime: '22:00', breakMinutes: 240, color: '#f97316' },
  { id: makeId('sht', 5), name: 'Haftalik Izin', type: 'off', startTime: '-', endTime: '-', breakMinutes: 0, color: '#94a3b8' },
];

/* -------------------------------------------------------------------------- */
/* Sistem kullanicilari                                                        */
/* -------------------------------------------------------------------------- */

const roleByKey = (key: string) => roles.find((r) => r.key === key)!;

const USER_SEED: [string, string, string][] = [
  ['Selin Aydin', 'general_manager', 'selin.aydin@kestrelbay.example'],
  ['Kerem Dogan', 'front_office_manager', 'kerem.dogan@kestrelbay.example'],
  ['Merve Celik', 'receptionist', 'merve.celik@kestrelbay.example'],
  ['Onur Kaya', 'receptionist', 'onur.kaya@kestrelbay.example'],
  ['Ayse Yildiz', 'housekeeping_supervisor', 'ayse.yildiz@kestrelbay.example'],
  ['Hasan Kurt', 'technician', 'hasan.kurt@kestrelbay.example'],
  ['Burcu Sahin', 'accountant', 'burcu.sahin@kestrelbay.example'],
  ['Tolga Arslan', 'hr_manager', 'tolga.arslan@kestrelbay.example'],
  ['Ipek Demir', 'revenue_manager', 'ipek.demir@kestrelbay.example'],
  ['Cem Polat', 'pos_cashier', 'cem.polat@kestrelbay.example'],
  ['Deniz Ozkan', 'storekeeper', 'deniz.ozkan@kestrelbay.example'],
  ['Mustafa Erdogan', 'owner', 'mustafa.erdogan@kestrelbay.example'],
];

export const users: User[] = USER_SEED.map(([fullName, roleKey, email], index) => {
  const role = roleByKey(roleKey);
  return {
    id: makeId('user', index + 1),
    employeeId: employees[index]?.id,
    fullName,
    email,
    phone: `+90 242 555 ${String(1800 + index).slice(0, 2)} ${String(index + 10).padStart(2, '0')}`,
    roleId: role.id,
    roleName: role.name,
    propertyIds: ['prop-0001'],
    status: index === 11 ? 'active' : rng.weighted([['active', 90], ['invited', 7], ['suspended', 3]] as const),
    lastLoginAt: nowIso(),
    twoFactorEnabled: ['owner', 'general_manager', 'accountant'].includes(roleKey),
    locale: 'tr',
    ...audit,
  } satisfies User;
});

roles.forEach((role) => {
  role.userCount = users.filter((u) => u.roleId === role.id).length;
});

/** Giris ekraninda kullanilan demo hesap. */
export const demoUser = users[0];

/* -------------------------------------------------------------------------- */
/* Firmalar ve acentalar                                                       */
/* -------------------------------------------------------------------------- */

export const companies: Company[] = COMPANY_NAMES.map(([name, type], index) => {
  const commission = type === 'ota' ? rng.int(15, 18) : type === 'corporate' ? 0 : rng.int(8, 14);
  return {
    id: makeId('comp', index + 1),
    name,
    type,
    taxOffice: rng.pick(['Kurumlar', 'Muratpasa', 'Kepez', 'Boğaziçi', 'Marmara']),
    taxNumber: String(rng.int(1_000_000_000, 9_999_999_999)),
    contactName: `${rng.pick(TR_FIRST_NAMES)} ${rng.pick(TR_LAST_NAMES)}`,
    email: `rezervasyon@${slug(name).replace(/\./g, '')}.com`,
    phone: `+90 2${rng.int(12, 62)} ${rng.int(200, 999)} ${rng.int(10, 99)} ${rng.int(10, 99)}`,
    address: `${rng.pick(CITIES)}, Turkiye`,
    commissionRate: commission,
    contractRatePlanId: type === 'corporate' ? makeId('rp', 5) : undefined,
    creditLimit: rng.int(5, 60) * 10_000,
    currentBalance: rng.int(0, 45) * 1_000,
    paymentTermDays: rng.pick([15, 30, 45, 60]),
    isActive: rng.bool(0.93),
    ...audit,
  } satisfies Company;
});

/* -------------------------------------------------------------------------- */
/* Misafirler                                                                  */
/* -------------------------------------------------------------------------- */

const GUEST_COUNT = 420;

export const guests: Guest[] = Array.from({ length: GUEST_COUNT }, (_, index) => {
  const isTurkish = rng.bool(0.58);
  const [firstName, lastName, countryCode] = isTurkish
    ? [rng.pick(TR_FIRST_NAMES), rng.pick(TR_LAST_NAMES), 'TR']
    : rng.pick(INTL_GUESTS);
  const fullName = `${firstName} ${lastName}`;
  const stays = rng.weighted([[1, 45], [2, 22], [3, 14], [5, 10], [9, 6], [16, 3]] as const);
  const nights = stays * rng.int(2, 5);
  const tier = stays >= 12 ? 'platinum' : stays >= 6 ? 'gold' : stays >= 3 ? 'silver' : 'none';

  return {
    id: makeId('guest', index + 1),
    firstName,
    lastName,
    fullName,
    email: `${slug(fullName)}${index}@${rng.pick(['gmail.com', 'outlook.com', 'yandex.com', 'icloud.com'])}`,
    phone: isTurkish
      ? `+90 5${rng.int(30, 55)} ${rng.int(100, 999)} ${rng.int(10, 99)} ${rng.int(10, 99)}`
      : `+${rng.int(1, 99)} ${rng.int(100, 999)} ${rng.int(1000, 9999)}`,
    nationality: COUNTRY_NAMES[countryCode] ?? countryCode,
    identityType: isTurkish ? 'tc' : 'passport',
    identityNumber: isTurkish
      ? String(rng.int(10_000_000_000, 99_999_999_999))
      : `${countryCode}${rng.int(1_000_000, 9_999_999)}`,
    birthDate: dayIso(-rng.int(6600, 25_000)),
    gender: rng.weighted([['female', 46], ['male', 50], ['other', 2], ['undisclosed', 2]] as const),
    address: isTurkish ? `${rng.pick(CITIES)}, Turkiye` : undefined,
    city: isTurkish ? rng.pick(CITIES) : undefined,
    country: COUNTRY_NAMES[countryCode] ?? countryCode,
    companyId: rng.bool(0.18) ? rng.pick(companies).id : undefined,
    loyaltyTier: tier,
    loyaltyPoints: stays * rng.int(180, 620),
    preferences: rng.picks(GUEST_PREFERENCES, rng.int(0, 3)),
    allergies: rng.bool(0.08) ? rng.pick(['Findik', 'Deniz urunleri', 'Gluten', 'Laktoz']) : undefined,
    vip: tier === 'platinum' || rng.bool(0.04),
    blacklisted: rng.bool(0.012),
    blacklistReason: undefined,
    notes: rng.bool(0.15) ? rng.pick(['Balayi ciftimiz', 'Sik gelen is misafiri', 'Sikayet sonrasi jest yapildi', 'Sadakat programi elcisi']) : undefined,
    totalStays: stays,
    totalNights: nights,
    totalSpend: nights * rng.int(2600, 7800),
    lastStayDate: dayIso(-rng.int(1, 700)),
    marketingConsent: rng.bool(0.62),
    consentUpdatedAt: nowIso(),
    ...audit,
  } satisfies Guest;
});

guests.forEach((guest) => {
  if (guest.blacklisted) {
    guest.blacklistReason = rng.pick(['Odeme yapilmadan ayrildi', 'Oda hasari', 'Personele karsi uygunsuz davranis']);
    guest.vip = false;
  }
});
