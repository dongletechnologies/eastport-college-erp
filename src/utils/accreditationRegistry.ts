import { isPrincipalOrDeputy, isSchoolDirector, isTopSystemAdmin, UserIdentity } from "../lib/accessControl";
import { AccreditationRecord, SchoolProfile, UserRole } from "../types";

export const DEFAULT_ACCREDITATIONS: AccreditationRecord[] = [
  {
    id: "ACC-TVETA-REG",
    body: "TVETA / Ministry of Education",
    label: "TVETA / MoE Registration No.",
    code: "TVETA/REG/COLLEGE/00341",
    category: "Regulatory Registration",
    status: "Active / Accredited",
    notes: "Primary Technical and Vocational Education and Training Authority institutional license.",
    isPrimary: true,
    systemField: "moeRegNumber",
  },
  {
    id: "ACC-KNEC-CENTRE",
    body: "Kenya National Examinations Council (KNEC)",
    label: "KNEC Centre Code",
    code: "518112",
    category: "Examination Body",
    status: "Active / Accredited",
    notes: "National technical, business, and hospitality examination assessment centre code.",
    isPrimary: true,
    systemField: "knecCode",
  },
  {
    id: "ACC-KUCCPS-CODE",
    body: "KUCCPS / TVETA National Portal",
    label: "TVETA / KUCCPS Code",
    code: "TVET-COL-10023",
    category: "Placement & Funding",
    status: "Active / Accredited",
    notes: "Government placement & TVET funding institutional code.",
    isPrimary: true,
    systemField: "nemisCode",
  },
  {
    id: "ACC-CDACC-CODE",
    body: "TVET CDACC Council",
    label: "TVET CDACC Centre Code",
    code: "0350007",
    category: "Examination Body",
    status: "Active / Accredited",
    notes: "Competency-Based Education and Training (CBET) assessment centre code.",
    isPrimary: true,
    systemField: "cdaccCode",
  },
];

export interface AccreditationPreset {
  id: string;
  title: string;
  body: string;
  label: string;
  placeholder: string;
  category: AccreditationRecord["category"];
  systemField?: AccreditationRecord["systemField"];
}

export const ACCREDITATION_PRESETS: AccreditationPreset[] = [
  {
    id: "preset-tveta",
    title: "TVETA / MoE Reg No.",
    body: "TVETA / Ministry of Education",
    label: "TVETA / MoE Registration No.",
    placeholder: "e.g. TVETA/REG/COLLEGE/00341",
    category: "Regulatory Registration",
    systemField: "moeRegNumber",
  },
  {
    id: "preset-knec",
    title: "KNEC Centre Code",
    body: "Kenya National Examinations Council (KNEC)",
    label: "KNEC Centre Code",
    placeholder: "e.g. 518112",
    category: "Examination Body",
    systemField: "knecCode",
  },
  {
    id: "preset-kuccps",
    title: "TVETA / KUCCPS Code",
    body: "KUCCPS / TVETA National Portal",
    label: "TVETA / KUCCPS Code",
    placeholder: "e.g. TVET-COL-10023",
    category: "Placement & Funding",
    systemField: "nemisCode",
  },
  {
    id: "preset-cdacc",
    title: "CDACC Centre Code",
    body: "TVET CDACC Council",
    label: "TVET CDACC Centre Code",
    placeholder: "e.g. 0350007",
    category: "Examination Body",
    systemField: "cdaccCode",
  },
  {
    id: "preset-nita",
    title: "NITA Accreditation",
    body: "National Industrial Training Authority (NITA)",
    label: "NITA Registration No.",
    placeholder: "e.g. NITA/TRN/2026/001",
    category: "Statutory License",
  },
  {
    id: "preset-kasneb",
    title: "KASNEB Tuition Centre",
    body: "KASNEB Examination Board",
    label: "KASNEB Accredited Centre No.",
    placeholder: "e.g. KASNEB/TC/2026/014",
    category: "Examination Body",
  },
];

/**
 * School Admins (including Principal, School Director, School Admin, Deputy Principal,
 * Super Admin, and System Developer) can add, edit, and remove institutional accreditations.
 */
