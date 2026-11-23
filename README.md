# HVACConnect — AI-Powered HVAC Marketplace & Automated Contractor CRM

**HVACConnect** is a full-stack two-sided marketplace and SaaS CRM built for HVAC contractors and homeowners across the United States[cite: 1]. Homeowners search local licensed pros by ZIP code or location, diagnose heating/cooling issues through a conversational **Gemini AI** assistant, and book appointments—while the platform automatically creates a new lead in the owner's CRM pipeline and updates their schedule calendar in real time[cite: 1, 2, 5].

---

# Key Features

# End-to-End Gemini AI Booking Automation
* **Conversational AI Diagnosis:** Powered by `@google/genai`, the AI assistant chats with homeowners to diagnose AC, furnace, or thermostat issues and assess urgency[cite: 2].
* **Automated Booking & Lead Creation:** Once a customer confirms a slot through AI, the system automatically inserts the booking as a new lead inside the contractor's **Owner Dashboard (Leads Pipeline)**[cite: 4].
* **Real-Time Calendar Auto-Update:** Confirmed AI appointments automatically populate and block slots on the owner's weekly/daily schedule calendar alongside manual bookings and blocked maintenance windows[cite: 5].
* **Instant Confirmations:** Sends automated email confirmations (`Resend`) and downloadable `.ics` calendar invites (`ics`) to customers[cite: 2].

# Homeowner Marketplace
* **ZIP & Geolocation Search:** Find vetted US HVAC contractors by ZIP code, city, or browser location[cite: 1, 2].
* **Service & Emergency Filtering:** Filter contractors by *AC Repair, Heating, Installation, Maintenance,* and *24/7 Emergency* availability[cite: 1, 3], with interactive map views (`Leaflet`).

# Contractor CRM & SaaS Dashboard
* **Dashboard Overview & Analytics:** Track new AI-generated leads, today's jobs, upcoming 7-day bookings, high-priority emergencies, and pipeline stage distribution (`Recharts`)[cite: 4].
* **Drag-and-Drop Leads Pipeline:** Kanban-style CRM board (`@dnd-kit`) to manage and move incoming AI leads across workflow stages[cite: 4].
* **Interactive Schedule & Availability:** View and manage daily/weekly schedules (`Nov 22 – Nov 28` week/day grid), add manual appointments, or block off time (e.g., fleet maintenance)[cite: 4, 5].
* **Business Profile & SaaS Billing:** Contractor onboarding, 14-day free trial management, and annual plan upgrades powered by `Stripe`[cite: 4].
* **One-Click Owner Demo:** Interactive demo mode allowing contractors to test the dashboard and calendar workflow before signing up[cite: 1].

---

# Tech Stack

* **Framework:** Next.js 16 (App Router), React 19, TypeScript
* **Database & ORM:** Neon Serverless PostgreSQL (`@neondatabase/serverless`), Drizzle ORM (`drizzle-orm`)
* **Authentication:** NextAuth.js v5 (`next-auth`), `bcryptjs`
* **AI Engine:** Google Gemini SDK (`@google/genai`)
* **UI & Styling:** Tailwind CSS, Shadcn UI, Base UI (`@base-ui/react`), Lucide Icons, `tw-animate-css`
* **State, Forms & Validation:** TanStack Query v5, React Hook Form, Zod v4
* **Interactive UI & Charts:** DnD Kit (`@dnd-kit/core`, `@dnd-kit/sortable`), Recharts, React Leaflet, React Day Picker
* **Payments, Dates & Email:** Stripe, Resend, Luxon, `date-fns`, `ics`

