import React, { useState, useEffect } from "react";
import {
  X,
  Plus,
  Edit,
  Trash2,
  CheckCircle2,
  BookOpen,
  Layers,
  Search,
  Clock,
  Calendar,
  Sliders,
  Link2,
  Globe,
  Copy,
  Sparkles,
  Check,
  ArrowRight,
  ChevronDown,
  GraduationCap,
  Filter,
  Share2,
  AlertCircle,
  HelpCircle,
  FileText,
  Target,
  Zap,
  Wrench,
  Building2,
  Lock
} from "lucide-react";
import { EastportCourse, CourseUnit } from "../types";
import { EastportCollegeDatabase } from "../db";

export interface CourseUnitsModalProps {
  course: EastportCourse | {
    id: string;
    code: string;
    name: string;
    school?: string;
    level?: string;
    duration?: string;
    examBody?: string;
    tuitionFee?: number;
  };
  allCourses?: EastportCourse[];
  onSelectCourse?: (course: EastportCourse) => void;
  onClose?: () => void;
  onUnitsUpdated?: (courseId: string, units: CourseUnit[]) => void;
  embedded?: boolean;
}

// Generate realistic default modular units based on course code / department
export function getDefaultCourseUnits(courseId: string, courseCode: string, courseName: string): CourseUnit[] {
  const code = (courseCode || "").toUpperCase();
  const name = (courseName || "").toLowerCase();
  const id = courseId || ("CRS-" + code);

  // 1. HEALTH & SOCIAL SCIENCES
  if (
    code.includes("HLTH") || code.includes("CNA") || code.includes("NURS") || code.includes("HEALTH") ||
    code.includes("CARE") || code.includes("PTT") || code.includes("HSS") || code.includes("SWCD") ||
    code.includes("COUNS") || code.includes("NUT") || code.includes("PHLEB") ||
    name.includes("theatre") || name.includes("perioperative") || name.includes("caregiver") ||
    name.includes("health") || name.includes("nursing") || name.includes("social work") ||
    name.includes("nutrition") || name.includes("counseling") || name.includes("phlebotomy")
  ) {
    if (code.includes("PTT") || name.includes("theatre") || name.includes("perioperative")) {
      return [
        {
          id: "U-" + code + "-101",
          courseId: id,
          courseCode: code,
          unitCode: code + "-101",
          unitTitle: "Perioperative Theatre Principles & Surgical Asepsis",
          unitType: "Core Competency",
          creditHours: 60,
          termOffered: "Year 1 Term 1",
          examType: "TVET CDACC Summative & Internal Practical",
          passingScore: 60,
          trainerLecturer: "Senior Theatre Technologist",
          description: "Surgical scrubbing, gowning, gloving, sterile field maintenance, and theatre zoning."
        },
        {
          id: "U-" + code + "-102",
          courseId: id,
          courseCode: code,
          unitCode: code + "-102",
          unitTitle: "Surgical Instrumentation, Sterilization & Autoclaving",
          unitType: "Workshop Practical",
          creditHours: 60,
          termOffered: "Year 1 Term 1",
          examType: "Hands-on Instrumentation Assessment",
          passingScore: 65,
          trainerLecturer: "CSSD Specialist Instructor",
          description: "Surgical instrument identification, packing, chemical disinfection, and steam sterilization."
        },
        {
          id: "U-" + code + "-103",
          courseId: id,
          courseCode: code,
          unitCode: code + "-103",
          unitTitle: "Anaesthesia Assistance, Patient Positioning & Monitoring",
          unitType: "Core Competency",
          creditHours: 60,
          termOffered: "Year 1 Term 2",
          examType: "OSCE Clinical Practical Exam",
          passingScore: 60,
          trainerLecturer: "Anaesthetist / Health Faculty",
          description: "Endotracheal intubation assistance, vital monitoring, gas cylinders, and recovery room care."
        },
        {
          id: "U-" + code + "-BC01",
          courseId: id,
          courseCode: code,
          unitCode: "BC-01",
          unitTitle: "Medical Law, Ethics & Patient Safety in Surgery",
          unitType: "Basic Competency",
          creditHours: 30,
          termOffered: "Year 1 Term 1",
          examType: "Written Assessment Exam",
          passingScore: 50,
          trainerLecturer: "Medical Ethics Faculty",
          description: "Informed consent, surgical checklists, patient confidentiality, and incident reporting."
        },
        {
          id: "U-" + code + "-ATT",
          courseId: id,
          courseCode: code,
          unitCode: code + "-ATT",
          unitTitle: "Operation Theatre Clinical Hospital Practicum",
          unitType: "Industrial Attachment",
          creditHours: 180,
          termOffered: "Year 2 Term 2",
          examType: "Theatre In-Charge Logbook Defense",
          passingScore: 65,
          trainerLecturer: "Hospital Clinical Preceptor",
          description: "Hands-on scrubbing and circulating duties in major surgical theatres under certified surgeons."
        }
      ];
    }

    return [
      {
        id: "U-" + code + "-101",
        courseId: id,
        courseCode: code,
        unitCode: code + "-101",
        unitTitle: "Fundamentals of Healthcare & Patient Care Principles",
        unitType: "Core Competency",
        creditHours: 60,
        termOffered: "Year 1 Term 1",
        examType: "TVET CDACC Summative & Internal Practical",
        passingScore: 60,
        trainerLecturer: "Nursing & Health Sciences Faculty",
        description: "Vital signs monitoring, patient hygiene, bed-making, infection prevention, and mobility support."
      },
      {
        id: "U-" + code + "-102",
        courseId: id,
        courseCode: code,
        unitCode: code + "-102",
        unitTitle: "Human Anatomy, Physiology & Pathology Basics",
        unitType: "Core Competency",
        creditHours: 60,
        termOffered: "Year 1 Term 1",
        examType: "KNEC / CDACC Modular Written Exam",
        passingScore: 50,
        trainerLecturer: "Medical Sciences Dept",
        description: "Cardiovascular, respiratory, digestive, endocrine, and musculoskeletal systems in healthcare."
      },
      {
        id: "U-" + code + "-103",
        courseId: id,
        courseCode: code,
        unitCode: code + "-103",
        unitTitle: "First Aid, Emergency CPR & BLS Certification",
        unitType: "Workshop Practical",
        creditHours: 45,
        termOffered: "Year 1 Term 2",
        examType: "Practical Hands-On Assessment",
        passingScore: 70,
        trainerLecturer: "Emergency Medical Trainer",
        description: "Choking management, trauma triage, CPR/AED protocols, burns, fractures, and emergency resuscitation."
      },
      {
        id: "U-" + code + "-BC01",
        courseId: id,
        courseCode: code,
        unitCode: "BC-01",
        unitTitle: "Workplace Communication & Caregiving Professional Ethics",
        unitType: "Basic Competency",
        creditHours: 30,
        termOffered: "Year 1 Term 1",
        examType: "Continuous Assessment Portfolio (CAT)",
        passingScore: 50,
        trainerLecturer: "Ethics & Counseling Faculty",
        description: "Patient confidentiality, empathetic communication, elderly patient psychology, and palliative care."
      },
      {
        id: "U-" + code + "-CU01",
        courseId: id,
        courseCode: code,
        unitCode: "CU-01",
        unitTitle: "Digital Literacy & Health Records Informatics",
        unitType: "Common Unit",
        creditHours: 30,
        termOffered: "Year 1 Term 2",
        examType: "Practical Lab Assessment",
        passingScore: 50,
        trainerLecturer: "ICT Faculty",
        description: "Electronic health records (EHR), hospital information systems, spreadsheet tracking, and data security."
      },
      {
        id: "U-" + code + "-PRAC",
        courseId: id,
        courseCode: code,
        unitCode: code + "-PRAC",
        unitTitle: "Clinical Skills Lab Demonstration & Simulation",
        unitType: "Workshop Practical",
        creditHours: 90,
        termOffered: "Year 1 Term 2",
        examType: "OSCE Clinical Practical Exam",
        passingScore: 65,
        trainerLecturer: "Senior Clinical Instructor",
        description: "Intravenous setups, catheter care, wound dressing, patient feeding, and medication administration assistance."
      },
      {
        id: "U-" + code + "-ATT",
        courseId: id,
        courseCode: code,
        unitCode: code + "-ATT",
        unitTitle: "Hospital / Healthcare Facility Industrial Attachment",
        unitType: "Industrial Attachment",
        creditHours: 160,
        termOffered: "Year 1 Term 3",
        examType: "Hospital Supervisor Evaluation & Logbook Defense",
        passingScore: 60,
        trainerLecturer: "Hospital Attachment Coordinator",
        description: "3-Month mandatory hospital ward rotation, clinical rounds, daily logbook verification, and oral defense."
      }
    ];
  }

  // 2. ICT & COMMUNICATION
  if (
    code.includes("ICT") || code.includes("COMP") || code.includes("SOFT") || code.includes("DIGI") ||
    code.includes("DICT") || code.includes("CS") || code.includes("GRAPH") || code.includes("WEB") ||
    code.includes("BBIT") || code.includes("CAD") || code.includes("CCTV") ||
    name.includes("computer") || name.includes("software") || name.includes("programming") ||
    name.includes("graphic") || name.includes("digital") || name.includes("information technology")
  ) {
    return [
      {
        id: "U-" + code + "-101",
        courseId: id,
        courseCode: code,
        unitCode: code + "-101",
        unitTitle: "Computer Systems Architecture & Operating Systems",
        unitType: "Basic Competency",
        creditHours: 45,
        termOffered: "Year 1 Term 1",
        examType: "TVET CDACC Practical Lab Assessment",
        passingScore: 50,
        trainerLecturer: "ICT Systems Faculty",
        description: "OS internals, Linux/Windows CLI, word processing, spreadsheets, presentation software, and PC maintenance."
      },
      {
        id: "U-" + code + "-102",
        courseId: id,
        courseCode: code,
        unitCode: code + "-102",
        unitTitle: "Structured & Object-Oriented Programming (Java / Python)",
        unitType: "Core Competency",
        creditHours: 60,
        termOffered: "Year 1 Term 1",
        examType: "KNEC / CDACC Practical Programming Exam",
        passingScore: 50,
        trainerLecturer: "Software Engineering Faculty",
        description: "Data types, loops, OOP classes, inheritance, polymorphism, GUI development, and algorithm design."
      },
      {
        id: "U-" + code + "-103",
        courseId: id,
        courseCode: code,
        unitCode: code + "-103",
        unitTitle: "Relational Database Management Systems & SQL",
        unitType: "Core Competency",
        creditHours: 60,
        termOffered: "Year 1 Term 2",
        examType: "Hands-on Project & Practical Exam",
        passingScore: 55,
        trainerLecturer: "Database Administrator",
        description: "ER modeling, normalization 1NF-3NF, PostgreSQL/MySQL queries, indexes, triggers, and transactions."
      },
      {
        id: "U-" + code + "-104",
        courseId: id,
        courseCode: code,
        unitCode: code + "-104",
        unitTitle: "Computer Networking Protocols, Routing & Switching",
        unitType: "Core Competency",
        creditHours: 60,
        termOffered: "Year 1 Term 2",
        examType: "Cisco Packet Tracer Lab Exam",
        passingScore: 50,
        trainerLecturer: "Network Infrastructure Engineer",
        description: "OSI 7 layers, TCP/IP, subnetting IPv4/IPv6, VLANs, Wi-Fi configuration, and server administration."
      },
      {
        id: "U-" + code + "-105",
        courseId: id,
        courseCode: code,
        unitCode: code + "-105",
        unitTitle: "Web Applications, UI/UX & Cloud Deployment",
        unitType: "Workshop Practical",
        creditHours: 45,
        termOffered: "Year 2 Term 1",
        examType: "Live Production Project Deployment Defense",
        passingScore: 60,
        trainerLecturer: "Lead Full-Stack Trainer",
        description: "HTML5, CSS3/Tailwind, React/TypeScript, REST APIs, Git/GitHub, Docker, and cloud hosting."
      },
      {
        id: "U-" + code + "-BC01",
        courseId: id,
        courseCode: code,
        unitCode: "BC-01",
        unitTitle: "Cybersecurity Fundamentals & Data Protection Ethics",
        unitType: "Basic Competency",
        creditHours: 30,
        termOffered: "Year 1 Term 1",
        examType: "Continuous Assessment Portfolio (CAT)",
        passingScore: 50,
        trainerLecturer: "Security Analyst",
        description: "Kenya Data Protection Act 2019, malware defense, firewalls, encryption, phishing prevention, and ethical hacking."
      },
      {
        id: "U-" + code + "-ATT",
        courseId: id,
        courseCode: code,
        unitCode: code + "-ATT",
        unitTitle: "IT Industry Internship & Enterprise Software Attachment",
        unitType: "Industrial Attachment",
        creditHours: 160,
        termOffered: "Year 2 Term 2",
        examType: "Company Supervisor Evaluation & Project Defense",
        passingScore: 60,
        trainerLecturer: "ICT Placement Coordinator",
        description: "3-Month enterprise IT attachment working on production software, sysadmin, network setup, or tech support."
      }
    ];
  }

  // 3. BUSINESS STUDIES
  if (
    code.includes("BUS") || code.includes("BM") || code.includes("HRM") || code.includes("SM") ||
    code.includes("SCM") || code.includes("PM") || code.includes("BANK") || code.includes("ACCT") ||
    name.includes("business") || name.includes("management") || name.includes("supply chain") ||
    name.includes("procurement") || name.includes("marketing") || name.includes("human resource") ||
    name.includes("banking") || name.includes("accounting")
  ) {
    return [
      {
        id: "U-" + code + "-101",
        courseId: id,
        courseCode: code,
        unitCode: code + "-101",
        unitTitle: "Principles and Practice of Business Management",
        unitType: "Core Competency",
        creditHours: 60,
        termOffered: "Year 1 Term 1",
        examType: "KNEC / CDACC Modular Written Exam",
        passingScore: 50,
        trainerLecturer: "Senior Business Lecturer",
        description: "Managerial functions, strategic planning, organizational structures, leadership, and change management."
      },
      {
        id: "U-" + code + "-102",
        courseId: id,
        courseCode: code,
        unitCode: code + "-102",
        unitTitle: "Financial Accounting & Managerial Costing",
        unitType: "Core Competency",
        creditHours: 60,
        termOffered: "Year 1 Term 1",
        examType: "KNEC / CDACC Written & Computational Exam",
        passingScore: 50,
        trainerLecturer: "Accounting & Finance Faculty",
        description: "Ledgers, trial balance, profit & loss statements, balance sheets, cash flow forecasting, and budgeting."
      },
      {
        id: "U-" + code + "-103",
        courseId: id,
        courseCode: code,
        unitCode: code + "-103",
        unitTitle: "Supply Chain Operations, Logistics & Inventory Control",
        unitType: "Core Competency",
        creditHours: 45,
        termOffered: "Year 1 Term 2",
        examType: "Case Study & Practical Analysis Exam",
        passingScore: 50,
        trainerLecturer: "Logistics Specialist",
        description: "Procurement cycles, supplier negotiation, warehousing, logistics, transport fleet management, and ERP systems."
      },
      {
        id: "U-" + code + "-104",
        courseId: id,
        courseCode: code,
        unitCode: code + "-104",
        unitTitle: "Strategic Marketing, Consumer Behavior & Digital Sales",
        unitType: "Core Competency",
        creditHours: 45,
        termOffered: "Year 1 Term 2",
        examType: "Marketing Campaign Strategy Portfolio",
        passingScore: 50,
        trainerLecturer: "Marketing Director",
        description: "Market segmentation, 7Ps marketing mix, digital advertising, brand equity, sales pitching, and CRM tools."
      },
      {
        id: "U-" + code + "-BC01",
        courseId: id,
        courseCode: code,
        unitCode: "BC-01",
        unitTitle: "Business Law, Commercial Contracts & Company Regulations",
        unitType: "Basic Competency",
        creditHours: 30,
        termOffered: "Year 1 Term 1",
        examType: "Legal Case Study Assessment",
        passingScore: 50,
        trainerLecturer: "Commercial Law Advocate",
        description: "Law of contract, sale of goods, employment law, Kenyan Companies Act 2015, and commercial disputes."
      },
      {
        id: "U-" + code + "-CU01",
        courseId: id,
        courseCode: code,
        unitCode: "CU-01",
        unitTitle: "Professional Business Communication & Executive Presentation",
        unitType: "Common Unit",
        creditHours: 30,
        termOffered: "Year 1 Term 1",
        examType: "Executive Boardroom Presentation Simulation",
        passingScore: 50,
        trainerLecturer: "Communication Faculty",
        description: "Business memos, formal reports, boardroom presentations, email etiquette, and meeting minutes."
      },
      {
        id: "U-" + code + "-ATT",
        courseId: id,
        courseCode: code,
        unitCode: code + "-ATT",
        unitTitle: "Corporate Management & Administrative Attachment",
        unitType: "Industrial Attachment",
        creditHours: 160,
        termOffered: "Year 2 Term 2",
        examType: "Corporate Supervisor Assessment & Defense",
        passingScore: 60,
        trainerLecturer: "Business Attachment Coordinator",
        description: "3-Month corporate internship in banking, supply chain, SACCOs, corporate firms, or county government."
      }
    ];
  }

  // 4. PROFESSIONAL STUDIES (KASNEB, CHRP, CPSP, RISK/FORENSICS)
  if (
    code.includes("PROF") || code.includes("KASNEB") || code.includes("CPA") || code.includes("CS-K") ||
    code.includes("CIFA") || code.includes("CCP") || code.includes("CISSE") || code.includes("CQP") ||
    code.includes("ATD") || code.includes("CAMS") || code.includes("CHRP") || code.includes("CPSP") ||
    code.includes("FORENSIC") || code.includes("AML") ||
    name.includes("cpa") || name.includes("kasneb") || name.includes("chrp") || name.includes("cpsp") ||
    name.includes("certified") || name.includes("forensic") || name.includes("money laundering")
  ) {
    return [
      {
        id: "U-" + code + "-101",
        courseId: id,
        courseCode: code,
        unitCode: code + "-101",
        unitTitle: "Advanced Financial Accounting & IFRS Reporting",
        unitType: "Core Competency",
        creditHours: 60,
        termOffered: "Section / Part 1",
        examType: "KASNEB / Professional Board National Exam",
        passingScore: 50,
        trainerLecturer: "Fellow CPA(K) Lecturer",
        description: "IFRS standards, group consolidated financial statements, accounting for partnerships, and audit compliance."
      },
      {
        id: "U-" + code + "-102",
        courseId: id,
        courseCode: code,
        unitCode: code + "-102",
        unitTitle: "Public Financial Management, Tax Law & Practice",
        unitType: "Core Competency",
        creditHours: 60,
        termOffered: "Section / Part 1",
        examType: "KASNEB / Professional Board National Exam",
        passingScore: 50,
        trainerLecturer: "Tax Consultant & KRA Specialist",
        description: "Kenyan tax law, PAYE, VAT, Corporate Tax, KRA iTax administration, and Public Finance Management (PFM) Act."
      },
      {
        id: "U-" + code + "-103",
        courseId: id,
        courseCode: code,
        unitCode: code + "-103",
        unitTitle: "Auditing, Assurance & Forensic Fraud Investigation",
        unitType: "Core Competency",
        creditHours: 60,
        termOffered: "Section / Part 2",
        examType: "KASNEB / Professional Board National Exam",
        passingScore: 50,
        trainerLecturer: "Certified Fraud Examiner (CFE)",
        description: "ISA audit standards, internal control assessment, fraud detection, digital forensics, and audit reporting."
      },
      {
        id: "U-" + code + "-104",
        courseId: id,
        courseCode: code,
        unitCode: code + "-104",
        unitTitle: "Corporate Governance, Boardroom Ethics & Compliance",
        unitType: "Core Competency",
        creditHours: 45,
        termOffered: "Section / Part 2",
        examType: "Case Study & Boardroom Simulation",
        passingScore: 50,
        trainerLecturer: "Certified Secretary CS(K)",
        description: "Board fiduciary responsibilities, ESG sustainability reporting, enterprise risk frameworks, and regulatory compliance."
      },
      {
        id: "U-" + code + "-BC01",
        courseId: id,
        courseCode: code,
        unitCode: "BC-01",
        unitTitle: "Quantitative Analysis & Financial Data Analytics",
        unitType: "Basic Competency",
        creditHours: 45,
        termOffered: "Section / Part 1",
        examType: "Data Modeling Practical Exam",
        passingScore: 50,
        trainerLecturer: "Data Analytics Faculty",
        description: "Probability models, time series forecasting, capital budgeting NPV/IRR, linear programming, and Excel financial models."
      },
      {
        id: "U-" + code + "-ATT",
        courseId: id,
        courseCode: code,
        unitCode: code + "-ATT",
        unitTitle: "Professional Accountancy / HR / Audit Practicum",
        unitType: "Industrial Attachment",
        creditHours: 160,
        termOffered: "Section / Part 3",
        examType: "Professional Board Mentorship Logbook Defense",
        passingScore: 60,
        trainerLecturer: "Professional Practicum Mentor",
        description: "Practical audit, finance, HR, or procurement rotation under a licensed practicing consultant."
      }
    ];
  }

  // 5. JOURNALISM & MASS MEDIA
  if (
    code.includes("JRN") || code.includes("JOURN") || code.includes("MEDIA") || code.includes("RADIO") ||
    code.includes("TV") || code.includes("BROAD") || code.includes("PHOTO") || code.includes("SOUND") ||
    code.includes("VIDEO") ||
    name.includes("journalism") || name.includes("mass communication") || name.includes("broadcasting") ||
    name.includes("video") || name.includes("photo") || name.includes("radio") || name.includes("sound engineering")
  ) {
    return [
      {
        id: "U-" + code + "-101",
        courseId: id,
        courseCode: code,
        unitCode: code + "-101",
        unitTitle: "News Gathering, Writing, Reporting & Investigative Journalism",
        unitType: "Core Competency",
        creditHours: 60,
        termOffered: "Year 1 Term 1",
        examType: "Live Media Newsroom Story Submission",
        passingScore: 55,
        trainerLecturer: "Senior Newsroom Editor",
        description: "Lead writing, news values, interviewing techniques, investigative reports, beat reporting, and feature articles."
      },
      {
        id: "U-" + code + "-102",
        courseId: id,
        courseCode: code,
        unitCode: code + "-102",
        unitTitle: "Radio Production, Podcasting & Sound Engineering",
        unitType: "Workshop Practical",
        creditHours: 60,
        termOffered: "Year 1 Term 1",
        examType: "Broadcast Studio Audio Feature Evaluation",
        passingScore: 60,
        trainerLecturer: "Radio Broadcast Producer",
        description: "Audio console operation, multi-track recording, Adobe Audition, voice presentation, radio documentaries, and podcasting."
      },
      {
        id: "U-" + code + "-103",
        courseId: id,
        courseCode: code,
        unitCode: code + "-103",
        unitTitle: "Television, Studio Camera Operations & Video Editing",
        unitType: "Workshop Practical",
        creditHours: 75,
        termOffered: "Year 1 Term 2",
        examType: "TV News Package & Short Film Screening",
        passingScore: 65,
        trainerLecturer: "TV Director & Cinematographer",
        description: "DSLR/Cinema camera handling, lighting setups, 3-point lighting, Premiere Pro/DaVinci Resolve video editing, and motion graphics."
      },
      {
        id: "U-" + code + "-104",
        courseId: id,
        courseCode: code,
        unitCode: code + "-104",
        unitTitle: "Digital Media, Social Media Content Creation & Vlogging",
        unitType: "Core Competency",
        creditHours: 45,
        termOffered: "Year 1 Term 2",
        examType: "Digital Media Portfolio Defense",
        passingScore: 55,
        trainerLecturer: "Digital Content Strategist",
        description: "Online publishing, YouTube/TikTok storytelling, SEO copywriting, mobile journalism (MoJo), and audience engagement analytics."
      },
      {
        id: "U-" + code + "-BC01",
        courseId: id,
        courseCode: code,
        unitCode: "BC-01",
        unitTitle: "Media Law, Defamation, Copyright & Journalistic Ethics",
        unitType: "Basic Competency",
        creditHours: 30,
        termOffered: "Year 1 Term 1",
        examType: "Media Council of Kenya Code of Conduct Exam",
        passingScore: 50,
        trainerLecturer: "Media Law Advocate",
        description: "Defamation law, contempt of court, copyright law, MCK ethical guidelines, hate speech regulations, and source protection."
      },
      {
        id: "U-" + code + "-ATT",
        courseId: id,
        courseCode: code,
        unitCode: code + "-ATT",
        unitTitle: "Media House Broadcasting / Production Studio Attachment",
        unitType: "Industrial Attachment",
        creditHours: 160,
        termOffered: "Year 2 Term 2",
        examType: "Media Editor Supervisor Defense & Broadcast Reel",
        passingScore: 60,
        trainerLecturer: "Journalism Internship Coordinator",
        description: "3-Month internship in recognized TV stations, radio networks, digital media agencies, or corporate PR departments."
      }
    ];
  }

  // 6. LANGUAGES
  if (
    code.includes("LANG") || code.includes("GER") || code.includes("FRE") || code.includes("IELTS") || code.includes("ENG") ||
    name.includes("german") || name.includes("french") || name.includes("ielts") || name.includes("language") || name.includes("english")
  ) {
    return [
      {
        id: "U-" + code + "-101",
        courseId: id,
        courseCode: code,
        unitCode: code + "-101",
        unitTitle: "Listening Comprehension & Auditory Phonetics",
        unitType: "Core Competency",
        creditHours: 45,
        termOffered: "Module 1",
        examType: "International Standard Listening Exam",
        passingScore: 60,
        trainerLecturer: "Native / Certified Language Instructor",
        description: "Native accent comprehension, audio dialogues, note-taking in conversation, and pronunciation accuracy."
      },
      {
        id: "U-" + code + "-102",
        courseId: id,
        courseCode: code,
        unitCode: code + "-102",
        unitTitle: "Oral Fluency, Conversation & Interactive Dialogue",
        unitType: "Workshop Practical",
        creditHours: 45,
        termOffered: "Module 1",
        examType: "Oral Interview & Dialogue Simulation",
        passingScore: 65,
        trainerLecturer: "Senior Language Examiner",
        description: "Spontaneous speech, role-plays, debate, presentation skills, vocabulary development, and situational dialogues."
      },
      {
        id: "U-" + code + "-103",
        courseId: id,
        courseCode: code,
        unitCode: code + "-103",
        unitTitle: "Reading Comprehension & Critical Text Analysis",
        unitType: "Core Competency",
        creditHours: 45,
        termOffered: "Module 2",
        examType: "Reading Speed & Accuracy Assessment",
        passingScore: 60,
        trainerLecturer: "Language & Literature Faculty",
        description: "Skimming, scanning, contextual vocabulary, complex sentence structures, articles, and literary excerpts."
      },
      {
        id: "U-" + code + "-104",
        courseId: id,
        courseCode: code,
        unitCode: code + "-104",
        unitTitle: "Written Expression, Essay Composition & Formal Letters",
        unitType: "Core Competency",
        creditHours: 45,
        termOffered: "Module 2",
        examType: "Timed Essay & Letter Writing Exam",
        passingScore: 60,
        trainerLecturer: "Academic Writing Specialist",
        description: "Grammar mastery, formal email/letter drafting, argumentative essays, report drafting, and syntax precision."
      },
      {
        id: "U-" + code + "-BC01",
        courseId: id,
        courseCode: code,
        unitCode: "BC-01",
        unitTitle: "Cultural Nuances, Intercultural Communication & Etiquette",
        unitType: "Basic Competency",
        creditHours: 30,
        termOffered: "Module 1",
        examType: "Cultural Competency Presentation",
        passingScore: 50,
        trainerLecturer: "Intercultural Relations Specialist",
        description: "Workplace culture in target language regions (Germany, France, UK, Canada), social norms, idioms, and non-verbal cues."
      },
      {
        id: "U-" + code + "-MOCK",
        courseId: id,
        courseCode: code,
        unitCode: code + "-MOCK",
        unitTitle: "Official Certification Mock Exam Simulation (Goethe / DELF / IELTS)",
        unitType: "Workshop Practical",
        creditHours: 30,
        termOffered: "Module 3",
        examType: "Full-Length Official Timed Mock Examination",
        passingScore: 70,
        trainerLecturer: "Official Certification Lead",
        description: "Simulated full exam environment under strict international exam board timing and scoring standards."
      }
    ];
  }

  // 7. TECHNICAL STUDIES
  if (
    code.includes("TECH") || code.includes("EET") || code.includes("ELEC") || code.includes("ENG") ||
    code.includes("BUILD") || code.includes("PLUMB") || code.includes("SOLAR") || code.includes("MVM") || code.includes("WELD") ||
    name.includes("electrical") || name.includes("building") || name.includes("construction") ||
    name.includes("plumbing") || name.includes("solar") || name.includes("mechanic") || name.includes("welding")
  ) {
    return [
      {
        id: "U-" + code + "-101",
        courseId: id,
        courseCode: code,
        unitCode: code + "-101",
        unitTitle: "Engineering Science, Mathematics & Technical Principles",
        unitType: "Core Competency",
        creditHours: 60,
        termOffered: "Year 1 Term 1",
        examType: "KNEC / CDACC Modular Theory Exam",
        passingScore: 50,
        trainerLecturer: "Engineering Faculty Lecturer",
        description: "Applied physics, workshop mathematics, material properties, thermodynamics, and circuit/structural analysis."
      },
      {
        id: "U-" + code + "-102",
        courseId: id,
        courseCode: code,
        unitCode: code + "-102",
        unitTitle: "Technical Drawing, CAD & Blueprint Interpretation",
        unitType: "Workshop Practical",
        creditHours: 60,
        termOffered: "Year 1 Term 1",
        examType: "AutoCAD / Draughting Board Portfolio Exam",
        passingScore: 55,
        trainerLecturer: "Lead Draughtsman / CAD Instructor",
        description: "Isometric projections, orthographic views, architectural layouts, electrical schematics, and plumbing isometric drawings."
      },
      {
        id: "U-" + code + "-103",
        courseId: id,
        courseCode: code,
        unitCode: code + "-103",
        unitTitle: "Practical Workshop Installation, Assembly & Fabrication",
        unitType: "Workshop Practical",
        creditHours: 90,
        termOffered: "Year 1 Term 2",
        examType: "Hands-on Workshop Practical Assessment",
        passingScore: 65,
        trainerLecturer: "Master Technician & Workshop Head",
        description: "Tools, conduit laying, pipe jointing, masonry bonding, motor rewinding, panel wiring, and structural welding."
      },
      {
        id: "U-" + code + "-104",
        courseId: id,
        courseCode: code,
        unitCode: code + "-104",
        unitTitle: "Equipment Diagnostics, Fault Finding & Preventative Maintenance",
        unitType: "Core Competency",
        creditHours: 45,
        termOffered: "Year 1 Term 2",
        examType: "Troubleshooting Simulation Assessment",
        passingScore: 60,
        trainerLecturer: "Diagnostic Engineer",
        description: "Multimeters, pressure testing, diagnostic scanners, vibration analysis, load testing, and scheduled servicing."
      },
      {
        id: "U-" + code + "-BC01",
        courseId: id,
        courseCode: code,
        unitCode: "BC-01",
        unitTitle: "Occupational Safety, Health (OSHA) & Site Environmental Standards",
        unitType: "Basic Competency",
        creditHours: 30,
        termOffered: "Year 1 Term 1",
        examType: "Safety Audit & First Aid Certification",
        passingScore: 60,
        trainerLecturer: "Certified OSHA Safety Officer",
        description: "PPE protocols, hazard identification, high-voltage safety, confined spaces, fire control, and waste management."
      },
      {
        id: "U-" + code + "-ATT",
        courseId: id,
        courseCode: code,
        unitCode: code + "-ATT",
        unitTitle: "Engineering Site & Industry Technical Attachment",
        unitType: "Industrial Attachment",
        creditHours: 160,
        termOffered: "Year 2 Term 2",
        examType: "Site Engineer Evaluation & Logbook Defense",
        passingScore: 60,
        trainerLecturer: "Technical Attachment Coordinator",
        description: "3-Month field attachment on live construction sites, electrical installations, workshops, or utility companies."
      }
    ];
  }

  // 8. HOSPITALITY & INSTITUTIONAL MANAGEMENT
  if (
    code.includes("HOSP") || code.includes("CUL") || code.includes("F&B") || code.includes("FB") ||
    code.includes("TOUR") || code.includes("BAR") || code.includes("CAT") || code.includes("BAK") || code.includes("HOUSE") ||
    name.includes("hospitality") || name.includes("catering") || name.includes("food") || name.includes("beverage") ||
    name.includes("culinary") || name.includes("baking") || name.includes("barista") || name.includes("housekeeping")
  ) {
    return [
      {
        id: "U-" + code + "-101",
        courseId: id,
        courseCode: code,
        unitCode: code + "-101",
        unitTitle: "Food & Beverage Production (Culinary Arts & Bakery)",
        unitType: "Workshop Practical",
        creditHours: 90,
        termOffered: "Year 1 Term 1",
        examType: "Master Chef Practical Food Tasting Exam",
        passingScore: 65,
        trainerLecturer: "Executive Culinary Chef",
        description: "Knife skills, culinary methods, pastry/baking, soup/sauce craft, international cuisines, and plating."
      },
      {
        id: "U-" + code + "-102",
        courseId: id,
        courseCode: code,
        unitCode: code + "-102",
        unitTitle: "Food & Beverage Service, Bar Operations & Baristology",
        unitType: "Workshop Practical",
        creditHours: 60,
        termOffered: "Year 1 Term 1",
        examType: "Table Service & Barista Demonstration",
        passingScore: 60,
        trainerLecturer: "Head Sommelier & Barista Trainer",
        description: "Silver service, table settings, espresso brewing, latte art, mocktails, cocktails, and wine pairing."
      },
      {
        id: "U-" + code + "-103",
        courseId: id,
        courseCode: code,
        unitCode: code + "-103",
        unitTitle: "Front Office Operations & Hotel Reservation Systems",
        unitType: "Core Competency",
        creditHours: 45,
        termOffered: "Year 1 Term 2",
        examType: "Property Management System (PMS) Lab Exam",
        passingScore: 50,
        trainerLecturer: "Front Office Manager",
        description: "Guest check-in/out, concierge services, billing, room allocation, and Opera PMS software."
      },
      {
        id: "U-" + code + "-104",
        courseId: id,
        courseCode: code,
        unitCode: code + "-104",
        unitTitle: "Housekeeping, Laundry Operations & Accommodation Management",
        unitType: "Core Competency",
        creditHours: 45,
        termOffered: "Year 1 Term 2",
        examType: "Housekeeping Inspection Practical",
        passingScore: 55,
        trainerLecturer: "Executive Housekeeper",
        description: "Guestroom cleaning, bed making, laundry chemicals, linen inventory, and interior decor."
      },
      {
        id: "U-" + code + "-BC01",
        courseId: id,
        courseCode: code,
        unitCode: "BC-01",
        unitTitle: "Food Hygiene, HACCP Food Safety & Sanitation Standards",
        unitType: "Basic Competency",
        creditHours: 30,
        termOffered: "Year 1 Term 1",
        examType: "Public Health HACCP Assessment",
        passingScore: 65,
        trainerLecturer: "Public Health Officer",
        description: "Cross-contamination prevention, food temperatures, pest control, personal hygiene, and waste handling."
      },
      {
        id: "U-" + code + "-ATT",
        courseId: id,
        courseCode: code,
        unitCode: code + "-ATT",
        unitTitle: "Star-Rated Hotel & Resort Industry Attachment",
        unitType: "Industrial Attachment",
        creditHours: 160,
        termOffered: "Year 1 Term 3",
        examType: "Hotel General Manager Logbook Defense",
        passingScore: 60,
        trainerLecturer: "Hospitality Internship Director",
        description: "3-Month intensive rotation across kitchen, restaurant, front office, and housekeeping in partner hotels."
      }
    ];
  }

  // 9. BEAUTY, HAIRDRESSING & PERSONAL CARE
  if (
    code.includes("BEAUTY") || code.includes("HAIR") || code.includes("COSM") || code.includes("BARBER") ||
    code.includes("NAIL") || code.includes("SPA") || code.includes("MASSAGE") || code.includes("MAKEUP") ||
    name.includes("beauty") || name.includes("hair") || name.includes("cosmetology") ||
    name.includes("barber") || name.includes("nail") || name.includes("spa") || name.includes("massage") || name.includes("makeup")
  ) {
    return [
      {
        id: "U-" + code + "-101",
        courseId: id,
        courseCode: code,
        unitCode: code + "-101",
        unitTitle: "Hairdressing, Chemical Texturizing & Precision Cutting",
        unitType: "Workshop Practical",
        creditHours: 75,
        termOffered: "Year 1 Term 1",
        examType: "Practical Salon Hairdressing Evaluation",
        passingScore: 65,
        trainerLecturer: "Master Hair Stylist & Educator",
        description: "Hair analysis, shampooing, chemical relaxing, tinting, permanent waves, clipper work, and scissor cutting."
      },
      {
        id: "U-" + code + "-102",
        courseId: id,
        courseCode: code,
        unitCode: code + "-102",
        unitTitle: "Beauty Therapy, Facial Aesthetics, Skincare & Waxing",
        unitType: "Workshop Practical",
        creditHours: 75,
        termOffered: "Year 1 Term 1",
        examType: "Practical Facial & Skincare Assessment",
        passingScore: 65,
        trainerLecturer: "Lead Esthetician & Skin Specialist",
        description: "Skin types, facial cleansing, galvanic/high frequency treatments, depilatory waxing, and lash/brow tinting."
      },
      {
        id: "U-" + code + "-103",
        courseId: id,
        courseCode: code,
        unitCode: code + "-103",
        unitTitle: "Nail Technology, Acrylics, Gel Extensions & 3D Nail Art",
        unitType: "Workshop Practical",
        creditHours: 60,
        termOffered: "Year 1 Term 2",
        examType: "Nail Sculpting & Nail Art Demonstration",
        passingScore: 60,
        trainerLecturer: "Certified Nail Master",
        description: "Manicures, pedicures, acrylic sculpting, UV gel polish, dipping powders, nail health, and ombré art."
      },
      {
        id: "U-" + code + "-104",
        courseId: id,
        courseCode: code,
        unitCode: code + "-104",
        unitTitle: "Professional Barbering, Beard Artistry & Hot Towel Shaves",
        unitType: "Workshop Practical",
        creditHours: 60,
        termOffered: "Year 1 Term 2",
        examType: "Master Barber Fade & Lineup Test",
        passingScore: 65,
        trainerLecturer: "Executive Barber Instructor",
        description: "Skin fades, tapers, beard shaping, razor lining, straight razor shave, hot towel treatments, and scalp massage."
      },
      {
        id: "U-" + code + "-105",
        courseId: id,
        courseCode: code,
        unitCode: code + "-105",
        unitTitle: "Bridal Makeup Artistry, Contouring & Photography Makeup",
        unitType: "Workshop Practical",
        creditHours: 45,
        termOffered: "Year 1 Term 2",
        examType: "Bridal Glamour & Runway Makeover Test",
        passingScore: 60,
        trainerLecturer: "Celebrity Makeup Artist",
        description: "Color theory, skin prep, contouring, eye glam, cut-crease, HD foundation, bridal looks, and photography lighting."
      },
      {
        id: "U-" + code + "-BC01",
        courseId: id,
        courseCode: code,
        unitCode: "BC-01",
        unitTitle: "Salon Hygiene, Sterilization, OSHA & Client Consultation",
        unitType: "Basic Competency",
        creditHours: 30,
        termOffered: "Year 1 Term 1",
        examType: "Salon Sanitation Portfolio Exam",
        passingScore: 60,
        trainerLecturer: "Salon Operations Supervisor",
        description: "Barbicide disinfection, autoclave protocols, blood-borne pathogens, client consultations, and salon ergonomics."
      },
      {
        id: "U-" + code + "-ATT",
        courseId: id,
        courseCode: code,
        unitCode: code + "-ATT",
        unitTitle: "Luxury Salon, Spa & Beauty Studio Internship",
        unitType: "Industrial Attachment",
        creditHours: 160,
        termOffered: "Year 1 Term 3",
        examType: "Spa Director Practical Defense & Portfolio",
        passingScore: 60,
        trainerLecturer: "Beauty Placement Director",
        description: "3-Month placement in high-end beauty spas, top-tier executive barber shops, and cosmetology salons."
      }
    ];
  }

  // 10. OFFICE ADMINISTRATION
  if (
    code.includes("OFF") || code.includes("SEC") || code.includes("EXEC") || code.includes("REC") ||
    code.includes("FRONT") || code.includes("EA") || code.includes("PA") ||
    name.includes("secretarial") || name.includes("office admin") || name.includes("records") ||
    name.includes("executive assistant") || name.includes("front office")
  ) {
    return [
      {
        id: "U-" + code + "-101",
        courseId: id,
        courseCode: code,
        unitCode: code + "-101",
        unitTitle: "Office Administration, Management Principles & Protocol",
        unitType: "Core Competency",
        creditHours: 60,
        termOffered: "Year 1 Term 1",
        examType: "KNEC / CDACC Modular Theory Exam",
        passingScore: 50,
        trainerLecturer: "Senior Office Administration Faculty",
        description: "Modern office layout, workflow management, administrative coordination, corporate protocol, and event planning."
      },
      {
        id: "U-" + code + "-102",
        courseId: id,
        courseCode: code,
        unitCode: code + "-102",
        unitTitle: "Computerized Document Processing, Shorthand & Speed Typing",
        unitType: "Workshop Practical",
        creditHours: 75,
        termOffered: "Year 1 Term 1",
        examType: "Speed & Accuracy Keyboard Assessment (50+ WPM)",
        passingScore: 60,
        trainerLecturer: "Executive Typing & Shorthand Instructor",
        description: "Touch typing mastery, speed building, Pitman shorthand, advanced word formatting, and automated mail merge."
      },
      {
        id: "U-" + code + "-103",
        courseId: id,
        courseCode: code,
        unitCode: code + "-103",
        unitTitle: "Records Management, Electronic Document Archiving & EDMS",
        unitType: "Core Competency",
        creditHours: 45,
        termOffered: "Year 1 Term 2",
        examType: "Digital Archiving Practical Exam",
        passingScore: 50,
        trainerLecturer: "Records & Information Specialist",
        description: "Filing systems, record retention schedules, digital document archiving, indexing, and Electronic Records Systems (EDMS)."
      },
      {
        id: "U-" + code + "-104",
        courseId: id,
        courseCode: code,
        unitCode: code + "-104",
        unitTitle: "Executive Personal Assistance, Diary Management & Travel Logistics",
        unitType: "Core Competency",
        creditHours: 45,
        termOffered: "Year 1 Term 2",
        examType: "Executive Scenario Simulation Exam",
        passingScore: 55,
        trainerLecturer: "Executive Assistant Consultant",
        description: "Calendar management, VIP guest protocol, flight/hotel bookings, itinerary planning, and board pack preparation."
      },
      {
        id: "U-" + code + "-BC01",
        courseId: id,
        courseCode: code,
        unitCode: "BC-01",
        unitTitle: "Customer Care, Front Office Communication & Public Relations",
        unitType: "Basic Competency",
        creditHours: 30,
        termOffered: "Year 1 Term 1",
        examType: "Customer Interaction Roleplay Evaluation",
        passingScore: 50,
        trainerLecturer: "Public Relations Specialist",
        description: "Telephone etiquette, visitor reception, conflict de-escalation, email correspondence, and corporate poise."
      },
      {
        id: "U-" + code + "-ATT",
        courseId: id,
        courseCode: code,
        unitCode: code + "-ATT",
        unitTitle: "Corporate Executive Office / Government Registry Practicum",
        unitType: "Industrial Attachment",
        creditHours: 160,
        termOffered: "Year 2 Term 2",
        examType: "Executive Secretary Supervisor Defense",
        passingScore: 60,
        trainerLecturer: "Office Practicum Director",
        description: "3-Month placement in corporate headquarters, county secretariats, embassies, or legal offices."
      }
    ];
  }

  // 11. INTERNATIONAL COURSES (ABMA / ABE / ICM / ICDL)
  if (
    code.includes("INT") || code.includes("ABMA") || code.includes("ABE") || code.includes("ICM") || code.includes("ICDL") ||
    name.includes("abma") || name.includes("abe") || name.includes("icm") || name.includes("icdl")
  ) {
    return [
      {
        id: "U-" + code + "-101",
        courseId: id,
        courseCode: code,
        unitCode: code + "-101",
        unitTitle: "International Business Strategy & Global Markets",
        unitType: "Core Competency",
        creditHours: 60,
        termOffered: "Module Level 1",
        examType: "UK Exam Board Written Paper Assessment",
        passingScore: 50,
        trainerLecturer: "International Programmes Lead Lecturer",
        description: "Global commerce, international trade laws, multinational corporate strategies, and competitive positioning."
      },
      {
        id: "U-" + code + "-102",
        courseId: id,
        courseCode: code,
        unitCode: code + "-102",
        unitTitle: "Strategic Leadership, Operations & Risk Management",
        unitType: "Core Competency",
        creditHours: 60,
        termOffered: "Module Level 1",
        examType: "UK Exam Board Written Paper Assessment",
        passingScore: 50,
        trainerLecturer: "Senior Management Consultant",
        description: "Organizational leadership, business process reengineering, enterprise risk, and strategic performance metrics."
      },
      {
        id: "U-" + code + "-103",
        courseId: id,
        courseCode: code,
        unitCode: code + "-103",
        unitTitle: "Global Human Resource Management & Organizational Culture",
        unitType: "Core Competency",
        creditHours: 60,
        termOffered: "Module Level 2",
        examType: "UK Case Study Written Examination",
        passingScore: 50,
        trainerLecturer: "Global HR Specialist",
        description: "Cross-border staffing, global compensation, diversity & inclusion, international labor treaties, and talent retention."
      },
      {
        id: "U-" + code + "-104",
        courseId: id,
        courseCode: code,
        unitCode: code + "-104",
        unitTitle: "International Project Management & Governance",
        unitType: "Core Competency",
        creditHours: 45,
        termOffered: "Module Level 2",
        examType: "Project Portfolio & Implementation Defense",
        passingScore: 50,
        trainerLecturer: "Certified PMP / Project Lead",
        description: "Agile/Scrum, Prince2 frameworks, project lifecycle, stakeholder matrix, resource allocation, and project audits."
      },
      {
        id: "U-" + code + "-BC01",
        courseId: id,
        courseCode: code,
        unitCode: "BC-01",
        unitTitle: "International Business Communication & Research Methodology",
        unitType: "Basic Competency",
        creditHours: 45,
        termOffered: "Module Level 1",
        examType: "Academic Research Paper Submission",
        passingScore: 50,
        trainerLecturer: "Academic Research Director",
        description: "Academic research, APA referencing, international business writing, quantitative/qualitative analysis, and dissertation skills."
      },
      {
        id: "U-" + code + "-ATT",
        courseId: id,
        courseCode: code,
        unitCode: code + "-ATT",
        unitTitle: "Multinational Enterprise / International NGO Internship",
        unitType: "Industrial Attachment",
        creditHours: 160,
        termOffered: "Module Level 3",
        examType: "International Internship Dissertation Defense",
        passingScore: 60,
        trainerLecturer: "International Attachment Coordinator",
        description: "3-Month internship with multinational companies, diplomatic missions, international NGOs, or global consulting firms."
      }
    ];
  }

  // Fallback generic modular curriculum for any other course
  return [
    {
      id: "U-" + code + "-101",
      courseId: id,
      courseCode: code,
      unitCode: code + "-101",
      unitTitle: "Foundations of " + courseName + " (Core Theory & Fundamentals)",
      unitType: "Core Competency",
      creditHours: 60,
      termOffered: "Year 1 Term 1",
      examType: "KNEC / TVET CDACC Modular Assessment",
      passingScore: 50,
      trainerLecturer: "Course Lead Instructor",
      description: "Introduction to fundamental concepts, theoretical frameworks, industry standards, and core principles in " + courseName + "."
    },
    {
      id: "U-" + code + "-102",
      courseId: id,
      courseCode: code,
      unitCode: code + "-102",
      unitTitle: "Practical Applications & Applied Methodology in " + courseName,
      unitType: "Workshop Practical",
      creditHours: 75,
      termOffered: "Year 1 Term 2",
      examType: "Continuous Practical Lab & Workshop Assessment",
      passingScore: 60,
      trainerLecturer: "Practical Skills Trainer",
      description: "Hands-on laboratory sessions, practical exercises, technique refinement, and workshop simulations in " + courseName + "."
    },
    {
      id: "U-" + code + "-103",
      courseId: id,
      courseCode: code,
      unitCode: code + "-103",
      unitTitle: "Advanced Competencies & Case Studies in " + courseName,
      unitType: "Core Competency",
      creditHours: 60,
      termOffered: "Year 1 Term 2",
      examType: "Comprehensive Project & Written Exam",
      passingScore: 50,
      trainerLecturer: "Senior Subject Specialist",
      description: "Specialized topics, contemporary real-world case studies, troubleshooting, and advanced domain applications."
    },
    {
      id: "U-" + code + "-BC01",
      courseId: id,
      courseCode: code,
      unitCode: "BC-01",
      unitTitle: "Communication Skills & Workplace Professionalism",
      unitType: "Basic Competency",
      creditHours: 30,
      termOffered: "Year 1 Term 1",
      examType: "Portfolio & Presentation Assessment",
      passingScore: 50,
      trainerLecturer: "Professional Ethics Faculty",
      description: "Business correspondence, verbal communication, customer relations, conflict management, and ethical conduct."
    },
    {
      id: "U-" + code + "-CU01",
      courseId: id,
      courseCode: code,
      unitCode: "CU-01",
      unitTitle: "Digital Literacy & Computer Applications",
      unitType: "Common Unit",
      creditHours: 30,
      termOffered: "Year 1 Term 1",
      examType: "ICT Practical Lab Assessment",
      passingScore: 50,
      trainerLecturer: "ICT Faculty",
      description: "Computer proficiency, word processing, spreadsheets, internet research, cybersecurity fundamentals, and presentation tools."
    },
    {
      id: "U-" + code + "-ATT",
      courseId: id,
      courseCode: code,
      unitCode: code + "-ATT",
      unitTitle: "Industrial / Clinical Field Attachment & Practicum",
      unitType: "Industrial Attachment",
      creditHours: 160,
      termOffered: "Year 2 Term 1",
      examType: "Industry Supervisor Evaluation & Logbook Defense",
      passingScore: 60,
      trainerLecturer: "College Attachment Coordinator",
      description: "Mandatory 3-month field placement in relevant industry partners, logbook compilation, and final assessment."
    }
  ];
}

