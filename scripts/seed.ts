import "dotenv/config";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { eq, inArray } from "drizzle-orm";
import { DateTime } from "luxon";
import { db, schema } from "../src/db";

const SEED_BUSINESSES = [
  {
    name: "Lone Star Comfort HVAC",
    slug: "lone-star-comfort-hvac",
    city: "Austin",
    state: "TX",
    zip: "78701",
    address: "405 Congress Ave",
    lat: 30.2672,
    lng: -97.7431,
    timezone: "America/Chicago",
    is24x7: true,
    ratingAvg: 4.9,
    services: ["AC Repair", "Heating", "Installation", "Maintenance", "24/7 Emergency"],
    zips: ["78701", "78702", "78703", "78704", "78705"],
  },
  {
    name: "Barton Springs Air & Heat",
    slug: "barton-springs-air-heat",
    city: "Austin",
    state: "TX",
    zip: "78704",
    address: "1820 S Lamar Blvd",
    lat: 30.2512,
    lng: -97.7642,
    timezone: "America/Chicago",
    is24x7: false,
    ratingAvg: 4.8,
    services: ["AC Repair", "Maintenance", "Heat Pump", "Thermostat"],
    zips: ["78704", "78745", "78748", "78701"],
  },
  {
    name: "Big D Climate Pros",
    slug: "big-d-climate-pros",
    city: "Dallas",
    state: "TX",
    zip: "75201",
    address: "1900 Ross Ave",
    lat: 32.7831,
    lng: -96.7982,
    timezone: "America/Chicago",
    is24x7: true,
    ratingAvg: 4.9,
    services: ["AC Repair", "Heating", "24/7 Emergency", "Duct Cleaning"],
    zips: ["75201", "75202", "75204", "75205", "75206"],
  },
  {
    name: "North Texas Cooling & Furnace",
    slug: "north-texas-cooling-furnace",
    city: "Dallas",
    state: "TX",
    zip: "75219",
    address: "3500 Oak Lawn Ave",
    lat: 32.8104,
    lng: -96.8091,
    timezone: "America/Chicago",
    is24x7: false,
    ratingAvg: 4.7,
    services: ["AC Repair", "Installation", "Maintenance"],
    zips: ["75219", "75209", "75225", "75205"],
  },
  {
    name: "Bayou City HVAC Experts",
    slug: "bayou-city-hvac-experts",
    city: "Houston",
    state: "TX",
    zip: "77002",
    address: "1001 Fannin St",
    lat: 29.7565,
    lng: -95.3657,
    timezone: "America/Chicago",
    is24x7: true,
    ratingAvg: 4.8,
    services: ["AC Repair", "24/7 Emergency", "Installation", "Duct Cleaning"],
    zips: ["77002", "77003", "77004", "77006", "77007"],
  },
  {
    name: "Gulf Coast Air Solutions",
    slug: "gulf-coast-air-solutions",
    city: "Houston",
    state: "TX",
    zip: "77024",
    address: "9525 Katy Fwy",
    lat: 29.7844,
    lng: -95.5245,
    timezone: "America/Chicago",
    is24x7: false,
    ratingAvg: 4.6,
    services: ["AC Repair", "Maintenance", "Heat Pump", "Thermostat"],
    zips: ["77024", "77055", "77079", "77043"],
  },
  {
    name: "Sonoran Breeze HVAC",
    slug: "sonoran-breeze-hvac",
    city: "Phoenix",
    state: "AZ",
    zip: "85004",
    address: "201 E Washington St",
    lat: 33.4484,
    lng: -112.074,
    timezone: "America/Phoenix",
    is24x7: true,
    ratingAvg: 4.9,
    services: ["AC Repair", "24/7 Emergency", "Installation", "Maintenance"],
    zips: ["85004", "85003", "85006", "85008", "85012"],
  },
  {
    name: "Camelback Cooling Co.",
    slug: "camelback-cooling-co",
    city: "Phoenix",
    state: "AZ",
    zip: "85016",
    address: "4420 N Camelback Rd",
    lat: 33.5091,
    lng: -112.0252,
    timezone: "America/Phoenix",
    is24x7: false,
    ratingAvg: 4.7,
    services: ["AC Repair", "Heat Pump", "Thermostat", "Maintenance"],
    zips: ["85016", "85018", "85014", "85251"],
  },
  {
    name: "Peachtree Mechanical",
    slug: "peachtree-mechanical",
    city: "Atlanta",
    state: "GA",
    zip: "30303",
    address: "191 Peachtree St NE",
    lat: 33.759,
    lng: -84.3877,
    timezone: "America/New_York",
    is24x7: true,
    ratingAvg: 4.8,
    services: ["AC Repair", "Heating", "24/7 Emergency", "Installation"],
    zips: ["30303", "30308", "30309", "30305", "30306"],
  },
  {
    name: "Midtown Atlanta Heating & Air",
    slug: "midtown-atlanta-heating-air",
    city: "Atlanta",
    state: "GA",
    zip: "30309",
    address: "1180 Peachtree St NE",
    lat: 33.7866,
    lng: -84.3834,
    timezone: "America/New_York",
    is24x7: false,
    ratingAvg: 4.7,
    services: ["Heating", "Maintenance", "Duct Cleaning", "Thermostat"],
    zips: ["30309", "30308", "30324", "30307"],
  },
  {
    name: "Mile High Climate Control",
    slug: "mile-high-climate-control",
    city: "Denver",
    state: "CO",
    zip: "80202",
    address: "1600 Broadway",
    lat: 39.742,
    lng: -104.9874,
    timezone: "America/Denver",
    is24x7: true,
    ratingAvg: 4.9,
    services: ["Heating", "AC Repair", "24/7 Emergency", "Heat Pump"],
    zips: ["80202", "80203", "80204", "80205", "80206"],
  },
  {
    name: "Front Range Furnace & AC",
    slug: "front-range-furnace-ac",
    city: "Denver",
    state: "CO",
    zip: "80211",
    address: "2900 W 32nd Ave",
    lat: 39.7622,
    lng: -105.0235,
    timezone: "America/Denver",
    is24x7: false,
    ratingAvg: 4.8,
    services: ["Heating", "Installation", "Maintenance", "Thermostat"],
    zips: ["80211", "80212", "80204", "80214"],
  },
  {
    name: "Biscayne Bay Air Conditioning",
    slug: "biscayne-bay-air-conditioning",
    city: "Miami",
    state: "FL",
    zip: "33131",
    address: "200 S Biscayne Blvd",
    lat: 25.7725,
    lng: -80.1873,
    timezone: "America/New_York",
    is24x7: true,
    ratingAvg: 4.8,
    services: ["AC Repair", "24/7 Emergency", "Installation", "Duct Cleaning"],
    zips: ["33131", "33130", "33129", "33132", "33137"],
  },
  {
    name: "Coral Gables Cooling Pros",
    slug: "coral-gables-cooling-pros",
    city: "Miami",
    state: "FL",
    zip: "33134",
    address: "2855 Le Jeune Rd",
    lat: 25.7445,
    lng: -80.2633,
    timezone: "America/New_York",
    is24x7: false,
    ratingAvg: 4.7,
    services: ["AC Repair", "Maintenance", "Heat Pump", "Thermostat"],
    zips: ["33134", "33146", "33133", "33143"],
  },
  {
    name: "Windy City Heating & Cooling",
    slug: "windy-city-heating-cooling",
    city: "Chicago",
    state: "IL",
    zip: "60601",
    address: "233 N Michigan Ave",
    lat: 41.8866,
    lng: -87.6242,
    timezone: "America/Chicago",
    is24x7: true,
    ratingAvg: 4.9,
    services: ["Heating", "AC Repair", "24/7 Emergency", "Installation"],
    zips: ["60601", "60602", "60603", "60611", "60654"],
  },
  {
    name: "Lincoln Park HVAC & Boiler",
    slug: "lincoln-park-hvac-boiler",
    city: "Chicago",
    state: "IL",
    zip: "60614",
    address: "2210 N Clark St",
    lat: 41.9225,
    lng: -87.6382,
    timezone: "America/Chicago",
    is24x7: false,
    ratingAvg: 4.8,
    services: ["Heating", "Maintenance", "Duct Cleaning", "Thermostat"],
    zips: ["60614", "60657", "60610", "60647"],
  },
  {
    name: "Alamo City Air & Heat",
    slug: "alamo-city-air-heat",
    city: "Austin",
    state: "TX",
    zip: "78759",
    address: "9800 Research Blvd",
    lat: 30.3886,
    lng: -97.7438,
    timezone: "America/Chicago",
    is24x7: false,
    ratingAvg: 4.6,
    services: ["AC Repair", "Installation", "Maintenance"],
    zips: ["78759", "78750", "78758", "78731"],
  },
  {
    name: "Sunbelt Thermal Solutions",
    slug: "sunbelt-thermal-solutions",
    city: "Dallas",
    state: "TX",
    zip: "75230",
    address: "11617 N Central Expy",
    lat: 32.9073,
    lng: -96.7681,
    timezone: "America/Chicago",
    is24x7: true,
    ratingAvg: 4.8,
    services: ["AC Repair", "Heating", "24/7 Emergency", "Heat Pump"],
    zips: ["75230", "75240", "75243", "75231"],
  },
];

