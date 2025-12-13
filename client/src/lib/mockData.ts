export interface Market {
  id: string;
  name: string;
  location: string;
  dates: string[];
  nextDate: string;
  capacity: number;
  booked: number;
  status: 'upcoming' | 'past' | 'cancelled';
}

export interface Trader {
  id: string;
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  category: string;
  status: 'pending' | 'active' | 'incomplete' | 'suspended';
  documents: {
    induction: boolean;
    healthSafety: boolean;
    rams: boolean;
    ramsStatus: 'pending' | 'approved' | 'rejected';
    pli: boolean;
    pliExpiry: string;
    pliStatus: 'pending' | 'valid' | 'expired' | 'rejected';
  };
  notes?: string;
}

export const mockMarkets: Market[] = [
  {
    id: 'kx-real-food',
    name: "Real Food Market, King's Cross",
    location: "King's Cross Square, London",
    dates: ["Tue", "Wed", "Thu", "Fri"],
    nextDate: "2025-05-15",
    capacity: 40,
    booked: 32,
    status: 'upcoming'
  },
  {
    id: 'canopy',
    name: "Canopy Market",
    location: "West Handyside Canopy, London",
    dates: ["Fri", "Sat", "Sun"],
    nextDate: "2025-05-18",
    capacity: 25,
    booked: 25,
    status: 'upcoming'
  },
  {
    id: 'summer-fest',
    name: "Summer Food Festival",
    location: "Southbank Centre",
    dates: ["Sat", "Sun"],
    nextDate: "2025-06-21",
    capacity: 60,
    booked: 15,
    status: 'upcoming'
  }
];

export const mockTraders: Trader[] = [
  {
    id: 't-123',
    businessName: "The Artisan Baker",
    contactName: "John Dough",
    email: "john@artisanbaker.com",
    phone: "07700 900123",
    category: "Bakery",
    status: 'active',
    documents: {
      induction: true,
      healthSafety: true,
      rams: true,
      ramsStatus: 'approved',
      pli: true,
      pliExpiry: "2025-06-01", // Warning soon
      pliStatus: 'valid'
    }
  },
  {
    id: 't-124',
    businessName: "Spice Route Curry",
    contactName: "Sarah Smith",
    email: "sarah@spiceroute.com",
    phone: "07700 900456",
    category: "Hot Food",
    status: 'incomplete',
    documents: {
      induction: true,
      healthSafety: false,
      rams: true,
      ramsStatus: 'pending', // Needs approval
      pli: true,
      pliExpiry: "2025-12-01",
      pliStatus: 'valid'
    }
  },
  {
    id: 't-125',
    businessName: "Organic Greens",
    contactName: "Mike Green",
    email: "mike@organicgreens.co.uk",
    phone: "07700 900789",
    category: "Produce",
    status: 'pending',
    documents: {
      induction: false,
      healthSafety: false,
      rams: false,
      ramsStatus: 'pending',
      pli: false,
      pliExpiry: "",
      pliStatus: 'pending'
    }
  },
  {
    id: 't-126',
    businessName: "Cheesy Does It",
    contactName: "Tom Curd",
    email: "tom@cheesydoesit.com",
    phone: "07700 900321",
    category: "Hot Food",
    status: 'active',
    documents: {
      induction: true,
      healthSafety: true,
      rams: true,
      ramsStatus: 'rejected', // Needs attention
      pli: true,
      pliExpiry: "2024-01-01", // Expired
      pliStatus: 'expired'
    }
  }
];

// Single trader export for backward compatibility if needed, though we should switch to using mockTraders
export const mockTrader = mockTraders[0];
