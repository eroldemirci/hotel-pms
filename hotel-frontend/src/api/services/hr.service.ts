import type {
  Attendance,
  ChannelPerformance,
  ChannelSyncLog,
  Department,
  Employee,
  GuestSatisfaction,
  LeaveRequest,
  Paginated,
  PayrollRun,
  Payslip,
  PerformanceReview,
  Position,
  ReportDefinition,
  SalesChannel,
  ShiftAssignment,
  ShiftTemplate,
  TrainingRecord,
} from '@/types';
import { matchesSearch, paginate } from '@/lib/utils';
import { dayIso } from '../mock/context';
import { endpoints } from '../endpoints';
import { request } from '../http';
import { db } from '../mock/db';
import { mock, inRange, sortBy } from './core';

const round = (value: number) => Math.round(value * 100) / 100;

export const hrApi = {
  employees: (
    params: { search?: string; departmentId?: string; status?: string; page?: number; pageSize?: number } = {},
  ) =>
    request<Paginated<Employee>>({ method: 'GET', url: endpoints.hr.employees, params }, () =>
      mock(() => {
        const filtered = db.employees.filter((employee) => {
          if (params.departmentId && employee.departmentId !== params.departmentId) return false;
          if (params.status && employee.status !== params.status) return false;
          return matchesSearch(
            [employee.fullName, employee.code, employee.email, employee.positionTitle],
            params.search,
          );
        });
        return paginate(sortBy(filtered, 'fullName'), params.page, params.pageSize ?? 20);
      }),
    ),

  employee: (id: string) =>
    request<Employee>({ method: 'GET', url: endpoints.hr.employeeDetail(id) }, () =>
      mock(() => db.employees.find((e) => e.id === id)!, 180),
    ),

  updateEmployee: (id: string, payload: Partial<Employee>) =>
    request<Employee>({ method: 'PATCH', url: endpoints.hr.employeeDetail(id), data: payload }, () =>
      mock(() => {
        const employee = db.employees.find((e) => e.id === id)!;
        Object.assign(employee, payload, { updatedAt: new Date().toISOString() });
        if (payload.firstName || payload.lastName) employee.fullName = `${employee.firstName} ${employee.lastName}`;
        return employee;
      }, 340),
    ),

  departments: () =>
    request<Department[]>({ method: 'GET', url: endpoints.hr.departments }, () => mock(() => db.departments, 140)),
  positions: () =>
    request<Position[]>({ method: 'GET', url: endpoints.hr.positions }, () => mock(() => db.positions, 140)),
  shiftTemplates: () =>
    request<ShiftTemplate[]>({ method: 'GET', url: endpoints.hr.shiftTemplates }, () =>
      mock(() => db.shiftTemplates, 120),
    ),

  shifts: (params: { from?: string; to?: string; departmentId?: string } = {}) =>
    request<ShiftAssignment[]>({ method: 'GET', url: endpoints.hr.shifts, params }, () =>
      mock(() =>
        db.shiftAssignments.filter((shift) => {
          if (params.departmentId && shift.departmentId !== params.departmentId) return false;
          return inRange(shift.date, params.from, params.to);
        }),
      ),
    ),

  updateShift: (id: string, shiftTemplateId: string) =>
    request<ShiftAssignment>({ method: 'PATCH', url: `${endpoints.hr.shifts}/${id}`, data: { shiftTemplateId } }, () =>
      mock(() => {
        const shift = db.shiftAssignments.find((s) => s.id === id)!;
        const template = db.shiftTemplates.find((t) => t.id === shiftTemplateId)!;
        shift.shiftTemplateId = template.id;
        shift.shiftName = template.name;
        shift.shiftType = template.type;
        shift.startTime = template.startTime;
        shift.endTime = template.endTime;
        return shift;
      }, 240),
    ),

  attendance: (params: { from?: string; to?: string; employeeId?: string; departmentName?: string } = {}) =>
    request<Attendance[]>({ method: 'GET', url: endpoints.hr.attendance, params }, () =>
      mock(() =>
        db.attendance.filter((record) => {
          if (params.employeeId && record.employeeId !== params.employeeId) return false;
          if (params.departmentName && record.departmentName !== params.departmentName) return false;
          return inRange(record.date, params.from ?? dayIso(-6), params.to ?? dayIso(0));
        }),
      ),
    ),

  leaves: (params: { status?: string; type?: string; search?: string; page?: number; pageSize?: number } = {}) =>
    request<Paginated<LeaveRequest>>({ method: 'GET', url: endpoints.hr.leaves, params }, () =>
      mock(() => {
        const filtered = db.leaveRequests.filter((leave) => {
          if (params.status && leave.status !== params.status) return false;
          if (params.type && leave.type !== params.type) return false;
          return matchesSearch([leave.employeeName, leave.code, leave.departmentName], params.search);
        });
        return paginate(sortBy(filtered, 'startDate', 'desc'), params.page, params.pageSize ?? 20);
      }),
    ),

  decideLeave: (id: string, payload: { status: 'approved' | 'rejected'; note?: string }) =>
    request<LeaveRequest>({ method: 'POST', url: endpoints.hr.leaveDecision(id), data: payload }, () =>
      mock(() => {
        const leave = db.leaveRequests.find((l) => l.id === id)!;
        leave.status = payload.status;
        leave.decisionNote = payload.note;
        leave.decidedAt = new Date().toISOString();
        leave.approverName = db.demoUser.fullName;
        if (payload.status === 'approved' && leave.type === 'annual') {
          const employee = db.employees.find((e) => e.id === leave.employeeId);
          if (employee) {
            employee.annualLeaveUsed += leave.days;
            employee.annualLeaveRemaining = Math.max(0, employee.annualLeaveEntitlement - employee.annualLeaveUsed);
          }
        }
        return leave;
      }, 380),
    ),

  payrollRuns: () =>
    request<PayrollRun[]>({ method: 'GET', url: endpoints.hr.payrollRuns }, () =>
      mock(() => sortBy(db.payrollRuns, 'period', 'desc'), 180),
    ),

  payslips: (runId: string, params: { search?: string; page?: number; pageSize?: number } = {}) =>
    request<Paginated<Payslip>>({ method: 'GET', url: endpoints.hr.payslips(runId), params }, () =>
      mock(() => {
        const filtered = db.payslips.filter((slip) =>
          matchesSearch([slip.employeeName, slip.departmentName], params.search),
        );
        return paginate(sortBy(filtered, 'netPay', 'desc'), params.page, params.pageSize ?? 25);
      }),
    ),

  reviews: (params: { search?: string; page?: number; pageSize?: number } = {}) =>
    request<Paginated<PerformanceReview>>({ method: 'GET', url: endpoints.hr.reviews, params }, () =>
      mock(() => {
        const filtered = db.performanceReviews.filter((review) =>
          matchesSearch([review.employeeName, review.reviewerName], params.search),
        );
        return paginate(sortBy(filtered, 'overallScore', 'desc'), params.page, params.pageSize ?? 20);
      }),
    ),

  trainings: (params: { search?: string; status?: string; page?: number; pageSize?: number } = {}) =>
    request<Paginated<TrainingRecord>>({ method: 'GET', url: endpoints.hr.trainings, params }, () =>
      mock(() => {
        const filtered = db.trainings.filter((training) => {
          if (params.status && training.status !== params.status) return false;
          return matchesSearch([training.employeeName, training.title, training.provider], params.search);
        });
        return paginate(filtered, params.page, params.pageSize ?? 20);
      }),
    ),
};

