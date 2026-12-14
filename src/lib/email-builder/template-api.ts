// Clean Template API contract & dummy async API service (no real DB call; logs structured payload).

import { renderEmailHtml, type EmailDoc } from "../email-builder";
import { extractDocumentVariableKeys, type TemplateVariable } from "./variables";

export type TemplateCategoryType = "marketing" | "transactional" | "newsletter" | "lifecycle";
export type TemplateOriginType = "custom" | "predefined";

export const TEMPLATE_CATEGORY_OPTIONS: Array<{ value: TemplateCategoryType; label: string }> = [
  { value: "marketing", label: "Marketing" },
  { value: "transactional", label: "Transactional" },
  { value: "newsletter", label: "Newsletter" },
  { value: "lifecycle", label: "Lifecycle" },
];

export const TEMPLATE_ORIGIN_OPTIONS: Array<{ value: TemplateOriginType; label: string }> = [
  { value: "custom", label: "Custom" },
  { value: "predefined", label: "Predefined" },
];

/** Maps legacy mock-data categories (e.g. "Promotional") to canonical API template types. */
export function inferTemplateType(category?: string): TemplateCategoryType {
  const lower = (category ?? "").toLowerCase();
  if (lower.includes("transact")) return "transactional";
  if (lower.includes("news")) return "newsletter";
  if (lower.includes("life")) return "lifecycle";
  return "marketing";
}

/** Exact API schema for storing email templates cleanly. */
export interface TemplateApiPayload {
  template_id: string;
  template_name: string;
  type: TemplateCategoryType;
  template_type: TemplateOriginType;
  template: string;
  variables: string[];
}

export interface TemplateApiResponse {
  ok: true;
  status: number;
  endpoint: string;
  method: "POST" | "PUT" | "DELETE";
  timestamp: string;
  data: TemplateApiPayload;
}

/** Builds the canonical clean API payload from the current builder state. */
export function buildTemplateApiPayload(input: {
  id: string;
  name: string;
  subject: string;
  preheader: string;
  type: TemplateCategoryType;
  templateType: TemplateOriginType;
  doc: EmailDoc;
  customVariables?: TemplateVariable[];
}): TemplateApiPayload {
  const html = renderEmailHtml(input.doc, {
    title: input.subject || input.name,
    preheader: input.preheader,
  });
  const variables = extractDocumentVariableKeys(
    input.doc,
    { subject: input.subject, preheader: input.preheader },
    input.customVariables ?? [],
  );

  return {
    template_id: input.id,
    template_name: input.name.trim() || "Untitled template",
    type: input.type,
    template_type: input.templateType,
    template: html,
    variables,
  };
}

/**
 * Dummy API call — does NOT hit a real database.
 * Simulates an async REST request and logs the exact structured JSON payload cleanly.
 */
export async function saveTemplateApi(
  payload: TemplateApiPayload,
  isUpdate = false,
): Promise<TemplateApiResponse> {
  const method = isUpdate ? "PUT" : "POST";
  const endpoint = isUpdate ? `/api/templates/${payload.template_id}` : "/api/templates";

  // Simulated lightweight network delay
  await new Promise((resolve) => setTimeout(resolve, 140));

  const response: TemplateApiResponse = {
    ok: true,
    status: isUpdate ? 200 : 201,
    endpoint,
    method,
    timestamp: new Date().toISOString(),
    data: payload,
  };

  console.groupCollapsed(`[Template API] ${method} ${endpoint} (${response.status})`);
  console.log("Payload:", payload);
  console.log("JSON:", JSON.stringify(payload, null, 2));
  console.groupEnd();

  return response;
}

/** Dummy DELETE API call — logs deletion payload without touching a real DB. */
export async function deleteTemplateApi(
  templateId: string,
): Promise<{ ok: true; template_id: string }> {
  const endpoint = `/api/templates/${templateId}`;
  await new Promise((resolve) => setTimeout(resolve, 80));
  console.log(`[Template API] DELETE ${endpoint}`, { template_id: templateId });
  return { ok: true, template_id: templateId };
}
