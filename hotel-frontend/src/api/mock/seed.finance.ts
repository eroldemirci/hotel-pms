import type {
  Account, AccountingPeriod, BankAccount, CostCenter, Expense, JournalEntry, JournalLine,
} from '@/types';
import { makeId } from '@/lib/utils';
import { EXPENSE_CATEGORIES } from './pools';
import { TODAY, at, dayIso, money, nowIso, rng } from './context';
import { departments, users } from './seed.people';
import { suppliers } from './seed.operations';

const audit = { createdAt: nowIso(), updatedAt: nowIso() };

/* -------------------------------------------------------------------------- */
/* Hesap plani                                                                 */
/* -------------------------------------------------------------------------- */

const ACCOUNT_SEED: [string, string, Account['type'], number, boolean][] = [
  ['100', 'Kasa', 'asset', 1, false],
  ['100.01', 'TL Kasasi', 'asset', 2, true],
  ['100.02', 'Doviz Kasasi', 'asset', 2, true],
  ['102', 'Bankalar', 'asset', 1, false],
  ['102.01', 'Vadesiz TL Hesabi', 'asset', 2, true],
  ['102.02', 'Vadesiz EUR Hesabi', 'asset', 2, true],
  ['108', 'Kredi Karti Alacaklari', 'asset', 1, true],
  ['120', 'Alicilar', 'asset', 1, false],
  ['120.01', 'Misafir Cari Hesaplari', 'asset', 2, true],
  ['120.02', 'Acenta Cari Hesaplari', 'asset', 2, true],
  ['120.03', 'Kurumsal Cari Hesaplar', 'asset', 2, true],
  ['153', 'Ticari Mallar', 'asset', 1, true],
  ['150', 'Ilk Madde ve Malzeme', 'asset', 1, true],
  ['255', 'Demirbaslar', 'asset', 1, true],
  ['320', 'Saticilar', 'liability', 1, true],
  ['335', 'Personele Borclar', 'liability', 1, true],
  ['360', 'Odenecek Vergi ve Fonlar', 'liability', 1, false],
  ['360.01', 'Hesaplanan KDV', 'liability', 2, true],
  ['360.02', 'Konaklama Vergisi', 'liability', 2, true],
  ['361', 'Odenecek Sosyal Guvenlik Kesintileri', 'liability', 1, true],
  ['500', 'Sermaye', 'equity', 1, true],
  ['570', 'Gecmis Yil Karlari', 'equity', 1, true],
  ['600', 'Yurtici Satislar', 'revenue', 1, false],
  ['600.01', 'Oda Gelirleri', 'revenue', 2, true],
  ['600.02', 'Yiyecek Icecek Gelirleri', 'revenue', 2, true],
  ['600.03', 'Spa ve Wellness Gelirleri', 'revenue', 2, true],
  ['600.04', 'Diger Gelirler', 'revenue', 2, true],
  ['601', 'Yurtdisi Satislar', 'revenue', 1, true],
  ['620', 'Satilan Hizmet Maliyeti', 'expense', 1, false],
  ['620.01', 'Yiyecek Maliyeti', 'expense', 2, true],
  ['620.02', 'Icecek Maliyeti', 'expense', 2, true],
  ['630', 'Arastirma ve Gelistirme Giderleri', 'expense', 1, true],
  ['760', 'Pazarlama Satis Dagitim Giderleri', 'expense', 1, false],
  ['760.01', 'Kanal Komisyonlari', 'expense', 2, true],
  ['760.02', 'Reklam ve Tanitim', 'expense', 2, true],
  ['770', 'Genel Yonetim Giderleri', 'expense', 1, false],
  ['770.01', 'Personel Giderleri', 'expense', 2, true],
  ['770.02', 'Enerji Giderleri', 'expense', 2, true],
  ['770.03', 'Bakim Onarim Giderleri', 'expense', 2, true],
  ['770.04', 'Temizlik ve Hijyen Giderleri', 'expense', 2, true],
  ['770.05', 'Diger Yonetim Giderleri', 'expense', 2, true],
];

export const accounts: Account[] = ACCOUNT_SEED.map(([code, name, type, level, isPostable], index) => {
  const debit = isPostable ? money(rng.int(0, 900) * 1000) : 0;
  const credit = isPostable ? money(rng.int(0, 900) * 1000) : 0;
  const parentCode = code.includes('.') ? code.split('.')[0] : undefined;
  return {
    id: makeId('acc', index + 1),
    code,
    name,
    type,
    parentId: parentCode ? makeId('acc', ACCOUNT_SEED.findIndex(([c]) => c === parentCode) + 1) : undefined,
    level,
    isPostable,
    currency: 'TRY',
    debitTotal: debit,
    creditTotal: credit,
    balance: money(type === 'asset' || type === 'expense' ? debit - credit : credit - debit),
    isActive: true,
    ...audit,
  } satisfies Account;
});

