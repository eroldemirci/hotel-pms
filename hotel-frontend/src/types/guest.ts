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
  /** TC kimlik / pasaport — KVKK geregi maskeli gosterilir, yetkiye bagli acilir. */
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
  /** Misafirin tercihleri — check-in ekraninda operasyona hatirlatilir. */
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
  /** KVKK acik riza kayitlari. */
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
  /** Acentaya taninan komisyon orani (%). */
  commissionRate: number;
  /** Kontratli fiyat listesi kimligi. */
  contractRatePlanId?: ID;
  creditLimit: number;
  currentBalance: number;
  paymentTermDays: number;
  isActive: boolean;
}
