import type {
  Attendance, LeaveRequest, PayrollRun, Payslip, PerformanceReview, ShiftAssignment, TrainingRecord,
} from '@/types';
import { makeId } from '@/lib/utils';
import { TODAY, at, dayIso, money, nowIso, rng } from './context';
import { employees, shiftTemplates, users } from './seed.people';

const audit = { createdAt: nowIso(), updatedAt: nowIso() };
const activeEmployees = employees.filter((e) => e.status !== 'terminated');

/* -------------------------------------------------------------------------- */
/* Vardiya planlama                                                            */
/* -------------------------------------------------------------------------- */

/** Bu haftanin pazartesisinden baslayarak 14 gunluk vardiya plani. */
export const shiftAssignments: ShiftAssignment[] = (() => {
  const list: ShiftAssignment[] = [];
  const weekday = (TODAY.getDay() + 6) % 7;
  let counter = 0;

  for (let offset = -weekday; offset < -weekday + 14; offset += 1) {
    activeEmployees.forEach((employee) => {
      counter += 1;
      const template = rng.weighted([
        [shiftTemplates[0], 34], [shiftTemplates[1], 26], [shiftTemplates[2], 12],
        [shiftTemplates[3], 10], [shiftTemplates[4], 18],
      ] as const);
      list.push({
        id: makeId('shf', counter),
        date: dayIso(offset),
        employeeId: employee.id,
        employeeName: employee.fullName,
        departmentId: employee.departmentId,
        shiftTemplateId: template.id,
        shiftName: template.name,
        shiftType: template.type,
        startTime: template.startTime,
        endTime: template.endTime,
        status: offset < 0 ? 'confirmed' : rng.weighted([['planned', 72], ['confirmed', 26], ['swapped', 2]] as const),
      });
    });
  }
  return list;
})();

/* -------------------------------------------------------------------------- */
/* Puantaj                                                                     */
/* -------------------------------------------------------------------------- */

export const attendance: Attendance[] = (() => {
  const list: Attendance[] = [];
  let counter = 0;
  for (let offset = -29; offset <= 0; offset += 1) {
    activeEmployees.forEach((employee) => {
      counter += 1;
      const status = rng.weighted([
        ['present', 74], ['off', 12], ['late', 5], ['leave', 6], ['absent', 2], ['holiday', 1],
      ] as const);
      const worked = status === 'present' || status === 'late' ? rng.int(450, 560) : 0;
      const late = status === 'late' ? rng.int(6, 55) : 0;
      list.push({
        id: makeId('att', counter),
        date: dayIso(offset),
        employeeId: employee.id,
        employeeName: employee.fullName,
        departmentName: employee.departmentName,
        checkIn: worked ? `0${rng.int(7, 9)}:${String(rng.int(0, 59)).padStart(2, '0')}` : undefined,
        checkOut: worked ? `1${rng.int(6, 9)}:${String(rng.int(0, 59)).padStart(2, '0')}` : undefined,
        workedMinutes: worked,
        overtimeMinutes: worked > 510 ? worked - 510 : 0,
        lateMinutes: late,
        status,
      });
    });
  }
  return list;
})();

/* -------------------------------------------------------------------------- */
/* Izin talepleri                                                              */
/* -------------------------------------------------------------------------- */

