import { describe, expect, it } from "vitest";
import {
  applyGlobalStyles,
  applyVariation,
  blockVariations,
  BOX_VARIATIONS,
  isVariationActive,
  readGlobalStyles,
  applyMergeTags,
  applyStyle,
  applyTheme,
  box,
  normalizeDoc,
  nudgeBlock,
  blankDoc,
  buildStarter,
  checkEmail,
  cloneSection,
  contrastRatio,
  countdownParts,
  EMAIL_STARTERS,
  renderBlockHtml,
  createBlock,
  createSection,
  findBlock,
  insertBlock,
  insertSection,
  moveBlock,
  moveSection,
  renderEmailHtml,
  renderEmailText,
  resizeColumns,
  setSectionLayout,
  updateSection,
  toMailchimpMergeTags,
  type Block,
  type EmailDoc,
} from "./email-builder";

function docWith(types: Array<"heading" | "text" | "button">, widths = [100]): EmailDoc {
  const section = createSection(
    widths,
    types.map((t) => createBlock(t)),
  );
  return insertSection(blankDoc(), section, 0);
}
const order = (doc: EmailDoc, col = 0) => doc.sections[0]!.columns[col]!.blocks.map((b) => b.type);

describe("moving elements", () => {
  it("moves an element down within its column to the slot it was dropped on", () => {
    const doc = docWith(["heading", "text", "button"]);
    const section = doc.sections[0]!;
    const heading = section.columns[0]!.blocks[0]!;
    const moved = moveBlock(doc, heading.id, section.id, 0, 3);
    expect(order(moved)).toEqual(["text", "button", "heading"]);
  });

  it("leaves the design unchanged when dropped next to itself", () => {
    const doc = docWith(["heading", "text"]);
    const section = doc.sections[0]!;
    const heading = section.columns[0]!.blocks[0]!;
    expect(moveBlock(doc, heading.id, section.id, 0, 1)).toBe(doc);
  });

  it("moves an element into another column", () => {
    const doc = docWith(["heading", "text"], [50, 50]);
    const section = doc.sections[0]!;
    const text = section.columns[0]!.blocks[1]!;
    const moved = moveBlock(doc, text.id, section.id, 1, 0);
    expect(order(moved, 0)).toEqual(["heading"]);
    expect(order(moved, 1)).toEqual(["text"]);
  });

  it("moves a section down to the slot it was dropped on", () => {
    let doc = blankDoc();
    const [a, b, c] = [createSection([100]), createSection([100]), createSection([100])];
    doc = insertSection(insertSection(insertSection(doc, a, 0), b, 1), c, 2);
    expect(moveSection(doc, a.id, 3).sections.map((s) => s.id)).toEqual([b.id, c.id, a.id]);
  });
});

describe("changing a section's columns", () => {
  it("keeps every element when columns are removed", () => {
    let doc = docWith(["heading"], [50, 50]);
    const section = doc.sections[0]!;
    const button = createBlock("button");
    doc = insertBlock(doc, button, section.id, 1, 0);
    const single = setSectionLayout(doc, section.id, [100]);
    expect(single.sections[0]!.columns).toHaveLength(1);
    expect(order(single)).toEqual(["heading", "button"]);
    expect(findBlock(single, button.id)?.col).toBe(0);
  });
});