export function canManageAccreditations(user?: UserIdentity | null, roleString?: string): boolean {
  const role = String(roleString || user?.role || "").trim();
  const roleLower = role.toLowerCase();

  if (roleLower === "student" || roleLower.includes("parent") || roleLower === "system auditor") {
    return false;
  }

  if (isTopSystemAdmin(user) || isPrincipalOrDeputy(user, role) || isSchoolDirector(user)) {
    return true;
  }

  return [
    UserRole.SUPER_ADMIN,
    UserRole.SYSTEM_DEVELOPER,
    UserRole.ADMIN,
    UserRole.DIRECTOR,
    UserRole.PRINCIPAL,
    "School Admin",
    "Principal",
    "Principal / Director",
    "Deputy Principal",
    "School Director",
    "Principal Admin",
    "Principal Super Admin",
  ].some((allowed) => roleLower === String(allowed).toLowerCase());
}

/**
 * Returns the active accreditation list from SchoolProfile, hydrating defaults
 * from legacy profile fields (`moeRegNumber`, `knecCode`, `nemisCode`, `cdaccCode`)
 * when `profile.accreditations` has not been customized yet.
 */
export function resolveAccreditationsFromProfile(profile?: Partial<SchoolProfile> | null): AccreditationRecord[] {
  if (Array.isArray(profile?.accreditations)) {
    return profile.accreditations.map((item) => ({ ...item }));
  }

  return DEFAULT_ACCREDITATIONS.map((def) => {
    const fieldVal = def.systemField && profile ? (profile as any)[def.systemField] : undefined;
    return {
      ...def,
      code: fieldVal !== undefined && String(fieldVal).trim() !== "" ? String(fieldVal).trim() : def.code,
    };
  });
}

/**
 * Writes updated accreditation records back to `SchoolProfile` and keeps mapped
 * legacy scalar fields (`moeRegNumber`, `knecCode`, `nemisCode`, `cdaccCode`)
 * synchronized for letterheads, receipts, transcripts, IDs, and portal banners.
 */
export function syncAccreditationsToProfile(
  profile: SchoolProfile,
  nextAccreditations: AccreditationRecord[]
): SchoolProfile {
  const cleaned = nextAccreditations
    .map((item) => ({
      ...item,
      body: String(item.body || "").trim(),
      label: String(item.label || "").trim(),
      code: String(item.code || "").trim(),
      status: item.status || "Active / Accredited",
      category: item.category || "Regulatory Registration",
    }))
    .filter((item) => Boolean(item.id && (item.label || item.body) && item.code));

  const nextProfile: SchoolProfile = {
    ...profile,
    accreditations: cleaned,
  };

  // Sync primary linked system fields (and clear them if a user explicitly removes the record)
  const linkedFields: Array<NonNullable<AccreditationRecord["systemField"]>> = [
    "moeRegNumber",
    "knecCode",
    "nemisCode",
    "cdaccCode",
  ];
  for (const field of linkedFields) {
    const matched = cleaned.find((rec) => rec.systemField === field && rec.status !== "Archived");
    if (matched) {
      (nextProfile as any)[field] = matched.code;
    } else if (Array.isArray(profile.accreditations)) {
      // Only clear if user had previously managed accreditations and deliberately removed it
      (nextProfile as any)[field] = "";
    }
  }

  return nextProfile;
}

export function upsertAccreditationInProfile(
  profile: SchoolProfile,
  record: Omit<AccreditationRecord, "id"> & { id?: string },
  actorName?: string
): SchoolProfile {
  const current = resolveAccreditationsFromProfile(profile);
  const id = record.id && record.id.trim()
    ? record.id.trim()
    : `ACC-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

  const now = new Date().toISOString().split("T")[0];
  const nextItem: AccreditationRecord = {
    ...record,
    id,
    body: String(record.body || "").trim(),
    label: String(record.label || "").trim(),
    code: String(record.code || "").trim(),
    updatedBy: actorName || "School Administration",
    updatedAt: now,
  };

  const existsIdx = current.findIndex((item) => item.id === id);
  const updatedList = existsIdx >= 0
    ? current.map((item, idx) => (idx === existsIdx ? { ...item, ...nextItem } : item))
    : [...current, nextItem];

  return syncAccreditationsToProfile(profile, updatedList);
}

export function removeAccreditationFromProfile(profile: SchoolProfile, accreditationId: string): SchoolProfile {
  const current = resolveAccreditationsFromProfile(profile);
  const updatedList = current.filter((item) => item.id !== accreditationId);
  return syncAccreditationsToProfile(
    { ...profile, accreditations: current },
    updatedList
  );
}
