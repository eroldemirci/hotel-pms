import type { AuditFields, DateOnly, DateTime, ID } from './common';

export interface Department extends AuditFields {
  id: ID;
  code: string;
  name: string;
  managerId?: ID;
  managerName?: string;
  costCenterId?: ID;
  employeeCount: number;
  isActive: boolean;
}

export interface Position extends AuditFields {
  id: ID;
  title: string;
  departmentId: ID;
  departmentName: string;
  minSalary: number;
  maxSalary: number;
  headcount: number;
  filledCount: number;
}

export const EMPLOYMENT_TYPES = ['full_time', 'part_time', 'seasonal', 'intern', 'contractor'] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

export const EMPLOYEE_STATUSES = ['active', 'on_leave', 'probation', 'notice_period', 'terminated'] as const;
export type EmployeeStatus = (typeof EMPLOYEE_STATUSES)[number];

export interface Employee extends AuditFields {
  id: ID;
  code: string;
  firstName: string;
  lastName: string;
  fullName: string;
  identityNumber: string;
  birthDate: DateOnly;
  gender: 'female' | 'male' | 'other';
  email: string;
  phone: string;
  address: string;
  city: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  departmentId: ID;
  departmentName: string;
  positionId: ID;
  positionTitle: string;
  managerId?: ID;
  managerName?: string;
  employmentType: EmploymentType;
  status: EmployeeStatus;
  hireDate: DateOnly;
  terminationDate?: DateOnly;
  /** Gross monthly salary. */
  grossSalary: number;
  netSalary: number;
  iban: string;
  sgkNumber: string;
  annualLeaveEntitlement: number;
  annualLeaveUsed: number;
  annualLeaveRemaining: number;
  photoUrl?: string;
  userId?: ID;
  documents: { name: string; type: string; uploadedAt: DateTime; url: string }[];
}

export const SHIFT_TYPES = ['morning', 'evening', 'night', 'split', 'off'] as const;
export type ShiftType = (typeof SHIFT_TYPES)[number];

export interface ShiftTemplate {
  id: ID;
  name: string;
  type: ShiftType;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  color: string;
}

export interface ShiftAssignment {
  id: ID;
  date: DateOnly;
  employeeId: ID;
  employeeName: string;
  departmentId: ID;
  shiftTemplateId: ID;
  shiftName: string;
  shiftType: ShiftType;
  startTime: string;
  endTime: string;
  status: 'planned' | 'confirmed' | 'swapped' | 'absent';
  note?: string;
}

export interface Attendance {
  id: ID;
  date: DateOnly;
  employeeId: ID;
  employeeName: string;
  departmentName: string;
  checkIn?: string;
  checkOut?: string;
  workedMinutes: number;
  overtimeMinutes: number;
  lateMinutes: number;
  status: 'present' | 'absent' | 'late' | 'leave' | 'holiday' | 'off';
  note?: string;
}

export const LEAVE_TYPES = [
  'annual',
  'sick',
  'unpaid',
  'maternity',
  'paternity',
  'marriage',
  'bereavement',
  'excuse',
] as const;
export type LeaveType = (typeof LEAVE_TYPES)[number];

export interface LeaveRequest extends AuditFields {
  id: ID;
  code: string;
  employeeId: ID;
  employeeName: string;
  departmentName: string;
  type: LeaveType;
  startDate: DateOnly;
  endDate: DateOnly;
  days: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  approverName?: string;
  decidedAt?: DateTime;
  decisionNote?: string;
  /** Who covers the shifts while this person is away. */
  coveringEmployeeName?: string;
}

export interface PayrollRun extends AuditFields {
  id: ID;
  period: string;
  year: number;
  month: number;
  status: 'draft' | 'calculated' | 'approved' | 'paid';
  employeeCount: number;
  grossTotal: number;
  sgkEmployeeTotal: number;
  sgkEmployerTotal: number;
  incomeTaxTotal: number;
  stampTaxTotal: number;
  netTotal: number;
  employerCostTotal: number;
  paidAt?: DateOnly;
  approvedByName?: string;
}

export interface Payslip {
  id: ID;
  payrollRunId: ID;
  employeeId: ID;
  employeeName: string;
  departmentName: string;
  workedDays: number;
  grossSalary: number;
  overtimePay: number;
  bonus: number;
  /** Share of the service charge pool. */
  serviceCharge: number;
  mealAllowance: number;
  totalEarnings: number;
  sgkEmployee: number;
  unemploymentInsurance: number;
  incomeTax: number;
  stampTax: number;
  advanceDeduction: number;
  otherDeductions: number;
  totalDeductions: number;
  netPay: number;
}

export interface PerformanceReview extends AuditFields {
  id: ID;
  employeeId: ID;
  employeeName: string;
  period: string;
  reviewerName: string;
  /** 1 to 5. */
  scores: { criterion: string; score: number; weight: number }[];
  overallScore: number;
  strengths: string;
  improvements: string;
  goals: string;
  status: 'draft' | 'submitted' | 'acknowledged';
}

export interface TrainingRecord {
  id: ID;
  employeeId: ID;
  employeeName: string;
  title: string;
  category: 'onboarding' | 'safety' | 'service' | 'hygiene' | 'language' | 'technical';
  provider: string;
  completedAt?: DateOnly;
  expiresAt?: DateOnly;
  status: 'planned' | 'in_progress' | 'completed' | 'expired';
  certificateUrl?: string;
}
