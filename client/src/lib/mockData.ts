export interface Market {
  id: string;
  name: string;
  location: string;
  dates: string[];
  nextDate: string;
}

export interface Trader {
  id: string;
  businessName: string;
  contactName: string;
  email: string;
  status: 'pending' | 'active' | 'incomplete';
  documents: {
    induction: boolean;
    healthSafety: boolean;
    rams: boolean;
    pli: boolean;
    pliExpiry: string;
  };
}

export const mockMarkets: Market[] = [
  {
    id: 'kx-real-food',
    name: "Real Food Market, King's Cross",
    location: "King's Cross Square, London",
    dates: ["Tue", "Wed", "Thu", "Fri"],
    nextDate: "2025-05-15"
  },
  {
    id: 'canopy',
    name: "Canopy Market",
    location: "West Handyside Canopy, London",
    dates: ["Fri", "Sat", "Sun"],
    nextDate: "2025-05-18"
  }
];

export const mockTrader: Trader = {
  id: 't-123',
  businessName: "The Artisan Baker",
  contactName: "John Dough",
  email: "john@artisanbaker.com",
  status: 'active', // or 'incomplete' to show pending tasks
  documents: {
    induction: true,
    healthSafety: true,
    rams: true,
    pli: true,
    pliExpiry: "2025-06-01" // Close to expiry to test warnings
  }
};
