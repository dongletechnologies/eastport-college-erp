/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Eastport International Training College - Central Component Library
 * Categorized barrel exports with verified export signatures
 */

// =============================================================================
// 1. CORE UI, NAVIGATION & DASHBOARDS
// =============================================================================
export { default as Sidebar } from "./Sidebar";
export { default as DashboardView } from "./DashboardView";
export { default as ModuleViewsController } from "./ModuleViewsController";
export { default as PortalHeaderBanner } from "./PortalHeaderBanner";
export { default as LoginView } from "./LoginView";
export { ErrorBoundary } from "./ErrorBoundary";
export { NotificationPopover } from "./NotificationPopover";
export { RoleIcon } from "./RoleIcon";
export { default as EastportLogo, DongleLogo } from "./EastportLogo";
export { default as StudentSearchSelector } from "./StudentSearchSelector";
export { default as BookSearchSelector } from "./BookSearchSelector";

// =============================================================================
// 2. ACADEMIC, TIMETABLING & TRANSCRIPTS
// =============================================================================
export { default as TimetablingView } from "./TimetablingView";
export { CourseUnitsModal } from "./CourseUnitsModal";
export { AcademicReportsSuite } from "./AcademicReportsSuite";
export { default as ExamAccessCardModule } from "./ExamAccessCardModule";
export { default as MarksAuditStandalonePage } from "./MarksAuditStandalonePage";
export { default as ReportCardStandalonePage } from "./ReportCardStandalonePage";
export { default as TranscriptStandalonePage } from "./TranscriptStandalonePage";

// =============================================================================
// 3. FINANCIALS, M-PESA & TAXATION
// =============================================================================
export { default as KenyanFinanceView } from "./KenyanFinanceView";
export { default as SchoolFinanceView } from "./SchoolFinanceView";
export { KraEtimsSettingsCard } from "./KraEtimsSettingsCard";
export { default as MpesaStkPushModal } from "./MpesaStkPushModal";

// =============================================================================
// 4. ADMISSIONS & DATA IMPORT
// =============================================================================
export { PublicOnlineApplicationPortal } from "./PublicOnlineApplicationPortal";
export { ApplicantCsvImporter } from "./ApplicantCsvImporter";
export { default as ExcelDataImporter } from "./ExcelDataImporter";

// =============================================================================
// 5. PROCUREMENT & SUPPLY CHAIN
// =============================================================================
export { default as ProcurementModuleView } from "./ProcurementModuleView";
export { default as ProcurementRequisitionView } from "./ProcurementRequisitionView";
export { default as ProcurementContractTenderView } from "./ProcurementContractTenderView";
export { default as ProcurementDeliveryView } from "./ProcurementDeliveryView";
export { default as ProcurementReportsView } from "./ProcurementReportsView";

// =============================================================================
// 6. FRONT OFFICE & VISITOR MANAGEMENT
// =============================================================================
export { default as ReceptionVisitorView } from "./ReceptionVisitorView";

// =============================================================================
// 7. ADMINISTRATION & DIAGNOSTICS
// =============================================================================
export { default as DeveloperControlView } from "./DeveloperControlView";
export { UserProfileModal } from "./UserProfileModal";
export { SubmoduleManagementModal } from "./SubmoduleManagementModal";
export { default as SupabaseConnectModal } from "./SupabaseConnectModal";
export { default as VpsDatabaseDiagnosticWidget } from "./VpsDatabaseDiagnosticWidget";
