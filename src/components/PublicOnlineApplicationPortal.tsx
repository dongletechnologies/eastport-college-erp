/**
 * Public Online Student Application Portal for Eastport International Training College (EITC)
 * Allows prospective students to apply online from the college website.
 * Data is immediately saved into the system's central database for the Admissions & Enrolment Desk.
 * 
 * Streamlined 3-Step Frictionless Application Flow:
 * - Step 1: Programme Selection & Study Mode (School filter, search, balanced course cards)
 * - Step 2: Applicant Particulars & Academic Records (Balanced 2-column cards for identity, KCSE, sponsor)
 * - Step 3: Verification & Instant Submission (Summary review, PDF acknowledgment slip, instant CRM logging)
 */

import React, { useState, useMemo } from "react";
import {
  GraduationCap,
  BookOpen,
  CheckCircle2,
  Calendar,
  Clock,
  User,
  Mail,
  Phone,
  MapPin,
  FileText,
  Upload,
  Sparkles,
  ShieldCheck,
  ChevronRight,
  ArrowLeft,
  Download,
  AlertCircle,
  Building,
  Award,
  Check,
  Printer,
  Copy,
  Globe,
  Code,
  Share2,
  X,
  Search,
  Filter,
  CheckCircle,
  ExternalLink,
  UserCheck,
  Briefcase,
  Layers,
  HelpCircle,
  Target
} from "lucide-react";
import { EASTPORT_COURSES_CATALOG, EASTPORT_SCHOOLS, EastportCollegeDatabase } from "../db";
import { EastportCourse, Applicant, SchoolProfile } from "../types";
import { EASTPORT_OFFICIAL_LOGO_BASE64 } from "../lib/eastportLogoBase64";
import { getOfficialInstitutionLetterheadHtml, getOfficialDocumentStyles } from "../utils/officialLetterhead";
import { getRealtimeSocket } from "../lib/socketClient";
import { formatDate } from "../lib/dateUtils";

export interface PublicOnlineApplicationPortalProps {
  initialCourseId?: string;
  onClose?: () => void;
  isEmbedded?: boolean;
}

