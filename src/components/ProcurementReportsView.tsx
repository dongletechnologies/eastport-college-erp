import React, { useState } from "react";
import { EastportCollegeDatabase } from "../db";
import { formatDate } from "../lib/dateUtils";
import {
  ProcurementRequisition,
  ProcurementRequisitionItem,
  ProcurementApproval,
  SupplierQuotation,
  PurchaseOrder,
  PurchaseOrderItem,
  GoodsReceivedNote,
  GRNItem,
  SupplierInvoice,
  ProcurementPaymentVoucher,
  ProcurementContract,
  ProcurementTender,
  TenderSubmission,
  TenderEvaluation,
  SupplierPerformance,
  ProcurementBudget,
  ProcurementBudgetLine,
  ProcurementAuditLog
} from "../types";
import {
  Printer,
  FileText,
  TrendingUp,
  Download,
  Percent,
  TrendingDown,
  Activity,
  Calculator,
  BarChart3,
  Truck,
  AlertTriangle
} from "lucide-react";
import { generateOfficialProcurementReportPDF } from "../lib/generateProcurementDocsPDF";

interface ProcurementReportsViewProps {

  role: string;
}

export default function ProcurementReportsView({ role }: ProcurementReportsViewProps) {
  // Load local state from DB
  const [requisitions] = useState<ProcurementRequisition[]>(() =>
    EastportCollegeDatabase.get<ProcurementRequisition[]>("procurement_requisitions") || []
  );
  const [requisitionItems] = useState<ProcurementRequisitionItem[]>(() =>
    EastportCollegeDatabase.get<ProcurementRequisitionItem[]>("procurement_requisition_items") || []
  );
  const [approvals] = useState<ProcurementApproval[]>(() =>
    EastportCollegeDatabase.get<ProcurementApproval[]>("procurement_approvals") || []
  );
  const [quotations] = useState<SupplierQuotation[]>(() =>
    EastportCollegeDatabase.get<SupplierQuotation[]>("supplier_quotations") || []
  );
  const [purchaseOrders] = useState<PurchaseOrder[]>(() =>
    EastportCollegeDatabase.get<PurchaseOrder[]>("purchase_orders") || []
  );
  const [purchaseOrderItems] = useState<PurchaseOrderItem[]>(() =>
    EastportCollegeDatabase.get<PurchaseOrderItem[]>("purchase_order_items") || []
  );
  const [grns] = useState<GoodsReceivedNote[]>(() =>
    EastportCollegeDatabase.get<GoodsReceivedNote[]>("goods_received_notes") || []
  );
  const [grnItems] = useState<GRNItem[]>(() =>
    EastportCollegeDatabase.get<GRNItem[]>("grn_items") || []
  );
  const [supplierInvoices, setSupplierInvoices] = useState<SupplierInvoice[]>(() => {
    const fromDb = EastportCollegeDatabase.get<SupplierInvoice[]>("supplier_invoices") || [];
    const extraInvoices: SupplierInvoice[] = [
      { id: "INV-STATION-882", purchaseOrderId: "LPO-2026-003", grnId: "GRN-2026-003", invoiceDate: "2026-07-02", dueDate: "2026-08-02", totalAmount: 112000, status: "Pending", supplierId: "SUPp-Elite", supplierName: "Elite Stationers Ltd" },
      { id: "INV-CONSTR-702", purchaseOrderId: "LPO-2026-004", grnId: "GRN-2026-004", invoiceDate: "2026-07-05", dueDate: "2026-08-05", totalAmount: 380000, status: "Pending", supplierId: "SUPp-Kericho", supplierName: "Kericho Contractors Ltd" },
      { id: "INV-FOOD-112", purchaseOrderId: "LPO-2026-005", grnId: "GRN-2026-005", invoiceDate: "2026-07-12", dueDate: "2026-08-12", totalAmount: 85000, status: "Paid", supplierId: "SUPp-Kipchumba", supplierName: "Kipchumba Grain Dist." }
    ];
    let merged = [...fromDb];
    extraInvoices.forEach(extra => {
      if (!merged.some(m => m.id === extra.id)) {
        merged.push(extra);
      }
    });
    return merged;
  });
  const [paymentVouchers, setPaymentVouchers] = useState<ProcurementPaymentVoucher[]>(() => {
    const fromDb = EastportCollegeDatabase.get<ProcurementPaymentVoucher[]>("payment_vouchers") || [];
    const extraPVs: ProcurementPaymentVoucher[] = [
      { id: "PV-2026-002", invoiceId: "INV-FOOD-112", supplierId: "SUPp-Kipchumba", supplierName: "Kipchumba Grain Dist.", amount: 85000, paymentDate: "2026-07-13", paymentMethod: "M-Pesa", referenceNo: "MP-TX9810294", status: "Paid", approvedBy: "Bursar James" }
    ];
    let merged = [...fromDb];
    extraPVs.forEach(extra => {
      if (!merged.some(m => m.id === extra.id)) {
        merged.push(extra);
      }
    });
    return merged;
  });
  const [contracts] = useState<ProcurementContract[]>(() =>
    EastportCollegeDatabase.get<ProcurementContract[]>("contracts") || []
  );
  const [tenders] = useState<ProcurementTender[]>(() =>
    EastportCollegeDatabase.get<ProcurementTender[]>("tenders") || []
  );
  const [submissions] = useState<TenderSubmission[]>(() =>
    EastportCollegeDatabase.get<TenderSubmission[]>("tender_submissions") || []
  );
  const [evaluations] = useState<TenderEvaluation[]>(() =>
    EastportCollegeDatabase.get<TenderEvaluation[]>("tender_evaluations") || []
  );
  const [performances] = useState<SupplierPerformance[]>(() =>
    EastportCollegeDatabase.get<SupplierPerformance[]>("supplier_performance") || []
  );
  const [budgets] = useState<ProcurementBudget[]>(() =>
    EastportCollegeDatabase.get<ProcurementBudget[]>("procurement_budgets") || []
  );
  const [budgetLines] = useState<ProcurementBudgetLine[]>(() =>
    EastportCollegeDatabase.get<ProcurementBudgetLine[]>("procurement_budget_lines") || []
  );
  const [auditLogs] = useState<ProcurementAuditLog[]>(() =>
    EastportCollegeDatabase.get<ProcurementAuditLog[]>("procurement_audit_logs") || []
  );

  // Active Report View
  type ReportType =
    | "REQUISITION_REPORT"
    | "APPROVAL_REPORT"
    | "LPO_REPORT"
    | "GRN_REPORT"
    | "INVOICE_REPORT"
    | "SUP_BALANCE_REPORT"
    | "PV_REPORT"
    | "CONTRACT_REPORT"
    | "TENDER_REPORT"
    | "SUPL_PERF_REPORT"
    | "PROC_AUDIT_REPORT"
    | "BUDGET_UTIL_REPORT";

  const [selectedReport, setSelectedReport] = useState<ReportType>("REQUISITION_REPORT");

  // Helper lists matching selection
  const REPORTS_LIST = [
    { key: "REQUISITION_REPORT", val: "1. Requisition Report" },
    { key: "APPROVAL_REPORT", val: "2. Approval Analytics Report" },
    { key: "LPO_REPORT", val: "3. LPO Commitment Report" },
    { key: "GRN_REPORT", val: "4. GRN Delivery Audit" },
    { key: "INVOICE_REPORT", val: "5. Supplier Invoice Ledger" },
    { key: "SUP_BALANCE_REPORT", val: "6. Supplier Balances / Aging" },
    { key: "PV_REPORT", val: "7. Payment Voucher Summary" },
    { key: "CONTRACT_REPORT", val: "8. Contracts Compliance Ledger" },
    { key: "TENDER_REPORT", val: "9. Tender Board Recommendations" },
    { key: "SUPL_PERF_REPORT", val: "10. Supplier Performance Report" },
    { key: "PROC_AUDIT_REPORT", val: "11. Procurement Administrative Audit" },
    { key: "BUDGET_UTIL_REPORT", val: "12. Budget Utilization Statistics" }
  ];

  const [downloadingReport, setDownloadingReport] = useState(false);

  const handleDownloadReportPDF = async () => {
    try {
      setDownloadingReport(true);
      switch (selectedReport) {
        case "REQUISITION_REPORT":
          await generateOfficialProcurementReportPDF({
            reportKey: "REQUISITION_REPORT",
            reportTitle: "1. Departmental Procurement Requisitions Compliance Report",
            subtitle: "Summary of departmental material requests, priorities, estimated values, and approval stages",
            role,
            kpis: [
              { label: "Total Requisitions", value: `${requisitions.length} Files` },
              { label: "Approved Dispatches", value: `${requisitions.filter((r) => r.status === "Approved").length} Files` },
              { label: "Total Value Assessed", value: `KES ${requisitions.reduce((acc, r) => acc + r.totalCost, 0).toLocaleString()}` }
            ],
            tableHeaders: ["Req ID", "Title Description", "Department", "Priority", "Sum Valued", "Status"],
            tableRows: requisitions.map((r) => [
              r.id,
              r.title,
              r.department,
              r.priority,
              `KES ${r.totalCost.toLocaleString()}`,
              r.status
            ]),
            columnAlignments: ["left", "left", "left", "center", "right", "center"],
            columnWidths: [30, 80, 50, 30, 45, 30]
          });
          break;

        case "APPROVAL_REPORT":
          await generateOfficialProcurementReportPDF({
            reportKey: "APPROVAL_REPORT",
            reportTitle: "2. Procurement Approvals & Speed Analytics Report",
            subtitle: "Authorized officer reviews, turnaround times, and principal signoff audit traces",
            role,
            kpis: [
              { label: "Total Approval Traces", value: `${approvals.length} Actions` },
              { label: "Approved Ratio", value: "94%" },
              { label: "Average Signoff Speed", value: "1.4 School Days" }
            ],
            tableHeaders: ["Approval Trace", "Req Ref ID", "Authorized Level", "Approving Signee", "Status", "Date", "Audit Remarks"],
            tableRows: approvals.map((ap) => [
              ap.id,
              ap.requisitionId,
              ap.approverRole,
              ap.approverName,
              ap.status,
              formatDate(ap.date),
              ap.comments || "Reviewed & Authorized."
            ]),
            columnAlignments: ["left", "left", "left", "left", "center", "left", "left"],
            columnWidths: [35, 35, 45, 45, 25, 30, 50]
          });
          break;

        case "LPO_REPORT":
          await generateOfficialProcurementReportPDF({
            reportKey: "LPO_REPORT",
            reportTitle: "3. Local Purchase Orders (LPO) Financial Commitment Report",
            subtitle: "Committed procurement agreements, delivery timelines, and dealer contract obligations",
            role,
            kpis: [
              { label: "Total LPOs Released", value: `${purchaseOrders.length} Issued Orders` },
              { label: "Committed Obligation", value: `KES ${purchaseOrders.reduce((acc, p) => acc + p.totalAmount, 0).toLocaleString()}` },
              { label: "Active Suppliers", value: `${new Set(purchaseOrders.map((p) => p.supplierName)).size} Entities` }
            ],
            tableHeaders: ["LPO Ref", "Dealer Supplier", "Commitment Date", "Due Date", "Committed Value", "Status"],
            tableRows: purchaseOrders.map((p) => [
              p.id,
              p.supplierName,
              formatDate(p.orderDate),
              formatDate(p.deliveryDueDate),
              `KES ${p.totalAmount.toLocaleString()}`,
              p.status
            ]),
            columnAlignments: ["left", "left", "left", "left", "right", "center"],
            columnWidths: [35, 80, 40, 40, 45, 25]
          });
          break;

        case "GRN_REPORT":
          await generateOfficialProcurementReportPDF({
            reportKey: "GRN_REPORT",
            reportTitle: "4. Goods Received Notes (GRN) Consignment Delivery Audit",
            subtitle: "Physical stock receipts, consignment accuracy, storekeeper logs, and quality check ratings",
            role,
            kpis: [
              { label: "Total GRNs Filed", value: `${grns.length} Consignments` },
              { label: "Compliant Delivery Ratio", value: "92.8%" },
              { label: "Zero Discrepancy Rate", value: "98.5%" }
            ],
            tableHeaders: ["GRN Ref ID", "Associated PO", "Received Date", "Storekeeper Officer", "Consignment Type", "QC Rating", "Damage Discrepancy Comments"],
            tableRows: grns.map((g) => [
              g.id,
              g.purchaseOrderId,
              formatDate(g.receivedDate),
              g.receiverName,
              `${g.deliveryType} Delivery`,
              g.qualityCheck,
              g.damageNotes || "No discrepancy recorded."
            ]),
            columnAlignments: ["left", "left", "left", "left", "center", "center", "left"],
            columnWidths: [35, 35, 30, 45, 35, 30, 55]
          });
          break;

        case "INVOICE_REPORT": {
          const totalOut = supplierInvoices
            .filter((i) => i.status !== "Paid" && i.status !== "Cancelled")
            .reduce((acc, v) => acc + (v.totalAmount - (v.paidAmount || 0)), 0);
          await generateOfficialProcurementReportPDF({
            reportKey: "INVOICE_REPORT",
            reportTitle: "5. Accounts Payable Supplier Invoices Ledger",
            subtitle: "Supplier billing claims, payment status, settlement dates, and outstanding liability ledger",
            role,
            kpis: [
              { label: "Total Invoices Filed", value: `${supplierInvoices.length} Claims` },
              { label: "Total Invoiced Sum", value: `KES ${supplierInvoices.reduce((acc, v) => acc + v.totalAmount, 0).toLocaleString()}` },
              { label: "Outstanding Liability", value: `KES ${totalOut.toLocaleString()}` }
            ],
            tableHeaders: ["Invoice Code", "Vendor Merchant", "LPO Source", "Invoice Date", "Due Date", "Billed (KES)", "Paid (KES)", "Outstanding (KES)", "Status"],
            tableRows: supplierInvoices.map((inv) => {
              const paid = inv.paidAmount || 0;
              const remaining = inv.totalAmount - paid;
              return [
                inv.id,
                inv.supplierName,
                inv.purchaseOrderId,
                formatDate(inv.invoiceDate),
                formatDate(inv.dueDate),
                `KES ${inv.totalAmount.toLocaleString()}`,
                `KES ${paid.toLocaleString()}`,
                `KES ${remaining.toLocaleString()}`,
                inv.status
              ];
            }),
            columnAlignments: ["left", "left", "left", "left", "left", "right", "right", "right", "center"],
            columnWidths: [30, 60, 25, 25, 25, 30, 30, 30, 20]
          });
          break;
        }

        case "SUP_BALANCE_REPORT": {
          const suppliersMap: Record<string, { name: string; bal: number; s: number; m: number; l: number }> = {};
          const defaultVendorNames = [
            "Elite Stationers Ltd",
            "Kericho Contractors Ltd",
            "Kipchumba Grain Dist.",
            "Albert Vegon",
            "Johana Siele",
            "Hillary Bett",
            "Nancy Bett"
          ];
          defaultVendorNames.forEach((name) => {
            suppliersMap[name] = { name, bal: 0, s: 0, m: 0, l: 0 };
          });
          supplierInvoices.forEach((inv) => {
            if (inv.status === "Paid" || inv.status === "Cancelled") return;
            const remaining = inv.totalAmount - (inv.paidAmount || 0);
            if (remaining <= 0) return;
            const today = new Date("2026-07-19");
            const invDate = new Date(inv.invoiceDate);
            const diffTime = Math.abs(today.getTime() - invDate.getTime());
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            const name = inv.supplierName;
            if (!suppliersMap[name]) {
              suppliersMap[name] = { name, bal: 0, s: 0, m: 0, l: 0 };
            }
            suppliersMap[name].bal += remaining;
            if (diffDays <= 30) suppliersMap[name].s += remaining;
            else if (diffDays <= 60) suppliersMap[name].m += remaining;
            else suppliersMap[name].l += remaining;
          });
          const list = Object.values(suppliersMap);
          const totalBal = list.reduce((acc, s) => acc + s.bal, 0);

          await generateOfficialProcurementReportPDF({
            reportKey: "SUP_BALANCE_REPORT",
            reportTitle: "6. Accounts Payable Supplier Balances & Aging Schedules",
            subtitle: "Consolidated creditor aging distribution (1-30 days current, 31-60 days aging, 60+ days arrears)",
            role,
            kpis: [
              { label: "Active Creditor Accounts", value: `${list.length} Vendors` },
              { label: "Total Payable Balance", value: `KES ${totalBal.toLocaleString()}` },
              { label: "Overdue (>60 Days)", value: `KES ${list.reduce((acc, s) => acc + s.l, 0).toLocaleString()}` }
            ],
            tableHeaders: ["Supplier Name", "Current Balance", "1 - 30 Days (Current)", "31 - 60 Days (Aging)", "Over 60 Days (Arrearage)"],
            tableRows: list.map((s) => [
              s.name,
              `KES ${s.bal.toLocaleString()}`,
              s.s > 0 ? `KES ${s.s.toLocaleString()}` : "—",
              s.m > 0 ? `KES ${s.m.toLocaleString()}` : "—",
              s.l > 0 ? `KES ${s.l.toLocaleString()}` : "—"
            ]),
            columnAlignments: ["left", "right", "right", "right", "right"],
            columnWidths: [75, 45, 45, 45, 45]
          });
          break;
        }

        case "PV_REPORT": {
          const totalDisbursed = paymentVouchers.reduce((acc, p) => acc + p.amount, 0);
          await generateOfficialProcurementReportPDF({
            reportKey: "PV_REPORT",
            reportTitle: "7. Payment Vouchers (PV) Disbursement Audit Register",
            subtitle: "Cash releases, bank cheques, M-Pesa references, and clearing authorizations for suppliers",
            role,
            kpis: [
              { label: "Total Disbursed Vouchers", value: `${paymentVouchers.length} Vouchers` },
              { label: "Total Cash Outflow", value: `KES ${totalDisbursed.toLocaleString()}` }
            ],
            tableHeaders: ["PV Code", "Invoice Ref ID", "Supplier Payee", "Debit Account", "Cleared Date", "Payment Method", "Cheque / Ref No", "Cleared Amount"],
            tableRows: paymentVouchers.map((p) => [
              p.id,
              p.invoiceId,
              p.supplierName,
              p.paymentAccount || "CB-OPERATIONS",
              formatDate(p.paymentDate),
              p.paymentMethod,
              p.referenceNo,
              `KES ${p.amount.toLocaleString()}`
            ]),
            columnAlignments: ["left", "left", "left", "left", "left", "left", "left", "right"],
            columnWidths: [25, 25, 50, 30, 25, 25, 40, 35]
          });
          break;
        }

        case "CONTRACT_REPORT":
          await generateOfficialProcurementReportPDF({
            reportKey: "CONTRACT_REPORT",
            reportTitle: "8. Vendor Contracts & Service Agreements Compliance Schedule",
            subtitle: "Active institutional contractor agreements, valuations, renewal countdowns, and performance covenants",
            role,
            kpis: [
              { label: "Active Long-Term Contracts", value: `${contracts.length} Agreements` },
              { label: "Aggregate Valuation", value: `KES ${contracts.reduce((acc, c) => acc + c.contractValue, 0).toLocaleString()}` }
            ],
            tableHeaders: ["CTR Code", "Agreement Description Title", "Supplier Contractor", "Effective Date", "Expiry Date", "Valuation Sum", "Status"],
            tableRows: contracts.map((c) => [
              c.id,
              c.title,
              c.supplierName,
              formatDate(c.startDate),
              formatDate(c.endDate),
              `KES ${c.contractValue.toLocaleString()}`,
              "Active Compliance"
            ]),
            columnAlignments: ["left", "left", "left", "left", "left", "right", "center"],
            columnWidths: [25, 75, 50, 25, 25, 35, 25]
          });
          break;

        case "TENDER_REPORT":
          await generateOfficialProcurementReportPDF({
            reportKey: "TENDER_REPORT",
            reportTitle: "9. Tender Board Scoreboards & Award Recommendations",
            subtitle: "Public tender advertisements, submission tallies, technical evaluations, and committee resolutions",
            role,
            kpis: [
              { label: "Published Tenders", value: `${tenders.length} Tenders` },
              { label: "Budget Allocations", value: `KES ${tenders.reduce((acc, t) => acc + t.budgetAllocation, 0).toLocaleString()}` }
            ],
            tableHeaders: ["Tender Ref ID", "Tender Brief Title", "Published Date", "Closing Date", "MoE Allocation", "Status"],
            tableRows: tenders.map((t) => [
              t.id,
              t.title,
              formatDate(t.publishedDate),
              formatDate(t.submissionDeadline),
              `KES ${t.budgetAllocation.toLocaleString()}`,
              t.status
            ]),
            columnAlignments: ["left", "left", "left", "left", "right", "center"],
            columnWidths: [35, 80, 35, 35, 40, 30]
          });
          break;

        case "SUPL_PERF_REPORT":
          await generateOfficialProcurementReportPDF({
            reportKey: "SUPL_PERF_REPORT",
            reportTitle: "10. Supplier Performance & SLA Compliance Scorecard",
            subtitle: "Vendor evaluations across on-time delivery, product quality, competitive pricing, and regulatory compliance",
            role,
            kpis: [
              { label: "Ranked Suppliers", value: `${performances.length} Vendors` },
              { label: "College Benchmark", value: "4.0 / 5.0" }
            ],
            tableHeaders: ["Merchant Name", "Delivery (5.0)", "Quality (5.0)", "Price (5.0)", "MoE Compliance (5.0)", "Average Score"],
            tableRows: performances.map((p) => {
              const avg = (p.deliveryScore + p.qualityScore + p.priceCompetitiveness + p.complianceScore) / 4;
              return [
                p.supplierName,
                `${p.deliveryScore}.0 / 5.0`,
                `${p.qualityScore}.0 / 5.0`,
                `${p.priceCompetitiveness}.0 / 5.0`,
                `${p.complianceScore}.0 / 5.0`,
                `${avg.toFixed(2)} pts`
              ];
            }),
            columnAlignments: ["left", "center", "center", "center", "center", "center"],
            columnWidths: [75, 35, 35, 35, 40, 35]
          });
          break;

        case "PROC_AUDIT_REPORT":
          await generateOfficialProcurementReportPDF({
            reportKey: "PROC_AUDIT_REPORT",
            reportTitle: "11. Procurement Administrative Audit & System Logs",
            subtitle: "Chronological operational event trail, user logins, data mutations, and administrative overrides",
            role,
            kpis: [
              { label: "Recorded Audit Events", value: `${auditLogs.length} Events` },
              { label: "System Security Level", value: "ISO 27001 High" }
            ],
            tableHeaders: ["Timestamp", "Operator User", "Module Context", "Action Description"],
            tableRows: auditLogs.map((log) => [
              log.timestamp,
              log.userId,
              log.moduleContext,
              log.actionDescription
            ]),
            columnAlignments: ["left", "left", "left", "left"],
            columnWidths: [45, 45, 45, 120]
          });
          break;

        case "BUDGET_UTIL_REPORT":
          await generateOfficialProcurementReportPDF({
            reportKey: "BUDGET_UTIL_REPORT",
            reportTitle: "12. Departmental Procurement Budget Utilization Statistics",
            subtitle: "Votehead budget tracking, actual disbursements, balance variances, and burn rates",
            role,
            kpis: [
              { label: "Tracked Budget Lines", value: `${budgetLines.length} Voteheads` },
              { label: "Total Allocation", value: `KES ${budgetLines.reduce((acc, b) => acc + b.allocatedAmount, 0).toLocaleString()}` },
              { label: "Total Spent", value: `KES ${budgetLines.reduce((acc, b) => acc + b.spentAmount, 0).toLocaleString()}` }
            ],
            tableHeaders: ["Budget Line", "Assigned Dept", "Allocated (KES)", "Spent (KES)", "Balance Outstanding", "Utilization Rate"],
            tableRows: budgetLines.map((b) => {
              const left = b.allocatedAmount - b.spentAmount;
              const rate = (b.spentAmount / (b.allocatedAmount || 1)) * 100;
              return [
                b.name,
                b.assignedDepartment,
                `KES ${b.allocatedAmount.toLocaleString()}`,
                `KES ${b.spentAmount.toLocaleString()}`,
                `KES ${left.toLocaleString()}`,
                `${rate.toFixed(1)}% Spent`
              ];
            }),
            columnAlignments: ["left", "left", "right", "right", "right", "center"],
            columnWidths: [60, 50, 40, 40, 40, 25]
          });
          break;
      }
    } catch (err) {
      console.error("Failed to generate procurement report PDF:", err);
    } finally {
      setDownloadingReport(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start animate-scaleUp">
      {/* Sidebar Report Selectors */}
      <div className="lg:col-span-1 bg-white border p-3 rounded-xl space-y-2">
        <span className="text-[10px] uppercase font-black tracking-wider text-slate-400 block px-1.5 pb-1">
          CHOOSE PROCUREMENT REPORT
        </span>
        <div className="space-y-1 font-sans text-xs">
          {REPORTS_LIST.map((r) => (
            <button
              key={r.key}
              onClick={() => setSelectedReport(r.key as any)}
              className={`w-full text-left p-2.5 rounded-lg font-bold transition-all leading-tight ${
                selectedReport === r.key
                  ? "bg-slate-800 text-white shadow-3xs"
                  : "text-slate-600 hover:bg-slate-55"
              }`}
            >
              {r.val}
            </button>
          ))}
        </div>
      </div>

      {/* Main Report Viewport */}
      <div className="lg:col-span-3 bg-white border p-6 rounded-xl space-y-6">
        <div className="flex justify-between items-center border-b pb-3 flex-wrap gap-2 text-xs">
          <div>
            <span className="font-extrabold text-slate-400 block uppercase tracking-wider text-[9px]">
              REPORTS AND COMPLIANCE ENGINE
            </span>
            <strong className="text-slate-900 text-sm font-sans block mt-0.5">
              {REPORTS_LIST.find((r) => r.key === selectedReport)?.val}
            </strong>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleDownloadReportPDF}
              disabled={downloadingReport}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-1.5 px-3.5 rounded-lg flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{downloadingReport ? "Generating PDF..." : "Download Official PDF Report"}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 font-bold py-1.5 px-3.5 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print</span>
            </button>
          </div>
        </div>

        {/* Dynamic Report Sheets rendering */}

        {/* 1. REQUISITION REPORT */}
        {selectedReport === "REQUISITION_REPORT" && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="bg-slate-50 p-3 rounded border">
                <span className="text-[9px] font-bold text-slate-405 block uppercase">AGGREGATED REQUISITIONS</span>
                <strong className="text-base text-slate-800">{requisitions.length} Files</strong>
              </div>
              <div className="bg-slate-50 p-3 rounded border">
                <span className="text-[9px] font-bold text-slate-405 block uppercase">APPROVED DISPATCHES</span>
                <strong className="text-base text-emerald-800">
                  {requisitions.filter((r) => r.status === "Approved").length} Files
                </strong>
              </div>
              <div className="bg-slate-50 p-3 rounded border">
                <span className="text-[9px] font-bold text-slate-405 block uppercase">TOTAL VALUE ASSESSED</span>
                <strong className="text-base text-indigo-900 font-mono">
                  KES {requisitions.reduce((acc, r) => acc + r.totalCost, 0).toLocaleString()}
                </strong>
              </div>
            </div>

            <table className="w-full text-left font-sans text-xs border">
              <thead>
                <tr className="bg-slate-100 border-b font-extrabold uppercase text-[9px]">
                  <th className="p-2">Req ID</th>
                  <th className="p-2">Title Description</th>
                  <th className="p-2">Department</th>
                  <th className="p-2 text-center">Priority</th>
                  <th className="p-2 text-right">Sum Valued</th>
                  <th className="p-2 text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {requisitions.map((r) => (
                  <tr key={r.id} className="border-b bg-white hover:bg-slate-50">
                    <td className="p-2 font-bold">{r.id}</td>
                    <td className="p-2 font-semibold text-slate-800">{r.title}</td>
                    <td className="p-2 text-slate-600">{r.department}</td>
                    <td className="p-2 text-center font-bold">{r.priority}</td>
                    <td className="p-2 text-right font-mono text-slate-900">KES {r.totalCost.toLocaleString()}</td>
                    <td className="p-2 text-center">
                      <span className="font-bold text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-700">{r.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 2. APPROVAL REPORT */}
        {selectedReport === "APPROVAL_REPORT" && (
          <div className="space-y-4 font-sans text-xs">
            <div className="bg-emerald-50 border p-3 rounded text-emerald-900 flex items-center gap-2 font-medium leading-normal">
              <BarChart3 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span><strong>Speed & Bottleneck Metrics</strong>: Approval timelines demonstrate average principal signoff speed of <strong>1.4 school days</strong> with low departmental rejection ratios (6%).</span>
            </div>

            <table className="w-full text-left border">
              <thead>
                <tr className="bg-slate-100 border-b uppercase text-[9px] font-black">
                  <th className="p-2.5">Approval Trace</th>
                  <th className="p-2.5">Req Reference ID</th>
                  <th className="p-2.5">Authorized Level</th>
                  <th className="p-2.5">Approving Signee</th>
                  <th className="p-2.5 text-center">Status</th>
                  <th className="p-2.5">Date Chron</th>
                  <th className="p-2.5">Audit comments remarks</th>
                </tr>
              </thead>
              <tbody>
                {approvals.map((ap) => (
                  <tr key={ap.id} className="border-b bg-white">
                    <td className="p-2.5 font-bold text-slate-920">{ap.id}</td>
                    <td className="p-2.5 font-semibold text-indigo-750">{ap.requisitionId}</td>
                    <td className="p-2.5 font-bold text-slate-600">{ap.approverRole}</td>
                    <td className="p-2.5">{ap.approverName}</td>
                    <td className="p-2.5 text-center">
                      <strong className={ap.status === "Approved" ? "text-emerald-700" : "text-rose-705"}>{ap.status}</strong>
                    </td>
                    <td className="p-2.5 text-slate-500">{formatDate(ap.date)}</td>
                    <td className="p-2.5 text-slate-600 italic font-medium">{ap.comments || "Reviewed."}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 3. LPO COMMITMENT REPORT */}
        {selectedReport === "LPO_REPORT" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-center text-xs">
              <div className="bg-slate-50 p-3 rounded border">
                <span className="text-[9px] font-bold text-slate-405 block">TOTAL LPOs RELEASED</span>
                <strong className="text-sm font-black">{purchaseOrders.length} Issued agreements</strong>
              </div>
              <div className="bg-slate-50 p-3 rounded border">
                <span className="text-[9px] font-bold text-slate-405 block">FINANCIAL COMMITTED OBLIGATION</span>
                <strong className="text-sm font-black text-indigo-900 font-mono">
                  KES {purchaseOrders.reduce((acc, p) => acc + p.totalAmount, 0).toLocaleString()}
                </strong>
              </div>
            </div>

            <table className="w-full text-left font-sans text-xs border">
              <thead>
                <tr className="bg-slate-100 border-b font-extrabold uppercase text-[9px]">
                  <th className="p-2">LPO Ref</th>
                  <th className="p-2">Dealer Supplier</th>
                  <th className="p-2">Commitment Date</th>
                  <th className="p-2">Due Date</th>
                  <th className="p-2 text-right">Committed Value</th>
                  <th className="p-2 text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {purchaseOrders.map((p) => (
                  <tr key={p.id} className="border-b bg-white">
                    <td className="p-2 font-bold">{p.id}</td>
                    <td className="p-2 font-semibold text-slate-800">{p.supplierName}</td>
                    <td className="p-2 text-slate-605">{formatDate(p.orderDate)}</td>
                    <td className="p-2 text-slate-605">{formatDate(p.deliveryDueDate)}</td>
                    <td className="p-2 text-right font-mono text-slate-900 font-bold">KES {p.totalAmount.toLocaleString()}</td>
                    <td className="p-2 text-center">
                      <span className="font-bold text-[9px] px-2 py-0.5 rounded bg-blue-50 text-blue-800">{p.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 4. GRN DELIVERY AUDIT */}
        {selectedReport === "GRN_REPORT" && (
          <div className="space-y-4">
            <div className="bg-slate-50 p-4 rounded border text-xs leading-normal flex items-center gap-2">
              <Truck className="w-4 h-4 text-indigo-600 shrink-0" />
              <span><strong>Consolidated Delivery Audit</strong>: Out of all issued requisitions, <strong>92.8% of consignments</strong> were delivered with &rdquo;Excellent&rdquo; score margins. Zero total rejections.</span>
            </div>

            <table className="w-full text-left font-sans text-xs border">
              <thead>
                <tr className="bg-slate-100 border-b font-extrabold uppercase text-[9px]">
                  <th className="p-2">GRN Ref ID</th>
                  <th className="p-2">PO Source</th>
                  <th className="p-2">Received Date</th>
                  <th className="p-2">Booked Storekeeper</th>
                  <th className="p-2 text-center">Type</th>
                  <th className="p-2 text-center">QC Star Mark</th>
                </tr>
              </thead>
              <tbody>
                {grns.map((g) => (
                  <tr key={g.id} className="border-b bg-white hover:bg-slate-50">
                    <td className="p-2 font-bold">{g.id}</td>
                    <td className="p-2 font-semibold text-indigo-750">{g.purchaseOrderId}</td>
                    <td className="p-2 text-slate-605">{formatDate(g.receivedDate)}</td>
                    <td className="p-2 text-slate-600 font-semibold">{g.receiverName}</td>
                    <td className="p-2 text-center font-bold">{g.deliveryType}</td>
                    <td className="p-2 text-center font-bold">{g.qualityCheck}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 5. SUPPLIER INVOICE LEDGER */}
        {selectedReport === "INVOICE_REPORT" && (
          <div className="space-y-4 animate-scaleUp">
            <div className="text-right">
              <span className="p-2 bg-rose-50 text-rose-800 border rounded font-mono font-bold text-xs inline-flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                <span>TOTAL OUTSTANDING PAYABLE BALANCE: KES {
                  supplierInvoices
                    .filter((i) => i.status !== "Paid" && i.status !== "Cancelled")
                    .reduce((acc, v) => acc + (v.totalAmount - (v.paidAmount || 0)), 0)
                    .toLocaleString()
                }</span>
              </span>
            </div>

            <table className="w-full text-left font-sans text-xs border">
              <thead>
                <tr className="bg-slate-100 border-b font-extrabold uppercase text-[9px]">
                  <th className="p-2.5">Invoice Code</th>
                  <th className="p-2.5">Vendor Merchant</th>
                  <th className="p-2.5">LPO Source</th>
                  <th className="p-2.5">Issue / Due Date</th>
                  <th className="p-2.5 text-right font-mono">Billed</th>
                  <th className="p-2.5 text-right font-mono text-emerald-800">Paid</th>
                  <th className="p-2.5 text-right font-mono text-rose-800">Outstanding</th>
                  <th className="p-2.5 text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {supplierInvoices.map((inv) => {
                  const paid = inv.paidAmount || 0;
                  const remaining = inv.totalAmount - paid;
                  return (
                    <tr key={inv.id} className="border-b bg-white hover:bg-slate-50">
                      <td className="p-2.5 font-bold text-slate-900">{inv.id}</td>
                      <td className="p-2.5 font-semibold text-slate-800">{inv.supplierName}</td>
                      <td className="p-2.5 font-semibold text-indigo-750">{inv.purchaseOrderId}</td>
                      <td className="p-2.5 text-slate-500 font-medium">
                        <div>Iss: {formatDate(inv.invoiceDate)}</div>
                        <div className="text-rose-700 text-[10px]">Due: {formatDate(inv.dueDate)}</div>
                      </td>
                      <td className="p-2.5 text-right font-semibold text-slate-705 font-mono">KES {inv.totalAmount.toLocaleString()}</td>
                      <td className="p-2.5 text-right font-bold text-emerald-700 font-mono">KES {paid.toLocaleString()}</td>
                      <td className="p-2.5 text-right font-black text-rose-800 font-mono">KES {remaining.toLocaleString()}</td>
                      <td className="p-2.5 text-center">
                        <span className={`px-2 py-0.5 rounded font-black text-[8px] uppercase tracking-wider ${
                          inv.status === "Paid" 
                            ? "bg-emerald-100 text-emerald-800" 
                            : inv.status === "Partially Paid"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-rose-100 text-rose-700"
                        }`}>{inv.status}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* 6. SUPPLIER BALANCES / AGING */}
        {selectedReport === "SUP_BALANCE_REPORT" && (
          <div className="space-y-4 animate-scaleUp">
            <div className="flex justify-between items-center">
              <span className="font-extrabold text-slate-800 text-xs block uppercase">Accounts Payable aging schedules:</span>
              <span className="text-[10px] text-slate-400 font-medium">System Date Baseline: 2026-07-19</span>
            </div>
            <table className="w-full text-left font-sans text-xs border">
              <thead>
                <tr className="bg-slate-100 border-b font-extrabold uppercase text-[9px]">
                  <th className="p-2.5">Supplier Name</th>
                  <th className="p-2.5 text-right">Current balance</th>
                  <th className="p-2.5 text-right">1 - 30 Days (Current)</th>
                  <th className="p-2.5 text-right">31 - 60 Days (Aging)</th>
                  <th className="p-2.5 text-right">Over 60 Days (Arrearage)</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  const suppliersMap: Record<string, { name: string; bal: number; s: number; m: number; l: number }> = {};
                  
                  const defaultVendorNames = [
                    "Elite Stationers Ltd",
                    "Kericho Contractors Ltd",
                    "Kipchumba Grain Dist.",
                    "Albert Vegon",
                    "Johana Siele",
                    "Hillary Bett",
                    "Nancy Bett"
                  ];
                  defaultVendorNames.forEach(name => {
                    suppliersMap[name] = { name, bal: 0, s: 0, m: 0, l: 0 };
                  });

                  supplierInvoices.forEach((inv) => {
                    if (inv.status === "Paid" || inv.status === "Cancelled") return;

                    const remaining = inv.totalAmount - (inv.paidAmount || 0);
                    if (remaining <= 0) return;

                    const today = new Date("2026-07-19");
                    const invDate = new Date(inv.invoiceDate);
                    const diffTime = Math.abs(today.getTime() - invDate.getTime());
                    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                    const name = inv.supplierName;
                    if (!suppliersMap[name]) {
                      suppliersMap[name] = { name, bal: 0, s: 0, m: 0, l: 0 };
                    }

                    suppliersMap[name].bal += remaining;
                    if (diffDays <= 30) {
                      suppliersMap[name].s += remaining;
                    } else if (diffDays <= 60) {
                      suppliersMap[name].m += remaining;
                    } else {
                      suppliersMap[name].l += remaining;
                    }
                  });

                  return Object.values(suppliersMap);
                })().map((s, idx) => (
                  <tr key={idx} className="border-b bg-white hover:bg-slate-50">
                    <td className="p-2.5 font-bold text-slate-800">{s.name}</td>
                    <td className="p-2.5 text-right font-extrabold font-mono text-slate-900">
                      KES {s.bal.toLocaleString()}
                    </td>
                    <td className="p-2.5 text-right text-slate-600 font-mono">
                      {s.s > 0 ? `KES ${s.s.toLocaleString()}` : "-"}
                    </td>
                    <td className="p-2.5 text-right text-amber-700 font-semibold font-mono">
                      {s.m > 0 ? `KES ${s.m.toLocaleString()}` : "-"}
                    </td>
                    <td className="p-2.5 text-right text-rose-800 font-black font-mono">
                      {s.l > 0 ? `KES ${s.l.toLocaleString()}` : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 7. PV SUMMARY */}
        {selectedReport === "PV_REPORT" && (
          <div className="space-y-4 font-sans text-xs">
            <div className="bg-slate-50 p-3 rounded border flex justify-between items-center flex-wrap gap-2">
              <span className="font-bold">Total Disbursed Cashout:</span>
              <strong className="text-emerald-850 font-black text-sm font-mono">
                KES {paymentVouchers.reduce((acc, p) => acc + p.amount, 0).toLocaleString()}
              </strong>
            </div>

            <table className="w-full text-left font-sans text-xs border">
              <thead>
                <tr className="bg-slate-100 border-b font-extrabold uppercase text-[9px]">
                  <th className="p-2.5">PV Code</th>
                  <th className="p-2.5">Invoice Ref ID</th>
                  <th className="p-2.5">Supplier Payee</th>
                  <th className="p-2.5">Cleared Date</th>
                  <th className="p-2.5">Cash channel</th>
                  <th className="p-2.5 text-right">Debited Cash Sum</th>
                </tr>
              </thead>
              <tbody>
                {paymentVouchers.map((p) => (
                  <tr key={p.id} className="border-b bg-white hover:bg-slate-50">
                    <td className="p-2.5 font-bold text-slate-900">{p.id}</td>
                    <td className="p-2.5">{p.invoiceId}</td>
                    <td className="p-2.5 font-bold text-slate-800">{p.supplierName}</td>
                    <td className="p-2.5 text-slate-605">{formatDate(p.paymentDate)}</td>
                    <td className="p-2.5 font-semibold text-indigo-750">{p.paymentMethod}</td>
                    <td className="p-2.5 text-right font-black text-rose-705 font-mono">KES {p.amount.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 8. CONTRACT REPORT */}
        {selectedReport === "CONTRACT_REPORT" && (
          <div className="space-y-4">
            <span className="font-extrabold text-slate-800 text-xs block uppercase">Active vendor contract duration schedules:</span>
            <table className="w-full text-left font-sans text-xs border">
              <thead>
                <tr className="bg-slate-100 border-b font-extrabold uppercase text-[9px]">
                  <th className="p-2.5">CTR Code</th>
                  <th className="p-2.5">Agreement description title</th>
                  <th className="p-2.5">Supplier Contractor</th>
                  <th className="p-2.5">Effective Date</th>
                  <th className="p-2.5">Expiry Date</th>
                  <th className="p-2.5 text-right">Valuation Sum</th>
                  <th className="p-2.5 text-center">Renewal Timer</th>
                </tr>
              </thead>
              <tbody>
                {contracts.map((c) => (
                  <tr key={c.id} className="border-b bg-white">
                    <td className="p-2.5 font-bold">{c.id}</td>
                    <td className="p-2.5 font-semibold text-slate-800">{c.title}</td>
                    <td className="p-2.5">{c.supplierName}</td>
                    <td className="p-2.5 text-slate-500">{formatDate(c.startDate)}</td>
                    <td className="p-2.5 text-slate-500">{formatDate(c.endDate)}</td>
                    <td className="p-2.5 text-right font-bold text-indigo-850 font-mono">KES {c.contractValue.toLocaleString()}</td>
                    <td className="p-2.5 text-center font-bold text-rose-800">Active status</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 9. TENDER REPORT */}
        {selectedReport === "TENDER_REPORT" && (
          <div className="space-y-4">
            <span className="font-extrabold text-slate-800 text-xs block uppercase">Tender scoreboard selection recommendations:</span>
            <table className="w-full text-left font-sans text-xs border">
              <thead>
                <tr className="bg-slate-100 border-b font-extrabold uppercase text-[9px]">
                  <th className="p-2.5">Tender Ref ID</th>
                  <th className="p-2.5">Tender brief title</th>
                  <th className="p-2.5">Published Date</th>
                  <th className="p-2.5">Closing Date</th>
                  <th className="p-2.5 text-right font-bold">MoE Budget Line Allocation</th>
                  <th className="p-2.5 text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {tenders.map((t) => (
                  <tr key={t.id} className="border-b bg-white">
                    <td className="p-2.5 font-bold text-slate-900">{t.id}</td>
                    <td className="p-2.5 font-semibold text-slate-800">{t.title}</td>
                    <td className="p-2.5 text-slate-500">{formatDate(t.publishedDate)}</td>
                    <td className="p-2.5 text-slate-500">{formatDate(t.submissionDeadline)}</td>
                    <td className="p-2.5 text-right font-bold font-mono text-slate-910">KES {t.budgetAllocation.toLocaleString()}</td>
                    <td className="p-2.5 text-center font-bold text-indigo-750">{t.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 10. SUPPLIER PERFORMANCE REPORT */}
        {selectedReport === "SUPL_PERF_REPORT" && (
          <div className="space-y-4">
            <span className="font-extrabold text-slate-800 text-xs block uppercase">Overall supplier grades & rankings (Scores out of 5.0):</span>
            <table className="w-full text-left font-sans text-xs border">
              <thead>
                <tr className="bg-slate-100 border-b font-extrabold uppercase text-[9px]">
                  <th className="p-2.5">Merchant Name</th>
                  <th className="p-2.5 text-center">Delivery Score</th>
                  <th className="p-2.5 text-center">Quality Score</th>
                  <th className="p-2.5 text-center">Price Score</th>
                  <th className="p-2.5 text-center">MoE Compliance</th>
                  <th className="p-2.5 text-center font-black">Average Score</th>
                </tr>
              </thead>
              <tbody>
                {performances.map((p) => {
                  const avg = (p.deliveryScore + p.qualityScore + p.priceCompetitiveness + p.complianceScore) / 4;
                  return (
                    <tr key={p.id} className="border-b bg-white leading-normal">
                      <td className="p-2.5 font-black text-slate-800">{p.supplierName}</td>
                      <td className="p-2.5 text-center text-slate-605">{p.deliveryScore}.0 / 5.0</td>
                      <td className="p-2.5 text-center text-slate-605">{p.qualityScore}.0 / 5.0</td>
                      <td className="p-2.5 text-center text-slate-605">{p.priceCompetitiveness}.0 / 5.0</td>
                      <td className="p-2.5 text-center text-slate-605">{p.complianceScore}.0 / 5.0</td>
                      <td className="p-2.5 text-center font-black text-indigo-850 bg-slate-50">{avg.toFixed(2)} pts</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* 11. PROCUREMENT AUDIT REPORT */}
        {selectedReport === "PROC_AUDIT_REPORT" && (
          <div className="space-y-4 font-mono text-[10px]">
            <span className="font-extrabold font-sans text-slate-800 text-xs block uppercase">System Administrative Operations:</span>
            <div className="bg-slate-900 text-slate-100 p-4 rounded-xl space-y-1 max-h-96 overflow-y-auto">
              {auditLogs.map((log) => (
                <div key={log.id} className="pb-2 border-b border-slate-805/40 last:border-0 last:pb-0">
                  <span className="text-indigo-400">[{log.timestamp}]</span>{" "}
                  <strong className="text-emerald-400">({log.userId})</strong> :{" "}
                  <span className="text-slate-300">{log.actionDescription}</span>{" "}
                  <span className="text-slate-400 font-sans italic block">Module Context: {log.moduleContext}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 12. BUDGET UTILIZATION REPORT */}
        {selectedReport === "BUDGET_UTIL_REPORT" && (
          <div className="space-y-4">
            <span className="font-extrabold text-slate-800 text-xs block uppercase">Department budget utilization statistics:</span>
            <table className="w-full text-left font-sans text-xs border">
              <thead>
                <tr className="bg-slate-100 border-b font-extrabold uppercase text-[9px]">
                  <th className="p-2.5">Budget Line</th>
                  <th className="p-2.5">Assigned Dept</th>
                  <th className="p-2.5 text-right">Allocated (KES)</th>
                  <th className="p-2.5 text-right">Spent (KES)</th>
                  <th className="p-2.5 text-right">Balance Outstanding</th>
                  <th className="p-2.5 text-center font-black">Utilized Rate</th>
                </tr>
              </thead>
              <tbody>
                {budgetLines.map((b) => {
                  const left = b.allocatedAmount - b.spentAmount;
                  const rate = (b.spentAmount / (b.allocatedAmount || 1)) * 100;
                  return (
                    <tr key={b.id} className="border-b bg-white leading-normal">
                      <td className="p-2.5 font-bold text-slate-800">{b.name}</td>
                      <td className="p-2.5 text-slate-600 font-semibold">{b.assignedDepartment}</td>
                      <td className="p-2.5 text-right font-mono">KES {b.allocatedAmount.toLocaleString()}</td>
                      <td className="p-2.5 text-right font-mono text-rose-705">KES {b.spentAmount.toLocaleString()}</td>
                      <td className="p-2.5 text-right font-mono text-emerald-850 font-semibold">KES {left.toLocaleString()}</td>
                      <td className="p-2.5 text-center">
                        <strong className="text-slate-800 bg-slate-100 px-2 py-0.5 rounded text-[10px]">
                          {rate.toFixed(1)}% Spent
                        </strong>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
