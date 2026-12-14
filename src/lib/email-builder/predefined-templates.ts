import type { TemplateCategoryType } from "./template-api";

export interface PredefinedTemplateMeta {
  id: string;
  name: string;
  type: TemplateCategoryType;
  category: "Promotional" | "Transactional" | "Newsletter" | "Lifecycle";
  updatedAt: string;
}

export const PREDEFINED_TEMPLATES: PredefinedTemplateMeta[] = [
  {
    id: "t_01",
    name: "Bold Promo Hero",
    type: "marketing",
    category: "Promotional",
    updatedAt: "2026-07-01",
  },
  {
    id: "t_02",
    name: "Minimal Newsletter",
    type: "newsletter",
    category: "Newsletter",
    updatedAt: "2026-06-24",
  },
  {
    id: "t_03",
    name: "Order Confirmation",
    type: "transactional",
    category: "Transactional",
    updatedAt: "2026-06-11",
  },
  {
    id: "t_04",
    name: "Welcome Series #1",
    type: "lifecycle",
    category: "Lifecycle",
    updatedAt: "2026-05-30",
  },
  {
    id: "t_05",
    name: "Abandoned Cart",
    type: "lifecycle",
    category: "Lifecycle",
    updatedAt: "2026-06-18",
  },
  {
    id: "t_06",
    name: "Product Launch",
    type: "marketing",
    category: "Promotional",
    updatedAt: "2026-07-08",
  },
];

export interface SampleRecipient {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  city: string;
  segment: string;
}

export const SAMPLE_RECIPIENTS: SampleRecipient[] = [
  {
    id: "rec_1",
    firstName: "Aarav",
    lastName: "Sharma",
    email: "aarav@example.com",
    city: "Ahmedabad",
    segment: "VIP customers",
  },
  {
    id: "rec_2",
    firstName: "Priya",
    lastName: "Patel",
    email: "priya@example.com",
    city: "Mumbai",
    segment: "Newsletter",
  },
  {
    id: "rec_3",
    firstName: "Rohan",
    lastName: "Mehta",
    email: "rohan@example.com",
    city: "Bengaluru",
    segment: "New signups",
  },
];
