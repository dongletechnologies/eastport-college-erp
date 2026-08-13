import React, { useState } from "react";
import { DongleScholarDatabase } from "../db";
import { formatDate } from "../lib/dateUtils";
import { getSchoolLogoSvgRaw } from "../lib/logoPresets";
import {
  ProcurementRequisition,
  ProcurementRequisitionItem,
  ProcurementApproval,
  SupplierQuotation,
  QuotationItem,
  PurchaseOrder,
  PurchaseOrderItem,
  ProcurementBudgetLine,
  ProcurementBudget
} from "../types";
import {
  CheckCircle,
  XCircle,
  FileText,
  Printer,
  Plus,
  Send,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  User,
  Shield,
  Trash2,
  ExternalLink,
  Eye,
  Award,
  ArrowLeft,
  Download,
  Mail
} from "lucide-react";

interface RequisitionViewProps {
  role: string;
  onLog: (action: string, details: string) => void;
}

export default function ProcurementRequisitionView({ role, onLog }: RequisitionViewProps) {
  // Load data from DB
  const [requisitions, setRequisitions] = useState<ProcurementRequisition[]>(() =>
    DongleScholarDatabase.get<ProcurementRequisition[]>("procurement_requisitions") || []
  );
  const [requisitionItems, setRequisitionItems] = useState<ProcurementRequisitionItem[]>(() =>
    DongleScholarDatabase.get<ProcurementRequisitionItem[]>("procurement_requisition_items") || []
  );
  const [approvals, setApprovals] = useState<ProcurementApproval[]>(() =>
    DongleScholarDatabase.get<ProcurementApproval[]>("procurement_approvals") || []
  );
  const [quotations, setQuotations] = useState<SupplierQuotation[]>(() =>
    DongleScholarDatabase.get<SupplierQuotation[]>("supplier_quotations") || []
  );
  const [quotationItems, setQuotationItems] = useState<QuotationItem[]>(() =>
    DongleScholarDatabase.get<QuotationItem[]>("quotation_items") || []
  );
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>(() =>
    DongleScholarDatabase.get<PurchaseOrder[]>("purchase_orders") || []
  );
  const [purchaseOrderItems, setPurchaseOrderItems] = useState<PurchaseOrderItem[]>(() =>
    DongleScholarDatabase.get<PurchaseOrderItem[]>("purchase_order_items") || []
  );
  const [budgetLines, setBudgetLines] = useState<ProcurementBudgetLine[]>(() =>
    DongleScholarDatabase.get<ProcurementBudgetLine[]>("procurement_budget_lines") || []
  );
  const [budgets, setBudgets] = useState<ProcurementBudget[]>(() =>
    DongleScholarDatabase.get<ProcurementBudget[]>("procurement_budgets") || []
  );

  // Policy Settings
  const [budgetPolicy, setBudgetPolicy] = useState<"warn" | "balanced" | "block">(() => {
    const saved = localStorage.getItem("procurement_budget_policy");
    return (saved as "warn" | "balanced" | "block") || "balanced";
  });

  // UI View management
  const [activeSubTab, setActiveSubTab] = useState<"reqs" | "approvals" | "quotes" | "lpos">("reqs");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedReq, setSelectedReq] = useState<ProcurementRequisition | null>(null);
  const [inspectedReq, setInspectedReq] = useState<ProcurementRequisition | null>(null);
  const [selectedLpo, setSelectedLpo] = useState<PurchaseOrder | null>(null);
  const profile = DongleScholarDatabase.get<any>("profile") || {};

  const downloadLpoAsHtml = (lpo: PurchaseOrder) => {
    const items = purchaseOrderItems.filter((item) => item.purchaseOrderId === lpo.id);
    const itemsRowsHtml = items.map((item, idx) => `
      <tr style="border-bottom: 1px solid #e2e8f0;">
        <td style="padding: 10px; text-align: center; border-right: 1px solid #e2e8f0; color: #64748b; font-family: monospace;">${idx + 1}</td>
        <td style="padding: 10px; border-right: 1px solid #e2e8f0; font-weight: 500; color: #1e293b;">${item.description}</td>
        <td style="padding: 10px; text-align: center; border-right: 1px solid #e2e8f0; color: #475569; font-weight: bold; font-family: monospace;">${item.quantity}</td>
        <td style="padding: 10px; text-align: right; border-right: 1px solid #e2e8f0; color: #475569; font-family: monospace;">KES ${item.unitPrice.toLocaleString()}</td>
        <td style="padding: 10px; text-align: right; font-family: monospace; color: #0f172a; font-weight: bold;">KES ${item.totalPrice.toLocaleString()}</td>
      </tr>
    `).join("");

    const schoolLogoSvg = getSchoolLogoSvgRaw(profile.logoUrl, "#1e293b", 120);

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Local Purchase Order - ${lpo.id}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;700&display=swap');
          
          body {
            font-family: 'Inter', -apple-system, sans-serif;
            background-color: #f8fafc;
            color: #1e293b;
            padding: 40px;
            margin: 0;
            display: flex;
            flex-direction: column;
            align-items: center;
          }
          
          .lpo-sheet {
            width: 100%;
            max-width: 800px;
            background: white;
            border: 1px solid #cbd5e1;
            padding: 48px;
            border-radius: 16px;
            box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
            position: relative;
            box-sizing: border-box;
            overflow: hidden;
          }

          .watermark {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 320px;
            height: 320px;
            opacity: 0.3;
            pointer-events: none;
            user-select: none;
            z-index: 0;
          }

          .legal-stamp {
            position: absolute;
            top: 130px;
            right: 48px;
            border: 2px dashed #94a3b8;
            padding: 8px 14px;
            font-weight: 700;
            color: #64748b;
            font-size: 10px;
            text-align: center;
            border-radius: 8px;
            background-color: #f8fafc;
            z-index: 10;
          }

          .header-row {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            border-bottom: 2px solid #e2e8f0;
            padding-bottom: 24px;
            margin-bottom: 24px;
            position: relative;
            z-index: 10;
          }

          .school-info h1 {
            margin: 0 0 8px 0;
            font-size: 18px;
            font-weight: 800;
            letter-spacing: -0.5px;
            color: #0f172a;
          }
          
          .school-info p {
            margin: 0;
            font-size: 11px;
            color: #64748b;
            line-height: 1.5;
          }

          .lpo-title {
            text-align: right;
          }

          .lpo-title h2 {
            margin: 0 0 6px 0;
            font-size: 22px;
            font-weight: 900;
            color: #312e81;
            letter-spacing: -0.5px;
          }

          .lpo-title .ref {
            font-family: 'JetBrains Mono', monospace;
            font-size: 12px;
            color: #475569;
            font-weight: bold;
          }

          .grid-info {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 32px;
            margin-bottom: 32px;
          }

          .info-card {
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 16px;
          }

          .info-card h3 {
            margin: 0 0 8px 0;
            font-size: 11px;
            color: #4f46e5;
            text-transform: uppercase;
            letter-spacing: 1px;
            font-weight: 800;
          }

          .info-card p {
            margin: 0 0 6px 0;
            font-size: 12px;
            font-weight: 500;
            color: #334155;
          }

          .info-card p:last-child {
            margin-bottom: 0;
          }

          .items-table {
            width: 100%;
            border-collapse: collapse;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            overflow: hidden;
            margin-bottom: 32px;
          }

          .items-table th {
            background-color: #f1f5f9;
            color: #475569;
            font-size: 10px;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            padding: 12px 10px;
            border-bottom: 2px solid #e2e8f0;
          }

          .items-table td {
            font-size: 12px;
          }

          .totals-row {
            display: flex;
            justify-content: flex-end;
            margin-bottom: 40px;
          }

          .totals-box {
            background: #f1f5f9;
            border-radius: 12px;
            padding: 16px;
            width: 280px;
          }

          .total-line {
            display: flex;
            justify-content: space-between;
            font-size: 12px;
            margin-bottom: 8px;
          }

          .total-line.final {
            margin-bottom: 0;
            border-top: 1px solid #cbd5e1;
            padding-top: 8px;
            font-weight: 800;
            font-size: 14px;
            color: #0f172a;
          }

          .signatures {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 40px;
            margin-top: 48px;
          }

          .sig-block {
            border-top: 1px dashed #cbd5e1;
            padding-top: 12px;
            text-align: center;
          }

          .sig-block span {
            display: block;
            font-size: 11px;
            font-weight: 500;
            color: #64748b;
          }

          .sig-block strong {
            display: block;
            font-size: 12px;
            color: #1e293b;
            margin-bottom: 4px;
          }

          @media print {
            body {
              background-color: white;
              padding: 0;
            }
            .lpo-sheet {
              border: none;
              box-shadow: none;
              padding: 0;
            }
          }
        </style>
      </head>
      <body>
        <div class="lpo-sheet">
          <div class="watermark">${schoolLogoSvg}</div>
          <div class="legal-stamp">Stamp & Signature</div>
          
          <div class="header-row">
            <div style="display: flex; align-items: center; gap: 16px;">
              <div style="background: #1e293b; padding: 10px; border-radius: 12px; display: flex; align-items: center; justify-content: center; width: 64px; height: 64px;">
                ${schoolLogoSvg}
              </div>
              <div class="school-info">
                <h1>${profile.name || "EASTPORT INTERNATIONAL COLLEGE"}</h1>
                <p style="font-style: italic; color: #d97706; font-weight: 700; margin-bottom: 2px;">"${profile.motto || "Excellence in Tertiary Education, Leadership & Innovation"}"</p>
                <p>${profile.address || "Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD, Kenya"}</p>
                <p>Email: ${profile.email || "eastportinternationalcollege@gmail.com"} | Tel: ${profile.phone || "+254 757 478 077 / +254 787 185 959"}</p>
                <p>TVETA Accredited Institution • TVETA/MIS/2018/3421 | Web: ${profile.website || "www.eastportinternationalcollege.co.ke"}</p>
              </div>
            </div>
            
            <div class="lpo-title">
              <h2>LOCAL PURCHASE ORDER</h2>
              <div class="ref">REF: ${lpo.id}</div>
              <div style="font-size: 11px; color: #64748b; margin-top: 6px;">Date: ${lpo.orderDate}</div>
            </div>
          </div>

          <div class="grid-info">
            <div class="info-card">
              <h3>Supplier / Contractor Partner</h3>
              <p><strong>${lpo.supplierName}</strong></p>
              <p>Vendor Ref: SUPp-${lpo.supplierName.replace(/\s+/g, "")}</p>
              <p>Approved Supply Chain Network Contractor</p>
            </div>
            <div class="info-card">
              <h3>Delivery Logistics & Due Date</h3>
              <p><strong>Deliver To:</strong> Central Stores, Main Campus</p>
              <p><strong>Required By:</strong> ${lpo.deliveryDueDate}</p>
              <p><strong>Terms:</strong> Net 30 Days after certified GRN delivery</p>
            </div>
          </div>

          <table class="items-table">
            <thead>
              <tr>
                <th style="width: 50px; text-align: center;">Item #</th>
                <th style="text-align: left;">Detailed Description</th>
                <th style="width: 70px; text-align: center;">Quantity</th>
                <th style="width: 140px; text-align: right;">Unit Cost</th>
                <th style="width: 150px; text-align: right;">Total Price</th>
              </tr>
            </thead>
            <tbody>
              ${itemsRowsHtml}
            </tbody>
          </table>

          <div class="totals-row">
            <div class="totals-box">
              <div class="total-line">
                <span>Subtotal Amount:</span>
                <span style="font-family: monospace; font-weight: bold;">KES ${lpo.totalAmount.toLocaleString()}</span>
              </div>
              <div class="total-line">
                <span>Value Added Tax (0% Exempt):</span>
                <span style="font-family: monospace; font-weight: bold;">KES 0</span>
              </div>
              <div class="total-line final">
                <span>Total Committed Sum:</span>
                <span style="font-family: monospace;">KES ${lpo.totalAmount.toLocaleString()}</span>
              </div>
            </div>
          </div>

          <div style="font-size: 10px; color: #64748b; line-height: 1.6; border-top: 1px solid #e2e8f0; padding-top: 16px; margin-bottom: 40px;">
            <strong>Official Purchasing Instructions:</strong> Please supply the items detailed above in accordance with general procurement guidelines, public financial policies, and standard school board service level protocols. Deliveries must be accompanied by original delivery notes, invoices, and signed GRN vouchers.
          </div>

          <div class="signatures">
            <div class="sig-block">
              <strong>Procurement & Stores Controller</strong>
              <span>Authorized Signatory & Seal</span>
            </div>
            <div class="sig-block">
              <strong>Principal / Accounting Officer</strong>
              <span>Verified & Approved Board Signatory</span>
            </div>
          </div>
          <div style="margin-top: 30px; border-top: 2px solid #e2e8f0; padding-top: 12px; display: flex; align-items: center; justify-content: space-between; font-size: 10px; color: #475569;">
            <div style="font-weight: 700; color: #0f172a; text-transform: uppercase;">
              EASTPORT INTERNATIONAL COLLEGE • Kericho Town CBD
            </div>
            <div style="font-weight: 700; color: #d97706;">
              TVETA REG: TVETA/MIS/2018/3421
            </div>
            <div>
              Web: www.eastportinternationalcollege.co.ke
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    const blob = new Blob([htmlContent], { type: "text/html;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `LPO-${lpo.id}.html`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onLog("Downloaded LPO", `Downloaded Local Purchase Order [${lpo.id}] successfully`);
  };

  const openLpoInNewWindow = (lpo: PurchaseOrder) => {
    downloadLpoAsHtml(lpo);
    return;
  };

    /* duplicate block removed
      <!DOCTYPE html>
      <html>
      <head>
        <title>Local Purchase Order - ${lpo.id}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;700&display=swap');
          
          body {
            font-family: 'Inter', -apple-system, sans-serif;
            background-color: #f1f5f9;
            color: #1e293b;
            padding: 40px;
            margin: 0;
            display: flex;
            flex-direction: column;
            align-items: center;
          }
          
          .no-print-bar {
            width: 100%;
            max-width: 800px;
            background: #ffffff;
            border: 1px solid #e2e8f0;
            padding: 12px 24px;
            border-radius: 12px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 24px;
            box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);
            box-sizing: border-box;
          }
          
          .btn {
            background-color: #4f46e5;
            color: white;
            border: none;
            padding: 8px 16px;
            font-weight: bold;
            font-size: 13px;
            border-radius: 6px;
            cursor: pointer;
            transition: background 0.15s ease;
          }
          .btn:hover {
            background-color: #4338ca;
          }
          .btn-secondary {
            background-color: #0f172a;
          }
          .btn-secondary:hover {
            background-color: #1e293b;
          }

          .lpo-sheet {
            width: 100%;
            max-width: 800px;
            background: white;
            border: 1px solid #cbd5e1;
            padding: 48px;
            border-radius: 16px;
            box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
            position: relative;
            box-sizing: border-box;
            overflow: hidden;
          }

          .watermark {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 320px;
            height: 320px;
            opacity: 0.3;
            pointer-events: none;
            user-select: none;
            z-index: 0;
          }

          .legal-stamp {
            position: absolute;
            top: 130px;
            right: 48px;
            border: 2px dashed #94a3b8;
            padding: 8px 14px;
            font-weight: 700;
            color: #64748b;
            font-size: 10px;
            text-align: center;
            border-radius: 8px;
            background-color: #f8fafc;
            z-index: 10;
          }

          .header-row {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            border-bottom: 2px solid #e2e8f0;
            padding-bottom: 24px;
            margin-bottom: 24px;
            position: relative;
            z-index: 10;
          }

          .school-info h1 {
            margin: 0 0 8px 0;
            font-size: 18px;
            font-weight: 800;
            letter-spacing: -0.5px;
            color: #0f172a;
          }
          
          .school-info p {
            margin: 0;
            font-size: 11px;
            color: #64748b;
            line-height: 1.5;
          }

          .lpo-title {
            text-align: right;
          }

          .lpo-title h2 {
            margin: 0 0 6px 0;
            font-size: 22px;
            font-weight: 900;
            color: #312e81;
            letter-spacing: -0.5px;
          }

          .lpo-title .ref {
            font-family: 'JetBrains Mono', monospace;
            font-size: 12px;
            color: #475569;
            font-weight: bold;
          }

          .grid-info {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 32px;
            border-bottom: 1px solid #e2e8f0;
            padding-bottom: 24px;
            margin-bottom: 24px;
            font-size: 11px;
            position: relative;
            z-index: 10;
          }

          .info-block h3 {
            margin: 0 0 6px 0;
            font-size: 9px;
            font-weight: 800;
            color: #94a3b8;
            letter-spacing: 0.5px;
            text-transform: uppercase;
          }

          .info-block strong {
            font-size: 13px;
            color: #1e293b;
            display: block;
            margin-bottom: 4px;
          }

          .info-block p {
            margin: 0;
            color: #64748b;
            line-height: 1.5;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 11px;
            margin-bottom: 24px;
            border: 1px solid #cbd5e1;
            position: relative;
            z-index: 10;
          }

          th {
            background-color: #f8fafc;
            color: #475569;
            font-weight: 700;
            text-transform: uppercase;
            font-size: 9px;
            letter-spacing: 0.5px;
            padding: 10px;
            border-bottom: 1px solid #cbd5e1;
            border-right: 1px solid #cbd5e1;
          }

          td {
            padding: 10px;
            border-right: 1px solid #cbd5e1;
            border-bottom: 1px solid #cbd5e1;
          }

          .terms-block {
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 16px;
            font-size: 11px;
            color: #64748b;
            line-height: 1.6;
            margin-bottom: 32px;
            font-style: italic;
            position: relative;
            z-index: 10;
          }

          .terms-block strong {
            font-style: normal;
            font-weight: 800;
            color: #475569;
            display: block;
            margin-bottom: 6px;
            font-size: 9px;
            letter-spacing: 0.5px;
            text-transform: uppercase;
          }

          .signatures-row {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 40px;
            text-align: center;
            font-size: 11px;
            margin-top: 32px;
            position: relative;
            z-index: 10;
          }

          .sig-box {
            display: flex;
            flex-direction: column;
            align-items: center;
          }

          .sig-line {
            border-bottom: 1px solid #cbd5e1;
            width: 200px;
            height: 32px;
            margin-bottom: 8px;
            font-family: serif;
            font-style: italic;
            font-size: 14px;
            color: #475569;
            line-height: 40px;
          }

          .sig-title {
            font-size: 9px;
            font-weight: 800;
            color: #94a3b8;
            letter-spacing: 0.5px;
            text-transform: uppercase;
          }

          @media print {
            body {
              background-color: white;
              padding: 0;
            }
            .no-print-bar {
              display: none;
            }
            .lpo-sheet {
              border: none;
              box-shadow: none;
              padding: 0;
            }
          }
        </style>
      </head>
      <body>
        <div class="no-print-bar">
          <div style="font-size: 13px; font-weight: bold; color: #0f172a;">
            Local Purchase Order Print Preview Window
          </div>
          <div style="display: flex; gap: 8px;">
            <button class="btn" onclick="window.print()">Print LPO Document</button>
            <button class="btn btn-secondary" onclick="window.close()">Close Preview</button>
          </div>
        </div>

        <div class="lpo-sheet">
          <svg class="watermark" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
            ${schoolLogoSvg}
          </svg>

          <div class="legal-stamp">
            Stamp & Signature
          </div>

          <div class="header-row">
            <div class="school-info">
              <h1>${(profile.name || "EASTPORT INTERNATIONAL COLLEGE").toUpperCase()}</h1>
              <p>
                ${profile.address || "Chai Plaza 2nd Floor, Kenyatta Street, P.O. Box 2112 - 20200, Kericho Town CBD, Kenya"}<br />
                Tel: ${profile.phone || "+254 757 478 077 / +254 787 185 959"} | Email: ${profile.email || "eastportinternationalcollege@gmail.com"}
              </p>
            </div>
            <div class="lpo-title">
              <h2>LOCAL PURCHASE ORDER</h2>
              <div class="ref">REF NO: ${lpo.id}</div>
            </div>
          </div>

          <div class="grid-info">
            <div class="info-block">
              <h3>SUPPLIER PARTNER CONTRACTOR:</h3>
              <strong>${lpo.supplierName}</strong>
              <p>
                Registered merchant, Kericho City<br />
                Vendor Code: ${lpo.supplierId}
              </p>
            </div>
            <div class="info-block" style="text-align: right;">
              <h3>SHIPPING / DISPATCH TIMELINES:</h3>
              <p style="color: #1e293b;">
                LPO Issue Date: <strong>${lpo.orderDate}</strong><br />
                Required Delivery Due: <strong>${lpo.deliveryDueDate}</strong><br />
                Consignee: School Stores Office, Compound Block C
              </p>
            </div>
          </div>

          <div>
            <h3 style="margin: 0 0 10px 0; font-size: 9px; font-weight: 800; color: #94a3b8; letter-spacing: 0.5px; text-transform: uppercase;">
              MATERIAL PURCHASE QUANTITIES & RATES:
            </h3>
            <table>
              <thead>
                <tr>
                  <th style="width: 50px; text-align: center;">Sl No</th>
                  <th style="text-align: left;">Material Description</th>
                  <th style="width: 70px; text-align: center;">Qty</th>
                  <th style="width: 120px; text-align: right;">Unit Price</th>
                  <th style="width: 140px; text-align: right; border-right: none;">Total Price</th>
                </tr>
              </thead>
              <tbody>
                ${itemsRowsHtml}
                <tr style="background: #f8fafc; font-weight: bold;">
                  <td colspan="4" style="padding: 12px; text-align: right; text-transform: uppercase; font-size: 9px; letter-spacing: 0.5px; border-right: 1px solid #cbd5e1; border-bottom: none;">Consolidated Committed Sum:</td>
                  <td style="padding: 12px; text-align: right; color: #312e81; font-size: 13px; font-family: 'JetBrains Mono', monospace; border-right: none; border-bottom: none;">KES &nbsp;${lpo.totalAmount.toLocaleString()}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="terms-block">
            <strong>TERMS & INSTRUCTIONS DECLARATIONS:</strong>
            ${lpo.termsAndConditions || "This Local purchase order represents a legally binding offer subject to immediate TVETA & internal financial audit. All billing notes must detail the assigned requisition code, matching delivery note counts and high-compliance invoice rates. Disbursed liabilities undergo full-accrual trial audits prior to subsequent cash release."}
          </div>

          <div class="signatures-row">
            <div class="sig-box">
              <div class="sig-line">SHARON BOWEN</div>
              <div class="sig-title">FINANCE OFFICER (PROCUREMENT & SUPPLY CHAIN)</div>
            </div>
            <div class="sig-box">
              <div class="sig-line">M.K.BENJAMIN</div>
              <div class="sig-title">PRINCIPAL BOARD AUTHORIZED SIGNATORY</div>
            </div>
          </div>
        </div>
      </body>
      </html>
    `);
    newWindow.document.close();
  };
  */
  const [rfqReqId, setRfqReqId] = useState<string | null>(null);

  // New Requisition Form State
  const [reqTitle, setReqTitle] = useState("");
  const [reqDept, setReqDept] = useState("Academic Dept");
  const [reqBudgetLine, setReqBudgetLine] = useState("BGT-LINE-LAB");
  const [reqPriority, setReqPriority] = useState<"Low" | "Medium" | "High">("Medium");
  const [newItemDesc, setNewItemDesc] = useState("");
  const [newItemQty, setNewItemQty] = useState<number>(1);
  const [newItemCost, setNewItemCost] = useState<number>(100);
  const [currentFormItems, setCurrentFormItems] = useState<{ desc: string; qty: number; cost: number }[]>([]);

  // RFQ Submission form
  const [rfqSupplier, setRfqSupplier] = useState(" Nancy Bett ");
  const [rfqBidTotal, setRfqBidTotal] = useState<number>(500);

  // Approval Form Comments
  const [approvalComments, setApprovalComments] = useState("");

  // Helper sync calls
  const syncRequisitions = (updated: ProcurementRequisition[]) => {
    DongleScholarDatabase.save("procurement_requisitions", updated);
    setRequisitions(updated);
  };

  const syncRequisitionItems = (updated: ProcurementRequisitionItem[]) => {
    DongleScholarDatabase.save("procurement_requisition_items", updated);
    setRequisitionItems(updated);
  };

  const syncApprovals = (updated: ProcurementApproval[]) => {
    DongleScholarDatabase.save("procurement_approvals", updated);
    setApprovals(updated);
  };

  const syncQuotations = (updated: SupplierQuotation[]) => {
    DongleScholarDatabase.save("supplier_quotations", updated);
    setQuotations(updated);
  };

  const syncPurchaseOrders = (updated: PurchaseOrder[]) => {
    DongleScholarDatabase.save("purchase_orders", updated);
    setPurchaseOrders(updated);
  };

  // Requisition Logic
  const handleAddItemToForm = () => {
    if (!newItemDesc.trim()) return;
    setCurrentFormItems([
      ...currentFormItems,
      { desc: newItemDesc, qty: newItemQty, cost: newItemCost }
    ]);
    setNewItemDesc("");
    setNewItemQty(1);
    setNewItemCost(100);
  };

  const handleRemoveItemFromForm = (idx: number) => {
    const updated = [...currentFormItems];
    updated.splice(idx, 1);
    setCurrentFormItems(updated);
  };

  const handleSubmitRequisition = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqTitle.trim() || currentFormItems.length === 0) {
      alert("Please provide a request title and at least one item.");
      return;
    }

    const totalCost = currentFormItems.reduce((acc, current) => acc + current.qty * current.cost, 0);

    // Budget Validity check
    const matchedLine = budgetLines.find((l) => l.id === reqBudgetLine);
    if (matchedLine) {
      const lineBalance = matchedLine.allocatedAmount - matchedLine.spentAmount;
      if (totalCost > lineBalance) {
        if (budgetPolicy === "block") {
          alert(`Submission BLOCKED: Total cost (KES ${totalCost.toLocaleString()}) exceeds the leftover allocation of KES ${lineBalance.toLocaleString()} for budget line [${matchedLine.name}]. Under current policy settings, overspending is prohibited.`);
          return;
        } else if (budgetPolicy === "balanced") {
          // Well Balanced mode: 10% tolerance buffer limit of the total allocated budget line amount
          const buffer = Math.round(matchedLine.allocatedAmount * 0.10);
          const allowedLimit = lineBalance + buffer;
          if (totalCost > allowedLimit) {
            alert(`Submission BLOCKED (Well-Balanced Policy): Total cost KES ${totalCost.toLocaleString()} exceeds the leftover budget balance (KES ${lineBalance.toLocaleString()}) by more than the allowed 10% overspend buffer (Buffer KES ${buffer.toLocaleString()}) for [${matchedLine.name}]. Please split this requisition or scale back costs to proceed.`);
            return;
          } else {
            alert(`Well-Balanced Policy Notice: Total cost KES ${totalCost.toLocaleString()} exceeds the leftover budget balance of KES ${lineBalance.toLocaleString()}, but falls within the 10% flexible overspend buffer (Buffer KES ${buffer.toLocaleString()}). Request will be submitted and flagged for audit review.`);
          }
        } else {
          alert(`Budget Warning: Total cost KES ${totalCost.toLocaleString()} exceeds the leftover budget balance of KES ${lineBalance.toLocaleString()} for budget line [${matchedLine.name}]. Submitting anyway (Warn Only Mode enabled).`);
        }
      }
    }

    // Insert new requisition
    const newReqId = "REQ-" + (2026) + "-" + Math.floor(Math.random() * 900 + 100);
    const newReq: ProcurementRequisition = {
      id: newReqId,
      department: reqDept,
      title: reqTitle,
      budgetLineId: reqBudgetLine,
      priority: reqPriority,
      status: "Pending approval",
      currentApprovalStage: "Dept Head",
      createdBy: "HOD / " + role,
      createdDate: new Date().toISOString().substring(0, 10),
      totalCost: totalCost
    };

    const newReqItems: ProcurementRequisitionItem[] = currentFormItems.map((item) => ({
      id: "REQ-ITEM-" + Math.floor(Math.random() * 100000),
      requisitionId: newReqId,
      description: item.desc,
      quantity: item.qty,
      unitCost: item.cost,
      totalCost: item.qty * item.cost
    }));

    // Update States
    const updatedReqs = [newReq, ...requisitions];
    const updatedItems = [...requisitionItems, ...newReqItems];

    syncRequisitions(updatedReqs);
    syncRequisitionItems(updatedItems);
    onLog("Created Requisition", `Submitted Purchase Requisition [${newReqId}] for ${reqTitle}`);

    // Clean form
    setReqTitle("");
    setCurrentFormItems([]);
    setShowCreateForm(false);
  };

  // Approval Workflows
  const handleApproveStage = (status: "Approved" | "Rejected", customReq?: ProcurementRequisition) => {
    const targetReq = customReq || selectedReq;
    if (!targetReq) return;

    let currentStage = targetReq.currentApprovalStage;
    let nextStage: "Dept Head" | "Finance" | "Principal" | "Completed" = currentStage;
    let loggedRole = "Auditor";

    if (currentStage === "Dept Head") {
      nextStage = status === "Approved" ? "Finance" : "Completed";
      loggedRole = "Department Head";
    } else if (currentStage === "Finance") {
      nextStage = status === "Approved" ? "Principal" : "Completed";
      loggedRole = "Finance Officer";
    } else if (currentStage === "Principal") {
      nextStage = "Completed";
      loggedRole = "Principal Admin";
    }

    // Create Approval record
    const newApproval: ProcurementApproval = {
      id: "APP-RE-" + Math.floor(Math.random() * 10000),
      requisitionId: targetReq.id,
      approverRole: loggedRole,
      approverName: `${role} Officer`,
      status: status,
      comments: approvalComments,
      date: new Date().toISOString().substring(0, 10)
    };

    // Update Requisition Status
    const finalDecisionStatus =
      status === "Rejected"
        ? "Rejected"
        : nextStage === "Completed"
        ? "Approved"
        : "Pending approval";

    const updatedReqs = requisitions.map((r) => {
      if (r.id === targetReq.id) {
        return {
          ...r,
          status: finalDecisionStatus as "Pending approval" | "Approved" | "Rejected",
          currentApprovalStage: nextStage
        };
      }
      return r;
    });

    // If fully approved, let us deduct spent amount from budget lines!
    if (finalDecisionStatus === "Approved" && currentStage === "Principal") {
      const lineToDebit = budgetLines.find((bl) => bl.id === targetReq.budgetLineId);
      if (lineToDebit) {
        const updatedLines = budgetLines.map((line) => {
          if (line.id === targetReq.budgetLineId) {
            return {
              ...line,
              spentAmount: line.spentAmount + targetReq.totalCost
            };
          }
          return line;
        });
        DongleScholarDatabase.save("procurement_budget_lines", updatedLines);
        setBudgetLines(updatedLines);

        // Update overall parent budgetspent amount
        const updatedBudgets = budgets.map((b) => {
          if (b.id === lineToDebit.budgetId) {
            return {
              ...b,
              spentAmount: b.spentAmount + targetReq.totalCost,
              balanceAmount: b.balanceAmount - targetReq.totalCost
            };
          }
          return b;
        });
        DongleScholarDatabase.save("procurement_budgets", updatedBudgets);
        setBudgets(updatedBudgets);
      }
    }

    syncRequisitions(updatedReqs);
    syncApprovals([newApproval, ...approvals]);
    onLog(`Requisition ${status}`, `Requisition [${targetReq.id}] ${status} at ${currentStage} level`);

    setApprovalComments("");
    setSelectedReq(null);
    setInspectedReq(null);
  };

  // RFQ Submission
  const handleAddSupplierQuotation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rfqReqId) return;

    const newQuoId = "QUO-" + Math.floor(Math.random() * 9000 + 1000);
    const newRfq: SupplierQuotation = {
      id: newQuoId,
      requisitionId: rfqReqId,
      supplierId: "SUPp-" + rfqSupplier.trim().replace(/\s+/g, ""),
      supplierName: rfqSupplier.trim(),
      submittedDate: new Date().toISOString().substring(0, 10),
      totalAmount: rfqBidTotal,
      status: "Received",
      validUntil: "2026-10-01"
    };

    // Auto-generate item quotes
    const matchedItems = requisitionItems.filter((ri) => ri.requisitionId === rfqReqId);
    let ratio = rfqBidTotal / (matchedItems.reduce((acc, val) => acc + val.totalCost, 0) || 1);
    const newItems: QuotationItem[] = matchedItems.map((item) => ({
      id: "QI-" + Math.floor(Math.random() * 100000),
      quotationId: newQuoId,
      description: item.description,
      quantity: item.quantity,
      quotedUnitCost: Math.round(item.unitCost * ratio),
      totalCost: Math.round(item.totalCost * ratio)
    }));

    const updatedQuotes = [newRfq, ...quotations];
    const updatedQuoteItems = [...quotationItems, ...newItems];

    syncQuotations(updatedQuotes);
    DongleScholarDatabase.save("quotation_items", updatedQuoteItems);
    setQuotationItems(updatedQuoteItems);

    onLog("Quotation Registered", `Registered quotation from [${rfqSupplier}] for requisition [${rfqReqId}]`);
    setRfqReqId(null);
  };

  // Award Quotation & Convert to LPO
  const handleSelectQuotation = (q: SupplierQuotation) => {
    // 1. Mark quotation as Selected, reject others for same requisition
    const updatedQuotes = quotations.map((quo) => {
      if (quo.requisitionId === q.requisitionId) {
        return {
          ...quo,
          status: quo.id === q.id ? "Selected" : "Rejected"
        };
      }
      return quo;
    }) as SupplierQuotation[];

    syncQuotations(updatedQuotes);

    // 2. Generate LPO number
    const nextLpoNo = "LPO-2026-" + Math.floor(Math.random() * 900 + 100);

    const newLpo: PurchaseOrder = {
      id: nextLpoNo,
      requisitionId: q.requisitionId,
      quotationId: q.id,
      supplierId: q.supplierId,
      supplierName: q.supplierName,
      orderDate: new Date().toISOString().substring(0, 10),
      deliveryDueDate: new Date(Date.now() + 10 * 24 * 3600 * 1000).toISOString().substring(0, 10), // +10 days
      totalAmount: q.totalAmount,
      status: "Approved",
      termsAndConditions: "Deliver to School Store between 8 AM and 4 PM. All invoices must specify this purchase order."
    };

    // Clone items from selected quotation to purchase order items
    const quotedDetails = quotationItems.filter((qi) => qi.quotationId === q.id);
    const nextLpoItems: PurchaseOrderItem[] = quotedDetails.map((item) => ({
      id: "POI-" + Math.floor(Math.random() * 100000),
      purchaseOrderId: nextLpoNo,
      description: item.description,
      quantity: item.quantity,
      unitPrice: item.quotedUnitCost,
      totalPrice: item.totalCost
    }));

    const updatedLpos = [newLpo, ...purchaseOrders];
    const updatedLpoItems = [...purchaseOrderItems, ...nextLpoItems];

    syncPurchaseOrders(updatedLpos);
    DongleScholarDatabase.save("purchase_order_items", updatedLpoItems);
    setPurchaseOrderItems(updatedLpoItems);

    onLog("LPO Issued", `Selected quotation ${q.id} and generated Local Purchase Order ${nextLpoNo}`);
    alert(`Quotation Awarded! System automatically generated Local Purchase Order (${nextLpoNo}) for supplier [${q.supplierName}] totaling KES ${q.totalAmount.toLocaleString()}`);
  };

  const handleSimulateEmail = (lpo: PurchaseOrder) => {
    alert(`LPO Transmitted! Local Purchase Order (${lpo.id}) successfully dispatched to [${lpo.supplierName}] associated office portal.`);
    const updated = purchaseOrders.map((p) => (p.id === lpo.id ? { ...p, status: "Sent" as const } : p));
    syncPurchaseOrders(updated);
    onLog("LPO Transmitted", `Sent purchase order ${lpo.id} to supplier ${lpo.supplierName}`);
  };

  return (
    <div className="space-y-6">
      {/* Sub Navigation Row */}
      <div className="bg-slate-50 border p-3 rounded-xl">
        <div className="flex flex-wrap gap-1 font-sans text-xs font-bold">
          <button
            onClick={() => setActiveSubTab("reqs")}
            className={`px-3 py-2 rounded-lg transition-colors ${
              activeSubTab === "reqs" ? "bg-emerald-600 text-white" : "bg-white text-slate-600 border"
            }`}
          >
            Requisitions Ledger ({requisitions.length})
          </button>
          <button
            onClick={() => setActiveSubTab("approvals")}
            className={`px-3 py-2 rounded-lg transition-colors ${
              activeSubTab === "approvals" ? "bg-emerald-600 text-white" : "bg-white text-slate-600 border"
            }`}
          >
            Pending Approvals ({requisitions.filter((r) => r.status === "Pending approval").length})
          </button>
          <button
            onClick={() => setActiveSubTab("quotes")}
            className={`px-3 py-2 rounded-lg transition-colors ${
              activeSubTab === "quotes" ? "bg-emerald-600 text-white" : "bg-white text-slate-600 border"
            }`}
          >
            Quotations / RFQs
          </button>
          <button
            onClick={() => setActiveSubTab("lpos")}
            className={`px-3 py-2 rounded-lg transition-colors ${
              activeSubTab === "lpos" ? "bg-emerald-600 text-white" : "bg-white text-slate-600 border"
            }`}
          >
            Purchase Orders (LPOs)
          </button>
        </div>
      </div>

      {/* SUB TAB 1: REQUISITIONS LEDGER */}
      {activeSubTab === "reqs" && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-4 rounded-xl border border-slate-205 gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 leading-tight">Requisition Tracker cabinet</h3>
              <p className="text-[10px] text-slate-500 font-sans tracking-wide">
                Review, create, and inspect department procurement requests in the pipeline.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 shadow-2xs">
                <span className="text-[10px] text-slate-500 uppercase tracking-wider font-extrabold whitespace-nowrap">
                  Deficit Policy:
                </span>
                <select
                  value={budgetPolicy}
                  onChange={(e) => {
                    const val = e.target.value as "warn" | "balanced" | "block";
                    setBudgetPolicy(val);
                    localStorage.setItem("procurement_budget_policy", val);
                    onLog("Setting Altered", `Budget deficit enforcement set to [${val}]`);
                  }}
                  className="bg-transparent border-none text-slate-800 font-bold text-[11px] outline-none cursor-pointer pr-1"
                >
                  <option value="warn">⚠️ Warn Only</option>
                  <option value="balanced">⚖️ Balanced 10%</option>
                  <option value="block">🚫 Strict Block</option>
                </select>
              </div>

              {role !== "System Auditor" && (
                <button
                  onClick={() => setShowCreateForm(!showCreateForm)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-1.5 px-3.5 rounded-lg flex items-center gap-1.5 transition-colors text-xs whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Requisition</span>
                </button>
              )}
            </div>
          </div>

          {showCreateForm && (
            <form
              onSubmit={handleSubmitRequisition}
              className="bg-white border rounded-xl p-5 space-y-4 font-sans text-xs animate-slideDown"
            >
              <div className="border-b pb-2 mb-2">
                <span className="text-sm font-bold text-slate-900 block">Record New Purchase Requisition</span>
                <span className="text-slate-400">Specify details which trigger budget checks and approvals.</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-slate-605 font-bold mb-1">Requisition Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., General Chemistry Term 2 Glassware"
                    value={reqTitle}
                    onChange={(e) => setReqTitle(e.target.value)}
                    className="w-full bg-white p-2 border rounded-lg text-slate-800 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-605 font-bold mb-1">Assigned Department</label>
                  <select
                    value={reqDept}
                    onChange={(e) => setReqDept(e.target.value)}
                    className="w-full bg-white p-2 border rounded-lg text-slate-800 outline-none"
                  >
                    <option value="Academic Dept">Academic Dept</option>
                    <option value="Operations & Catering">Operations & Catering</option>
                    <option value="Administration">Administration</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-605 font-bold mb-1">Budget Allocation Line</label>
                  <select
                    value={reqBudgetLine}
                    onChange={(e) => setReqBudgetLine(e.target.value)}
                    className="w-full bg-white p-2 border rounded-lg text-slate-800 outline-none"
                  >
                    {budgetLines
                      .filter((bl) => bl.assignedDepartment === reqDept)
                      .map((bl) => {
                        const leftover = bl.allocatedAmount - bl.spentAmount;
                        return (
                          <option key={bl.id} value={bl.id}>
                            {bl.name} (KES {leftover.toLocaleString()} left)
                          </option>
                        );
                      })}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-slate-50 p-3 rounded-lg border">
                <div className="md:col-span-2">
                  <label className="block text-slate-605 font-bold mb-1">Material / Service Description</label>
                  <input
                    type="text"
                    placeholder="e.g., Pyrex Boiling Tubing"
                    value={newItemDesc}
                    onChange={(e) => setNewItemDesc(e.target.value)}
                    className="w-full bg-white p-1.5 border rounded"
                  />
                </div>
                <div>
                  <label className="block text-slate-605 font-bold mb-1">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    value={newItemQty}
                    onChange={(e) => setNewItemQty(parseInt(e.target.value) || 1)}
                    className="w-full bg-white p-1.5 border rounded"
                  />
                </div>
                <div>
                  <label className="block text-slate-605 font-bold mb-1">Est Unit Cost (KES)</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="1"
                      value={newItemCost}
                      onChange={(e) => setNewItemCost(parseFloat(e.target.value) || 0)}
                      className="w-full bg-white p-1.5 border rounded"
                    />
                    <button
                      type="button"
                      onClick={handleAddItemToForm}
                      className="bg-slate-800 text-white px-3.5 rounded font-extrabold hover:bg-slate-700"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>

              {/* Form Items List */}
              <div className="space-y-1">
                <span className="font-bold text-slate-800 block">Requested Items Bucket ({currentFormItems.length}):</span>
                {currentFormItems.length === 0 ? (
                  <p className="text-slate-400 italic">No items added to requisition yet.</p>
                ) : (
                  <table className="w-full text-left font-sans text-[11px] border">
                    <thead>
                      <tr className="bg-slate-100 border-b">
                        <th className="p-1.5 font-bold text-slate-700">Description</th>
                        <th className="p-1.5 font-bold text-slate-700 text-center w-24">Qty</th>
                        <th className="p-1.5 font-bold text-slate-700 text-right w-28">Est Cost</th>
                        <th className="p-1.5 font-bold text-slate-700 text-right w-32">Total</th>
                        <th className="p-1.5 w-12 text-center"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentFormItems.map((item, idx) => (
                        <tr key={idx} className="border-b bg-white hover:bg-slate-55/60">
                          <td className="p-1.5 font-medium text-slate-800">{item.desc}</td>
                          <td className="p-1.5 text-center text-slate-600">{item.qty}</td>
                          <td className="p-1.5 text-right text-slate-600">KES {item.cost.toLocaleString()}</td>
                          <td className="p-1.5 text-right font-bold text-slate-800">
                            KES {(item.qty * item.cost).toLocaleString()}
                          </td>
                          <td className="p-1.5 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveItemFromForm(idx)}
                              className="text-rose-600 hover:text-rose-800"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-slate-50 font-bold border-t">
                        <td colSpan={3} className="p-1.5 text-right">
                          Estimated Total Cost:
                        </td>
                        <td className="p-1.5 text-right text-emerald-750 text-xs">
                          KES{" "}
                          {currentFormItems
                            .reduce((sum, item) => sum + item.qty * item.cost, 0)
                            .toLocaleString()}
                        </td>
                        <td></td>
                      </tr>
                    </tbody>
                  </table>
                )}
              </div>

              {/* Submitting Actions */}
              <div className="flex md:items-center justify-between gap-4 pt-2 flex-wrap border-t">
                <div>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <span className="font-bold text-slate-600">Workflow dispatch Priority:</span>
                    <select
                      value={reqPriority}
                      onChange={(e) => setReqPriority(e.target.value as any)}
                      className="bg-slate-50 border rounded p-1 text-slate-800 font-sans cursor-pointer text-xs"
                    >
                      <option value="Low">🟢 Low</option>
                      <option value="Medium">🟡 Medium</option>
                      <option value="High">🔴 High Priority</option>
                    </select>
                  </label>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateForm(false);
                      setCurrentFormItems([]);
                    }}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 py-2 px-4 rounded-lg font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-5 rounded-lg font-bold"
                  >
                    Submit to Board
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Requisitions List Table */}
          <div className="bg-white border rounded-xl shadow-3xs overflow-hidden">
            <table className="w-full text-left font-sans text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b text-slate-700 font-extrabold uppercase tracking-wide text-[10px]">
                  <th className="p-3">Req ID</th>
                  <th className="p-3">Department</th>
                  <th className="p-3">Title Description</th>
                  <th className="p-3 text-center">Priority</th>
                  <th className="p-3 text-right">Valuation</th>
                  <th className="p-3 text-center">Stage Level</th>
                  <th className="p-3 text-center">Pipeline Status</th>
                  <th className="p-3 w-28">Actions</th>
                </tr>
              </thead>
              <tbody>
                {requisitions.map((req) => (
                  <React.Fragment key={req.id}>
                    <tr className="hover:bg-slate-50/70 border-b">
                      <td className="p-3 font-bold text-slate-900">{req.id}</td>
                      <td className="p-3 text-slate-600">{req.department}</td>
                      <td className="p-3 font-semibold text-slate-800">{req.title}</td>
                      <td className="p-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded font-bold text-[9px] ${
                            req.priority === "High"
                              ? "bg-rose-100 text-rose-800"
                              : req.priority === "Medium"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {req.priority}
                        </span>
                      </td>
                      <td className="p-3 text-right font-extrabold text-slate-900">
                        KES {req.totalCost.toLocaleString()}
                      </td>
                      <td className="p-3 text-center text-slate-500 font-medium">
                        {req.status === "Approved" ? (
                          <span className="text-emerald-700 font-bold">Closed</span>
                        ) : req.status === "Rejected" ? (
                          <span className="text-rose-700 font-bold">Terminated</span>
                        ) : (
                          req.currentApprovalStage
                        )}
                      </td>
                      <td className="p-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold text-[9px] ${
                            req.status === "Approved"
                              ? "bg-emerald-55 text-emerald-800"
                              : req.status === "Rejected"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {req.status}
                        </span>
                      </td>
                      <td className="p-3">
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => setInspectedReq(req)}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-[10px] py-1 px-3 rounded shadow-2xs transition-colors"
                          >
                            Inspect
                          </button>
                        </div>
                      </td>
                    </tr>

                    {/* Collapsible detail rows */}
                    {selectedReq?.id === req.id && (
                      <tr className="bg-slate-50 border-b">
                        <td colSpan={8} className="p-4">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <span className="font-extrabold text-slate-800 text-[11px] block uppercase tracking-wide">
                                Requisition Parts Grid:
                              </span>
                              <div className="mt-2 bg-white p-2 rounded border max-h-48 overflow-y-auto">
                                <ul className="space-y-1.5">
                                  {requisitionItems
                                    .filter((item) => item.requisitionId === req.id)
                                    .map((item, idx) => (
                                      <li
                                        key={idx}
                                        className="text-[11px] flex justify-between items-center text-slate-700 pb-1.5 border-b"
                                      >
                                        <span>
                                          • {item.description}{" "}
                                          <strong className="text-slate-400">({item.quantity} units)</strong>
                                        </span>
                                        <span className="font-mono text-slate-900">
                                          KES {(item.quantity * item.unitCost).toLocaleString()}
                                        </span>
                                      </li>
                                    ))}
                                </ul>
                              </div>
                            </div>

                            <div className="space-y-2">
                              <span className="font-extrabold text-slate-800 text-[11px] block uppercase tracking-wide">
                                Approval Audited Timeline:
                              </span>
                              <div className="p-3 bg-white rounded border space-y-2 max-h-48 overflow-y-auto">
                                {approvals.filter((ap) => ap.requisitionId === req.id).length === 0 ? (
                                  <p className="text-slate-400 italic">No formal approval steps registered yet.</p>
                                ) : (
                                  approvals
                                    .filter((ap) => ap.requisitionId === req.id)
                                    .map((ap, idx) => (
                                      <div key={idx} className="text-[10px] pb-2 border-b last:border-0 last:pb-0">
                                        <div className="flex justify-between items-center font-bold">
                                          <span className="text-slate-800">
                                            {ap.approverRole} ({ap.approverName})
                                          </span>
                                          <span
                                            className={
                                              ap.status === "Approved" ? "text-emerald-700" : "text-rose-700"
                                            }
                                          >
                                            {ap.status}
                                          </span>
                                        </div>
                                        <p className="text-slate-500 font-medium italic mt-0.5">
                                          &ldquo;{ap.comments || "No comment submitted."}&rdquo;
                                        </p>
                                        <span className="text-[9px] text-slate-400 mt-1 block">
                                          Audited on {formatDate(ap.date)}
                                        </span>
                                      </div>
                                    ))
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB TAB 2: PENDING APPROVALS LIST WORKFLOW */}
      {activeSubTab === "approvals" && (
        <div className="space-y-6">
          <div className="bg-white p-4 rounded-xl border">
            <h3 className="text-sm font-bold text-slate-900">Approval Workspace Terminal</h3>
            <p className="text-[10px] text-slate-500">
              Only authorized staff roles can click Action and approve/reject requisitions based on role levels.
            </p>
            <div className="mt-2 text-[10px] font-bold text-slate-400 bg-slate-50 p-2 rounded inline-block">
              ACTIVE LOCAL INTERACTIVE PROFILE ROLE: &ldquo;{role}&rdquo;
            </div>
          </div>

          <div className="space-y-4">
            {requisitions.filter((r) => r.status === "Pending approval").length === 0 ? (
              <div className="bg-white p-8 rounded-xl border text-center text-slate-400 italic">
                No requisitions pending authorization in the school network.
              </div>
            ) : (
              requisitions
                .filter((r) => r.status === "Pending approval")
                .map((req) => {
                  // Determine if active simulated role is valid for this stage
                  let isEligible = false;
                  if (role === "Super Admin" || role === "Principal / Director") {
                    isEligible = true;
                  } else if (req.currentApprovalStage === "Dept Head" && (role === "Teacher" || role === "Class Teacher" || role === "Academic Dean")) {
                    isEligible = true;
                  } else if (req.currentApprovalStage === "Finance" && (role === "Accountant / Bursar")) {
                    isEligible = true;
                  } else if (req.currentApprovalStage === "Principal" && (role === "Deputy Principal" || role === "School Admin")) {
                    isEligible = true;
                  }

                  return (
                    <div key={req.id} className="bg-white border rounded-xl p-5 shadow-3xs space-y-4">
                      <div className="flex md:items-center justify-between border-b pb-2 flex-wrap gap-2">
                        <div>
                          <span className="text-xs font-bold text-slate-900 block">
                            {req.title} <strong className="text-emerald-700">[{req.id}]</strong>
                          </span>
                          <span className="text-[10px] text-slate-400">
                            Requested by {req.createdBy} on {req.createdDate} • Dept: {req.department}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-xs font-extrabold text-slate-900 block">
                            KES {req.totalCost.toLocaleString()}
                          </span>
                          <span className="text-[9px] text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full font-bold">
                            Stage: {req.currentApprovalStage} Level
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <span className="font-bold text-slate-705 text-[10px] block uppercase">Requested Items Details:</span>
                          <ul className="mt-1 space-y-1 bg-slate-50/50 p-2 border rounded">
                            {requisitionItems
                              .filter((item) => item.requisitionId === req.id)
                              .map((item, idx) => (
                                <li key={idx} className="text-[11px] flex justify-between text-slate-700 leading-normal">
                                  <span>• {item.description} (x{item.quantity})</span>
                                  <span className="font-semibold text-slate-900">KES {item.totalCost.toLocaleString()}</span>
                                </li>
                              ))}
                          </ul>
                        </div>

                        <div className="space-y-4">
                          {isEligible ? (
                            <div className="space-y-3">
                              <label className="block">
                                <span className="font-bold text-slate-705 text-[10px] block uppercase mb-1">
                                  Approver Comments / Instructions
                                </span>
                                <textarea
                                  placeholder="Type approval comments or specific budget verification codes here..."
                                  value={approvalComments}
                                  onChange={(e) => setApprovalComments(e.target.value)}
                                  className="w-full text-xs p-2 bg-white border rounded-lg focus:ring-1 focus:ring-emerald-500 outline-none"
                                  rows={2}
                                />
                              </label>

                              <div className="flex gap-2 justify-end">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedReq(req);
                                    handleApproveStage("Rejected");
                                  }}
                                  className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] py-1.5 px-4 rounded-lg flex items-center gap-1 leading-none"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  Reject request
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedReq(req);
                                    handleApproveStage("Approved");
                                  }}
                                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] py-1.5 px-4 rounded-lg flex items-center gap-1 leading-none animate-pulse"
                                >
                                  <CheckCircle className="w-3.5 h-3.5" />
                                  Approve Stage
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="bg-slate-50 border p-3 rounded text-[10px] text-slate-500 italic block">
                              🔒 Stage authority lock: Your current simulated role ({role}) does not hold authority to authorize this purchase stage [{req.currentApprovalStage}]. Test this workflow by switching roles in the top-right settings.
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        </div>
      )}

      {/* SUB TAB 3: SUPPLIER QUOTATIONS (RFQ COMPARISONS) */}
      {activeSubTab === "quotes" && (
        <div className="space-y-6">
          <div className="bg-white p-4 rounded-xl border">
            <h3 className="text-sm font-bold text-slate-900">Request for Quotation bidding desk</h3>
            <p className="text-[10px] text-slate-500">
              Select any fully approved requisition to register quotes submitted by suppliers, or award bids.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            <div className="lg:col-span-2 space-y-4">
              <span className="font-bold text-slate-800 text-xs block">Approved Requisitions Awaiting Bidding:</span>
              <div className="bg-white border rounded-xl overflow-hidden shadow-3xs">
                <table className="w-full text-left font-sans text-xs">
                  <thead>
                    <tr className="bg-slate-100 border-b text-slate-600 font-extrabold uppercase text-[9px]">
                      <th className="p-2.5">Req ID</th>
                      <th className="p-2.5">Title</th>
                      <th className="p-2.5 text-right w-24">Est. Cost</th>
                      <th className="p-2.5 text-center w-24">Quotes</th>
                      <th className="p-2.5 text-center w-40">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requisitions
                      .filter((r) => r.status === "Approved")
                      .map((req) => {
                        const quotesCount = quotations.filter((q) => q.requisitionId === req.id).length;
                        return (
                          <tr key={req.id} className="border-b hover:bg-slate-50">
                            <td className="p-2.5 font-bold">{req.id}</td>
                            <td className="p-2.5 font-medium text-slate-800">{req.title}</td>
                            <td className="p-2.5 text-right font-mono text-slate-600">
                              KES {req.totalCost.toLocaleString()}
                            </td>
                            <td className="p-2.5 text-center">
                              <span className="font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full text-[9px]">
                                {quotesCount} Submitted
                              </span>
                            </td>
                            <td className="p-2.5 text-center">
                              <div className="flex gap-2 justify-center">
                                <button
                                  type="button"
                                  onClick={() => setRfqReqId(req.id)}
                                  className="bg-slate-800 hover:bg-slate-700 text-white font-bold py-1 px-2.5 rounded text-[10px]"
                                >
                                  + Submit Quote
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRfqReqId(null);
                                    setSelectedReq(selectedReq?.id === req.id ? null : req);
                                  }}
                                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-1 px-2.5 rounded text-[10px]"
                                >
                                  Compare Prices
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>

              {/* Price comparison layout */}
              {selectedReq && (
                <div className="bg-white border rounded-xl p-4 space-y-4 animate-scaleUp">
                  <div className="border-b pb-2 flex justify-between items-center">
                    <div>
                      <span className="text-xs font-bold text-indigo-900 block uppercase">
                        🔎 Supplier Bid Comparison Engine
                      </span>
                      <p className="text-[10px] text-slate-500">
                        Comparing Quotations Registered for: {selectedReq.title} ({selectedReq.id})
                      </p>
                    </div>
                    <button onClick={() => setSelectedReq(null)} className="text-slate-400 hover:text-slate-600 text-[11px] font-bold">
                      [Close Analyzer]
                    </button>
                  </div>

                  {quotations.filter((q) => q.requisitionId === selectedReq.id).length === 0 ? (
                    <p className="text-slate-400 italic text-center py-4">
                      No bids registered for this requisition yet. Use &ldquo;Submit Quote&rdquo; link to insert.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {quotations
                        .filter((q) => q.requisitionId === selectedReq.id)
                        .map((q) => {
                          const isSelected = q.status === "Selected";
                          return (
                            <div
                              key={q.id}
                              className={`p-4 rounded-xl border transition-all ${
                                isSelected
                                  ? "border-emerald-600 bg-emerald-500/5 shadow-2xs"
                                  : "border-slate-200 hover:bg-slate-55/40"
                              }`}
                            >
                              <div className="flex justify-between items-center font-bold text-xs">
                                <span className="text-slate-900">{q.supplierName}</span>
                                <span className="font-mono text-indigo-750">KES {q.totalAmount.toLocaleString()}</span>
                              </div>
                              <p className="text-[9px] text-slate-500 font-sans mt-0.5">
                                Submitted: {q.submittedDate} • Quote Ref: {q.id}
                              </p>

                              <div className="mt-2 bg-white text-[10px] border p-1 rounded">
                                <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block px-1.5 pt-1">
                                  Quoted Line Rates Breakdown:
                                </span>
                                <div className="space-y-1 p-1">
                                  {quotationItems
                                    .filter((qi) => qi.quotationId === q.id)
                                    .map((qi) => (
                                      <div key={qi.id} className="flex justify-between px-1 text-slate-600">
                                        <span>
                                          • {qi.description} ({qi.quantity} units)
                                        </span>
                                        <span className="font-bold">KES {qi.totalCost.toLocaleString()}</span>
                                      </div>
                                    ))}
                                </div>
                              </div>

                              <div className="mt-3 flex justify-between items-center">
                                <span
                                  className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                                    isSelected
                                      ? "bg-emerald-100 text-emerald-800"
                                      : q.status === "Rejected"
                                      ? "bg-rose-100 text-rose-800"
                                      : "bg-slate-100 text-slate-600"
                                  }`}
                                >
                                  {q.status}
                                </span>
                                {q.status !== "Selected" && q.status !== "Rejected" && role !== "System Auditor" && (
                                  <button
                                    onClick={() => handleSelectQuotation(q)}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[9px] py-1 px-3 rounded"
                                  >
                                    Award LPO Order
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Quick Bid Submission Side Panel */}
            <div className="bg-slate-50 border rounded-xl p-4 space-y-4">
              <span className="font-bold text-slate-800 text-xs block">Record Quote Submission</span>
              {rfqReqId ? (
                <form onSubmit={handleAddSupplierQuotation} className="space-y-3 text-xs font-sans">
                  <div className="bg-white p-2 border rounded-lg">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">Target Requisition ID:</span>
                    <strong className="text-slate-800 text-xs ml-1">{rfqReqId}</strong>
                  </div>

                  <div>
                    <label className="block text-slate-605 font-bold mb-1">Choose Supplier Partner</label>
                    <select
                      value={rfqSupplier}
                      onChange={(e) => setRfqSupplier(e.target.value)}
                      className="w-full bg-white p-2 border rounded-lg text-slate-800"
                    >
                      <option value="Johana Siele">Johana Siele (Fuel & Lubes)</option>
                      <option value="Hillary Bett">Hillary Bett (Stationery)</option>
                      <option value="Albert Vegon">Albert Vegon (Catering & Food)</option>
                      <option value="Nancy Bett">Nancy Bett (Repairs & Hardware)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-605 font-bold mb-1">Aggregated Bid Cost (KES)</label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={rfqBidTotal}
                      onChange={(e) => setRfqBidTotal(parseFloat(e.target.value) || 0)}
                      className="w-full bg-white p-2 border rounded-lg text-slate-800"
                    />
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setRfqReqId(null)}
                      className="w-full bg-slate-200 text-slate-700 font-bold py-1.5 rounded"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="w-full bg-slate-800 hover:bg-slate-700 text-white font-bold py-1.5 rounded text-center"
                    >
                      Disburse Bid
                    </button>
                  </div>
                </form>
              ) : (
                <p className="text-slate-400 italic text-center py-4 text-[11px]">
                  Click &ldquo;+ Submit Quote&rdquo; button next to any approved purchase requisition in the left panel to disburse supplier bid packages.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUB TAB 4: LPO WORKSPACE (PRINT LAYOUT) */}
      {activeSubTab === "lpos" && (
        <div className="space-y-6">
          <div className="bg-white p-4 rounded-xl border">
            <h3 className="text-sm font-bold text-slate-900">Local Purchase Order (LPO) Central registry</h3>
            <p className="text-[10px] text-slate-500">
              Generate PDF documents, print previews and transmit dispatched contractual agreements directly to supplier portals.
            </p>
          </div>

          {/* Active LPOs Registry List Table */}
          <div className="bg-white p-5 rounded-xl border space-y-4 shadow-xs font-sans">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
              <div className="space-y-0.5">
                <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                  📁 Active LPOs Registry Ledger
                </span>
                <p className="text-[9px] text-slate-400">Select any LPO action dropdown option to open in a new tab/window, view details on screen, or dispatch.</p>
              </div>
              <span className="text-[10px] bg-slate-100 text-slate-650 px-2.5 py-1 rounded-full font-bold font-mono self-start sm:self-auto">
                TOTAL: {purchaseOrders.length} ISSUED
              </span>
            </div>

            <div className="overflow-x-auto border rounded-lg bg-slate-50/10">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold uppercase text-[9px] tracking-wider">
                    <th className="p-3">LPO Reference</th>
                    <th className="p-3">Supplier Partner / Contractor</th>
                    <th className="p-3">Issue Date</th>
                    <th className="p-3">Delivery Due</th>
                    <th className="p-3 text-right">Committed Sum</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-center">Option of Action</th>
                  </tr>
                </thead>
                <tbody>
                  {purchaseOrders.map((lpo) => {
                    const isSelected = selectedLpo?.id === lpo.id;
                    return (
                      <tr 
                        key={lpo.id} 
                        className={`border-b border-slate-100 hover:bg-slate-50/50 transition-colors ${
                          isSelected ? "bg-emerald-500/5 font-medium" : "bg-white"
                        }`}
                      >
                        <td className="p-3 font-mono font-bold text-indigo-900">{lpo.id}</td>
                        <td className="p-3 text-slate-700 font-sans font-medium">{lpo.supplierName}</td>
                        <td className="p-3 text-slate-500 font-mono text-[11px]">{lpo.orderDate}</td>
                        <td className="p-3 text-slate-500 font-mono text-[11px]">{lpo.deliveryDueDate}</td>
                        <td className="p-3 text-right font-mono font-bold text-slate-900">
                          KES {lpo.totalAmount.toLocaleString()}
                        </td>
                        <td className="p-3 text-center">
                          <span
                            className={`text-[9px] font-extrabold px-2.5 py-0.5 rounded-full inline-block ${
                              lpo.status === "Completed"
                                ? "bg-emerald-100 text-emerald-800"
                                : lpo.status === "Sent"
                                ? "bg-blue-100 text-blue-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {lpo.status}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <select
                            value={isSelected ? "preview" : ""}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === "preview") {
                                setSelectedLpo(lpo);
                              } else if (val === "download") {
                                downloadLpoAsHtml(lpo);
                              } else if (val === "dispatch") {
                                handleSimulateEmail(lpo);
                              }
                            }}
                            className="text-[11px] font-bold text-slate-700 bg-white border border-slate-300 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer hover:border-slate-400 transition-colors"
                          >
                            <option value="">Select Action...</option>
                            <option value="preview">👁️ View LPO Popup Dialog</option>
                            <option value="download">📥 Download LPO Document</option>
                            {lpo.status === "Approved" && role !== "System Auditor" && (
                              <option value="dispatch">✉️ Direct Dispatch to Dealer</option>
                            )}
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* LPO Workspace Help Tip */}
          <div className="bg-emerald-50/50 border border-emerald-200 rounded-xl p-5 text-center text-slate-700 italic font-sans text-xs shadow-2xs">
            <strong>Action Insight:</strong> Click the Action dropdown of any active LPO in the list above to view its high-fidelity printable local purchase order inside an interactive popup modal, or download/dispatch it directly with automated departmental budget tracking.
          </div>
        </div>
      )}

      {/* REQUISITION DETAILED INSPECTOR WINDOW MODAL */}
      {inspectedReq && (() => {
        const req = inspectedReq;
        const matchedLine = budgetLines.find((bl) => bl.id === req.budgetLineId);
        const lineBalance = matchedLine ? matchedLine.allocatedAmount - matchedLine.spentAmount : 0;
        const items = requisitionItems.filter((item) => item.requisitionId === req.id);
        const timeline = approvals.filter((ap) => ap.requisitionId === req.id);

        // Determine if active simulated role is valid for this stage
        let isEligible = false;
        if (req.status === "Pending approval") {
          if (role === "Super Admin" || role === "Principal / Director") {
            isEligible = true;
          } else if (req.currentApprovalStage === "Dept Head" && (role === "Teacher" || role === "Class Teacher" || role === "Academic Dean")) {
            isEligible = true;
          } else if (req.currentApprovalStage === "Finance" && (role === "Accountant / Bursar")) {
            isEligible = true;
          } else if (req.currentApprovalStage === "Principal" && (role === "Deputy Principal" || role === "School Admin")) {
            isEligible = true;
          }
        }

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
            <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh] animate-scaleUp">
              
              {/* Window Header */}
              <div className="bg-slate-800 text-white px-4 py-3 flex items-center justify-between select-none shrink-0">
                <div className="flex items-center gap-2">
                  <span className="flex gap-1.5 items-center">
                    <span className="w-3 h-3 rounded-full bg-rose-500 hover:bg-rose-600 cursor-pointer block" onClick={() => setInspectedReq(null)} title="Close Window" />
                    <span className="w-3 h-3 rounded-full bg-amber-500 cursor-not-allowed block" title="Minimize" />
                    <span className="w-3 h-3 rounded-full bg-emerald-500 cursor-not-allowed block" title="Maximize" />
                  </span>
                  <div className="h-4 w-px bg-slate-600 mx-1" />
                  <FileText className="w-4 h-4 text-emerald-400" />
                  <span className="font-mono text-[11px] font-black uppercase tracking-wider text-slate-200">
                    Inspector Console — Requisition ID: {req.id}
                  </span>
                </div>
                <button
                  onClick={() => setInspectedReq(null)}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  <span className="text-sm font-black">✕</span>
                </button>
              </div>

              {/* Action Toolbar */}
              <div className="bg-slate-100 border-b border-slate-200 px-4 py-2.5 flex items-center justify-between flex-wrap gap-2 shrink-0">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase font-extrabold tracking-wider text-slate-500">
                    Window Tools:
                  </span>
                  <button
                    onClick={() => {
                      window.print();
                    }}
                    className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-bold text-[10px] px-2.5 py-1 rounded flex items-center gap-1 transition-all"
                  >
                    <Printer className="w-3.5 h-3.5 text-slate-500" />
                    <span>Print Requisition Slip</span>
                  </button>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  <span className="font-medium">System Secure Link Active</span>
                </div>
              </div>

              {/* Window Content */}
              <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-800">
                
                {/* Visual Header / Title Badge */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
                  <div>
                    <span className="text-[9px] font-black text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full uppercase tracking-wider block w-max mb-1">
                      Requisition Slip
                    </span>
                    <h2 className="text-base font-black text-slate-900 leading-tight">
                      {req.title}
                    </h2>
                    <p className="text-[10px] text-slate-500 mt-1">
                      Submitted on <strong className="text-slate-700 font-bold">{req.createdDate}</strong> by <strong className="text-slate-700 font-bold">{req.createdBy}</strong>
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-black text-slate-900 block font-mono">
                      KES {req.totalCost.toLocaleString()}
                    </span>
                    <div className="flex gap-1.5 mt-1 justify-end items-center">
                      <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">
                        STATUS:
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full font-black text-[9px] uppercase tracking-wider ${
                        req.status === "Approved"
                          ? "bg-emerald-100 text-emerald-800"
                          : req.status === "Rejected"
                          ? "bg-rose-100 text-rose-800"
                          : "bg-amber-100 text-amber-800"
                      }`}>
                        {req.status}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Metadata & Budget context */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-slate-50 p-4 border border-slate-200 rounded-lg space-y-2.5">
                    <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 border-b pb-1">
                      Requisition Specification
                    </h4>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-[10px] text-slate-400 block uppercase font-medium">Requisition Code</span>
                        <span className="font-mono font-bold text-slate-700">{req.id}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block uppercase font-medium">Department</span>
                        <span className="font-bold text-slate-700">{req.department}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block uppercase font-medium">Priority Level</span>
                        <span className={`font-bold ${
                          req.priority === "High" ? "text-rose-600" : req.priority === "Medium" ? "text-amber-600" : "text-slate-600"
                        }`}>{req.priority}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block uppercase font-medium">Approval Stage</span>
                        <span className="font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded text-[10px]">{req.currentApprovalStage} Level</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-4 border border-slate-200 rounded-lg space-y-2.5">
                    <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 border-b pb-1">
                      Linked Budget Allocation
                    </h4>
                    {matchedLine ? (
                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Budget Line Name:</span>
                          <span className="font-bold text-slate-700">{matchedLine.name}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Total Allocation:</span>
                          <span className="font-bold text-slate-700">KES {matchedLine.allocatedAmount.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Spent to Date:</span>
                          <span className="font-bold text-slate-700">KES {matchedLine.spentAmount.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between border-t pt-1 mt-1">
                          <span className="text-slate-700 font-extrabold">Leftover Balance:</span>
                          <span className={`font-extrabold ${lineBalance >= req.totalCost ? "text-emerald-700" : "text-rose-700"}`}>
                            KES {lineBalance.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-rose-600 italic">Error: No budget line matched for code [{req.budgetLineId}]</p>
                    )}
                  </div>
                </div>

                {/* Overspend Settings Toggle Details */}
                <div className={`p-4 rounded-lg border ${
                  lineBalance >= req.totalCost
                    ? "bg-emerald-50/50 border-emerald-200 text-emerald-900"
                    : budgetPolicy === "block"
                    ? "bg-rose-50 border-rose-200 text-rose-900"
                    : budgetPolicy === "balanced"
                    ? "bg-indigo-50 border-indigo-200 text-indigo-900"
                    : "bg-amber-50 border-amber-200 text-amber-900"
                }`}>
                  <div className="flex items-start gap-3">
                    <span className="text-base mt-0.5">
                      {lineBalance >= req.totalCost ? "✅" : budgetPolicy === "block" ? "🚫" : budgetPolicy === "balanced" ? "⚖️" : "⚠️"}
                    </span>
                    <div className="text-xs space-y-1">
                      <div className="font-extrabold uppercase tracking-wide">
                        Budget Deficit Policy Analysis: {budgetPolicy === "block" ? "Strict Block" : budgetPolicy === "balanced" ? "Balanced (10% Tolerance)" : "Warn Only"}
                      </div>
                      {lineBalance >= req.totalCost ? (
                        <p>
                          Excellent! This requisition cost falls fully within the leftover budget allocation of KES {lineBalance.toLocaleString()} for {matchedLine?.name}. No deficit controls are triggered.
                        </p>
                      ) : (
                        <div className="space-y-1">
                          <p className="font-semibold text-rose-800">
                            Warning: Requisition total (KES {req.totalCost.toLocaleString()}) exceeds leftover balance (KES {lineBalance.toLocaleString()}) by KES {(req.totalCost - lineBalance).toLocaleString()}.
                          </p>
                          {budgetPolicy === "block" && (
                            <p>
                              <strong>Enforcement Action:</strong> Blocked. Under the current Strict Block deficit policy, any overspending is strictly prohibited, and this request will be denied submission if reset.
                            </p>
                          )}
                          {budgetPolicy === "balanced" && (() => {
                            const buffer = matchedLine ? Math.round(matchedLine.allocatedAmount * 0.10) : 0;
                            const withinBuffer = (req.totalCost - lineBalance) <= buffer;
                            return (
                              <p>
                                <strong>Enforcement Action:</strong> Balanced Mode. Allowed overspend buffer is 10% of total line allocation (Buffer: KES {buffer.toLocaleString()}). The overspent amount of KES {(req.totalCost - lineBalance).toLocaleString()} is <strong>{withinBuffer ? "WITHIN" : "OUTSIDE"}</strong> the permitted tolerance buffer. {withinBuffer ? "This request is eligible for approval but will flag an audit." : "This request exceeds the 10% buffer and is strictly BLOCKED."}
                              </p>
                            );
                          })()}
                          {budgetPolicy === "warn" && (
                            <p>
                              <strong>Enforcement Action:</strong> Warn Only. The deficit will generate visual warning prompts for approving Heads of Department, but will not block the transaction.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Items List */}
                <div className="space-y-2">
                  <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    Requested Parts & Items Checklist ({items.length})
                  </h4>
                  <div className="border rounded-lg overflow-hidden">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50 text-[10px] uppercase font-bold text-slate-600 border-b select-none">
                        <tr>
                          <th className="p-2.5">Item Description</th>
                          <th className="p-2.5 text-center w-20">Quantity</th>
                          <th className="p-2.5 text-right w-32">Unit Price (KES)</th>
                          <th className="p-2.5 text-right w-36">Sub-Total (KES)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-medium">
                        {items.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="p-4 text-center text-slate-400 italic">No items attached to this requisition.</td>
                          </tr>
                        ) : (
                          items.map((item, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/50">
                              <td className="p-2.5 font-bold text-slate-800">{item.description}</td>
                              <td className="p-2.5 text-center font-bold text-slate-600">{item.quantity}</td>
                              <td className="p-2.5 text-right font-mono text-slate-600">{item.unitCost.toLocaleString()}</td>
                              <td className="p-2.5 text-right font-mono font-bold text-slate-900">{(item.quantity * item.unitCost).toLocaleString()}</td>
                            </tr>
                          ))
                        )}
                        <tr className="bg-slate-50 font-extrabold border-t-2 border-slate-200">
                          <td colSpan={3} className="p-3 text-right uppercase text-[10px] tracking-wide text-slate-600">Requisition Net Total:</td>
                          <td className="p-3 text-right font-mono text-slate-900 text-sm">KES {req.totalCost.toLocaleString()}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Approval Audited History */}
                <div className="space-y-2">
                  <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    Audited Workflow Approval History
                  </h4>
                  <div className="border rounded-lg bg-slate-50/40 p-4 space-y-3.5 max-h-48 overflow-y-auto">
                    {timeline.length === 0 ? (
                      <p className="text-xs text-slate-400 italic text-center py-2">No formal approval stages recorded yet. Requisition is newly spawned.</p>
                    ) : (
                      timeline.map((step) => (
                        <div key={step.id} className="text-xs border-b border-slate-200/60 pb-3 last:border-0 last:pb-0 space-y-1">
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-slate-800 flex items-center gap-1.5">
                              <span className={`w-2 h-2 rounded-full ${step.status === "Approved" ? "bg-emerald-500" : "bg-rose-500"}`} />
                              {step.approverRole} — {step.approverName}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full font-black text-[9px] uppercase tracking-wider ${
                              step.status === "Approved" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                            }`}>
                              {step.status}
                            </span>
                          </div>
                          <p className="text-slate-600 italic pl-3.5 font-medium">&ldquo;{step.comments || "No comments written"}&rdquo;</p>
                          <div className="text-[10px] text-slate-400 pl-3.5 flex justify-between">
                            <span>Step reference ID: {step.id}</span>
                            <span>Date signed: {formatDate(step.date)}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Live Decision Controls */}
                {req.status === "Pending approval" && (
                  <div className="bg-indigo-50/50 p-4 border border-indigo-200 rounded-lg space-y-3">
                    <div className="flex justify-between items-center">
                      <div>
                        <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-900">
                          🛡️ Interactive Stage Authorization Console
                        </h4>
                        <p className="text-[10px] text-slate-500">
                          Sign off or reject this requisition based on your role ({role}) and the current stage ({req.currentApprovalStage}).
                        </p>
                      </div>
                      <span className="text-[10px] bg-indigo-100 text-indigo-950 font-black px-2 py-0.5 rounded-md uppercase">
                        {req.currentApprovalStage} Stage
                      </span>
                    </div>

                    {isEligible ? (
                      <div className="space-y-3">
                        <textarea
                          placeholder="Type approval comments or specific instructions..."
                          value={approvalComments}
                          onChange={(e) => setApprovalComments(e.target.value)}
                          className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none placeholder:text-slate-400"
                          rows={2}
                        />
                        <div className="flex gap-2 justify-end">
                          <button
                            type="button"
                            onClick={() => handleApproveStage("Rejected", req)}
                            className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] py-2 px-4 rounded-lg flex items-center gap-1 shadow-2xs cursor-pointer transition-all"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject & Terminate</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleApproveStage("Approved", req)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] py-2 px-5 rounded-lg flex items-center gap-1 shadow-2xs cursor-pointer transition-all animate-pulse"
                          >
                            <CheckCircle className="w-3.5 h-3.5" />
                            <span>Approve & Advance</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-[10px] text-slate-500 italic bg-white p-3 border border-slate-200 rounded-lg">
                        🔒 Stage authority lock: Your current simulated role ({role}) does not hold authority to authorize this purchase stage [{req.currentApprovalStage}]. Test this workflow by switching roles in the top-right settings.
                      </p>
                    )}
                  </div>
                )}

              </div>

              {/* Window Footer */}
              <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex justify-between items-center shrink-0">
                <span className="text-[9.5px] font-mono text-slate-400">
                  EASTPORT-REQUISITION-INSPECTOR-V1.4
                </span>
                <button
                  type="button"
                  onClick={() => setInspectedReq(null)}
                  className="bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs py-1.5 px-4 rounded-lg shadow-2xs transition-all"
                >
                  Close Inspector
                </button>
              </div>

            </div>
          </div>
        );
      })()}

      {/* LOCAL PURCHASE ORDER DETAILED INSPECTOR DIALOG MODAL */}
      {selectedLpo && (() => {
        const lpo = selectedLpo;
        const items = purchaseOrderItems.filter((item) => item.purchaseOrderId === lpo.id);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
            <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh] animate-scaleUp">
              
              {/* Modal Window Header with back and controls */}
              <div className="bg-slate-800 text-white px-4 py-3 flex items-center justify-between select-none shrink-0">
                <div className="flex items-center gap-2">
                  <span className="flex gap-1.5 items-center">
                    <span className="w-3 h-3 rounded-full bg-rose-500 hover:bg-rose-600 cursor-pointer block" onClick={() => setSelectedLpo(null)} title="Back" />
                    <span className="w-3 h-3 rounded-full bg-amber-500 cursor-not-allowed block" title="Minimize" />
                    <span className="w-3 h-3 rounded-full bg-emerald-500 cursor-not-allowed block" title="Maximize" />
                  </span>
                  <div className="h-4 w-px bg-slate-600 mx-1" />
                  <FileText className="w-4 h-4 text-emerald-400" />
                  <span className="font-mono text-[11px] font-black uppercase tracking-wider text-slate-200">
                    LPO INSPECTOR DIALOG - {lpo.id}
                  </span>
                </div>
                
                {/* Back / Close button */}
                <button
                  onClick={() => setSelectedLpo(null)}
                  className="text-slate-400 hover:text-white flex items-center gap-1 font-bold text-xs uppercase tracking-wider transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Registry</span>
                </button>
              </div>

              {/* Printable Area / Scrollable View */}
              <div className="p-6 md:p-8 overflow-y-auto space-y-6 bg-slate-50/50">
                
                {/* Action Row */}
                <div className="flex justify-between items-center bg-white p-3 border rounded-xl gap-2 shadow-2xs">
                  <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    Standard legal document ready for dispatch or download.
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => downloadLpoAsHtml(lpo)}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold py-1.5 px-3.5 rounded-lg flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download HTML</span>
                    </button>
                    {lpo.status === "Approved" && role !== "System Auditor" && (
                      <button
                        onClick={() => {
                          handleSimulateEmail(lpo);
                        }}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold py-1.5 px-3.5 rounded-lg flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Dispatch Email</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Printable Local Purchase Order Sheet */}
                <div className="border border-slate-350 p-6 md:p-8 rounded-xl bg-white space-y-6 relative block shadow-sm w-full overflow-hidden text-xs">
                  
                  {/* Stamp & Signature Placeholder */}
                  <div className="absolute top-20 right-12 border-2 border-dashed border-slate-300 px-3 py-2 font-bold text-slate-500 text-center select-none rounded bg-slate-50/80 uppercase tracking-wider text-[9px] z-10">
                    Stamp & Signature
                  </div>

                  {/* Watermark Logo Icon Container (30% opacity) */}
                  <div className="absolute inset-0 flex items-center justify-center opacity-30 pointer-events-none select-none z-0">
                    <Award className="w-72 h-72 text-slate-900" />
                  </div>

                  {/* Institution and LPO Title */}
                  <div className="flex justify-between items-start relative z-10 border-b pb-4">
                    <div className="space-y-1">
                      <span className="text-sm font-extrabold text-slate-900 tracking-tight block">
                        {(profile.name || "EASTPORT INTERNATIONAL COLLEGE").toUpperCase()}
                      </span>
                      <p className="text-[10px] text-slate-500 leading-normal">
                        Chai Plaza 2nd Floor, Kenyatta Street, P.O. Box 2112 - 20200, Kericho Town CBD, Kenya <br />
                        Tel: +254 757 478 077 / +254 787 185 959 | Email: eastportinternationalcollege@gmail.com
                      </p>
                    </div>
                    <div className="text-right space-y-1">
                      <span className="text-base font-black text-indigo-900 block tracking-tight">
                        LOCAL PURCHASE ORDER
                      </span>
                      <span className="text-[10px] font-mono text-slate-500 block">REF NO: {lpo.id}</span>
                      <span className="text-[9px] text-slate-400 block">Date Issued: {lpo.orderDate}</span>
                    </div>
                  </div>

                  {/* Vendor & Logistics Grid */}
                  <div className="grid grid-cols-2 gap-4 border-b py-3 text-[10px] relative z-10">
                    <div>
                      <span className="font-bold text-slate-400 block uppercase tracking-wide text-[8px]">
                        SUPPLIER MERCHANT:
                      </span>
                      <strong className="text-slate-800 text-xs block mt-0.5">{lpo.supplierName}</strong>
                      <p className="text-slate-500 leading-normal mt-0.5">
                        Approved Merchant Network Partner <br />
                        Vendor ID: {lpo.supplierId}
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="font-bold text-slate-400 block uppercase tracking-wide text-[8px]">
                        SHIPPING LOGISTICS:
                      </span>
                      <p className="text-slate-700 mt-1 leading-normal">
                        Required Delivery: <strong>{lpo.deliveryDueDate}</strong> <br />
                        Destination: Main Campus Stores, Block B
                      </p>
                    </div>
                  </div>

                  {/* Items list */}
                  <div className="space-y-2 relative z-10">
                    <span className="font-bold text-slate-400 block uppercase tracking-wide text-[8px]">
                      MATERIAL COMMITTED ITEMS & COSTS:
                    </span>
                    <table className="w-full text-left border text-[10px] bg-white rounded-lg overflow-hidden">
                      <thead>
                        <tr className="bg-slate-100 border-b text-slate-650 font-bold uppercase text-[8.5px]">
                          <th className="p-2 border-r text-center w-12">No</th>
                          <th className="p-2 border-r">Material Details</th>
                          <th className="p-2 text-center border-r w-16">Qty</th>
                          <th className="p-2 text-right border-r w-24">Unit Cost</th>
                          <th className="p-2 text-right w-24">Total Cost</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((item, idx) => (
                          <tr key={item.id} className="border-b">
                            <td className="p-2 text-center border-r text-slate-400">{idx + 1}</td>
                            <td className="p-2 border-r font-medium text-slate-800">{item.description}</td>
                            <td className="p-2 text-center border-r text-slate-600 font-mono">{item.quantity}</td>
                            <td className="p-2 text-right border-r text-slate-600 font-mono">
                              KES {item.unitPrice.toLocaleString()}
                            </td>
                            <td className="p-2 text-right font-mono text-slate-900 font-bold">
                              KES {item.totalPrice.toLocaleString()}
                            </td>
                          </tr>
                        ))}
                        <tr className="bg-slate-50 font-bold border-t">
                          <td colSpan={4} className="p-2 text-right border-r uppercase tracking-wide text-[8.5px]">
                            Consolidated LPO Amount:
                          </td>
                          <td className="p-2 text-right text-indigo-900 font-black text-[11px] font-mono">
                            KES {lpo.totalAmount.toLocaleString()}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Conditions & Signatures */}
                  <div className="text-[9px] font-sans text-slate-500 space-y-1 relative z-10 border-t pt-3">
                    <span className="text-[9.5px] font-bold text-slate-700 block uppercase">
                      TERMS & INSTRUCTIONS DECLARATIONS:
                    </span>
                    <div className="bg-slate-50 p-2 rounded leading-relaxed italic border">
                      {lpo.termsAndConditions ||
                        "This Local purchase order represents a legally binding offer subject to immediate TVETA & internal financial audit. All billing notes must detail the assigned requisition code, matching delivery note counts and high-compliance invoice rates. Disbursed liabilities undergo full-accrual trial audits prior to subsequent cash release."}
                    </div>
                  </div>

                  <div className="pt-4 grid grid-cols-2 text-center text-[10px] font-sans text-slate-600 relative z-10">
                    <div className="flex flex-col items-center">
                      <div className="border-b border-slate-300 w-36 h-6 flex items-end justify-center pb-0.5">
                        <span className="font-serif italic text-xs text-slate-500">SHARON BOWEN</span>
                      </div>
                      <span className="text-[8px] uppercase tracking-wide text-slate-400 font-black mt-1">
                        FINANCE OFFICER
                      </span>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="border-b border-slate-300 w-36 h-6 flex items-end justify-center pb-0.5">
                        <span className="font-serif italic text-xs text-slate-500 text-center">M.K.BENJAMIN</span>
                      </div>
                      <span className="text-[8px] uppercase tracking-wide text-slate-400 font-black mt-1">
                        PRINCIPAL SIGNATORY
                      </span>
                    </div>
                  </div>

                </div>

              </div>

              {/* Window Footer with Action */}
              <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex justify-between items-center shrink-0">
                <span className="text-[9px] font-mono text-slate-400">
                  EASTPORT-LPO-MODAL-V2.0
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedLpo(null)}
                  className="bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs py-1.5 px-4 rounded-lg shadow-2xs transition-all flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to List</span>
                </button>
              </div>

            </div>
          </div>
        );
      })()}
    </div>
  );
}
