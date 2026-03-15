import { validateEnv } from "./env";
validateEnv();

import { db } from "./db";
import { randomUUID } from "crypto";
import {
  traders,
  marketCategories,
  markets,
  complianceDocuments,
  traderMarketInvitations,
  traderCheckIns,
  scorecardFeedback,
  scorecardNotes,
  traderNotes,
  activityLogs,
} from "@shared/schema";
import { sql, eq } from "drizzle-orm";

async function seed() {
  console.log("Seeding database with demo data...\n");

  try {
    console.log("0. Cleaning up old demo data...");
    await db.delete(traders).where(sql`business_name IN ('The Rolling Dough', 'Green Goddess Juices', 'Smoke & Flame BBQ')`);
    await db.delete(marketCategories).where(sql`name IN ('Euston Market', 'Kings Cross Food Hall', 'Camden Sunday Market')`);
    await db.delete(markets).where(sql`name LIKE 'Euston Market - %' OR name LIKE 'Kings Cross Food Hall - %' OR name LIKE 'Camden Sunday Market - %'`);

    const cat1Id = randomUUID();
    const cat2Id = randomUUID();
    const cat3Id = randomUUID();

    console.log("1. Creating market categories...");
    await db.insert(marketCategories).values([
      {
        id: cat1Id,
        name: "Euston Market",
        description: "Weekly street food market outside Euston Station with 30+ traders. High footfall lunchtime venue popular with commuters and local office workers.",
        location: "Euston Road, London NW1 2DU",
        siteContacts: "Site Manager: Dave Collins - 07912 345678",
        emergencyContacts: [
          { name: "Dave Collins", role: "Site Manager", phone: "07912 345678" },
          { name: "Sarah Mitchell", role: "First Aider", phone: "07734 567890" },
        ],
        keyLocations: [
          { name: "Fire Assembly Point", location: "Bus stop on Euston Road (east side)" },
          { name: "First Aid Kit", location: "Manager's cabin near loading bay" },
        ],
        quickReference: {
          assemblyPoint: "Bus stop on Euston Road (east side)",
          evacuationSignal: "Continuous air horn blast",
          allClearSignal: "Three short blasts",
        },
      },
      {
        id: cat2Id,
        name: "Kings Cross Food Hall",
        description: "Indoor food hall in the Granary Square development. Premium venue with evening trading hours. Focus on artisan and speciality food traders.",
        location: "Granary Square, Kings Cross, London N1C 4AA",
        siteContacts: "Venue Coordinator: Priya Sharma - 07845 123456",
        emergencyContacts: [
          { name: "Priya Sharma", role: "Venue Coordinator", phone: "07845 123456" },
          { name: "Building Security", role: "Security", phone: "020 7946 0123" },
        ],
        keyLocations: [
          { name: "Fire Assembly Point", location: "Granary Square fountain area" },
          { name: "Defibrillator", location: "Main entrance reception desk" },
        ],
        quickReference: {
          assemblyPoint: "Granary Square fountain area",
          evacuationSignal: "Building fire alarm system",
          allClearSignal: "Announcement over PA system",
        },
      },
      {
        id: cat3Id,
        name: "Camden Sunday Market",
        description: "Large open-air Sunday market in Camden. Mix of food, produce and crafts. Family-friendly atmosphere with live music.",
        location: "Camden Lock Place, London NW1 8AF",
        siteContacts: "Market Organiser: Tom Baker - 07956 789012",
        emergencyContacts: [
          { name: "Tom Baker", role: "Market Organiser", phone: "07956 789012" },
          { name: "St John Ambulance", role: "First Aid", phone: "07700 900461" },
        ],
        keyLocations: [
          { name: "Fire Assembly Point", location: "Car park entrance on Chalk Farm Road" },
          { name: "First Aid Tent", location: "Next to the main stage area" },
        ],
        quickReference: {
          assemblyPoint: "Car park entrance on Chalk Farm Road",
          evacuationSignal: "Loudspeaker announcement + marshals",
          allClearSignal: "Loudspeaker all-clear announcement",
        },
      },
    ]).onConflictDoNothing();

    const mkt1Id = randomUUID();
    const mkt2Id = randomUUID();
    const mkt3Id = randomUUID();
    const mkt4Id = randomUUID();
    const mkt5Id = randomUUID();
    const mkt6Id = randomUUID();
    const mkt7Id = randomUUID();
    const mkt8Id = randomUUID();

    console.log("2. Creating markets...");
    await db.insert(markets).values([
      {
        id: mkt1Id,
        organiserId: "00000000-0000-0000-0000-000000000001",
        categoryId: cat1Id,
        name: "Euston Market - 25th Jan",
        location: "Euston Road, London NW1 2DU",
        date: "2026-01-25",
        startTime: "11:00",
        endTime: "15:00",
        capacity: "30",
        status: "completed",
        wasteFacilities: "Bins provided at each row end. Recycling station near loading bay.",
        waterFacilities: "Shared standpipe at pitch row A and C.",
        loadingBays: "2 loading bays on side street, 15 min max.",
      },
      {
        id: mkt2Id,
        organiserId: "00000000-0000-0000-0000-000000000001",
        categoryId: cat1Id,
        name: "Euston Market - 8th Feb",
        location: "Euston Road, London NW1 2DU",
        date: "2026-02-08",
        startTime: "11:00",
        endTime: "15:00",
        capacity: "30",
        status: "completed",
        wasteFacilities: "Bins provided at each row end.",
        waterFacilities: "Shared standpipe at pitch row A and C.",
        loadingBays: "2 loading bays on side street.",
      },
      {
        id: mkt3Id,
        organiserId: "00000000-0000-0000-0000-000000000001",
        categoryId: cat1Id,
        name: "Euston Market - 22nd Feb",
        location: "Euston Road, London NW1 2DU",
        date: "2026-02-22",
        startTime: "11:00",
        endTime: "15:00",
        capacity: "30",
        status: "completed",
        wasteFacilities: "Bins provided at each row end.",
        waterFacilities: "Shared standpipe at pitch row A and C.",
        loadingBays: "2 loading bays on side street.",
      },
      {
        id: mkt4Id,
        organiserId: "00000000-0000-0000-0000-000000000001",
        categoryId: cat2Id,
        name: "Kings Cross Food Hall - 18th Jan",
        location: "Granary Square, Kings Cross, London N1C 4AA",
        date: "2026-01-18",
        startTime: "17:00",
        endTime: "22:00",
        capacity: "20",
        status: "completed",
        wasteFacilities: "Indoor waste management. Separate food waste and recycling.",
        waterFacilities: "Hot and cold running water at each unit.",
        loadingBays: "Underground loading dock. Book 30 min slot.",
      },
      {
        id: mkt5Id,
        organiserId: "00000000-0000-0000-0000-000000000001",
        categoryId: cat2Id,
        name: "Kings Cross Food Hall - 15th Feb",
        location: "Granary Square, Kings Cross, London N1C 4AA",
        date: "2026-02-15",
        startTime: "17:00",
        endTime: "22:00",
        capacity: "20",
        status: "completed",
        wasteFacilities: "Indoor waste management.",
        waterFacilities: "Hot and cold running water at each unit.",
        loadingBays: "Underground loading dock.",
      },
      {
        id: mkt6Id,
        organiserId: "00000000-0000-0000-0000-000000000001",
        categoryId: cat3Id,
        name: "Camden Sunday Market - 2nd Feb",
        location: "Camden Lock Place, London NW1 8AF",
        date: "2026-02-02",
        startTime: "10:00",
        endTime: "17:00",
        capacity: "50",
        status: "completed",
        wasteFacilities: "Communal bins. Please bag all waste before disposal.",
        waterFacilities: "Water point near main entrance only.",
        loadingBays: "Street loading before 9am only.",
      },
      {
        id: mkt7Id,
        organiserId: "00000000-0000-0000-0000-000000000001",
        categoryId: cat3Id,
        name: "Camden Sunday Market - 8th Mar",
        location: "Camden Lock Place, London NW1 8AF",
        date: "2026-03-08",
        startTime: "10:00",
        endTime: "17:00",
        capacity: "50",
        status: "upcoming",
        wasteFacilities: "Communal bins.",
        waterFacilities: "Water point near main entrance.",
        loadingBays: "Street loading before 9am only.",
      },
      {
        id: mkt8Id,
        organiserId: "00000000-0000-0000-0000-000000000001",
        categoryId: cat1Id,
        name: "Euston Market - 14th Mar",
        location: "Euston Road, London NW1 2DU",
        date: "2026-03-14",
        startTime: "11:00",
        endTime: "15:00",
        capacity: "30",
        status: "upcoming",
        wasteFacilities: "Bins provided at each row end.",
        waterFacilities: "Shared standpipe at pitch row A and C.",
        loadingBays: "2 loading bays on side street.",
      },
    ]).onConflictDoNothing();

    const trader1Id = randomUUID();
    const trader2Id = randomUUID();
    const trader3Id = randomUUID();

    console.log("3. Creating traders...");
    await db.insert(traders).values([
      {
        id: trader1Id,
        businessName: "The Rolling Dough",
        contactName: "Marco Benedetti",
        email: "marco@therollingdough.co.uk",
        phone: "07912 456789",
        contactNames: ["Marco Benedetti", "Lucia Benedetti"],
        emails: ["marco@therollingdough.co.uk", "lucia@therollingdough.co.uk"],
        phones: ["07912 456789", "07734 112233"],
        category: "food",
        status: "active",
        markets: ["Euston Market", "Kings Cross Food Hall", "Camden Sunday Market"],
        description: "Authentic Neapolitan-style pizza made in our custom-built wood-fired oven. We use 48-hour fermented dough and source our ingredients directly from Naples. Our menu rotates seasonally and features both classic and creative toppings.",
        instagram: "@therollingdough",
        facebook: "TheRollingDoughLondon",
        websiteUrl: "https://www.therollingdough.co.uk",
        foodSpecialization: "Neapolitan Wood-Fired Pizza",
        dietaryOptions: ["vegetarian", "vegan options", "gluten-free base available"],
        stallSize: "large",
        powerRequirements: "1000-2000w",
        waterRequired: true,
        gasUsage: true,
        vehicleDimensions: "Mercedes Sprinter LWB - 7m x 2.5m",
        experience: "5+ years trading at London markets. Previously at Borough Market, KERB, and Street Feast.",
        tradingDates: "Available all weekdays and weekends",
        qualityStandards: ["Organic flour supplier", "Italian DOP ingredients", "Zero single-use plastics"],
        primaryTag: "food",
        subTags: JSON.stringify(["pizza", "italian", "wood-fired"]),
        inviteStatus: "accepted",
        notes: "Flagship trader. Always draws a queue. Preferred placement near main footfall area.",
      },
      {
        id: trader2Id,
        businessName: "Green Goddess Juices",
        contactName: "Amara Osei",
        email: "amara@greengoddessjuices.com",
        phone: "07845 678901",
        contactNames: ["Amara Osei", "James Osei"],
        emails: ["amara@greengoddessjuices.com", "james@greengoddessjuices.com"],
        phones: ["07845 678901", "07700 334455"],
        category: "food",
        status: "active",
        markets: ["Euston Market", "Camden Sunday Market"],
        description: "Cold-pressed juices, smoothie bowls and wellness shots made fresh on-site. All our produce is organic and locally sourced where possible. We specialise in functional blends targeting immunity, energy and gut health.",
        instagram: "@greengoddess_ldn",
        facebook: "GreenGoddessJuicesLDN",
        websiteUrl: "https://www.greengoddessjuices.com",
        foodSpecialization: "Cold-Pressed Juices & Smoothie Bowls",
        dietaryOptions: ["vegan", "gluten-free", "dairy-free", "raw"],
        stallSize: "medium",
        powerRequirements: "500-1000w",
        waterRequired: true,
        gasUsage: false,
        vehicleDimensions: "VW Transporter T6 - 5.3m x 2m",
        experience: "3 years trading. Started at local farmers markets, now regular at multiple London venues.",
        tradingDates: "Weekends and Wednesday/Thursday",
        qualityStandards: ["100% organic produce", "Compostable cups and straws", "Soil Association certified"],
        primaryTag: "food",
        subTags: JSON.stringify(["juices", "smoothies", "health food", "vegan"]),
        inviteStatus: "accepted",
        notes: "Reliable trader with great presentation. Complements food traders well.",
      },
      {
        id: trader3Id,
        businessName: "Smoke & Flame BBQ",
        contactName: "Darren Hughes",
        email: "darren@smokeandflamebbq.co.uk",
        phone: "07956 234567",
        contactNames: ["Darren Hughes"],
        emails: ["darren@smokeandflamebbq.co.uk"],
        phones: ["07956 234567"],
        category: "food",
        status: "active",
        markets: ["Euston Market"],
        description: "Low and slow American-style BBQ. 14-hour smoked brisket, pulled pork, and ribs. Our custom-built offset smoker produces authentic Texas-style BBQ right here in London. Homemade sauces and sides.",
        instagram: "@smokeflamebbq",
        facebook: "SmokeAndFlameBBQ",
        foodSpecialization: "American BBQ & Smoked Meats",
        dietaryOptions: ["gluten-free options"],
        stallSize: "extra-large",
        powerRequirements: "500-1000w",
        waterRequired: true,
        gasUsage: true,
        vehicleDimensions: "Iveco Daily + trailer smoker - 9m x 3m total",
        experience: "2 years at markets. Previously ran pop-ups and supper clubs for 3 years.",
        tradingDates: "Weekends only",
        qualityStandards: ["Free-range meat supplier", "Homemade sauces, no preservatives"],
        primaryTag: "food",
        subTags: JSON.stringify(["bbq", "american", "smoked meats"]),
        inviteStatus: "accepted",
        notes: "Large setup - needs end pitch with extra space for smoker trailer. Popular but needs reminding about cleanup.",
      },
    ]).onConflictDoNothing();

    console.log("4. Creating compliance documents...");
    await db.insert(complianceDocuments).values([
      {
        traderId: trader1Id,
        documentType: "insurance",
        fileName: "Rolling_Dough_PLI_2026.pdf",
        fileUrl: "/objects/demo/rolling-dough-pli.pdf",
        expiryDate: "2026-09-15",
        status: "approved",
        reviewNotes: "Verified. £10M cover, comprehensive policy.",
        reviewedAt: new Date("2026-01-10"),
        aiExtractionStatus: "completed",
        confirmedByTrader: true,
        confirmedAt: new Date("2026-01-08"),
        coverageAmount: "£10,000,000",
        insurerName: "Hiscox Insurance",
        policyNumber: "HX-2026-PLI-44821",
        insuredPartyName: "Benedetti Street Food Ltd",
        issueDate: "2025-09-15",
        extractedBusinessName: "Benedetti Street Food Ltd",
      },
      {
        traderId: trader1Id,
        documentType: "food_hygiene_certificate",
        fileName: "Rolling_Dough_FHC_Level4.pdf",
        fileUrl: "/objects/demo/rolling-dough-fhc.pdf",
        expiryDate: "2027-06-20",
        status: "approved",
        reviewNotes: "Level 4 - excellent standard.",
        reviewedAt: new Date("2026-01-10"),
        aiExtractionStatus: "completed",
        confirmedByTrader: true,
        confirmedAt: new Date("2026-01-08"),
        certificateNumber: "FHC-L4-2024-8821",
        issuingAuthority: "Chartered Institute of Environmental Health",
        hygieneRating: "5",
        issueDate: "2024-06-20",
        extractedBusinessName: "Marco Benedetti",
      },
      {
        traderId: trader1Id,
        documentType: "gas_safety_certificate",
        fileName: "Rolling_Dough_Gas_Safety_2026.pdf",
        fileUrl: "/objects/demo/rolling-dough-gas.pdf",
        expiryDate: "2026-07-01",
        status: "approved",
        reviewNotes: "Annual inspection passed. All appliances compliant.",
        reviewedAt: new Date("2026-01-12"),
        aiExtractionStatus: "completed",
        confirmedByTrader: true,
        confirmedAt: new Date("2026-01-09"),
        certificateNumber: "GAS-2025-LDN-5542",
        issuingAuthority: "Gas Safe Register",
        engineerName: "Peter Whitfield (Reg: 512883)",
        issueDate: "2025-07-01",
        extractedBusinessName: "Benedetti Street Food Ltd",
      },
      {
        traderId: trader1Id,
        documentType: "risk_assessment",
        fileName: "Rolling_Dough_Risk_Assessment_2026.pdf",
        fileUrl: "/objects/demo/rolling-dough-risk.pdf",
        expiryDate: "2026-12-31",
        status: "approved",
        reviewNotes: "Comprehensive risk assessment covering fire, gas, and food safety.",
        reviewedAt: new Date("2026-01-12"),
        aiExtractionStatus: "completed",
        confirmedByTrader: true,
        confirmedAt: new Date("2026-01-09"),
        issueDate: "2026-01-05",
        extractedBusinessName: "Benedetti Street Food Ltd",
      },

      {
        traderId: trader2Id,
        documentType: "insurance",
        fileName: "Green_Goddess_PLI_2026.pdf",
        fileUrl: "/objects/demo/green-goddess-pli.pdf",
        expiryDate: "2026-08-30",
        status: "approved",
        reviewNotes: "Verified. Good coverage level.",
        reviewedAt: new Date("2026-01-15"),
        aiExtractionStatus: "completed",
        confirmedByTrader: true,
        confirmedAt: new Date("2026-01-14"),
        coverageAmount: "£5,000,000",
        insurerName: "Simply Business",
        policyNumber: "SB-PL-2025-77432",
        insuredPartyName: "Green Goddess Juices Ltd",
        issueDate: "2025-08-30",
        extractedBusinessName: "Green Goddess Juices Ltd",
      },
      {
        traderId: trader2Id,
        documentType: "food_hygiene_certificate",
        fileName: "Green_Goddess_FHC_Level3.pdf",
        fileUrl: "/objects/demo/green-goddess-fhc.pdf",
        expiryDate: "2027-03-10",
        status: "approved",
        reviewNotes: "Level 3 certificate. Valid.",
        reviewedAt: new Date("2026-01-15"),
        aiExtractionStatus: "completed",
        confirmedByTrader: true,
        confirmedAt: new Date("2026-01-14"),
        certificateNumber: "FHC-L3-2024-3291",
        issuingAuthority: "Highfield Qualifications",
        hygieneRating: "5",
        issueDate: "2024-03-10",
        extractedBusinessName: "Amara Osei",
      },
      {
        traderId: trader2Id,
        documentType: "risk_assessment",
        fileName: "Green_Goddess_Risk_Assessment.pdf",
        fileUrl: "/objects/demo/green-goddess-risk.pdf",
        expiryDate: "2026-04-01",
        status: "approved",
        reviewNotes: "Reviewed and approved. Covers electrical equipment and allergens.",
        reviewedAt: new Date("2026-01-16"),
        aiExtractionStatus: "completed",
        confirmedByTrader: true,
        confirmedAt: new Date("2026-01-14"),
        issueDate: "2025-04-01",
        extractedBusinessName: "Green Goddess Juices Ltd",
      },

      {
        traderId: trader3Id,
        documentType: "insurance",
        fileName: "Smoke_Flame_PLI_2026.pdf",
        fileUrl: "/objects/demo/smoke-flame-pli.pdf",
        expiryDate: "2026-11-20",
        status: "approved",
        reviewNotes: "Verified. Good policy with fire and smoke coverage.",
        reviewedAt: new Date("2026-02-01"),
        aiExtractionStatus: "completed",
        confirmedByTrader: true,
        confirmedAt: new Date("2026-01-30"),
        coverageAmount: "£10,000,000",
        insurerName: "Aviva",
        policyNumber: "AV-PLI-2025-99102",
        insuredPartyName: "Smoke & Flame BBQ Ltd",
        issueDate: "2025-11-20",
        extractedBusinessName: "Smoke & Flame BBQ Ltd",
      },
      {
        traderId: trader3Id,
        documentType: "food_hygiene_certificate",
        fileName: "Smoke_Flame_FHC_Level3.pdf",
        fileUrl: "/objects/demo/smoke-flame-fhc.pdf",
        expiryDate: "2026-03-15",
        status: "pending",
        aiExtractionStatus: "completed",
        confirmedByTrader: true,
        confirmedAt: new Date("2026-02-20"),
        certificateNumber: "FHC-L3-2023-7710",
        issuingAuthority: "Highfield Qualifications",
        hygieneRating: "4",
        issueDate: "2023-03-15",
        extractedBusinessName: "Darren Hughes",
      },
      {
        traderId: trader3Id,
        documentType: "gas_safety_certificate",
        fileName: "Smoke_Flame_Gas_Safety.pdf",
        fileUrl: "/objects/demo/smoke-flame-gas.pdf",
        expiryDate: "2026-06-10",
        status: "approved",
        reviewNotes: "Passed. Smoker unit and gas burners all inspected.",
        reviewedAt: new Date("2026-02-02"),
        aiExtractionStatus: "completed",
        confirmedByTrader: true,
        confirmedAt: new Date("2026-01-30"),
        certificateNumber: "GAS-2025-LDN-8891",
        issuingAuthority: "Gas Safe Register",
        engineerName: "Mike Townsend (Reg: 487221)",
        issueDate: "2025-06-10",
        extractedBusinessName: "Smoke & Flame BBQ Ltd",
      },
      {
        traderId: trader3Id,
        documentType: "risk_assessment",
        fileName: "Smoke_Flame_Risk_Assessment.pdf",
        fileUrl: "/objects/demo/smoke-flame-risk.pdf",
        expiryDate: "2026-12-31",
        status: "pending",
        aiExtractionStatus: "completed",
        confirmedByTrader: false,
        issueDate: "2026-01-25",
        extractedBusinessName: "Smoke & Flame BBQ Ltd",
      },
    ]).onConflictDoNothing();

    console.log("5. Creating market invitations...");
    await db.insert(traderMarketInvitations).values([
      {
        traderId: trader1Id,
        marketId: mkt1Id,
        status: "accepted",
        stallNumber: "A3",
        respondedAt: new Date("2026-01-20"),
        productsToSell: "Margherita, Marinara, Nduja, Burrata & Honey, seasonal special",
        arrivalTime: "09:30",
        staffCount: 3,
        specialRequests: "Need pitch near power outlet for wood-fired oven fan",
        detailsSubmittedAt: new Date("2026-01-20"),
      },
      {
        traderId: trader1Id,
        marketId: mkt2Id,
        status: "accepted",
        stallNumber: "A3",
        respondedAt: new Date("2026-02-02"),
        productsToSell: "Full pizza menu plus new truffle mushroom special",
        arrivalTime: "09:30",
        staffCount: 3,
        detailsSubmittedAt: new Date("2026-02-02"),
      },
      {
        traderId: trader1Id,
        marketId: mkt3Id,
        status: "accepted",
        stallNumber: "A3",
        respondedAt: new Date("2026-02-16"),
        productsToSell: "Full pizza menu",
        arrivalTime: "09:30",
        staffCount: 2,
        detailsSubmittedAt: new Date("2026-02-16"),
      },
      {
        traderId: trader1Id,
        marketId: mkt4Id,
        status: "accepted",
        stallNumber: "Unit 5",
        respondedAt: new Date("2026-01-12"),
        productsToSell: "Premium pizza menu with wine pairing suggestions",
        arrivalTime: "15:00",
        staffCount: 4,
        specialRequests: "Would like adjacent unit for expanded seating if possible",
        detailsSubmittedAt: new Date("2026-01-12"),
      },
      {
        traderId: trader1Id,
        marketId: mkt7Id,
        status: "accepted",
        stallNumber: "B7",
        respondedAt: new Date("2026-02-25"),
        productsToSell: "Full menu plus kids pizza making workshop",
        arrivalTime: "08:30",
        staffCount: 4,
        detailsSubmittedAt: new Date("2026-02-25"),
      },
      {
        traderId: trader1Id,
        marketId: mkt8Id,
        status: "accepted",
        stallNumber: "A3",
        respondedAt: new Date("2026-02-28"),
        productsToSell: "Spring menu launch",
        arrivalTime: "09:30",
        staffCount: 3,
        detailsSubmittedAt: new Date("2026-02-28"),
      },

      {
        traderId: trader2Id,
        marketId: mkt1Id,
        status: "accepted",
        stallNumber: "B1",
        respondedAt: new Date("2026-01-20"),
        productsToSell: "Green juices, berry smoothies, immunity shots, acai bowls",
        arrivalTime: "09:45",
        staffCount: 2,
        detailsSubmittedAt: new Date("2026-01-20"),
      },
      {
        traderId: trader2Id,
        marketId: mkt2Id,
        status: "accepted",
        stallNumber: "B1",
        respondedAt: new Date("2026-02-03"),
        productsToSell: "Full juice menu plus new turmeric latte",
        arrivalTime: "09:45",
        staffCount: 2,
        detailsSubmittedAt: new Date("2026-02-03"),
      },
      {
        traderId: trader2Id,
        marketId: mkt3Id,
        status: "declined",
        respondedAt: new Date("2026-02-17"),
      },
      {
        traderId: trader2Id,
        marketId: mkt6Id,
        status: "accepted",
        stallNumber: "C12",
        respondedAt: new Date("2026-01-27"),
        productsToSell: "Full juice and smoothie bowl menu",
        arrivalTime: "08:30",
        staffCount: 2,
        specialRequests: "Prefer shaded spot if available - fruit spoils in direct sun",
        detailsSubmittedAt: new Date("2026-01-27"),
      },
      {
        traderId: trader2Id,
        marketId: mkt7Id,
        status: "accepted",
        stallNumber: "C12",
        respondedAt: new Date("2026-02-26"),
        productsToSell: "Spring detox menu launch",
        arrivalTime: "08:30",
        staffCount: 2,
        detailsSubmittedAt: new Date("2026-02-26"),
      },
      {
        traderId: trader2Id,
        marketId: mkt8Id,
        status: "pending",
      },

      {
        traderId: trader3Id,
        marketId: mkt2Id,
        status: "accepted",
        stallNumber: "D1",
        respondedAt: new Date("2026-02-03"),
        productsToSell: "Brisket, pulled pork, ribs, mac & cheese, coleslaw",
        arrivalTime: "08:00",
        staffCount: 3,
        specialRequests: "Need end pitch for smoker trailer. Extra space essential.",
        detailsSubmittedAt: new Date("2026-02-03"),
      },
      {
        traderId: trader3Id,
        marketId: mkt3Id,
        status: "accepted",
        stallNumber: "D1",
        respondedAt: new Date("2026-02-17"),
        productsToSell: "Full BBQ menu",
        arrivalTime: "08:00",
        staffCount: 3,
        detailsSubmittedAt: new Date("2026-02-17"),
      },
      {
        traderId: trader3Id,
        marketId: mkt8Id,
        status: "accepted",
        stallNumber: "D1",
        respondedAt: new Date("2026-03-01"),
        productsToSell: "BBQ menu with new smoked chicken wings",
        arrivalTime: "08:00",
        staffCount: 3,
        specialRequests: "End pitch for smoker",
        detailsSubmittedAt: new Date("2026-03-01"),
      },
    ]).onConflictDoNothing();

    console.log("6. Creating check-ins...");
    await db.insert(traderCheckIns).values([
      {
        marketId: mkt1Id,
        traderId: trader1Id,
        stallNumber: "A3",
        checkedInAt: new Date("2026-01-25T09:25:00"),
        status: "checked-in",
        notes: "Arrived on time. Setup completed quickly.",
      },
      {
        marketId: mkt2Id,
        traderId: trader1Id,
        stallNumber: "A3",
        checkedInAt: new Date("2026-02-08T09:20:00"),
        status: "checked-in",
        notes: "Early arrival as usual.",
      },
      {
        marketId: mkt3Id,
        traderId: trader1Id,
        stallNumber: "A3",
        checkedInAt: new Date("2026-02-22T09:35:00"),
        status: "checked-in",
      },
      {
        marketId: mkt4Id,
        traderId: trader1Id,
        stallNumber: "Unit 5",
        checkedInAt: new Date("2026-01-18T14:50:00"),
        status: "checked-in",
        notes: "Brought extra staff for evening service.",
      },

      {
        marketId: mkt1Id,
        traderId: trader2Id,
        stallNumber: "B1",
        checkedInAt: new Date("2026-01-25T09:40:00"),
        status: "checked-in",
      },
      {
        marketId: mkt2Id,
        traderId: trader2Id,
        stallNumber: "B1",
        checkedInAt: new Date("2026-02-08T09:50:00"),
        status: "checked-in",
      },
      {
        marketId: mkt6Id,
        traderId: trader2Id,
        stallNumber: "C12",
        checkedInAt: new Date("2026-02-02T08:45:00"),
        status: "checked-in",
        notes: "Great setup today, new branded backdrop.",
      },

      {
        marketId: mkt2Id,
        traderId: trader3Id,
        stallNumber: "D1",
        checkedInAt: new Date("2026-02-08T08:15:00"),
        status: "checked-in",
        notes: "Smoker already running when checked in.",
      },
      {
        marketId: mkt3Id,
        traderId: trader3Id,
        stallNumber: "D1",
        checkedInAt: new Date("2026-02-22T10:45:00"),
        status: "late",
        notes: "Arrived 45 mins after market open. Traffic issues reported.",
      },
    ]).onConflictDoNothing();

    console.log("7. Creating scorecard feedback...");
    await db.insert(scorecardFeedback).values([
      {
        traderId: trader1Id,
        marketId: mkt1Id,
        submittedBy: "Dave Collins",
        submitterRole: "market_manager",
        attitudeRating: 5,
        presentationRating: 5,
        rulesRating: 5,
        overallQualityRating: 5,
        produceRating: 5,
        comment: "Marco and team are always professional. Stall looks fantastic, great customer engagement. Queue management is impressive.",
      },
      {
        traderId: trader1Id,
        marketId: mkt2Id,
        submittedBy: "Sarah Mitchell",
        submitterRole: "organiser",
        attitudeRating: 5,
        presentationRating: 5,
        rulesRating: 4,
        overallQualityRating: 5,
        produceRating: 5,
        comment: "Excellent as always. Minor note: signage slightly encroached on neighbouring pitch. Mentioned to Marco who adjusted immediately.",
      },
      {
        traderId: trader1Id,
        marketId: mkt4Id,
        submittedBy: "Priya Sharma",
        submitterRole: "market_manager",
        attitudeRating: 5,
        presentationRating: 5,
        rulesRating: 5,
        overallQualityRating: 4,
        produceRating: 5,
        comment: "Outstanding evening service. Several customers specifically mentioned The Rolling Dough as a reason for visiting.",
      },

      {
        traderId: trader2Id,
        marketId: mkt1Id,
        submittedBy: "Dave Collins",
        submitterRole: "market_manager",
        attitudeRating: 5,
        presentationRating: 4,
        rulesRating: 5,
        overallQualityRating: 4,
        produceRating: 4,
        comment: "Amara is a pleasure to work with. Stall was clean and well-organised. Suggested improving signage visibility from a distance.",
      },
      {
        traderId: trader2Id,
        marketId: mkt2Id,
        submittedBy: "Dave Collins",
        submitterRole: "market_manager",
        attitudeRating: 4,
        presentationRating: 5,
        rulesRating: 5,
        overallQualityRating: 5,
        produceRating: 5,
        comment: "New signage looks great - much more visible now. Good improvement. Steady trade throughout the day.",
      },
      {
        traderId: trader2Id,
        marketId: mkt6Id,
        submittedBy: "Tom Baker",
        submitterRole: "market_manager",
        attitudeRating: 5,
        presentationRating: 5,
        rulesRating: 5,
        overallQualityRating: 5,
        produceRating: 4,
        comment: "Fantastic setup at Camden. New branded backdrop really stands out. Excellent customer interaction and upselling.",
      },

      {
        traderId: trader3Id,
        marketId: mkt2Id,
        submittedBy: "Dave Collins",
        submitterRole: "market_manager",
        attitudeRating: 4,
        presentationRating: 3,
        rulesRating: 3,
        overallQualityRating: 3,
        produceRating: 4,
        comment: "Food quality is excellent and customers love it. However, cleanup at end of day was not up to standard - grease marks left on pitch. Spoke to Darren about this.",
      },
      {
        traderId: trader3Id,
        marketId: mkt3Id,
        submittedBy: "Dave Collins",
        submitterRole: "market_manager",
        attitudeRating: 3,
        presentationRating: 3,
        rulesRating: 2,
        overallQualityRating: 2,
        produceRating: 3,
        comment: "Arrived late (10:45am). Smoker blocked part of the walkway initially until repositioned. End of day cleanup better than last time but still room for improvement. Need to have a conversation about standards.",
      },
    ]).onConflictDoNothing();

    console.log("8. Creating scorecard notes...");
    await db.insert(scorecardNotes).values([
      {
        traderId: trader1Id,
        authorName: "Sarah Mitchell",
        noteType: "positive",
        content: "Consistently our top-performing trader. Customer feedback is always excellent. Marco has offered to mentor newer traders - great community spirit.",
      },
      {
        traderId: trader1Id,
        authorName: "Dave Collins",
        noteType: "general",
        content: "Recommending The Rolling Dough for the Kings Cross evening events. Their quality and professionalism would suit the premium venue perfectly.",
      },

      {
        traderId: trader2Id,
        authorName: "Dave Collins",
        noteType: "positive",
        content: "Really improved her stall presentation after feedback. New branding looks professional. Complements the food traders well as a drinks option.",
      },
      {
        traderId: trader2Id,
        authorName: "Sarah Mitchell",
        noteType: "general",
        content: "Amara asked about expanding to a second pitch for a smoothie bowl station. Worth considering for Camden where we have more space.",
      },

      {
        traderId: trader3Id,
        authorName: "Dave Collins",
        noteType: "warning",
        content: "Punctuality needs improvement - was late on 22nd Feb. Also raised cleanup concerns twice now. Food is great and customers love it, but operational standards need to come up. Have scheduled a call to discuss.",
      },
      {
        traderId: trader3Id,
        authorName: "Sarah Mitchell",
        noteType: "general",
        content: "Darren's food hygiene certificate expires on 15th March. Reminded him to renew. Risk assessment still pending review - need to chase.",
      },
    ]).onConflictDoNothing();

    console.log("9. Creating trader notes...");
    await db.insert(traderNotes).values([
      {
        traderId: trader1Id,
        authorName: "Sarah Mitchell",
        authorRole: "organiser",
        content: "Onboarded Jan 2024. Marco came highly recommended from Borough Market. Has been reliable from day one. Upgraded to large pitch in March 2024 to accommodate growing demand.",
      },
      {
        traderId: trader1Id,
        authorName: "Sarah Mitchell",
        authorRole: "organiser",
        content: "Discussed premium placement fee for Kings Cross evening events. Marco is happy to pay the premium rate. Invoice sent for Q1 2026.",
      },
      {
        traderId: trader1Id,
        authorName: "Dave Collins",
        authorRole: "market_manager",
        content: "Marco mentioned interest in doing a pizza-making workshop at Camden Sunday Market. Could be a great draw for families. Will discuss with Sarah.",
      },

      {
        traderId: trader2Id,
        authorName: "Sarah Mitchell",
        authorRole: "organiser",
        content: "Joined in April 2025 after applying through the website. Started at Euston, now also trading at Camden. Very responsive to feedback and eager to grow.",
      },
      {
        traderId: trader2Id,
        authorName: "Dave Collins",
        authorRole: "market_manager",
        content: "Amara invested in new branded equipment and signage after our feedback. Really professional approach. Her wellness shots are becoming popular with the lunchtime crowd.",
      },

      {
        traderId: trader3Id,
        authorName: "Sarah Mitchell",
        authorRole: "organiser",
        content: "Onboarded Dec 2025. Great product but operational standards need work. Large setup requires careful pitch planning - must always have end pitch.",
      },
      {
        traderId: trader3Id,
        authorName: "Dave Collins",
        authorRole: "market_manager",
        content: "Had a call with Darren about punctuality and cleanup standards on 25th Feb. He was receptive and apologised for the issues. Will monitor over next few markets. Agreed on a written improvement plan.",
      },
      {
        traderId: trader3Id,
        authorName: "Sarah Mitchell",
        authorRole: "organiser",
        content: "Despite operational issues, Darren's BBQ is extremely popular. Received 12 positive customer comments on social media from the Feb 8th market alone. Worth investing time to get him up to standard.",
      },
    ]).onConflictDoNothing();

    console.log("10. Creating activity logs...");
    await db.insert(activityLogs).values([
      {
        actionType: "trader_created",
        description: "New trader 'The Rolling Dough' was added to the system",
        actorType: "organiser",
        actorName: "Sarah Mitchell",
        targetType: "trader",
        targetId: trader1Id,
        targetName: "The Rolling Dough",
      },
      {
        actionType: "document_approved",
        description: "Insurance document approved for The Rolling Dough",
        actorType: "organiser",
        actorName: "Sarah Mitchell",
        targetType: "document",
        targetId: trader1Id,
        targetName: "The Rolling Dough - PLI",
      },
      {
        actionType: "trader_created",
        description: "New trader 'Green Goddess Juices' was added to the system",
        actorType: "organiser",
        actorName: "Sarah Mitchell",
        targetType: "trader",
        targetId: trader2Id,
        targetName: "Green Goddess Juices",
      },
      {
        actionType: "trader_created",
        description: "New trader 'Smoke & Flame BBQ' was added to the system",
        actorType: "organiser",
        actorName: "Sarah Mitchell",
        targetType: "trader",
        targetId: trader3Id,
        targetName: "Smoke & Flame BBQ",
      },
      {
        actionType: "trader_check_in",
        description: "Smoke & Flame BBQ checked in late at Euston Market - 22nd Feb",
        actorType: "market_manager",
        actorName: "Dave Collins",
        targetType: "trader",
        targetId: trader3Id,
        targetName: "Smoke & Flame BBQ",
      },
    ]).onConflictDoNothing();

    console.log("\n========================================");
    console.log("  DEMO DATA SEEDED SUCCESSFULLY");
    console.log("========================================\n");
    console.log("3 TRADERS CREATED:");
    console.log("─────────────────────────────────────────");
    console.log("");
    console.log("1. THE ROLLING DOUGH");
    console.log("   Contact: Marco Benedetti");
    console.log("   Email:   marco@therollingdough.co.uk");
    console.log("   Phone:   07912 456789");
    console.log("   Status:  Active");
    console.log("   Category: Neapolitan Wood-Fired Pizza");
    console.log("   Markets: Euston, Kings Cross, Camden");
    console.log("   Docs:    4 (all approved)");
    console.log("   Scores:  Excellent (avg 4.9/5)");
    console.log("");
    console.log("2. GREEN GODDESS JUICES");
    console.log("   Contact: Amara Osei");
    console.log("   Email:   amara@greengoddessjuices.com");
    console.log("   Phone:   07845 678901");
    console.log("   Status:  Active");
    console.log("   Category: Cold-Pressed Juices & Smoothie Bowls");
    console.log("   Markets: Euston, Camden");
    console.log("   Docs:    3 (all approved)");
    console.log("   Scores:  Good (avg 4.7/5)");
    console.log("");
    console.log("3. SMOKE & FLAME BBQ");
    console.log("   Contact: Darren Hughes");
    console.log("   Email:   darren@smokeandflamebbq.co.uk");
    console.log("   Phone:   07956 234567");
    console.log("   Status:  Active");
    console.log("   Category: American BBQ & Smoked Meats");
    console.log("   Markets: Euston");
    console.log("   Docs:    4 (2 approved, 2 pending)");
    console.log("   Scores:  Mixed (avg 3.0/5 - improvement plan in place)");
    console.log("");
    console.log("─────────────────────────────────────────");
    console.log("MARKET CATEGORIES: Euston Market, Kings Cross Food Hall, Camden Sunday Market");
    console.log("MARKETS: 6 completed + 2 upcoming");
    console.log("─────────────────────────────────────────");
    console.log("");
    console.log("View traders at: /organiser/traders");
    console.log("View scorecards at: /organiser/scorecards");
    console.log("========================================\n");

  } catch (error) {
    console.error("Error seeding database:", error);
    throw error;
  } finally {
    process.exit(0);
  }
}

seed();
