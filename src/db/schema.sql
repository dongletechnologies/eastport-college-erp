-- ============================================================================
-- DONGLE ANALYTICS SCHOLAR MANAGEMENT SYSTEM
-- PostgreSQL Database Schema for Novahost VPS Deployment
-- Database Name: dongle_scholar_db
-- Compatible with PostgreSQL 12+
-- ============================================================================

-- Enable UUID extension if required
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. SCHOOL PROFILE
CREATE TABLE IF NOT EXISTS school_profile (
  id VARCHAR(50) PRIMARY KEY DEFAULT 'school-1',
  name VARCHAR(255) NOT NULL,
  motto VARCHAR(255),
  address TEXT,
  phone VARCHAR(50),
  email VARCHAR(100),
  website VARCHAR(100),
  current_year_id VARCHAR(50),
  current_term_id VARCHAR(50),
  logo_url TEXT,
  education_system VARCHAR(50) DEFAULT 'cbc',
  nemis_code VARCHAR(100),
  moe_reg_number VARCHAR(100),
  kra_pin VARCHAR(50),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. USERS & ACCOUNTS (Super Admin, Admin, Principal, Teacher, Bursar, Parent, Student, Librarian, Security, Nurse, Store Manager, Transport, Hostel Warden, Auditor)
CREATE TABLE IF NOT EXISTS user_accounts (
  id VARCHAR(50) PRIMARY KEY,
  username VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL, -- Super Admin, School Admin, Principal, Teacher, Bursar, Parent, Student, Librarian, Store Manager, Transport Manager, Hostel Warden, Nurse, Receptionist, Security Guard, System Auditor
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(150),
  phone VARCHAR(50),
  avatar_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. ACADEMIC YEARS & TERMS
CREATE TABLE IF NOT EXISTS academic_years (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  is_active BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS academic_terms (
  id VARCHAR(50) PRIMARY KEY,
  year_id VARCHAR(50) REFERENCES academic_years(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  start_date DATE,
  end_date DATE,
  is_active BOOLEAN DEFAULT FALSE
);

-- 4. CLASSES & STREAMS
CREATE TABLE IF NOT EXISTS classes (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  academic_year_id VARCHAR(50) REFERENCES academic_years(id),
  class_teacher_id VARCHAR(50)
);

CREATE TABLE IF NOT EXISTS class_streams (
  id VARCHAR(50) PRIMARY KEY,
  class_id VARCHAR(50) REFERENCES classes(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL
);

-- 5. PARENTS & GUARDIANS
CREATE TABLE IF NOT EXISTS parents (
  id VARCHAR(50) PRIMARY KEY,
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(150),
  phone VARCHAR(50) NOT NULL,
  occupation VARCHAR(100),
  address TEXT,
  parent_portal_login VARCHAR(100)
);

-- 6. STUDENTS
CREATE TABLE IF NOT EXISTS students (
  id VARCHAR(50) PRIMARY KEY,
  admission_no VARCHAR(50) UNIQUE NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  gender VARCHAR(20) NOT NULL,
  date_of_birth DATE,
  class_id VARCHAR(50) REFERENCES classes(id),
  stream_id VARCHAR(50) REFERENCES class_streams(id),
  guardian_id VARCHAR(50) REFERENCES parents(id),
  medical_info JSONB DEFAULT '{}'::jsonb,
  previous_school TEXT,
  status VARCHAR(50) DEFAULT 'Active',
  photo_url TEXT,
  admission_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 7. STAFF (All roles)
CREATE TABLE IF NOT EXISTS staff (
  id VARCHAR(50) PRIMARY KEY,
  employee_no VARCHAR(50) UNIQUE NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(150),
  phone VARCHAR(50),
  gender VARCHAR(20),
  staff_type VARCHAR(50) NOT NULL, -- TEACHING / NON_TEACHING
  department_id VARCHAR(50),
  role VARCHAR(100), -- Librarian, Security Guard, Nurse, Store Manager, etc.
  date_of_joining DATE,
  status VARCHAR(50) DEFAULT 'Active',
  salary DECIMAL(12,2) DEFAULT 0.00,
  tsc_no VARCHAR(50)
);

-- 8. SUBJECTS
CREATE TABLE IF NOT EXISTS subjects (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  code VARCHAR(50) NOT NULL,
  curriculum_type VARCHAR(50) DEFAULT '8-4-4'
);

-- 9. EXAMS & MARKS (Real-time synchronization for Teachers & Parents)
CREATE TABLE IF NOT EXISTS exams (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  term_id VARCHAR(50) REFERENCES academic_terms(id),
  academic_year_id VARCHAR(50) REFERENCES academic_years(id),
  exam_date DATE,
  grading_type VARCHAR(50) DEFAULT '8-4-4'
);

CREATE TABLE IF NOT EXISTS exam_marks (
  id VARCHAR(100) PRIMARY KEY,
  exam_id VARCHAR(50) REFERENCES exams(id) ON DELETE CASCADE,
  student_id VARCHAR(50) REFERENCES students(id) ON DELETE CASCADE,
  subject_id VARCHAR(50) REFERENCES subjects(id),
  marks_obtained DECIMAL(5,2),
  rubric_value VARCHAR(100),
  remarks TEXT,
  entered_by VARCHAR(50),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 10. FEES & FINANCE LEDGERS (Bursar & Parent Real-Time Ledgers)
CREATE TABLE IF NOT EXISTS fee_bills (
  id VARCHAR(50) PRIMARY KEY,
  student_id VARCHAR(50) REFERENCES students(id) ON DELETE CASCADE,
  term_id VARCHAR(50) REFERENCES academic_terms(id),
  total_billed DECIMAL(12,2) NOT NULL,
  discount DECIMAL(12,2) DEFAULT 0.00,
  scholarship DECIMAL(12,2) DEFAULT 0.00,
  discount_reason TEXT,
  paid_amount DECIMAL(12,2) DEFAULT 0.00,
  balance DECIMAL(12,2) DEFAULT 0.00,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS fee_receipts (
  id VARCHAR(50) PRIMARY KEY,
  student_id VARCHAR(50) REFERENCES students(id),
  bill_id VARCHAR(50) REFERENCES fee_bills(id),
  amount_paid DECIMAL(12,2) NOT NULL,
  payment_method VARCHAR(50) NOT NULL, -- M-Pesa, Bank Transfer, Cash, Cheque
  reference_no VARCHAR(100) NOT NULL,
  date DATE DEFAULT CURRENT_DATE,
  received_by VARCHAR(100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 11. ATTENDANCE LOGS
CREATE TABLE IF NOT EXISTS student_attendance (
  id VARCHAR(50) PRIMARY KEY,
  student_id VARCHAR(50) REFERENCES students(id) ON DELETE CASCADE,
  class_id VARCHAR(50) REFERENCES classes(id),
  stream_id VARCHAR(50) REFERENCES class_streams(id),
  date DATE NOT NULL,
  status VARCHAR(50) NOT NULL, -- Present, Absent, Late, Excused
  remarks TEXT,
  sms_sent BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 12. LIBRARY CATALOG & BORROW LOGS (Librarian Role)
CREATE TABLE IF NOT EXISTS library_books (
  id VARCHAR(50) PRIMARY KEY,
  isbn VARCHAR(50),
  title VARCHAR(255) NOT NULL,
  author VARCHAR(255) NOT NULL,
  category VARCHAR(100),
  total_copies INT DEFAULT 1,
  available_copies INT DEFAULT 1,
  location_rack VARCHAR(50)
);

CREATE TABLE IF NOT EXISTS library_borrow_logs (
  id VARCHAR(50) PRIMARY KEY,
  book_id VARCHAR(50) REFERENCES library_books(id),
  borrower_id VARCHAR(50) NOT NULL, -- Student or Staff ID
  borrower_type VARCHAR(50) DEFAULT 'Student',
  issue_date DATE DEFAULT CURRENT_DATE,
  due_date DATE NOT NULL,
  return_date DATE,
  status VARCHAR(50) DEFAULT 'Borrowed', -- Borrowed, Returned, Overdue, Lost
  issued_by VARCHAR(50) -- Librarian ID
);

-- 13. RECEPTION & SECURITY GATEWAY LOGS (Security Guard & Receptionist Roles)
CREATE TABLE IF NOT EXISTS visitor_logs (
  id VARCHAR(50) PRIMARY KEY,
  visitor_name VARCHAR(255) NOT NULL,
  phone VARCHAR(50) NOT NULL,
  id_number VARCHAR(50),
  purpose TEXT NOT NULL,
  person_to_see VARCHAR(255),
  check_in_time TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  check_out_time TIMESTAMP WITH TIME ZONE,
  badge_number VARCHAR(50),
  gate_logged_by VARCHAR(50) -- Security Guard ID
);

-- 14. CLINIC & HEALTH LOGS (Nurse / Clinic Officer Role)
CREATE TABLE IF NOT EXISTS clinic_visits (
  id VARCHAR(50) PRIMARY KEY,
  patient_id VARCHAR(50) NOT NULL, -- Student or Staff
  patient_type VARCHAR(50) DEFAULT 'Student',
  symptoms TEXT NOT NULL,
  diagnosis TEXT,
  treatment_given TEXT,
  referred_to_hospital BOOLEAN DEFAULT FALSE,
  visit_time TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  attended_by VARCHAR(50) -- Nurse ID
);

-- 15. STORE & INVENTORY REQUISITIONS (Store Manager Role)
CREATE TABLE IF NOT EXISTS inventory_items (
  id VARCHAR(50) PRIMARY KEY,
  item_code VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  category VARCHAR(100),
  quantity_in_stock INT DEFAULT 0,
  unit_of_measure VARCHAR(50) DEFAULT 'Units',
  reorder_level INT DEFAULT 10
);

CREATE TABLE IF NOT EXISTS inventory_requisitions (
  id VARCHAR(50) PRIMARY KEY,
  department VARCHAR(100) NOT NULL,
  requested_by VARCHAR(100) NOT NULL,
  item_id VARCHAR(50) REFERENCES inventory_items(id),
  quantity INT NOT NULL,
  status VARCHAR(50) DEFAULT 'Pending', -- Pending, Approved, Issued, Rejected
  requested_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 16. TRANSPORT & ROUTE LOGS (Transport Manager Role)
CREATE TABLE IF NOT EXISTS transport_routes (
  id VARCHAR(50) PRIMARY KEY,
  route_name VARCHAR(150) NOT NULL,
  vehicle_reg VARCHAR(50) NOT NULL,
  driver_name VARCHAR(150),
  driver_phone VARCHAR(50),
  pickup_time TIME,
  monthly_charge DECIMAL(10,2) DEFAULT 0.00
);

-- 17. DORMITORIES & BOARDING LOGS (Hostel Warden Role)
CREATE TABLE IF NOT EXISTS dormitories (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  gender_allowed VARCHAR(20) NOT NULL,
  capacity INT NOT NULL,
  warden_in_charge VARCHAR(150)
);

-- 18. REAL-TIME ANNOUNCEMENTS & AUDIT LOGS
CREATE TABLE IF NOT EXISTS announcements (
  id VARCHAR(50) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  recipient_type VARCHAR(50) NOT NULL, -- All, Teachers, Parents, Students, Staff
  date DATE DEFAULT CURRENT_DATE,
  author VARCHAR(100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS system_audit_logs (
  id VARCHAR(50) PRIMARY KEY,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  user_name VARCHAR(150),
  role VARCHAR(50),
  action TEXT NOT NULL,
  module VARCHAR(100),
  ip_address VARCHAR(50)
);

-- INDEXES FOR MAXIMUM QUERY PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_student_class ON students(class_id, stream_id);
CREATE INDEX IF NOT EXISTS idx_exam_marks_lookup ON exam_marks(exam_id, student_id, subject_id);
CREATE INDEX IF NOT EXISTS idx_fee_receipts_student ON fee_receipts(student_id);
CREATE INDEX IF NOT EXISTS idx_attendance_date ON student_attendance(date, class_id);
CREATE INDEX IF NOT EXISTS idx_library_borrow_status ON library_borrow_logs(status, borrower_id);
CREATE INDEX IF NOT EXISTS idx_visitor_logs_checkin ON visitor_logs(check_in_time);