const postable = accounts.filter((a) => a.isPostable);
const accountByCode = (code: string) => accounts.find((a) => a.code === code)!;

/* -------------------------------------------------------------------------- */
/* Masraf merkezleri ve banka hesaplari                                        */
/* -------------------------------------------------------------------------- */

export const costCenters: CostCenter[] = departments.map((department, index) => {
  const budget = money(rng.int(200, 1400) * 1000);
  return {
    id: makeId('cc', index + 1),
    code: `MM-${department.code}`,
    name: department.name,
    departmentId: department.id,
    managerName: department.managerName,
    budgetAmount: budget,
    actualAmount: money(budget * rng.float(0.62, 1.18)),
    isActive: true,
    ...audit,
  } satisfies CostCenter;
});

export const bankAccounts: BankAccount[] = [
  { id: makeId('bank', 1), name: 'Isletme Hesabi', bankName: 'Ziraat Bankasi', iban: 'TR330006100519786457841326', currency: 'TRY', balance: money(4_820_000), accountId: accountByCode('102.01').id, isActive: true, ...audit },
  { id: makeId('bank', 2), name: 'Doviz Hesabi', bankName: 'Garanti BBVA', iban: 'TR120006200119000006672315', currency: 'EUR', balance: money(186_400), accountId: accountByCode('102.02').id, isActive: true, ...audit },
  { id: makeId('bank', 3), name: 'POS Tahsilat Hesabi', bankName: 'Yapi Kredi', iban: 'TR980006701000000012345678', currency: 'TRY', balance: money(1_245_000), accountId: accountByCode('108').id, isActive: true, ...audit },
];

/* -------------------------------------------------------------------------- */
/* Giderler                                                                    */
/* -------------------------------------------------------------------------- */

export const expenses: Expense[] = Array.from({ length: 128 }, (_, index) => {
  const supplier = rng.bool(0.82) ? rng.pick(suppliers) : undefined;
  const categoryName = rng.pick(EXPENSE_CATEGORIES);
  const costCenter = rng.pick(costCenters);
  const amount = money(rng.int(2, 340) * 1000);
  const status = rng.weighted([['paid', 58], ['approved', 18], ['pending', 18], ['rejected', 6]] as const);
  const offset = -rng.int(0, 90);
  const account = rng.pick(accounts.filter((a) => a.type === 'expense' && a.isPostable));

  return {
    id: makeId('exp', index + 1),
    code: `GDR-${String(index + 1).padStart(5, '0')}`,
    date: dayIso(offset),
    supplierId: supplier?.id,
    supplierName: supplier?.name,
    categoryName,
    accountId: account.id,
    costCenterId: costCenter.id,
    costCenterName: costCenter.name,
    description: `${categoryName} — ${supplier?.name ?? 'Genel gider'}`,
    amount,
    taxRate: 20,
    taxAmount: money(amount * 0.2),
    grandTotal: money(amount * 1.2),
    currency: 'TRY',
    paymentMethod: rng.pick(['Havale / EFT', 'Kredi karti', 'Nakit', 'Cek']),
    status,
    invoiceNumber: `FT${rng.int(100000, 999999)}`,
    dueDate: dayIso(offset + (supplier?.paymentTermDays ?? 30)),
    paidAt: status === 'paid' ? dayIso(offset + rng.int(1, 30)) : undefined,
    approvedByName: status === 'pending' ? undefined : users[6].fullName,
    ...audit,
  } satisfies Expense;
});

/* -------------------------------------------------------------------------- */
/* Yevmiye fisleri                                                             */
/* -------------------------------------------------------------------------- */

const JOURNAL_TEMPLATES: [JournalEntry['sourceType'], string, [string, string][]][] = [
  ['night_audit', 'Gunluk oda geliri tahakkuku', [['120.01', 'debit'], ['600.01', 'credit'], ['360.01', 'credit']]],
  ['payment', 'Misafir tahsilati', [['100.01', 'debit'], ['120.01', 'credit']]],
  ['payment', 'Kredi karti tahsilati', [['108', 'debit'], ['120.01', 'credit']]],
  ['invoice', 'Acenta faturasi', [['120.02', 'debit'], ['600.01', 'credit'], ['360.01', 'credit']]],
  ['purchase', 'Malzeme alimi', [['150', 'debit'], ['320', 'credit']]],
  ['expense', 'Enerji gideri', [['770.02', 'debit'], ['320', 'credit']]],
  ['expense', 'Kanal komisyonu', [['760.01', 'debit'], ['320', 'credit']]],
  ['payroll', 'Personel ucret tahakkuku', [['770.01', 'debit'], ['335', 'credit'], ['361', 'credit']]],
];

