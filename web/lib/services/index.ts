// MODINSClinic Services Bundle Dynamic Export (Mock vs Live)

import { getDataSource } from './api';

import {
  MockAuthService,
  MockClinicalService,
  MockDiagnosticsService,
  MockInventoryService,
  MockBillingService,
  MockHRService,
  MockSupportService,
  MockAmbulanceService,
  MockReportingService
} from './mockService';

import {
  SupabaseAuthService,
  SupabaseClinicalService,
  SupabaseDiagnosticsService,
  SupabaseInventoryService,
  SupabaseBillingService,
  SupabaseHRService,
  SupabaseSupportService,
  SupabaseAmbulanceService,
  SupabaseReportingService
} from './supabaseService';

const isLive = getDataSource() === 'live';

export const AuthService = isLive ? SupabaseAuthService : MockAuthService;
export const ClinicalService = isLive ? SupabaseClinicalService : MockClinicalService;
export const DiagnosticsService = isLive ? SupabaseDiagnosticsService : MockDiagnosticsService;
export const InventoryService = isLive ? SupabaseInventoryService : MockInventoryService;
export const BillingService = isLive ? SupabaseBillingService : MockBillingService;
export const HRService = isLive ? SupabaseHRService : MockHRService;
export const SupportService = isLive ? SupabaseSupportService : MockSupportService;
export const AmbulanceService = isLive ? SupabaseAmbulanceService : MockAmbulanceService;
export const ReportingService = isLive ? SupabaseReportingService : MockReportingService;

export * from './api';
export * from './nihmsService';
export { getDataSource, setDataSource } from './api';
export { MockAuthService } from './mockService';
export { SupabaseAuthService } from './supabaseService';

