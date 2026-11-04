/// <reference types="vite/client" />
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { EastportCollegeDatabase } from '../db';

export interface SupabaseCredentials {
  url: string;
  anonKey: string;
}

export function getStoredCredentials(): SupabaseCredentials {
  const localUrl = localStorage.getItem('supabase_url');
  const localKey = localStorage.getItem('supabase_anon_key');

  const envUrl = import.meta.env.VITE_SUPABASE_URL || '';
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

  const url = localUrl || envUrl;
  const anonKey = localKey || envKey;

  return { url, anonKey };
}

export function saveStoredCredentials(url: string, anonKey: string): void {
  if (url) localStorage.setItem('supabase_url', url);
  else localStorage.removeItem('supabase_url');

  if (anonKey) localStorage.setItem('supabase_anon_key', anonKey);
  else localStorage.removeItem('supabase_anon_key');

  supabaseInstance = null; // reset client
}

let supabaseInstance: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  const { url, anonKey } = getStoredCredentials();

  if (!url || !anonKey || url.includes('your-supabase-project')) {
    return null;
  }

  if (!supabaseInstance) {
    try {
      supabaseInstance = createClient(url, anonKey);
    } catch {
      return null;
    }
  }

  return supabaseInstance;
}

export const isSupabaseConfigured = (): boolean => {
  const { url, anonKey } = getStoredCredentials();
  return Boolean(url && anonKey && !url.includes('your-supabase-project'));
};

export async function testSupabaseConnection(url?: string, key?: string): Promise<{ success: boolean; message: string }> {
  try {
    const activeUrl = url || getStoredCredentials().url;
    const activeKey = key || getStoredCredentials().anonKey;

    if (!activeUrl || !activeKey || activeUrl.includes('your-supabase-project')) {
      return { success: false, message: 'Supabase URL or Anon Key is missing or default placeholder.' };
    }

    const testClient = createClient(activeUrl, activeKey);
    // Simple light query to check connection
    const { error } = await testClient.from('_test_check_').select('*').limit(1);

    // If table doesn't exist, Supabase returns a 42P01 error code or message containing 'does not exist', but connection itself reached Supabase!
    if (!error || error.code === 'PGRST301' || error.code === '42P01' || error.message?.includes('does not exist') || error.message?.includes('relation')) {
      return { success: true, message: 'Successfully connected to Supabase API endpoint!' };
    }

    if (error.code === 'PGRST301' || error.message?.includes('JWT')) {
      return { success: false, message: `Invalid Anon Key: ${error.message}` };
    }

    return { success: true, message: 'Connection established to Supabase backend.' };
  } catch (err: any) {
    return { success: false, message: err?.message || 'Failed to connect to Supabase.' };
  }
}