export const channelsApi = {
  list: () =>
    request<SalesChannel[]>({ method: 'GET', url: endpoints.channels.list }, () => mock(() => db.salesChannels, 200)),

  logs: (channelId?: string) =>
    request<ChannelSyncLog[]>({ method: 'GET', url: endpoints.channels.logs, params: { channelId } }, () =>
      mock(
        () =>
          sortBy(
            db.channelSyncLogs.filter((log) => !channelId || log.channelId === channelId),
            'at',
            'desc',
          ),
        220,
      ),
    ),

  sync: (channelId: string) =>
    request<SalesChannel>({ method: 'POST', url: endpoints.channels.sync(channelId) }, () =>
      mock(() => {
        const channel = db.salesChannels.find((c) => c.id === channelId)!;
        channel.syncStatus = 'ok';
        channel.syncError = undefined;
        channel.lastSyncAt = new Date().toISOString();
        db.channelSyncLogs.unshift({
          id: `csl-${Date.now()}`,
          channelId: channel.id,
          channelName: channel.name,
          at: channel.lastSyncAt,
          direction: 'push',
          type: 'rates',
          status: 'success',
          affectedDates: 120,
          message: 'Elle baslatilan gonderim tamamlandi',
        });
        return channel;
      }, 1100),
    ),

  performance: () =>
    request<ChannelPerformance[]>({ method: 'GET', url: endpoints.channels.performance }, () =>
      mock(() => {
        const buckets = new Map<
          string,
          { reservations: number; roomNights: number; revenue: number; cancelled: number }
        >();
        db.reservations.forEach((reservation) => {
          const entry = buckets.get(reservation.source) ?? { reservations: 0, roomNights: 0, revenue: 0, cancelled: 0 };
          entry.reservations += 1;
          if (reservation.status === 'cancelled') entry.cancelled += 1;
          else {
            entry.roomNights += reservation.nights;
            entry.revenue += reservation.roomsTotal;
          }
          buckets.set(reservation.source, entry);
        });

        const commissionBySource: Record<string, number> = {
          booking_com: 17,
          expedia: 16,
          airbnb: 14,
          agency: 12,
          tour_operator: 14,
          corporate: 0,
          direct: 0,
          website: 2,
          phone: 0,
          walk_in: 0,
        };

        return [...buckets.entries()]
          .map(([channel, value]) => {
            const commissionRate = commissionBySource[channel] ?? 0;
            const commission = round((value.revenue * commissionRate) / 100);
            return {
              channel,
              reservations: value.reservations,
              roomNights: value.roomNights,
              grossRevenue: round(value.revenue),
              commission,
              netRevenue: round(value.revenue - commission),
              adr: round(value.revenue / Math.max(1, value.roomNights)),
              cancellationRate: round((value.cancelled / Math.max(1, value.reservations)) * 100),
              netAdr: round((value.revenue - commission) / Math.max(1, value.roomNights)),
            } satisfies ChannelPerformance;
          })
          .sort((a, b) => b.grossRevenue - a.grossRevenue);
      }, 380),
    ),
};

export const reportsApi = {
  definitions: () =>
    request<ReportDefinition[]>({ method: 'GET', url: endpoints.reports.definitions }, () =>
      mock(() => db.reportDefinitions, 160),
    ),

  satisfaction: () =>
    request<GuestSatisfaction[]>({ method: 'GET', url: endpoints.reports.satisfaction }, () =>
      mock(() => db.guestSatisfaction, 200),
    ),
};
