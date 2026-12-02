import type { AuditFields, DateOnly, DateTime, ID } from './common';

export const LOYALTY_TIERS = ['none', 'silver', 'gold', 'platinum'] as const;
export type LoyaltyTier = (typeof LOYALTY_TIERS)[number];

export interface Guest extends AuditFields {
  id: ID;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  nationality: string;
  /** National ID or passport. Shown masked by default. */
  identityType: 'tc' | 'passport' | 'other';
  identityNumber: string;
  birthDate?: DateOnly;
  gender?: 'female' | 'male' | 'other' | 'undisclosed';
  address?: string;
  city?: string;
  country: string;
  companyId?: ID;
  loyaltyTier: LoyaltyTier;
  loyaltyPoints: number;
  /** Shown to the front desk at check-in. */
  preferences: string[];
  allergies?: string;
  vip: boolean;
  blacklisted: boolean;
  blacklistReason?: string;
  notes?: string;
  totalStays: number;
  totalNights: number;
  totalSpend: number;
  lastStayDate?: DateOnly;
  /** KVKK (GDPR equivalent) consent records. */
  marketingConsent: boolean;
  consentUpdatedAt?: DateTime;
  avatarUrl?: string;
}

export const COMPANY_TYPES = ['corporate', 'travel_agency', 'tour_operator', 'ota'] as const;
export type CompanyType = (typeof COMPANY_TYPES)[number];

export interface Company extends AuditFields {
  id: ID;
  name: string;
  type: CompanyType;
  taxOffice: string;
  taxNumber: string;
  contactName: string;
  email: string;
  phone: string;
  address: string;
  commissionRate: number;
  contractRatePlanId?: ID;
  creditLimit: number;
  currentBalance: number;
  paymentTermDays: number;
  isActive: boolean;
}