describe("exported email", () => {
  it("inherits the email font unless an element specifies its own family", () => {
    const doc = docWith(["heading", "text"]);
    doc.settings.fontFamily = "Verdana, Geneva, sans-serif";
    const heading = doc.sections[0]?.columns[0]?.blocks[0];
    if (!heading) throw new Error("Missing heading");
    heading.fontFamily = "Georgia, 'Times New Roman', serif";
    const html = renderEmailHtml(doc, { title: "T", preheader: "" });
    expect(html).toContain("font-family:Georgia, 'Times New Roman', serif");
    expect(html).toContain("font-family:Verdana, Geneva, sans-serif");
  });

  it("keeps a selected-text font in the exported email", () => {
    const text = createBlock("text");
    if (text.type !== "text") throw new Error("Missing text element");
    text.html =
      '<p><span style="font-family: Tahoma, Verdana, sans-serif">Selected words</span></p>';
    const doc = insertSection(blankDoc(), createSection([100], [text]), 0);
    expect(renderEmailHtml(doc, { title: "T", preheader: "" })).toContain(
      "font-family: Tahoma, Verdana, sans-serif",
    );
  });

  it("escapes heading text and drops unsafe links", () => {
    const heading = { ...createBlock("heading"), text: "<script>alert(1)</script>" };
    const button = { ...createBlock("button"), url: "javascript:alert(1)" };
    const doc = insertSection(blankDoc(), createSection([100], [heading, button] as never), 0);
    const html = renderEmailHtml(doc, { title: "T", preheader: "P" });
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("javascript:");
  });

  it("fills merge tags from the contact and marks missing ones", () => {
    expect(applyMergeTags("Hi {{first_name}} from {{ city }}", { first_name: "Aarav" })).toBe(
      "Hi Aarav from [city]",
    );
  });
});

describe("brand themes and visual effects", () => {
  it("applies the exact Warm Editorial colours without changing content", () => {
    const doc = docWith(["heading", "text", "button"]);
    const themed = applyTheme(doc, "warm-editorial");
    const [heading, text, button] = themed.sections[0]!.columns[0]!.blocks;
    expect(themed.settings.bodyBackground).toBe("#f4efe8");
    expect(themed.settings.fontFamily).toBe("Georgia, 'Times New Roman', serif");
    expect(heading).toMatchObject({ text: "Your heading here", color: "#30261d" });
    expect(text).toMatchObject({ color: "#5f5145" });
    expect(button).toMatchObject({ label: "Shop now", background2: "#9a5c2e", color: "#ffffff" });
  });

  it("exports an element gradient, dashed border and shadow", () => {
    const heading = {
      ...createBlock("heading"),
      background: "#111827",
      gradientTo: "#0563e6",
      gradientAngle: 135,
      borderWidth: 2,
      borderStyle: "dashed" as const,
      shadow: 16,
    };
    const doc = insertSection(blankDoc(), createSection([100], [heading]), 0);
    const html = renderEmailHtml(doc, { title: "T", preheader: "" });
    expect(html).toContain("background-image:linear-gradient(135deg, #111827, #0563e6)");
    expect(html).toContain("border:2px dashed #e5e7eb");
    expect(html).toContain("box-shadow:0 5px 16px");
  });

  it("exports section image sizing and global email spacing", () => {
    const section = {
      ...createSection([100], [createBlock("text")]),
      backgroundImage: "https://example.com/banner.jpg",
      backgroundSize: "contain" as const,
      backgroundPosition: "left" as const,
      radius: 18,
    };
    const doc = insertSection(blankDoc(), section, 0);
    doc.settings = { ...doc.settings, contentRadius: 24, outerPadding: 40 };
    const html = renderEmailHtml(doc, { title: "T", preheader: "" });
    expect(html).toContain("background-size:contain;background-position:left");
    expect(html).toContain("border-radius:18px");
    expect(html).toContain("padding:40px 12px");
    expect(html).toContain("border-radius:24px");
  });
});

