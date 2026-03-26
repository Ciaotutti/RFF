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
    category: "Access",
    items: [
      { id: "gates", label: "Gates unlocked and secured open" },
      { id: "parking", label: "Trader parking area clear" },
    ],
  },
  {
    category: "Utilities",
    items: [
      { id: "electricity", label: "Electricity supply tested and working" },
      { id: "water", label: "Water supply checked" },
    ],
  },
  {
    category: "Facilities",
    items: [
      { id: "toilets", label: "Toilets unlocked and stocked" },
      { id: "bins", label: "Waste bins in position" },
    ],
  },
  {
    category: "Site",
    items: [
      { id: "signage", label: "Signage displayed correctly" },
      { id: "stallmarks", label: "Stall markers visible" },
    ],
  },
  {
    category: "Safety",
    items: [
      { id: "hazards", label: "Site checked for hazards", requiresNote: true },
      { id: "firstaid", label: "First aid kit checked" },
      { id: "emergency", label: "Emergency exits clear" },
      { id: "fireext", label: "Fire extinguishers accessible" },
    ],
  },
];

export const DEFAULT_CLOSING_TEMPLATE: SiteCheckTemplateCategory[] = [
  {
    category: "Traders",
    items: [
      { id: "traders-left", label: "All traders have vacated" },
      { id: "stalls-clear", label: "All stalls cleared and clean" },
      { id: "payments", label: "All stall fees collected" },
    ],
  },
  {
    category: "Utilities",
    items: [
      { id: "electricity-off", label: "Electricity supply turned off" },
      { id: "water-off", label: "Water supply turned off" },
    ],
  },
  {
    category: "Facilities",
    items: [
      { id: "toilets-locked", label: "Toilets locked" },
      { id: "bins-emptied", label: "Waste bins emptied" },
    ],
  },
  {
    category: "Site",
    items: [
      { id: "litter-clear", label: "Site cleared of litter" },
      { id: "signage-stored", label: "Signage stored away" },
    ],
  },
  {
    category: "Security",
    items: [
      { id: "gates-locked", label: "All gates secured and locked" },
      { id: "site-checked", label: "Final site walkthrough complete" },
    ],
  },
  {
    category: "Admin",
    items: [
      { id: "incidents-logged", label: "All incidents logged in diary", requiresNote: true },
    ],
  },
];
