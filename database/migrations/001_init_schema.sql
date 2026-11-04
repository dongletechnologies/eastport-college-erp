-- =============================================================================
-- Eastport International College Portal - Safe PostgreSQL DDL Migration
-- Migration 001: Initial Schema (Idempotent: CREATE TABLE IF NOT EXISTS)
-- =============================================================================

CREATE TABLE IF NOT EXISTS school_profiles (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  motto TEXT,
  address TEXT,
  postal_address TEXT,
  location TEXT,
  phone VARCHAR(100),
  email VARCHAR(100),
  website VARCHAR(100),
  current_year_id VARCHAR(32),
  current_term_id VARCHAR(32),
  logo_url TEXT,
  student_card_design VARCHAR(50),
  staff_card_design VARCHAR(50),
  theme_font VARCHAR(50),
  badge_style VARCHAR(50),
  report_card_design VARCHAR(50),
  transcript_design VARCHAR(50),
  education_system VARCHAR(50),
  school_category VARCHAR(50),
  nemis_code VARCHAR(100),
  moe_reg_number VARCHAR(100),
  kra_pin VARCHAR(50),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_accounts (
  id VARCHAR(64) PRIMARY KEY,
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  phone VARCHAR(100),
  role VARCHAR(100) NOT NULL,
  employee_no VARCHAR(100),
  admission_no VARCHAR(100),
  status VARCHAR(50) DEFAULT 'Active',
  password_hash TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS school_classes (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  academic_year_id VARCHAR(32),
  class_teacher_id VARCHAR(64),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS class_streams (
  id VARCHAR(64) PRIMARY KEY,
  class_id VARCHAR(64) REFERENCES school_classes(id) ON DELETE SET NULL,
  name VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS classrooms (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  code VARCHAR(50),
  capacity INT DEFAULT 40,
  exam_capacity INT DEFAULT 30,
  type VARCHAR(100),
  building VARCHAR(100),
  floor VARCHAR(50),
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

CREATE TABLE IF NOT EXISTS eastport_courses (
  id VARCHAR(64) PRIMARY KEY,
  code VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  school VARCHAR(100) NOT NULL,
  level VARCHAR(100) NOT NULL,
  duration VARCHAR(100) NOT NULL,
  exam_body VARCHAR(100) NOT NULL,
  kcse_prerequisite VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS students (
  id VARCHAR(64) PRIMARY KEY,
  admission_no VARCHAR(100) UNIQUE NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  gender VARCHAR(20) NOT NULL,
  date_of_birth DATE,
  class_id VARCHAR(64) REFERENCES school_classes(id) ON DELETE SET NULL,
  stream_id VARCHAR(64),
  guardian_id VARCHAR(64),
  guardian_name VARCHAR(255),
  guardian_phone VARCHAR(100),
  guardian_email VARCHAR(100),
  upi VARCHAR(100),
  knec_no VARCHAR(100),
  status VARCHAR(50) DEFAULT 'Active',
  admission_date DATE,
  photo_url TEXT,
  balance NUMERIC(12,2) DEFAULT 0.00,
  prepaid NUMERIC(12,2) DEFAULT 0.00,
  is_exam_debarred BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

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

CREATE TABLE IF NOT EXISTS staff (
  id VARCHAR(64) PRIMARY KEY,
  employee_no VARCHAR(100) UNIQUE NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(100),
  phone VARCHAR(100),
  gender VARCHAR(20),
  type VARCHAR(50) NOT NULL,
  department_id VARCHAR(64),
  role VARCHAR(100) NOT NULL,
  date_of_joining DATE,
  status VARCHAR(50) DEFAULT 'Active',
  leave_balance INT DEFAULT 30,
  salary NUMERIC(12,2) DEFAULT 0.00,
  photo_url TEXT,
  tsc_no VARCHAR(100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS timetable_entries (
  id VARCHAR(64) PRIMARY KEY,
  class_id VARCHAR(64) REFERENCES school_classes(id) ON DELETE CASCADE,
  stream_id VARCHAR(64),
  subject_id VARCHAR(64) REFERENCES subjects(id) ON DELETE CASCADE,
  staff_id VARCHAR(64) REFERENCES staff(id) ON DELETE CASCADE,
  room_id VARCHAR(64) REFERENCES classrooms(id) ON DELETE CASCADE,
  day_id VARCHAR(20) NOT NULL,
  period_id VARCHAR(50) NOT NULL,
  is_draft BOOLEAN DEFAULT FALSE,
  published BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS student_class_attendance (
  id VARCHAR(64) PRIMARY KEY,
  student_id VARCHAR(64) REFERENCES students(id) ON DELETE CASCADE,
  class_id VARCHAR(64),
  stream_id VARCHAR(64),
  date DATE NOT NULL,
  status VARCHAR(50) NOT NULL,
  marked_by_staff_id VARCHAR(64),
  remarks TEXT,
  attendance_source VARCHAR(100) DEFAULT 'Rollbook Manual',
  biometric_device_id VARCHAR(100)
);

CREATE TABLE IF NOT EXISTS exams (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  term_id VARCHAR(32) NOT NULL,
  academic_year_id VARCHAR(32) NOT NULL,
  exam_date DATE,
  grading_type VARCHAR(50) DEFAULT 'Tertiary'
);

CREATE TABLE IF NOT EXISTS exam_marks (
  id VARCHAR(64) PRIMARY KEY,
  exam_id VARCHAR(64) REFERENCES exams(id) ON DELETE CASCADE,
  student_id VARCHAR(64) REFERENCES students(id) ON DELETE CASCADE,
  subject_id VARCHAR(64) REFERENCES subjects(id) ON DELETE CASCADE,
  marks_obtained NUMERIC(5,2) NOT NULL,
  rubric_value VARCHAR(100),
  remarks TEXT,
  approval_status VARCHAR(50) DEFAULT 'Approved',
  submitted_by_teacher_id VARCHAR(64),
  submitted_by_teacher_name VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS fee_structures (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  academic_year_id VARCHAR(32) NOT NULL,
  term_id VARCHAR(32) NOT NULL,
  class_id VARCHAR(64),
  total_amount NUMERIC(12,2) NOT NULL
);

CREATE TABLE IF NOT EXISTS student_fee_bills (
  id VARCHAR(64) PRIMARY KEY,
  student_id VARCHAR(64) REFERENCES students(id) ON DELETE CASCADE,
  fee_structure_id VARCHAR(64),
  term_id VARCHAR(32) NOT NULL,
  bill_date DATE NOT NULL,
  total_billed NUMERIC(12,2) NOT NULL,
  total_paid NUMERIC(12,2) DEFAULT 0.00,
  balance_due NUMERIC(12,2) NOT NULL,
  status VARCHAR(50) DEFAULT 'Unpaid'
);

CREATE TABLE IF NOT EXISTS fee_receipts (
  id VARCHAR(64) PRIMARY KEY,
  receipt_no VARCHAR(100) UNIQUE NOT NULL,
  student_id VARCHAR(64) REFERENCES students(id) ON DELETE CASCADE,
  bill_id VARCHAR(64),
  payment_date DATE NOT NULL,
  amount_paid NUMERIC(12,2) NOT NULL,
  payment_method VARCHAR(50) NOT NULL,
  transaction_reference VARCHAR(100),
  received_by VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS school_expenses (
  id VARCHAR(64) PRIMARY KEY,
  expense_date DATE NOT NULL,
  category VARCHAR(100) NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  description TEXT,
  paid_to VARCHAR(255),
  approved_by VARCHAR(255)
);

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

-- Additive Schema Expansion
ALTER TABLE user_accounts ADD COLUMN IF NOT EXISTS is_read_only BOOLEAN DEFAULT FALSE;
ALTER TABLE user_accounts ADD COLUMN IF NOT EXISTS finance_access VARCHAR(50) DEFAULT 'none';

ALTER TABLE staff ADD COLUMN IF NOT EXISTS is_read_only BOOLEAN DEFAULT FALSE;
ALTER TABLE staff ADD COLUMN IF NOT EXISTS finance_access VARCHAR(50) DEFAULT 'none';