describe("more control over elements", () => {
  it("moves an element one place down and stops at the end of the column", () => {
    const doc = docWith(["heading", "text"]);
    const heading = doc.sections[0]!.columns[0]!.blocks[0]!;
    const down = nudgeBlock(doc, heading.id, 1);
    expect(order(down)).toEqual(["text", "heading"]);
    expect(nudgeBlock(down, heading.id, 1)).toBe(down);
  });

  it("pastes spacing onto any element but colours only onto the same kind", () => {
    const source = { ...createBlock("heading"), color: "#ff0000", pad: box(40, 8) };
    const sameKind = applyStyle(createBlock("heading"), source);
    const otherKind = applyStyle(createBlock("text"), source);
    expect(sameKind).toMatchObject({
      color: "#ff0000",
      pad: box(40, 8),
      text: "Your heading here",
    });
    expect(otherKind).toMatchObject({ color: "#374151", pad: box(40, 8) });
  });

  it("hides an element on phones only when asked to", () => {
    const hidden = { ...createBlock("heading"), text: "Desktop only", hideOn: "mobile" as const };
    const doc = insertSection(blankDoc(), createSection([100], [hidden, createBlock("button")]), 0);
    const html = renderEmailHtml(doc, { title: "T", preheader: "" });
    expect(html.match(/<table class="sj-hide-mobile"/g)).toHaveLength(1);
  });

  it("keeps the spacing and button colour of designs saved before this version", () => {
    const legacy = {
      settings: blankDoc().settings,
      sections: [
        {
          id: "s1",
          background: "#000000",
          padY: 30,
          padX: 4,
          columns: [
            {
              width: 100,
              blocks: [
                {
                  id: "b1",
                  type: "button",
                  padY: 20,
                  padX: 6,
                  label: "Go",
                  url: "https://x.y",
                  align: "center",
                  background: "#123456",
                  color: "#ffffff",
                  radius: 4,
                  fullWidth: false,
                },
                {
                  id: "b2",
                  type: "heading",
                  padY: 10,
                  padX: 24,
                  text: "Hi",
                  level: 2,
                  align: "left",
                  color: "#111111",
                },
              ],
            },
          ],
        },
      ],
    } as unknown as EmailDoc;
    const doc = normalizeDoc(legacy);
    const [button, heading] = doc.sections[0]!.columns[0]!.blocks;
    expect(doc.sections[0]!.pad).toEqual(box(30, 4));
    expect(button).toMatchObject({ pad: box(20, 6), background2: "#123456", background: "" });
    expect(heading).toMatchObject({ fontSize: 22, weight: 700 });
  });

  it("resizing a column divider keeps the pair's total and respects the minimum width", () => {
    const doc = docWith(["heading"], [25, 25, 50]);
    const id = doc.sections[0]!.id;
    const widths = (d: EmailDoc) => d.sections[0]!.columns.map((c) => c.width);
    expect(widths(resizeColumns(doc, id, 0, 40))).toEqual([40, 10, 50]);
    expect(widths(resizeColumns(doc, id, 0, 2))).toEqual([10, 40, 50]);
    expect(widths(resizeColumns(doc, id, 0, 99))).toEqual([40, 10, 50]);
    expect(widths(resizeColumns(doc, id, 1, 60))).toEqual([25, 60, 15]);
    expect(resizeColumns(doc, id, 2, 30)).toBe(doc);
    expect(resizeColumns(doc, id, 0, 40).sections[0]!.columns[0]!.blocks).toHaveLength(1);
  });

  it("exports a section's height, content width and an element's width", () => {
    let doc = docWith(["button"]);
    const id = doc.sections[0]!.id;
    doc = updateSection(doc, id, { minHeight: 320, contentWidth: 70, valign: "middle" });
    doc.sections[0]!.columns[0]!.blocks[0]!.boxWidth = 50;
    const html = renderEmailHtml(doc, { title: "t", preheader: "" });
    expect(html).toContain('height="320" valign="middle"');
    expect(html).toContain('class="sj-inner" role="presentation" width="70%"');
    expect(html).toContain('width="50%" align="center"');
  });

  it("gives designs saved before resizing existed their default sizes", () => {
    const legacy = {
      settings: blankDoc().settings,
      sections: [{ id: "s", columns: [{ width: 100, blocks: [{ id: "b", type: "button" }] }] }],
    } as unknown as EmailDoc;
    const section = normalizeDoc(legacy).sections[0]!;
    expect(section).toMatchObject({ minHeight: 0, contentWidth: 100 });
    expect(section.columns[0]).toMatchObject({ background: "", pad: 0, radius: 0 });
    expect(section.columns[0]!.blocks[0]).toMatchObject({ boxWidth: 100, weight: 600 });
  });
});

