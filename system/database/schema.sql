-- =============================================================================
-- Eastport International College (EITC) - VPS Production Database Schema
-- TVETA Accredited Institution | Registration: TVETA/REG/COLLEGE/00341
-- Kericho CBD Campus, Chai Plaza 2nd Floor
-- Optimized for PostgreSQL 14+ / 16+ on Linux VPS (Ubuntu / Debian / AlmaLinux / CentOS)
-- Fully Idempotent: Safe to execute on fresh install or existing database
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- -----------------------------------------------------------------------------
-- 1. INSTITUTION PROFILE & CAMPUS BRANDING
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS school_profiles (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(255) NOT NULL DEFAULT 'Eastport International College',
  motto TEXT DEFAULT 'Excellence in Professional Skills, Technology & Innovation',
  address TEXT DEFAULT 'Chai Plaza 2nd Floor (Kipchimatt Building), Kenyatta Street, P.O. Box 2112 - 20200, Kericho CBD (Next to I&M Bank)',
  postal_address TEXT DEFAULT 'P.O. Box 2112 - 20200, Kericho',
  location TEXT DEFAULT 'Kericho CBD, Kenya',
  phone VARCHAR(100) DEFAULT '0757 478 077 / 0787 185 959',
  email VARCHAR(100) DEFAULT 'Info@eastportinternationalcollege.ac.ke',
  website VARCHAR(100) DEFAULT 'eastportinternationalcollege.ac.ke',
  current_year_id VARCHAR(32) DEFAULT '2026',
  current_term_id VARCHAR(32) DEFAULT 'Y2026-T1',
  logo_url TEXT DEFAULT '/eastport_logo.png',
  student_card_design VARCHAR(50) DEFAULT 'navy',
  staff_card_design VARCHAR(50) DEFAULT 'navy',
  theme_font VARCHAR(50) DEFAULT 'academic',
  badge_style VARCHAR(50) DEFAULT 'bordered',
  report_card_design VARCHAR(50) DEFAULT 'academic-classic',
  transcript_design VARCHAR(50) DEFAULT 'academic-classic',
  education_system VARCHAR(50) DEFAULT 'tertiary',
  school_category VARCHAR(50) DEFAULT 'private',
  nemis_code VARCHAR(100) DEFAULT 'TVET-COL-10023',
  moe_reg_number VARCHAR(100) DEFAULT 'MOE/TVETA/2026/0341',
  kra_pin VARCHAR(50) DEFAULT 'P051234567A',
  kra_etims_device_id VARCHAR(100) DEFAULT 'KRA-ETIMS-2026-003',
  cambridge_centre_number VARCHAR(100) DEFAULT 'KE123',
  gender_type VARCHAR(50) DEFAULT 'co-ed',
  school_type VARCHAR(50) DEFAULT 'mixed',
  kra_tax_compliance_status VARCHAR(50) DEFAULT 'Compliant',
  kra_etims_environment VARCHAR(50) DEFAULT 'production',
  paybill_number VARCHAR(50) DEFAULT '888880',
  bank_name VARCHAR(100) DEFAULT 'NCBA Bank Kenya PLC',
  bank_account_no VARCHAR(100) DEFAULT '010203040506',
  bank_branch VARCHAR(100) DEFAULT 'Kericho Branch',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------------------------------
-- 2. USER ACCOUNTS & RBAC SECURITY
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_accounts (
  id VARCHAR(64) PRIMARY KEY,
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  phone VARCHAR(100),
  role VARCHAR(100) NOT NULL,
  employee_no VARCHAR(100),
  admission_no VARCHAR(100),
  status VARCHAR(50) DEFAULT 'Active',
  password_hash TEXT DEFAULT '$2a$10$EastportSecureHashPlaceholder',
  raw_password_hint VARCHAR(100) DEFAULT '1234',
  must_change_password BOOLEAN DEFAULT FALSE,
  is_first_login BOOLEAN DEFAULT TRUE,
  avatar_url TEXT,
  permissions JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  last_login TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_users_email ON user_accounts(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON user_accounts(role);
CREATE INDEX IF NOT EXISTS idx_users_phone ON user_accounts(phone);

-- -----------------------------------------------------------------------------
-- 3. ACADEMIC STRUCTURE (Schools, Courses, Classes, Streams, Rooms, Subjects)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS eastport_schools (
  id VARCHAR(64) PRIMARY KEY,
  code VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  dean_name VARCHAR(255),
  description TEXT,
  color VARCHAR(50) DEFAULT '#0f172a',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS eastport_courses (
  id VARCHAR(64) PRIMARY KEY,
  code VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  school VARCHAR(100) NOT NULL,
  level VARCHAR(100) NOT NULL, -- Artisan, Certificate, Diploma, Short Course
  duration VARCHAR(100) NOT NULL,
  exam_body VARCHAR(100) NOT NULL, -- TVET-CDACC, KNEC, NITA, KNAI, HRMPEB, KASNEB
  kcse_prerequisite VARCHAR(100) NOT NULL,
  tuition_fee NUMERIC(12,2) DEFAULT 22000.00,
  has_special_discount BOOLEAN DEFAULT FALSE,
  discount_type VARCHAR(20) DEFAULT 'percentage',
  discount_value NUMERIC(10,2) DEFAULT 0.00,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_courses_code ON eastport_courses(code);
CREATE INDEX IF NOT EXISTS idx_courses_school ON eastport_courses(school);

CREATE TABLE IF NOT EXISTS school_classes (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  academic_year_id VARCHAR(32) DEFAULT '2026',
  class_teacher_id VARCHAR(64),
  course_id VARCHAR(64) REFERENCES eastport_courses(id) ON DELETE SET NULL,
  capacity INT DEFAULT 40,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS class_streams (
  id VARCHAR(64) PRIMARY KEY,
  class_id VARCHAR(64) REFERENCES school_classes(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS classrooms (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  code VARCHAR(50),
  capacity INT DEFAULT 40,
  exam_capacity INT DEFAULT 30,
  type VARCHAR(100) DEFAULT 'Lecture Hall',
  building VARCHAR(100) DEFAULT 'Main Campus Block A',
  floor VARCHAR(50) DEFAULT '2nd Floor',
  status VARCHAR(50) DEFAULT 'Active'
);

CREATE TABLE IF NOT EXISTS subjects (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  code VARCHAR(50) NOT NULL,
  curriculum_type VARCHAR(100) DEFAULT 'Tertiary',
  school_department VARCHAR(100),
  qualification_level VARCHAR(100),
  examining_body VARCHAR(100),
  kcse_prerequisite VARCHAR(100),
  duration VARCHAR(100),
  units INT DEFAULT 1,
  hours INT DEFAULT 40,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_subjects_code ON subjects(code);

-- -----------------------------------------------------------------------------
-- 4. APPLICANTS & ADMISSION PIPELINE
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS applicants (
  id VARCHAR(64) PRIMARY KEY,
  lead_id VARCHAR(64),
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(100),
  phone VARCHAR(100) NOT NULL,
  gender VARCHAR(20),
  date_of_birth DATE,
  national_id_or_birth_cert VARCHAR(100),
  kcse_index_no VARCHAR(100),
  kcse_mean_grade VARCHAR(10),
  kcse_year VARCHAR(10),
  program_applied VARCHAR(255) NOT NULL,
  course_code VARCHAR(50),
  intake_term VARCHAR(50) DEFAULT 'January 2026',
  study_mode VARCHAR(50) DEFAULT 'Regular / Full-time',
  campus VARCHAR(100) DEFAULT 'Kericho CBD Campus',
  hostel_required BOOLEAN DEFAULT FALSE,
  guardian_name VARCHAR(255),
  guardian_phone VARCHAR(100),
  guardian_email VARCHAR(100),
  guardian_relation VARCHAR(100),
  county_of_residence VARCHAR(100),
  sub_county VARCHAR(100),
  postal_address VARCHAR(255),
  application_fee_paid BOOLEAN DEFAULT FALSE,
  application_fee_ref VARCHAR(100),
  status VARCHAR(50) DEFAULT 'Pending Review', -- Pending Review, Shortlisted, Admitted, Rejected, Enrolled
  review_notes TEXT,
  reviewed_by VARCHAR(255),
  reviewed_at TIMESTAMP WITH TIME ZONE,
  admission_number_assigned VARCHAR(100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_applicants_phone ON applicants(phone);
CREATE INDEX IF NOT EXISTS idx_applicants_status ON applicants(status);
CREATE INDEX IF NOT EXISTS idx_applicants_program ON applicants(program_applied);

-- -----------------------------------------------------------------------------
-- 5. PARENTS & REGISTERED STUDENTS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS parents (
  id VARCHAR(64) PRIMARY KEY,
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(100),
  phone VARCHAR(100) NOT NULL,
  occupation VARCHAR(100),
  address TEXT,
  parent_portal_login VARCHAR(100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_parents_phone ON parents(phone);

CREATE TABLE IF NOT EXISTS students (
  id VARCHAR(64) PRIMARY KEY,
  admission_no VARCHAR(100) UNIQUE NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  gender VARCHAR(20) NOT NULL,
  date_of_birth DATE,
  phone VARCHAR(100),
  email VARCHAR(150),
  national_id VARCHAR(50),
  class_id VARCHAR(64) REFERENCES school_classes(id) ON DELETE SET NULL,
  stream_id VARCHAR(64),
  course_name VARCHAR(255),
  school_department VARCHAR(255),
  guardian_id VARCHAR(64) REFERENCES parents(id) ON DELETE SET NULL,
  guardian_name VARCHAR(255),
  guardian_phone VARCHAR(100),
  guardian_email VARCHAR(100),
  upi VARCHAR(100),
  knec_no VARCHAR(100),
  tveta_reg_no VARCHAR(100),
  status VARCHAR(50) DEFAULT 'Active', -- Active, Completed, Deferred, Suspended, Alumni
  admission_date DATE DEFAULT CURRENT_DATE,
  photo_url TEXT,
  balance NUMERIC(12,2) DEFAULT 0.00,
  prepaid NUMERIC(12,2) DEFAULT 0.00,
  is_exam_debarred BOOLEAN DEFAULT FALSE,
  hostel_room_no VARCHAR(50),
  medical_conditions TEXT,
  emergency_contact_name VARCHAR(255),
  emergency_contact_phone VARCHAR(100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_students_adm ON students(admission_no);
CREATE INDEX IF NOT EXISTS idx_students_phone ON students(phone);
CREATE INDEX IF NOT EXISTS idx_students_class ON students(class_id);
CREATE INDEX IF NOT EXISTS idx_students_status ON students(status);

-- -----------------------------------------------------------------------------
-- 6. FACULTY, TRAINERS & ADMINISTRATIVE STAFF
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS staff (
  id VARCHAR(64) PRIMARY KEY,
  employee_no VARCHAR(100) UNIQUE NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(100),
  phone VARCHAR(100),
  gender VARCHAR(20),
  type VARCHAR(50) NOT NULL DEFAULT 'Teaching', -- Teaching, Non-Teaching, Management, Support
  department_id VARCHAR(64),
  role VARCHAR(100) NOT NULL,
  qualification VARCHAR(255),
  specialization VARCHAR(255),
  date_of_joining DATE DEFAULT CURRENT_DATE,
  status VARCHAR(50) DEFAULT 'Active',
  leave_balance INT DEFAULT 30,
  salary NUMERIC(12,2) DEFAULT 0.00,
  bank_account_no VARCHAR(100),
  bank_name VARCHAR(100),
  kra_pin VARCHAR(50),
  nssf_no VARCHAR(50),
  nhif_no VARCHAR(50),
  tsc_no VARCHAR(100),
  photo_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_staff_empno ON staff(employee_no);
CREATE INDEX IF NOT EXISTS idx_staff_role ON staff(role);

-- -----------------------------------------------------------------------------
-- 7. EXAMINATIONS, SCORES & TRANSCRIPTS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS exams (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  term_id VARCHAR(32) NOT NULL,
  academic_year_id VARCHAR(32) NOT NULL,
  exam_date DATE DEFAULT CURRENT_DATE,
  grading_type VARCHAR(50) DEFAULT 'Tertiary', -- Tertiary, TVET-CDACC, KNEC, Grade Scale
  status VARCHAR(50) DEFAULT 'Published'
);

CREATE TABLE IF NOT EXISTS exam_marks (
  id VARCHAR(64) PRIMARY KEY,
  exam_id VARCHAR(64) REFERENCES exams(id) ON DELETE CASCADE,
  student_id VARCHAR(64) REFERENCES students(id) ON DELETE CASCADE,
  subject_id VARCHAR(64) REFERENCES subjects(id) ON DELETE CASCADE,
  marks_obtained NUMERIC(5,2) NOT NULL,
  grade VARCHAR(10),
  gpa NUMERIC(4,2),
  rubric_value VARCHAR(100),
  remarks TEXT,
  approval_status VARCHAR(50) DEFAULT 'Approved',
  submitted_by_teacher_id VARCHAR(64),
  submitted_by_teacher_name VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_marks_student ON exam_marks(student_id);
CREATE INDEX IF NOT EXISTS idx_marks_subject ON exam_marks(subject_id);
CREATE INDEX IF NOT EXISTS idx_marks_exam ON exam_marks(exam_id);

-- -----------------------------------------------------------------------------
-- 8. VOTEHEADS, FEE BILLING & RECEIPTING LEDGER
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS voteheads (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  ipsas_code VARCHAR(50) NOT NULL,
  category VARCHAR(100) DEFAULT 'Operating Income',
  description TEXT,
  is_standard_mandatory BOOLEAN DEFAULT FALSE,
  default_amount NUMERIC(12,2) DEFAULT 0.00,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS fee_structures (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  academic_year_id VARCHAR(32) NOT NULL,
  term_id VARCHAR(32) NOT NULL,
  class_id VARCHAR(64),
  total_amount NUMERIC(12,2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS fee_structure_items (
  id VARCHAR(64) PRIMARY KEY,
  fee_structure_id VARCHAR(64) REFERENCES fee_structures(id) ON DELETE CASCADE,
  votehead_id VARCHAR(64) REFERENCES voteheads(id) ON DELETE CASCADE,
  votehead_name VARCHAR(255) NOT NULL,
  amount NUMERIC(12,2) NOT NULL
);

CREATE TABLE IF NOT EXISTS student_fee_bills (
  id VARCHAR(64) PRIMARY KEY,
  student_id VARCHAR(64) REFERENCES students(id) ON DELETE CASCADE,
  fee_structure_id VARCHAR(64),
  term_id VARCHAR(32) NOT NULL,
  academic_year_id VARCHAR(32) DEFAULT '2026',
  bill_date DATE NOT NULL,
  total_billed NUMERIC(12,2) NOT NULL,
  discount NUMERIC(12,2) DEFAULT 0.00,
  scholarship NUMERIC(12,2) DEFAULT 0.00,
  discount_reason TEXT,
  paid_amount NUMERIC(12,2) DEFAULT 0.00,
  balance NUMERIC(12,2) NOT NULL,
  status VARCHAR(50) DEFAULT 'PARTIAL', -- PAID, PARTIAL, OVERDUE, CANCELLED
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_bills_student ON student_fee_bills(student_id);

CREATE TABLE IF NOT EXISTS fee_receipts (
  id VARCHAR(64) PRIMARY KEY,
  student_id VARCHAR(64) REFERENCES students(id) ON DELETE CASCADE,
  bill_id VARCHAR(64),
  amount_paid NUMERIC(12,2) NOT NULL,
  payment_method VARCHAR(50) NOT NULL DEFAULT 'M-Pesa', -- M-Pesa, Bank Transfer, Cash, Cheque
  reference_no VARCHAR(100) UNIQUE NOT NULL,
  date DATE NOT NULL,
  received_by VARCHAR(255) NOT NULL,
  payer_name VARCHAR(255),
  account_paid_to VARCHAR(100),
  payment_reason TEXT DEFAULT 'Tuition & Academic Fees',
  votehead_account VARCHAR(50),
  fee_item_id VARCHAR(64),
  notes TEXT,
  is_reversed BOOLEAN DEFAULT FALSE,
  reverse_reason TEXT,
  reversed_date DATE,
  reversed_by VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_receipts_ref ON fee_receipts(reference_no);
CREATE INDEX IF NOT EXISTS idx_receipts_student ON fee_receipts(student_id);
CREATE INDEX IF NOT EXISTS idx_receipts_date ON fee_receipts(date DESC);

CREATE TABLE IF NOT EXISTS receipt_votehead_allocations (
  id VARCHAR(64) PRIMARY KEY,
  receipt_id VARCHAR(64) REFERENCES fee_receipts(id) ON DELETE CASCADE,
  votehead_id VARCHAR(64) REFERENCES voteheads(id) ON DELETE CASCADE,
  votehead_name VARCHAR(255) NOT NULL,
  votehead_code VARCHAR(50),
  allocated_amount NUMERIC(12,2) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_alloc_receipt ON receipt_votehead_allocations(receipt_id);

-- -----------------------------------------------------------------------------
-- 9. M-PESA DARAJA STK LOGS & SUSPENSE TRANSACTIONS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS mpesa_stk_logs (
  id VARCHAR(64) PRIMARY KEY,
  checkout_request_id VARCHAR(100) UNIQUE NOT NULL,
  merchant_request_id VARCHAR(100),
  student_id VARCHAR(64),
  student_name VARCHAR(255),
  phone VARCHAR(50) NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  account_reference VARCHAR(100),
  status VARCHAR(50) DEFAULT 'PENDING', -- PENDING, COMPLETED, FAILED, TIMED_OUT
  mpesa_receipt_no VARCHAR(100),
  failure_reason TEXT,
  fee_item_id VARCHAR(64),
  fee_item_name VARCHAR(255),
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  reconciled_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_stk_checkout ON mpesa_stk_logs(checkout_request_id);
CREATE INDEX IF NOT EXISTS idx_stk_receipt ON mpesa_stk_logs(mpesa_receipt_no);
CREATE INDEX IF NOT EXISTS idx_stk_status ON mpesa_stk_logs(status);

CREATE TABLE IF NOT EXISTS suspense_transactions (
  id VARCHAR(64) PRIMARY KEY,
  transaction_ref VARCHAR(100) UNIQUE NOT NULL,
  payment_channel VARCHAR(100) DEFAULT 'M-Pesa Paybill 888880',
  payer_name VARCHAR(255),
  phone_number VARCHAR(100),
  account_number_keyed VARCHAR(100),
  amount NUMERIC(12,2) NOT NULL,
  transaction_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  status VARCHAR(50) DEFAULT 'UNRESOLVED', -- UNRESOLVED, RESOLVED, REFUNDED
  resolved_student_id VARCHAR(64) REFERENCES students(id) ON DELETE SET NULL,
  resolved_student_adm VARCHAR(100),
  resolved_by VARCHAR(255),
  resolution_notes TEXT,
  resolved_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_suspense_ref ON suspense_transactions(transaction_ref);
CREATE INDEX IF NOT EXISTS idx_suspense_status ON suspense_transactions(status);

-- -----------------------------------------------------------------------------
-- 10. SCHOOL EXPENDITURES & CASH DISBURSEMENTS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS school_expenses (
  id VARCHAR(64) PRIMARY KEY,
  category VARCHAR(100) NOT NULL, -- Teaching Materials, Salaries, Food, Utilities, Maintenance, Admin
  amount NUMERIC(12,2) NOT NULL,
  date DATE NOT NULL,
  description TEXT NOT NULL,
  approved_by VARCHAR(255) NOT NULL,
  paid_to VARCHAR(255),
  account_debited_from VARCHAR(100) DEFAULT 'NCBA Operating Account',
  voucher_no VARCHAR(100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_expenses_category ON school_expenses(category);
CREATE INDEX IF NOT EXISTS idx_expenses_date ON school_expenses(date DESC);

-- -----------------------------------------------------------------------------
-- 11. CAMPUS HOSTELS, ROOMS & BED OCCUPANCY
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS hostel_blocks (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  gender_allowed VARCHAR(20) NOT NULL, -- Male, Female, Mixed
  warden_name VARCHAR(255),
  warden_phone VARCHAR(100),
  total_rooms INT DEFAULT 20
);

CREATE TABLE IF NOT EXISTS hostel_rooms (
  id VARCHAR(64) PRIMARY KEY,
  block_id VARCHAR(64) REFERENCES hostel_blocks(id) ON DELETE CASCADE,
  room_number VARCHAR(50) NOT NULL,
  capacity INT DEFAULT 4,
  current_occupancy INT DEFAULT 0,
  termly_fee NUMERIC(12,2) DEFAULT 12000.00,
  status VARCHAR(50) DEFAULT 'Available' -- Available, Full, Maintenance
);

CREATE TABLE IF NOT EXISTS hostel_allocations (
  id VARCHAR(64) PRIMARY KEY,
  student_id VARCHAR(64) REFERENCES students(id) ON DELETE CASCADE,
  room_id VARCHAR(64) REFERENCES hostel_rooms(id) ON DELETE CASCADE,
  academic_year_id VARCHAR(32) DEFAULT '2026',
  term_id VARCHAR(32) DEFAULT 'Y2026-T1',
  bed_number INT DEFAULT 1,
  check_in_date DATE DEFAULT CURRENT_DATE,
  check_out_date DATE,
  status VARCHAR(50) DEFAULT 'Active'
);

-- -----------------------------------------------------------------------------
-- 12. LIBRARY BOOKS CATALOG & CIRCULATION
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS library_books (
  id VARCHAR(64) PRIMARY KEY,
  isbn VARCHAR(50),
  title VARCHAR(255) NOT NULL,
  author VARCHAR(255) NOT NULL,
  category VARCHAR(100) NOT NULL,
  copies_total INT DEFAULT 5,
  copies_available INT DEFAULT 5,
  shelf_location VARCHAR(100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS library_borrows (
  id VARCHAR(64) PRIMARY KEY,
  book_id VARCHAR(64) REFERENCES library_books(id) ON DELETE CASCADE,
  student_id VARCHAR(64) REFERENCES students(id) ON DELETE CASCADE,
  borrow_date DATE DEFAULT CURRENT_DATE,
  due_date DATE NOT NULL,
  return_date DATE,
  status VARCHAR(50) DEFAULT 'Borrowed', -- Borrowed, Returned, Overdue, Lost
  fine_amount NUMERIC(10,2) DEFAULT 0.00
);

-- -----------------------------------------------------------------------------
-- 13. DIRECT MESSAGES, SMS & NOTIFICATIONS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS direct_messages (
  id VARCHAR(64) PRIMARY KEY,
  sender_id VARCHAR(64) NOT NULL,
  sender_name VARCHAR(255) NOT NULL,
  recipient_id VARCHAR(64) NOT NULL,
  recipient_phone VARCHAR(50),
  recipient_name VARCHAR(255),
  message TEXT NOT NULL,
  channel VARCHAR(50) DEFAULT 'SMS', -- SMS, IN_APP, EMAIL
  status VARCHAR(50) DEFAULT 'SENT', -- QUEUED, SENT, DELIVERED, FAILED
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_messages_recipient ON direct_messages(recipient_id);

CREATE TABLE IF NOT EXISTS announcements (
  id VARCHAR(64) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  author_name VARCHAR(255) NOT NULL,
  target_audience VARCHAR(100) DEFAULT 'All', -- All, Students, Staff, Parents
  priority VARCHAR(50) DEFAULT 'Normal',
  expires_at DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------------------------------
-- 14. IMMUTABLE SYSTEM AUDIT LOGS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS system_audit_logs (
  id VARCHAR(64) PRIMARY KEY,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  user_name VARCHAR(255) NOT NULL,
  user_role VARCHAR(100) NOT NULL,
  action TEXT NOT NULL,
  module VARCHAR(100) NOT NULL,
  details JSONB,
  ip_address VARCHAR(50) DEFAULT '127.0.0.1'
);

CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON system_audit_logs(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_module ON system_audit_logs(module);

-- -----------------------------------------------------------------------------
-- 15. ACADEMIC TIMETABLES & LECTURER ALLOCATIONS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS timetable_entries (
  id VARCHAR(64) PRIMARY KEY,
  class_id VARCHAR(64),
  stream_id VARCHAR(64),
  subject_id VARCHAR(64),
  staff_id VARCHAR(64),
  room_id VARCHAR(64),
  day_id VARCHAR(10) NOT NULL,
  period_id VARCHAR(10) NOT NULL,
  is_draft BOOLEAN DEFAULT FALSE,
  published BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_timetable_staff ON timetable_entries(staff_id);
CREATE INDEX IF NOT EXISTS idx_timetable_day_period ON timetable_entries(day_id, period_id);
CREATE INDEX IF NOT EXISTS idx_timetable_class ON timetable_entries(class_id);

-- -----------------------------------------------------------------------------
-- 16. COLLEGE MASTER DATA STORES (Document Engine for all 38 Collections)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS app_data_stores (
  key VARCHAR(255) PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_app_data_stores_updated ON app_data_stores(updated_at DESC);

-- -----------------------------------------------------------------------------
-- 17. HIGH-PERFORMANCE M-PESA TRANSACTIONS LEDGER
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS mpesa_transactions (
  id VARCHAR(255) PRIMARY KEY,
  mpesa_receipt VARCHAR(100),
  phone VARCHAR(50),
  amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  student_adm_no VARCHAR(100),
  student_id VARCHAR(100),
  student_name VARCHAR(255),
  raw_payload JSONB,
  status VARCHAR(50) DEFAULT 'PROCESSED',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_mpesa_tx_receipt ON mpesa_transactions(mpesa_receipt);
CREATE INDEX IF NOT EXISTS idx_mpesa_tx_student_adm ON mpesa_transactions(student_adm_no);
CREATE INDEX IF NOT EXISTS idx_mpesa_tx_status ON mpesa_transactions(status);
CREATE INDEX IF NOT EXISTS idx_mpesa_tx_created ON mpesa_transactions(created_at DESC);

-- -----------------------------------------------------------------------------
-- 18. ADDITIVE SCHEMA EXPANSION (Zero-Downtime Safe Column Additions)
-- -----------------------------------------------------------------------------
ALTER TABLE user_accounts ADD COLUMN IF NOT EXISTS is_read_only BOOLEAN DEFAULT FALSE;
ALTER TABLE user_accounts ADD COLUMN IF NOT EXISTS finance_access VARCHAR(50) DEFAULT 'none';

ALTER TABLE staff ADD COLUMN IF NOT EXISTS is_read_only BOOLEAN DEFAULT FALSE;
ALTER TABLE staff ADD COLUMN IF NOT EXISTS finance_access VARCHAR(50) DEFAULT 'none';

-- -----------------------------------------------------------------------------
-- 19. RECONCILIATION: ENSURE ALL STUDENTS HAVE VALID ADMISSION DATE
-- -----------------------------------------------------------------------------
UPDATE students
SET admission_date = CASE 
  WHEN admission_no LIKE '%/026%' OR admission_no LIKE '%/26%' THEN '2026-01-12'::date
  ELSE '2025-01-13'::date
END
WHERE admission_date IS NULL;