// Standardized Institutional Cross-Cutting Common Units Library (TVET CDACC & KNEC Accredited)
export interface StandardCommonUnit {
  code: string;
  title: string;
  category: "Mathematics & Quantitative" | "Digital Literacy & ICT" | "Communication & Ethics" | "Enterprise & Innovation" | "Safety & Environment" | "Life Skills";
  unitType: "Common Unit" | "Basic Competency" | "Workshop Practical";
  creditHours: number;
  defaultTerm: string;
  examType: string;
  passingScore: number;
  description: string;
  recommendedFor: string;
}

export const STANDARD_TVET_COMMON_UNITS: StandardCommonUnit[] = [
  {
    code: "CU-MATH-101",
    title: "Applied Mathematics & Numerical Methods",
    category: "Mathematics & Quantitative",
    unitType: "Common Unit",
    creditHours: 45,
    defaultTerm: "Year 1 Term 1",
    examType: "TVET CDACC Summative & Continuous Assessment",
    passingScore: 50,
    description: "Algebraic expressions, linear & quadratic equations, trigonometry, matrices, coordinate geometry, calculus fundamentals, and quantitative data analysis for technical, health, and science disciplines.",
    recommendedFor: "Technical, Engineering, ICT, Health Sciences, Applied Sciences"
  },
  {
    code: "CU-BMATH-102",
    title: "Business Mathematics & Statistical Analysis",
    category: "Mathematics & Quantitative",
    unitType: "Common Unit",
    creditHours: 45,
    defaultTerm: "Year 1 Term 1",
    examType: "KNEC / CDACC Modular Written & Practical Exam",
    passingScore: 50,
    description: "Commercial arithmetic, simple & compound interest, annuities, depreciation schedules, frequency distributions, probability, index numbers, and business statistical decision modeling.",
    recommendedFor: "Business Management, Accounting, Hospitality, Social Sciences, Tourism"
  },
  {
    code: "BC-ICT-101",
    title: "Digital Literacy & Computer Applications",
    category: "Digital Literacy & ICT",
    unitType: "Basic Competency",
    creditHours: 45,
    defaultTerm: "Year 1 Term 1",
    examType: "TVET CDACC Summative & Lab Practical Assessment",
    passingScore: 50,
    description: "Computer hardware & OS navigation, advanced word processing, spreadsheet financial models, slide presentations, cloud collaboration tools, internet research, and cybersecurity hygiene.",
    recommendedFor: "Mandatory Universal TVET CDACC Basic Unit (All Programmes)"
  },
  {
    code: "BC-COMM-101",
    title: "Communication Skills & Workplace Ethics",
    category: "Communication & Ethics",
    unitType: "Basic Competency",
    creditHours: 30,
    defaultTerm: "Year 1 Term 1",
    examType: "Continuous Assessment Portfolio & Oral Presentation",
    passingScore: 50,
    description: "Official business correspondence, technical report drafting, active listening, public speaking, meeting procedures & minute taking, intercultural workplace ethics, and professional conduct.",
    recommendedFor: "Mandatory Universal TVET CDACC Basic Unit (All Programmes)"
  },
  {
    code: "CU-ENT-101",
    title: "Entrepreneurship Education & Business Planning",
    category: "Enterprise & Innovation",
    unitType: "Common Unit",
    creditHours: 45,
    defaultTerm: "Year 1 Term 2",
    examType: "Business Plan Defense & Summative Evaluation",
    passingScore: 50,
    description: "Entrepreneurial mindset, opportunity identification, market research, business plan development, financial bootstrapping, marketing channels, and regulatory compliance for enterprise startups.",
    recommendedFor: "Universal TVET CDACC Common Unit (All Programmes)"
  },
  {
    code: "CU-OSH-101",
    title: "Occupational Safety, Health & Environmental Literacy (OSHA)",
    category: "Safety & Environment",
    unitType: "Common Unit",
    creditHours: 30,
    defaultTerm: "Year 1 Term 1",
    examType: "Safety Protocol Assessment & Scenario Simulation",
    passingScore: 60,
    description: "Workplace hazard identification, OSHA compliance, fire drill protocols, personal protective equipment (PPE), ergonomics, environmental conservation, and waste management practices.",
    recommendedFor: "Engineering, Health Sciences, Hospitality, Beauty Therapy, Agriculture"
  },
  {
    code: "BC-LIFE-101",
    title: "Life Skills & Interpersonal Dynamics",
    category: "Life Skills",
    unitType: "Basic Competency",
    creditHours: 30,
    defaultTerm: "Year 1 Term 2",
    examType: "Reflective Journal & Portfolio Assessment",
    passingScore: 50,
    description: "Emotional intelligence, stress & time management, conflict resolution, assertiveness, team dynamics, mental wellness, and gender mainstreaming.",
    recommendedFor: "Universal TVET CDACC Basic Unit (All Programmes)"
  },
  {
    code: "CU-FA-101",
    title: "Workplace First Aid, CPR & Emergency Response",
    category: "Safety & Environment",
    unitType: "Workshop Practical",
    creditHours: 30,
    defaultTerm: "Year 1 Term 2",
    examType: "Practical First Aid Scenario Assessment & BLS Certification",
    passingScore: 70,
    description: "Emergency patient triage, CPR & AED operation, burns, hemorrhage control, fractures, poisoning response, and disaster evacuation procedures.",
    recommendedFor: "Healthcare, Engineering, Hospitality, Beauty, Security Programmes"
  }
];