export const PublicOnlineApplicationPortal: React.FC<PublicOnlineApplicationPortalProps> = ({
  initialCourseId,
  onClose,
  isEmbedded
}) => {
  const profile: SchoolProfile = (() => {
    try {
      const p = EastportCollegeDatabase.get<SchoolProfile>("profile");
      if (p && p.name) return p;
    } catch {}
    return {
      name: "Eastport International Training College",
      motto: "Excellence in Professional Skills, Technology & Innovation",
      address: "Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD",
      phone: "0757 478 077 / 0787 185 959",
      email: "admissions@eastportinternationalcollege.ac.ke",
      website: "eastportinternationalcollege.ac.ke",
      moeRegNumber: "TVETA/REG/COLLEGE/00341"
    } as SchoolProfile;
  })();

  const loadPortalCourses = (): EastportCourse[] => {
    try {
      const dbCourses = EastportCollegeDatabase.get<EastportCourse[]>("courses");
      if (dbCourses && Array.isArray(dbCourses) && dbCourses.length > 0) return dbCourses;
      const stored = localStorage.getItem("eastport_courses_catalog");
      if (stored) return JSON.parse(stored);
    } catch {}
    return EASTPORT_COURSES_CATALOG;
  };

  const [allCourses, setAllCourses] = useState<EastportCourse[]>(() => loadPortalCourses());

  React.useEffect(() => {
    const handleCoursesSync = (e: any) => {
      if (e?.detail && Array.isArray(e.detail) && e.detail.length > 0) {
        setAllCourses(e.detail);
      } else {
        setAllCourses(loadPortalCourses());
      }
    };
    window.addEventListener("eastport_courses_updated", handleCoursesSync);
    window.addEventListener("storage", handleCoursesSync);
    return () => {
      window.removeEventListener("eastport_courses_updated", handleCoursesSync);
      window.removeEventListener("storage", handleCoursesSync);
    };
  }, []);

  // Streamlined 3-Step Wizard State
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);
  const [selectedSchool, setSelectedSchool] = useState<string>("All");
  const [courseSearchQuery, setCourseSearchQuery] = useState<string>("");
  const [selectedCourseId, setSelectedCourseId] = useState<string>(initialCourseId || "");

  React.useEffect(() => {
    if (initialCourseId) {
      setSelectedCourseId(initialCourseId);
    }
  }, [initialCourseId]);
  const [studyMode, setStudyMode] = useState<string>("Full-Time Regular (Day)");
  const [intakeSession, setIntakeSession] = useState<string>("January 2027 Intake");

  // Personal Info (Step 2)
  const [fullName, setFullName] = useState<string>("");
  const [gender, setGender] = useState<"Male" | "Female" | "Other">("Male");
  const [dateOfBirth, setDateOfBirth] = useState<string>("");
  const [nationalIdNo, setNationalIdNo] = useState<string>("");
  const [applicantPhone, setApplicantPhone] = useState<string>("");
  const [applicantEmail, setApplicantEmail] = useState<string>("");
  const [county, setCounty] = useState<string>("Kericho");
  const [town, setTown] = useState<string>("");

  // Academic Background (Step 2)
  const [previousSchool, setPreviousSchool] = useState<string>("");
  const [kcseIndexNo, setKcseIndexNo] = useState<string>("");
  const [kcseYear, setKcseYear] = useState<string>("2025");
  const [kcseMeanGrade, setKcseMeanGrade] = useState<string>("C-");

  // Sponsor / Guardian (Step 2)
  const [parentName, setParentName] = useState<string>("");
  const [parentRelationship, setParentRelationship] = useState<string>("Parent / Guardian");
  const [parentPhone, setParentPhone] = useState<string>("");
  const [parentEmail, setParentEmail] = useState<string>("");
  const [parentOccupation, setParentOccupation] = useState<string>("");

  // Document Uploads (Step 2)
  const [kcseUploaded, setKcseUploaded] = useState<boolean>(false);
  const [idUploaded, setIdUploaded] = useState<boolean>(false);
  const [photoUploaded, setPhotoUploaded] = useState<boolean>(false);

  // Submission Status
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submissionComplete, setSubmissionComplete] = useState<boolean>(false);
  const [generatedAppNumber, setGeneratedAppNumber] = useState<string>("");
  const [submittedApplicantData, setSubmittedApplicantData] = useState<any>(null);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [showEmbedModal, setShowEmbedModal] = useState<boolean>(false);
  const [embedTab, setEmbedTab] = useState<"button" | "iframe" | "vps" | "share">("button");
  const [copiedSnippet, setCopiedSnippet] = useState<string | null>(null);

  const selectedCourse = allCourses.find(c => c.id === selectedCourseId);

  // Filter courses by school and search query
  const filteredCourses = useMemo(() => {
    return allCourses.filter(c => {
      const matchSchool = selectedSchool === "All" || c.school === selectedSchool;
      const matchQuery =
        !courseSearchQuery ||
        c.name.toLowerCase().includes(courseSearchQuery.toLowerCase()) ||
        c.code.toLowerCase().includes(courseSearchQuery.toLowerCase()) ||
        (c.level && c.level.toLowerCase().includes(courseSearchQuery.toLowerCase())) ||
        (c.school && c.school.toLowerCase().includes(courseSearchQuery.toLowerCase()));
      return matchSchool && matchQuery;
    });
  }, [allCourses, selectedSchool, courseSearchQuery]);

  // Compute course count by school for filter chips
  const schoolCounts = useMemo(() => {
    const counts: Record<string, number> = { All: allCourses.length };
    EASTPORT_SCHOOLS.forEach(sch => {
      counts[sch] = allCourses.filter(c => c.school === sch).length;
    });
    return counts;
  }, [allCourses]);

  const handleNextStep = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (currentStep === 1) {
      if (!selectedCourseId) {
        alert("Please select a programme / course of study before proceeding.");
        return;
      }
      setCurrentStep(2);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (currentStep === 2) {
      if (!fullName.trim()) {
        alert("Please enter the applicant's Full Legal Name.");
        return;
      }
      if (!applicantPhone.trim()) {
        alert("Please enter the applicant's Mobile Phone Number for admissions SMS/WhatsApp alerts.");
        return;
      }
      if (!previousSchool.trim()) {
        alert("Please enter the Previous Secondary School Attended.");
        return;
      }
      if (!parentName.trim()) {
        alert("Please enter the Parent, Guardian, or Sponsor Name.");
        return;
      }
      if (!parentPhone.trim()) {
        alert("Please enter the Parent or Sponsor Phone Number.");
        return;
      }
      setCurrentStep(3);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handlePrevStep = () => {
    if (currentStep === 3) setCurrentStep(2);
    else if (currentStep === 2) setCurrentStep(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Submit Application
  const handleSubmitApplication = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const coursePrefix = (selectedCourse?.code || "APP").replace(/[^a-zA-Z0-9]/g, "").slice(0, 4).toUpperCase();
    const appRef = `APP-2026-${coursePrefix}-${randomSuffix}`;
    const today = new Date().toISOString().split("T")[0];

    const newApplicant: Applicant = {
      id: appRef,
      fullName: fullName.trim(),
      gender,
      dateOfBirth: dateOfBirth || "2005-01-01",
      classApplied: selectedCourse ? `${selectedCourse.code} - ${selectedCourse.name}` : "Diploma Programme",
      intendedGrade: selectedCourse ? `${selectedCourse.code} - ${selectedCourse.name}` : "Diploma Programme",
      guardianName: parentName || "Self / Sponsor",
      guardianPhone: parentPhone || applicantPhone,
      guardianEmail: parentEmail || applicantEmail,
      status: "Approved", // Ready for instant admissions desk review & reporting
      applicationDate: today,
      appliedDate: today,
      previousSchool: previousSchool || "Secondary School",
      kcseGrade: kcseMeanGrade,
      kcseIndexNo: kcseIndexNo || "N/A",
      nationalIdNo: nationalIdNo || "N/A",
      selfApplied: true,
      applicationSource: "Online Website Portal",
      interviewRemarks: `Online Web Application | Study Mode: ${studyMode} | Intake: ${intakeSession} | KCSE Grade: ${kcseMeanGrade} | KCSE Index: ${kcseIndexNo || "N/A"} | ID/BirthCert: ${nationalIdNo || "N/A"} | County: ${county}, ${town} | Fee: KES ${(selectedCourse?.tuitionFee || 25000).toLocaleString()}/Term`,
      transferLetterAudited: true,
      documentsChecklist: {
        birthCertificate: idUploaded,
        reportCard: kcseUploaded,
        kcseCertificate: kcseUploaded,
        nationalIdCopy: idUploaded,
        medicalConsent: true,
        parentIdCopy: true,
        passportPhoto: photoUploaded
      }
    };

    // Save to Database with multi-desk consistency and instant audit trail
    try {
      // 1. Save to applicants table
      let existingApplicants: Applicant[] = [];
      try {
        existingApplicants = EastportCollegeDatabase.get<Applicant[]>("applicants") || [];
      } catch {}
      const updatedApplicants = [newApplicant, ...existingApplicants.filter(a => a.id !== newApplicant.id)];
      EastportCollegeDatabase.save("applicants", updatedApplicants);

      // 2. Save to Inquiries desk (reception_admission_inquiries) for Admissions CRM & Review Desk
      let existingInquiries: any[] = [];
      try {
        const storedInq = localStorage.getItem("reception_admission_inquiries");
        if (storedInq) existingInquiries = JSON.parse(storedInq);
      } catch {}
      const inquiryEntry = {
        id: appRef,
        studentName: fullName.trim(),
        parentName: parentName || "Self / Sponsor",
        phone: applicantPhone || parentPhone,
        email: applicantEmail || parentEmail,
        intendedGrade: selectedCourse ? `${selectedCourse.code} - ${selectedCourse.name}` : "Diploma Course",
        status: "Pending Approval",
        source: "Self-Service Portal",
        notes: `Direct Online Application | Intake: ${intakeSession} | Study Mode: ${studyMode} | KCSE Grade: ${kcseMeanGrade} | KCSE Index: ${kcseIndexNo || "N/A"} | ID/BirthCert: ${nationalIdNo || "N/A"} | Location: ${county}, ${town} | Fee: KES ${(selectedCourse?.tuitionFee || 25000).toLocaleString()}/Term`,
        dateCreated: today
      };
      const updatedInquiries = [inquiryEntry, ...existingInquiries.filter(i => i.id !== appRef)];
      localStorage.setItem("reception_admission_inquiries", JSON.stringify(updatedInquiries));
      EastportCollegeDatabase.save("inquiries" as any, updatedInquiries);

      // 3. Save to eastport_admission_leads for Marketing & Enrolment Pipeline
      let existingLeads: any[] = [];
      try {
        const storedLeads = localStorage.getItem("eastport_admission_leads");
        if (storedLeads) existingLeads = JSON.parse(storedLeads);
      } catch {}
      const leadEntry = {
        id: appRef,
        studentName: fullName.trim(),
        parentName: parentName || "Self / Sponsor",
        phone: applicantPhone || parentPhone,
        email: applicantEmail || parentEmail,
        gradeApplying: selectedCourse ? `${selectedCourse.code} - ${selectedCourse.name}` : "Diploma Course",
        courseCode: selectedCourse?.code || "GEN",
        courseName: selectedCourse?.name || "Academic Programme",
        school: selectedCourse?.school || "Academic Department",
        level: selectedCourse?.level || "Diploma",
        tuitionFee: selectedCourse?.tuitionFee || 25000,
        intakeSession,
        studyMode,
        kcseGrade: kcseMeanGrade,
        kcseIndexNo,
        county,
        status: "Pending Approval",
        isOnlineSubmission: true,
        stage: "online_lead",
        leadScore: 98,
        submittedAt: new Date().toISOString(),
        createdDate: today,
        documentsReady: kcseUploaded && idUploaded
      };
      const updatedLeads = [leadEntry, ...existingLeads.filter(l => l.id !== appRef)];
      localStorage.setItem("eastport_admission_leads", JSON.stringify(updatedLeads));
      EastportCollegeDatabase.save("leads" as any, updatedLeads);

      // 4. Log detailed entry into institutional audit logs
      EastportCollegeDatabase.logAction(
        "Online Application Received",
        `Public Online Portal`,
        `New direct applicant registered: ${fullName.trim()} for ${selectedCourse ? `${selectedCourse.code} - ${selectedCourse.name}` : "Academic Programme"} (Ref: ${appRef}). Target Intake: ${intakeSession}. KCSE Grade: ${kcseMeanGrade}. Inbound to Admissions Review Desk.`,
        "Admissions"
      );

      // 5. Broadcast live events to notify open admin tabs & sockets
      try {
        window.dispatchEvent(new CustomEvent("admissions_application_submitted", {
          detail: { applicant: newApplicant, inquiry: inquiryEntry, lead: leadEntry }
        }));
        window.dispatchEvent(new Event("storage"));
      } catch {}

      try {
        const socket = getRealtimeSocket();
        if (socket) {
          socket.emit("online_application_submitted", {
            applicant: newApplicant,
            inquiry: inquiryEntry,
            lead: leadEntry
          });
        }
      } catch {}
    } catch (err) {
      console.error("Failed saving applicant:", err);
    }

    setTimeout(() => {
      setIsSubmitting(false);
      setGeneratedAppNumber(appRef);
      setSubmittedApplicantData({
        ...newApplicant,
        courseName: selectedCourse?.name,
        courseCode: selectedCourse?.code,
        courseLevel: selectedCourse?.level,
        tuitionFee: selectedCourse?.tuitionFee,
        examBody: selectedCourse?.examBody,
        duration: selectedCourse?.duration,
        kcsePrerequisite: selectedCourse?.kcsePrerequisite,
        studyMode,
        intakeSession,
        county,
        town,
        kcseMeanGrade,
        parentName,
        parentPhone,
        parentRelationship
      });
      setSubmissionComplete(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 1000);
  };

  // Print / Download Application Acknowledgment Slip
  const handlePrintSlip = () => {
    if (!submittedApplicantData) return;
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Please allow popups to download and print your official application acknowledgment slip.");
      return;
    }

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>APPLICATION ACKNOWLEDGMENT - ${submittedApplicantData.id}</title>
          ${getOfficialDocumentStyles()}
        </head>
        <body>
          <div class="page-container">
            ${getOfficialInstitutionLetterheadHtml({
              docTitle: "OFFICIAL APPLICATION ACKNOWLEDGMENT",
              subtitle: "TERTIARY ADMISSIONS INTAKE 2026/2027",
              refNo: submittedApplicantData.id,
              statusBadge: "APPLICATION RECEIVED & LOGGED",
              statusColor: "emerald"
            })}

            <div style="background: #ecfdf5; border: 1.5px solid #86efac; border-radius: 12px; padding: 12px 16px; margin-bottom: 16px;">
              <div style="display: flex; align-items: center; justify-content: space-between;">
                <div>
                  <span style="font-size: 10px; font-weight: 800; color: #166534; text-transform: uppercase;">Application Reference Number</span>
                  <div style="font-size: 18px; font-family: monospace; font-weight: 900; color: #064e3b; margin-top: 2px;">
                    ${submittedApplicantData.id}
                  </div>
                </div>
                <div style="text-align: right;">
                  <span style="font-size: 9px; font-weight: 700; color: #166534; text-transform: uppercase;">Intake Target</span>
                  <div style="font-size: 12px; font-weight: 800; color: #064e3b;">
                    ${submittedApplicantData.intakeSession}
                  </div>
                </div>
              </div>
            </div>

            <div class="section-heading">1. APPLICANT &amp; IDENTITY PARTICULARS</div>
            <table>
              <tr>
                <td style="width: 25%; font-weight: 700; background: #f8fafc;">Full Name</td>
                <td style="width: 25%; font-weight: 900;">${submittedApplicantData.fullName}</td>
                <td style="width: 25%; font-weight: 700; background: #f8fafc;">Gender / DOB</td>
                <td style="width: 25%;">${submittedApplicantData.gender} | ${formatDate(submittedApplicantData.dateOfBirth)}</td>
              </tr>
              <tr>
                <td style="font-weight: 700; background: #f8fafc;">Mobile Phone</td>
                <td style="font-weight: 800; color: #0f172a;">${submittedApplicantData.guardianPhone || submittedApplicantData.applicantPhone}</td>
                <td style="font-weight: 700; background: #f8fafc;">Email Address</td>
                <td>${submittedApplicantData.guardianEmail || "N/A"}</td>
              </tr>
              <tr>
                <td style="font-weight: 700; background: #f8fafc;">County &amp; Location</td>
                <td>${submittedApplicantData.county}, ${submittedApplicantData.town || "CBD"}</td>
                <td style="font-weight: 700; background: #f8fafc;">National ID / Birth Cert</td>
                <td>${nationalIdNo || "Verified on Campus"}</td>
              </tr>
            </table>

            <div class="section-heading">2. PROGRAMME &amp; CURRICULUM SELECTION</div>
            <table>
              <tr>
                <td style="width: 25%; font-weight: 700; background: #f8fafc;">Selected Programme</td>
                <td style="width: 75%; font-weight: 900; font-size: 11px; color: #1e1b4b;" colspan="3">
                  ${submittedApplicantData.courseCode} - ${submittedApplicantData.courseName} (${submittedApplicantData.courseLevel})
                </td>
              </tr>
              <tr>
                <td style="font-weight: 700; background: #f8fafc;">Study Mode</td>
                <td style="font-weight: 800;">${submittedApplicantData.studyMode}</td>
                <td style="font-weight: 700; background: #f8fafc;">Accreditation Body</td>
                <td>${submittedApplicantData.examBody || "KNEC / TVET CDACC"}</td>
              </tr>
              <tr>
                <td style="font-weight: 700; background: #f8fafc;">Estimated Tuition Fee</td>
                <td style="font-weight: 900; color: #047857;">KES ${(submittedApplicantData.tuitionFee || 25000).toLocaleString()} / Term</td>
                <td style="font-weight: 700; background: #f8fafc;">Programme Duration</td>
                <td>${submittedApplicantData.duration || "1-2 Years"}</td>
              </tr>
            </table>

            <div class="section-heading">3. ACADEMIC QUALIFICATIONS &amp; SPONSOR INFO</div>
            <table>
              <tr>
                <td style="width: 25%; font-weight: 700; background: #f8fafc;">Previous High School</td>
                <td style="width: 25%; font-weight: 800;">${submittedApplicantData.previousSchool}</td>
                <td style="width: 25%; font-weight: 700; background: #f8fafc;">KCSE Mean Grade</td>
                <td style="width: 25%; font-weight: 900; color: #1e1b4b;">Grade ${submittedApplicantData.kcseMeanGrade}</td>
              </tr>
              <tr>
                <td style="font-weight: 700; background: #f8fafc;">Parent / Sponsor Name</td>
                <td>${submittedApplicantData.guardianName || submittedApplicantData.parentName}</td>
                <td style="font-weight: 700; background: #f8fafc;">Sponsor Telephone</td>
                <td>${submittedApplicantData.guardianPhone || submittedApplicantData.parentPhone}</td>
              </tr>
            </table>

            <div style="margin-top: 16px; padding: 12px; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 8px;">
              <h4 style="margin: 0 0 6px 0; font-size: 10px; font-weight: 900; color: #0f172a; text-transform: uppercase;">
                Next Steps &amp; Admissions Verification:
              </h4>
              <ol style="margin: 0; padding-left: 18px; font-size: 9px; color: #475569; line-height: 1.5;">
                <li>Your application has been received by the <strong>Eastport Admissions Office</strong>.</li>
                <li>An admissions officer will review your KCSE credentials and contact you via SMS / WhatsApp at <strong>${submittedApplicantData.guardianPhone || applicantPhone}</strong>.</li>
                <li>Your official <strong>Admission Offer Letter &amp; Fee Structure</strong> will be issued upon document clearance.</li>
                <li>For expedited processing or campus hostel booking, call/WhatsApp: <strong>0757 478 077 / 0787 185 959</strong> or visit Chai Plaza 2nd Floor, Kericho CBD.</li>
              </ol>
            </div>

            <div class="official-footer">
              <div>
                <strong>Admissions Verification Hotline:</strong> 0757 478 077 | 0787 185 959<br/>
                <strong>Admissions Office:</strong> admissions@eastportinternationalcollege.ac.ke
              </div>
              <div style="text-align: right;">
                <div style="font-weight: 800; text-transform: uppercase;">Registrar of Admissions</div>
                <div>Eastport International Training College</div>
              </div>
            </div>

          </div>
          <script>
            window.onload = function() {
              window.print();
            }
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
  };

  const copyPortalLink = () => {
    const url = window.location.origin + window.location.pathname + "#/apply";
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
  };

  // SUCCESS CONFIRMATION SCREEN
  if (submissionComplete && submittedApplicantData) {
    return (
      <div className="min-h-screen bg-slate-900 font-sans text-slate-100 py-10 px-4 sm:px-6 flex flex-col justify-center items-center">
        <div className="max-w-2xl w-full bg-white text-slate-900 rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-slideUp">
          
          {/* Header */}
          <div className="bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 text-white p-6 sm:p-8 text-center border-b border-teal-800/60 relative">
            <div className="w-16 h-16 bg-emerald-500/20 text-emerald-400 border border-emerald-400/40 rounded-2xl mx-auto flex items-center justify-center mb-3 shadow-lg">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <span className="text-[10px] bg-emerald-400 text-slate-950 px-2.5 py-0.5 rounded-full font-black uppercase tracking-wider">
              Application Submitted Successfully
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-white mt-2">
              Welcome to Eastport International Training College!
            </h2>
            <p className="text-xs text-teal-200 max-w-md mx-auto mt-1">
              Your online application for <span className="text-amber-300 font-bold">{submittedApplicantData.courseName}</span> has been received and registered in our central admissions system.
            </p>
          </div>

          {/* Reference Card */}
          <div className="p-6 sm:p-8 space-y-5">
            <div className="bg-emerald-50 border-2 border-emerald-200 rounded-2xl p-5 text-center space-y-1.5">
              <span className="text-[11px] font-black uppercase text-emerald-800 tracking-wider block">
                Your Official Application Reference Number
              </span>
              <div className="text-2xl sm:text-3xl font-mono font-black text-emerald-950 tracking-wider">
                {generatedAppNumber}
              </div>
              <p className="text-[11px] text-emerald-700 font-medium">
                Please save this reference code for admission letter collection, fee processing, and campus reporting.
              </p>
            </div>

            {/* Applicant Summary */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3 text-xs">
              <h4 className="font-black text-slate-900 uppercase text-[11px] tracking-wide border-b border-slate-200 pb-2 flex items-center justify-between">
                <span>Application Summary</span>
                <span className="text-emerald-700 font-mono text-[10px]">VERIFIED &amp; LOGGED</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Applicant Name</span>
                  <strong className="text-slate-800 text-xs sm:text-sm">{submittedApplicantData.fullName}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Programme of Study</span>
                  <strong className="text-indigo-900 text-xs sm:text-sm">{submittedApplicantData.courseCode} - {submittedApplicantData.courseName}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Target Intake &amp; Mode</span>
                  <strong className="text-slate-800">{submittedApplicantData.intakeSession} ({submittedApplicantData.studyMode})</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Estimated Term Tuition</span>
                  <strong className="text-emerald-700 font-mono font-black text-sm">KES {(submittedApplicantData.tuitionFee || 25000).toLocaleString()} / Term</strong>
                </div>
              </div>
            </div>

            {/* Next Steps */}
            <div className="bg-indigo-50/80 border border-indigo-200 rounded-2xl p-4 text-xs text-indigo-950 space-y-2">
              <div className="flex items-center gap-2 font-black text-indigo-900">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <span>Next Steps:</span>
              </div>
              <ul className="list-disc pl-5 space-y-1 text-[11px] text-slate-700 font-medium">
                <li>The Admissions Registrar will verify your credentials and send an SMS/WhatsApp confirmation.</li>
                <li>Your official <strong>Admission Offer Letter &amp; Fee Structure</strong> will be prepared for collection or emailed directly.</li>
                <li>Campus Location: <strong>Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD</strong>.</li>
              </ul>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handlePrintSlip}
                className="w-full sm:flex-1 py-3 bg-gradient-to-r from-slate-900 to-indigo-950 hover:from-slate-800 hover:to-indigo-900 text-white font-black text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
              >
                <Printer className="w-4 h-4 text-amber-300" />
                <span>Download &amp; Print Acknowledgment Slip</span>
              </button>

              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full sm:w-auto px-5 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition-all cursor-pointer shadow-md"
                >
                  Return to College Website
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSubmissionComplete(false);
                  setCurrentStep(1);
                  setSelectedCourseId("");
                  setFullName("");
                }}
                className="w-full sm:w-auto px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer"
              >
                Apply for Another Programme
              </button>
            </div>

          </div>

          {/* Footer */}
          <div className="bg-slate-100 border-t border-slate-200 p-4 text-center text-[11px] text-slate-500">
            <strong>Admissions Helpline:</strong> 0757 478 077 / 0787 185 959 | <strong>Email:</strong> admissions@eastportinternationalcollege.ac.ke
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 font-sans text-slate-100 py-8 px-4 sm:px-6">
      
      {/* Top Floating Link Sharer Bar */}
      <div className="max-w-4xl mx-auto mb-6 bg-slate-800/90 backdrop-blur-md border border-slate-700/80 rounded-2xl p-3 px-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="mr-2 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Website</span>
            </button>
          )}
          <Globe className="w-4 h-4 text-teal-400 shrink-0" />
          <span className="font-bold text-white">Online Application Portal:</span>
          <span className="font-mono text-[11px] text-teal-300 hidden md:inline">
            {typeof window !== "undefined" ? window.location.origin + window.location.pathname + "#/apply" : "eastportinternationalcollege.ac.ke/#/apply"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowEmbedModal(true)}
            className="px-3 py-1.5 bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 border border-indigo-500/40 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shrink-0 active:scale-95"
          >
            <Code className="w-3.5 h-3.5 text-indigo-400" />
            <span>Website Embed Code</span>
          </button>

          <button
            type="button"
            onClick={copyPortalLink}
            className="px-3 py-1.5 bg-teal-600/30 hover:bg-teal-600/50 text-teal-200 border border-teal-500/40 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shrink-0 active:scale-95"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedLink ? "Link Copied!" : "Copy Portal Link"}</span>
          </button>
        </div>
      </div>

      {/* Website Integration & Embed Code Modal */}
      {showEmbedModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-2xl w-full text-slate-100 shadow-2xl overflow-hidden animate-slideUp">
            <div className="p-5 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border-b border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                  <Code className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">Website Integration &amp; VPS Hosting Snippets</h3>
                  <p className="text-[11px] text-slate-400">Embed this online application form on <span className="text-amber-300 font-mono">eastportinternationalcollege.ac.ke</span></p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowEmbedModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-slate-800 bg-slate-950/50 px-4 gap-2 pt-2 text-xs font-bold">
              {[
                { id: "button", label: "CTA Button (HTML)", icon: Globe },
                { id: "iframe", label: "Full Page Iframe", icon: Code },
                { id: "vps", label: "VPS Nginx Config", icon: Building },
                { id: "share", label: "Social & WhatsApp", icon: Share2 }
              ].map((tab) => {
                const Icon = tab.icon;
                const active = embedTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setEmbedTab(tab.id as any)}
                    className={`pb-2.5 px-3 flex items-center gap-1.5 border-b-2 transition-all cursor-pointer ${
                      active
                        ? "border-teal-400 text-teal-300"
                        : "border-transparent text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Tab Body */}
            <div className="p-5 space-y-4 max-h-[60vh] overflow-y-auto text-xs">
              {embedTab === "button" && (
                <div className="space-y-3">
                  <p className="text-slate-300">
                    Paste this snippet into your website header, menu bar, or hero banner to direct students to the application portal:
                  </p>
                  <div className="relative bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono text-[11px] text-teal-300 overflow-x-auto">
                    <code>{`<a 
  href="https://eastportinternationalcollege.ac.ke/#/apply" 
  target="_blank" 
  rel="noopener noreferrer"
  style="display: inline-flex; align-items: center; gap: 8px; background: linear-gradient(135deg, #1e3a8a, #2563eb); color: #ffffff; font-weight: 700; font-size: 15px; padding: 14px 28px; border-radius: 9999px; text-decoration: none; box-shadow: 0 10px 15px -3px rgba(37, 99, 235, 0.3);"
>
  Apply Online for 2026 Intake
</a>`}</code>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const code = `<a href="https://eastportinternationalcollege.ac.ke/#/apply" target="_blank" rel="noopener noreferrer" style="display: inline-flex; align-items: center; gap: 8px; background: linear-gradient(135deg, #1e3a8a, #2563eb); color: #ffffff; font-weight: 700; font-size: 15px; padding: 14px 28px; border-radius: 9999px; text-decoration: none; box-shadow: 0 10px 15px -3px rgba(37, 99, 235, 0.3);">Apply Online for 2026 Intake</a>`;
                      navigator.clipboard.writeText(code);
                      setCopiedSnippet("button");
                      setTimeout(() => setCopiedSnippet(null), 3000);
                    }}
                    className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-slate-950 font-black rounded-xl text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    {copiedSnippet === "button" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedSnippet === "button" ? "HTML Button Code Copied!" : "Copy Button Code"}</span>
                  </button>
                </div>
              )}

              {embedTab === "iframe" && (
                <div className="space-y-3">
                  <p className="text-slate-300">
                    Embed the full online application form inside an existing page on WordPress, Joomla, or custom HTML:
                  </p>
                  <div className="relative bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono text-[11px] text-teal-300 overflow-x-auto">
                    <code>{`<iframe 
  src="https://eastportinternationalcollege.ac.ke/#/apply" 
  width="100%" 
  height="960px" 
  style="border: none; border-radius: 16px; box-shadow: 0 4px 24px rgba(0,0,0,0.08);"
  title="Eastport International Training College Online Student Application"
  loading="lazy"
></iframe>`}</code>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const code = `<iframe src="https://eastportinternationalcollege.ac.ke/#/apply" width="100%" height="960px" style="border: none; border-radius: 16px; box-shadow: 0 4px 24px rgba(0,0,0,0.08);" title="Eastport International Training College Online Student Application" loading="lazy"></iframe>`;
                      navigator.clipboard.writeText(code);
                      setCopiedSnippet("iframe");
                      setTimeout(() => setCopiedSnippet(null), 3000);
                    }}
                    className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-slate-950 font-black rounded-xl text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    {copiedSnippet === "iframe" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedSnippet === "iframe" ? "Iframe Code Copied!" : "Copy Iframe Code"}</span>
                  </button>
                </div>
              )}

              {embedTab === "vps" && (
                <div className="space-y-3">
                  <p className="text-slate-300">
                    Nginx configuration on VPS is located at <code className="text-amber-300">deploy/nginx/eastport-portal.conf</code>. It enforces:
                  </p>
                  <ul className="list-disc pl-5 space-y-1 text-slate-400 text-[11px]">
                    <li>Automated HTTP to HTTPS redirect with Let's Encrypt SSL.</li>
                    <li><code className="text-teal-300 font-mono">frame-ancestors 'self' https://eastportinternationalcollege.ac.ke</code> to allow iframe embeds.</li>
                    <li>Rate limiting on <code className="text-teal-300 font-mono">/api/applicants</code> to prevent spam bots.</li>
                    <li>Socket.io WebSocket reverse proxy for multi-user live notifications.</li>
                  </ul>
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono text-[10px] text-slate-300 overflow-x-auto">
                    <code>pm2 start ecosystem.config.cjs --env production</code>
                  </div>
                </div>
              )}

              {embedTab === "share" && (
                <div className="space-y-3">
                  <p className="text-slate-300">
                    Direct application links for WhatsApp marketing campaigns, Facebook/Instagram ads, and brochures:
                  </p>
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2 p-3">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">Canonical Link</span>
                    <strong className="text-teal-300 font-mono block text-xs break-all">
                      https://eastportinternationalcollege.ac.ke/#/apply
                    </strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const text = `Apply online for January 2027 Main Intake at Eastport International Training College! Courses available in ICT, Business, Hospitality, Technical Studies & Health Sciences. Apply now: https://eastportinternationalcollege.ac.ke/#/apply or call 0757 478 077.`;
                      navigator.clipboard.writeText(text);
                      setCopiedSnippet("share");
                      setTimeout(() => setCopiedSnippet(null), 3000);
                    }}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    {copiedSnippet === "share" ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                    <span>{copiedSnippet === "share" ? "WhatsApp Promo Text Copied!" : "Copy WhatsApp Promo Text"}</span>
                  </button>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-950 border-t border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setShowEmbedModal(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl font-bold text-xs transition-all cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Container */}
      <div className="max-w-4xl mx-auto bg-white text-slate-900 rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
        
        {/* Top Hero Letterhead & Branding Banner */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 border-b border-indigo-900/60 relative">
          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-white rounded-2xl p-1.5 border-2 border-amber-400 shadow-md shrink-0 flex items-center justify-center">
              <img
                src={EASTPORT_OFFICIAL_LOGO_BASE64}
                alt="Eastport International Training College"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="text-center sm:text-left space-y-1">
              <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                <span className="bg-emerald-400 text-slate-950 text-[10px] font-black uppercase px-2 py-0.5 rounded-md">
                  Official TVETA Enrolment Portal
                </span>
                <span className="text-[10px] text-indigo-300 font-bold">
                  REG: {profile.moeRegNumber || "TVETA/REG/COLLEGE/00341"} • KNEC CENTRE: 401002
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-white tracking-tight">
                {profile.name || "EASTPORT INTERNATIONAL TRAINING COLLEGE"}
              </h1>
              <p className="text-xs sm:text-sm text-amber-300 font-bold">
                "{profile.motto || "Excellence in Professional Skills, Technology & Innovation"}"
              </p>
              <p className="text-[11px] text-slate-300 pt-0.5">
                Apply online for <strong>January 2027 Main Intake</strong>. Receive instant acknowledgment and joining instructions.
              </p>
            </div>
          </div>
        </div>

        {/* Streamlined 3-Step Progress Tracker */}
        <div className="bg-slate-100/90 border-b border-slate-200 p-4 px-6">
          <div className="grid grid-cols-3 gap-2 sm:gap-4 max-w-2xl mx-auto">
            {[
              { step: 1, title: "1. Select Programme", desc: "Course & Intake" },
              { step: 2, title: "2. Your Particulars", desc: "Identity, KCSE & Sponsor" },
              { step: 3, title: "3. Review & Submit", desc: "Verify & Get Slip" }
            ].map(item => {
              const isActive = currentStep === item.step;
              const isPast = currentStep > item.step;
              return (
                <div
                  key={item.step}
                  onClick={() => {
                    if (isPast) setCurrentStep(item.step as any);
                  }}
                  className={`flex items-center gap-2.5 p-2 rounded-xl transition-all ${
                    isPast ? "cursor-pointer hover:bg-slate-200/60" : ""
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs shrink-0 transition-all shadow-xs ${
                      isActive
                        ? "bg-indigo-600 text-white ring-2 ring-indigo-400/40 scale-105"
                        : isPast
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-200 text-slate-500"
                    }`}
                  >
                    {isPast ? <Check className="w-4 h-4" /> : item.step}
                  </div>
                  <div className="min-w-0 hidden sm:block">
                    <span className={`block text-xs font-black truncate ${
                      isActive ? "text-indigo-950" : isPast ? "text-slate-800" : "text-slate-400"
                    }`}>
                      {item.title}
                    </span>
                    <span className="block text-[10px] text-slate-500 truncate">{item.desc}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={currentStep === 3 ? handleSubmitApplication : (e) => handleNextStep(e)} className="p-6 sm:p-8 space-y-6">

          {/* ========================================================= */}
          {/* STEP 1: PROGRAMME SELECTION & INTAKE */}
          {/* ========================================================= */}
          {currentStep === 1 && (
            <div className="space-y-5 animate-fadeIn">
              
              {/* Header & Intake Row */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200 pb-3">
                <div>
                  <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                    <GraduationCap className="w-5 h-5 text-indigo-600" />
                    <span>Step 1: Choose Your Programme of Study</span>
                  </h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    Select your preferred academic department, accredited course, intake, and study schedule.
                  </p>
                </div>

                {/* Intake & Study Mode Quick Controls */}
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-bold text-slate-500 uppercase block">Target Intake:</span>
                    <select
                      value={intakeSession}
                      onChange={(e) => setIntakeSession(e.target.value)}
                      className="bg-slate-50 p-1.5 px-2.5 border border-slate-300 rounded-lg text-xs font-bold text-slate-800 outline-hidden focus:bg-white focus:border-indigo-600 cursor-pointer"
                    >
                      <option value="January 2027 Intake">January 2027 Main Intake (Enrolling Now)</option>
                      <option value="November 2026 Intake">November 2026 Short Courses &amp; Certifications</option>
                      <option value="May 2027 Intake">May 2027 Intake</option>
                    </select>
                  </div>

                  <div className="space-y-0.5">
                    <span className="text-[10px] font-bold text-slate-500 uppercase block">Study Mode:</span>
                    <select
                      value={studyMode}
                      onChange={(e) => setStudyMode(e.target.value)}
                      className="bg-slate-50 p-1.5 px-2.5 border border-slate-300 rounded-lg text-xs font-bold text-slate-800 outline-hidden focus:bg-white focus:border-indigo-600 cursor-pointer"
                    >
                      <option value="Full-Time Regular (Day)">Full-Time Regular (Day)</option>
                      <option value="Evening Professional Classes">Evening Classes</option>
                      <option value="Weekend Modular Classes">Weekend Modular</option>
                      <option value="Distance / Online Learning">Distance / Online</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Search Bar & Academic School / Department Dropdown Filter */}
              <div className="space-y-2.5">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 bg-slate-50/90 p-3 rounded-2xl border border-slate-200/90 shadow-2xs">
                  {/* Search by Keyword / Course Code */}
                  <div className="md:col-span-6 relative">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">
                      Search Programmes:
                    </label>
                    <div className="relative">
                      <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        value={courseSearchQuery}
                        onChange={(e) => setCourseSearchQuery(e.target.value)}
                        placeholder="Search by course title, code (e.g. DICT, CBST, Nursing)..."
                        className="w-full bg-white border border-slate-300 rounded-xl py-2 pl-9 pr-8 text-xs font-bold text-slate-900 focus:bg-white focus:border-indigo-600 outline-hidden shadow-2xs transition-all"
                      />
                      {courseSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setCourseSearchQuery("")}
                          className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Academic School / Department Dropdown */}
                  <div className="md:col-span-6 relative">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">
                      Academic School / Department:
                    </label>
                    <div className="relative">
                      <Building className="absolute left-3 top-2.5 w-4 h-4 text-indigo-600 pointer-events-none" />
                      <select
                        value={selectedSchool}
                        onChange={(e) => setSelectedSchool(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-xl py-2 pl-9 pr-8 text-xs font-bold text-slate-900 focus:border-indigo-600 outline-hidden shadow-2xs appearance-none cursor-pointer transition-all"
                      >
                        <option value="All">
                          All Academic Schools &amp; Departments ({schoolCounts["All"] || allCourses.length} Courses)
                        </option>
                        {EASTPORT_SCHOOLS.map((sch) => {
                          const count = schoolCounts[sch] || 0;
                          return (
                            <option key={sch} value={sch}>
                              {sch} ({count} {count === 1 ? "Course" : "Courses"})
                            </option>
                          );
                        })}
                      </select>
                      <div className="absolute right-3 top-2.5 pointer-events-none text-slate-400">
                        <ChevronRight className="w-4 h-4 rotate-90" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Active Filter Strip & Quick Reset */}
                {(selectedSchool !== "All" || courseSearchQuery) && (
                  <div className="flex items-center justify-between bg-indigo-50/80 border border-indigo-100/90 px-3 py-1.5 rounded-xl text-[11px] text-indigo-950 font-bold animate-fadeIn">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Filter className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      <span className="text-slate-600">Active Filters:</span>
                      {selectedSchool !== "All" && (
                        <span className="bg-white border border-indigo-200 text-indigo-800 px-2 py-0.5 rounded-md text-[10px] font-extrabold flex items-center gap-1">
                          <span>{selectedSchool.replace(/^\d+\.\s*/, "")}</span>
                          <button
                            type="button"
                            onClick={() => setSelectedSchool("All")}
                            className="text-slate-400 hover:text-slate-700 ml-0.5 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      )}
                      {courseSearchQuery && (
                        <span className="bg-white border border-indigo-200 text-indigo-800 px-2 py-0.5 rounded-md text-[10px] font-extrabold flex items-center gap-1">
                          <span>"{courseSearchQuery}"</span>
                          <button
                            type="button"
                            onClick={() => setCourseSearchQuery("")}
                            className="text-slate-400 hover:text-slate-700 ml-0.5 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSchool("All");
                        setCourseSearchQuery("");
                      }}
                      className="text-[10.5px] text-indigo-600 hover:text-indigo-800 underline font-extrabold cursor-pointer ml-2 shrink-0"
                    >
                      Show All Courses
                    </button>
                  </div>
                )}
              </div>

              {/* Course Selector Cards Grid - Balanced Spacing */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500 font-bold px-1">
                  <span>Available Programmes ({filteredCourses.length})</span>
                  <span className="text-[11px] text-indigo-600 font-bold">Click any course card to select</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 max-h-[420px] overflow-y-auto p-1 pr-2">
                  {filteredCourses.map(c => {
                    const isSelected = selectedCourseId === c.id;
                    return (
                      <div
                        key={c.id}
                        onClick={() => setSelectedCourseId(c.id)}
                        className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between relative group ${
                          isSelected
                            ? "bg-indigo-50/90 border-indigo-600 shadow-md ring-2 ring-indigo-500/20"
                            : "bg-white border-slate-200 hover:border-indigo-300 hover:bg-slate-50/80 hover:shadow-2xs"
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-black text-xs bg-slate-900 text-amber-300 px-2.5 py-0.5 rounded-md">
                              {c.code}
                            </span>
                            <span className="text-[10px] font-extrabold bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded-md uppercase">
                              {c.level}
                            </span>
                          </div>

                          <h4 className="font-black text-slate-900 text-xs sm:text-sm leading-snug">
                            {c.name}
                          </h4>

                          <div className="flex items-center gap-2 text-[10.5px] text-slate-500 font-medium flex-wrap">
                            <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded flex items-center gap-1"><Clock className="w-3 h-3 text-slate-500" /> {c.duration || "1-2 Years"}</span>
                            <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded flex items-center gap-1"><Target className="w-3 h-3 text-slate-500" /> {c.kcsePrerequisite || "KCSE D+ & Above"}</span>
                            <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded flex items-center gap-1"><Building className="w-3 h-3 text-slate-500" /> {c.examBody || "KNEC / TVET CDACC"}</span>
                          </div>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-slate-200/80 flex items-center justify-between">
                          <div>
                            <span className="text-[10px] text-slate-400 block font-bold uppercase">Tuition Fee</span>
                            <span className="text-xs font-mono font-black text-emerald-800">
                              KES {(c.tuitionFee || 25000).toLocaleString()} <span className="text-[10px] font-normal text-slate-500">/ Term</span>
                            </span>
                          </div>

                          <div className={`w-6 h-6 rounded-full flex items-center justify-center transition-all ${
                            isSelected ? "bg-indigo-600 text-white shadow-xs" : "border border-slate-300 bg-slate-50 group-hover:border-indigo-400"
                          }`}>
                            {isSelected ? <Check className="w-3.5 h-3.5" /> : null}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Selection Feedback Banner */}
              {selectedCourse && (
                <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-4 flex items-center justify-between gap-3 animate-fadeIn">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div className="text-xs">
                      <span className="font-bold text-emerald-950 uppercase text-[10px] block">Selected Programme:</span>
                      <strong className="text-emerald-900 text-xs sm:text-sm">{selectedCourse.code} — {selectedCourse.name}</strong>
                      <span className="text-emerald-700 block text-[11px] font-medium">
                        {intakeSession} • {studyMode} • KES {(selectedCourse.tuitionFee || 25000).toLocaleString()}/Term
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleNextStep()}
                    className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs rounded-xl transition-all cursor-pointer shrink-0 shadow-xs active:scale-95"
                  >
                    Proceed to Step 2
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* STEP 2: APPLICANT PARTICULARS & ACADEMICS (BALANCED GRID) */}
          {/* ========================================================= */}
          {currentStep === 2 && (
            <div className="space-y-6 animate-fadeIn">
              <div className="border-b border-slate-200 pb-3">
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <User className="w-5 h-5 text-indigo-600" />
                  <span>Step 2: Applicant Particulars, KCSE &amp; Sponsor Details</span>
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Provide your legal particulars, KCSE performance metrics, and emergency contact details for official enrolment.
                </p>
              </div>

              {/* 1. Personal Identity & Contact Card */}
              <div className="bg-slate-50/70 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
                <div className="flex items-center gap-2 text-xs font-black text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-2">
                  <User className="w-4 h-4 text-indigo-600" />
                  <span>A. Personal Identity &amp; Contact Details</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-[10.5px] uppercase font-black text-slate-700 block">
                      Full Legal Name (as per KCSE / National ID) *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. CHEPKEMOI MERCY KIPRONO"
                      className="w-full bg-white p-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:border-indigo-600 outline-hidden uppercase shadow-2xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10.5px] uppercase font-black text-slate-700 block">
                      Applicant Mobile Phone Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={applicantPhone}
                      onChange={(e) => setApplicantPhone(e.target.value)}
                      placeholder="e.g. 0712 345 678"
                      className="w-full bg-white p-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:border-indigo-600 outline-hidden shadow-2xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10.5px] uppercase font-black text-slate-700 block">
                      Email Address (Optional)
                    </label>
                    <input
                      type="email"
                      value={applicantEmail}
                      onChange={(e) => setApplicantEmail(e.target.value)}
                      placeholder="e.g. applicant@gmail.com"
                      className="w-full bg-white p-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:border-indigo-600 outline-hidden shadow-2xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10.5px] uppercase font-black text-slate-700 block">
                      Gender *
                    </label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value as any)}
                      className="w-full bg-white p-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 outline-hidden cursor-pointer focus:border-indigo-600 shadow-2xs"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10.5px] uppercase font-black text-slate-700 block">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      value={dateOfBirth}
                      onChange={(e) => setDateOfBirth(e.target.value)}
                      className="w-full bg-white p-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 outline-hidden focus:border-indigo-600 shadow-2xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10.5px] uppercase font-black text-slate-700 block">
                      National ID / Birth Certificate No.
                    </label>
                    <input
                      type="text"
                      value={nationalIdNo}
                      onChange={(e) => setNationalIdNo(e.target.value)}
                      placeholder="e.g. 38472910"
                      className="w-full bg-white p-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:border-indigo-600 outline-hidden shadow-2xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10.5px] uppercase font-black text-slate-700 block">
                      County of Residence &amp; Town *
                    </label>
                    <input
                      type="text"
                      required
                      value={county}
                      onChange={(e) => setCounty(e.target.value)}
                      placeholder="e.g. Kericho CBD / Bomet / Nakuru"
                      className="w-full bg-white p-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:border-indigo-600 outline-hidden shadow-2xs"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Academic Background & KCSE Card */}
              <div className="bg-slate-50/70 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
                <div className="flex items-center gap-2 text-xs font-black text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-2">
                  <BookOpen className="w-4 h-4 text-emerald-600" />
                  <span>B. Academic Qualifications &amp; KCSE Credentials</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-[10.5px] uppercase font-black text-slate-700 block">
                      Previous Secondary School Attended *
                    </label>
                    <input
                      type="text"
                      required
                      value={previousSchool}
                      onChange={(e) => setPreviousSchool(e.target.value)}
                      placeholder="e.g. Kipsigis Girls High School / Kericho High / Previous College"
                      className="w-full bg-white p-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:border-indigo-600 outline-hidden shadow-2xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10.5px] uppercase font-black text-slate-700 block">
                      KCSE Mean Grade *
                    </label>
                    <select
                      value={kcseMeanGrade}
                      onChange={(e) => setKcseMeanGrade(e.target.value)}
                      className="w-full bg-white p-2.5 border border-slate-300 rounded-xl text-xs font-black text-indigo-900 outline-hidden cursor-pointer shadow-2xs"
                    >
                      {["A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "D-", "E", "Open / Certificate"].map(g => (
                        <option key={g} value={g}>Grade {g}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10.5px] uppercase font-black text-slate-700 block">
                      KCSE Examination Year *
                    </label>
                    <select
                      value={kcseYear}
                      onChange={(e) => setKcseYear(e.target.value)}
                      className="w-full bg-white p-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 outline-hidden cursor-pointer shadow-2xs"
                    >
                      {["2025", "2024", "2023", "2022", "2021", "2020", "2019", "Earlier"].map(y => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-[10.5px] uppercase font-black text-slate-700 block">
                      KCSE Index Number (Optional)
                    </label>
                    <input
                      type="text"
                      value={kcseIndexNo}
                      onChange={(e) => setKcseIndexNo(e.target.value)}
                      placeholder="e.g. 28500005012/2024"
                      className="w-full bg-white p-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:border-indigo-600 outline-hidden shadow-2xs"
                    />
                  </div>
                </div>
              </div>

              {/* 3. Parent / Guardian / Sponsor Details Card */}
              <div className="bg-slate-50/70 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
                <div className="flex items-center gap-2 text-xs font-black text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-2">
                  <Briefcase className="w-4 h-4 text-purple-600" />
                  <span>C. Parent, Guardian or Sponsor Information</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-[10.5px] uppercase font-black text-slate-700 block">
                      Sponsor / Parent Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={parentName}
                      onChange={(e) => setParentName(e.target.value)}
                      placeholder="e.g. MR. JOHN KIPRONO"
                      className="w-full bg-white p-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:border-indigo-600 outline-hidden uppercase shadow-2xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10.5px] uppercase font-black text-slate-700 block">
                      Relationship *
                    </label>
                    <select
                      value={parentRelationship}
                      onChange={(e) => setParentRelationship(e.target.value)}
                      className="w-full bg-white p-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 outline-hidden cursor-pointer shadow-2xs"
                    >
                      <option value="Parent (Father / Mother)">Parent (Father / Mother)</option>
                      <option value="Guardian">Guardian</option>
                      <option value="Self-Sponsored">Self-Sponsored Student</option>
                      <option value="Corporate / Employer Sponsor">Corporate / Employer Sponsor</option>
                      <option value="County Bursary Sponsor">County Bursary Sponsor</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10.5px] uppercase font-black text-slate-700 block">
                      Sponsor Telephone Contact *
                    </label>
                    <input
                      type="tel"
                      required
                      value={parentPhone}
                      onChange={(e) => setParentPhone(e.target.value)}
                      placeholder="e.g. 0722 000 111"
                      className="w-full bg-white p-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:border-indigo-600 outline-hidden shadow-2xs"
                    />
                  </div>
                </div>
              </div>

              {/* 4. Document Checklist (Optional) */}
              <div className="bg-slate-50/70 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
                <span className="text-[11px] font-black uppercase text-slate-700 block">
                  Document Attachments Checklist (Optional for Online Verification)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <label className={`p-3 rounded-xl border-2 flex items-center justify-between cursor-pointer transition-all ${
                    kcseUploaded ? "bg-emerald-50 border-emerald-400" : "bg-white border-slate-200"
                  }`}>
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={kcseUploaded}
                        onChange={(e) => setKcseUploaded(e.target.checked)}
                        className="w-4 h-4 text-emerald-600 rounded-sm"
                      />
                      <span className="font-bold text-slate-800">KCSE Result Slip</span>
                    </div>
                    {kcseUploaded && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                  </label>

                  <label className={`p-3 rounded-xl border-2 flex items-center justify-between cursor-pointer transition-all ${
                    idUploaded ? "bg-emerald-50 border-emerald-400" : "bg-white border-slate-200"
                  }`}>
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={idUploaded}
                        onChange={(e) => setIdUploaded(e.target.checked)}
                        className="w-4 h-4 text-emerald-600 rounded-sm"
                      />
                      <span className="font-bold text-slate-800">National ID / Birth Cert</span>
                    </div>
                    {idUploaded && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                  </label>

                  <label className={`p-3 rounded-xl border-2 flex items-center justify-between cursor-pointer transition-all ${
                    photoUploaded ? "bg-emerald-50 border-emerald-400" : "bg-white border-slate-200"
                  }`}>
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={photoUploaded}
                        onChange={(e) => setPhotoUploaded(e.target.checked)}
                        className="w-4 h-4 text-emerald-600 rounded-sm"
                      />
                      <span className="font-bold text-slate-800">Passport Photo</span>
                    </div>
                    {photoUploaded && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* STEP 3: REVIEW & INSTANT SUBMISSION */}
          {/* ========================================================= */}
          {currentStep === 3 && (
            <div className="space-y-6 animate-fadeIn">
              <div className="border-b border-slate-200 pb-3">
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  <span>Step 3: Review Application &amp; Confirm Submission</span>
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Verify your selected programme, personal particulars, and credentials before official submission.
                </p>
              </div>

              {/* Review Card */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4 text-xs">
                
                {/* 1. Selected Course */}
                <div className="border-b border-slate-200 pb-3">
                  <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">Selected Programme</span>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <strong className="text-sm font-black text-slate-900 block">
                        {selectedCourse?.code} — {selectedCourse?.name}
                      </strong>
                      <span className="text-slate-500 font-medium">
                        {intakeSession} • {studyMode} • Duration: {selectedCourse?.duration}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-mono font-black text-emerald-700 block">
                        KES {(selectedCourse?.tuitionFee || 25000).toLocaleString()} / Term
                      </span>
                      <span className="text-[10px] text-slate-400 font-semibold">{selectedCourse?.examBody}</span>
                    </div>
                  </div>
                </div>

                {/* 2. Applicant & Academics */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-b border-slate-200 pb-3">
                  <div>
                    <span className="text-[10px] font-black uppercase text-slate-400 block">Applicant Particulars</span>
                    <div className="font-bold text-slate-800 text-xs sm:text-sm">{fullName} ({gender})</div>
                    <div className="text-slate-500 font-medium">Phone: {applicantPhone} | Email: {applicantEmail || "N/A"}</div>
                    <div className="text-slate-500 font-medium">Location: {county}</div>
                  </div>

                  <div>
                    <span className="text-[10px] font-black uppercase text-slate-400 block">Academic Credentials</span>
                    <div className="font-bold text-indigo-900">KCSE Mean Grade: {kcseMeanGrade} ({kcseYear})</div>
                    <div className="text-slate-500 font-medium">High School: {previousSchool}</div>
                    <div className="text-slate-500 font-medium">National ID: {nationalIdNo || "Verified on Campus"}</div>
                  </div>
                </div>

                {/* 3. Sponsor */}
                <div>
                  <span className="text-[10px] font-black uppercase text-slate-400 block">Sponsor / Guardian</span>
                  <div className="font-bold text-slate-800">{parentName} ({parentRelationship})</div>
                  <div className="text-slate-500 font-medium">Phone: {parentPhone}</div>
                </div>
              </div>

              {/* Declaration Checkbox */}
              <label className="p-3.5 rounded-xl border border-indigo-200 bg-indigo-50/60 flex items-start gap-3 cursor-pointer text-xs">
                <input
                  type="checkbox"
                  required
                  defaultChecked
                  className="w-4 h-4 text-indigo-600 rounded-sm mt-0.5"
                />
                <span className="font-medium text-slate-700 leading-relaxed">
                  I hereby declare that all information provided in this online application is accurate and true. I understand that admission is subject to academic document verification by the college registrar.
                </span>
              </label>
            </div>
          )}

          {/* Bottom Navigation Buttons */}
          <div className="bg-slate-50 -mx-6 -mb-6 sm:-mx-8 sm:-mb-8 p-4 sm:p-6 border-t border-slate-200 flex items-center justify-between gap-3">
            {currentStep > 1 ? (
              <button
                type="button"
                onClick={handlePrevStep}
                className="px-5 py-2.5 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl border border-slate-300 transition-colors flex items-center gap-1.5 cursor-pointer shadow-3xs"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
            ) : (
              <div />
            )}

            {currentStep < 3 ? (
              <button
                type="button"
                onClick={() => handleNextStep()}
                className="px-6 py-2.5 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-black text-xs rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer active:scale-95"
              >
                <span>Continue to Step {currentStep + 1}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-8 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-xs sm:text-sm rounded-xl shadow-lg transition-all flex items-center gap-2 cursor-pointer active:scale-95 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Submitting Official Application...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-5 h-5" />
                    <span>Submit Application &amp; Get Admission Slip</span>
                  </>
                )}
              </button>
            )}
          </div>

        </form>

      </div>

    </div>
  );
};