export const leaveRequests: LeaveRequest[] = Array.from({ length: 74 }, (_, index) => {
  const employee = rng.pick(activeEmployees);
  const type = rng.weighted([
    ['annual', 52], ['sick', 18], ['excuse', 12], ['unpaid', 7],
    ['maternity', 4], ['paternity', 3], ['marriage', 2], ['bereavement', 2],
  ] as const);
  const startOffset = rng.int(-45, 40);
  const days = type === 'maternity' ? rng.int(60, 112) : type === 'annual' ? rng.int(3, 14) : rng.int(1, 5);
  const status = startOffset < 0
    ? rng.weighted([['approved', 84], ['rejected', 10], ['cancelled', 6]] as const)
    : rng.weighted([['pending', 44], ['approved', 48], ['rejected', 8]] as const);

  return {
    id: makeId('lv', index + 1),
    code: `IZN-${String(index + 1).padStart(5, '0')}`,
    employeeId: employee.id,
    employeeName: employee.fullName,
    departmentName: employee.departmentName,
    type,
    startDate: dayIso(startOffset),
    endDate: dayIso(startOffset + days - 1),
    days,
    reason: rng.pick(['Yillik izin kullanimi', 'Saglik raporu', 'Ailevi durum', 'Egitim', 'Tasinma', 'Resmi islem']),
    status,
    approverName: status === 'pending' ? undefined : (employee.managerName ?? users[7].fullName),
    decidedAt: status === 'pending' ? undefined : at(startOffset - rng.int(1, 10), 15),
    decisionNote: status === 'rejected' ? rng.pick(['Yogun sezon, tarih degistirilmeli', 'Yerine bakacak personel yok']) : undefined,
    coveringEmployeeName: status === 'approved' ? rng.pick(activeEmployees).fullName : undefined,
    ...audit,
  } satisfies LeaveRequest;
});

/* -------------------------------------------------------------------------- */
/* Bordro                                                                      */
/* -------------------------------------------------------------------------- */

const MONTH_NAMES = ['Ocak', 'Subat', 'Mart', 'Nisan', 'Mayis', 'Haziran', 'Temmuz', 'Agustos', 'Eylul', 'Ekim', 'Kasim', 'Aralik'];

export const payrollRuns: PayrollRun[] = Array.from({ length: 8 }, (_, index) => {
  const date = new Date(TODAY.getFullYear(), TODAY.getMonth() - (7 - index), 1);
  const gross = money(activeEmployees.reduce((acc, e) => acc + e.grossSalary, 0) * rng.float(0.97, 1.06));
  const sgkEmployee = money(gross * 0.15);
  const sgkEmployer = money(gross * 0.2275);
  const incomeTax = money(gross * 0.12);
  const stampTax = money(gross * 0.00759);
  const isCurrent = index === 7;

  return {
    id: makeId('pr', index + 1),
    period: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    status: isCurrent ? 'draft' : index === 6 ? 'approved' : 'paid',
    employeeCount: activeEmployees.length,
    grossTotal: gross,
    sgkEmployeeTotal: sgkEmployee,
    sgkEmployerTotal: sgkEmployer,
    incomeTaxTotal: incomeTax,
    stampTaxTotal: stampTax,
    netTotal: money(gross - sgkEmployee - incomeTax - stampTax),
    employerCostTotal: money(gross + sgkEmployer),
    paidAt: isCurrent || index === 6 ? undefined : dayIso(-((7 - index) * 30 - 5)),
    approvedByName: isCurrent ? undefined : users[7].fullName,
    ...audit,
  } satisfies PayrollRun;
});

export const payslips: Payslip[] = activeEmployees.map((employee, index) => {
  const run = payrollRuns[payrollRuns.length - 2];
  const overtime = money(rng.int(0, 22) * (employee.grossSalary / 225));
  const bonus = rng.bool(0.24) ? money(rng.int(2, 18) * 1000) : 0;
  const serviceCharge = money(rng.int(1, 9) * 900);
  const meal = money(22 * 260);
  const totalEarnings = money(employee.grossSalary + overtime + bonus + serviceCharge + meal);
  const sgkEmployee = money(totalEarnings * 0.14);
  const unemployment = money(totalEarnings * 0.01);
  const incomeTax = money(totalEarnings * 0.12);
  const stampTax = money(totalEarnings * 0.00759);
  const advance = rng.bool(0.18) ? money(rng.int(2, 10) * 1000) : 0;
  const deductions = money(sgkEmployee + unemployment + incomeTax + stampTax + advance);

  return {
    id: makeId('psl', index + 1),
    payrollRunId: run.id,
    employeeId: employee.id,
    employeeName: employee.fullName,
    departmentName: employee.departmentName,
    workedDays: rng.int(22, 30),
    grossSalary: employee.grossSalary,
    overtimePay: overtime,
    bonus,
    serviceCharge,
    mealAllowance: meal,
    totalEarnings,
    sgkEmployee,
    unemploymentInsurance: unemployment,
    incomeTax,
    stampTax,
    advanceDeduction: advance,
    otherDeductions: 0,
    totalDeductions: deductions,
    netPay: money(totalEarnings - deductions),
  } satisfies Payslip;
});

