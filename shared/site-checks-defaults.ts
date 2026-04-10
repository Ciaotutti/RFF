export interface SiteCheckTemplateItem {
  id: string;
  label: string;
  requiresNote?: boolean;
}

export interface SiteCheckTemplateCategory {
  category: string;
  items: SiteCheckTemplateItem[];
}

export const DEFAULT_OPENING_TEMPLATE: SiteCheckTemplateCategory[] = [
  {
    category: "Sign In & Handover",
    items: [
      { id: "sign-in", label: "Sign in for the day", requiresNote: true },
      { id: "handover-security", label: "Handover with security", requiresNote: true },
      { id: "confirm-secure", label: "Confirm market is secure", requiresNote: true },
    ],
  },
  {
    category: "Stall & Site Inspection",
    items: [
      { id: "peek-stalls", label: "Quick peek into each stall before security leaves", requiresNote: true },
      { id: "out-of-place", label: "Check if anything looks out of place", requiresNote: true },
      { id: "hi-vis", label: "Ensure high-visibility vest is on", requiresNote: true },
      { id: "assist-traders", label: "Assist traders as needed (e.g., access stalls, folding sides)", requiresNote: true },
      { id: "traders-signed-in", label: "Confirm traders are signed in as they arrive (before the set up)", requiresNote: true },
      { id: "walkaround", label: "Walkaround site to confirm market stalls are as they should be (no hoses sticking out, no hazardous cables etc)", requiresNote: true },
      { id: "wifi", label: "Wifi on and operational", requiresNote: true },
      { id: "hs-checks", label: "Health & safety checks done", requiresNote: true },
      { id: "food-hygiene", label: "Food hygiene checks done", requiresNote: true },
    ],
  },
  {
    category: "Back of House & Equipment",
    items: [
      { id: "boh-clear", label: "Back of house area is clear and clean", requiresNote: true },
      { id: "gear-organised", label: "Gear is organised and protected from weather", requiresNote: true },
      { id: "gear-secure", label: "Gear is safe and secure", requiresNote: true },
    ],
  },
  {
    category: "Safety & Security",
    items: [
      { id: "bomb-checks", label: "Conduct hourly bomb checks around stalls", requiresNote: true },
      { id: "suspicious-packages", label: "Check for suspicious packages", requiresNote: true },
      { id: "cable-ties", label: "Clear any loose cable ties from floors", requiresNote: true },
      { id: "weights-hoses", label: "Ensure weights and hoses are secure", requiresNote: true },
      { id: "power-cables", label: "Check power cables are safely arranged", requiresNote: true },
    ],
  },
];

export const DEFAULT_PACKDOWN_TEMPLATE: SiteCheckTemplateCategory[] = [
  {
    category: "General",
    items: [
      { id: "packdown-site-safe-secure", label: "Ensure site is safe and secure to keep the public out during takedown (barriers, tape, etc.)" },
      { id: "packdown-staff-signed-in", label: "Staff signed in where applicable", requiresNote: true },
      { id: "packdown-staff-signed-out", label: "Staff signed out where applicable", requiresNote: true },
    ],
  },
  {
    category: "Permits & Access",
    items: [
      { id: "packdown-sign-in-permits", label: "Sign in permits where applicable", requiresNote: true },
      { id: "packdown-sign-out-permits", label: "Sign out permits where applicable", requiresNote: true },
      { id: "packdown-sign-out-keys-badges", label: "Sign out any keys/badges required", requiresNote: true },
      { id: "packdown-return-keys-badges", label: "Return all keys/badges", requiresNote: true },
    ],
  },
  {
    category: "Equipment & Pack Down",
    items: [
      { id: "packdown-pack-gear-organised", label: "Pack gear away in an organised manner" },
      { id: "packdown-broken-electrics-front", label: "Place any broken electrics at the front of the vehicle for John (where applicable)", requiresNote: true },
    ],
  },
  {
    category: "Site Clearance",
    items: [
      { id: "packdown-equipment-removed", label: "Confirm all of our equipment has been removed from site" },
      { id: "packdown-site-clean", label: "Check site is clean (e.g. no cable ties or debris left behind)" },
      { id: "packdown-final-walkaround", label: "Do a final walk-around to ensure nothing has been left behind" },
    ],
  },
  {
    category: "Site Specific – King's Cross",
    items: [
      { id: "packdown-kx-barriers-hatch", label: "Barriers placed around hatch" },
      { id: "packdown-kx-weights-hatch", label: "Weights secured on the hatch" },
    ],
  },
];

export const DEFAULT_CLOSING_TEMPLATE: SiteCheckTemplateCategory[] = [
  {
    category: "Trader Departure",
    items: [
      { id: "waste-away", label: "Traders taking all waste away", requiresNote: true },
      { id: "waste-not-bins", label: "Waste is not taken to bins onsite or nearby (e.g. not the bus bins behind the market)", requiresNote: true },
      { id: "stalls-clean", label: "Stalls left clean and tidy to prevent rats/pests", requiresNote: true },
      { id: "stalls-secured", label: "All stall sides are up and secured with cable ties (all eyelets top-bottom)", requiresNote: true },
      { id: "traders-signed-out", label: "Traders have signed out where applicable", requiresNote: true },
    ],
  },
  {
    category: "Equipment & Safety",
    items: [
      { id: "weights-hoses-close", label: "Weights and hoses are properly secured", requiresNote: true },
      { id: "power-off", label: "Power turned off where applicable", requiresNote: true },
      { id: "structures-secure", label: "Structures are secure", requiresNote: true },
    ],
  },
  {
    category: "Handover & Sign Out",
    items: [
      { id: "handover-security-close", label: "Conduct handover with security", requiresNote: true },
      { id: "walkround-security", label: "Walk around site to show security everything is secure", requiresNote: true },
      { id: "sign-out", label: "Sign out for the day", requiresNote: true },
    ],
  },
];
