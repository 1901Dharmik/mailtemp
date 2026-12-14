import { describe, expect, it } from "vitest";
import {
  blankDoc,
  checkEmail,
  createBlock,
  createSection,
  insertSection,
  renderBlockHtml,
} from "../email-builder";
import {
  buildPreviewValues,
  extractDocumentVariableKeys,
  extractVariablesFromText,
  interpolateVariables,
  isValidVariableKey,
  mergeVariableCatalog,
  normalizeVariableKey,
  scanDocumentVariables,
  type TemplateVariable,
} from "./variables";
import { renderReactTailwind } from "./react-tailwind-export";
import { buildTemplateApiPayload, inferTemplateType, saveTemplateApi } from "./template-api";

describe("email studio core", () => {
  it("normalizes and validates variable keys", () => {
    expect(normalizeVariableKey("  Order ID! ")).toBe("order_id");
    expect(normalizeVariableKey("Promo-Code 2026")).toBe("promo_code_2026");
    expect(isValidVariableKey("first_name")).toBe(true);
    expect(isValidVariableKey("123bad")).toBe(false);
    expect(isValidVariableKey("")).toBe(false);
  });

  it("extracts, scans, and interpolates variables with fallbacks", () => {
    expect(
      extractVariablesFromText("Hi {{first_name}}, welcome to {{ company }} ({{first_name}})"),
    ).toEqual(["first_name", "company"]);

    const heading = createBlock("heading");
    if (heading.type === "heading") heading.text = "Hello {{first_name}}, plan {{plan_tier}}";
    const button = createBlock("button");
    if (button.type === "button") {
      button.label = "Claim {{promo_code}}";
      button.url = "https://example.com/{{promo_code}}";
    }
    const doc = insertSection(blankDoc(), createSection([100], [heading, button]), 0);

    const customVars: TemplateVariable[] = [
      {
        key: "plan_tier",
        label: "Plan tier",
        sampleValue: "Pro",
        fallback: "Starter",
        custom: true,
      },
    ];

    const scanned = scanDocumentVariables(
      doc,
      { subject: "Welcome {{first_name}}", preheader: "Your {{plan_tier}} is ready" },
      customVars,
    );
    const byKey = new Map(scanned.map((s) => [s.key, s]));
    expect(byKey.get("first_name")?.count).toBe(2);
    expect(byKey.get("first_name")?.known).toBe(true);
    expect(byKey.get("plan_tier")?.count).toBe(2);
    expect(byKey.get("plan_tier")?.known).toBe(true);
    expect(byKey.get("promo_code")?.count).toBe(2);
    expect(byKey.get("promo_code")?.known).toBe(false);

    const catalog = mergeVariableCatalog(customVars);
    const previewValues = buildPreviewValues(catalog, { first_name: "Priya" });
    expect(interpolateVariables("Hi {{first_name}}, enjoy {{plan_tier}}!", previewValues)).toBe(
      "Hi Priya, enjoy Pro!",
    );
    expect(
      interpolateVariables("Hi {{first_name}}, {{unknown_tag}}", {}, { first_name: "Friend" }),
    ).toBe("Hi Friend, {{unknown_tag}}");
  });

  it("accepts custom variables in checkEmail and flags undefined ones", () => {
    const heading = createBlock("heading");
    if (heading.type === "heading") heading.text = "Hi {{first_name}}, your {{plan_tier}} is live";
    const doc = insertSection(blankDoc(), createSection([100], [heading]), 0);

    const withoutCustom = checkEmail(doc, { subject: "Live now", preheader: "Ready" });
    expect(withoutCustom.some((i) => i.message.includes("{{plan_tier}}"))).toBe(true);

    const withCustom = checkEmail(doc, {
      subject: "Live now",
      preheader: "Ready",
      extraVariables: ["plan_tier"],
    });
    expect(withCustom.some((i) => i.message.includes("{{plan_tier}}"))).toBe(false);
  });

  it("exports typed React + Tailwind TSX without Mailchimp tags", () => {
    const heading = createBlock("heading");
    if (heading.type === "heading") heading.text = "Hello {{first_name}}";
    const button = createBlock("button");
    if (button.type === "button") {
      button.label = "Shop Now";
      button.url = "https://sajivan.com/shop";
    }
    const section = createSection([50, 50], [heading]);
    section.columns[1]!.blocks.push(button);
    const doc = insertSection(blankDoc(), section, 0);

    const tsx = renderReactTailwind(doc, {
      name: "Summer Sale",
      subject: "Hi {{first_name}}",
      preheader: "20% off today",
    });

    expect(tsx).toContain("export interface SummerSaleEmailProps");
    expect(tsx).toContain("first_name?: string;");
    expect(tsx).toContain("export function SummerSaleEmail(");
    expect(tsx).toContain("flex-col sm:flex-row");
    expect(tsx).toContain("Hello {first_name}");
    expect(tsx).toContain("Shop Now");
    expect(tsx).not.toContain("*|FNAME|*");
  });

  it("builds exact API payload schema and resolves dummy saveTemplateApi", async () => {
    const heading = createBlock("heading");
    if (heading.type === "heading") heading.text = "Welcome {{first_name}} to {{company}}";
    const doc = insertSection(blankDoc(), createSection([100], [heading]), 0);

    const payload = buildTemplateApiPayload({
      id: "tpl_123",
      name: "Spring Launch",
      subject: "Hi {{first_name}}",
      preheader: "Fresh release",
      type: inferTemplateType("Promotional"),
      templateType: "custom",
      doc,
    });

    expect(Object.keys(payload)).toEqual([
      "template_id",
      "template_name",
      "type",
      "template_type",
      "template",
      "variables",
    ]);
    expect(payload.template_id).toBe("tpl_123");
    expect(payload.template_name).toBe("Spring Launch");
    expect(payload.type).toBe("marketing");
    expect(payload.template_type).toBe("custom");
    expect(payload.template.startsWith("<!doctype html>")).toBe(true);
    expect(payload.variables).toEqual(["first_name", "company"]);

    const response = await saveTemplateApi(payload, false);
    expect(response.ok).toBe(true);
    expect(response.status).toBe(201);
    expect(response.data.template_id).toBe("tpl_123");
  });

  it("allows local curated image assets in safeImage and blocks javascript URLs", () => {
    const img = createBlock("image");
    if (img.type === "image") {
      img.src = "/src/assets/images/email_hero_wellness_1797239256517.jpg";
      img.alt = "Wellness Hero";
    }
    const html = renderBlockHtml(img, blankDoc().settings);
    expect(html).toContain('src="/src/assets/images/email_hero_wellness_1797239256517.jpg"');

    const badImg = createBlock("image");
    if (badImg.type === "image") {
      badImg.src = "javascript:alert(1)";
    }
    const badHtml = renderBlockHtml(badImg, blankDoc().settings);
    expect(badHtml).not.toContain("javascript:");

    const keys = extractDocumentVariableKeys(blankDoc(), {
      subject: "Hi {{email}}",
      preheader: "",
    });
    expect(keys).toEqual(["email"]);
  });
});
