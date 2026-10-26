/**
 * Eastport International Training College - Academic Gazette & TVET News Blog
 * 
 * Authentic TVET articles, KNEC & CDACC examination circulars,
 * county bursary directives, and practical training facility features.
 */

export interface EastportBlogPost {
  id: string;
  slug: string;
  title: string;
  category: "Examinations & KNEC" | "Admissions & Intakes" | "Bursaries & Aid" | "Labs & Clinical" | "Career & Placement";
  publishDate: string;
  readTime: string;
  author: string;
  authorRole: string;
  featuredImage: string;
  summary: string;
  content: string[];
  keyHighlights: string[];
  tags: string[];
}

export const EASTPORT_BLOG_POSTS: EastportBlogPost[] = [
  {
    id: "blog-knec-directives-2026",
    slug: "knec-examination-series-assessment-guidelines-518112",
    title: "Official KNEC Examination Series & CDACC Assessment Guidelines: Centre Code 518112 Updates",
    category: "Examinations & KNEC",
    publishDate: "October 24, 2026",
    readTime: "4 min read",
    author: "Academic Registrar & Examination Desk",
    authorRole: "Directorate of Quality Assurance",
    featuredImage: "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?q=80&w=1200&auto=format&fit=crop",
    summary: "Essential roadmap for registered trainees preparing for upcoming national TVET theory examinations and practical lab assessment series under KNEC Centre 518112 and CDACC Assessment Centre 0350007.",
    content: [
      "The Academic Registrar of Eastport International Training College wishes to notify all enrolled Diploma, Craft Certificate, and Artisan trainees that registration protocols and continuous assessment clearances for the upcoming national examination series are officially in effect under KNEC Centre Code 518112.",
      "In strict compliance with TVETA and KNEC national standards, all candidate index allocations, practical project coursework submissions, and institutional verification will be administered through the Central Examination Directorate on Chai Plaza 2nd Floor in Kericho CBD.",
      "Trainees under competency-based education and training (CBET) programs certified through CDACC (Centre 0350007) are reminded that practical portfolio assessments require 100% workplace evidence log verification prior to external assessor visitation.",
      "The Directorate confirms that final examination cards will be issued strictly to trainees who have completed the institutional fee clearance milestone (Milestone 3: 100%) and achieved satisfactory class and clinical laboratory rollcall attendance."
    ],
    keyHighlights: [
      "Official KNEC Examination Centre: 518112 (Chai Plaza, Kericho CBD)",
      "CDACC Practical Assessment Centre: 0350007",
      "Continuous Assessment Tests (CATs) weigh 30% of total score",
      "Exam card collection desk opens Monday through Friday at Chai Plaza 2nd Floor"
    ],
    tags: ["KNEC", "CDACC", "Exams", "TVETA", "Academic Calendar"]
  },
  {
    id: "blog-county-bursary-support",
    slug: "kericho-county-ngcdf-bursary-application-guide",
    title: "Kericho County & NG-CDF Education Support: Application Window, Eligibility & Direct Allocation at Eastport",
    category: "Bursaries & Aid",
    publishDate: "October 18, 2026",
    readTime: "5 min read",
    author: "Student Welfare & Bursar's Office",
    authorRole: "Finance & Financial Aid Committee",
    featuredImage: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?q=80&w=1200&auto=format&fit=crop",
    summary: "Comprehensive guide for parents, guardians, and continuing students on leveraging county bursary funds, NG-CDF allocations, and institutional installment plans to finance TVET training.",
    content: [
      "Eastport International Training College remains steadfast in its mandate to ensure that no qualified student is locked out of accredited technical and vocational education due to financial hardship.",
      "We are pleased to confirm that Eastport is fully registered and certified to accept bursary cheques and electronic voucher allocations from the Kericho County Bursary Fund, all sub-county NG-CDF offices (Ainamoi, Belgut, Bureti, Kipkelion East, Kipkelion West, and Sigowet/Soin), as well as neighboring county government education funds.",
      "To obtain official Student Verification Letters and Fee Statements for attachment to your bursary application forms, guardians and students are invited to visit the Bursar's Desk on Chai Plaza 2nd Floor. Letters are processed and signed same-day.",
      "Once approved by the respective ward or constituency committee, bursary disbursements are credited directly to the student's tuition ledger via official receipt, reducing subsequent termly installment obligations under our 3-Milestone payment structure."
    ],
    keyHighlights: [
      "Accepted by Kericho County Bursary Fund and NG-CDF boards across Kenya",
      "Official verification letters issued same-day at Chai Plaza 2nd Floor",
      "Direct credit to student ERP ledger with SMS receipt notification to guardian",
      "Installment flexibility: 50% on reporting, 30% mid-term, 20% before exam series"
    ],
    tags: ["Bursary", "Fees", "Kericho County", "NG-CDF", "Financial Aid"]
  },
  {
    id: "blog-clinical-lab-upgrade",
    slug: "chai-plaza-clinical-simulation-labs-unveiled",
    title: "State-of-the-Art Clinical Lab & Simulation Suites Unveiled at Chai Plaza 2nd Floor",
    category: "Labs & Clinical",
    publishDate: "October 10, 2026",
    readTime: "3 min read",
    author: "Head of School, Health & Social Sciences",
    authorRole: "Clinical Training Directorate",
    featuredImage: "https://images.unsplash.com/photo-1579684385127-1ef15d508118?q=80&w=1200&auto=format&fit=crop",
    summary: "Eastport completes multimillion technical expansion of modern clinical training suites, high-fidelity mannequin simulators, phlebotomy draw chairs, and diagnostic microbiology benches.",
    content: [
      "The School of Health and Social Sciences at Eastport International Training College has officially completed its latest clinical training infrastructure upgrade on Chai Plaza 2nd Floor.",
      "The newly commissioned technical suite includes six specialized phlebotomy draw bays, electronic vital signs monitors, high-frequency ECG clinical simulators, and sterilization units built to national healthcare standards.",
      "This facility upgrade directly benefits trainees pursuing diplomas and certificates in Community Health, Nutrition & Dietetics, Social Work, and Phlebotomy, allowing students to master hands-on clinical competencies prior to hospital attachments.",
      "Clinical practicals are supervised by practicing medical professionals and certified tutors, ensuring students meet every requirement set forth by professional bodies and assessment councils."
    ],
    keyHighlights: [
      "6 fully equipped phlebotomy and venous draw simulation stations",
      "High-fidelity patient care mannequins and multi-parameter vital sign monitors",
      "Direct prerequisite training before external hospital clinical rotations",
      "Supervised by experienced clinical tutors and healthcare practitioners"
    ],
    tags: ["Health Sciences", "Clinical Labs", "Chai Plaza", "Nursing", "Phlebotomy"]
  },
  {
    id: "blog-industrial-attachment-placement",
    slug: "94-percent-graduate-practical-placement-tvet",
    title: "94% Placement Rate: Why Eastport TVET Graduates Excel in Industry Attachments and Employment",
    category: "Career & Placement",
    publishDate: "September 28, 2026",
    readTime: "6 min read",
    author: "Career Services & Industrial Liaison Office",
    authorRole: "Corporate Partnerships Department",
    featuredImage: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=1200&auto=format&fit=crop",
    summary: "Exploring Eastport's dual-track TVET pedagogy that integrates rigorous classroom theory with mandatory 3-month industrial attachments across Kericho and national corporate partners.",
    content: [
      "Recent employment and attachment telemetry gathered by our Career Liaison Office indicates that over 94% of Eastport graduates successfully secure industry attachments or contract employment within six months of completing their coursework.",
      "This track record is anchored in our institutional commitment to the Competency-Based Education and Training (CBET) framework. Rather than relying solely on paper examinations, Eastport students spend 60% of their curriculum time in practical laboratory simulations.",
      "Our industry partnerships span Kericho County Referral Hospital, leading tea processing multinationals, regional commercial banks, IT software consultancies, and top-tier hospitality resorts across the South Rift and Rift Valley.",
      "Every diploma student is paired with a dedicated Attachment Supervisor who conducts on-site workplace assessments, ensuring that our trainees transition seamlessly into full-time employment."
    ],
    keyHighlights: [
      "94% industrial attachment and graduate transition success rate",
      "Structured partnerships with 40+ healthcare, financial, and hospitality employers",
      "On-site assessment by college faculty during workplace attachment",
      "Comprehensive CV preparation, career counseling, and job fair access"
    ],
    tags: ["Careers", "Attachment", "Job Placement", "CBET", "Industry Partners"]
  },
  {
    id: "blog-january-2027-intake-guide",
    slug: "january-2027-main-intake-application-roadmap",
    title: "Navigating the January 2027 Main Intake: Entry Requirements, 253 Accredited Courses & Enrollment Roadmap",
    category: "Admissions & Intakes",
    publishDate: "September 15, 2026",
    readTime: "4 min read",
    author: "Senior Admissions Counselor",
    authorRole: "Admissions & Enrolment Office",
    featuredImage: "https://images.unsplash.com/photo-1523240795612-9a054b0db644?q=80&w=1200&auto=format&fit=crop",
    summary: "Everything you need to know about joining Eastport for the upcoming January 2027 academic intake. Qualification criteria, tuition fees, application steps, and hostel arrangements.",
    content: [
      "Admissions for the January 2027 Main Intake at Eastport International Training College are officially open across all 11 accredited Schools and 253 qualifications.",
      "Prospective students can enroll across three primary levels: Diploma courses (minimum KCSE C-), Craft Certificate programs (minimum KCSE D), and Artisan / Short Skills certifications (open to all KCSE/KCPE certificate holders).",
      "Applying takes less than 3 minutes through our Online Application Portal or by visiting our admissions reception on Chai Plaza 2nd Floor, Kenyatta Street in Kericho CBD. Immediate provisional admission letters are issued upon verification of academic certificates.",
      "Hostel coordination is provided by our Student Welfare desk for learners traveling from Bomet, Nakuru, Kisumu, Nandi, Narok, and other counties across Kenya."
    ],
    keyHighlights: [
      "Main Intake: January 2027 (Ongoing Early Enrolment)",
      "Entry: C- for Diploma, D for Certificate, open entry for Artisan skills",
      "Same-day provisional admission letters issued online or at Chai Plaza",
      "Hostels arranged within 5 minutes walking distance of campus"
    ],
    tags: ["Admissions", "January 2027", "Intake", "Courses", "Hostels"]
  }
];