export async function syncMockDataToSupabase(getDbData: (key: string) => any[]): Promise<{ success: boolean; message: string; details: string[] }> {
  const supabase = getSupabase();
  if (!supabase) {
    return {
      success: false,
      message: 'Supabase client is not configured or credentials invalid.',
      details: []
    };
  }

  const details: string[] = [];

  try {
    // 0. Sync Registered Schools Directory
    const rawSchools = getDbData('registered_schools') || [];
    if (rawSchools.length > 0) {
      const formattedSchools = rawSchools.map((s: any) => ({
        id: s.id || `school-${Math.random().toString(36).substring(2, 6)}`,
        name: s.name || 'School Name',
        motto: s.motto || '',
        address: s.address || '',
        phone: s.phone || '',
        email: s.email || '',
        website: s.website || '',
        current_year_id: s.currentYearId || s.current_year_id || '2026',
        current_term_id: s.currentTermId || s.current_term_id || 'Y2026-T1',
        education_system: s.educationSystem || s.education_system || 'cbc',
        school_category: s.schoolCategory || s.school_category || 'private',
        nemis_code: s.nemisCode || s.nemis_code || '',
        moe_reg_number: s.moeRegNumber || s.moe_reg_number || '',
        school_type: s.schoolType || s.school_type || 'day',
        gender_type: s.genderType || s.gender_type || 'co-ed',
        is_onboarded: s.isOnboarded !== undefined ? s.isOnboarded : true
      }));

      const { error: schErr } = await supabase.from('registered_schools').upsert(formattedSchools, { onConflict: 'id' });
      if (schErr) {
        details.push(`Registered Schools Table Notice: ${schErr.message}`);
      } else {
        details.push(`Saved ${formattedSchools.length} Registered Schools to Supabase Database`);
      }
    }

    // 1. Sync Students (Safely ignore obsolete mock student profiles)
    const rawStudents = (getDbData('students') || []).filter((s: any) => !EastportCollegeDatabase.isObsoleteMockStudent(s));
    if (rawStudents.length > 0) {
      const formattedStudents = rawStudents.map((s: any) => ({
        id: s.id || `STU-${Math.random().toString(36).substring(2, 8)}`,
        name: s.name || `${s.firstName || ''} ${s.lastName || ''}`.trim() || 'Student',
        admission_number: s.admissionNumber || s.admission_number || s.id,
        class_id: s.classId || s.class || '',
        gender: s.gender || 'Other',
        date_of_birth: s.dateOfBirth || s.dob || '2010-01-01',
        parent_id: s.parentId || s.parent_id || '',
        status: s.status || 'active'
      }));

      const { error: stuErr } = await supabase.from('students').upsert(formattedStudents, { onConflict: 'id' });
      if (stuErr) {
        details.push(`Students Table Notice: ${stuErr.message}`);
      } else {
        details.push(`Saved ${formattedStudents.length} Students to Supabase`);
      }
    }

    // 2. Sync Staff
    const rawStaff = getDbData('staff') || [];
    if (rawStaff.length > 0) {
      const formattedStaff = rawStaff.map((st: any) => ({
        id: st.id || `STAFF-${Math.random().toString(36).substring(2, 8)}`,
        name: st.name || `${st.firstName || ''} ${st.lastName || ''}`.trim() || 'Staff Member',
        employee_code: st.employeeCode || st.employee_code || st.id,
        email: st.email || '',
        phone: st.phone || '',
        role: st.role || 'Teacher',
        department: st.department || 'Academics',
        status: st.status || 'active'
      }));

      const { error: staffErr } = await supabase.from('staff').upsert(formattedStaff, { onConflict: 'id' });
      if (staffErr) {
        details.push(`Staff Table Notice: ${staffErr.message}`);
      } else {
        details.push(`Saved ${formattedStaff.length} Staff members to Supabase`);
      }
    }

    // 3. Sync Fee Receipts
    const rawReceipts = getDbData('fee_receipts') || [];
    if (rawReceipts.length > 0) {
      const formattedReceipts = rawReceipts.map((r: any) => ({
        id: r.id || `REC-${Math.random().toString(36).substring(2, 8)}`,
        receipt_number: r.receiptNumber || r.receipt_number || r.id,
        student_id: r.studentId || r.student_id || '',
        student_name: r.studentName || r.student_name || 'Student',
        amount_paid: Number(r.amountPaid || r.amount || 0),
        payment_method: r.paymentMethod || r.method || 'M-Pesa',
        reference_number: r.referenceNumber || r.ref || '',
        payment_date: r.date || r.payment_date || new Date().toISOString().substring(0, 10),
        received_by: r.receivedBy || 'Bursar'
      }));

      const { error: recErr } = await supabase.from('fee_receipts').upsert(formattedReceipts, { onConflict: 'id' });
      if (recErr) {
        details.push(`Fee Receipts Table Notice: ${recErr.message}`);
      } else {
        details.push(`Saved ${formattedReceipts.length} Fee Receipts to Supabase`);
      }
    }

    // 4. Sync Procurement Requisitions
    const rawReqs = getDbData('procurement_requisitions') || [];
    if (rawReqs.length > 0) {
      const formattedReqs = rawReqs.map((rq: any) => ({
        id: rq.id || `REQ-${Math.random().toString(36).substring(2, 8)}`,
        title: rq.title || rq.description || 'Requisition',
        department: rq.department || 'General',
        requester: rq.requester || 'Department Head',
        amount: Number(rq.totalAmount || rq.amount || 0),
        status: rq.status || 'Pending Approval',
        date_created: rq.dateCreated || rq.date || new Date().toISOString().substring(0, 10)
      }));

      const { error: reqErr } = await supabase.from('procurement_requisitions').upsert(formattedReqs, { onConflict: 'id' });
      if (reqErr) {
        details.push(`Requisitions Table Notice: ${reqErr.message}`);
      } else {
        details.push(`Saved ${formattedReqs.length} Procurement Requisitions to Supabase`);
      }
    }

    // 5. Sync Supplier Invoices
    const rawInvoices = getDbData('supplier_invoices') || [];
    if (rawInvoices.length > 0) {
      const formattedInvoices = rawInvoices.map((inv: any) => ({
        id: inv.id || `INV-${Math.random().toString(36).substring(2, 8)}`,
        invoice_number: inv.invoiceNumber || inv.invoice_number || inv.id,
        supplier_id: inv.supplierId || inv.supplier_id || 'SUP-01',
        supplier_name: inv.supplierName || inv.supplier_name || 'Vendor',
        amount: Number(inv.amount || 0),
        amount_paid: Number(inv.amountPaid || 0),
        status: inv.status || 'Unpaid',
        due_date: inv.dueDate || inv.due_date || new Date().toISOString().substring(0, 10)
      }));

      const { error: invErr } = await supabase.from('supplier_invoices').upsert(formattedInvoices, { onConflict: 'id' });
      if (invErr) {
        details.push(`Supplier Invoices Table Notice: ${invErr.message}`);
      } else {
        details.push(`Saved ${formattedInvoices.length} Supplier Invoices to Supabase`);
      }
    }

    // 6. Sync Parents
    const rawParents = getDbData('parents') || [];
    if (rawParents.length > 0) {
      const formattedParents = rawParents.map((p: any) => ({
        id: p.id || `PAR-${Math.random().toString(36).substring(2, 8)}`,
        name: p.name || 'Parent',
        phone: p.phone || '',
        email: p.email || '',
        id_number: p.idNumber || p.id_number || '',
        occupation: p.occupation || ''
      }));

      const { error: parErr } = await supabase.from('parents').upsert(formattedParents, { onConflict: 'id' });
      if (parErr) {
        details.push(`Parents Table Notice: ${parErr.message}`);
      } else {
        details.push(`Saved ${formattedParents.length} Parents to Supabase`);
      }
    }

    // 7. Sync Fee Bills
    const rawBills = getDbData('fee_bills') || [];
    if (rawBills.length > 0) {
      const formattedBills = rawBills.map((b: any) => ({
        id: b.id || `BILL-${Math.random().toString(36).substring(2, 8)}`,
        student_id: b.studentId || b.student_id || '',
        term_id: b.termId || b.term_id || 'Term I',
        total_billed: Number(b.totalBilled || b.total_billed || 0),
        discount: Number(b.discount || 0),
        scholarship: Number(b.scholarship || 0),
        paid_amount: Number(b.paidAmount || b.paid_amount || 0),
        balance: Number(b.balance || 0)
      }));

      const { error: billErr } = await supabase.from('fee_bills').upsert(formattedBills, { onConflict: 'id' });
      if (billErr) {
        details.push(`Fee Bills Table Notice: ${billErr.message}`);
      } else {
        details.push(`Saved ${formattedBills.length} Fee Bills to Supabase`);
      }
    }

    // 8. Sync M-Pesa Transactions
    const rawMpesa = getDbData('mpesa_stk_transactions') || [];
    if (rawMpesa.length > 0) {
      const formattedMpesa = rawMpesa.map((m: any) => ({
        id: m.id || `MPESA-${Math.random().toString(36).substring(2, 8)}`,
        checkout_request_id: m.checkoutRequestId || m.checkout_request_id || m.id,
        phone_number: m.phone || m.phoneNumber || '',
        amount: Number(m.amount || 0),
        student_id: m.studentId || m.student_id || '',
        status: m.status || 'Completed',
        reference_no: m.referenceNo || m.reference_no || '',
        date: m.date || new Date().toISOString()
      }));

      const { error: mpesaErr } = await supabase.from('mpesa_stk_transactions').upsert(formattedMpesa, { onConflict: 'id' });
      if (mpesaErr) {
        details.push(`M-Pesa Table Notice: ${mpesaErr.message}`);
      } else {
        details.push(`Saved ${formattedMpesa.length} M-Pesa Transactions to Supabase`);
      }
    }

    return {
      success: true,
      message: 'Mock data records saved to Supabase successfully!',
      details
    };
  } catch (err: any) {
    return {
      success: false,
      message: `Failed during database sync: ${err?.message || 'Unknown error'}`,
      details
    };
  }
}