/* -------------------------------------------------------------------------- */
/* Performans ve egitim                                                        */
/* -------------------------------------------------------------------------- */

const REVIEW_CRITERIA = [
  ['Misafir memnuniyeti', 30],
  ['Ekip calismasi', 20],
  ['Is bilgisi ve yetkinlik', 20],
  ['Devam ve dakiklik', 15],
  ['Inisiyatif alma', 15],
] as const;

export const performanceReviews: PerformanceReview[] = activeEmployees.slice(0, 60).map((employee, index) => {
  const scores = REVIEW_CRITERIA.map(([criterion, weight]) => ({
    criterion,
    score: rng.int(2, 5),
    weight,
  }));
  const overall = Number(
    (scores.reduce((acc, s) => acc + s.score * s.weight, 0) / 100).toFixed(2),
  );
  return {
    id: makeId('rev', index + 1),
    employeeId: employee.id,
    employeeName: employee.fullName,
    period: `${TODAY.getFullYear()} ${MONTH_NAMES[Math.max(0, TODAY.getMonth() - 1)]}`,
    reviewerName: employee.managerName ?? users[7].fullName,
    scores,
    overallScore: overall,
    strengths: rng.pick(['Misafir iletisimi cok guclu', 'Ekip icinde yonlendirici', 'Detaylara dikkat ediyor', 'Kriz anlarinda sakin']),
    improvements: rng.pick(['Raporlama duzeni gelistirilmeli', 'Zaman yonetimi', 'Yabanci dil pratigi', 'Sistem kullanimi egitimi']),
    goals: rng.pick(['Ceyrek sonunda capraz egitim tamamlanacak', 'Misafir memnuniyet puani 9 uzerine cikarilacak', 'Ekip ici mentorluk ustlenilecek']),
    status: rng.weighted([['acknowledged', 58], ['submitted', 30], ['draft', 12]] as const),
    ...audit,
  } satisfies PerformanceReview;
});

const TRAINING_TITLES: [string, TrainingRecord['category']][] = [
  ['Ise Yeni Baslayanlar Oryantasyonu', 'onboarding'],
  ['Yangin Guvenligi ve Tahliye', 'safety'],
  ['Ilk Yardim', 'safety'],
  ['Hijyen ve Gida Guvenligi', 'hygiene'],
  ['Misafir Iliskileri ve Sikayet Yonetimi', 'service'],
  ['Ingilizce Konusma Pratigi', 'language'],
  ['Rusca Temel Seviye', 'language'],
  ['Otel Yonetim Sistemi Kullanimi', 'technical'],
  ['KVKK ve Veri Guvenligi', 'technical'],
];

export const trainings: TrainingRecord[] = Array.from({ length: 180 }, (_, index) => {
  const employee = rng.pick(activeEmployees);
  const [title, category] = rng.pick(TRAINING_TITLES);
  const status = rng.weighted([
    ['completed', 58], ['planned', 20], ['in_progress', 14], ['expired', 8],
  ] as const);
  const completedOffset = -rng.int(10, 500);
  return {
    id: makeId('trn', index + 1),
    employeeId: employee.id,
    employeeName: employee.fullName,
    title,
    category,
    provider: rng.pick(['Ic Egitim', 'Turizm Egitim Merkezi', 'Online Platform', 'Danisman Firma']),
    completedAt: ['completed', 'expired'].includes(status) ? dayIso(completedOffset) : undefined,
    expiresAt: ['completed', 'expired'].includes(status) ? dayIso(completedOffset + 365) : undefined,
    status,
  } satisfies TrainingRecord;
});
