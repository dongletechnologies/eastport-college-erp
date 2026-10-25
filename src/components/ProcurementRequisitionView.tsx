import React, { useState } from "react";
import { EastportCollegeDatabase } from "../db";
import { formatDate } from "../lib/dateUtils";
import { getSchoolLogoSvgRaw } from "../lib/logoPresets";
import { getNextLPONumber, generateLPONumber } from "../utils/idFormatter";
import { generateOfficialLPOPDF } from "../lib/generateLPOPDF";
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
  Mail,
  Lock,
  Search
} from "lucide-react";

interface RequisitionViewProps {
  role: string;
  onLog: (action: string, details: string) => void;
}

export default function ProcurementRequisitionView({ role, onLog }: RequisitionViewProps) {
  // Load data from DB
  const [requisitions, setRequisitions] = useState<ProcurementRequisition[]>(() =>
    EastportCollegeDatabase.get<ProcurementRequisition[]>("procurement_requisitions") || []
  );
  const [requisitionItems, setRequisitionItems] = useState<ProcurementRequisitionItem[]>(() =>
    EastportCollegeDatabase.get<ProcurementRequisitionItem[]>("procurement_requisition_items") || []
  );
  const [approvals, setApprovals] = useState<ProcurementApproval[]>(() =>
    EastportCollegeDatabase.get<ProcurementApproval[]>("procurement_approvals") || []
  );
  const [quotations, setQuotations] = useState<SupplierQuotation[]>(() =>
    EastportCollegeDatabase.get<SupplierQuotation[]>("supplier_quotations") || []
  );
  const [quotationItems, setQuotationItems] = useState<QuotationItem[]>(() =>
    EastportCollegeDatabase.get<QuotationItem[]>("quotation_items") || []
  );
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>(() =>
    EastportCollegeDatabase.get<PurchaseOrder[]>("purchase_orders") || []
  );
  const [purchaseOrderItems, setPurchaseOrderItems] = useState<PurchaseOrderItem[]>(() =>
    EastportCollegeDatabase.get<PurchaseOrderItem[]>("purchase_order_items") || []
  );
  const [budgetLines, setBudgetLines] = useState<ProcurementBudgetLine[]>(() =>
    EastportCollegeDatabase.get<ProcurementBudgetLine[]>("procurement_budget_lines") || []
  );
  const [budgets, setBudgets] = useState<ProcurementBudget[]>(() =>
    EastportCollegeDatabase.get<ProcurementBudget[]>("procurement_budgets") || []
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
  
  // Direct & Requisition-backed LPO Generation State
  const [showCreateLpoModal, setShowCreateLpoModal] = useState<boolean>(false);
  const [lpoEditingId, setLpoEditingId] = useState<string | null>(null);
  const [lpoSupplierName, setLpoSupplierName] = useState<string>("Crown Laboratory Supplies Ltd");
  const [lpoSupplierPin, setLpoSupplierPin] = useState<string>("P051283741X");
  const [lpoSupplierPhone, setLpoSupplierPhone] = useState<string>("+254 722 112 233");
  const [lpoSupplierEmail, setLpoSupplierEmail] = useState<string>("sales@crownlabsupplies.co.ke");
  const [lpoDeliveryDueDate, setLpoDeliveryDueDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split("T")[0];
  });
  const [lpoDeliveryLocation, setLpoDeliveryLocation] = useState<string>("Eastport Main Academic Stores & Central Inventory (Kericho CBD)");
  const [lpoVatTreatment, setLpoVatTreatment] = useState<"Standard 16%" | "Zero Rated 0%" | "Exempt / Non-Taxable">("Standard 16%");
  const [lpoLinkedRequisitionId, setLpoLinkedRequisitionId] = useState<string>("");
  const [lpoPaymentTerms, setLpoPaymentTerms] = useState<string>("Payment within 30 Days Net upon Inspection and Goods Received Note (GRN) verification.");
  const [lpoItems, setLpoItems] = useState<Array<{ id: string; description: string; unitOfMeasure: string; quantity: number; unitPrice: number; isTaxable: boolean }>>([
    { id: "1", description: "Standard Campus Laboratory & Science Reagents", unitOfMeasure: "Units", quantity: 10, unitPrice: 2500, isTaxable: true }
  ]);
  const [lpoSearchQuery, setLpoSearchQuery] = useState<string>("");
  const [lpoStatusFilter, setLpoStatusFilter] = useState<string>("ALL");
  const profile = EastportCollegeDatabase.get<any>("profile") || {};

  const handleDownloadLpoPdf = async (lpo: PurchaseOrder) => {
    try {
      const items = purchaseOrderItems.filter((item) => item.purchaseOrderId === lpo.id);
      await generateOfficialLPOPDF({
        lpo,
        items,
        profile,
        saveAtEnd: true
      });
      onLog("Downloaded LPO PDF", `Generated and downloaded official LPO document [${lpo.id}] for ${lpo.supplierName}`);
    } catch (err) {
      console.error("Error generating LPO PDF:", err);
      alert("An error occurred while generating the LPO PDF document.");
    }
  };

  const openLpoInNewWindow = (lpo: PurchaseOrder) => {
    handleDownloadLpoPdf(lpo);
  };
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
    EastportCollegeDatabase.save("procurement_requisitions", updated);
    setRequisitions(updated);
  };

  const syncRequisitionItems = (updated: ProcurementRequisitionItem[]) => {
    EastportCollegeDatabase.save("procurement_requisition_items", updated);
    setRequisitionItems(updated);
  };

  const syncApprovals = (updated: ProcurementApproval[]) => {
    EastportCollegeDatabase.save("procurement_approvals", updated);
    setApprovals(updated);
  };

  const syncQuotations = (updated: SupplierQuotation[]) => {
    EastportCollegeDatabase.save("supplier_quotations", updated);
    setQuotations(updated);
  };

  const syncPurchaseOrders = (updated: PurchaseOrder[]) => {
    EastportCollegeDatabase.save("purchase_orders", updated);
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
        EastportCollegeDatabase.save("procurement_budget_lines", updatedLines);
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
        EastportCollegeDatabase.save("procurement_budgets", updatedBudgets);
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
    EastportCollegeDatabase.save("quotation_items", updatedQuoteItems);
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

    // 2. Generate sequential LPO number
    const nextLpoNo = getNextLPONumber(purchaseOrders, 2026);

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
    EastportCollegeDatabase.save("purchase_order_items", updatedLpoItems);
    setPurchaseOrderItems(updatedLpoItems);

    onLog("LPO Issued", `Selected quotation ${q.id} and generated Local Purchase Order ${nextLpoNo}`);
    alert(`Quotation Awarded! System automatically generated Local Purchase Order (${nextLpoNo}) for supplier [${q.supplierName}] totaling KES ${q.totalAmount.toLocaleString()}`);
  };

  // Preset verified institutional suppliers
  const VERIFIED_SUPPLIERS = [
    { name: "Crown Laboratory Supplies Ltd", pin: "P051283741X", phone: "+254 722 112 233", email: "sales@crownlabsupplies.co.ke" },
    { name: "Apex Educational Publishers & Stationers", pin: "P051938472M", phone: "+254 733 445 566", email: "orders@apexpublishers.co.ke" },
    { name: "Kipchimchim Fresh Food Wholesale & Catering", pin: "P051493820L", phone: "+254 720 998 877", email: "supply@kipchimchimfoods.co.ke" },
    { name: "TechnoByte ICT Solutions & Network Hardware Ltd", pin: "P051839201Z", phone: "+254 711 334 455", email: "info@technobyte.co.ke" },
    { name: "Kericho Medical & Hospital Care Supplies", pin: "P051748293Y", phone: "+254 700 667 788", email: "tenders@kerichomed.co.ke" },
    { name: "Kericho Power & Industrial Hardware Ltd", pin: "P051638291K", phone: "+254 722 889 900", email: "sales@kerichohardware.co.ke" }
  ];

  // Initialize LPO creation from an approved Requisition
  const handleInitLpoFromRequisition = (req: ProcurementRequisition) => {
    const items = requisitionItems.filter(ri => ri.requisitionId === req.id);
    setLpoLinkedRequisitionId(req.id);
    setLpoEditingId(null);
    if (items.length > 0) {
      setLpoItems(items.map((it, idx) => ({
        id: String(idx + 1),
        description: it.description,
        unitOfMeasure: "Units",
        quantity: it.quantity,
        unitPrice: it.unitCost,
        isTaxable: true
      })));
    } else {
      setLpoItems([{ id: "1", description: req.title, unitOfMeasure: "Lot", quantity: 1, unitPrice: req.totalCost, isTaxable: true }]);
    }
    setShowCreateLpoModal(true);
    setActiveSubTab("lpos");
  };

  // Add Item to LPO Modal
  const handleAddLpoItem = () => {
    setLpoItems(prev => [
      ...prev,
      { id: String(Date.now()), description: "", unitOfMeasure: "Units", quantity: 1, unitPrice: 0, isTaxable: true }
    ]);
  };

  // Remove Item from LPO Modal
  const handleRemoveLpoItem = (id: string) => {
    if (lpoItems.length <= 1) {
      alert("An LPO must contain at least one line item.");
      return;
    }
    setLpoItems(prev => prev.filter(it => it.id !== id));
  };

  // Update Item in LPO Modal
  const handleUpdateLpoItem = (id: string, field: string, value: any) => {
    setLpoItems(prev => prev.map(it => it.id === id ? { ...it, [field]: value } : it));
  };

  // Save Direct or Requisition-Backed LPO
  const handleSaveDirectLpo = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!lpoSupplierName.trim()) {
      alert("Please select or enter the supplier partner name.");
      return;
    }
    const validItems = lpoItems.filter(it => it.description.trim() && it.quantity > 0 && it.unitPrice >= 0);
    if (validItems.length === 0) {
      alert("Please enter at least one valid line item with description, quantity, and unit price.");
      return;
    }

    // Calculate totals
    const taxableSubtotal = validItems.filter(it => it.isTaxable).reduce((sum, it) => sum + (it.quantity * it.unitPrice), 0);
    const nonTaxableSubtotal = validItems.filter(it => !it.isTaxable).reduce((sum, it) => sum + (it.quantity * it.unitPrice), 0);
    const vatRate = lpoVatTreatment === "Standard 16%" ? 0.16 : 0;
    const vatAmount = Math.round(taxableSubtotal * vatRate);
    const totalGross = taxableSubtotal + nonTaxableSubtotal + vatAmount;

    const nextLpoNo = lpoEditingId || getNextLPONumber(purchaseOrders, 2026);
    const today = new Date().toISOString().split("T")[0];

    const newLpo: PurchaseOrder = {
      id: nextLpoNo,
      requisitionId: lpoLinkedRequisitionId || "DIR-PROC",
      supplierId: "SUP-" + lpoSupplierName.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8),
      supplierName: lpoSupplierName.trim(),
      orderDate: today,
      deliveryDueDate: lpoDeliveryDueDate || today,
      totalAmount: totalGross,
      vatTreatment: lpoVatTreatment,
      taxableAmount: taxableSubtotal,
      vatAmount: vatAmount,
      isVatInclusive: true,
      status: "Approved",
      termsAndConditions: lpoPaymentTerms + " | Delivery Location: " + lpoDeliveryLocation
    };

    const newLpoItems: PurchaseOrderItem[] = validItems.map((item, idx) => ({
      id: "POI-" + nextLpoNo + "-" + (idx + 1),
      purchaseOrderId: nextLpoNo,
      description: item.description.trim(),
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      totalPrice: item.quantity * item.unitPrice,
      vatRate: item.isTaxable ? (lpoVatTreatment === "Standard 16%" ? 16 : 0) : 0,
      isTaxable: item.isTaxable
    }));

    let updatedLpos: PurchaseOrder[];
    let updatedLpoItems: PurchaseOrderItem[];

    if (lpoEditingId) {
      updatedLpos = purchaseOrders.map(p => p.id === lpoEditingId ? newLpo : p);
      updatedLpoItems = [
        ...purchaseOrderItems.filter(poi => poi.purchaseOrderId !== lpoEditingId),
        ...newLpoItems
      ];
    } else {
      updatedLpos = [newLpo, ...purchaseOrders];
      updatedLpoItems = [...purchaseOrderItems, ...newLpoItems];
    }

    syncPurchaseOrders(updatedLpos);
    EastportCollegeDatabase.save("purchase_order_items", updatedLpoItems);
    setPurchaseOrderItems(updatedLpoItems);

    onLog("LPO Created", "Generated Official Local Purchase Order (" + nextLpoNo + ") for supplier [" + lpoSupplierName + "] totaling KES " + totalGross.toLocaleString());
    setShowCreateLpoModal(false);
    setSelectedLpo(newLpo);
    alert("Success! Official Local Purchase Order (" + nextLpoNo + ") generated for [" + lpoSupplierName + "] totaling KES " + totalGross.toLocaleString() + ".");
  };

  const handleSimulateEmail = (lpo: PurchaseOrder) => {
    alert(`LPO Transmitted! Local Purchase Order (${lpo.id}) successfully dispatched to [${lpo.supplierName}] associated office portal.`);
    const updated = purchaseOrders.map((p) => (p.id === lpo.id ? { ...p, status: "Sent" as const } : p));
    syncPurchaseOrders(updated);
    onLog("LPO Transmitted", `Sent purchase order ${lpo.id} to supplier ${lpo.supplierName}`);
  };

  return (
    <div className="space-y-3.5">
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
        <div className="space-y-3.5">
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
                  <option value="warn">Warn Only</option>
                  <option value="balanced">Balanced 10%</option>
                  <option value="block">Strict Block</option>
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
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High Priority</option>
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
                  <th className="py-2.5 px-3 text-left w-28 min-w-[95px]">Req ID</th>
                  <th className="py-2.5 px-3 text-left w-44 min-w-[140px]">Department</th>
                  <th className="py-2.5 px-3 text-left min-w-[160px]">Title Description</th>
                  <th className="py-2.5 px-3 text-center w-24 min-w-[80px]">Priority</th>
                  <th className="py-2.5 px-3 text-right w-32 min-w-[110px]">Valuation</th>
                  <th className="py-2.5 px-3 text-center w-28 min-w-[95px]">Stage Level</th>
                  <th className="py-2.5 px-3 text-center w-28 min-w-[95px]">Pipeline Status</th>
                  <th className="py-2.5 px-3 text-center w-36 min-w-[120px]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {requisitions.map((req) => (
                  <React.Fragment key={req.id}>
                    <tr className="hover:bg-slate-50/70 border-b">
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-900">{req.id}</td>
                      <td className="py-2.5 px-3 text-slate-600">{req.department}</td>
                      <td className="py-2.5 px-3 font-semibold text-slate-800">{req.title}</td>
                      <td className="py-2.5 px-3 text-center">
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
                      <td className="py-2.5 px-3 text-right font-mono font-extrabold text-slate-900 whitespace-nowrap">
                        KES {req.totalCost.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-center text-slate-500 font-medium">
                        {req.status === "Approved" ? (
                          <span className="text-emerald-700 font-bold">Closed</span>
                        ) : req.status === "Rejected" ? (
                          <span className="text-rose-700 font-bold">Terminated</span>
                        ) : (
                          req.currentApprovalStage
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center">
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
                      <td className="py-2.5 px-3 text-center">
                        <div className="flex gap-1.5 justify-center">
                          <button
                            onClick={() => setInspectedReq(req)}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-[10px] py-1 px-3 rounded shadow-2xs transition-colors cursor-pointer"
                          >
                            Inspect
                          </button>
                          {req.status === "Approved" && (
                            <button
                              type="button"
                              onClick={() => handleInitLpoFromRequisition(req)}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[10px] py-1 px-2.5 rounded shadow-2xs transition-colors flex items-center gap-1 cursor-pointer"
                              title="Generate Official Local Purchase Order (LPO) from this approved requisition"
                            >
                              <FileText className="w-3 h-3" />
                              <span>Generate LPO</span>
                            </button>
                          )}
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
        <div className="space-y-3.5">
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
                            <div className="bg-slate-50 border p-3 rounded text-[10px] text-slate-500 italic block flex items-center gap-1.5">
                              <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>Stage authority lock: Your current simulated role ({role}) does not hold authority to authorize this purchase stage [{req.currentApprovalStage}]. Test this workflow by switching roles in the top-right settings.</span>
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
        <div className="space-y-3.5">
          <div className="bg-white p-4 rounded-xl border">
            <h3 className="text-sm font-bold text-slate-900">Request for Quotation bidding desk</h3>
            <p className="text-[10px] text-slate-500">
              Select any fully approved requisition to register quotes submitted by suppliers, or award bids.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-start">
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
                      <span className="text-xs font-bold text-indigo-900 flex items-center gap-1.5 uppercase">
                        <Search className="w-3.5 h-3.5 text-indigo-600" /> Supplier Bid Comparison Engine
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

      {/* SUB TAB 4: LPO WORKSPACE & GENERATION SUITE */}
      {activeSubTab === "lpos" && (() => {
        const filteredLpos = purchaseOrders.filter((lpo) => {
          const matchQuery =
            !lpoSearchQuery ||
            lpo.id.toLowerCase().includes(lpoSearchQuery.toLowerCase()) ||
            lpo.supplierName.toLowerCase().includes(lpoSearchQuery.toLowerCase()) ||
            (lpo.requisitionId && lpo.requisitionId.toLowerCase().includes(lpoSearchQuery.toLowerCase()));
          const matchStatus = lpoStatusFilter === "ALL" || lpo.status === lpoStatusFilter;
          return matchQuery && matchStatus;
        });

        const totalCommitted = purchaseOrders.reduce((sum, p) => sum + (p.totalAmount || 0), 0);

        return (
          <div className="space-y-4 animate-fadeIn">
            {/* Top Overview & Action Bar */}
            <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 rounded-2xl shadow-sm border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-lg border border-emerald-500/30">
                    <FileText className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-black text-white">
                    Local Purchase Order (LPO) Central Registry &amp; Generator
                  </h3>
                  <span className="bg-emerald-500 text-slate-950 text-[10px] font-black uppercase px-2 py-0.5 rounded-full font-mono">
                    {purchaseOrders.length} Issued
                  </span>
                </div>
                <p className="text-xs text-indigo-200">
                  Generate official institutional purchase orders, calculate 16% VAT, manage vendor commitments, and transmit verified LPO documents.
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right hidden sm:block bg-white/5 px-3 py-1.5 rounded-xl border border-white/10">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Total Committed Value</span>
                  <span className="text-xs font-mono font-black text-emerald-300">KES {totalCommitted.toLocaleString()}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setLpoEditingId(null);
                    setLpoLinkedRequisitionId("");
                    setLpoSupplierName("Crown Laboratory Supplies Ltd");
                    setLpoSupplierPin("P051283741X");
                    setLpoSupplierPhone("+254 722 112 233");
                    setLpoSupplierEmail("sales@crownlabsupplies.co.ke");
                    setLpoItems([
                      { id: "1", description: "Standard Campus Laboratory & Science Reagents", unitOfMeasure: "Units", quantity: 10, unitPrice: 2500, isTaxable: true }
                    ]);
                    setShowCreateLpoModal(true);
                  }}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs px-4 py-2.5 rounded-xl shadow-sm transition-all flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ Generate New LPO</span>
                </button>
              </div>
            </div>

            {/* Search & Filter Bar */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={lpoSearchQuery}
                  onChange={(e) => setLpoSearchQuery(e.target.value)}
                  placeholder="Search LPO registry by LPO # (e.g. LPO-2026), supplier name, or requisition reference..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs font-bold text-slate-900 focus:bg-white focus:border-indigo-600 outline-hidden"
                />
              </div>

              {/* Status Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {["ALL", "Approved", "Sent", "Completed", "Cancelled"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setLpoStatusFilter(st)}
                    className={"px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer " + (
                      lpoStatusFilter === st
                        ? "bg-slate-900 text-white shadow-3xs"
                        : "bg-slate-100 hover:bg-slate-200 text-slate-600"
                    )}
                  >
                    {st === "ALL" ? "All LPOs" : st}
                  </button>
                ))}
              </div>
            </div>

            {/* Active LPOs Registry List Table */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden font-sans">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100/90 text-slate-700 font-black uppercase text-[10px] tracking-wider border-b border-slate-200">
                      <th className="p-3 w-36">LPO Reference</th>
                      <th className="p-3 min-w-[200px]">Supplier Partner / Contractor</th>
                      <th className="p-3 w-28">Issue Date</th>
                      <th className="p-3 w-28">Delivery Due</th>
                      <th className="p-3 w-32">VAT Treatment</th>
                      <th className="p-3 w-36 text-right">Committed Sum</th>
                      <th className="p-3 w-28 text-center">Status</th>
                      <th className="p-3 w-48 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                    {filteredLpos.length > 0 ? (
                      filteredLpos.map((lpo) => {
                        const isSelected = selectedLpo?.id === lpo.id;
                        return (
                          <tr
                            key={lpo.id}
                            className={"hover:bg-slate-50 transition-colors " + (isSelected ? "bg-emerald-50/40" : "")}
                          >
                            <td className="p-3 font-mono font-black text-indigo-900">
                              <span className="bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded text-[11px] shadow-3xs">
                                {lpo.id}
                              </span>
                            </td>
                            <td className="p-3 font-bold text-slate-900">
                              {lpo.supplierName}
                              {lpo.requisitionId && lpo.requisitionId !== "DIR-PROC" && (
                                <span className="block text-[10px] text-slate-400 font-mono font-normal">
                                  Ref: {lpo.requisitionId}
                                </span>
                              )}
                            </td>
                            <td className="p-3 text-slate-600 font-mono text-[11px]">{lpo.orderDate}</td>
                            <td className="p-3 text-slate-600 font-mono text-[11px]">{lpo.deliveryDueDate}</td>
                            <td className="p-3 text-slate-600 text-[11px]">
                              <span className="bg-slate-100 px-2 py-0.5 rounded text-[10px] font-semibold border border-slate-200">
                                {lpo.vatTreatment || "Standard 16%"}
                              </span>
                            </td>
                            <td className="p-3 text-right font-mono font-black text-slate-900">
                              KES {lpo.totalAmount.toLocaleString()}
                            </td>
                            <td className="p-3 text-center">
                              <span
                                className={"text-[9px] font-black uppercase px-2.5 py-0.5 rounded-full inline-block border " + (
                                  lpo.status === "Completed"
                                    ? "bg-emerald-100 text-emerald-900 border-emerald-300"
                                    : lpo.status === "Sent"
                                    ? "bg-blue-100 text-blue-900 border-blue-300"
                                    : lpo.status === "Cancelled"
                                    ? "bg-rose-100 text-rose-900 border-rose-300"
                                    : "bg-amber-100 text-amber-900 border-amber-300"
                                )}
                              >
                                {lpo.status}
                              </span>
                            </td>
                            <td className="p-3 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setSelectedLpo(lpo)}
                                  className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded font-bold text-[10px] inline-flex items-center gap-1 transition-all cursor-pointer"
                                  title="Inspect Official LPO Dialog"
                                >
                                  <Eye className="w-3 h-3" /> View
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDownloadLpoPdf(lpo)}
                                  className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded font-bold text-[10px] inline-flex items-center gap-1 transition-all cursor-pointer"
                                  title="Download Official PDF Document"
                                >
                                  <Download className="w-3 h-3 text-emerald-600" />
                                  <span>PDF</span>
                                </button>
                                {lpo.status === "Approved" && role !== "System Auditor" && (
                                  <button
                                    type="button"
                                    onClick={() => handleSimulateEmail(lpo)}
                                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold text-[10px] inline-flex items-center gap-1 transition-all cursor-pointer"
                                    title="Transmit LPO to Vendor"
                                  >
                                    <Send className="w-3 h-3" /> Dispatch
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={8} className="p-8 text-center text-slate-400">
                          No Local Purchase Orders found matching the active filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      })()}
      {/* ========================================================================= */}
      {/* DIRECT & REQUISITION-BACKED LPO CREATION & EDIT MODAL */}
      {/* ========================================================================= */}
      {showCreateLpoModal && (() => {
        const taxableSubtotal = lpoItems.filter(it => it.isTaxable).reduce((sum, it) => sum + (it.quantity * it.unitPrice), 0);
        const nonTaxableSubtotal = lpoItems.filter(it => !it.isTaxable).reduce((sum, it) => sum + (it.quantity * it.unitPrice), 0);
        const vatRate = lpoVatTreatment === "Standard 16%" ? 0.16 : 0;
        const vatAmount = Math.round(taxableSubtotal * vatRate);
        const totalGross = taxableSubtotal + nonTaxableSubtotal + vatAmount;

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-fadeIn">
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden flex flex-col max-h-[92vh] animate-scaleUp">
              {/* Modal Header */}
              <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-4 sm:p-5 flex items-center justify-between border-b border-slate-800 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-white">
                      {lpoEditingId ? ("Edit Local Purchase Order (" + lpoEditingId + ")") : "Generate Official Local Purchase Order (LPO)"}
                    </h3>
                    <p className="text-[11px] text-indigo-200">
                      Eastport International Training College • TVETA/REG/COLLEGE/00341 • Kericho CBD
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreateLpoModal(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body */}
              <form onSubmit={handleSaveDirectLpo} className="p-4 sm:p-6 overflow-y-auto space-y-5 text-xs font-sans">
                {/* Supplier Selection Row */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-extrabold text-slate-900 uppercase text-[11px] tracking-wider flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-indigo-600" />
                      Supplier / Contractor Details
                    </h4>
                    <span className="text-[10px] text-slate-500 font-medium">Select verified vendor or type custom</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-slate-700 font-bold mb-1">Supplier / Company Name *</label>
                      <input
                        type="text"
                        required
                        value={lpoSupplierName}
                        onChange={(e) => setLpoSupplierName(e.target.value)}
                        placeholder="e.g. Crown Laboratory Supplies Ltd"
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs font-bold text-slate-900 focus:border-indigo-600 outline-hidden"
                      />
                      {/* Quick preset buttons */}
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {VERIFIED_SUPPLIERS.map((s, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setLpoSupplierName(s.name);
                              setLpoSupplierPin(s.pin);
                              setLpoSupplierPhone(s.phone);
                              setLpoSupplierEmail(s.email);
                            }}
                            className="text-[9px] bg-indigo-50 hover:bg-indigo-100 text-indigo-800 font-semibold px-2 py-0.5 rounded border border-indigo-200"
                          >
                            {s.name.split(" ")[0]}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">KRA PIN Number</label>
                      <input
                        type="text"
                        value={lpoSupplierPin}
                        onChange={(e) => setLpoSupplierPin(e.target.value)}
                        placeholder="e.g. P051283741X"
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs font-mono font-bold text-slate-900 focus:border-indigo-600 outline-hidden"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Phone / Mobile Contact</label>
                      <input
                        type="text"
                        value={lpoSupplierPhone}
                        onChange={(e) => setLpoSupplierPhone(e.target.value)}
                        placeholder="e.g. +254 722 112 233"
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs font-bold text-slate-900 focus:border-indigo-600 outline-hidden"
                      />
                    </div>
                  </div>
                </div>

                {/* Delivery & Tax Specifications */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Expected Delivery Date *</label>
                    <input
                      type="date"
                      required
                      value={lpoDeliveryDueDate}
                      onChange={(e) => setLpoDeliveryDueDate(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs font-bold text-slate-900 focus:border-indigo-600 outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">VAT Treatment</label>
                    <select
                      value={lpoVatTreatment}
                      onChange={(e) => setLpoVatTreatment(e.target.value as any)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs font-bold text-slate-900 focus:border-indigo-600 outline-hidden"
                    >
                      <option value="Standard 16%">Standard 16% (VAT Taxable)</option>
                      <option value="Zero Rated 0%">Zero Rated 0%</option>
                      <option value="Exempt / Non-Taxable">Exempt / Non-Taxable</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Delivery Destination</label>
                    <input
                      type="text"
                      value={lpoDeliveryLocation}
                      onChange={(e) => setLpoDeliveryLocation(e.target.value)}
                      placeholder="e.g. Main Stores (Kericho CBD)"
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs font-bold text-slate-900 focus:border-indigo-600 outline-hidden"
                    />
                  </div>
                </div>

                {/* Line Items Dynamic Table */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-extrabold text-slate-900 uppercase text-[11px] tracking-wider">
                      Itemized Order Schedule ({lpoItems.length} Lines)
                    </h4>
                    <button
                      type="button"
                      onClick={handleAddLpoItem}
                      className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-3 py-1 rounded-lg flex items-center gap-1 shadow-3xs cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Item</span>
                    </button>
                  </div>

                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-100 text-slate-700 font-black uppercase text-[10px] tracking-wider border-b border-slate-200">
                          <th className="p-2.5 w-12 text-center">#</th>
                          <th className="p-2.5 min-w-[220px]">Item Description</th>
                          <th className="p-2.5 w-24">Unit</th>
                          <th className="p-2.5 w-20 text-center">Qty</th>
                          <th className="p-2.5 w-28 text-right">Unit Price (KES)</th>
                          <th className="p-2.5 w-20 text-center">16% VAT</th>
                          <th className="p-2.5 w-32 text-right">Subtotal</th>
                          <th className="p-2.5 w-12 text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {lpoItems.map((item, idx) => {
                          const itemSubtotal = item.quantity * item.unitPrice;
                          return (
                            <tr key={item.id} className="hover:bg-slate-50">
                              <td className="p-2 text-center font-mono text-slate-400 font-bold">{idx + 1}</td>
                              <td className="p-2">
                                <input
                                  type="text"
                                  required
                                  value={item.description}
                                  onChange={(e) => handleUpdateLpoItem(item.id, "description", e.target.value)}
                                  placeholder="Item name & specifications..."
                                  className="w-full bg-white border border-slate-200 rounded p-1.5 text-xs font-semibold focus:border-indigo-600 outline-hidden"
                                />
                              </td>
                              <td className="p-2">
                                <input
                                  type="text"
                                  value={item.unitOfMeasure}
                                  onChange={(e) => handleUpdateLpoItem(item.id, "unitOfMeasure", e.target.value)}
                                  placeholder="e.g. Pcs, Reams"
                                  className="w-full bg-white border border-slate-200 rounded p-1.5 text-xs focus:border-indigo-600 outline-hidden"
                                />
                              </td>
                              <td className="p-2 text-center">
                                <input
                                  type="number"
                                  min="1"
                                  required
                                  value={item.quantity}
                                  onChange={(e) => handleUpdateLpoItem(item.id, "quantity", parseInt(e.target.value) || 1)}
                                  className="w-full bg-white border border-slate-200 rounded p-1.5 text-xs text-center font-bold focus:border-indigo-600 outline-hidden"
                                />
                              </td>
                              <td className="p-2 text-right">
                                <input
                                  type="number"
                                  min="0"
                                  required
                                  value={item.unitPrice}
                                  onChange={(e) => handleUpdateLpoItem(item.id, "unitPrice", parseFloat(e.target.value) || 0)}
                                  className="w-full bg-white border border-slate-200 rounded p-1.5 text-xs text-right font-mono font-bold focus:border-indigo-600 outline-hidden"
                                />
                              </td>
                              <td className="p-2 text-center">
                                <input
                                  type="checkbox"
                                  checked={item.isTaxable}
                                  onChange={(e) => handleUpdateLpoItem(item.id, "isTaxable", e.target.checked)}
                                  className="w-4 h-4 rounded text-indigo-600 cursor-pointer"
                                />
                              </td>
                              <td className="p-2 text-right font-mono font-bold text-slate-900">
                                KES {itemSubtotal.toLocaleString()}
                              </td>
                              <td className="p-2 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleRemoveLpoItem(item.id)}
                                  className="text-rose-500 hover:text-rose-700 p-1"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Calculation Summary Card */}
                <div className="bg-slate-900 text-white p-4 rounded-xl flex flex-col sm:flex-row justify-between items-center gap-4">
                  <div className="space-y-1 text-xs text-indigo-200">
                    <div>• <strong>Net Taxable Base:</strong> KES {taxableSubtotal.toLocaleString()}</div>
                    <div>• <strong>16% Value Added Tax (VAT):</strong> KES {vatAmount.toLocaleString()}</div>
                    {nonTaxableSubtotal > 0 && <div>• <strong>Exempt / Zero-Rated Sum:</strong> KES {nonTaxableSubtotal.toLocaleString()}</div>}
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Gross LPO Total Amount</span>
                    <span className="text-lg sm:text-xl font-mono font-black text-emerald-400">
                      KES {totalGross.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Terms & Conditions */}
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Contractual Terms &amp; Special Conditions</label>
                  <textarea
                    rows={2}
                    value={lpoPaymentTerms}
                    onChange={(e) => setLpoPaymentTerms(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:bg-white focus:border-indigo-600 outline-hidden"
                  />
                </div>

                {/* Modal Footer Actions */}
                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setShowCreateLpoModal(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-black shadow-md transition-all flex items-center gap-2 cursor-pointer"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>Generate &amp; Issue Official LPO</span>
                  </button>
                </div>
              </form>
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
              <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5 bg-slate-50/50">
                
                {/* Action Row */}
                <div className="flex justify-between items-center bg-white p-3 border rounded-xl gap-2 shadow-2xs">
                  <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    Standard legal document ready for dispatch or download.
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleDownloadLpoPdf(lpo)}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold py-1.5 px-3.5 rounded-lg flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Official PDF</span>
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
                <div className="border border-slate-350 p-4 sm:p-5 rounded-xl bg-white space-y-3.5 relative block shadow-sm w-full overflow-hidden text-xs">
                  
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
                        {(profile.name || "EASTPORT INTERNATIONAL TRAINING COLLEGE").toUpperCase()}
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