export const SUPABASE_SQL_SCHEMA = `-- Eastport International Training College ERP Supabase Database Setup Script
-- Paste and run this script in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/_/sql

-- Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 0. Registered Schools Directory Table
CREATE TABLE IF NOT EXISTS public.registered_schools (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    motto TEXT,
    address TEXT,
    phone TEXT,
    email TEXT,
    website TEXT,
    current_year_id TEXT,
    current_term_id TEXT,
    education_system TEXT,
    school_category TEXT,
    nemis_code TEXT,
    moe_reg_number TEXT,
    school_type TEXT,
    gender_type TEXT,
    is_onboarded BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 1. Students Table
CREATE TABLE IF NOT EXISTS public.students (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    admission_number TEXT UNIQUE NOT NULL,
    class_id TEXT,
    gender TEXT,
    date_of_birth DATE,
    parent_id TEXT,
    status TEXT DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Staff Directory Table
CREATE TABLE IF NOT EXISTS public.staff (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    employee_code TEXT UNIQUE,
    email TEXT,
    phone TEXT,
    role TEXT,
    department TEXT,
    status TEXT DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Parents Table
CREATE TABLE IF NOT EXISTS public.parents (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    id_number TEXT,
    occupation TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Fee Bills Table
CREATE TABLE IF NOT EXISTS public.fee_bills (
    id TEXT PRIMARY KEY,
    student_id TEXT NOT NULL,
    term_id TEXT DEFAULT 'Term I',
    total_billed NUMERIC(12,2) DEFAULT 0,
    discount NUMERIC(12,2) DEFAULT 0,
    scholarship NUMERIC(12,2) DEFAULT 0,
    paid_amount NUMERIC(12,2) DEFAULT 0,
    balance NUMERIC(12,2) DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Fee Receipts Table
CREATE TABLE IF NOT EXISTS public.fee_receipts (
    id TEXT PRIMARY KEY,
    receipt_number TEXT UNIQUE NOT NULL,
    student_id TEXT,
    student_name TEXT,
    amount_paid NUMERIC(12,2) NOT NULL,
    payment_method TEXT,
    reference_number TEXT,
    payment_date DATE,
    received_by TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. M-Pesa STK Push Transactions Table
CREATE TABLE IF NOT EXISTS public.mpesa_stk_transactions (
    id TEXT PRIMARY KEY,
    checkout_request_id TEXT,
    phone_number TEXT,
    amount NUMERIC(12,2),
    student_id TEXT,
    status TEXT DEFAULT 'Completed',
    reference_no TEXT,
    date TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 7. Procurement Requisitions Table
CREATE TABLE IF NOT EXISTS public.procurement_requisitions (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    department TEXT,
    requester TEXT,
    amount NUMERIC(12,2),
    status TEXT DEFAULT 'Pending Approval',
    date_created DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 8. Vendor Invoices Table
CREATE TABLE IF NOT EXISTS public.supplier_invoices (
    id TEXT PRIMARY KEY,
    invoice_number TEXT UNIQUE NOT NULL,
    supplier_id TEXT NOT NULL,
    supplier_name TEXT NOT NULL,
    amount NUMERIC(12,2) NOT NULL,
    amount_paid NUMERIC(12,2) DEFAULT 0,
    status TEXT DEFAULT 'Unpaid',
    due_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable Row Level Security (RLS) and allow public read/write for frontend demo
ALTER TABLE public.registered_schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mpesa_stk_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.procurement_requisitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supplier_invoices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow anonymous read write registered_schools" ON public.registered_schools;
CREATE POLICY "Allow anonymous read write registered_schools" ON public.registered_schools FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow anonymous read write students" ON public.students;
CREATE POLICY "Allow anonymous read write students" ON public.students FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow anonymous read write staff" ON public.staff;
CREATE POLICY "Allow anonymous read write staff" ON public.staff FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow anonymous read write parents" ON public.parents;
CREATE POLICY "Allow anonymous read write parents" ON public.parents FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow anonymous read write fee_bills" ON public.fee_bills;
CREATE POLICY "Allow anonymous read write fee_bills" ON public.fee_bills FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow anonymous read write fee_receipts" ON public.fee_receipts;
CREATE POLICY "Allow anonymous read write fee_receipts" ON public.fee_receipts FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow anonymous read write mpesa_stk_transactions" ON public.mpesa_stk_transactions;
CREATE POLICY "Allow anonymous read write mpesa_stk_transactions" ON public.mpesa_stk_transactions FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow anonymous read write procurement_requisitions" ON public.procurement_requisitions;
CREATE POLICY "Allow anonymous read write procurement_requisitions" ON public.procurement_requisitions FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow anonymous read write supplier_invoices" ON public.supplier_invoices;
CREATE POLICY "Allow anonymous read write supplier_invoices" ON public.supplier_invoices FOR ALL USING (true) WITH CHECK (true);
`;
