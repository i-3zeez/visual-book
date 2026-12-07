// أنواع src/lib/rights-rules.mjs (المنطق نفسه في ملف JS ليستخدمه سكربت التحقق قبل البناء أيضاً).

export type Term = 50 | 70;
export type LicenseType = "public-domain" | "public-domain-open-edition" | "open-license" | "licensed" | "own-work" | "unknown";
export type CommercialUse = "allowed" | "conditional" | "not-allowed" | "unknown";
export type ContributorStatus = "public-domain" | "base-text-only" | "own-work" | "licensed" | "needs-review";
export type ReviewDecision = "note" | "changes-requested" | "approved" | "rejected" | "suspended";
export type RightsColor = "green" | "yellow" | "red";

export interface RightsContributor {
  role: "editor" | "translator" | "digital-edition" | "commentator" | "other";
  name: string;
  deathYear?: number;
  publicationYear?: number;
  rightsStatus: ContributorStatus;
  note?: string;
}

export interface RightsDocument {
  title: string;
  /** مسار الملف في المستودع (content/rights-documents/<slug>/…) — لا يُنشر على الموقع */
  file?: string;
  url?: string;
  date?: string;
  note?: string;
}

export interface RightsReview {
  date: string;
  reviewer: string;
  decision: ReviewDecision;
  note?: string;
}

export interface BookRights {
  authorDeathYear?: number;
  authorDeathNote?: string;
  firstPublicationYear?: number;
  firstPublicationNote?: string;
  termBasis?: "death" | "publication";
  applicableTerm?: Term;
  contributors?: RightsContributor[];
  licenseType?: LicenseType;
  licenseDetails?: string;
  commercialUse?: CommercialUse;
  commercialConditions?: string;
  otherJurisdictions?: string;
  classification?: RightsColor;
  documents?: RightsDocument[];
  reviews?: RightsReview[];
}

export interface RightsEvaluation {
  computedColor: RightsColor;
  reviewerColor: RightsColor | null;
  color: RightsColor;
  approved: boolean;
  decision: (RightsReview & { i: number }) | null;
  publishable: boolean;
  blockers: string[];
  cautions: string[];
  problems: string[];
  expiry: Record<Term, string | null> | null;
  protectedNow: Record<Term, boolean | null> | null;
  term?: Term;
  basis?: "death" | "publication";
  base?: number;
  documents?: number;
}

export const TERMS: Term[];
export const LICENSE_TYPES: LicenseType[];
export const COMMERCIAL_USE: CommercialUse[];
export const CONTRIBUTOR_STATUS: ContributorStatus[];
export const DECISIONS: ReviewDecision[];
export const COLORS: RightsColor[];
export const DECISION_LABELS: Record<ReviewDecision, string>;
export const ROLE_LABELS: Record<string, string>;
export const COLOR_LABELS: Record<RightsColor, string>;
export function publicDomainDate(baseYear: number | undefined, term: number): string | null;
export function baseYear(rights: BookRights | undefined): number | undefined;
export function latestDecision(reviews?: RightsReview[]): (RightsReview & { i: number }) | null;
export function evaluateRights(
  book: { title?: string; author?: string; source?: { name?: string; url?: string }; rights?: BookRights },
  today?: string,
): RightsEvaluation;
