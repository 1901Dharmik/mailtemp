export type CampaignStatus = "draft" | "scheduled" | "sending" | "sent" | "paused";

export interface Campaign {
  id: string;
  name: string;
  subject: string;
  status: CampaignStatus;
  audience: string;
  recipients: number;
  openRate: number;
  clickRate: number;
  sentAt: string | null;
  updatedAt: string;
}

export const campaigns: Campaign[] = [
  {
    id: "c_01",
    name: "Winter Sale — 20% off everything",
    subject: "❄️ Your winter treat is here — 20% off",
    status: "sent",
    audience: "All customers",
    recipients: 12480,
    openRate: 48.2,
    clickRate: 12.4,
    sentAt: "2026-07-02T09:00:00Z",
    updatedAt: "2026-07-02T09:00:00Z",
  },
  {
    id: "c_02",
    name: "Ayurveda Wellness Digest — July",
    subject: "5 monsoon rituals from our vaidyas",
    status: "sent",
    audience: "Newsletter subscribers",
    recipients: 8320,
    openRate: 52.9,
    clickRate: 9.8,
    sentAt: "2026-07-05T06:30:00Z",
    updatedAt: "2026-07-05T06:30:00Z",
  },
  {
    id: "c_03",
    name: "Abandoned Cart — 24h nudge",
    subject: "You left something behind 🧺",
    status: "sending",
    audience: "Cart abandoners",
    recipients: 1240,
    openRate: 38.1,
    clickRate: 15.2,
    sentAt: "2026-07-13T08:00:00Z",
    updatedAt: "2026-07-13T08:00:00Z",
  },
  {
    id: "c_04",
    name: "Product launch — Chyawanprash Gold",
    subject: "Introducing Chyawanprash Gold ✨",
    status: "scheduled",
    audience: "VIP customers",
    recipients: 2140,
    openRate: 0,
    clickRate: 0,
    sentAt: "2026-07-18T04:00:00Z",
    updatedAt: "2026-07-12T15:20:00Z",
  },
  {
    id: "c_05",
    name: "Re-engage — inactive 90 days",
    subject: "We miss you at Sajivan",
    status: "draft",
    audience: "Inactive 90d",
    recipients: 3420,
    openRate: 0,
    clickRate: 0,
    sentAt: null,
    updatedAt: "2026-07-11T12:04:00Z",
  },
  {
    id: "c_06",
    name: "Diwali teaser",
    subject: "Something bright is coming 🪔",
    status: "paused",
    audience: "All customers",
    recipients: 12480,
    openRate: 0,
    clickRate: 0,
    sentAt: null,
    updatedAt: "2026-07-08T10:00:00Z",
  },
];

export interface Audience {
  id: string;
  name: string;
  description: string;
  contacts: number;
  growth: number;
  updatedAt: string;
}

export const audiences: Audience[] = [
  { id: "a_01", name: "All customers", description: "Every subscribed customer", contacts: 12480, growth: 4.2, updatedAt: "2026-07-12" },
  { id: "a_02", name: "Newsletter subscribers", description: "Opted-in to weekly digest", contacts: 8320, growth: 6.1, updatedAt: "2026-07-11" },
  { id: "a_03", name: "VIP customers", description: "Lifetime spend > ₹25,000", contacts: 2140, growth: 1.4, updatedAt: "2026-07-10" },
  { id: "a_04", name: "Cart abandoners", description: "Cart abandoned in last 7 days", contacts: 1240, growth: -2.1, updatedAt: "2026-07-13" },
  { id: "a_05", name: "Inactive 90d", description: "No open or click in 90 days", contacts: 3420, growth: 0.3, updatedAt: "2026-07-09" },
];

export interface Template {
  id: string;
  name: string;
  category: "Promotional" | "Transactional" | "Newsletter" | "Lifecycle";
  updatedAt: string;
  usedIn: number;
  color: string;
}

export const templates: Template[] = [
  { id: "t_01", name: "Bold Promo Hero", category: "Promotional", updatedAt: "2026-07-01", usedIn: 6, color: "from-blue-500 to-indigo-600" },
  { id: "t_02", name: "Minimal Newsletter", category: "Newsletter", updatedAt: "2026-06-24", usedIn: 12, color: "from-emerald-500 to-teal-600" },
  { id: "t_03", name: "Order Confirmation", category: "Transactional", updatedAt: "2026-06-11", usedIn: 218, color: "from-slate-600 to-slate-800" },
  { id: "t_04", name: "Welcome Series #1", category: "Lifecycle", updatedAt: "2026-05-30", usedIn: 4, color: "from-amber-500 to-orange-600" },
  { id: "t_05", name: "Abandoned Cart", category: "Lifecycle", updatedAt: "2026-06-18", usedIn: 3, color: "from-rose-500 to-pink-600" },
  { id: "t_06", name: "Product Launch", category: "Promotional", updatedAt: "2026-07-08", usedIn: 2, color: "from-violet-500 to-purple-600" },
];

export interface Domain {
  id: string;
  domain: string;
  status: "verified" | "pending" | "failed";
  region: string;
  addedAt: string;
}

export const domains: Domain[] = [
  { id: "d_01", domain: "mail.sajivan.com", status: "verified", region: "Mumbai (ap-south-1)", addedAt: "2026-01-11" },
  { id: "d_02", domain: "news.sajivan.com", status: "verified", region: "Mumbai (ap-south-1)", addedAt: "2026-03-02" },
  { id: "d_03", domain: "promo.sajivan.co", status: "pending", region: "Singapore (ap-southeast-1)", addedAt: "2026-07-10" },
];

