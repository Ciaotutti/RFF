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
  markets: string[];
  documents: {
    induction: boolean;
    healthSafety: boolean;
    rams: boolean;
    ramsStatus: 'pending' | 'approved' | 'rejected';
    pli: boolean;
    pliExpiry: string;
    pliStatus: 'pending' | 'valid' | 'expired' | 'rejected';
  };
  employees: {
    id: string;
    name: string;
    inductions: Record<string, boolean>;
  }[];
  notes?: string;
}

export interface MarketEvent {
  id: string;
  marketId: string;
  name: string;
  location: string;
  date: string;
  startTime: string;
  endTime: string;
  status: 'scheduled' | 'live' | 'completed' | 'cancelled';
}

export const VENUES = [
  "King's Cross",
  "Euston Station",
  "Canopy Market",
  "Elephant Park",
  "Duke of York Sq"
];

export const mockEvents: MarketEvent[] = [
    // Today (Live)
    {
        id: 'evt-today-1',
        marketId: 'kx-real-food',
        name: "Real Food Market, King's Cross",
        location: "King's Cross Square, London",
        date: "2025-12-13", // Today
        startTime: "11:00",
        endTime: "19:00",
        status: 'live'
    },
    // Future
    {
        id: 'evt-future-1',
        marketId: 'canopy',
        name: "Canopy Market",
        location: "West Handyside Canopy, London",
        date: "2025-12-14", // Tomorrow
        startTime: "11:00",
        endTime: "18:00",
        status: 'scheduled'
    },
    {
        id: 'evt-future-2',
        marketId: 'euston',
        name: "Real Food Market, Euston Station",
        location: "Euston Station Piazza",
        date: "2025-12-18",
        startTime: "11:30",
        endTime: "19:30",
        status: 'scheduled'
    },
    {
        id: 'evt-future-3',
        marketId: 'elephant',
        name: "Elephant Park Market",
        location: "Elephant Park, London",
        date: "2025-12-20",
        startTime: "10:00",
        endTime: "17:00",
        status: 'scheduled'
    },
    // Past
    {
        id: 'evt-past-1',
        marketId: 'kx-real-food',
        name: "Real Food Market, King's Cross",
        location: "King's Cross Square, London",
        date: "2025-12-06",
        startTime: "11:00",
        endTime: "19:00",
        status: 'completed'
    },
    {
        id: 'evt-past-2',
        marketId: 'chelsea',
        name: "Duke of York Square Food Market",
        location: "Duke of York Square, Chelsea",
        date: "2025-12-07",
        startTime: "10:00",
        endTime: "16:00",
        status: 'completed'
    },
     {
        id: 'evt-past-3',
        marketId: 'euston',
        name: "Real Food Market, Euston Station",
        location: "Euston Station Piazza",
        date: "2025-12-04",
        startTime: "11:30",
        endTime: "19:30",
        status: 'completed'
    }
];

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
    markets: ["all"],
    documents: {
      induction: true,
      healthSafety: true,
      rams: true,
      ramsStatus: 'approved',
      pli: true,
      pliExpiry: "2025-06-01", // Warning soon
      pliStatus: 'valid'
    },
    employees: [
      { 
        id: 'e1', 
        name: "John Dough", 
        inductions: { "King's Cross": true, "Euston Station": true, "Canopy Market": false, "Elephant Park": true, "Duke of York Sq": false }
      },
      { 
        id: 'e2', 
        name: "Jane Smith", 
        inductions: { "King's Cross": true, "Euston Station": false, "Canopy Market": true, "Elephant Park": false, "Duke of York Sq": false }
      },
      { 
        id: 'e3', 
        name: "Bob Baker", 
        inductions: { "King's Cross": false, "Euston Station": false, "Canopy Market": false, "Elephant Park": false, "Duke of York Sq": false }
      },
      { 
        id: 'e4', 
        name: "Alice Cook", 
        inductions: { "King's Cross": true, "Euston Station": true, "Canopy Market": true, "Elephant Park": true, "Duke of York Sq": true }
      },
      { 
        id: 'e5', 
        name: "Tom Chef", 
        inductions: { "King's Cross": false, "Euston Station": true, "Canopy Market": false, "Elephant Park": false, "Duke of York Sq": true }
      }
    ]
  },
  {
    id: 't-124',
    businessName: "Spice Route Curry",
    contactName: "Sarah Smith",
    email: "sarah@spiceroute.com",
    phone: "07700 900456",
    category: "Hot Food",
    status: 'incomplete',
    markets: ["Canopy Market", "Elephant Park"],
    documents: {
      induction: true,
      healthSafety: false,
      rams: true,
      ramsStatus: 'pending', // Needs approval
      pli: true,
      pliExpiry: "2025-12-01",
      pliStatus: 'valid'
    },
    employees: []
  },
  {
    id: 't-125',
    businessName: "Organic Greens",
    contactName: "Mike Green",
    email: "mike@organicgreens.co.uk",
    phone: "07700 900789",
    category: "Produce",
    status: 'pending',
    markets: ["King's Cross", "Euston Station"],
    documents: {
      induction: false,
      healthSafety: false,
      rams: false,
      ramsStatus: 'pending',
      pli: false,
      pliExpiry: "",
      pliStatus: 'pending'
    },
    employees: []
  },
  {
    id: 't-126',
    businessName: "Cheesy Does It",
    contactName: "Tom Curd",
    email: "tom@cheesydoesit.com",
    phone: "07700 900321",
    category: "Hot Food",
    status: 'active',
    markets: ["Canopy Market"],
    documents: {
      induction: true,
      healthSafety: true,
      rams: true,
      ramsStatus: 'rejected', // Needs attention
      pli: true,
      pliExpiry: "2024-01-01", // Expired
      pliStatus: 'expired'
    },
    employees: []
  },
  {
    id: 't-127',
    businessName: "Mama's Dumplings",
    contactName: "Li Wei",
    email: "li@mamasdumplings.com",
    phone: "07700 900555",
    category: "Hot Food",
    status: 'active',
    markets: ["all"],
    documents: {
      induction: true,
      healthSafety: true,
      rams: true,
      ramsStatus: 'approved',
      pli: true,
      pliExpiry: "2026-03-15",
      pliStatus: 'valid'
    },
    employees: []
  },
  {
    id: 't-128',
    businessName: "Crafty Candles",
    contactName: "Emma Wood",
    email: "emma@craftycandles.co.uk",
    phone: "07700 900888",
    category: "Crafts",
    status: 'active',
    markets: ["Canopy Market", "King's Cross"],
    documents: {
      induction: true,
      healthSafety: true,
      rams: true,
      ramsStatus: 'approved',
      pli: true,
      pliExpiry: "2025-11-20",
      pliStatus: 'valid'
    },
    employees: []
  },
  {
    id: 't-129',
    businessName: "Retro Records",
    contactName: "Dave Spin",
    email: "dave@retrorecords.com",
    phone: "07700 900222",
    category: "Retail",
    status: 'pending',
    markets: ["King's Cross"],
    documents: {
      induction: false,
      healthSafety: false,
      rams: true,
      ramsStatus: 'pending',
      pli: true,
      pliExpiry: "2025-09-01",
      pliStatus: 'valid'
    },
    employees: []
  },
  {
    id: 't-130',
    businessName: "The Vegan Vibe",
    contactName: "Zoe Plant",
    email: "zoe@veganvibe.com",
    phone: "07700 900999",
    category: "Hot Food",
    status: 'active',
    markets: ["Elephant Park"],
    documents: {
      induction: true,
      healthSafety: true,
      rams: true,
      ramsStatus: 'approved',
      pli: true,
      pliExpiry: "2025-05-10", // Expiring soon
      pliStatus: 'valid'
    },
    employees: []
  },
  {
    id: 't-131',
    businessName: "Silver & Stone",
    contactName: "James Gem",
    email: "james@silverstone.com",
    phone: "07700 900111",
    category: "Jewellery",
    status: 'suspended',
    markets: ["Duke of York Sq"],
    documents: {
      induction: true,
      healthSafety: true,
      rams: true,
      ramsStatus: 'rejected',
      pli: false,
      pliExpiry: "2023-12-31",
      pliStatus: 'expired'
    },
    employees: []
  }
];

// Single trader export for backward compatibility if needed, though we should switch to using mockTraders
export const mockTrader = mockTraders[0];
