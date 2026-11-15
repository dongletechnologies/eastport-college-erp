import React, { useState, useEffect } from "react";
import { EastportCollegeDatabase } from "../db";
import { formatDate } from "../lib/dateUtils";
import {
  PurchaseOrder,
  PurchaseOrderItem,
  GoodsReceivedNote,
  GRNItem,
  SupplierInvoice,
  ProcurementPaymentVoucher,
  SchoolExpense,
  SchoolAsset
} from "../types";
import {
  CheckCircle,
  Truck,
  FilePlus,
  DollarSign,
  AlertCircle,
  Clock,
  Printer,
  ChevronRight,
  TrendingDown,
  ShoppingBag,
  BadgeAlert,
  Users,
  ClipboardList,
  Wallet,
  FileText,
  Calendar,
  Search,
  History as HistoryIcon,
  X,
  Building2,
  Lock,
  Receipt,
  CreditCard,
  Check,
  Download
} from "lucide-react";
import {
  generateOfficialGrnPDF,
  generateOfficialPaymentVoucherPDF,
  generateOfficialVendorStatementPDF
} from "../lib/generateProcurementDocsPDF";


interface DeliveryViewProps {
  role: string;
  onLog: (action: string, details: string) => void;
  expenses: SchoolExpense[];
  onUpdateExpenses: (expenses: SchoolExpense[]) => void;
  assets: SchoolAsset[];
  onUpdateAssets: (assets: SchoolAsset[]) => void;
}