export const performanceSeries = [
  { day: "Mon", sent: 4200, opens: 2010, clicks: 512 },
  { day: "Tue", sent: 5100, opens: 2650, clicks: 640 },
  { day: "Wed", sent: 4800, opens: 2280, clicks: 580 },
  { day: "Thu", sent: 6100, opens: 3350, clicks: 820 },
  { day: "Fri", sent: 7800, opens: 4210, clicks: 1105 },
  { day: "Sat", sent: 5900, opens: 3120, clicks: 740 },
  { day: "Sun", sent: 4400, opens: 2240, clicks: 510 },
];

export const statusStyles: Record<CampaignStatus, string> = {
  draft: "bg-muted text-muted-foreground border-border",
  scheduled: "bg-warning-bg text-warning-header border-warning-content/30",
  sending: "bg-prediction-bg text-prediction-header border-prediction-content/30",
  sent: "bg-success-bg text-success-header border-success-content/30",
  paused: "bg-muted text-neutral-content border-border",
};

// Sample contacts per audience for merge-tag live preview
export const audienceContacts: Record<string, Array<Record<string, string>>> = {
  "All customers": [
    { first_name: "Aarav", last_name: "Sharma", email: "aarav@example.com", city: "Mumbai" },
    { first_name: "Priya", last_name: "Iyer", email: "priya@example.com", city: "Bengaluru" },
    { first_name: "Rohan", last_name: "Kapoor", email: "rohan@example.com", city: "Delhi" },
  ],
  "Newsletter subscribers": [
    { first_name: "Meera", last_name: "Nair", email: "meera@example.com", city: "Kochi" },
    { first_name: "Vikram", last_name: "Patel", email: "vikram@example.com", city: "Ahmedabad" },
  ],
  "VIP customers": [
    { first_name: "Isha", last_name: "Menon", email: "isha@example.com", city: "Chennai" },
    { first_name: "Kabir", last_name: "Shah", email: "kabir@example.com", city: "Pune" },
  ],
  "Cart abandoners": [
    { first_name: "Ananya", last_name: "Reddy", email: "ananya@example.com", city: "Hyderabad" },
  ],
  "Inactive 90d": [
    { first_name: "Dev", last_name: "Malhotra", email: "dev@example.com", city: "Jaipur" },
  ],
};

export const mergeTags = [
  { tag: "{{first_name}}", label: "First name" },
  { tag: "{{last_name}}", label: "Last name" },
  { tag: "{{email}}", label: "Email" },
  { tag: "{{city}}", label: "City" },
  { tag: "{{company}}", label: "Company" },
  { tag: "{{unsubscribe_url}}", label: "Unsubscribe link" },
];

export type DeliveryEventType = "queued" | "sent" | "delivered" | "opened" | "clicked" | "bounced" | "unsubscribed";

export interface DeliveryEvent {
  id: string;
  contact: string;
  email: string;
  type: DeliveryEventType;
  at: string;
  meta?: string;
}

export const deliveryEvents: DeliveryEvent[] = [
  { id: "e_01", contact: "Aarav Sharma", email: "aarav@example.com", type: "opened", at: "2026-07-13T09:12:00Z", meta: "iPhone · Mumbai" },
  { id: "e_02", contact: "Priya Iyer", email: "priya@example.com", type: "clicked", at: "2026-07-13T09:14:00Z", meta: "https://sajivan.com/sale" },
  { id: "e_03", contact: "Rohan Kapoor", email: "rohan@example.com", type: "delivered", at: "2026-07-13T09:02:00Z" },
  { id: "e_04", contact: "Meera Nair", email: "meera@example.com", type: "bounced", at: "2026-07-13T09:03:00Z", meta: "mailbox full" },
  { id: "e_05", contact: "Vikram Patel", email: "vikram@example.com", type: "opened", at: "2026-07-13T09:18:00Z", meta: "Gmail · Ahmedabad" },
  { id: "e_06", contact: "Isha Menon", email: "isha@example.com", type: "clicked", at: "2026-07-13T09:22:00Z", meta: "https://sajivan.com/gold" },
  { id: "e_07", contact: "Kabir Shah", email: "kabir@example.com", type: "unsubscribed", at: "2026-07-13T09:31:00Z" },
  { id: "e_08", contact: "Ananya Reddy", email: "ananya@example.com", type: "sent", at: "2026-07-13T09:00:00Z" },
  { id: "e_09", contact: "Dev Malhotra", email: "dev@example.com", type: "delivered", at: "2026-07-13T09:04:00Z" },
];

export const eventTypeStyles: Record<DeliveryEventType, string> = {
  queued: "bg-muted text-neutral-content",
  sent: "bg-prediction-bg text-prediction-header",
  delivered: "bg-success-bg text-success-header",
  opened: "bg-primary-light text-primary-hover",
  clicked: "bg-primary-light text-primary-brand",
  bounced: "bg-error-bg text-error-header",
  unsubscribed: "bg-warning-bg text-warning-header",
};

export function getCampaign(id: string): Campaign | undefined {
  return campaigns.find((c) => c.id === id);
}

export const clickedLinks = [
  { url: "https://sajivan.com/sale", clicks: 412, unique: 380 },
  { url: "https://sajivan.com/gold", clicks: 268, unique: 244 },
  { url: "https://sajivan.com/blog/winter", clicks: 154, unique: 141 },
  { url: "https://sajivan.com/unsubscribe", clicks: 22, unique: 22 },
];