export function isCrossCuttingUnit(unit: CourseUnit): boolean {
  if (unit.unitType === "Common Unit" || unit.unitType === "Basic Competency") return true;
  const title = (unit.unitTitle || "").toLowerCase();
  const code = (unit.unitCode || "").toUpperCase();
  if (code.startsWith("CU-") || code.startsWith("BC-")) return true;
  if (
    title.includes("mathematics") ||
    title.includes("digital literacy") ||
    title.includes("computer application") ||
    title.includes("communication") ||
    title.includes("entrepreneurship") ||
    title.includes("life skill") ||
    title.includes("occupational safety") ||
    title.includes("environmental literacy") ||
    title.includes("first aid")
  ) return true;
  return false;
}

export const CourseUnitsModal: React.FC<CourseUnitsModalProps> = ({
  course,
  allCourses = [],
  onSelectCourse,
  onClose,
  onUnitsUpdated,
  embedded = false
}) => {
  const courseId = course.id || ("CRS-" + course.code);
  const courseCode = course.code || "";
  const courseName = course.name || "";

  // Load course units from storage / defaults
  const loadUnitsForCurrentCourse = (): CourseUnit[] => {
    try {
      const stored = localStorage.getItem("eastport_course_units");
      if (stored) {
        const allUnits: CourseUnit[] = JSON.parse(stored);
        const forCourse = allUnits.filter(u => u.courseId === courseId || u.courseCode === courseCode);
        if (forCourse.length > 0) return forCourse;
      }
    } catch (e) {
      console.warn("Could not parse eastport_course_units:", e);
    }
    return getDefaultCourseUnits(courseId, courseCode, courseName);
  };

  const [courseUnits, setCourseUnits] = useState<CourseUnit[]>(loadUnitsForCurrentCourse);

  // Sync state whenever the active course switches
  useEffect(() => {
    setCourseUnits(loadUnitsForCurrentCourse());
    setEditingUnit(null);
    setIsAddingUnit(false);
    setShowCommonUnitsModal(false);
    setShowCloneCourseModal(false);
  }, [courseId, courseCode, courseName]);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<string>("All");
  const [editingUnit, setEditingUnit] = useState<CourseUnit | null>(null);
  const [isAddingUnit, setIsAddingUnit] = useState<boolean>(false);
  const [notification, setNotification] = useState<{ message: string; type: "success" | "info" } | null>(null);

  // Common Units Library State
  const [showCommonUnitsModal, setShowCommonUnitsModal] = useState<boolean>(false);
  const [commonUnitsCategoryFilter, setCommonUnitsCategoryFilter] = useState<string>("All");
  const [commonUnitSearch, setCommonUnitSearch] = useState<string>("");
  const [selectedTermForCommonUnit, setSelectedTermForCommonUnit] = useState<{ [unitCode: string]: string }>({});

  // Curriculum Clone / Import State
  const [showCloneCourseModal, setShowCloneCourseModal] = useState<boolean>(false);
  const [sourceCourseForClone, setSourceCourseForClone] = useState<string>("");
  const [selectedUnitsToClone, setSelectedUnitsToClone] = useState<string[]>([]);

  // Sync with central storage and subjects registry whenever courseUnits change
  const saveUnitsToStorage = (updatedList: CourseUnit[], previousUnitCode?: string) => {
    try {
      // 1. Save to eastport_course_units
      let allUnits: CourseUnit[] = [];
      const stored = localStorage.getItem("eastport_course_units");
      if (stored) {
        try {
          allUnits = JSON.parse(stored);
        } catch {}
      }
      const others = allUnits.filter(u => u.courseId !== courseId && u.courseCode !== courseCode);
      const merged = [...others, ...updatedList];
      localStorage.setItem("eastport_course_units", JSON.stringify(merged));
      EastportCollegeDatabase.save("course_units" as any, merged);

      // 2. Synchronize with central Academic Subjects catalog in EastportCollegeDatabase
      try {
        let existingSubjects: any[] = [];
        try {
          existingSubjects = EastportCollegeDatabase.get<any[]>("subjects") || [];
        } catch {}

        let subjectsUpdated = false;
        const updatedSubjects = [...existingSubjects];

        updatedList.forEach(unit => {
          const matchIdx = updatedSubjects.findIndex(s => 
            s.code === unit.unitCode || (previousUnitCode && s.code === previousUnitCode)
          );

          if (matchIdx >= 0) {
            updatedSubjects[matchIdx] = {
              ...updatedSubjects[matchIdx],
              name: unit.unitTitle,
              code: unit.unitCode,
              hours: unit.creditHours || 45,
              units: 3,
              schoolDepartment: course.school || updatedSubjects[matchIdx].schoolDepartment || "Academic Department",
              qualificationLevel: course.level || updatedSubjects[matchIdx].qualificationLevel || "Diploma",
              duration: course.duration || updatedSubjects[matchIdx].duration || "1-2 Years",
              assessmentScheme: unit.examType || updatedSubjects[matchIdx].assessmentScheme || "TVET CDACC Summative Assessment"
            };
            subjectsUpdated = true;
          } else {
            // Register as a new subject entry
            updatedSubjects.push({
              id: "SUB-" + unit.unitCode.replace(/[^a-zA-Z0-9]/g, "").toUpperCase(),
              name: unit.unitTitle,
              code: unit.unitCode,
              curriculumType: unit.unitType === "Basic Competency" || unit.unitType === "Common Unit" ? "KNEC" : "TVET",
              hours: unit.creditHours || 45,
              units: 3,
              schoolDepartment: course.school || "Academic Department",
              qualificationLevel: course.level || "Diploma",
              duration: course.duration || "1-2 Years",
              assessmentScheme: unit.examType || "TVET CDACC Summative Assessment",
              examiningBody: course.examBody || "KNEC / TVET CDACC",
              kcsePrerequisite: course.kcsePrerequisite || "Grade D+ & Above",
              courseFeeAmount: course.tuitionFee || 25000
            });
            subjectsUpdated = true;
          }
        });

        if (subjectsUpdated) {
          EastportCollegeDatabase.save("subjects", updatedSubjects);
          localStorage.setItem("shule_subjects", JSON.stringify(updatedSubjects));
        }

        // 3. If previousUnitCode changed, update matching timetable entries
        if (previousUnitCode) {
          try {
            const entries = EastportCollegeDatabase.get<any[]>("timetable_entries") || [];
            let timetableModified = false;
            const updatedEntries = entries.map(ent => {
              if (ent.subjectId === "SUB-" + previousUnitCode.replace(/[^a-zA-Z0-9]/g, "").toUpperCase() || ent.subjectCode === previousUnitCode) {
                timetableModified = true;
                return {
                  ...ent,
                  subjectCode: updatedList.find(u => u.unitCode)?.unitCode || ent.subjectCode,
                  subjectName: updatedList.find(u => u.unitCode)?.unitTitle || ent.subjectName
                };
              }
              return ent;
            });
            if (timetableModified) {
              EastportCollegeDatabase.save("timetable_entries", updatedEntries);
            }
          } catch {}
        }
      } catch (subErr) {
        console.warn("Could not sync subject catalog:", subErr);
      }
    } catch (e) {
      console.warn("Failed saving course units:", e);
    }

    if (onUnitsUpdated) {
      onUnitsUpdated(courseId, updatedList);
    }
  };

  const showToast = (message: string, type: "success" | "info" = "success") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3500);
  };

  // Handler to Save (Add / Update) Unit
  const handleSaveUnit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const unitCode = ((fd.get("unitCode") as string) || "").trim().toUpperCase();
    const unitTitle = ((fd.get("unitTitle") as string) || "").trim();
    const unitType = (fd.get("unitType") as any) || "Core Competency";
    const termOffered = (fd.get("termOffered") as string) || "Year 1 Term 1";
    const creditHours = parseInt(fd.get("creditHours") as string) || 45;
    const examType = (fd.get("examType") as string) || "TVET CDACC Summative Assessment";
    const passingScore = parseInt(fd.get("passingScore") as string) || 50;
    const trainerLecturer = (fd.get("trainerLecturer") as string) || "";
    const description = (fd.get("description") as string) || "";

    if (!unitCode || !unitTitle) {
      alert("Unit Code and Unit Title are required.");
      return;
    }

    const unitObj: CourseUnit = {
      id: editingUnit ? editingUnit.id : ("U-" + courseCode + "-" + unitCode.replace(/[^a-zA-Z0-9]/g, "") + "-" + Date.now()),
      courseId,
      courseCode,
      unitCode,
      unitTitle,
      unitType,
      termOffered,
      creditHours,
      examType,
      passingScore,
      trainerLecturer,
      description
    };

    let updatedList: CourseUnit[] = [];
    const previousUnitCode = editingUnit?.unitCode;
    if (editingUnit) {
      updatedList = courseUnits.map(u => u.id === editingUnit.id ? unitObj : u);
      showToast("Unit \"" + unitTitle + "\" (" + unitCode + ") updated successfully!");
    } else {
      updatedList = [unitObj, ...courseUnits];
      showToast("New unit \"" + unitTitle + "\" (" + unitCode + ") added to course curriculum!");
    }

    setCourseUnits(updatedList);
    saveUnitsToStorage(updatedList, previousUnitCode);
    setEditingUnit(null);
    setIsAddingUnit(false);
  };

  // Handler to Delete Unit inside Modal
  const handleDeleteUnit = (unit: CourseUnit) => {
    if (confirm("Are you sure you want to delete unit \"" + unit.unitTitle + "\" (" + unit.unitCode + ") from " + courseName + "? This action will permanently remove it from this curriculum.")) {
      const remaining = courseUnits.filter(u => u.id !== unit.id);
      setCourseUnits(remaining);
      saveUnitsToStorage(remaining);
      setEditingUnit(null);
      setIsAddingUnit(false);
      showToast("Unit \"" + unit.unitTitle + "\" deleted from course curriculum.");
    }
  };

  // Handler to Link Individual Common TVET Unit
  const handleLinkCommonUnit = (cUnit: StandardCommonUnit, customTerm?: string) => {
    const isAlreadyLinked = courseUnits.some(
      u => u.unitCode.toUpperCase() === cUnit.code.toUpperCase() ||
           u.unitTitle.toLowerCase() === cUnit.title.toLowerCase()
    );

    if (isAlreadyLinked) {
      showToast(`Unit "${cUnit.title}" is already attached to this curriculum.`, "info");
      return;
    }

    const term = customTerm || selectedTermForCommonUnit[cUnit.code] || cUnit.defaultTerm;

    const newUnit: CourseUnit = {
      id: "U-" + courseCode + "-" + cUnit.code.replace(/[^a-zA-Z0-9]/g, "") + "-" + Date.now(),
      courseId,
      courseCode,
      unitCode: cUnit.code,
      unitTitle: cUnit.title,
      unitType: cUnit.unitType,
      termOffered: term,
      creditHours: cUnit.creditHours,
      examType: cUnit.examType,
      passingScore: cUnit.passingScore,
      trainerLecturer: "Institutional Shared Faculty",
      description: cUnit.description
    };

    const updated = [...courseUnits, newUnit];
    setCourseUnits(updated);
    saveUnitsToStorage(updated);
    showToast(`Linked cross-cutting unit "${cUnit.title}" to ${courseName}!`);
  };

  // Handler to Link Standard TVET 4-Unit Foundation Package
  const handleLinkStandardTVETPackage = () => {
    const isBusiness = (course.school || "").toLowerCase().includes("business") ||
                       (course.school || "").toLowerCase().includes("hospitality") ||
                       (course.school || "").toLowerCase().includes("tourism") ||
                       courseName.toLowerCase().includes("business") ||
                       courseName.toLowerCase().includes("accounting");

    const mathCode = isBusiness ? "CU-BMATH-102" : "CU-MATH-101";
    const targetCodes = [mathCode, "BC-ICT-101", "BC-COMM-101", "CU-ENT-101"];
    const unitsToAdd = STANDARD_TVET_COMMON_UNITS.filter(u => targetCodes.includes(u.code));

    let addedCount = 0;
    const currentList = [...courseUnits];

    unitsToAdd.forEach(cUnit => {
      const exists = currentList.some(
        u => u.unitCode.toUpperCase() === cUnit.code.toUpperCase() ||
             u.unitTitle.toLowerCase() === cUnit.title.toLowerCase()
      );
      if (!exists) {
        currentList.push({
          id: "U-" + courseCode + "-" + cUnit.code.replace(/[^a-zA-Z0-9]/g, "") + "-" + Date.now() + "-" + Math.random().toString(36).substring(2, 5),
          courseId,
          courseCode,
          unitCode: cUnit.code,
          unitTitle: cUnit.title,
          unitType: cUnit.unitType,
          termOffered: cUnit.defaultTerm,
          creditHours: cUnit.creditHours,
          examType: cUnit.examType,
          passingScore: cUnit.passingScore,
          trainerLecturer: "Institutional Shared Faculty",
          description: cUnit.description
        });
        addedCount++;
      }
    });

    if (addedCount > 0) {
      setCourseUnits(currentList);
      saveUnitsToStorage(currentList);
      showToast(`Linked ${addedCount} standard TVET foundation units (Math, ICT, Comm, Entrepreneurship) to curriculum!`);
    } else {
      showToast("All standard TVET foundation units are already in this curriculum.", "info");
    }
    setShowCommonUnitsModal(false);
  };

  // Handler to Clone Units from Another Course
  const handleExecuteCloneFromCourse = () => {
    if (!sourceCourseForClone) {
      alert("Please select a source programme to clone units from.");
      return;
    }

    const sourceCourseObj = allCourses.find(c => c.id === sourceCourseForClone);
    if (!sourceCourseObj) return;

    // Get units of source course
    let sourceUnits: CourseUnit[] = [];
    try {
      const stored = localStorage.getItem("eastport_course_units");
      if (stored) {
        const all: CourseUnit[] = JSON.parse(stored);
        sourceUnits = all.filter(u => u.courseId === sourceCourseObj.id || u.courseCode === sourceCourseObj.code);
      }
    } catch {}

    if (sourceUnits.length === 0) {
      sourceUnits = getDefaultCourseUnits(sourceCourseObj.id, sourceCourseObj.code, sourceCourseObj.name);
    }

    const unitsToImport = sourceUnits.filter(u => selectedUnitsToClone.includes(u.id));
    if (unitsToImport.length === 0) {
      alert("Please select at least one unit to import.");
      return;
    }

    let clonedCount = 0;
    const currentList = [...courseUnits];

    unitsToImport.forEach(su => {
      const exists = currentList.some(
        u => u.unitCode.toUpperCase() === su.unitCode.toUpperCase() ||
             u.unitTitle.toLowerCase() === su.unitTitle.toLowerCase()
      );
      if (!exists) {
        currentList.push({
          ...su,
          id: "U-" + courseCode + "-" + su.unitCode.replace(/[^a-zA-Z0-9]/g, "") + "-" + Date.now() + "-" + Math.random().toString(36).substring(2, 5),
          courseId,
          courseCode
        });
        clonedCount++;
      }
    });

    if (clonedCount > 0) {
      setCourseUnits(currentList);
      saveUnitsToStorage(currentList);
      showToast(`Successfully imported ${clonedCount} units from ${sourceCourseObj.name}!`);
    } else {
      showToast("All selected units already exist in the target curriculum.", "info");
    }

    setShowCloneCourseModal(false);
    setSourceCourseForClone("");
    setSelectedUnitsToClone([]);
  };

  // Filtered units for the main view
  const filteredUnits = courseUnits.filter(u => {
    const matchesSearch = !searchQuery.trim() ||
      u.unitTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.unitCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (u.description && u.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (u.trainerLecturer && u.trainerLecturer.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (u.termOffered && u.termOffered.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;

    if (filterType === "All") return true;
    if (filterType === "Core") return u.unitType === "Core Competency";
    if (filterType === "Common") return isCrossCuttingUnit(u);
    if (filterType === "Basic") return u.unitType === "Basic Competency";
    if (filterType === "Practical") return u.unitType === "Workshop Practical" || u.unitType === "Theory & Lab";
    if (filterType === "Attachment") return u.unitType === "Industrial Attachment";
    return true;
  });

  // Calculate stats
  const totalHours = courseUnits.reduce((sum, u) => sum + (u.creditHours || 0), 0);
  const coreCount = courseUnits.filter(u => u.unitType === "Core Competency").length;
  const commonCount = courseUnits.filter(u => isCrossCuttingUnit(u)).length;
  const basicCount = courseUnits.filter(u => u.unitType === "Basic Competency").length;
  const practicalCount = courseUnits.filter(u => u.unitType === "Workshop Practical" || u.unitType === "Theory & Lab").length;
  const attachCount = courseUnits.filter(u => u.unitType === "Industrial Attachment").length;

  const content = (
    <div className={embedded ? "bg-white rounded-3xl border border-slate-200 shadow-3xs flex flex-col overflow-hidden relative" : "bg-white rounded-3xl max-w-5xl w-full border border-slate-200 shadow-2xl flex flex-col max-h-[94vh] overflow-hidden my-auto animate-slideUp relative"}>

      {/* Modal Top Notification */}
      {notification && (
        <div className="absolute top-4 right-4 z-60 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-lg border border-emerald-500/40 text-xs font-bold flex items-center gap-2 animate-slideDown">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{notification.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 md:px-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-blue-500/20 flex items-center justify-center border border-blue-400/30 text-blue-400 shrink-0">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="bg-blue-600/90 text-white font-mono text-[10.5px] font-black uppercase px-2 py-0.5 rounded-md tracking-wider">
                {courseCode || "COURSE"}
              </span>
              <span className="text-xs text-indigo-300 font-bold">
                {course.level || "Diploma / Certificate"}
              </span>
              {course.school && (
                <span className="text-[10px] text-slate-400 hidden sm:inline-block">
                  • {course.school}
                </span>
              )}
            </div>
            <h3 className="text-base sm:text-lg font-black text-white tracking-tight mt-0.5 leading-snug">
              {embedded ? "Course Units & Curriculum Modules" : courseName}
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-end sm:self-auto">
          {/* Quick Programme Switcher Dropdown (If allCourses provided) */}
          {allCourses.length > 1 && onSelectCourse && (
            <div className="flex items-center gap-1.5 bg-slate-800/80 border border-indigo-500/30 rounded-xl px-2.5 py-1.5 shadow-2xs">
              <span className="text-[10px] text-indigo-300 font-bold hidden md:inline">Jump to:</span>
              <select
                value={course.id}
                onChange={(e) => {
                  const target = allCourses.find(c => c.id === e.target.value);
                  if (target) onSelectCourse(target);
                }}
                className="bg-transparent text-white font-bold text-xs outline-hidden cursor-pointer max-w-[160px] sm:max-w-[200px] truncate"
                title="Switch active programme view"
              >
                {allCourses.map(c => (
                  <option key={c.id} value={c.id} className="bg-slate-900 text-white">
                    {c.code} - {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {!embedded && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-rose-600 text-slate-400 hover:text-white transition-colors cursor-pointer"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Curriculum Metrics & Fast Action Bar */}
      <div className="bg-slate-50 border-b border-slate-200 p-2.5 md:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 shrink-0">
        {/* Metrics summary chips */}
        <div className="flex items-center gap-2 flex-wrap text-xs">
          <div className="bg-white px-2.5 py-1 rounded-xl border border-slate-200 font-extrabold text-slate-800 flex items-center gap-1.5 shadow-3xs">
            <Layers className="w-3.5 h-3.5 text-indigo-600" />
            <span>{courseUnits.length} Units &amp; Modules</span>
          </div>
          <div className="bg-white px-2.5 py-1 rounded-xl border border-slate-200 font-extrabold text-slate-800 flex items-center gap-1.5 shadow-3xs">
            <Clock className="w-3.5 h-3.5 text-blue-600" />
            <span>{totalHours} Guided Hours</span>
          </div>
          <div className="hidden sm:flex items-center gap-1 text-[11px] font-bold text-slate-500 bg-slate-200/60 px-2.5 py-1 rounded-xl">
            <span className="text-indigo-700">{coreCount} Core</span> • 
            <span className="text-teal-700">{commonCount} Common</span> • 
            <span className="text-sky-700">{basicCount} Basic</span> • 
            <span className="text-amber-700">{practicalCount} Practicals</span> • 
            <span className="text-emerald-700">{attachCount} Attachment</span>
          </div>
        </div>

        {/* Action CTAs */}
        <div className="flex items-center gap-2 flex-wrap self-stretch sm:self-auto">
          {/* Link Common TVET Units CTA */}
          <button
            type="button"
            onClick={() => setShowCommonUnitsModal(true)}
            className="px-3 py-1.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 shadow-xs hover:shadow-md transition-all cursor-pointer active:scale-95"
            title="Link universal cross-cutting common units (Applied Math, Digital Literacy, Communication, Entrepreneurship, OSHA)"
          >
            <Globe className="w-3.5 h-3.5 text-teal-200" />
            <span>Link Common TVET Units</span>
          </button>

          {/* Copy from Another Course CTA */}
          {allCourses.length > 1 && (
            <button
              type="button"
              onClick={() => {
                const firstOther = allCourses.find(c => c.id !== course.id);
                if (firstOther) setSourceCourseForClone(firstOther.id);
                setShowCloneCourseModal(true);
              }}
              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              title="Copy / import curriculum modular units from another course"
            >
              <Copy className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">Copy from Course</span>
            </button>
          )}

          {/* Add custom unit CTA */}
          <button
            type="button"
            onClick={() => {
              setEditingUnit(null);
              setIsAddingUnit(true);
            }}
            className="px-3.5 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 shadow-md hover:shadow-lg transition-all cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Add Custom Unit</span>
          </button>
        </div>
      </div>

      {/* Modal / Container Body */}
      <div className={`p-3 md:p-4 space-y-3 flex-1 ${embedded ? "" : "overflow-y-auto"}`}>

        {/* Search and Category Filter Tabs */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
          {/* Search Input */}
          <div className="relative w-full sm:w-72">
            <span className="absolute left-3 top-2 text-slate-400">
              <Search className="w-3.5 h-3.5" />
            </span>
            <input
              type="text"
              placeholder="Search unit name, code, syllabus, term..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-hidden font-medium"
            />
          </div>

          {/* Filter Pills with Badge Counts */}
          <div className="flex items-center gap-1 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            {[
              { id: "All", label: "All Units", count: courseUnits.length },
              { id: "Core", label: "Core Specialty", count: coreCount },
              { id: "Common", label: "Cross-Cutting Common", count: commonCount },
              { id: "Basic", label: "Basic Competency", count: basicCount },
              { id: "Practical", label: "Practicals", count: practicalCount },
              { id: "Attachment", label: "Attachment", count: attachCount }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterType(tab.id)}
                className={"px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 " + (
                  filterType === tab.id
                    ? "bg-slate-900 text-white shadow-2xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                )}
              >
                <span>{tab.label}</span>
                <span className={"text-[9.5px] px-1.5 py-0.2 rounded-full font-black " + (
                  filterType === tab.id ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"
                )}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Units Table / Listing */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-3xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100/90 border-b border-slate-200 text-[10px] uppercase text-slate-600 font-black tracking-wider">
                  <th className="py-2 px-3 w-32 min-w-[110px]">Unit Code</th>
                  <th className="py-2 px-3 min-w-[280px]">Unit / Module Title &amp; Syllabus</th>
                  <th className="py-2 px-3 w-28 min-w-[90px] text-center">Guided Hrs</th>
                  <th className="py-2 px-3 w-60 min-w-[200px]">Assessment Scheme</th>
                  <th className="py-2 px-3 w-28 min-w-[95px] text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUnits.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 px-4 text-center text-slate-400">
                      <BookOpen className="w-7 h-7 text-slate-300 mx-auto mb-1.5" />
                      <p className="font-bold text-slate-600 text-xs">No units found matching your search / filter criteria.</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Use <strong>"Link Common TVET Units"</strong> to attach shared institutional units or click <strong>"Add Custom Unit"</strong>.
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredUnits.map((unit) => {
                    const isCommon = isCrossCuttingUnit(unit);
                    return (
                      <tr key={unit.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2 px-3 align-middle">
                          <div className="space-y-0.5">
                            <span className="font-mono font-black text-xs text-indigo-950 bg-indigo-50/90 border border-indigo-200/80 px-2 py-0.5 rounded-lg inline-block text-center shadow-2xs whitespace-nowrap">
                              {unit.unitCode}
                            </span>
                            {isCommon && (
                              <span className="inline-flex items-center gap-1 text-[8.5px] font-black text-teal-800 bg-teal-50 border border-teal-200 px-1 py-0.2 rounded-md block w-fit">
                                <Share2 className="w-2.5 h-2.5 text-teal-600" />
                                <span>Shared Unit</span>
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-2 px-3 align-middle">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <strong className="font-black text-slate-900 text-xs leading-snug">
                                {unit.unitTitle}
                              </strong>
                              {unit.unitType === "Core Competency" && (
                                <span className="inline-flex items-center gap-1 text-[9px] font-extrabold bg-indigo-50 text-indigo-900 border border-indigo-200 px-1.5 py-0.2 rounded-md">
                                  <Target className="w-2.5 h-2.5 text-indigo-600" />
                                  Core Specialty
                                </span>
                              )}
                              {unit.unitType === "Common Unit" && (
                                <span className="inline-flex items-center gap-1 text-[9px] font-extrabold bg-teal-50 text-teal-900 border border-teal-200 px-1.5 py-0.2 rounded-md">
                                  <Globe className="w-2.5 h-2.5 text-teal-600" />
                                  Cross-Cutting Common
                                </span>
                              )}
                              {unit.unitType === "Basic Competency" && (
                                <span className="inline-flex items-center gap-1 text-[9px] font-extrabold bg-sky-50 text-sky-900 border border-sky-200 px-1.5 py-0.2 rounded-md">
                                  <Zap className="w-2.5 h-2.5 text-sky-600" />
                                  Basic Foundation
                                </span>
                              )}
                              {unit.unitType === "Workshop Practical" && (
                                <span className="inline-flex items-center gap-1 text-[9px] font-extrabold bg-amber-50 text-amber-900 border border-amber-200 px-1.5 py-0.2 rounded-md">
                                  <Wrench className="w-2.5 h-2.5 text-amber-600" />
                                  Workshop / Lab
                                </span>
                              )}
                              {unit.unitType === "Industrial Attachment" && (
                                <span className="inline-flex items-center gap-1 text-[9px] font-extrabold bg-emerald-50 text-emerald-900 border border-emerald-200 px-1.5 py-0.2 rounded-md">
                                  <Building2 className="w-2.5 h-2.5 text-emerald-600" />
                                  Field Attachment
                                </span>
                              )}
                            </div>

                            {unit.description && (
                              <p className="text-[10.5px] text-slate-500 line-clamp-2 leading-relaxed font-medium">
                                {unit.description}
                              </p>
                            )}

                            <div className="flex items-center gap-2.5 text-[9.5px] text-slate-400 font-semibold flex-wrap">
                              {unit.termOffered && (
                                <div className="flex items-center gap-1 text-indigo-700 bg-indigo-50/60 px-1.5 py-0.2 rounded-md font-bold">
                                  <Calendar className="w-2.5 h-2.5 text-indigo-500" />
                                  <span>{unit.termOffered}</span>
                                </div>
                              )}
                              {unit.trainerLecturer && (
                                <div className="flex items-center gap-1">
                                  <span className="w-1 h-1 rounded-full bg-slate-300" />
                                  <span>Trainer: {unit.trainerLecturer}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="py-2 px-3 text-center align-middle font-mono font-black text-slate-800 text-xs">
                          <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200/80 whitespace-nowrap">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span>{unit.creditHours || 45} Hrs</span>
                          </div>
                        </td>

                        <td className="py-2 px-3 align-middle">
                          <div className="space-y-0.5">
                            <span className="text-[10.5px] font-bold text-slate-700 block leading-tight">
                              {unit.examType || "TVET CDACC Assessment"}
                            </span>
                            {unit.passingScore && (
                              <span className="inline-flex items-center gap-1 text-[9px] text-emerald-800 font-extrabold bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded-md whitespace-nowrap">
                                <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                                <span>Pass Mark: {unit.passingScore}%</span>
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-2 px-3 text-center align-middle">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingUnit(unit);
                              setIsAddingUnit(false);
                            }}
                            className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-black transition-all cursor-pointer inline-flex items-center gap-1 shadow-2xs active:scale-95 whitespace-nowrap"
                            title="Open Unit Details, Classification & Semester Settings"
                          >
                            <Sliders className="w-3 h-3 text-amber-400" />
                            <span>Actions</span>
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

      </div>

      {/* Footer Bar */}
      <div className="bg-slate-50 border-t border-slate-200 p-4 md:px-7 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
        <span className="text-[11px] text-slate-500 font-medium flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span>Course units and modules synchronize with the Timetabling Engine, Student Portfolios, and Exam Boards.</span>
        </span>

        {!embedded && onClose && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer shadow-sm"
            >
              Done &amp; Close
            </button>
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* MODAL 1: LINK CROSS-CUTTING COMMON TVET UNITS LIBRARY */}
      {/* ========================================================= */}
      {showCommonUnitsModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 z-60 animate-fadeIn overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full border border-slate-200 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden my-auto animate-slideUp">
            {/* Header */}
            <div className="bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 text-white p-5 md:px-7 flex items-center justify-between border-b border-teal-900/60 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-teal-500/20 flex items-center justify-center border border-teal-400/30 text-teal-300">
                  <Globe className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-base font-black text-white">
                    Institutional Cross-Cutting Common Units Library
                  </h4>
                  <p className="text-[11px] text-teal-200/80">
                    Attach standard TVET CDACC / KNEC common units (Mathematics, ICT, Communication, Entrepreneurship) without duplication.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowCommonUnitsModal(false)}
                className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-rose-600 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick 1-Click TVET Foundation Package Banner */}
            <div className="bg-gradient-to-r from-teal-50 via-emerald-50 to-teal-50 p-4 px-5 md:px-7 border-b border-teal-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shrink-0">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-xs font-black text-teal-950">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  <span>Standard 4-Unit TVET Foundation Package</span>
                </div>
                <p className="text-[11px] text-teal-800 font-medium">
                  One-click attach: <strong>Applied/Business Math + Digital Literacy + Communication Skills + Entrepreneurship</strong>.
                </p>
              </div>

              <button
                type="button"
                onClick={handleLinkStandardTVETPackage}
                className="px-4 py-2 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-sm transition-all cursor-pointer active:scale-95 shrink-0"
              >
                <Check className="w-4 h-4" />
                <span>Link TVET 4-Unit Package</span>
              </button>
            </div>

            {/* Filters and Search for Common Units */}
            <div className="p-4 md:px-7 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search common unit title or code..."
                  value={commonUnitSearch}
                  onChange={(e) => setCommonUnitSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:border-teal-600 outline-hidden font-medium"
                />
              </div>

              <div className="flex items-center gap-1 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
                {[
                  { id: "All", label: "All Common Units" },
                  { id: "Mathematics & Quantitative", label: "Mathematics" },
                  { id: "Digital Literacy & ICT", label: "Digital Literacy" },
                  { id: "Communication & Ethics", label: "Communication" },
                  { id: "Enterprise & Innovation", label: "Entrepreneurship" },
                  { id: "Safety & Environment", label: "Safety & Health" }
                ].map(cTab => (
                  <button
                    key={cTab.id}
                    type="button"
                    onClick={() => setCommonUnitsCategoryFilter(cTab.id)}
                    className={"px-3 py-1 rounded-lg text-[10.5px] font-bold whitespace-nowrap transition-all cursor-pointer " + (
                      commonUnitsCategoryFilter === cTab.id
                        ? "bg-teal-900 text-white shadow-2xs"
                        : "bg-slate-200/70 text-slate-700 hover:bg-slate-200"
                    )}
                  >
                    {cTab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* List of Standard Common Units */}
            <div className="p-4 md:p-6 overflow-y-auto max-h-[60vh] space-y-3.5 flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {STANDARD_TVET_COMMON_UNITS
                  .filter(cUnit => {
                    const matchesCategory = commonUnitsCategoryFilter === "All" || cUnit.category === commonUnitsCategoryFilter;
                    const matchesSearch = !commonUnitSearch.trim() ||
                      cUnit.title.toLowerCase().includes(commonUnitSearch.toLowerCase()) ||
                      cUnit.code.toLowerCase().includes(commonUnitSearch.toLowerCase()) ||
                      cUnit.description.toLowerCase().includes(commonUnitSearch.toLowerCase());
                    return matchesCategory && matchesSearch;
                  })
                  .map(cUnit => {
                    const existingUnit = courseUnits.find(
                      u => u.unitCode.toUpperCase() === cUnit.code.toUpperCase() ||
                           u.unitTitle.toLowerCase() === cUnit.title.toLowerCase()
                    );
                    const isAlreadyLinked = !!existingUnit;
                    const activeTerm = selectedTermForCommonUnit[cUnit.code] || cUnit.defaultTerm;

                    return (
                      <div
                        key={cUnit.code}
                        className={"p-4 rounded-2xl border transition-all flex flex-col justify-between " + (
                          isAlreadyLinked
                            ? "bg-teal-50/40 border-teal-200"
                            : "bg-white border-slate-200 hover:border-teal-300 shadow-3xs"
                        )}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="font-mono font-black text-xs bg-slate-900 text-teal-300 px-2.5 py-0.5 rounded-md">
                              {cUnit.code}
                            </span>
                            <span className="text-[10px] font-extrabold text-teal-800 bg-teal-100/80 px-2 py-0.5 rounded-full">
                              {cUnit.category}
                            </span>
                          </div>

                          <div>
                            <h5 className="font-black text-slate-900 text-xs leading-snug">
                              {cUnit.title}
                            </h5>
                            <p className="text-[11px] text-slate-500 line-clamp-2 mt-1 font-medium leading-relaxed">
                              {cUnit.description}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 text-[10.5px] font-bold text-slate-600 flex-wrap">
                            <span className="bg-slate-100 px-2 py-0.5 rounded-md flex items-center gap-1"><Clock className="w-3 h-3 text-slate-500" /> {cUnit.creditHours} Hrs</span>
                            <span className="bg-slate-100 px-2 py-0.5 rounded-md flex items-center gap-1"><Target className="w-3 h-3 text-slate-500" /> Pass: {cUnit.passingScore}%</span>
                            <span className="text-[10px] text-slate-400 italic">• {cUnit.recommendedFor}</span>
                          </div>
                        </div>

                        {/* Action Box */}
                        <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                          {isAlreadyLinked ? (
                            <div className="flex items-center gap-1.5 text-xs font-black text-teal-800 bg-teal-100/90 px-3 py-1.5 rounded-xl w-full justify-center">
                              <CheckCircle2 className="w-4 h-4 text-teal-600" />
                              <span>Already Linked ({existingUnit.termOffered || "Curriculum"})</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 w-full">
                              <select
                                value={activeTerm}
                                onChange={(e) => {
                                  setSelectedTermForCommonUnit(prev => ({
                                    ...prev,
                                    [cUnit.code]: e.target.value
                                  }));
                                }}
                                className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800 outline-hidden cursor-pointer"
                              >
                                <option value="Year 1 Term 1">Year 1 Term 1</option>
                                <option value="Year 1 Term 2">Year 1 Term 2</option>
                                <option value="Year 1 Term 3">Year 1 Term 3</option>
                                <option value="Year 2 Term 1">Year 2 Term 1</option>
                                <option value="Year 2 Term 2">Year 2 Term 2</option>
                                <option value="Year 2 Term 3">Year 2 Term 3</option>
                              </select>

                              <button
                                type="button"
                                onClick={() => handleLinkCommonUnit(cUnit, activeTerm)}
                                className="flex-1 px-3 py-1.5 bg-slate-900 hover:bg-teal-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1 transition-all cursor-pointer shadow-xs active:scale-95"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Link to Course</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 px-7 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <span className="text-[11px] text-slate-500 font-medium">
                Common units share institutional syllabus templates to keep course offerings uniform and audit-compliant.
              </span>
              <button
                type="button"
                onClick={() => setShowCommonUnitsModal(false)}
                className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Close Library
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 2: COPY / CLONE UNITS FROM ANOTHER COURSE */}
      {/* ========================================================= */}
      {showCloneCourseModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 z-60 animate-fadeIn overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden my-auto animate-slideUp">
            {/* Header */}
            <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 md:px-7 flex items-center justify-between border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 flex items-center justify-center border border-indigo-400/30 text-indigo-300">
                  <Copy className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-base font-black text-white">
                    Copy Curriculum Units from Another Programme
                  </h4>
                  <p className="text-[11px] text-slate-300">
                    Inherit syllabus modules from an existing programme into <span className="text-amber-300 font-bold">{courseName}</span>.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowCloneCourseModal(false)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 md:p-6 overflow-y-auto space-y-4 flex-1">
              {/* Source Course Selector */}
              <div className="space-y-1.5">
                <label className="text-[10.5px] uppercase font-black text-slate-700 block">
                  Select Source Academic Programme *
                </label>
                <select
                  value={sourceCourseForClone}
                  onChange={(e) => {
                    setSourceCourseForClone(e.target.value);
                    setSelectedUnitsToClone([]);
                  }}
                  className="w-full bg-slate-50 p-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:border-indigo-600 outline-hidden cursor-pointer"
                >
                  <option value="">-- Choose Programme to copy from --</option>
                  {allCourses
                    .filter(c => c.id !== course.id)
                    .map(c => (
                      <option key={c.id} value={c.id}>
                        {c.code} - {c.name} ({c.level})
                      </option>
                    ))}
                </select>
              </div>

              {/* Unit Checklist from Source Course */}
              {sourceCourseForClone && (() => {
                const srcObj = allCourses.find(c => c.id === sourceCourseForClone);
                if (!srcObj) return null;

                let srcUnits: CourseUnit[] = [];
                try {
                  const stored = localStorage.getItem("eastport_course_units");
                  if (stored) {
                    const all: CourseUnit[] = JSON.parse(stored);
                    srcUnits = all.filter(u => u.courseId === srcObj.id || u.courseCode === srcObj.code);
                  }
                } catch {}
                if (srcUnits.length === 0) {
                  srcUnits = getDefaultCourseUnits(srcObj.id, srcObj.code, srcObj.name);
                }

                const allSelected = srcUnits.length > 0 && selectedUnitsToClone.length === srcUnits.length;

                return (
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-800">
                        Available Units in {srcObj.name} ({srcUnits.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (allSelected) {
                            setSelectedUnitsToClone([]);
                          } else {
                            setSelectedUnitsToClone(srcUnits.map(u => u.id));
                          }
                        }}
                        className="text-xs font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                      >
                        {allSelected ? "Deselect All" : "Select All Units"}
                      </button>
                    </div>

                    <div className="max-h-60 overflow-y-auto space-y-2 border border-slate-200 rounded-2xl p-2 bg-slate-50">
                      {srcUnits.map(su => {
                        const isChecked = selectedUnitsToClone.includes(su.id);
                        const alreadyInTarget = courseUnits.some(
                          u => u.unitCode.toUpperCase() === su.unitCode.toUpperCase() ||
                               u.unitTitle.toLowerCase() === su.unitTitle.toLowerCase()
                        );

                        return (
                          <label
                            key={su.id}
                            className={"flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer " + (
                              isChecked ? "bg-indigo-50/80 border-indigo-300" : "bg-white border-slate-200 hover:bg-slate-100/70"
                            )}
                          >
                            <div className="flex items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => {
                                  if (isChecked) {
                                    setSelectedUnitsToClone(selectedUnitsToClone.filter(id => id !== su.id));
                                  } else {
                                    setSelectedUnitsToClone([...selectedUnitsToClone, su.id]);
                                  }
                                }}
                                className="w-4 h-4 rounded-md text-indigo-600 cursor-pointer"
                              />
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono font-black text-[11px] text-slate-900 bg-slate-100 px-1.5 py-0.2 rounded-md">
                                    {su.unitCode}
                                  </span>
                                  <strong className="text-xs text-slate-800 font-bold">{su.unitTitle}</strong>
                                </div>
                                <span className="text-[10px] text-slate-400 font-medium">
                                  {su.unitType} • {su.creditHours} Hrs • {su.termOffered || "Year 1"}
                                </span>
                              </div>
                            </div>

                            {alreadyInTarget && (
                              <span className="text-[9.5px] font-black text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-md">
                                Already Present
                              </span>
                            )}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Footer */}
            <div className="bg-slate-50 border-t border-slate-200 p-4 md:px-7 flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setShowCloneCourseModal(false)}
                className="px-4 py-2 text-slate-600 hover:text-slate-800 font-bold hover:bg-slate-200 rounded-xl transition-colors cursor-pointer text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteCloneFromCourse}
                disabled={selectedUnitsToClone.length === 0}
                className="px-5 py-2 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 disabled:opacity-50 text-white font-black rounded-xl shadow-md transition-all cursor-pointer text-xs flex items-center gap-1.5"
              >
                <Copy className="w-4 h-4" />
                <span>Import {selectedUnitsToClone.length} Selected Units</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* SUB-MODAL: EDIT / ADD COURSE UNIT (WITH DELETE INSIDE POPUP) */}
      {/* ========================================================= */}
      {(editingUnit !== null || isAddingUnit) && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 z-60 animate-fadeIn overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden my-auto animate-slideUp">
            
            {/* Sub-modal Header */}
            <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-4 sm:p-5 md:px-7 flex items-center justify-between border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-500/20 flex items-center justify-center border border-blue-400/30 text-blue-400">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm sm:text-base font-black text-white">
                    {editingUnit ? ("Edit Unit: " + editingUnit.unitTitle) : "Add New Course Unit / Module"}
                  </h4>
                  <span className="text-[10px] text-indigo-300 font-medium block">
                    Course: {courseCode} - {courseName}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingUnit(null);
                  setIsAddingUnit(false);
                }}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-400 hover:text-white transition-colors cursor-pointer"
                title="Close popup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Sub-modal Form */}
            <form onSubmit={handleSaveUnit} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-4 sm:p-5 overflow-y-auto space-y-3 flex-1">

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Unit Code */}
                  <div className="space-y-1">
                    <label className="text-[10.5px] uppercase font-black text-slate-700 block">
                      Unit / Module Code *
                    </label>
                    <input
                      name="unitCode"
                      type="text"
                      required
                      defaultValue={editingUnit?.unitCode || ""}
                      placeholder="e.g. DICT-102 or CNA-201 or BC-01"
                      className="w-full bg-slate-50 px-3 py-1.5 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:bg-white focus:border-indigo-600 outline-hidden uppercase"
                    />
                  </div>

                  {/* Competency Classification */}
                  <div className="space-y-1">
                    <label className="text-[10.5px] uppercase font-black text-slate-700 block">
                      Unit Classification *
                    </label>
                    <select
                      name="unitType"
                      defaultValue={editingUnit?.unitType || "Core Competency"}
                      className="w-full bg-slate-50 px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:border-indigo-600 outline-hidden cursor-pointer"
                    >
                      <option value="Core Competency">Core Competency Unit</option>
                      <option value="Basic Competency">Basic Competency Unit</option>
                      <option value="Common Unit">Common Unit of Competency</option>
                      <option value="Workshop Practical">Workshop Practical &amp; Lab Session</option>
                      <option value="Industrial Attachment">Industrial Attachment &amp; Field Work</option>
                      <option value="Elective">Elective Specialization</option>
                      <option value="Theory & Lab">Theory &amp; Laboratory Combined</option>
                    </select>
                  </div>
                </div>

                {/* Unit Title */}
                <div className="space-y-1">
                  <label className="text-[10.5px] uppercase font-black text-slate-700 block">
                    Course Unit / Module Title *
                  </label>
                  <input
                    name="unitTitle"
                    type="text"
                    required
                    defaultValue={editingUnit?.unitTitle || ""}
                    placeholder="e.g. Structured Programming in C/C++ or Patient Vital Signs Monitoring"
                    className="w-full bg-slate-50 px-3.5 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:border-indigo-600 outline-hidden"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Term Offered */}
                  <div className="space-y-1">
                    <label className="text-[10.5px] uppercase font-black text-slate-700 block">
                      Term / Semester Offered
                    </label>
                    <select
                      name="termOffered"
                      defaultValue={editingUnit?.termOffered || "Year 1 Term 1"}
                      className="w-full bg-slate-50 px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:border-indigo-600 outline-hidden cursor-pointer"
                    >
                      <option value="Year 1 Term 1">Year 1 Term 1</option>
                      <option value="Year 1 Term 2">Year 1 Term 2</option>
                      <option value="Year 1 Term 3">Year 1 Term 3</option>
                      <option value="Year 2 Term 1">Year 2 Term 1</option>
                      <option value="Year 2 Term 2">Year 2 Term 2</option>
                      <option value="Year 2 Term 3">Year 2 Term 3</option>
                      <option value="Term 1">Term 1</option>
                      <option value="Term 2">Term 2</option>
                      <option value="Term 3">Term 3</option>
                    </select>
                  </div>

                  {/* Credit / Guided Hours */}
                  <div className="space-y-1">
                    <label className="text-[10.5px] uppercase font-black text-slate-700 block">
                      Guided Hours (Hrs)
                    </label>
                    <input
                      name="creditHours"
                      type="number"
                      min={1}
                      max={300}
                      defaultValue={editingUnit?.creditHours ?? 45}
                      className="w-full bg-slate-50 px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono font-black text-slate-900 focus:bg-white focus:border-indigo-600 outline-hidden"
                    />
                  </div>

                  {/* Passing Score */}
                  <div className="space-y-1">
                    <label className="text-[10.5px] uppercase font-black text-slate-700 block">
                      Pass Benchmark (%)
                    </label>
                    <input
                      name="passingScore"
                      type="number"
                      min={30}
                      max={100}
                      defaultValue={editingUnit?.passingScore ?? 50}
                      className="w-full bg-slate-50 px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono font-black text-slate-900 focus:bg-white focus:border-indigo-600 outline-hidden"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Exam Scheme */}
                  <div className="space-y-1">
                    <label className="text-[10.5px] uppercase font-black text-slate-700 block">
                      Assessment &amp; Examination Scheme
                    </label>
                    <select
                      name="examType"
                      defaultValue={editingUnit?.examType || "TVET CDACC Summative & Internal Practical"}
                      className="w-full bg-slate-50 px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:bg-white focus:border-indigo-600 outline-hidden cursor-pointer"
                    >
                      <option value="TVET CDACC Summative & Internal Practical">TVET CDACC Summative &amp; Internal Practical</option>
                      <option value="KNEC Modular Theory & Practical Exam">KNEC Modular Theory &amp; Practical Exam</option>
                      <option value="Continuous Assessment Portfolio (CAT 30% + Final 70%)">Continuous Assessment Portfolio (CAT 30% + Final 70%)</option>
                      <option value="Hands-on Workshop Practical Assessment">Hands-on Workshop Practical Assessment</option>
                      <option value="Hospital / Industry Supervisor Logbook & Defense">Hospital / Industry Supervisor Logbook &amp; Defense</option>
                      <option value="Internal Faculty Competency Evaluation">Internal Faculty Competency Evaluation</option>
                    </select>
                  </div>

                  {/* Assigned Trainer / Lecturer */}
                  <div className="space-y-1">
                    <label className="text-[10.5px] uppercase font-black text-slate-700 block">
                      Trainer / Department Lecturer (Optional)
                    </label>
                    <input
                      name="trainerLecturer"
                      type="text"
                      defaultValue={editingUnit?.trainerLecturer || ""}
                      placeholder="e.g. Lead Assessor / Senior Lecturer"
                      className="w-full bg-slate-50 px-3.5 py-2 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-600 outline-hidden"
                    />
                  </div>
                </div>

                {/* Syllabus Overview */}
                <div className="space-y-1">
                  <label className="text-[10.5px] uppercase font-black text-slate-700 block">
                    Syllabus Outline &amp; Key Learning Outcomes
                  </label>
                  <textarea
                    name="description"
                    rows={3}
                    defaultValue={editingUnit?.description || ""}
                    placeholder="Summarize the learning topics, practical lab exercises, tools/equipment used, and certification benchmarks..."
                    className="w-full bg-slate-50 p-3 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-600 outline-hidden resize-none"
                  />
                </div>

              </div>

              {/* Sub-modal Footer (With Delete Button Safely Inside Popup) */}
              <div className="bg-slate-50 border-t border-slate-200 p-3 sm:px-5 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2">
                  {editingUnit && (
                    <button
                      type="button"
                      onClick={() => handleDeleteUnit(editingUnit)}
                      className="px-3.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 hover:text-rose-900 border border-rose-200 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center gap-1.5"
                      title="Permanently remove this unit from course"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                      <span>Delete Unit</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingUnit(null);
                      setIsAddingUnit(false);
                    }}
                    className="px-3.5 py-1.5 text-slate-600 hover:text-slate-800 font-bold hover:bg-slate-200 rounded-xl transition-colors cursor-pointer text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black rounded-xl shadow-md transition-all cursor-pointer text-xs flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{editingUnit ? "Save Unit Changes" : "Add Unit to Curriculum"}</span>
                  </button>
                </div>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 z-50 animate-fadeIn overflow-y-auto">
      {content}
    </div>
  );
};