export default function ProcurementDeliveryView({
  role,
  onLog,
  expenses,
  onUpdateExpenses,
  assets,
  onUpdateAssets
}: DeliveryViewProps) {
  const canMakePayments = ["Accountant / Bursar", "Super Admin", "School Admin", "Principal", "Principal / Director"].includes(role);
  const canEditInvoices = ["Accountant / Bursar", "Super Admin", "School Admin", "Principal", "Principal / Director"].includes(role);
  const canEditGRNs = ["Store Manager", "Accountant / Bursar", "Super Admin", "School Admin", "Principal", "Principal / Director"].includes(role);

  // Load local state from DB
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>(() =>
    EastportCollegeDatabase.get<PurchaseOrder[]>("purchase_orders") || []
  );
  const [purchaseOrderItems, setPurchaseOrderItems] = useState<PurchaseOrderItem[]>(() =>
    EastportCollegeDatabase.get<PurchaseOrderItem[]>("purchase_order_items") || []
  );
  const [grns, setGrns] = useState<GoodsReceivedNote[]>(() =>
    EastportCollegeDatabase.get<GoodsReceivedNote[]>("goods_received_notes") || []
  );
  const [grnItems, setGrnItems] = useState<GRNItem[]>(() =>
    EastportCollegeDatabase.get<GRNItem[]>("grn_items") || []
  );
  const [supplierInvoices, setSupplierInvoices] = useState<SupplierInvoice[]>(() =>
    EastportCollegeDatabase.get<SupplierInvoice[]>("supplier_invoices") || []
  );
  const [paymentVouchers, setPaymentVouchers] = useState<ProcurementPaymentVoucher[]>(() =>
    EastportCollegeDatabase.get<ProcurementPaymentVoucher[]>("payment_vouchers") || []
  );

  // Automatically inject rich mock data for better viewing if there are very few records
  useEffect(() => {
    const extraInvoices: SupplierInvoice[] = [
      { id: "INV-STATION-882", purchaseOrderId: "LPO-2026-003", grnId: "GRN-2026-003", invoiceDate: "2026-07-02", dueDate: "2026-08-02", totalAmount: 112000, status: "Pending", supplierId: "SUPp-Elite", supplierName: "Elite Stationers Ltd" },
      { id: "INV-CONSTR-702", purchaseOrderId: "LPO-2026-004", grnId: "GRN-2026-004", invoiceDate: "2026-07-05", dueDate: "2026-08-05", totalAmount: 380000, status: "Pending", supplierId: "SUPp-Kericho", supplierName: "Kericho Contractors Ltd" },
      { id: "INV-FOOD-112", purchaseOrderId: "LPO-2026-005", grnId: "GRN-2026-005", invoiceDate: "2026-07-12", dueDate: "2026-08-12", totalAmount: 85000, status: "Paid", supplierId: "SUPp-Kipchumba", supplierName: "Kipchumba Grain Dist." }
    ];
    
    const extraPVs: ProcurementPaymentVoucher[] = [
      { id: "PV-2026-002", invoiceId: "INV-FOOD-112", supplierId: "SUPp-Kipchumba", supplierName: "Kipchumba Grain Dist.", amount: 85000, paymentDate: "2026-07-13", paymentMethod: "M-Pesa", referenceNo: "MP-TX9810294", status: "Paid", approvedBy: "Bursar James" }
    ];

    let updatedInvoices = [...supplierInvoices];
    let updatedPVs = [...paymentVouchers];
    let changed = false;

    extraInvoices.forEach(extra => {
      if (!updatedInvoices.some(inv => inv.id === extra.id)) {
        updatedInvoices.push(extra);
        changed = true;
      }
    });

    extraPVs.forEach(extra => {
      if (!updatedPVs.some(pv => pv.id === extra.id)) {
        updatedPVs.push(extra);
        changed = true;
      }
    });

    if (changed) {
      setSupplierInvoices(updatedInvoices);
      setPaymentVouchers(updatedPVs);
      EastportCollegeDatabase.save("supplier_invoices", updatedInvoices);
      EastportCollegeDatabase.save("payment_vouchers", updatedPVs);
    }
  }, []);

  // UI View tab
  const [activeSubTab, setActiveSubTab] = useState<"grns" | "invoices" | "pvs" | "supplier_ledgers">("grns");
  
  // Recording states
  const [selectedLpo, setSelectedLpo] = useState<PurchaseOrder | null>(null);
  const [damageNotes, setDamageNotes] = useState("");
  const [qualityCheck, setQualityCheck] = useState<"Excellent" | "Good" | "Fair" | "Poor">("Excellent");
  const [grnItemListInput, setGrnItemListInput] = useState<Record<string, { ordered: number; recv: number; damaged: number }>>({});

  // Invoice states
  const [selectedGrn, setSelectedGrn] = useState<GoodsReceivedNote | null>(null);
  const [invoiceNoInput, setInvoiceNoInput] = useState("");
  const [invoiceDueIn, setInvoiceDueIn] = useState<number>(30); // days
  const [invoiceVatTreatment, setInvoiceVatTreatment] = useState<"Standard 16%" | "Zero Rated 0%" | "Exempt / Non-Taxable">("Standard 16%");
  const [invoiceIsVatInclusive, setInvoiceIsVatInclusive] = useState<boolean>(true);
  const [invoiceEtimsNo, setInvoiceEtimsNo] = useState("");

  // PV states
  const [selectedInvoice, setSelectedInvoice] = useState<SupplierInvoice | null>(null);
  const [paymentAmountInput, setPaymentAmountInput] = useState("");
  const [payMethod, setPayMethod] = useState<"Cash" | "Bank" | "Cheque" | "M-Pesa">("Cheque");
  const [payRefNo, setPayRefNo] = useState("");
  const [payAccount, setPayAccount] = useState("CB-OPERATIONS");
  const [payWhtRate, setPayWhtRate] = useState<number>(0); // 0, 2, 3, 5% KRA WHT

  // Ledger state
  const [selectedLedgerSupplierId, setSelectedLedgerSupplierId] = useState("");
  const [vendorSearchTerm, setVendorSearchTerm] = useState("");
  const [vendorHistoryModalSupplierId, setVendorHistoryModalSupplierId] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState<string | null>(null);

  const handleDownloadGrnPdf = async (grn: GoodsReceivedNote) => {
    try {
      setDownloadingPdf(`grn-${grn.id}`);
      const matchedPo = purchaseOrders.find((p) => p.id === grn.purchaseOrderId);
      const matchedItems = grnItems.filter((item) => item.grnId === grn.id);
      const poFallbackItems = purchaseOrderItems.filter((item) => item.purchaseOrderId === grn.purchaseOrderId);
      await generateOfficialGrnPDF({
        grn,
        po: matchedPo,
        items: matchedItems.length > 0 ? matchedItems : poFallbackItems,
        saveAtEnd: true
      });
      onLog("DOWNLOAD_GRN_PDF", `Downloaded official GRN PDF: ${grn.id}`);
    } catch (err) {
      console.error("Failed to generate GRN PDF:", err);
    } finally {
      setDownloadingPdf(null);
    }
  };

  const handleDownloadPvPdf = async (pv: ProcurementPaymentVoucher) => {
    try {
      setDownloadingPdf(`pv-${pv.id}`);
      const matchedInvoice = supplierInvoices.find((inv) => inv.id === pv.invoiceId);
      await generateOfficialPaymentVoucherPDF({
        pv,
        invoice: matchedInvoice,
        saveAtEnd: true
      });
      onLog("DOWNLOAD_PV_PDF", `Downloaded official Payment Voucher PDF: ${pv.id}`);
    } catch (err) {
      console.error("Failed to generate PV PDF:", err);
    } finally {
      setDownloadingPdf(null);
    }
  };

  const handleDownloadVendorStatementPdf = async (
    supplier: {
      id: string;
      name: string;
      contact?: string;
      lposCount: number;
      totalBilled: number;
      totalPaid: number;
      totalOutstanding: number;
    },
    timeline: Array<{
      id: string;
      date: string;
      title: string;
      description: string;
      type: "LPO" | "Invoice" | "Payment";
      amount: number;
      status: string;
    }>
  ) => {
    try {
      setDownloadingPdf(`vendor-${supplier.id}`);
      await generateOfficialVendorStatementPDF({
        supplier,
        timeline,
        saveAtEnd: true
      });
      onLog("DOWNLOAD_VENDOR_STATEMENT_PDF", `Downloaded official Statement PDF for vendor: ${supplier.name}`);
    } catch (err) {
      console.error("Failed to generate Vendor Statement PDF:", err);
    } finally {
      setDownloadingPdf(null);
    }
  };

  // Auto-fill payment amount with outstanding balance when selectedInvoice changes
  useEffect(() => {
    if (selectedInvoice) {
      const remaining = selectedInvoice.totalAmount - (selectedInvoice.paidAmount || 0);
      setPaymentAmountInput(remaining.toString());
    } else {
      setPaymentAmountInput("");
    }
  }, [selectedInvoice]);

  const handleOpenGRNRecord = (lpo: PurchaseOrder) => {
    setSelectedLpo(lpo);
    const relatedItems = purchaseOrderItems.filter((i) => i.purchaseOrderId === lpo.id);
    const initialInput: Record<string, { ordered: number; recv: number; damaged: number }> = {};
    relatedItems.forEach((item) => {
      initialInput[item.id] = {
        ordered: item.quantity,
        recv: item.quantity,
        damaged: 0
      };
    });
    setGrnItemListInput(initialInput);
  };

  const handleSaveGRN = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLpo) return;

    const newGrnNo = "GRN-2026-" + Math.floor(Math.random() * 900 + 100);
    
    // Check if full or partial
    let totalOrdered = 0;
    let totalReceived = 0;
    let hasDamages = false;

    const relatedItems = purchaseOrderItems.filter((i) => i.purchaseOrderId === selectedLpo.id);
    const nextGrnItems: GRNItem[] = relatedItems.map((item) => {
      const inputs = grnItemListInput[item.id] || { ordered: item.quantity, recv: item.quantity, damaged: 0 };
      totalOrdered += inputs.ordered;
      totalReceived += inputs.recv;
      if (inputs.damaged > 0) hasDamages = true;

      // Automatically post stock upgrade to central inventory databases
      try {
        const inventoryStock = EastportCollegeDatabase.get<any[]>("inventory") || [];
        const matchedStock = inventoryStock.find((i) => i.name?.toLowerCase() === item.description.toLowerCase());
        if (matchedStock) {
          matchedStock.quantityLevel = (matchedStock.quantityLevel || 0) + inputs.recv;
          EastportCollegeDatabase.save("inventory", inventoryStock);
        } else {
          // or create a generic ledger inventory item
          const newInvItem = {
            id: "INV-" + Math.floor(Math.random() * 90000),
            name: item.description,
            category: "Procurement stock",
            quantityLevel: inputs.recv,
            threshold: 10,
            status: "Sufficient",
            lastRestocked: new Date().toISOString().substring(0, 10)
          };
          EastportCollegeDatabase.save("inventory", [newInvItem, ...inventoryStock]);
        }
      } catch (err) {
        console.error("Failed to sync inventory: ", err);
      }

      // Automatically post asset creation if is equipment / computers / vehicles
      let assetCreated = false;
      const lowerDesc = item.description.toLowerCase();
      if (
        lowerDesc.includes("computer") ||
        lowerDesc.includes("keyboard") ||
        lowerDesc.includes("laptop") ||
        lowerDesc.includes("printer") ||
        lowerDesc.includes("vehicle") ||
        lowerDesc.includes("boiler") ||
        lowerDesc.includes("table") ||
        lowerDesc.includes("beaker") ||
        lowerDesc.includes("equipment")
      ) {
        let matchedCategory: "Computers" | "Vehicles" | "Equipment" | "Property" | "Lab Assets" = "Equipment";
        if (lowerDesc.includes("computer") || lowerDesc.includes("keyboard") || lowerDesc.includes("laptop") || lowerDesc.includes("printer")) {
          matchedCategory = "Computers";
        } else if (lowerDesc.includes("vehicle")) {
          matchedCategory = "Vehicles";
        } else if (lowerDesc.includes("beaker") || lowerDesc.includes("lab")) {
          matchedCategory = "Lab Assets";
        }

        const newAsset: SchoolAsset = {
          id: "AST-" + Math.floor(Math.random() * 9000 + 1000),
          name: item.description,
          category: matchedCategory,
          status: "Operational",
          purchasedDate: new Date().toISOString().substring(0, 10),
          quantity: inputs.recv,
          onHandQuantity: inputs.recv,
          supplier: selectedLpo.supplierName,
          assignedTo: "Central Stores / Labs",
          serialNo: "SRN-" + Math.floor(Math.random() * 10000000)
        };
        onUpdateAssets([newAsset, ...assets]);
        assetCreated = true;
      }

      return {
        id: "GRN-ITEM-" + Math.floor(Math.random() * 100000),
        grnId: newGrnNo,
        description: item.description,
        quantityOrdered: inputs.ordered,
        quantityReceived: inputs.recv,
        quantityDamaged: inputs.damaged,
        assetCreated: assetCreated
      };
    });

    const isFull = totalReceived >= totalOrdered;

    const newGrn: GoodsReceivedNote = {
      id: newGrnNo,
      purchaseOrderId: selectedLpo.id,
      receivedDate: new Date().toISOString().substring(0, 10),
      receiverName: "Store Manager / " + role,
      deliveryType: isFull ? "Full" : "Partial",
      qualityCheck: qualityCheck,
      damageNotes: hasDamages ? damageNotes || "Damages recorded on receiving." : undefined,
      status: "Recorded"
    };

    // Update PO delivery status
    const updatedPos = purchaseOrders.map((po) => {
      if (po.id === selectedLpo.id) {
        return {
          ...po,
          status: isFull ? ("Completed" as const) : ("Partially Delivered" as const)
        };
      }
      return po;
    });

    const updatedGrns = [newGrn, ...grns];
    const updatedGrnItems = [...grnItems, ...nextGrnItems];

    setPurchaseOrders(updatedPos);
    EastportCollegeDatabase.save("purchase_orders", updatedPos);

    setGrns(updatedGrns);
    EastportCollegeDatabase.save("goods_received_notes", updatedGrns);

    setGrnItems(updatedGrnItems);
    EastportCollegeDatabase.save("grn_items", updatedGrnItems);

    onLog("GRN Created", `Recorded delivery dispatch ${newGrnNo} against purchase order ${selectedLpo.id}`);
    alert(`Success! Goods Received Note (${newGrnNo}) registered. Central inventory pools and school asset collections upgraded.`);

    setSelectedLpo(null);
    setDamageNotes("");
    setQualityCheck("Excellent");
  };

  // Register Invoice
  const handleRegisterInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGrn || !invoiceNoInput.trim()) return;

    // Find PO and supplier
    const parentPO = purchaseOrders.find((p) => p.id === selectedGrn.purchaseOrderId);
    if (!parentPO) return;

    const basePoAmount = parentPO.totalAmount;
    let taxableVal = basePoAmount;
    let vatVal = 0;
    let totalInvoiceVal = basePoAmount;

    if (invoiceVatTreatment === "Standard 16%") {
      if (invoiceIsVatInclusive) {
        taxableVal = Math.round(basePoAmount / 1.16);
        vatVal = basePoAmount - taxableVal;
        totalInvoiceVal = basePoAmount;
      } else {
        taxableVal = basePoAmount;
        vatVal = Math.round(basePoAmount * 0.16);
        totalInvoiceVal = taxableVal + vatVal;
      }
    } else {
      taxableVal = basePoAmount;
      vatVal = 0;
      totalInvoiceVal = basePoAmount;
    }

    const newInvoice: SupplierInvoice = {
      id: invoiceNoInput.trim(),
      purchaseOrderId: selectedGrn.purchaseOrderId,
      grnId: selectedGrn.id,
      invoiceDate: new Date().toISOString().substring(0, 10),
      dueDate: new Date(Date.now() + invoiceDueIn * 24 * 3600 * 1000).toISOString().substring(0, 10),
      totalAmount: totalInvoiceVal,
      taxableAmount: taxableVal,
      taxAmount: vatVal,
      vatTreatment: invoiceVatTreatment,
      isVatInclusive: invoiceIsVatInclusive,
      kraEtimsInvoiceNo: invoiceEtimsNo.trim() || undefined,
      status: "Pending",
      supplierId: parentPO.supplierId,
      supplierName: parentPO.supplierName
    };

    const updatedInvoices = [newInvoice, ...supplierInvoices];
    setSupplierInvoices(updatedInvoices);
    EastportCollegeDatabase.save("supplier_invoices", updatedInvoices);

    onLog("Supplier Invoice Registered", `Registered accounts payable invoice ${newInvoice.id} (${invoiceVatTreatment}) from supplier ${parentPO.supplierName}`);
    alert(`Accounts Payable Posted! Invoice [${newInvoice.id}] for KES ${totalInvoiceVal.toLocaleString()} (${invoiceVatTreatment}, VAT: KES ${vatVal.toLocaleString()}) registered in supplier ledgers.`);

    setSelectedGrn(null);
    setInvoiceNoInput("");
    setInvoiceEtimsNo("");
  };

  // Payout Payment Voucher
  const handleDisbursePaymentVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;

    const isBursarAuthorized = role === "Accountant / Bursar" || role === "Super Admin" || role === "School Admin" || role === "Principal / Director";
    if (!isBursarAuthorized) {
      alert("Permission Denied: Only the Bursar (Accountant) is authorized to disburse funds and make supplier payments. Store Managers and other roles cannot disburse payments.");
      return;
    }

    const parsedAmount = parseFloat(paymentAmountInput);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      alert("Please enter a valid payment amount greater than KES 0.");
      return;
    }

    const currentRemaining = selectedInvoice.totalAmount - (selectedInvoice.paidAmount || 0);
    if (parsedAmount > currentRemaining + 0.01) { // small tolerance for floating point
      alert(`Payment amount KES ${parsedAmount.toLocaleString()} exceeds the remaining balance of KES ${currentRemaining.toLocaleString()}.`);
      return;
    }

    // Calculate Withholding Tax (WHT)
    const whtDeducted = Math.round(parsedAmount * (payWhtRate / 100));
    const netSupplierPaid = parsedAmount - whtDeducted;

    const newPvId = "PV-2026-" + Math.floor(Math.random() * 900 + 100);
    const newPv: ProcurementPaymentVoucher = {
      id: newPvId,
      invoiceId: selectedInvoice.id,
      supplierId: selectedInvoice.supplierId,
      supplierName: selectedInvoice.supplierName,
      amount: parsedAmount,
      grossInvoiceAmount: parsedAmount,
      withholdingTaxDeducted: whtDeducted,
      whtRateApplied: payWhtRate,
      netAmountPaidToSupplier: netSupplierPaid,
      paymentDate: new Date().toISOString().substring(0, 10),
      paymentMethod: payMethod,
      referenceNo: payRefNo.trim() || "REF-" + Math.floor(Math.random() * 10000000),
      status: "Paid",
      approvedBy: "Accounts Officer / " + role,
      paymentAccount: payAccount
    };

    // 1. Mark Invoice as Paid or Partially Paid
    const nextPaidTotal = (selectedInvoice.paidAmount || 0) + parsedAmount;
    const isFullyPaid = nextPaidTotal >= selectedInvoice.totalAmount - 0.01;

    const updatedInvoices = supplierInvoices.map((inv) =>
      inv.id === selectedInvoice.id 
        ? { 
            ...inv, 
            paidAmount: nextPaidTotal, 
            status: (isFullyPaid ? "Paid" : "Partially Paid") as any 
          } 
        : inv
    );
    setSupplierInvoices(updatedInvoices);
    EastportCollegeDatabase.save("supplier_invoices", updatedInvoices);

    // 2. Append to payment vouchers
    const updatedPvs = [newPv, ...paymentVouchers];
    setPaymentVouchers(updatedPvs);
    EastportCollegeDatabase.save("payment_vouchers", updatedPvs);

    // 3. Post automatically to School finances (append into props.expenses ledger!)
    const matchedPO = purchaseOrders.find((p) => p.id === selectedInvoice.purchaseOrderId);
    const newExp: SchoolExpense = {
      id: "EXP-PR-" + Math.floor(Math.random() * 9000),
      category: matchedPO?.category || "Procurement Supplies",
      amount: netSupplierPaid,
      date: new Date().toISOString().substring(0, 10),
      description: `Paid invoice ${selectedInvoice.id} (${isFullyPaid ? "Full" : "Partial"}) to ${selectedInvoice.supplierName} via PV-${newPvId} (Net KES ${netSupplierPaid.toLocaleString()}, WHT ${payWhtRate}%: KES ${whtDeducted.toLocaleString()})`,
      approvedBy: "Accounts Officer / " + role,
      accountDebitedFrom: payAccount
    };

    onUpdateExpenses([newExp, ...expenses]);

    onLog("Payment Voucher Posted", `Paid accounts payable invoice ${selectedInvoice.id} via payment voucher ${newPvId}. Net Supplier: KES ${netSupplierPaid.toLocaleString()}, WHT Deducted: KES ${whtDeducted.toLocaleString()}`);
    alert(`Payment Approved! Disbursed KES ${netSupplierPaid.toLocaleString()} net to ${selectedInvoice.supplierName} via ${payMethod} from ${payAccount}.${payWhtRate > 0 ? ` Retained KES ${whtDeducted.toLocaleString()} (${payWhtRate}% KRA Withholding Tax) for tax remittance.` : ""}`);

    setSelectedInvoice(null);
    setPayRefNo("");
  };

  // Helper to retrieve unique suppliers and compute aggregate financial positions
  const suppliers = (() => {
    const map: Record<string, { id: string; name: string }> = {};
    
    // Add known defaults
    const defaults = [
      { id: "SUPp-Elite", name: "Elite Stationers Ltd" },
      { id: "SUPp-Kericho", name: "Kericho Contractors Ltd" },
      { id: "SUPp-Kipchumba", name: "Kipchumba Grain Dist." },
      { id: "SUPp-Albert", name: "Albert Vegon" }
    ];
    defaults.forEach((s) => {
      map[s.id] = { ...s };
    });

    // Extract from purchase orders
    purchaseOrders.forEach((po) => {
      if (po.supplierId && po.supplierName) {
        map[po.supplierId] = { id: po.supplierId, name: po.supplierName };
      }
    });

    // Extract from supplier invoices
    supplierInvoices.forEach((inv) => {
      if (inv.supplierId && inv.supplierName) {
        map[inv.supplierId] = { id: inv.supplierId, name: inv.supplierName };
      }
    });

    return Object.values(map).map((sup) => {
      // Find POs, Invoices, and PVs
      const relatedLpos = purchaseOrders.filter((po) => po.supplierId === sup.id);
      const relatedInvoices = supplierInvoices.filter((inv) => inv.supplierId === sup.id);
      const relatedPvs = paymentVouchers.filter((pv) => pv.supplierId === sup.id);

      const totalBilled = relatedInvoices.reduce((acc, inv) => acc + inv.totalAmount, 0);
      const totalPaid = relatedInvoices.reduce((acc, inv) => acc + (inv.paidAmount || 0), 0);
      const totalOutstanding = Math.max(0, totalBilled - totalPaid);

      return {
        ...sup,
        lposCount: relatedLpos.length,
        invoicesCount: relatedInvoices.length,
        pvsCount: relatedPvs.length,
        totalBilled,
        totalPaid,
        totalOutstanding
      };
    });
  })();

  const filteredSuppliers = suppliers.filter((sup) =>
    sup.name.toLowerCase().includes(vendorSearchTerm.toLowerCase()) ||
    sup.id.toLowerCase().includes(vendorSearchTerm.toLowerCase())
  );

  // Find currently selected supplier for the ledger
  const activeLedgerSupplier = suppliers.find((s) => s.id === selectedLedgerSupplierId) || suppliers[0];

  // Helper to compile full ledger timeline of events (LPOs, Invoices, PVs) for any supplier ID
  const getSupplierLedgerTimeline = (supplierId: string) => {
    if (!supplierId) return [];

    const events: Array<{
      id: string;
      date: string;
      type: "LPO" | "Invoice" | "Payment";
      title: string;
      description: string;
      amount: number;
      status: string;
      reference?: string;
    }> = [];

    // 1. Purchase Orders
    purchaseOrders
      .filter((po) => po.supplierId === supplierId)
      .forEach((po) => {
        events.push({
          id: po.id,
          date: po.date || "2026-06-01",
          type: "LPO",
          title: `LPO Placed: ${po.id}`,
          description: `Purchase order authorized for category "${po.category}" with delivery status "${po.status}"`,
          amount: po.totalAmount,
          status: po.status
        });
      });

    // 2. Supplier Invoices
    supplierInvoices
      .filter((inv) => inv.supplierId === supplierId)
      .forEach((inv) => {
        events.push({
          id: inv.id,
          date: inv.invoiceDate,
          type: "Invoice",
          title: `Invoice Registered: ${inv.id}`,
          description: `Accounts Payable invoice posted, associated with order ${inv.purchaseOrderId}`,
          amount: inv.totalAmount,
          status: inv.status
        });
      });

    // 3. Payment Vouchers
    paymentVouchers
      .filter((pv) => pv.supplierId === supplierId)
      .forEach((pv) => {
        events.push({
          id: pv.id,
          date: pv.paymentDate,
          type: "Payment",
          title: `Disbursed Payment: ${pv.id}`,
          description: `Released via ${pv.paymentMethod} (Ref: ${pv.referenceNo})`,
          amount: pv.amount,
          status: "Cleared",
          reference: pv.referenceNo
        });
      });

    const typeWeights = { LPO: 1, Invoice: 2, Payment: 3 };
    return events.sort((a, b) => {
      if (b.date !== a.date) {
        return b.date.localeCompare(a.date);
      }
      return typeWeights[b.type] - typeWeights[a.type];
    });
  };

  const supplierLedgerTimeline = getSupplierLedgerTimeline(activeLedgerSupplier?.id || "");
  const vendorHistoryModalSupplier = suppliers.find((s) => s.id === vendorHistoryModalSupplierId);
  const vendorModalTimeline = getSupplierLedgerTimeline(vendorHistoryModalSupplierId || "");

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 font-sans">
        <button
          onClick={() => setActiveSubTab("grns")}
          className={`flex flex-col justify-between text-left p-4 rounded-xl border transition-all duration-200 ${
            activeSubTab === "grns"
              ? "bg-white border-indigo-600 ring-1 ring-indigo-600/30 shadow-xs"
              : "bg-slate-50/70 border-slate-200 hover:bg-slate-50 hover:border-slate-300"
          }`}
        >
          <div className="flex items-start justify-between w-full">
            <span className={`text-[11px] uppercase tracking-wider font-extrabold ${activeSubTab === "grns" ? "text-indigo-600" : "text-slate-500"}`}>
              Goods Received Notes
            </span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${activeSubTab === "grns" ? "bg-indigo-50 text-indigo-700" : "bg-slate-200 text-slate-600"}`}>
              {grns.length}
            </span>
          </div>
          <p className="text-[10px] text-slate-400 font-medium mt-1">
            Log items delivery matching PO specifications
          </p>
        </button>
        <button
          onClick={() => setActiveSubTab("invoices")}
          className={`flex flex-col justify-between text-left p-4 rounded-xl border transition-all duration-200 ${
            activeSubTab === "invoices"
              ? "bg-white border-indigo-600 ring-1 ring-indigo-600/30 shadow-xs"
              : "bg-slate-50/70 border-slate-200 hover:bg-slate-50 hover:border-slate-300"
          }`}
        >
          <div className="flex items-start justify-between w-full">
            <span className={`text-[11px] uppercase tracking-wider font-extrabold ${activeSubTab === "invoices" ? "text-indigo-600" : "text-slate-500"}`}>
              Supplier Invoices
            </span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${activeSubTab === "invoices" ? "bg-indigo-50 text-indigo-700" : "bg-slate-200 text-slate-600"}`}>
              {supplierInvoices.length}
            </span>
          </div>
          <p className="text-[10px] text-slate-400 font-medium mt-1">
            Accounts payable claims registered by merchants
          </p>
        </button>
        <button
          onClick={() => setActiveSubTab("pvs")}
          className={`flex flex-col justify-between text-left p-4 rounded-xl border transition-all duration-200 ${
            activeSubTab === "pvs"
              ? "bg-white border-indigo-600 ring-1 ring-indigo-600/30 shadow-xs"
              : "bg-slate-50/70 border-slate-200 hover:bg-slate-50 hover:border-slate-300"
          }`}
        >
          <div className="flex items-start justify-between w-full">
            <span className={`text-[11px] uppercase tracking-wider font-extrabold ${activeSubTab === "pvs" ? "text-indigo-600" : "text-slate-500"}`}>
              Payment Vouchers
            </span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${activeSubTab === "pvs" ? "bg-indigo-50 text-indigo-700" : "bg-slate-200 text-slate-600"}`}>
              {paymentVouchers.length}
            </span>
          </div>
          <p className="text-[10px] text-slate-400 font-medium mt-1">
            Disbursed vendor payments & bank drafts
          </p>
        </button>
        <button
          onClick={() => setActiveSubTab("supplier_ledgers")}
          className={`flex flex-col justify-between text-left p-4 rounded-xl border transition-all duration-200 ${
            activeSubTab === "supplier_ledgers"
              ? "bg-white border-indigo-600 ring-1 ring-indigo-600/30 shadow-xs"
              : "bg-slate-50/70 border-slate-200 hover:bg-slate-50 hover:border-slate-300"
          }`}
        >
          <div className="flex items-start justify-between w-full">
            <span className={`text-[11px] uppercase tracking-wider font-extrabold ${activeSubTab === "supplier_ledgers" ? "text-indigo-600" : "text-slate-500"}`}>
              Supplier Accounts & Ledgers
            </span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${activeSubTab === "supplier_ledgers" ? "bg-indigo-50 text-indigo-700" : "bg-slate-200 text-slate-600"}`}>
              Active
            </span>
          </div>
          <p className="text-[10px] text-slate-400 font-medium mt-1">
            Consolidated transaction statements & credit aging
          </p>
        </button>
      </div>

      {/* SUB TAB 1: GRNS (GOODS RECEIVED NOTES) */}
      {activeSubTab === "grns" && (
        <div className="space-y-6 animate-scaleUp">
          {!canEditGRNs && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3.5 flex items-center justify-between text-xs text-blue-900 font-sans">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-100 rounded-lg text-blue-800 font-bold">
                  <Truck className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-extrabold block text-blue-950">Goods Received Notes (GRN) — Read-Only Mode</span>
                  <span className="text-[11px] text-blue-800/90 font-medium">
                    Active role (&ldquo;{role}&rdquo;) can inspect delivered goods records, consignment quality scores, and discrepancy logs. Filing new Goods Received Notes is restricted to Store Managers and Procurement Officers.
                  </span>
                </div>
              </div>
              <span className="px-2.5 py-1 bg-blue-200/80 text-blue-900 font-extrabold text-[10px] uppercase rounded-md tracking-wider shrink-0">
                Read Only
              </span>
            </div>
          )}

          {/* Approved Orders Awaiting Delivery List Table */}
          <div className="bg-white p-5 rounded-xl border space-y-4 shadow-xs font-sans">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
              <div className="space-y-0.5">
                <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                  Approved Orders Pending Delivery Confirmation
                </span>
                <p className="text-[9px] text-slate-400">
                  Registry of approved purchase orders currently awaiting shipment delivery. Select an order to file its Goods Received Note (GRN).
                </p>
              </div>
              <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full font-bold font-mono self-start sm:self-auto">
                PENDING: {purchaseOrders.filter((po) => po.status === "Approved" || po.status === "Sent" || po.status === "Partially Delivered").length} ORDERS
              </span>
            </div>

            <div className="overflow-x-auto border rounded-lg bg-slate-50/10">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold uppercase text-[9px] tracking-wider">
                    <th className="p-3">PO Reference</th>
                    <th className="p-3">Supplier Partner</th>
                    <th className="p-3">Issue Date</th>
                    <th className="p-3">Delivery Due</th>
                    <th className="p-3 text-right">Committed Sum</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {purchaseOrders.filter((po) => po.status === "Approved" || po.status === "Sent" || po.status === "Partially Delivered").length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-slate-400 italic text-center text-xs">
                        No active orders awaiting ship consignment or delivery confirmation.
                      </td>
                    </tr>
                  ) : (
                    purchaseOrders
                      .filter((po) => po.status === "Approved" || po.status === "Sent" || po.status === "Partially Delivered")
                      .map((po) => {
                        const isSelected = selectedLpo?.id === po.id;
                        return (
                          <tr
                            key={po.id}
                            className={`border-b border-slate-100 hover:bg-slate-50/50 transition-colors ${
                              isSelected ? "bg-emerald-500/5 font-medium" : "bg-white"
                            }`}
                          >
                            <td className="p-3 font-mono font-bold text-indigo-900">{po.id}</td>
                            <td className="p-3 text-slate-700 font-sans font-medium">{po.supplierName}</td>
                            <td className="p-3 text-slate-500 font-mono text-[11px]">{po.orderDate}</td>
                            <td className="p-3 text-slate-500 font-mono text-[11px]">{po.deliveryDueDate}</td>
                            <td className="p-3 text-right font-mono font-bold text-slate-900">
                              KES {po.totalAmount.toLocaleString()}
                            </td>
                            <td className="p-3 text-center">
                              <span
                                className={`text-[9px] font-extrabold px-2.5 py-0.5 rounded-full inline-block ${
                                  po.status === "Partially Delivered"
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-blue-100 text-blue-800"
                                }`}
                              >
                                {po.status}
                              </span>
                            </td>
                            <td className="p-3 text-center">
                              <button
                                type="button"
                                onClick={() => handleOpenGRNRecord(po)}
                                className={`text-[11px] font-bold px-3 py-1.5 rounded-lg transition-colors shadow-2xs flex items-center gap-1 mx-auto ${
                                  isSelected
                                    ? "bg-emerald-600 text-white"
                                    : "bg-white text-slate-700 border border-slate-300 hover:border-slate-400"
                                }`}
                              >
                                <Truck className="w-3 h-3" />
                                <span>{isSelected ? "Filing Delivery..." : "Record Delivery"}</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* GRN entry form */}
          {selectedLpo && (
            <div className="animate-scaleUp">
              <form onSubmit={handleSaveGRN} className="bg-white border rounded-xl p-5 space-y-4 text-xs font-sans shadow-sm">
                <div className="border-b pb-2 flex justify-between items-center">
                  <div>
                    <span className="text-sm font-bold text-slate-900 block">Record Goods Receipt Confirmation</span>
                    <span className="text-slate-500">Record actual delivered quantity, rate material qualities and damage levels for order {selectedLpo.id}.</span>
                  </div>
                  <button type="button" onClick={() => setSelectedLpo(null)} className="text-rose-600 hover:text-rose-800 font-extrabold uppercase text-[11px]">
                    [Close Form]
                  </button>
                </div>

                {/* LPO Line Item Receivers */}
                <div className="space-y-2">
                  <span className="font-bold text-slate-705 block uppercase text-[10px]">Verify Consigned Items count:</span>
                  <table className="w-full text-left font-sans text-xs border">
                    <thead>
                      <tr className="bg-slate-100 border-b">
                        <th className="p-2 font-bold text-slate-700">Material Name</th>
                        <th className="p-2 text-center font-bold text-slate-700 w-20">Ordered</th>
                        <th className="p-2 text-center font-bold text-slate-700 w-24">Received count</th>
                        <th className="p-2 text-center font-bold text-slate-700 w-20">Damaged</th>
                      </tr>
                    </thead>
                    <tbody>
                      {purchaseOrderItems
                        .filter((poi) => poi.purchaseOrderId === selectedLpo.id)
                        .map((poi) => {
                          const inputs = grnItemListInput[poi.id] || { ordered: poi.quantity, recv: poi.quantity, damaged: 0 };
                          return (
                            <tr key={poi.id} className="border-b bg-white">
                              <td className="p-2 font-medium text-slate-800">{poi.description}</td>
                              <td className="p-2 text-center text-slate-605 font-mono">{poi.quantity}</td>
                              <td className="p-2 text-center">
                                <input
                                  type="number"
                                  min="0"
                                  max={poi.quantity}
                                  value={inputs.recv}
                                  onChange={(e) => {
                                    const nextVal = parseInt(e.target.value) || 0;
                                    setGrnItemListInput({
                                      ...grnItemListInput,
                                      [poi.id]: { ...inputs, recv: nextVal }
                                    });
                                  }}
                                  className="w-16 p-1 border rounded text-center bg-slate-50 font-sans text-xs focus:bg-white"
                                />
                              </td>
                              <td className="p-2 text-center">
                                <input
                                  type="number"
                                  min="0"
                                  max={poi.quantity}
                                  value={inputs.damaged}
                                  onChange={(e) => {
                                    const nextVal = parseInt(e.target.value) || 0;
                                    setGrnItemListInput({
                                      ...grnItemListInput,
                                      [poi.id]: { ...inputs, damaged: nextVal }
                                    });
                                  }}
                                  className="w-16 p-1 border rounded text-center bg-slate-50 font-sans text-xs text-rose-700 focus:bg-white"
                                />
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-605 font-bold mb-1">Audit Quality check rating</label>
                    <select
                      value={qualityCheck}
                      onChange={(e) => setQualityCheck(e.target.value as any)}
                      className="w-full bg-slate-50 p-2 border rounded-lg text-slate-800"
                    >
                      <option value="Excellent">Excellent (Perfect compliant)</option>
                      <option value="Good">Good (Adequate compliance)</option>
                      <option value="Fair">Fair (Includes minor damages)</option>
                      <option value="Poor">Poor (Severe discrepancies)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-605 font-bold mb-1">Damages & Discrepancy logs (where applicable)</label>
                    <input
                      type="text"
                      placeholder="e.g. 2 Glass Beakers fractured during logistics carriage."
                      value={damageNotes}
                      onChange={(e) => setDamageNotes(e.target.value)}
                      className="w-full bg-slate-50 p-2 border rounded-lg text-slate-800"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  {canEditGRNs ? (
                    <button
                      type="submit"
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-6 rounded-lg leading-none"
                    >
                      File Goods Received Note (GRN)
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-slate-400 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200 italic inline-flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-slate-400" /> Read-Only: Role (&ldquo;{role}&rdquo;) cannot file GRN records
                    </span>
                  )}
                </div>
              </form>
            </div>
          )}

          <div className="bg-white border rounded-xl shadow-3xs overflow-hidden">
            <span className="p-3 font-extrabold text-slate-705 block uppercase text-[10px] bg-slate-100 border-b">
              HISTORIC GOODS RECEIVED NOTES (GRN) REGISTRY:
            </span>
            <table className="w-full text-left font-sans text-xs">
              <thead>
                <tr className="bg-slate-55 border-b text-slate-600 font-extrabold uppercase text-[9px]">
                  <th className="p-2.5">GRN Ref ID</th>
                  <th className="p-2.5">Associated PO</th>
                  <th className="p-2.5">Received Date</th>
                  <th className="p-2.5">Filer Operator</th>
                  <th className="p-2.5 text-center">Consignment</th>
                  <th className="p-2.5 text-center">Quality score</th>
                  <th className="p-2.5">Damage Ledger Comments</th>
                  <th className="p-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {grns.map((g) => (
                  <tr key={g.id} className="border-b hover:bg-slate-50">
                    <td className="p-2.5 font-bold text-slate-900">{g.id}</td>
                    <td className="p-2.5 font-semibold text-indigo-750">{g.purchaseOrderId}</td>
                    <td className="p-2.5 text-slate-605">{g.receivedDate}</td>
                    <td className="p-2.5 text-slate-600">{g.receiverName}</td>
                    <td className="p-2.5 text-center">
                      <span
                        className={`font-semibold px-2 py-0.5 rounded text-[10px] ${
                          g.deliveryType === "Full" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {g.deliveryType} Delivery
                      </span>
                    </td>
                    <td className="p-2.5 text-center font-bold text-slate-800">{g.qualityCheck}</td>
                    <td className="p-2.5 text-slate-500 italic max-w-xs truncate">{g.damageNotes || "No discrepancy recorded."}</td>
                    <td className="p-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDownloadGrnPdf(g)}
                        disabled={downloadingPdf === `grn-${g.id}`}
                        className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold px-2.5 py-1 rounded-lg border border-indigo-200 transition-colors inline-flex items-center gap-1 text-[10px]"
                        title="Download Official Goods Received Note PDF"
                      >
                        <Download className="w-3 h-3" />
                        <span>{downloadingPdf === `grn-${g.id}` ? "Generating..." : "PDF"}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB TAB 2: INVOICES REGISTRATION */}
      {activeSubTab === "invoices" && (
        <div className="space-y-6 animate-scaleUp">
          {!canEditInvoices && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-center justify-between text-xs text-amber-900 font-sans">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-amber-100 rounded-lg text-amber-800 font-bold">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-extrabold block text-amber-950">Supplier Invoices — Read-Only Mode</span>
                  <span className="text-[11px] text-amber-800/90 font-medium">
                    Active role (&ldquo;{role}&rdquo;) can inspect registered supplier invoices, KRA eTIMS tax details, and credit status. Registering or modifying supplier invoices is restricted to Bursar, Accountant, and School Administrators.
                  </span>
                </div>
              </div>
              <span className="px-2.5 py-1 bg-amber-200/80 text-amber-900 font-extrabold text-[10px] uppercase rounded-md tracking-wider shrink-0">
                Read Only
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            
            {/* GRN Directory */}
            <div className="lg:col-span-1 space-y-4">
              <span className="font-bold text-slate-850 text-xs block">Approved GRN consignments awaiting invoicing:</span>
              <div className="space-y-2 max-h-[380px] overflow-y-auto bg-white border rounded-xl p-3">
                {grns.filter((g) => {
                  const alreadyInvoiced = supplierInvoices.some((inv) => inv.grnId === g.id);
                  return !alreadyInvoiced;
                }).length === 0 ? (
                  <p className="text-slate-400 italic text-center text-[11px] py-4">No active GRN logs awaiting billing invoice registration.</p>
                ) : (
                  grns
                    .filter((g) => {
                      const alreadyInvoiced = supplierInvoices.some((inv) => inv.grnId === g.id);
                      return !alreadyInvoiced;
                    })
                    .map((g) => (
                      <div
                        key={g.id}
                        onClick={() => setSelectedGrn(g)}
                        className={`p-3 border rounded-xl hover:bg-slate-50 cursor-pointer transition-all ${
                          selectedGrn?.id === g.id ? "border-indigo-600 bg-indigo-50 border-indigo-100 font-bold" : ""
                        }`}
                      >
                        <div className="flex justify-between items-center text-xs leading-none font-bold">
                          <span>{g.id}</span>
                          <span>PO: {g.purchaseOrderId}</span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1">
                          Delivery Filed on: {g.receivedDate} • QC: {g.qualityCheck}
                        </p>
                      </div>
                    ))
                )}
              </div>
            </div>

            {/* Invoice entry form */}
            <div className="lg:col-span-2">
              {selectedGrn ? (
                <form onSubmit={handleRegisterInvoice} className="bg-white border rounded-xl p-5 space-y-4 text-xs font-sans">
                  <div className="border-b pb-2 flex justify-between items-center">
                    <div>
                      <span className="text-sm font-bold text-slate-900 block">Register Supplier Invoice Voucher</span>
                      <span className="text-slate-500">Record accounts payable invoices issued by business partners and specify billing terms.</span>
                    </div>
                    <button type="button" onClick={() => setSelectedGrn(null)} className="text-slate-400 hover:text-slate-600 font-extrabold uppercase">
                      [Cancel]
                    </button>
                  </div>

                  <div className="bg-slate-50 p-3 rounded border">
                    <div className="flex justify-between items-center text-xs font-bold leading-none text-indigo-950">
                      <span>GRN Code: {selectedGrn.id}</span>
                      <span>Assigned PO: {selectedGrn.purchaseOrderId}</span>
                    </div>
                    <p className="text-[10px] text-slate-500 italic mt-1 font-medium">
                      Store confirmation delivery booked on {selectedGrn.receivedDate} with quality check results evaluated as &rdquo;{selectedGrn.qualityCheck}&rdquo;.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Invoice Number (from Supplier receipt)</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. INV-BETT-8893-2026"
                        value={invoiceNoInput}
                        onChange={(e) => setInvoiceNoInput(e.target.value)}
                        className="w-full bg-slate-50 p-2 border border-slate-300 rounded-lg text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500 font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">KRA eTIMS Serial / CU Number (Optional)</label>
                      <input
                        type="text"
                        placeholder="e.g. KRA2026072700192"
                        value={invoiceEtimsNo}
                        onChange={(e) => setInvoiceEtimsNo(e.target.value)}
                        className="w-full bg-slate-50 p-2 border border-slate-300 rounded-lg text-slate-800 font-mono focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">KRA VAT Tax Treatment Category</label>
                      <select
                        value={invoiceVatTreatment}
                        onChange={(e) => setInvoiceVatTreatment(e.target.value as any)}
                        className="w-full bg-slate-50 p-2 border border-slate-300 rounded-lg text-slate-800 font-bold"
                      >
                        <option value="Standard 16%">Standard 16% VAT (Taxable Goods / Services)</option>
                        <option value="Zero Rated 0%">0% Zero-Rated Goods (Exports / Designated Supplies)</option>
                        <option value="Exempt / Non-Taxable">Exempt / Non-Taxable (Grains, Milk, Books, Non-VATable)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Accounts Payable Credit Term</label>
                      <select
                        value={invoiceDueIn}
                        onChange={(e) => setInvoiceDueIn(parseInt(e.target.value) || 30)}
                        className="w-full bg-slate-50 p-2 border border-slate-300 rounded-lg text-slate-800 font-semibold"
                      >
                        <option value="15">Net 15 Days (Short Term)</option>
                        <option value="30">Net 30 Days (Standard Corporate)</option>
                        <option value="60">Net 60 Days (Agreement Deferred)</option>
                      </select>
                    </div>
                  </div>

                  {/* VAT Calculation Mode Toggle & Breakdown Cards */}
                  {(() => {
                    const parentPO = purchaseOrders.find((p) => p.id === selectedGrn.purchaseOrderId);
                    const basePoAmount = parentPO ? parentPO.totalAmount : 0;
                    let taxable = basePoAmount;
                    let vat = 0;
                    let total = basePoAmount;

                    if (invoiceVatTreatment === "Standard 16%") {
                      if (invoiceIsVatInclusive) {
                        taxable = Math.round(basePoAmount / 1.16);
                        vat = basePoAmount - taxable;
                        total = basePoAmount;
                      } else {
                        taxable = basePoAmount;
                        vat = Math.round(basePoAmount * 0.16);
                        total = taxable + vat;
                      }
                    }

                    return (
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
                        {invoiceVatTreatment === "Standard 16%" && (
                          <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                            <span className="text-[11px] font-bold text-slate-700">VAT Pricing Computation Mode:</span>
                            <div className="flex items-center gap-3">
                              <label className="flex items-center gap-1.5 cursor-pointer text-xs font-semibold text-slate-800">
                                <input
                                  type="radio"
                                  name="vatMode"
                                  checked={invoiceIsVatInclusive}
                                  onChange={() => setInvoiceIsVatInclusive(true)}
                                  className="text-indigo-600 focus:ring-indigo-500"
                                />
                                <span>VAT Inclusive (16% Included)</span>
                              </label>
                              <label className="flex items-center gap-1.5 cursor-pointer text-xs font-semibold text-slate-800">
                                <input
                                  type="radio"
                                  name="vatMode"
                                  checked={!invoiceIsVatInclusive}
                                  onChange={() => setInvoiceIsVatInclusive(false)}
                                  className="text-indigo-600 focus:ring-indigo-500"
                                />
                                <span>VAT Exclusive (+16% Added)</span>
                              </label>
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                          <div className="bg-white p-2 rounded border border-slate-200">
                            <span className="block text-[9px] text-slate-400 font-bold uppercase">Taxable Base (Net)</span>
                            <strong className="text-slate-800 font-mono font-bold">KES {taxable.toLocaleString()}</strong>
                          </div>
                          <div className="bg-white p-2 rounded border border-slate-200">
                            <span className="block text-[9px] text-slate-400 font-bold uppercase">VAT (16% / Exempt)</span>
                            <strong className={`font-mono font-bold ${vat > 0 ? "text-red-700" : "text-slate-500"}`}>
                              {vat > 0 ? `KES ${vat.toLocaleString()}` : "EXEMPT / 0%"}
                            </strong>
                          </div>
                          <div className="bg-white p-2 rounded border border-slate-200">
                            <span className="block text-[9px] text-slate-400 font-bold uppercase">Total Invoiced Gross</span>
                            <strong className="text-indigo-900 font-mono font-black">KES {total.toLocaleString()}</strong>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  <div className="flex justify-end pt-2">
                    {canEditInvoices ? (
                      <button
                        type="submit"
                        className="bg-slate-800 hover:bg-slate-700 text-white font-bold py-2 px-6 rounded-lg leading-none"
                      >
                        Register Invoice & Debt Credit
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-slate-400 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200 italic inline-flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-slate-400" /> Read-Only: Role (&ldquo;{role}&rdquo;) cannot register invoices
                      </span>
                    )}
                  </div>
                </form>
              ) : (
                <div className="bg-white border rounded-xl p-8 text-center text-slate-400 italic">
                  Select any active Goods Received Note (GRN) on the left sidebar to disburse invoicing postings.
                </div>
              )}
            </div>
          </div>

          {/* Historic invoices */}
          <div className="bg-white border rounded-xl shadow-3xs overflow-hidden">
            <span className="p-3 font-extrabold text-slate-705 block uppercase text-[10px] bg-slate-100 border-b flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5 text-slate-500" /> INTEGRATED SUPPLIER INVOICES (CREDIT AGING SUMMARY):
            </span>
            <table className="w-full text-left font-sans text-xs">
              <thead>
                <tr className="bg-slate-55 border-b text-slate-600 font-extrabold uppercase text-[9px]">
                  <th className="p-2.5">Invoice Code</th>
                  <th className="p-2.5">Associated PO</th>
                  <th className="p-2.5">Supplier Partner</th>
                  <th className="p-2.5">Posting Date</th>
                  <th className="p-2.5">KRA Tax Category</th>
                  <th className="p-2.5 text-right">Taxable Base</th>
                  <th className="p-2.5 text-right">VAT Amount</th>
                  <th className="p-2.5 text-right">Committed Gross</th>
                  <th className="p-2.5 text-center">Credit Status</th>
                </tr>
              </thead>
              <tbody>
                {supplierInvoices.map((inv) => (
                  <tr key={inv.id} className="border-b hover:bg-slate-50">
                    <td className="p-2.5 font-bold text-slate-900">
                      <div>{inv.id}</div>
                      {inv.kraEtimsInvoiceNo && (
                        <div className="text-[9px] text-slate-400 font-mono">eTIMS: {inv.kraEtimsInvoiceNo}</div>
                      )}
                    </td>
                    <td className="p-2.5 font-semibold text-indigo-750">{inv.purchaseOrderId}</td>
                    <td className="p-2.5 text-slate-800 font-semibold">{inv.supplierName}</td>
                    <td className="p-2.5 text-slate-600 font-medium">{formatDate(inv.invoiceDate)}</td>
                    <td className="p-2.5">
                      <span className={`px-2 py-0.5 rounded text-[8.5px] font-bold ${
                        inv.vatTreatment === "Standard 16%" 
                          ? "bg-red-50 text-red-800 border border-red-200" 
                          : inv.vatTreatment === "Zero Rated 0%" 
                          ? "bg-emerald-50 text-emerald-800 border border-emerald-200" 
                          : "bg-slate-100 text-slate-700 border border-slate-200"
                      }`}>
                        {inv.vatTreatment || "Standard 16%"}
                      </span>
                    </td>
                    <td className="p-2.5 text-right font-mono text-slate-700">
                      KES {(inv.taxableAmount || inv.totalAmount).toLocaleString()}
                    </td>
                    <td className="p-2.5 text-right font-mono font-semibold text-rose-700">
                      {inv.taxAmount ? `KES ${inv.taxAmount.toLocaleString()}` : "—"}
                    </td>
                    <td className="p-2.5 text-right font-black text-slate-900 font-mono">
                      KES {inv.totalAmount.toLocaleString()}
                    </td>
                    <td className="p-2.5 text-center">
                      <span
                        className={`font-semibold px-2.5 py-0.5 rounded-full text-[9px] ${
                          inv.status === "Paid" ? "bg-emerald-50 text-emerald-800" : "bg-rose-100 text-rose-800 font-bold"
                        }`}
                      >
                        {inv.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB TAB 3: PAYMENT VOUCHERS (PV) */}
      {activeSubTab === "pvs" && (
        <div className="space-y-6 animate-scaleUp">
          {!canMakePayments && (
            <div className="bg-slate-100 border border-slate-200 rounded-xl p-3.5 flex items-center justify-between text-xs text-slate-800 font-sans">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-slate-200 rounded-lg text-slate-700 font-bold">
                  <Wallet className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-extrabold block text-slate-900">Payment Vouchers & AP Disbursements — Read-Only Mode</span>
                  <span className="text-[11px] text-slate-600 font-medium">
                    Active role (&ldquo;{role}&rdquo;) can inspect accounts payable claims, issued payment vouchers, bank reference codes, and payment histories. Disbursing vendor payments requires Bursar or Administrator permissions.
                  </span>
                </div>
              </div>
              <span className="px-2.5 py-1 bg-slate-200 text-slate-700 font-extrabold text-[10px] uppercase rounded-md tracking-wider shrink-0">
                Read Only
              </span>
            </div>
          )}
          
          {/* AP Overview Header */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex justify-between items-center flex-wrap gap-4">
            <div className="space-y-1">
              <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wide">Supplier Accounts Payable (AP) & Client Payments</h3>
              <p className="text-xs text-slate-500">
                Process payments against registered merchant credit claims or client invoices. Click "Make Payment" below to input the amount to pay.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="p-2 bg-rose-50 border border-rose-100 text-rose-800 rounded-lg text-xs font-bold block">
                Outstanding: KES {
                  supplierInvoices
                    .filter((inv) => inv.status === "Pending" || inv.status === "Partially Paid")
                    .reduce((acc, inv) => acc + (inv.totalAmount - (inv.paidAmount || 0)), 0)
                    .toLocaleString()
                }
              </span>
              <span className="p-2 bg-indigo-50 border border-indigo-100 text-indigo-800 rounded-lg text-xs font-bold block">
                Pending Bills: {supplierInvoices.filter((inv) => inv.status === "Pending" || inv.status === "Partially Paid").length} Invoices
              </span>
            </div>
          </div>

          {/* Interactive Invoices List (Clickable to pay) */}
          <div className="bg-white border rounded-xl shadow-3xs overflow-hidden">
            <span className="p-3 font-extrabold text-slate-705 block uppercase text-[10px] bg-slate-100 border-b flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-indigo-600" /> AWAITING DISBURSEMENT (PENDING & PARTIALLY PAID INVOICES):
            </span>
            {supplierInvoices.filter((inv) => inv.status === "Pending" || inv.status === "Partially Paid").length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <p className="text-emerald-700 font-bold text-sm flex items-center justify-center gap-1.5"><CheckCircle className="w-4 h-4 text-emerald-600" /> All Invoices Cleared!</p>
                <p className="text-slate-400 italic text-xs">No accounts payable balances are outstanding currently.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left font-sans text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b text-slate-600 font-extrabold uppercase text-[9px]">
                      <th className="p-3">Invoice Ref</th>
                      <th className="p-3">Beneficiary Supplier</th>
                      <th className="p-3">Associated PO</th>
                      <th className="p-3">Due Date</th>
                      <th className="p-3 text-right">Invoice Sum</th>
                      <th className="p-3 text-right text-emerald-700">Amount Paid</th>
                      <th className="p-3 text-right text-rose-800">Outstanding Balance</th>
                      <th className="p-3 text-center">Status</th>
                      <th className="p-3 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {supplierInvoices
                      .filter((inv) => inv.status === "Pending" || inv.status === "Partially Paid")
                      .map((inv) => {
                        const remaining = inv.totalAmount - (inv.paidAmount || 0);
                        return (
                          <tr 
                            key={inv.id} 
                            onClick={() => setSelectedInvoice(inv)}
                            className="border-b hover:bg-slate-50 cursor-pointer transition-colors group"
                          >
                            <td className="p-3 font-bold text-slate-900 group-hover:text-indigo-600">
                              {inv.id}
                            </td>
                            <td className="p-3">
                              <div className="font-semibold text-slate-800">{inv.supplierName}</div>
                              <div className="text-[10px] text-slate-400 font-mono mt-0.5">{inv.supplierId}</div>
                            </td>
                            <td className="p-3 font-semibold text-indigo-750 font-mono">{inv.purchaseOrderId}</td>
                            <td className="p-3 text-rose-700 font-medium whitespace-nowrap">{formatDate(inv.dueDate)}</td>
                            <td className="p-3 text-right font-semibold font-mono">KES {inv.totalAmount.toLocaleString()}</td>
                            <td className="p-3 text-right font-medium text-emerald-600 font-mono">
                              {inv.paidAmount ? `KES ${inv.paidAmount.toLocaleString()}` : "—"}
                            </td>
                            <td className="p-3 text-right font-black text-rose-800 font-mono">
                              KES {remaining.toLocaleString()}
                            </td>
                            <td className="p-3 text-center">
                              <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase whitespace-nowrap ${
                                inv.status === "Partially Paid" ? "bg-amber-100 text-amber-800" : "bg-rose-100 text-rose-800"
                              }`}>
                                {inv.status}
                              </span>
                            </td>
                            <td className="p-3 text-center" onClick={(e) => e.stopPropagation()}>
                              {canMakePayments ? (
                                <button 
                                  onClick={() => {
                                    setSelectedInvoice(inv);
                                    const rem = inv.totalAmount - (inv.paidAmount || 0);
                                    setPaymentAmountInput(rem > 0 ? rem.toString() : "");
                                  }}
                                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-1 px-3 rounded text-[10px] uppercase tracking-wider transition-colors shadow-2xs"
                                >
                                  Make Payment
                                </button>
                              ) : (
                                <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-500 font-bold px-2 py-1 rounded text-[9px] uppercase border border-slate-200" title="Only the Bursar / Accountant can make payments">
                                  <Lock className="w-3 h-3 text-slate-400" /> Bursar Only
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Secure Payment Overlay Dialog ("New Window of Payment" Modal) */}
          {selectedInvoice && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
              <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden animate-scaleUp">
                
                {/* Modal Header */}
                <div className="bg-slate-800 text-white p-4 flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <DollarSign className="w-5 h-5 text-emerald-400" />
                    <div>
                      <h3 className="text-sm font-extrabold uppercase tracking-wider leading-none">Make Payment Voucher</h3>
                      <p className="text-[10px] text-slate-300 mt-1">Authorizing disbursement release for Invoice {selectedInvoice.id}</p>
                    </div>
                  </div>
                  <button 
                    type="button" 
                    onClick={() => setSelectedInvoice(null)} 
                    className="text-slate-400 hover:text-white font-bold text-sm bg-slate-700/50 hover:bg-slate-700 h-7 w-7 rounded-full flex items-center justify-center transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Modal Body */}
                <form onSubmit={handleDisbursePaymentVoucher} className="p-5 space-y-4 text-xs font-sans">
                  
                  {/* Financial Statement Summary */}
                  {(() => {
                    const remaining = selectedInvoice.totalAmount - (selectedInvoice.paidAmount || 0);
                    return (
                      <>
                        <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3 border border-slate-200 rounded-xl">
                          <div>
                            <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block">Payee Supplier</span>
                            <strong className="text-xs text-slate-850 font-extrabold block mt-1 leading-snug">{selectedInvoice.supplierName}</strong>
                            <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">{selectedInvoice.id}</span>
                          </div>
                          <div>
                            <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block">Original Invoiced Sum</span>
                            <strong className="text-xs text-slate-600 font-medium block mt-1 font-mono">KES {selectedInvoice.totalAmount.toLocaleString()}</strong>
                            {selectedInvoice.paidAmount ? (
                              <span className="text-[10px] text-emerald-600 font-bold block mt-0.5">Paid: KES {selectedInvoice.paidAmount.toLocaleString()}</span>
                            ) : null}
                          </div>
                          <div className="text-right">
                            <span className="text-[8px] font-bold text-rose-800 uppercase tracking-widest block">Balance Outstanding</span>
                            <strong className="text-sm text-rose-800 font-black block mt-1 font-mono">KES {remaining.toLocaleString()}</strong>
                          </div>
                        </div>

                        {/* Interactive Payment Configuration Form */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          
                          {/* Account to Pay From */}
                          <div>
                            <label className="block text-slate-700 font-bold mb-1.5 uppercase tracking-wide text-[9px]">
                              Select School Account to Debit (Debit Source)
                            </label>
                            <select
                              value={payAccount}
                              onChange={(e) => setPayAccount(e.target.value)}
                              className="w-full bg-slate-50 p-2.5 border border-slate-300 rounded-lg text-slate-800 font-semibold focus:bg-white focus:ring-1 focus:ring-indigo-500"
                            >
                              <option value="CB-OPERATIONS">Operations Acc (KCB Bank) [Bal: KES 1,450,000]</option>
                              <option value="CB-TUITION">Tuition Fund Acc (Equity Bank) [Bal: KES 890,000]</option>
                              <option value="CB-INFRASTRUCTURE">Development Fund Acc (Co-op Bank) [Bal: KES 2,120,000]</option>
                              <option value="CB-MPESA">Safaricom Lipa Na M-Pesa Account [Bal: KES 430,000]</option>
                              <option value="CB-PETTY">School Petty Cash Safe [Bal: KES 75,000]</option>
                            </select>
                            <span className="text-[9px] text-slate-400 mt-1 block">
                              Chosen cash ledger will be immediately debited upon approval.
                            </span>
                          </div>

                          {/* Payment Method */}
                          <div>
                            <label className="block text-slate-700 font-bold mb-1.5 uppercase tracking-wide text-[9px]">
                              Financial Cash/Bank Channel
                            </label>
                            <select
                              value={payMethod}
                              onChange={(e) => setPayMethod(e.target.value as any)}
                              className="w-full bg-slate-50 p-2.5 border border-slate-300 rounded-lg text-slate-800 font-semibold focus:bg-white focus:ring-1 focus:ring-indigo-500"
                            >
                              <option value="Cheque">Cheque payment (Accounts Payable)</option>
                              <option value="Bank">Direct bank transfer / EFT</option>
                              <option value="M-Pesa">M-Pesa business till / Paybill</option>
                              <option value="Cash">Cash payout (Petty Cash Safe)</option>
                            </select>
                          </div>

                          {/* Reference Number */}
                          <div>
                            <label className="block text-slate-700 font-bold mb-1.5 uppercase tracking-wide text-[9px]">
                              Cheque Number / Mpesa Code Reference
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="e.g. CHQ-9930219 or MPESA-KFA9018"
                              value={payRefNo}
                              onChange={(e) => setPayRefNo(e.target.value)}
                              className="w-full bg-slate-50 p-2.5 border border-slate-300 rounded-lg text-slate-800 focus:bg-white focus:ring-1 focus:ring-indigo-500 font-mono font-bold"
                            />
                          </div>

                          {/* Amount to Disburse (With quick partial selectors) */}
                          <div>
                            <label className="block text-slate-700 font-bold mb-1.5 uppercase tracking-wide text-[9px]">
                              Amount to Disburse (Gross Invoice Value - KES)
                            </label>
                            <div className="relative">
                              <input
                                type="number"
                                step="0.01"
                                required
                                max={remaining}
                                min="1"
                                placeholder={`Max KES ${remaining}`}
                                value={paymentAmountInput}
                                onChange={(e) => setPaymentAmountInput(e.target.value)}
                                className="w-full bg-slate-50 p-2.5 border border-slate-300 rounded-lg text-slate-900 font-black font-mono focus:bg-white focus:ring-1 focus:ring-indigo-500 text-sm"
                              />
                            </div>
                            
                            {/* Preset Buttons for Partial or Full Payouts */}
                            <div className="flex gap-2 mt-1.5">
                              <button
                                type="button"
                                onClick={() => setPaymentAmountInput(remaining.toString())}
                                className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-700 rounded transition-colors"
                              >
                                Full: KES {remaining.toLocaleString()}
                              </button>
                              <button
                                type="button"
                                onClick={() => setPaymentAmountInput((remaining / 2).toFixed(2))}
                                className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-700 rounded transition-colors"
                              >
                                50% (Partial): KES {(remaining / 2).toLocaleString()}
                              </button>
                            </div>
                          </div>

                          {/* KRA Withholding Tax (WHT) Deduction Selector */}
                          <div className="sm:col-span-2 bg-slate-50 border border-slate-200 p-3 rounded-xl space-y-2">
                            <div className="flex items-center justify-between">
                              <label className="block text-slate-800 font-bold uppercase tracking-wide text-[10px]">
                                KRA Withholding Tax (WHT) Retained Agent Deduction
                              </label>
                              <span className="text-[10px] text-slate-500 font-mono">
                                School Withholding Tax Agent
                              </span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <select
                                value={payWhtRate}
                                onChange={(e) => setPayWhtRate(parseFloat(e.target.value) || 0)}
                                className="w-full bg-white p-2 border border-slate-300 rounded-lg text-slate-800 font-bold text-xs"
                              >
                                <option value="0">No Withholding Tax Deduction (0%)</option>
                                <option value="2">2% Withholding VAT (KRA WHT Agent)</option>
                                <option value="3">3% Withholding Income Tax (Goods & Supplies)</option>
                                <option value="5">5% Withholding Tax (Professional Services / Repairs)</option>
                              </select>

                              {(() => {
                                const gross = parseFloat(paymentAmountInput) || 0;
                                const whtAmt = Math.round(gross * (payWhtRate / 100));
                                const netPayable = gross - whtAmt;
                                return (
                                  <div className="bg-white p-2 border border-slate-200 rounded-lg flex items-center justify-between font-mono text-[11px]">
                                    <div>
                                      <span className="block text-[9px] text-slate-400 font-sans font-bold uppercase">WHT Retained for KRA:</span>
                                      <strong className="text-red-700 font-bold">KES {whtAmt.toLocaleString()}</strong>
                                    </div>
                                    <div className="text-right">
                                      <span className="block text-[9px] text-slate-400 font-sans font-bold uppercase">Net Cash to Supplier:</span>
                                      <strong className="text-emerald-700 font-black">KES {netPayable.toLocaleString()}</strong>
                                    </div>
                                  </div>
                                );
                              })()}
                            </div>
                          </div>

                        </div>
                      </>
                    );
                  })()}

                  {/* Modal Action Footer */}
                  <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setSelectedInvoice(null)}
                      className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition-colors leading-none"
                    >
                      Dismiss / Cancel
                    </button>
                    {canMakePayments ? (
                      <button
                        type="submit"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-6 rounded-lg leading-none shadow-sm transition-colors"
                      >
                        Authorize & Release Disbursement
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="bg-slate-200 text-slate-400 font-bold py-2.5 px-6 rounded-lg leading-none cursor-not-allowed inline-flex items-center gap-1.5"
                      >
                        <Lock className="w-3.5 h-3.5 text-slate-400" /> Payment Restricted (Bursar Only)
                      </button>
                    )}
                  </div>

                </form>
              </div>
            </div>
          )}

          {/* Historic Paid Vouchers registry */}
          <div className="bg-white border rounded-xl shadow-3xs overflow-hidden">
            <span className="p-3 font-extrabold text-slate-705 block uppercase text-[10px] bg-slate-100 border-b flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-slate-500" /> HISTORIC PAID VOUCHERS DISBURSEMENT REGISTRY:
            </span>
            <table className="w-full text-left font-sans text-xs">
              <thead>
                <tr className="bg-slate-55 border-b text-slate-600 font-extrabold uppercase text-[9px]">
                  <th className="p-2.5">PV Code</th>
                  <th className="p-2.5">Invoice code</th>
                  <th className="p-2.5">Supplier Payee</th>
                  <th className="p-2.5">Debit Account Source</th>
                  <th className="p-2.5">Cleared Date</th>
                  <th className="p-2.5">Payment Method</th>
                  <th className="p-2.5">Cheque / M-Pesa reference</th>
                  <th className="p-2.5 text-right font-mono">Cleared Amount</th>
                  <th className="p-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {paymentVouchers.map((p) => (
                  <tr key={p.id} className="border-b hover:bg-slate-50">
                    <td className="p-2.5 font-bold text-slate-900">{p.id}</td>
                    <td className="p-2.5 font-semibold text-slate-550">{p.invoiceId}</td>
                    <td className="p-2.5 text-slate-800 font-semibold">{p.supplierName}</td>
                    <td className="p-2.5 text-indigo-805 font-bold font-mono">
                      {p.paymentAccount || "CB-OPERATIONS"}
                    </td>
                    <td className="p-2.5 text-slate-605">{formatDate(p.paymentDate)}</td>
                    <td className="p-2.5 text-indigo-750 font-bold">{p.paymentMethod}</td>
                    <td className="p-2.5 text-slate-600 font-mono italic">{p.referenceNo}</td>
                    <td className="p-2.5 text-right font-bold text-slate-900 font-mono">KES {p.amount.toLocaleString()}</td>
                    <td className="p-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDownloadPvPdf(p)}
                        disabled={downloadingPdf === `pv-${p.id}`}
                        className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold px-2.5 py-1 rounded-lg border border-emerald-200 transition-colors inline-flex items-center gap-1 text-[10px]"
                        title="Download Official Payment Voucher PDF"
                      >
                        <Download className="w-3 h-3" />
                        <span>{downloadingPdf === `pv-${p.id}` ? "Generating..." : "PDF"}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB TAB 4: SUPPLIER ACCOUNTS & LEDGERS */}
      {activeSubTab === "supplier_ledgers" && (
        <div className="space-y-6 animate-scaleUp">
          <div className="bg-gradient-to-r from-indigo-900 via-slate-900 to-indigo-950 text-white rounded-xl p-5 shadow-sm border border-indigo-700/60 relative overflow-hidden">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/10 rounded-lg animate-pulse">
                <Users className="w-5 h-5 text-indigo-300" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold uppercase tracking-wider">Vendor Ledger Accounts Directory</h3>
                <p className="text-xs text-indigo-200 mt-1">
                  Comprehensive history of all supplier accounts, local purchase orders (LPOs), AP invoice claims, and historic cash/cheque disbursement logs.
                </p>
              </div>
            </div>
          </div>

          {/* Registered Vendor Accounts List / Table (Full Screen Width) */}
          <div className="bg-white border rounded-xl shadow-3xs overflow-hidden">
            <div className="p-3 bg-slate-100 border-b flex justify-between items-center flex-wrap gap-3">
              <span className="font-extrabold text-slate-705 uppercase text-[10px]">
                REGISTERED VENDOR ACCOUNTS ({filteredSuppliers.length}):
              </span>

              {/* Vendor Search Input */}
              <div className="relative w-72">
                <input
                  type="text"
                  placeholder="Filter vendor by name or ID..."
                  value={vendorSearchTerm}
                  onChange={(e) => setVendorSearchTerm(e.target.value)}
                  className="w-full text-xs pl-8 pr-3 py-1 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1.5" />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left font-sans text-xs">
                <thead>
                  <tr className="bg-slate-55 border-b text-slate-600 font-extrabold uppercase text-[9px]">
                    <th className="p-2.5">Vendor ID</th>
                    <th className="p-2.5">Vendor Merchant / Name</th>
                    <th className="p-2.5 text-center">Orders Placed</th>
                    <th className="p-2.5 text-right font-mono">Total Billed</th>
                    <th className="p-2.5 text-right font-mono">Total Disbursed</th>
                    <th className="p-2.5 text-right font-mono">Outstanding Balance</th>
                    <th className="p-2.5 text-center">Status</th>
                    <th className="p-2.5 text-center">Action / Statement</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSuppliers.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-400 italic text-xs">
                        No registered vendor accounts found matching your query.
                      </td>
                    </tr>
                  ) : (
                    filteredSuppliers.map((sup) => {
                      const isSelected = (selectedLedgerSupplierId || suppliers[0]?.id) === sup.id;
                      return (
                        <tr
                          key={sup.id}
                          onClick={() => setSelectedLedgerSupplierId(sup.id)}
                          className={`border-b hover:bg-slate-50 transition-colors cursor-pointer ${
                            isSelected ? "bg-indigo-50/60 font-medium" : ""
                          }`}
                        >
                          <td className="p-2.5 font-bold font-mono text-slate-900">{sup.id}</td>
                          <td className="p-2.5">
                            <strong className="text-slate-900 font-extrabold block text-xs">{sup.name}</strong>
                          </td>
                          <td className="p-2.5 text-center font-semibold text-slate-700">{sup.lposCount} LPOs</td>
                          <td className="p-2.5 text-right font-mono font-bold text-slate-800">
                            KES {sup.totalBilled.toLocaleString()}
                          </td>
                          <td className="p-2.5 text-right font-mono font-bold text-emerald-700">
                            KES {sup.totalPaid.toLocaleString()}
                          </td>
                          <td className="p-2.5 text-right font-mono font-black">
                            <span className={sup.totalOutstanding > 0 ? "text-amber-800" : "text-emerald-800"}>
                              KES {sup.totalOutstanding.toLocaleString()}
                            </span>
                          </td>
                          <td className="p-2.5 text-center">
                            {sup.totalOutstanding > 0 ? (
                              <span className="inline-block bg-amber-100 text-amber-900 text-[10px] font-black px-2.5 py-0.5 rounded-full whitespace-nowrap">
                                KES {sup.totalOutstanding.toLocaleString()} Pending
                              </span>
                            ) : (
                              <span className="inline-block bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap">
                                Settled
                              </span>
                            )}
                          </td>
                          <td className="p-2.5 text-center" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSelectedLedgerSupplierId(sup.id)}
                                className={`px-2.5 py-1 rounded text-[10px] font-extrabold uppercase transition-colors ${
                                  isSelected
                                    ? "bg-indigo-600 text-white shadow-2xs"
                                    : "bg-slate-200 hover:bg-slate-300 text-slate-700"
                                }`}
                              >
                                {isSelected ? "Active Ledger" : "Select"}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedLedgerSupplierId(sup.id);
                                  setVendorHistoryModalSupplierId(sup.id);
                                }}
                                className="bg-slate-800 hover:bg-slate-900 text-white font-bold px-2.5 py-1 rounded text-[10px] uppercase flex items-center gap-1 transition-all shadow-2xs"
                                title="Open full vendor transaction history popup"
                              >
                                <HistoryIcon className="w-3 h-3 text-indigo-300" />
                                <span>History</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Selected Supplier Ledger Sheet (Full Screen Width) */}
          <div className="space-y-4">
            {activeLedgerSupplier ? (
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                  {/* Ledger Header */}
                  <div className="bg-slate-50 border-b p-4 flex justify-between items-center flex-wrap gap-3">
                    <div>
                      <span className="text-[9px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded font-mono font-bold">{activeLedgerSupplier.id}</span>
                      <h3 className="text-base font-extrabold text-slate-900 mt-1">{activeLedgerSupplier.name}</h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">Unified financial statement of account ledgers.</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleDownloadVendorStatementPdf(activeLedgerSupplier, supplierLedgerTimeline)}
                        disabled={downloadingPdf === `vendor-${activeLedgerSupplier.id}`}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 transition-colors shadow-sm"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{downloadingPdf === `vendor-${activeLedgerSupplier.id}` ? "Generating..." : "Download PDF Statement"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setVendorHistoryModalSupplierId(activeLedgerSupplier.id)}
                        className="bg-slate-800 hover:bg-slate-900 text-white font-bold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 transition-colors"
                      >
                        <HistoryIcon className="w-3.5 h-3.5 text-indigo-300" />
                        <span>Pop-up Full Statement</span>
                      </button>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block uppercase font-bold">Consolidated Payable Balance</span>
                        <strong className={`text-lg font-black font-mono block leading-none mt-1 ${
                          activeLedgerSupplier.totalOutstanding > 0 ? "text-rose-800" : "text-emerald-700"
                        }`}>
                          KES {activeLedgerSupplier.totalOutstanding.toLocaleString()}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* Visual Stats Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 border-b text-xs font-sans">
                    <div className="p-4 border-r border-b sm:border-b-0 flex items-center gap-3 bg-slate-50/20">
                      <div className="p-2 bg-indigo-50 rounded-lg text-indigo-700">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase block font-semibold leading-none">Total Invoiced</span>
                        <strong className="text-slate-800 text-sm font-bold block mt-1 leading-none font-mono">
                          KES {activeLedgerSupplier.totalBilled.toLocaleString()}
                        </strong>
                        <span className="text-[9px] text-slate-500 mt-0.5 block">{activeLedgerSupplier.invoicesCount} Claims Received</span>
                      </div>
                    </div>

                    <div className="p-4 border-r border-b sm:border-b-0 flex items-center gap-3 bg-slate-50/20">
                      <div className="p-2 bg-emerald-50 rounded-lg text-emerald-700">
                        <Wallet className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase block font-semibold leading-none">Total Paid</span>
                        <strong className="text-emerald-800 text-sm font-bold block mt-1 leading-none font-mono">
                          KES {activeLedgerSupplier.totalPaid.toLocaleString()}
                        </strong>
                        <span className="text-[9px] text-emerald-600 mt-0.5 block font-medium">{activeLedgerSupplier.pvsCount} Payments Made</span>
                      </div>
                    </div>

                    <div className="p-4 flex items-center gap-3 bg-slate-50/20">
                      <div className={`p-2 rounded-lg ${activeLedgerSupplier.totalOutstanding > 0 ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>
                        <ClipboardList className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase block font-semibold leading-none">AP Liability</span>
                        <strong className={`text-sm font-bold block mt-1 leading-none font-mono ${
                          activeLedgerSupplier.totalOutstanding > 0 ? "text-rose-800" : "text-emerald-700"
                        }`}>
                          KES {activeLedgerSupplier.totalOutstanding.toLocaleString()}
                        </strong>
                        <span className="text-[9px] text-slate-500 mt-0.5 block font-medium">Outstanding Balance</span>
                      </div>
                    </div>
                  </div>

                  {/* Timeline History */}
                  <div className="p-4 space-y-4">
                    <span className="font-extrabold text-slate-700 text-xs block uppercase tracking-wide">Supplier Ledger Transaction History:</span>
                    {supplierLedgerTimeline.length === 0 ? (
                      <p className="text-slate-400 italic text-center py-10 text-xs">No recorded local purchase orders, invoices, or payouts for this vendor.</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-100 border-b text-slate-650 font-bold uppercase text-[9px] tracking-wide">
                              <th className="p-2.5">Date</th>
                              <th className="p-2.5">Transaction Details</th>
                              <th className="p-2.5">Document Type</th>
                              <th className="p-2.5 text-right font-mono">Billed / Committed</th>
                              <th className="p-2.5 text-right font-mono">Disbursed / Paid</th>
                              <th className="p-2.5 text-center">Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {supplierLedgerTimeline.map((evt) => {
                              return (
                                <tr key={`${evt.type}-${evt.id}`} className="border-b hover:bg-slate-50/50 transition-colors">
                                  <td className="p-2.5 text-slate-500 whitespace-nowrap font-medium">
                                    <div className="flex items-center gap-1.5">
                                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                      {formatDate(evt.date)}
                                    </div>
                                  </td>
                                  <td className="p-2.5">
                                    <strong className="text-slate-800 block text-xs font-bold leading-snug">{evt.title}</strong>
                                    <span className="text-[10px] text-slate-500 block leading-normal mt-0.5">{evt.description}</span>
                                  </td>
                                  <td className="p-2.5 font-bold whitespace-nowrap">
                                    <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${
                                      evt.type === "LPO" 
                                        ? "bg-blue-50 text-blue-700" 
                                        : evt.type === "Invoice" 
                                        ? "bg-amber-50 text-amber-700" 
                                        : "bg-emerald-50 text-emerald-700"
                                    }`}>
                                      {evt.type}
                                    </span>
                                  </td>
                                  <td className="p-2.5 text-right font-semibold font-mono text-slate-800">
                                    {evt.type !== "Payment" ? `KES ${evt.amount.toLocaleString()}` : "-"}
                                  </td>
                                  <td className="p-2.5 text-right font-black font-mono text-emerald-800">
                                    {evt.type === "Payment" ? `KES ${evt.amount.toLocaleString()}` : "-"}
                                  </td>
                                  <td className="p-2.5 text-center">
                                    <span className={`px-2 py-0.5 rounded-full text-[8px] font-extrabold ${
                                      evt.status === "Paid" || evt.status === "Cleared" || evt.status === "Completed"
                                        ? "bg-emerald-100 text-emerald-800"
                                        : evt.status === "Partially Paid" || evt.status === "Partially Delivered" || evt.status === "Sent"
                                        ? "bg-amber-100 text-amber-800"
                                        : "bg-rose-100 text-rose-800"
                                    }`}>
                                      {evt.status}
                                    </span>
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
              ) : (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center italic text-slate-400">
                  Select a vendor account from the table above to review detailed statements and ledgers.
                </div>
              )}
          </div>
        </div>
      )}

      {/* Vendor History Modal Popup */}
      {vendorHistoryModalSupplier && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 md:p-6 animate-fadeIn">
          <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-slate-200">
            {/* Modal Header */}
            <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-indigo-600/30 border border-indigo-400/30 rounded-xl text-indigo-300">
                  <Building2 className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] bg-indigo-500/30 text-indigo-200 font-mono font-bold px-2 py-0.5 rounded border border-indigo-400/30">
                      {vendorHistoryModalSupplier.id}
                    </span>
                    <h3 className="text-lg font-black text-white">{vendorHistoryModalSupplier.name}</h3>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">Comprehensive Vendor Account Statement & Transaction History</p>
                </div>
              </div>
              <button
                onClick={() => setVendorHistoryModalSupplierId(null)}
                className="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-slate-800 transition-colors"
                title="Close popup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Key Stats Bar */}
            <div className="bg-slate-50 border-b border-slate-200 p-4 grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-extrabold uppercase block">LPOs Placed</span>
                <strong className="text-sm font-black text-slate-900 mt-1 block">{vendorHistoryModalSupplier.lposCount} Orders</strong>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-extrabold uppercase block">Total Billed</span>
                <strong className="text-sm font-black text-slate-900 mt-1 block font-mono">KES {vendorHistoryModalSupplier.totalBilled.toLocaleString()}</strong>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-extrabold uppercase block">Total Disbursed</span>
                <strong className="text-sm font-black text-emerald-700 mt-1 block font-mono">KES {vendorHistoryModalSupplier.totalPaid.toLocaleString()}</strong>
              </div>
              <div className={`p-3 rounded-xl border ${vendorHistoryModalSupplier.totalOutstanding > 0 ? "bg-rose-50/80 border-rose-200" : "bg-emerald-50/80 border-emerald-200"}`}>
                <span className="text-[10px] text-slate-500 font-extrabold uppercase block">Payable Balance</span>
                <strong className={`text-sm font-black mt-1 block font-mono ${vendorHistoryModalSupplier.totalOutstanding > 0 ? "text-rose-800" : "text-emerald-800"}`}>
                  KES {vendorHistoryModalSupplier.totalOutstanding.toLocaleString()}
                </strong>
              </div>
            </div>

            {/* Transaction History Table */}
            <div className="p-5 flex-1 overflow-y-auto space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
                  <HistoryIcon className="w-4 h-4 text-indigo-600" />
                  Vendor Transaction History Log ({vendorModalTimeline.length} Record{vendorModalTimeline.length !== 1 ? "s" : ""})
                </h4>
                <span className="text-[10px] text-slate-400 font-medium">Sorted chronologically</span>
              </div>

              {vendorModalTimeline.length === 0 ? (
                <p className="text-slate-400 italic text-center py-12 text-xs">No recorded local purchase orders, invoices, or payouts for this vendor.</p>
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100 border-b text-slate-650 font-bold uppercase text-[9px] tracking-wide">
                        <th className="p-2.5">Date</th>
                        <th className="p-2.5">Doc / Ref</th>
                        <th className="p-2.5">Transaction Title & Description</th>
                        <th className="p-2.5 text-right font-mono">Billed / Committed</th>
                        <th className="p-2.5 text-right font-mono">Paid / Disbursed</th>
                        <th className="p-2.5 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {vendorModalTimeline.map((evt) => (
                        <tr key={`modal-${evt.type}-${evt.id}`} className="hover:bg-slate-50 transition-colors">
                          <td className="p-2.5 text-slate-600 font-medium whitespace-nowrap">
                            <div className="flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-slate-400" />
                              {formatDate(evt.date)}
                            </div>
                          </td>
                          <td className="p-2.5 font-bold whitespace-nowrap">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                              evt.type === "LPO" 
                                ? "bg-blue-50 text-blue-700 border border-blue-200" 
                                : evt.type === "Invoice" 
                                ? "bg-amber-50 text-amber-700 border border-amber-200" 
                                : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            }`}>
                              {evt.type}: {evt.id}
                            </span>
                          </td>
                          <td className="p-2.5">
                            <strong className="text-slate-900 block font-bold leading-tight">{evt.title}</strong>
                            <span className="text-[10px] text-slate-500 block mt-0.5">{evt.description}</span>
                          </td>
                          <td className="p-2.5 text-right font-mono font-bold text-slate-800">
                            {evt.type !== "Payment" ? `KES ${evt.amount.toLocaleString()}` : "-"}
                          </td>
                          <td className="p-2.5 text-right font-mono font-black text-emerald-700">
                            {evt.type === "Payment" ? `KES ${evt.amount.toLocaleString()}` : "-"}
                          </td>
                          <td className="p-2.5 text-center whitespace-nowrap">
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold ${
                              evt.status === "Paid" || evt.status === "Cleared" || evt.status === "Completed"
                                ? "bg-emerald-100 text-emerald-800"
                                : evt.status === "Partially Paid" || evt.status === "Partially Delivered" || evt.status === "Sent"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-rose-100 text-rose-800"
                            }`}>
                              {evt.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="bg-slate-50 border-t border-slate-200 p-4 flex items-center justify-between">
              <span className="text-[10px] text-slate-500 font-medium">Vendor ID: {vendorHistoryModalSupplier.id}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadVendorStatementPdf(vendorHistoryModalSupplier, vendorModalTimeline)}
                  disabled={downloadingPdf === `vendor-${vendorHistoryModalSupplier.id}`}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-3.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{downloadingPdf === `vendor-${vendorHistoryModalSupplier.id}` ? "Generating PDF..." : "Download PDF Statement"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" /> Print
                </button>
                <button
                  type="button"
                  onClick={() => setVendorHistoryModalSupplierId(null)}
                  className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-4 py-1.5 rounded-lg text-xs transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