describe("ready-made emails", () => {
  it("builds every design with content, a subject and an unsubscribe link", () => {
    expect(EMAIL_STARTERS.length).toBeGreaterThanOrEqual(5);
    for (const starter of EMAIL_STARTERS) {
      const doc = buildStarter(starter.id)!;
      expect(doc.sections.length).toBeGreaterThan(2);
      expect(starter.subject).not.toBe("");
      expect(JSON.stringify(doc)).toContain("{{unsubscribe_url}}");
    }
  });

  it("puts a countdown and a coupon in the Sale design", () => {
    const types = buildStarter("sale")!.sections.flatMap((s) =>
      s.columns.flatMap((c) => c.blocks.map((b) => b.type)),
    );
    expect(types).toContain("countdown");
    expect(types).toContain("coupon");
  });
});

describe("checks before sending", () => {
  const meta = { subject: "Hello", preheader: "A short summary" };
  const footer = {
    ...createBlock("text"),
    html: '<p><a href="{{unsubscribe_url}}">Unsubscribe</a></p>',
  };

  it("passes a complete email", () => {
    const button = { ...createBlock("button"), url: "https://sajivan.com" };
    const doc = insertSection(blankDoc(), createSection([100], [button, footer]), 0);
    expect(checkEmail(doc, meta)).toEqual([]);
  });

  it("flags a missing subject, a button without a link and an unknown merge tag", () => {
    const button = createBlock("button");
    const heading = { ...createBlock("heading"), text: "Hi {{nickname}}" };
    const doc = insertSection(blankDoc(), createSection([100], [button, heading, footer]), 0);
    const issues = checkEmail(doc, { subject: " ", preheader: "x" });
    expect(issues.filter((i) => i.level === "error").map((i) => i.target)).toEqual([
      { kind: "email" },
      { kind: "block", id: button.id },
      { kind: "block", id: heading.id },
    ]);
    expect(issues[2]!.message).toContain("{{nickname}}");
  });

  it("warns about a long subject, a picture without a description and no unsubscribe link", () => {
    const image = { ...createBlock("image"), src: "https://example.com/a.png" };
    const doc = insertSection(blankDoc(), createSection([100], [image]), 0);
    const issues = checkEmail(doc, { subject: "x".repeat(61), preheader: "x" });
    expect(issues.every((i) => i.level === "warning")).toBe(true);
    expect(issues).toHaveLength(3);
  });
});

describe("reusable sections and mobile text", () => {
  it("clones a reusable section with fresh section and element ids", () => {
    const original = createSection([50, 50], [createBlock("heading")]);
    original.columns[1]!.blocks = [createBlock("text")];
    const copy = cloneSection(original);
    expect(copy.id).not.toBe(original.id);
    expect(copy.columns[0]!.blocks[0]!.id).not.toBe(original.columns[0]!.blocks[0]!.id);
    expect(copy.columns[1]!.blocks[0]!.id).not.toBe(original.columns[1]!.blocks[0]!.id);
    expect(copy.columns.map((column) => column.width)).toEqual([50, 50]);
  });

  it("uses a heading's chosen 20px phone size in the canvas and exported media rule", () => {
    const heading = { ...createBlock("heading"), mobileFontSize: 20 };
    const doc = insertSection(blankDoc(), createSection([100], [heading]), 0);
    expect(renderBlockHtml(heading, doc.settings, { canvas: true, mobile: true })).toContain(
      "font-size:20px",
    );
    const html = renderEmailHtml(doc, { title: "T", preheader: "" });
    expect(html).toContain(`.sj-mobile-${heading.id}{font-size:20px!important}`);
  });
});