export const journalEntries: JournalEntry[] = Array.from({ length: 160 }, (_, index) => {
  const [sourceType, description, template] = rng.pick(JOURNAL_TEMPLATES);
  const offset = -rng.int(0, 120);
  const date = dayIso(offset);
  const total = money(rng.int(5, 480) * 1000);

  const debitCodes = template.filter(([, side]) => side === 'debit');
  const creditCodes = template.filter(([, side]) => side === 'credit');

  const lines: JournalLine[] = [];
  debitCodes.forEach(([code], i) => {
    const account = accountByCode(code);
    lines.push({
      id: makeId(`jl-${index}`, lines.length + 1),
      accountId: account.id,
      accountCode: account.code,
      accountName: account.name,
      description,
      debit: money(total / debitCodes.length),
      credit: 0,
      costCenterId: i === 0 ? rng.pick(costCenters).id : undefined,
      costCenterName: i === 0 ? rng.pick(costCenters).name : undefined,
    });
  });
  let remaining = total;
  creditCodes.forEach(([code], i) => {
    const account = accountByCode(code);
    const isLast = i === creditCodes.length - 1;
    const value = isLast ? money(remaining) : money(total * (i === 0 ? 0.88 : 0.06));
    remaining = money(remaining - value);
    lines.push({
      id: makeId(`jl-${index}`, lines.length + 1),
      accountId: account.id,
      accountCode: account.code,
      accountName: account.name,
      description,
      debit: 0,
      credit: value,
    });
  });

  const debitTotal = money(lines.reduce((acc, l) => acc + l.debit, 0));
  const creditTotal = money(lines.reduce((acc, l) => acc + l.credit, 0));
  const status = offset < -2 ? 'posted' : rng.weighted([['posted', 72], ['draft', 25], ['reversed', 3]] as const);

  return {
    id: makeId('je', index + 1),
    number: `YV-${String(index + 1).padStart(6, '0')}`,
    date,
    period: date.slice(0, 7),
    description,
    sourceType,
    lines,
    debitTotal,
    creditTotal,
    isBalanced: Math.abs(debitTotal - creditTotal) < 0.01,
    status,
    postedAt: status === 'posted' ? at(offset, 3, 30) : undefined,
    postedByName: status === 'posted' ? (sourceType === 'night_audit' ? 'Gece Denetimi' : users[6].fullName) : undefined,
    ...audit,
  } satisfies JournalEntry;
});

/* -------------------------------------------------------------------------- */
/* Muhasebe donemleri                                                          */
/* -------------------------------------------------------------------------- */

export const accountingPeriods: AccountingPeriod[] = Array.from({ length: 12 }, (_, index) => {
  const date = new Date(TODAY.getFullYear(), TODAY.getMonth() - (11 - index), 1);
  const year = date.getFullYear();
  const monthIndex = date.getMonth();
  const monthNames = ['Ocak', 'Subat', 'Mart', 'Nisan', 'Mayis', 'Haziran', 'Temmuz', 'Agustos', 'Eylul', 'Ekim', 'Kasim', 'Aralik'];
  const seasonFactor = [0.55, 0.55, 0.68, 0.82, 1.05, 1.35, 1.6, 1.68, 1.28, 0.95, 0.66, 0.72][monthIndex];
  const revenue = money(9_400_000 * seasonFactor);
  const expense = money(revenue * rng.float(0.58, 0.78));
  const isCurrent = index === 11;

  return {
    id: makeId('per', index + 1),
    year,
    month: monthIndex + 1,
    label: `${monthNames[monthIndex]} ${year}`,
    status: isCurrent ? 'open' : index === 10 ? 'locked' : 'closed',
    closedAt: isCurrent || index === 10 ? undefined : at(-((11 - index) * 30 - 5), 18),
    closedByName: isCurrent || index === 10 ? undefined : users[6].fullName,
    revenueTotal: revenue,
    expenseTotal: expense,
    profit: money(revenue - expense),
  } satisfies AccountingPeriod;
});

export const postableAccounts = postable;
