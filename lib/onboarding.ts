export type AreaOption = { name: string; city: "Montréal" | "Laval" };
export type LabelledOption = { id: string; fr: string; en: string };
export type TasteOption = LabelledOption & { slug: string };
export type NominationDraft = {
  name: string;
  area: string;
  comment: string;
};
export type Nomination = NominationDraft & {
  id: string;
  status: string;
  created?: string;
};
export type Venue = {
  id: string;
  name: string;
  area: string;
  city: string;
  photo: string | null;
  code: string | null;
};
export type LaunchStatus = {
  name: string;
  city: string;
  status: "live" | "recruiting" | "coming_soon";
};
export type Visit = {
  id: string;
  name: string;
  area: string;
  date: string;
  cycle: number;
};
export type OnboardingState = {
  actor: string;
  member: boolean;
  serial?: number;
  memberNo?: string | null;
  issued?: string | null;
  firstName?: string | null;
  completed: boolean;
  step?: string | null;
  gold: boolean;
  welcome?: string | null;
  primary?: string | null;
  areas: string[];
  tastes: string[];
  dining: string[];
  dietary: string[];
  budget?: string | null;
  marketing: boolean;
  nominations: Nomination[];
  verified: number;
  visits: Visit[];
  referrals: number;
  venues: Venue[];
  launch: LaunchStatus[];
  invite?: string;
};
export type Draft = {
  firstName: string;
  primary: string;
  areas: string[];
  tastes: string[];
  dining: string[];
  dietary: string[];
  budget: string;
  nominations: NominationDraft[];
  marketing: boolean;
  invite: string;
  step: number;
};

export const AREAS: AreaOption[] = [
  { name: "Villeray", city: "Montréal" },
  { name: "Rosemont", city: "Montréal" },
  { name: "Le Plateau-Mont-Royal", city: "Montréal" },
  { name: "Mile End", city: "Montréal" },
  { name: "Verdun", city: "Montréal" },
  { name: "Ahuntsic", city: "Montréal" },
  { name: "Ville-Marie", city: "Montréal" },
  { name: "Chomedey", city: "Laval" },
  { name: "Sainte-Dorothée", city: "Laval" },
  { name: "Vimont", city: "Laval" },
  { name: "Laval-des-Rapides", city: "Laval" },
  { name: "Sainte-Rose", city: "Laval" },
  { name: "Duvernay", city: "Laval" },
];

export const TASTES: TasteOption[] = [
  { slug: "pizza", id: "pizza", fr: "Pizza", en: "Pizza" },
  { slug: "italian", id: "italian", fr: "Italienne", en: "Italian" },
  { slug: "sushi", id: "sushi", fr: "Sushi", en: "Sushi" },
  { slug: "ramen", id: "ramen", fr: "Ramen", en: "Ramen" },
  { slug: "vietnamese", id: "vietnamese", fr: "Vietnamienne", en: "Vietnamese" },
  { slug: "mexican", id: "mexican", fr: "Mexicaine", en: "Mexican" },
  { slug: "lebanese", id: "lebanese", fr: "Libanaise", en: "Lebanese" },
  { slug: "haitian", id: "haitian", fr: "Haïtienne", en: "Haitian" },
  { slug: "quebec", id: "quebec", fr: "Québécoise", en: "Québécois" },
  { slug: "poutine", id: "poutine", fr: "Poutine", en: "Poutine" },
  { slug: "brunch", id: "brunch", fr: "Brunch", en: "Brunch" },
  { slug: "coffee", id: "coffee", fr: "Café", en: "Coffee" },
  { slug: "bowls", id: "bowls", fr: "Bols", en: "Bowls" },
  { slug: "desserts", id: "desserts", fr: "Desserts", en: "Desserts" },
];
export const TASTE_SLUGS = TASTES.map((x) => x.slug);

export const DINING: LabelledOption[] = [
  { id: "casual", fr: "Dîner décontracté", en: "Casual dinner" },
  { id: "date", fr: "Date en amoureux", en: "Date night" },
  { id: "family", fr: "Repas en famille", en: "Family meals" },
  { id: "brunch", fr: "Brunch", en: "Brunch" },
  { id: "lunch", fr: "Lunch entre amis", en: "Lunch with friends" },
  { id: "quick", fr: "Bouchées rapides", en: "Quick bites" },
  { id: "special", fr: "Occasions spéciales", en: "Special occasions" },
];
export const DIETARY: LabelledOption[] = [
  { id: "vegetarian", fr: "Végétarien", en: "Vegetarian" },
  { id: "vegan", fr: "Végane", en: "Vegan" },
  { id: "halal", fr: "Halal", en: "Halal" },
  { id: "gluten_free", fr: "Sans gluten", en: "Gluten-free" },
  { id: "dairy_free", fr: "Sans produits laitiers", en: "Dairy-free" },
];
export const BUDGET: LabelledOption[] = [
  { id: "budget", fr: "Économique", en: "Budget-friendly" },
  { id: "moderate", fr: "Modéré", en: "Moderate" },
  { id: "upscale", fr: "Haut de gamme", en: "Upscale" },
];

export const CHAPTERS: { fr: string; en: string }[] = [
  { fr: "Découvrir", en: "Discover" },
  { fr: "Personnaliser", en: "Personalize" },
  { fr: "Rejoindre", en: "Join" },
  { fr: "Révéler", en: "Reveal" },
  { fr: "Explorer", en: "Explore" },
];
export function chapterFor(step: number) {
  return step <= 3 ? 0 : step <= 5 ? 1 : step === 6 ? 2 : step === 7 ? 3 : 4;
}