describe("plain-text and Mailchimp exports", () => {
  it("creates readable plain text with visible link addresses and no HTML tags", () => {
    const text = {
      ...createBlock("text"),
      html: '<p>Hello <strong>Aarav</strong>. <a href="https://example.com/news">Read the story</a></p>',
    };
    const button = { ...createBlock("button"), label: "Shop now", url: "https://example.com/shop" };
    const doc = insertSection(blankDoc(), createSection([100], [text, button]), 0);
    const plain = renderEmailText(doc);
    expect(plain).toContain("Hello Aarav. Read the story (https://example.com/news)");
    expect(plain).toContain("Shop now: https://example.com/shop");
    expect(plain).not.toContain("<p>");
    expect(plain).not.toContain("<strong>");
  });

  it("converts every known tag to Mailchimp format and leaves unknown tags untouched", () => {
    expect(
      toMailchimpMergeTags(
        "{{first_name}} {{ last_name }} {{email}} {{phone}} {{city}} {{company}} {{unsubscribe_url}} {{unknown}}",
      ),
    ).toBe(
      "*|FNAME|* *|LNAME|* *|EMAIL|* *|PHONE|* *|CITY|* *|LIST:COMPANY|* *|UNSUB|* {{unknown}}",
    );
  });
});

describe("accessibility contrast checks", () => {
  it("measures black on white as 21:1", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBe(21);
  });

  it("flags text below 4.5:1 and links the warning to that element", () => {
    const text = { ...createBlock("text"), color: "#777777" };
    const footer = {
      ...createBlock("text"),
      html: '<p><a href="{{unsubscribe_url}}">Unsubscribe</a></p>',
    };
    const doc = insertSection(blankDoc(), createSection([100], [text, footer]), 0);
    const issues = checkEmail(doc, { subject: "Hello", preheader: "Summary" });
    const contrast = issues.find((issue) => issue.message.includes("low contrast"));
    expect(contrast).toMatchObject({
      level: "warning",
      target: { kind: "block", id: text.id },
    });
    expect(contrast?.message).toContain("4.48:1");
  });
});

describe("new elements", () => {
  it("counts the days, hours and minutes left", () => {
    const end = Date.parse("2026-12-31T00:00:00Z");
    const now = end - (2 * 1440 + 3 * 60 + 4) * 60_000;
    expect(countdownParts("2026-12-31T00:00:00Z", now)).toEqual({
      days: 2,
      hours: 3,
      minutes: 4,
      expired: false,
    });
    expect(countdownParts("2026-12-31T00:00:00Z", end + 1).expired).toBe(true);
  });

  it("exports a table heading row, an outlined second button and no empty gallery", () => {
    const settings = blankDoc().settings;
    const table = renderBlockHtml(createBlock("table"), settings);
    expect(table).toContain("<th");
    expect(table).toContain("₹499");
    const buttons = renderBlockHtml(createBlock("buttons"), settings);
    expect(buttons.match(/background:transparent/g)).toHaveLength(1);
    expect(renderBlockHtml(createBlock("gallery"), settings)).toBe("");
  });
});