const SAMPLE_REVIEWS = [
  {
    authorName: "Marcus Vance",
    rating: 5,
    comment:
      "Technician arrived right on time, diagnosed the capacitor issue in 15 minutes, and had our AC blowing cold again.",
  },
  {
    authorName: "Elena Rostova",
    rating: 5,
    comment:
      "Super easy AI booking and transparent pricing. Will definitely use them again for our fall furnace tune-up.",
  },
  {
    authorName: "David Chen",
    rating: 4,
    comment:
      "Very professional crew, clean work, and great communication from start to finish.",
  },
];

async function main() {
  console.log("Seeding HVACConnect database...");

  const passwordHash = await bcrypt.hash("DemoPass123!", 10);

  // 1. Upsert Admin
  const [adminUser] = await db
    .insert(schema.users)
    .values({
      email: "admin@hvacconnect.dev",
      passwordHash,
      name: "HVACConnect Admin",
      authProvider: "credentials",
      role: "admin",
    })
    .onConflictDoUpdate({
      target: schema.users.email,
      set: { role: "admin", passwordHash },
    })
    .returning();

  // 2. Upsert Demo Owner
  const [demoUser] = await db
    .insert(schema.users)
    .values({
      email: "demo@hvacconnect.dev",
      passwordHash,
      name: "Alex Mercer (Demo Owner)",
      authProvider: "credentials",
      role: "owner",
    })
    .onConflictDoUpdate({
      target: schema.users.email,
      set: { role: "owner", passwordHash },
    })
    .returning();

  // 3. Seed 18 approved businesses (first one belongs to demoUser)
  const seededSlugs = SEED_BUSINESSES.map((b) => b.slug);
  const existingBusinesses = await db
    .select({ id: schema.businesses.id, slug: schema.businesses.slug })
    .from(schema.businesses)
    .where(inArray(schema.businesses.slug, seededSlugs));

  if (existingBusinesses.length > 0) {
    await db
      .delete(schema.businesses)
      .where(
        inArray(
          schema.businesses.id,
          existingBusinesses.map((b) => b.id)
        )
      );
  }

  let demoBusinessId = "";

  for (let i = 0; i < SEED_BUSINESSES.length; i++) {
    const b = SEED_BUSINESSES[i];
    const ownerId = i === 0 ? demoUser.id : adminUser.id;

    const [createdBiz] = await db
      .insert(schema.businesses)
      .values({
        ownerId,
        name: b.name,
        slug: b.slug,
        description: `${b.name} provides licensed residential and commercial heating, cooling, and indoor air quality services across ${b.city}, ${b.state}.`,
        phone: `(512) 555-${String(1000 + i * 37).slice(0, 4)}`,
        email: i === 0 ? "demo@hvacconnect.dev" : `dispatch@${b.slug}.example.com`,
        address: b.address,
        city: b.city,
        state: b.state,
        zip: b.zip,
        lat: b.lat,
        lng: b.lng,
        serviceRadiusMiles: 30,
        services: b.services,
        is24x7: b.is24x7,
        timezone: b.timezone,
        status: "approved",
        onboardingCompleted: true,
        ratingAvg: b.ratingAvg,
      })
      .returning();

    if (i === 0) {
      demoBusinessId = createdBiz.id;
    }

    await db.insert(schema.serviceAreas).values(
      b.zips.map((zipCode) => ({
        businessId: createdBiz.id,
        zipCode,
      }))
    );

    // Mon-Sat availability (1..6)
    await db.insert(schema.availabilityRules).values(
      [1, 2, 3, 4, 5, 6].map((dow) => ({
        businessId: createdBiz.id,
        dayOfWeek: dow,
        startTime: "08:00",
        endTime: dow === 6 ? "14:00" : "18:00",
        slotMinutes: 120,
        maxParallelJobs: 2,
      }))
    );

    await db.insert(schema.reviews).values(
      SAMPLE_REVIEWS.map((rev) => ({
        businessId: createdBiz.id,
        authorName: rev.authorName,
        rating: rev.rating,
        comment: rev.comment,
      }))
    );
  }

  // 4. Seed Demo Owner CRM Data (10 leads, 8 bookings, 2 blocked times)
  const demoLeadsSeed = [
    {
      name: "Sarah Jenkins",
      phone: "(512) 555-0142",
      email: "sarah.jenkins@example.com",
      stage: "new",
      urgency: "emergency",
      serviceType: "24/7 Emergency",
      issueSummary: "AC stopped blowing cold air completely, house is 86°F.",
      systemType: "Central AC (Trane 3.5 Ton)",
      systemAge: "9 years",
    },
    {
      name: "Robert Miller",
      phone: "(512) 555-0188",
      email: "r.miller@example.com",
      stage: "new",
      urgency: "urgent",
      serviceType: "AC Repair",
      issueSummary: "Loud rattling noise from outdoor condenser unit.",
      systemType: "Split AC",
      systemAge: "6 years",
    },
    {
      name: "Patricia Gomez",
      phone: "(512) 555-0191",
      email: "pgomez@example.com",
      stage: "contacted",
      urgency: "routine",
      serviceType: "Maintenance",
      issueSummary: "Annual spring AC tune-up and filter check.",
      systemType: "Heat Pump",
      systemAge: "3 years",
    },
    {
      name: "James Wilson",
      phone: "(512) 555-0211",
      email: "jwilson@example.com",
      stage: "contacted",
      urgency: "urgent",
      serviceType: "Thermostat",
      issueSummary: "Smart thermostat keeps losing Wi-Fi and rebooting.",
      systemType: "Ecobee + Central AC",
      systemAge: "2 years",
    },
    {
      name: "Linda Martinez",
      phone: "(512) 555-0244",
      email: "linda.m@example.com",
      stage: "booked",
      urgency: "routine",
      serviceType: "AC Repair",
      issueSummary: "Weak airflow in upstairs bedrooms.",
      systemType: "Central AC",
      systemAge: "11 years",
    },
    {
      name: "Michael Brown",
      phone: "(512) 555-0277",
      email: "mbrown@example.com",
      stage: "booked",
      urgency: "emergency",
      serviceType: "Heating",
      issueSummary: "Furnace short-cycling and tripping breaker.",
      systemType: "Gas Furnace",
      systemAge: "14 years",
    },
    {
      name: "Barbara Davis",
      phone: "(512) 555-0312",
      email: "bdavis@example.com",
      stage: "booked",
      urgency: "routine",
      serviceType: "Installation",
      issueSummary: "Quote for replacing 16-year-old 4-ton unit.",
      systemType: "Central AC",
      systemAge: "16 years",
    },
    {
      name: "Christopher Lee",
      phone: "(512) 555-0345",
      email: "clee@example.com",
      stage: "completed",
      urgency: "routine",
      serviceType: "Maintenance",
      issueSummary: "Coil cleaning and refrigerant pressure check.",
      systemType: "Carrier Heat Pump",
      systemAge: "4 years",
    },
    {
      name: "Susan Taylor",
      phone: "(512) 555-0389",
      email: "staylor@example.com",
      stage: "completed",
      urgency: "urgent",
      serviceType: "AC Repair",
      issueSummary: "Replaced blown run capacitor and cleared drain line.",
      systemType: "Central AC",
      systemAge: "7 years",
    },
    {
      name: "Daniel Anderson",
      phone: "(512) 555-0402",
      email: "danderson@example.com",
      stage: "cancelled",
      urgency: "routine",
      serviceType: "Duct Cleaning",
      issueSummary: "Customer rescheduled for next month.",
      systemType: "Central Ductwork",
      systemAge: "10 years",
    },
  ];

  const createdLeadIds: string[] = [];
  for (const item of demoLeadsSeed) {
    const [cust] = await db
      .insert(schema.customers)
      .values({
        businessId: demoBusinessId,
        name: item.name,
        phone: item.phone,
        email: item.email,
        address: "123 Barton Creek Dr",
        zip: "78701",
      })
      .returning();

    const [lead] = await db
      .insert(schema.leads)
      .values({
        businessId: demoBusinessId,
        customerId: cust.id,
        stage: item.stage,
        urgency: item.urgency,
        serviceType: item.serviceType,
        issueSummary: item.issueSummary,
        systemType: item.systemType,
        systemAge: item.systemAge,
        source: "ai_chat",
      })
      .returning();

    createdLeadIds.push(lead.id);

    // Add a sample AI conversation for the first 3 leads
    if (createdLeadIds.length <= 3) {
      const [conv] = await db
        .insert(schema.conversations)
        .values({
          businessId: demoBusinessId,
          leadId: lead.id,
          sessionId: `seed-session-${lead.id}`,
          messageCount: 2,
        })
        .returning();

      await db.insert(schema.messages).values([
        {
          conversationId: conv.id,
          role: "user",
          content: `Hi, I need help with: ${item.issueSummary}`,
        },
        {
          conversationId: conv.id,
          role: "assistant",
          content: `I'd be happy to help you with ${item.serviceType} at Lone Star Comfort HVAC! Can you confirm your ZIP code so I can check our technicians' availability?`,
        },
      ]);
    }
  }

  // 8 bookings (3 past, 5 upcoming) in America/Chicago
  const baseNow = DateTime.now().setZone("America/Chicago").startOf("hour");
  const bookingOffsets = [
    { days: -5, hour: 10, status: "completed", leadIdx: 7 },
    { days: -3, hour: 14, status: "completed", leadIdx: 8 },
    { days: -1, hour: 9, status: "cancelled", leadIdx: 9 },
    { days: 0, hour: 15, status: "confirmed", leadIdx: 4 },
    { days: 1, hour: 10, status: "confirmed", leadIdx: 5 },
    { days: 2, hour: 12, status: "confirmed", leadIdx: 6 },
    { days: 3, hour: 14, status: "confirmed", leadIdx: 0 },
    { days: 4, hour: 10, status: "confirmed", leadIdx: 1 },
  ];

  for (const bo of bookingOffsets) {
    const start = baseNow
      .plus({ days: bo.days })
      .set({ hour: bo.hour, minute: 0, second: 0 });
    const end = start.plus({ hours: 2 });

    await db.insert(schema.bookings).values({
      businessId: demoBusinessId,
      leadId: createdLeadIds[bo.leadIdx],
      startAt: start.toUTC().toJSDate(),
      endAt: end.toUTC().toJSDate(),
      status: bo.status,
      confirmationToken: crypto.randomBytes(16).toString("hex"),
    });
  }

  // 2 blocked times
  const block1Start = baseNow.plus({ days: 1 }).set({ hour: 12, minute: 0 });
  const block2Start = baseNow.plus({ days: 3 }).set({ hour: 8, minute: 0 });
  await db.insert(schema.blockedTimes).values([
    {
      businessId: demoBusinessId,
      startAt: block1Start.toUTC().toJSDate(),
      endAt: block1Start.plus({ hours: 1 }).toUTC().toJSDate(),
      reason: "Team Safety Lunch",
    },
    {
      businessId: demoBusinessId,
      startAt: block2Start.toUTC().toJSDate(),
      endAt: block2Start.plus({ hours: 2 }).toUTC().toJSDate(),
      reason: "Fleet Van Maintenance",
    },
  ]);

  console.log("Seed completed successfully!");
  console.log("  Admin: admin@hvacconnect.dev / DemoPass123!");
  console.log("  Demo Owner: demo@hvacconnect.dev / DemoPass123!");
  console.log(`  Businesses seeded: ${SEED_BUSINESSES.length}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