// Identifiers persisted through api.onboarding('progress') for steps 1-6.
export const STEP_IDS = [
  "welcome",
  "neighbourhood",
  "tastes",
  "personalize",
  "nominate",
  "account",
] as const;
export function stepNumber(id: string | null | undefined) {
  const index = STEP_IDS.indexOf(id as (typeof STEP_IDS)[number]);
  return index >= 0 ? index + 1 : 0;
}

export const EMPTY_DRAFT: Draft = {
  firstName: "",
  primary: "",
  areas: [],
  tastes: [],
  dining: [],
  dietary: [],
  budget: "",
  nominations: [],
  marketing: false,
  invite: "",
  step: 1,
};

const DRAFT_KEY = "restolooop.onboarding.v1";
const REFERRAL_KEY = "restolooop.referral.v1";

const strings = (value: unknown, allowed?: string[]): string[] =>
  Array.isArray(value)
    ? value.filter(
        (x): x is string => typeof x === "string" && (!allowed || allowed.includes(x)),
      )
    : [];
const unique = (list: string[]) => Array.from(new Set(list));

export function sanitizeDraft(raw: unknown): Draft {
  const value = (raw && typeof raw === "object" ? raw : {}) as Partial<Draft>;
  const areaNames = AREAS.map((a) => a.name);
  const primary =
    typeof value.primary === "string" && areaNames.includes(value.primary)
      ? value.primary
      : "";
  const nominations = Array.isArray(value.nominations)
    ? value.nominations
        .slice(0, 3)
        .map((n) => ({
          name: typeof n?.name === "string" ? n.name.slice(0, 80) : "",
          area: typeof n?.area === "string" ? n.area.slice(0, 80) : "",
          comment: typeof n?.comment === "string" ? n.comment.slice(0, 300) : "",
        }))
    : [];
  const step = Number.isInteger(value.step)
    ? Math.min(9, Math.max(1, value.step as number))
    : 1;
  return {
    firstName: typeof value.firstName === "string" ? value.firstName.slice(0, 60) : "",
    primary,
    areas: unique(
      strings(value.areas, areaNames).filter((a) => a !== primary),
    ).slice(0, 5),
    tastes: unique(strings(value.tastes, TASTE_SLUGS)),
    dining: unique(strings(value.dining, DINING.map((x) => x.id))),
    dietary: unique(strings(value.dietary, DIETARY.map((x) => x.id))),
    budget: typeof value.budget === "string" && BUDGET.some((b) => b.id === value.budget)
      ? value.budget
      : "",
    nominations,
    marketing: value.marketing === true,
    invite: typeof value.invite === "string" ? value.invite.slice(0, 64) : "",
    step,
  };
}

export function loadDraft(): Draft {
  if (typeof window === "undefined") return { ...EMPTY_DRAFT };
  try {
    const stored = window.localStorage.getItem(DRAFT_KEY);
    return stored ? sanitizeDraft(JSON.parse(stored)) : { ...EMPTY_DRAFT };
  } catch {
    return { ...EMPTY_DRAFT };
  }
}
export function saveDraft(draft: Draft) {
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {}
}
export function clearDraft() {
  try {
    window.localStorage.removeItem(DRAFT_KEY);
  } catch {}
}
export function loadReferral(): string {
  try {
    return window.localStorage.getItem(REFERRAL_KEY) ?? "";
  } catch {
    return "";
  }
}
export function saveReferral(token: string) {
  try {
    window.localStorage.setItem(REFERRAL_KEY, token);
  } catch {}
}

export function draftPayload(draft: Draft) {
  return {
    firstName: draft.firstName.trim(),
    areas: [draft.primary, ...draft.areas.filter((a) => a && a !== draft.primary)].filter(
      Boolean,
    ),
    tastes: draft.tastes,
    dining: draft.dining,
    dietary: draft.dietary,
    budget: draft.budget || null,
    nominations: draft.nominations
      .filter((n) => n.name.trim())
      .map((n) => ({
        name: n.name.trim(),
        area: n.area.trim(),
        comment: n.comment.trim(),
      })),
    marketing: draft.marketing,
    ...(draft.invite ? { invite: draft.invite } : {}),
  };
}

export function formatDay(value: string | undefined | null, en: boolean) {
  if (!value) return "";
  const date = new Date(value.length === 10 ? value + "T12:00:00" : value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(en ? "en-CA" : "fr-CA", {
    timeZone: "America/Toronto",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export const NOMINATION_STATUS: Record<string, { fr: string; en: string }> = {
  received: { fr: "Reçue", en: "Received" },
  reviewing: { fr: "En révision", en: "In review" },
  contacted: { fr: "Contactée", en: "Contacted" },
  not_selected: { fr: "Non retenue", en: "Not selected" },
};
export const LAUNCH_STATUS: Record<string, { fr: string; en: string }> = {
  live: { fr: "En ligne", en: "Live" },
  recruiting: { fr: "Recrutement en cours", en: "Recruiting restaurants" },
  coming_soon: { fr: "Bientôt", en: "Coming soon" },
};
export const PHOTO_KEYS = ["04", "06", "07", "16"];