describe("WordPress-style design controls", () => {
  const meta = { title: "T", preheader: "" };
  const docWith = (...blocks: Block[]) =>
    insertSection(blankDoc(), createSection([50, 50], blocks), 0);

  it("adds space outside an element only when it is set", () => {
    const plain = createBlock("heading");
    expect(renderBlockHtml(plain, blankDoc().settings).match(/<table/g)).toHaveLength(1);
    const spaced = { ...plain, margin: box(12, 30), background: "#ff0000" };
    const html = renderBlockHtml(spaced, blankDoc().settings);
    expect(html).toContain('<td style="padding:12px 30px 12px 30px"><table');
    expect(html.indexOf("padding:12px 30px")).toBeLessThan(
      html.indexOf("background-color:#ff0000"),
    );
  });

  it("keeps columns side by side on phones when stacking is switched off", () => {
    const doc = docWith(createBlock("heading"));
    expect(renderEmailHtml(doc, meta).match(/<td class="sj-col"/g)).toHaveLength(2);
    const sideBySide = updateSection(doc, doc.sections[0]!.id, { stackOnMobile: false });
    expect(renderEmailHtml(sideBySide, meta)).not.toContain('<td class="sj-col"');
  });

  it("realigns an element on phones and adds its class name", () => {
    const block = {
      ...createBlock("heading"),
      mobileAlign: "center" as const,
      cssClass: 'promo"><x',
    };
    const html = renderEmailHtml(docWith(block), meta);
    expect(html).toContain('class="promox sj-ma-center"');
    expect(html).toContain(".sj-ma-center,.sj-ma-center *{text-align:center!important}");
    const phone = renderBlockHtml(block, blankDoc().settings, { canvas: true, mobile: true });
    expect(phone).toContain("text-align:center");
    expect(phone).not.toContain("text-align:left");
  });

  it("puts custom CSS in the email and never lets it close the style tag", () => {
    const doc = docWith(createBlock("text"));
    doc.settings.customCss = ".promo{color:red}</style><script>alert(1)</script>";
    const html = renderEmailHtml(doc, meta);
    expect(html).toContain(".promo{color:red}");
    expect(html).not.toContain("<script>");
    expect(html.match(/<\/style>/g)).toHaveLength(1);
  });

  it("restyles every heading, text and button at once without touching content", () => {
    const doc = docWith(
      Object.assign(createBlock("heading"), { text: "One" }),
      Object.assign(createBlock("heading"), { text: "Two" }),
      createBlock("text"),
      createBlock("button"),
    );
    const next = applyGlobalStyles(doc, {
      headingColor: "#aa0000",
      textSize: 18,
      buttonColor: "#00aa00",
      buttonRadius: 20,
    });
    const blocks = next.sections[0]!.columns[0]!.blocks;
    expect(blocks.filter((b) => b.type === "heading")).toMatchObject([
      { text: "One", color: "#aa0000" },
      { text: "Two", color: "#aa0000" },
    ]);
    expect(readGlobalStyles(next)).toMatchObject({
      headingColor: "#aa0000",
      textSize: 18,
      buttonColor: "#00aa00",
      buttonRadius: 20,
      buttonTextColor: "#ffffff",
    });
  });

  it("switches a button between fill and outline and keeps its colour", () => {
    const [fill, outline] = blockVariations("button");
    const button = { ...createBlock("button"), background2: "#aa0000" };
    const outlined = applyVariation(button, outline!);
    expect(outlined).toMatchObject({
      background2: "#ffffff",
      color: "#aa0000",
      strokeColor: "#aa0000",
      strokeWidth: 2,
    });
    expect(isVariationActive(outlined, outline!)).toBe(true);
    expect(isVariationActive(outlined, fill!)).toBe(false);
    expect(applyVariation(outlined, fill!)).toMatchObject({
      background2: "#aa0000",
      color: "#ffffff",
      strokeWidth: 0,
    });
  });

  it("turns any element into a card and back to plain", () => {
    const [plain, card] = BOX_VARIATIONS;
    const carded = applyVariation(createBlock("text"), card!);
    expect(carded).toMatchObject({
      background: "#ffffff",
      borderWidth: 1,
      boxRadius: 12,
      shadow: 8,
    });
    expect(applyVariation(carded, plain!)).toMatchObject({
      background: "",
      borderWidth: 0,
      shadow: 0,
    });
  });

  it("fills in the new controls for designs saved before this version", () => {
    const old = docWith(createBlock("heading"));
    const raw = JSON.parse(JSON.stringify(old)) as {
      sections: Array<{
        stackOnMobile?: boolean;
        columns: Array<{ blocks: Array<{ margin?: unknown }> }>;
      }>;
      settings: { customCss?: string };
    };
    delete raw.sections[0]!.stackOnMobile;
    delete raw.sections[0]!.columns[0]!.blocks[0]!.margin;
    delete raw.settings.customCss;
    const doc = normalizeDoc(raw as unknown as EmailDoc);
    expect(doc.sections[0]!.stackOnMobile).toBe(true);
    expect(doc.sections[0]!.columns[0]!.blocks[0]!.margin).toEqual(box(0, 0));
    expect(doc.settings.customCss).toBe("");
  });
});
