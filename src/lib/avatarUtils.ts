// High Quality Professional Profile Photo Avatar Utility for Dossiers & User Accounts

const MALE_PORTRAITS = [
  "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=400&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&auto=format&fit=crop&q=80"
];

const FEMALE_PORTRAITS = [
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?w=400&auto=format&fit=crop&q=80"
];

const EXECUTIVE_PORTRAITS = [
  "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=400&auto=format&fit=crop&q=80"
];

function stringHash(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

/**
 * Returns a high quality portrait photo URL for dossiers and profile cards.
 * If photoUrl is present and non-empty, returns photoUrl.
 * Otherwise, deterministically selects a realistic portrait based on name, gender, and role/category.
 */
export function getProfilePhotoUrl(
  name?: string,
  gender?: string,
  roleOrType?: string,
  photoUrl?: string
): string {
  if (photoUrl && photoUrl.trim().length > 5) {
    return photoUrl;
  }

  const cleanName = (name || "Dossier Profile").trim();
  const hash = stringHash(cleanName);

  const isFemaleName =
    (gender && (gender.toLowerCase().includes("female") || gender === "F")) ||
    /Mrs|Miss|Ms|Sister|Jane|Mary|Sarah|Grace|Purity|Faith|Joyce|Lucy|Esther|Anne|Mercy|Eunice|Alice|Rose|Nancy|Agnes|Judith|Lilian|Cynthia/i.test(cleanName);

  if (roleOrType && (roleOrType.includes("Super Admin") || roleOrType.includes("Executive"))) {
    return EXECUTIVE_PORTRAITS[hash % EXECUTIVE_PORTRAITS.length];
  }

  if (isFemaleName) {
    return FEMALE_PORTRAITS[hash % FEMALE_PORTRAITS.length];
  } else {
    return MALE_PORTRAITS[hash % MALE_PORTRAITS.length];
  }
}
