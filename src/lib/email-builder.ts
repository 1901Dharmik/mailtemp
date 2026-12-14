// Email design model: pure functions, no React or browser APIs.
// The canvas and the exported email both render blocks through renderBlockHtml.

export type Align = "left" | "center" | "right";
export type HideOn = "none" | "mobile" | "desktop";
export type VAlign = "top" | "middle" | "bottom";

export interface Box {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

interface BlockBase {
  id: string;
  /** Empty means inherit the email's default font. */
  fontFamily: string;
  pad: Box;
  background: string;
  gradientTo: string;
  gradientAngle: number;
  borderWidth: number;
  borderColor: string;
  borderStyle: "solid" | "dashed" | "dotted";
  boxRadius: number;
  shadow: number;
  /** Width of the element inside its column, in percent. */
  boxWidth: number;
  boxAlign: Align;
  hideOn: HideOn;
  /** Space outside the element's box. */
  margin: Box;
  /** Empty keeps the desktop alignment on phones. */
  mobileAlign: "" | Align;
  /** Extra class names that custom CSS can target. */
  cssClass: string;
}
export interface HeadingBlock extends BlockBase {
  type: "heading";
  text: string;
  level: 1 | 2 | 3;
  align: Align;
  color: string;
  fontSize: number;
  /** 0 uses the desktop size on phones too. */
  mobileFontSize: number;
  weight: number;
  lineHeight: number;
  letterSpacing: number;
  uppercase: boolean;
  italic: boolean;
  underline: boolean;
}
export interface TextBlock extends BlockBase {
  type: "text";
  html: string;
  fontSize: number;
  /** 0 uses the desktop size on phones too. */
  mobileFontSize: number;
  color: string;
  lineHeight: number;
}
export interface ButtonBlock extends BlockBase {
  type: "button";
  label: string;
  url: string;
  align: Align;
  background2: string;
  color: string;
  radius: number;
  fullWidth: boolean;
  fontSize: number;
  padY: number;
  padX: number;
  strokeWidth: number;
  strokeColor: string;
  weight: number;
  letterSpacing: number;
  uppercase: boolean;
}
export interface ImageBlock extends BlockBase {
  type: "image";
  src: string;
  alt: string;
  href: string;
  width: number;
  align: Align;
  radius: number;
}
export interface DividerBlock extends BlockBase {
  type: "divider";
  color: string;
  thickness: number;
  line: "solid" | "dashed" | "dotted";
  width: number;
  align: Align;
}
export interface SpacerBlock extends BlockBase {
  type: "spacer";
  height: number;
}
export interface LinkItem {
  label: string;
  url: string;
}
export type SocialLink = LinkItem;
export interface SocialBlock extends BlockBase {
  type: "social";
  align: Align;
  color: string;
  links: LinkItem[];
}
export interface MenuBlock extends BlockBase {
  type: "menu";
  align: Align;
  color: string;
  fontSize: number;
  gap: number;
  links: LinkItem[];
}
export interface ProductBlock extends BlockBase {
  type: "product";
  image: string;
  title: string;
  description: string;
  price: string;
  oldPrice: string;
  buttonLabel: string;
  url: string;
  align: Align;
  accent: string;
  titleColor: string;
}
export interface HtmlBlock extends BlockBase {
  type: "html";
  code: string;
}
export interface QuoteBlock extends BlockBase {
  type: "quote";
  text: string;
  author: string;
  role: string;
  align: Align;
  color: string;
  accent: string;
  fontSize: number;
  italic: boolean;
}
export interface CouponBlock extends BlockBase {
  type: "coupon";
  title: string;
  code: string;
  note: string;
  align: Align;
  accent: string;
  fill: string;
  color: string;
  radius: number;
}
export interface VideoBlock extends BlockBase {
  type: "video";
  thumbnail: string;
  url: string;
  alt: string;
  label: string;
  accent: string;
  radius: number;
}
export type ListMarker = "check" | "dot" | "arrow" | "number";
export interface ListBlock extends BlockBase {
  type: "list";
  items: string[];
  marker: ListMarker;
  color: string;
  markerColor: string;
  fontSize: number;
  gap: number;
}
export interface BadgeBlock extends BlockBase {
  type: "badge";
  label: string;
  align: Align;
  background2: string;
  color: string;
  fontSize: number;
  radius: number;
  uppercase: boolean;
}
export interface RatingBlock extends BlockBase {
  type: "rating";
  value: number;
  label: string;
  align: Align;
  color: string;
  size: number;
}

export interface CountdownBlock extends BlockBase {
  type: "countdown";
  /** The moment the offer ends, as the date-and-time field writes it (2026-12-31T23:59). */
  target: string;
  title: string;
  expired: string;
  align: Align;
  fill: string;
  color: string;
  labelColor: string;
  radius: number;
}
export interface TableBlock extends BlockBase {
  type: "table";
  rows: string[][];
  header: boolean;
  striped: boolean;
  headerBackground: string;
  headerColor: string;
  color: string;
  lineColor: string;
  fontSize: number;
}
export interface GalleryImage {
  src: string;
  alt: string;
  href: string;
}
export interface GalleryBlock extends BlockBase {
  type: "gallery";
  images: GalleryImage[];
  perRow: number;
  gap: number;
  radius: number;
}
export interface ButtonsBlock extends BlockBase {
  type: "buttons";
  items: LinkItem[];
  align: Align;
  background2: string;
  color: string;
  /** Every button after the first is drawn as an outline. */
  outline: boolean;
  radius: number;
  fontSize: number;
  gap: number;
}

export type Block =
  | CountdownBlock
  | TableBlock
  | GalleryBlock
  | ButtonsBlock
  | HeadingBlock
  | TextBlock
  | ButtonBlock
  | ImageBlock
  | DividerBlock
  | SpacerBlock
  | SocialBlock
  | MenuBlock
  | ProductBlock
  | HtmlBlock
  | QuoteBlock
  | CouponBlock
  | VideoBlock
  | ListBlock
  | BadgeBlock
  | RatingBlock;
export type BlockType = Block["type"];

export interface Column {
  width: number;
  blocks: Block[];
  background: string;
  /** Space inside the column, the same on every side. */
  pad: number;
  radius: number;
}
export type ColumnPatch = Partial<Pick<Column, "background" | "pad" | "radius">>;
export interface Section {
  id: string;
  columns: Column[];
  background: string;
  gradientTo: string;
  gradientAngle: number;
  backgroundImage: string;
  backgroundSize: "cover" | "contain";
  backgroundPosition: "left" | "center" | "right";
  pad: Box;
  gap: number;
  valign: VAlign;
  /** 0 means as tall as its content. */
  minHeight: number;
  /** Width of the columns area inside the section, in percent. */
  contentWidth: number;
  borderWidth: number;
  borderColor: string;
  borderStyle: "solid" | "dashed" | "dotted";
  radius: number;
  shadow: number;
  hideOn: HideOn;
  /** False keeps the columns side by side on phones. */
  stackOnMobile: boolean;
}
export type SectionPatch = Partial<Omit<Section, "id" | "columns">>;
export interface EmailSettings {
  bodyBackground: string;
  contentBackground: string;
  width: number;
  fontFamily: string;
  linkColor: string;
  contentRadius: number;
  outerPadding: number;
  /** Extra CSS added to the exported email. */
  customCss: string;
}
export interface EmailDoc {
  settings: EmailSettings;
  sections: Section[];
}

export const BLOCK_LABELS: Record<BlockType, string> = {
  heading: "Heading",
  text: "Text",
  image: "Image",
  button: "Button",
  divider: "Divider",
  spacer: "Spacer",
  social: "Social links",
  menu: "Menu",
  product: "Product",
  html: "Custom HTML",
  quote: "Quote",
  coupon: "Coupon",
  video: "Video",
  list: "List",
  badge: "Badge",
  rating: "Rating",
  countdown: "Countdown",
  table: "Table",
  gallery: "Image gallery",
  buttons: "Button row",
};

export const MIN_COLUMN_WIDTH = 10;
export const MIN_CONTENT_WIDTH = 40;
export const MAX_SECTION_HEIGHT = 900;

export const LAYOUTS: Array<{ id: string; label: string; widths: number[] }> = [
  { id: "1", label: "1 column", widths: [100] },
  { id: "2", label: "2 columns", widths: [50, 50] },
  { id: "3", label: "3 columns", widths: [33.33, 33.34, 33.33] },
  { id: "4", label: "4 columns", widths: [25, 25, 25, 25] },
  { id: "1-2", label: "Narrow + wide", widths: [33.33, 66.67] },
  { id: "2-1", label: "Wide + narrow", widths: [66.67, 33.33] },
];

export const FONT_OPTIONS = [
  { label: "Arial", value: "Arial, Helvetica, sans-serif" },
  { label: "Georgia", value: "Georgia, 'Times New Roman', serif" },
  { label: "Verdana", value: "Verdana, Geneva, sans-serif" },
  { label: "Trebuchet", value: "'Trebuchet MS', Tahoma, sans-serif" },
  { label: "Tahoma", value: "Tahoma, Verdana, sans-serif" },
  { label: "Times", value: "'Times New Roman', Times, serif" },
  { label: "Courier", value: "'Courier New', Courier, monospace" },
];

const BRAND = "#0563e6";

export const BRAND_COLORS = [
  BRAND,
  "#0051c3",
  "#111827",
  "#374151",
  "#6b7280",
  "#e5e7eb",
  "#f3f4f6",
  "#ffffff",
  "#039855",
  "#d92d20",
  "#dc9203",
];

export interface EmailTheme {
  id: string;
  name: string;
  description: string;
  colors: [string, string, string];
  settings: Pick<
    EmailSettings,
    "bodyBackground" | "contentBackground" | "fontFamily" | "linkColor"
  >;
  heading: string;
  text: string;
  accent: string;
  accent2: string;
  onAccent: string;
}

export const EMAIL_THEMES: EmailTheme[] = [
  {
    id: "sajivan-blue",
    name: "Sajivan Blue",
    description: "Clean, crisp and familiar",
    colors: ["#0563e6", "#111827", "#eff6ff"],
    settings: {
      bodyBackground: "#f3f4f6",
      contentBackground: "#ffffff",
      fontFamily: "Arial, Helvetica, sans-serif",
      linkColor: "#0563e6",
    },
    heading: "#111827",
    text: "#374151",
    accent: "#0563e6",
    accent2: "#0051c3",
    onAccent: "#ffffff",
  },
  {
    id: "warm-editorial",
    name: "Warm Editorial",
    description: "Natural tones with elegant serif type",
    colors: ["#9a5c2e", "#30261d", "#f4efe8"],
    settings: {
      bodyBackground: "#f4efe8",
      contentBackground: "#fffaf3",
      fontFamily: "Georgia, 'Times New Roman', serif",
      linkColor: "#9a5c2e",
    },
    heading: "#30261d",
    text: "#5f5145",
    accent: "#9a5c2e",
    accent2: "#c48654",
    onAccent: "#ffffff",
  },
  {
    id: "fresh-green",
    name: "Fresh Green",
    description: "Calm, fresh and product-focused",
    colors: ["#16784a", "#153527", "#eef5f0"],
    settings: {
      bodyBackground: "#eef5f0",
      contentBackground: "#ffffff",
      fontFamily: "Verdana, Geneva, sans-serif",
      linkColor: "#16784a",
    },
    heading: "#153527",
    text: "#40564a",
    accent: "#16784a",
    accent2: "#249b64",
    onAccent: "#ffffff",
  },
  {
    id: "bold-mono",
    name: "Bold Mono",
    description: "High contrast with a modern edge",
    colors: ["#111827", "#4b5563", "#e8eaf0"],
    settings: {
      bodyBackground: "#e8eaf0",
      contentBackground: "#ffffff",
      fontFamily: "'Courier New', Courier, monospace",
      linkColor: "#111827",
    },
    heading: "#111827",
    text: "#4b5563",
    accent: "#111827",
    accent2: "#4b5563",
    onAccent: "#ffffff",
  },
];

export const HEADING_SIZES: Record<1 | 2 | 3, number> = { 1: 28, 2: 22, 3: 18 };

export function box(vertical: number, horizontal: number): Box {
  return { top: vertical, right: horizontal, bottom: vertical, left: horizontal };
}

let counter = 0;
export function newId(prefix: string): string {
  counter += 1;
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function createBlock(type: BlockType): Block {
  const base: BlockBase = {
    id: newId("b"),
    fontFamily: "",
    pad: box(10, 24),
    background: "",
    gradientTo: "",
    gradientAngle: 90,
    borderWidth: 0,
    borderColor: "#e5e7eb",
    borderStyle: "solid",
    boxRadius: 0,
    shadow: 0,
    boxWidth: 100,
    boxAlign: "center",
    hideOn: "none",
    margin: box(0, 0),
    mobileAlign: "",
    cssClass: "",
  };
  switch (type) {
    case "heading":
      return {
        ...base,
        type,
        text: "Your heading here",
        level: 1,
        align: "left",
        color: "#111827",
        fontSize: HEADING_SIZES[1],
        mobileFontSize: 0,
        weight: 700,
        lineHeight: 1.25,
        letterSpacing: 0,
        uppercase: false,
        italic: false,
        underline: false,
      };
    case "text":
      return {
        ...base,
        type,
        html: "<p>Write your message here. Select the text to format it or add merge tags like {{first_name}}.</p>",
        fontSize: 15,
        mobileFontSize: 0,
        color: "#374151",
        lineHeight: 1.6,
      };
    case "button":
      return {
        ...base,
        type,
        label: "Shop now",
        url: "https://",
        align: "center",
        background2: BRAND,
        color: "#ffffff",
        radius: 6,
        fullWidth: false,
        fontSize: 15,
        padY: 12,
        padX: 28,
        strokeWidth: 0,
        strokeColor: "#0051c3",
        weight: 600,
        letterSpacing: 0,
        uppercase: false,
      };
    case "image":
      return { ...base, type, src: "", alt: "", href: "", width: 100, align: "center", radius: 0 };
    case "divider":
      return {
        ...base,
        type,
        color: "#e5e7eb",
        thickness: 1,
        line: "solid",
        width: 100,
        align: "center",
      };
    case "spacer":
      return { ...base, pad: box(0, 0), type, height: 32 };
    case "social":
      return {
        ...base,
        type,
        align: "center",
        color: "#111827",
        links: [
          { label: "Instagram", url: "https://instagram.com/" },
          { label: "Facebook", url: "https://facebook.com/" },
          { label: "YouTube", url: "https://youtube.com/" },
        ],
      };
    case "menu":
      return {
        ...base,
        type,
        align: "center",
        color: "#374151",
        fontSize: 14,
        gap: 24,
        links: [
          { label: "Shop", url: "https://" },
          { label: "New in", url: "https://" },
          { label: "Offers", url: "https://" },
          { label: "Contact", url: "https://" },
        ],
      };
    case "product":
      return {
        ...base,
        pad: box(12, 16),
        type,
        image: "",
        title: "Product name",
        description: "A short line about what makes it special.",
        price: "₹499",
        oldPrice: "",
        buttonLabel: "Buy now",
        url: "https://",
        align: "left",
        accent: BRAND,
        titleColor: "#111827",
      };
    case "html":
      return { ...base, type, code: "" };
    case "quote":
      return {
        ...base,
        type,
        text: "This is the best purchase I have made all year. I recommend it to everyone.",
        author: "Customer name",
        role: "Verified buyer",
        align: "center",
        color: "#111827",
        accent: BRAND,
        fontSize: 17,
        italic: true,
      };
    case "coupon":
      return {
        ...base,
        type,
        title: "Use this code at checkout",
        code: "SAVE20",
        note: "Valid until Sunday",
        align: "center",
        accent: BRAND,
        fill: "#eff6ff",
        color: "#374151",
        radius: 10,
      };
    case "video":
      return {
        ...base,
        type,
        thumbnail: "",
        url: "https://",
        alt: "",
        label: "Watch the video",
        accent: BRAND,
        radius: 8,
      };
    case "list":
      return {
        ...base,
        type,
        items: ["First benefit", "Second benefit", "Third benefit"],
        marker: "check",
        color: "#374151",
        markerColor: "#039855",
        fontSize: 15,
        gap: 8,
      };
    case "badge":
      return {
        ...base,
        pad: box(6, 24),
        type,
        label: "New",
        align: "center",
        background2: BRAND,
        color: "#ffffff",
        fontSize: 12,
        radius: 999,
        uppercase: true,
      };
    case "rating":
      return {
        ...base,
        type,
        value: 5,
        label: "",
        align: "center",
        color: "#dc9203",
        size: 22,
      };
    case "countdown":
      return {
        ...base,
        type,
        target: new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 16),
        title: "Offer ends in",
        expired: "This offer has ended",
        align: "center",
        fill: "#111827",
        color: "#ffffff",
        labelColor: "#6b7280",
        radius: 8,
      };
    case "table":
      return {
        ...base,
        type,
        rows: [
          ["Item", "Qty", "Price"],
          ["Product name", "1", "₹499"],
          ["Another product", "2", "₹998"],
        ],
        header: true,
        striped: false,
        headerBackground: "#f3f4f6",
        headerColor: "#111827",
        color: "#374151",
        lineColor: "#e5e7eb",
        fontSize: 14,
      };
    case "gallery":
      return {
        ...base,
        type,
        images: [
          { src: "", alt: "", href: "" },
          { src: "", alt: "", href: "" },
        ],
        perRow: 2,
        gap: 8,
        radius: 6,
      };
    case "buttons":
      return {
        ...base,
        type,
        items: [
          { label: "Shop now", url: "https://" },
          { label: "Learn more", url: "https://" },
        ],
        align: "center",
        background2: BRAND,
        color: "#ffffff",
        outline: true,
        radius: 6,
        fontSize: 15,
        gap: 10,
      };
  }
}

export function createColumn(width: number, blocks: Block[] = []): Column {
  return { width, blocks, background: "", pad: 0, radius: 0 };
}

/** Fills in anything a block saved by an older version of the builder is missing. */
export function normalizeBlock(block: Block): Block {
  return { ...createBlock(block.type), ...block } as Block;
}

export function createSection(widths: number[], blocks: Block[] = []): Section {
  return {
    id: newId("s"),
    columns: widths.map((width, i) => createColumn(width, i === 0 ? blocks : [])),
    background: "",
    gradientTo: "",
    gradientAngle: 90,
    backgroundImage: "",
    backgroundSize: "cover",
    backgroundPosition: "center",
    pad: box(16, 0),
    gap: 0,
    valign: "top",
    minHeight: 0,
    contentWidth: 100,
    borderWidth: 0,
    borderColor: "#e5e7eb",
    borderStyle: "solid",
    radius: 0,
    shadow: 0,
    hideOn: "none",
    stackOnMobile: true,
  };
}

export function blankDoc(): EmailDoc {
  return {
    settings: {
      bodyBackground: "#f3f4f6",
      contentBackground: "#ffffff",
      width: 600,
      fontFamily: "Arial, Helvetica, sans-serif",
      linkColor: BRAND,
      contentRadius: 0,
      outerPadding: 24,
      customCss: "",
    },
    sections: [],
  };
}

function make<T extends BlockType>(type: T, patch: Partial<Extract<Block, { type: T }>>): Block {
  return { ...createBlock(type), ...patch } as Block;
}

/** Ready-made sections the user can drop into an email. */
export const PRESETS: Array<{ id: string; label: string; hint: string; build: () => Section }> = [
  {
    id: "header",
    label: "Header",
    hint: "Brand bar with menu",
    build: () => {
      const s = createSection(
        [100],
        [
          make("heading", {
            text: "Sajivan",
            level: 2,
            fontSize: 22,
            align: "center",
            color: "#ffffff",
          }),
          make("menu", { color: "#ffffff", fontSize: 13, pad: box(4, 24) }),
        ],
      );
      s.background = BRAND;
      return s;
    },
  },
  {
    id: "hero",
    label: "Hero",
    hint: "Headline, text and button",
    build: () => {
      const s = createSection(
        [100],
        [
          make("heading", { text: "Something special, just for you", align: "center" }),
          make("text", {
            html: '<p style="text-align: center">Hi {{first_name}}, we picked something special for you in {{city}}. Enjoy <strong>20% off</strong> your next order this week only.</p>',
          }),
          make("button", { label: "Shop the sale", url: "https://sajivan.com/sale" }),
        ],
      );
      s.pad = box(28, 0);
      return s;
    },
  },
  {
    id: "features",
    label: "Two features",
    hint: "Two columns of text",
    build: () => {
      const s = createSection([50, 50]);
      s.columns[0]!.blocks = [
        make("heading", { text: "Pure ingredients", level: 3, fontSize: 18 }),
        make("text", { html: "<p>Sourced from trusted growers and tested in every batch.</p>" }),
      ];
      s.columns[1]!.blocks = [
        make("heading", { text: "Free delivery", level: 3, fontSize: 18 }),
        make("text", { html: "<p>On every order above ₹999, anywhere in India.</p>" }),
      ];
      return s;
    },
  },
  {
    id: "products",
    label: "Product row",
    hint: "Two product cards",
    build: () => {
      const s = createSection([50, 50]);
      s.columns[0]!.blocks = [
        make("product", { title: "Chyawanprash Gold", price: "₹649", oldPrice: "₹799" }),
      ];
      s.columns[1]!.blocks = [make("product", { title: "Ashwagandha Tablets", price: "₹399" })];
      return s;
    },
  },
  {
    id: "image-text",
    label: "Image + text",
    hint: "Picture beside a message",
    build: () => {
      const s = createSection([50, 50]);
      s.columns[0]!.blocks = [make("image", { pad: box(10, 16) })];
      s.columns[1]!.blocks = [
        make("heading", { text: "Made with care", level: 2, fontSize: 22, pad: box(6, 16) }),
        make("text", {
          html: "<p>Tell the story behind your product in a couple of friendly lines.</p>",
          pad: box(6, 16),
        }),
        make("button", { label: "Learn more", align: "left", pad: box(6, 16) }),
      ];
      s.valign = "middle";
      return s;
    },
  },
  {
    id: "offer",
    label: "Offer",
    hint: "Badge, coupon and button",
    build: () => {
      const s = createSection(
        [100],
        [
          make("badge", { label: "Limited offer" }),
          make("heading", { text: "20% off everything", align: "center" }),
          make("coupon", {}),
          make("button", { label: "Shop now", url: "https://sajivan.com/sale" }),
        ],
      );
      s.pad = box(28, 0);
      return s;
    },
  },
  {
    id: "testimonial",
    label: "Testimonial",
    hint: "Stars and a customer quote",
    build: () => {
      const s = createSection([100], [make("rating", {}), make("quote", {})]);
      s.background = "#f3f4f6";
      s.pad = box(24, 0);
      return s;
    },
  },
  {
    id: "footer",
    label: "Footer",
    hint: "Social links and unsubscribe",
    build: () =>
      createSection(
        [100],
        [
          make("divider", {}),
          make("social", {}),
          make("text", {
            fontSize: 12,
            color: "#6b7280",
            html: '<p style="text-align: center">You are receiving this email at {{email}}. <a href="{{unsubscribe_url}}">Unsubscribe</a></p>',
          }),
        ],
      ),
  },
];

export function buildPreset(id: string): Section | undefined {
  return PRESETS.find((p) => p.id === id)?.build();
}

export function starterDoc(title: string): EmailDoc {
  const doc = blankDoc();
  const sections = ["header", "hero", "features", "footer"].flatMap((id) => buildPreset(id) ?? []);
  const hero = sections[1]?.columns[0]?.blocks[0];
  if (hero?.type === "heading") hero.text = title;
  doc.sections = sections;
  return doc;
}

/** Brings a design saved by an older version of the builder up to the current shape. */
export function normalizeDoc(doc: EmailDoc): EmailDoc {
  type Legacy = { padY?: number; padX?: number; pad?: Box };
  const fixBlock = (raw: Block): Block[] => {
    if (!(raw.type in BLOCK_LABELS)) return [];
    const old = raw as Block & Legacy & { background?: string };
    const defaults = createBlock(raw.type);
    const merged = { ...defaults, ...raw } as Block & Record<string, unknown>;
    if (!old.pad)
      merged.pad = raw.type === "spacer" ? box(0, 0) : box(old.padY ?? 10, old.padX ?? 24);
    if (merged.type === "button") {
      const legacy = raw as unknown as Record<string, unknown>;
      // Older designs kept the button colour in `background` and its inner padding in padY/padX.
      if (typeof legacy["background2"] !== "string") {
        merged.background2 =
          typeof legacy["background"] === "string" && legacy["background"]
            ? legacy["background"]
            : BRAND;
        merged.background = "";
        merged.padY = 12;
        merged.padX = 28;
      }
    }
    if (
      merged.type === "heading" &&
      typeof (raw as unknown as Record<string, unknown>)["fontSize"] !== "number"
    ) {
      merged.fontSize = HEADING_SIZES[merged.level];
    }
    return [merged];
  };
  return {
    settings: { ...blankDoc().settings, ...doc.settings },
    sections: doc.sections.map((raw) => {
      const old = raw as Section & Legacy;
      const defaults = createSection([]);
      return {
        ...defaults,
        ...raw,
        pad: old.pad ?? box(old.padY ?? 16, old.padX ?? 0),
        columns: raw.columns.map((c) => ({
          ...createColumn(c.width),
          ...c,
          blocks: c.blocks.flatMap(fixBlock),
        })),
      };
    }),
  };
}

// ---------- lookups ----------

export interface BlockLocation {
  block: Block;
  sectionId: string;
  col: number;
  index: number;
}

export function findBlock(doc: EmailDoc, blockId: string): BlockLocation | undefined {
  for (const section of doc.sections) {
    for (let col = 0; col < section.columns.length; col++) {
      const blocks = section.columns[col]!.blocks;
      const index = blocks.findIndex((b) => b.id === blockId);
      if (index >= 0) return { block: blocks[index]!, sectionId: section.id, col, index };
    }
  }
  return undefined;
}

/** Every colour used in the design, most used first. */
export function docColors(doc: EmailDoc): string[] {
  const counts = new Map<string, number>();
  const visit = (value: unknown) => {
    if (typeof value === "string") {
      if (/^#[0-9a-f]{6}$/i.test(value))
        counts.set(value.toLowerCase(), (counts.get(value.toLowerCase()) ?? 0) + 1);
    } else if (Array.isArray(value)) value.forEach(visit);
    else if (typeof value === "object" && value !== null) Object.values(value).forEach(visit);
  };
  visit(doc);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([color]) => color);
}

/** Applies a complete visual theme while preserving every element, link and piece of content. */
export function applyTheme(doc: EmailDoc, themeId: string): EmailDoc {
  const theme = EMAIL_THEMES.find((item) => item.id === themeId);
  if (!theme) return doc;
  return {
    ...doc,
    settings: { ...doc.settings, ...theme.settings },
    sections: doc.sections.map((section) => {
      const coloured = Boolean(section.background || section.gradientTo);
      const foreground = coloured ? theme.onAccent : theme.text;
      const heading = coloured ? theme.onAccent : theme.heading;
      const blocks = (block: Block): Block => {
        switch (block.type) {
          case "heading":
            return { ...block, color: heading };
          case "text":
            return { ...block, color: foreground };
          case "button":
            return { ...block, background2: theme.accent, color: theme.onAccent };
          case "menu":
            return { ...block, color: foreground };
          case "social":
            return { ...block, color: theme.accent };
          case "product":
            return { ...block, accent: theme.accent, titleColor: heading };
          case "quote":
            return { ...block, color: heading, accent: coloured ? theme.onAccent : theme.accent };
          case "list":
            return { ...block, color: foreground };
          case "badge":
            return coloured
              ? { ...block, background2: theme.onAccent, color: theme.accent }
              : { ...block, background2: theme.accent, color: theme.onAccent };
          case "coupon":
          case "video":
            return { ...block, accent: theme.accent };
          case "buttons":
            return coloured
              ? { ...block, background2: theme.onAccent, color: theme.accent }
              : { ...block, background2: theme.accent, color: theme.onAccent };
          case "countdown":
            return coloured
              ? { ...block, fill: theme.onAccent, color: theme.accent, labelColor: theme.onAccent }
              : { ...block, fill: theme.accent, color: theme.onAccent, labelColor: theme.text };
          case "table":
            return {
              ...block,
              color: foreground,
              headerBackground: coloured ? theme.onAccent : theme.accent,
              headerColor: coloured ? theme.accent : theme.onAccent,
            };
          default:
            return block;
        }
      };
      return {
        ...section,
        background: coloured ? theme.accent : section.background,
        gradientTo: section.gradientTo ? theme.accent2 : "",
        columns: section.columns.map((column) => ({
          ...column,
          blocks: column.blocks.map(blocks),
        })),
      };
    }),
  };
}

// ---------- edits (all return a new document) ----------

function mapColumn(
  doc: EmailDoc,
  sectionId: string,
  col: number,
  fn: (blocks: Block[]) => Block[],
): EmailDoc {
  return {
    ...doc,
    sections: doc.sections.map((s) =>
      s.id !== sectionId
        ? s
        : {
            ...s,
            columns: s.columns.map((c, i) => (i === col ? { ...c, blocks: fn(c.blocks) } : c)),
          },
    ),
  };
}

export function cloneBlock(block: Block): Block {
  return { ...(JSON.parse(JSON.stringify(block)) as Block), id: newId("b") };
}

/** Copies a section with fresh ids so it can be reused without linking future edits. */
export function cloneSection(section: Section): Section {
  return {
    ...(JSON.parse(JSON.stringify(section)) as Section),
    id: newId("s"),
    columns: section.columns.map((column) => ({
      ...column,
      blocks: column.blocks.map(cloneBlock),
    })),
  };
}

export function cloneDoc(doc: EmailDoc): EmailDoc {
  return {
    settings: { ...doc.settings },
    sections: doc.sections.map(cloneSection),
  };
}

export function insertBlock(
  doc: EmailDoc,
  block: Block,
  sectionId: string,
  col: number,
  index: number,
): EmailDoc {
  return mapColumn(doc, sectionId, col, (blocks) => {
    const at = Math.max(0, Math.min(index, blocks.length));
    return [...blocks.slice(0, at), block, ...blocks.slice(at)];
  });
}

export function removeBlock(doc: EmailDoc, blockId: string): EmailDoc {
  const loc = findBlock(doc, blockId);
  if (!loc) return doc;
  return mapColumn(doc, loc.sectionId, loc.col, (blocks) => blocks.filter((b) => b.id !== blockId));
}

/** Moves a block to a slot; `index` is the slot position as seen before the move. */
export function moveBlock(
  doc: EmailDoc,
  blockId: string,
  sectionId: string,
  col: number,
  index: number,
): EmailDoc {
  const loc = findBlock(doc, blockId);
  if (!loc) return doc;
  const sameColumn = loc.sectionId === sectionId && loc.col === col;
  if (sameColumn && (index === loc.index || index === loc.index + 1)) return doc;
  const target = sameColumn && loc.index < index ? index - 1 : index;
  return insertBlock(removeBlock(doc, blockId), loc.block, sectionId, col, target);
}

/** Moves a block one place up (-1) or down (+1) inside its column. */
export function nudgeBlock(doc: EmailDoc, blockId: string, delta: -1 | 1): EmailDoc {
  const loc = findBlock(doc, blockId);
  if (!loc) return doc;
  const count =
    doc.sections.find((s) => s.id === loc.sectionId)?.columns[loc.col]?.blocks.length ?? 0;
  const slot = delta < 0 ? loc.index - 1 : loc.index + 2;
  if (slot < 0 || slot > count) return doc;
  return moveBlock(doc, blockId, loc.sectionId, loc.col, slot);
}

export function duplicateBlock(
  doc: EmailDoc,
  blockId: string,
): { doc: EmailDoc; id: string | null } {
  const loc = findBlock(doc, blockId);
  if (!loc) return { doc, id: null };
  const copy = cloneBlock(loc.block);
  return { doc: insertBlock(doc, copy, loc.sectionId, loc.col, loc.index + 1), id: copy.id };
}

export function updateBlock(doc: EmailDoc, block: Block): EmailDoc {
  const loc = findBlock(doc, block.id);
  if (!loc) return doc;
  return mapColumn(doc, loc.sectionId, loc.col, (blocks) =>
    blocks.map((b) => (b.id === block.id ? block : b)),
  );
}

const BASE_STYLE_KEYS = [
  "fontFamily",
  "pad",
  "background",
  "gradientTo",
  "gradientAngle",
  "borderWidth",
  "borderColor",
  "borderStyle",
  "boxRadius",
  "shadow",
  "boxWidth",
  "boxAlign",
  "margin",
  "mobileAlign",
];
const STYLE_KEYS: Record<BlockType, string[]> = {
  heading: [
    "level",
    "align",
    "color",
    "fontSize",
    "mobileFontSize",
    "weight",
    "lineHeight",
    "letterSpacing",
    "uppercase",
    "italic",
    "underline",
  ],
  text: ["fontSize", "mobileFontSize", "color", "lineHeight"],
  button: [
    "align",
    "background2",
    "color",
    "radius",
    "fullWidth",
    "fontSize",
    "padY",
    "padX",
    "strokeWidth",
    "strokeColor",
    "weight",
    "letterSpacing",
    "uppercase",
  ],
  image: ["width", "align", "radius"],
  divider: ["color", "thickness", "line", "width", "align"],
  spacer: ["height"],
  social: ["align", "color"],
  menu: ["align", "color", "fontSize", "gap"],
  product: ["align", "accent", "titleColor"],
  html: [],
  quote: ["align", "color", "accent", "fontSize", "italic"],
  coupon: ["align", "accent", "fill", "color", "radius"],
  video: ["accent", "radius"],
  list: ["marker", "color", "markerColor", "fontSize", "gap"],
  badge: ["align", "background2", "color", "fontSize", "radius", "uppercase"],
  rating: ["align", "color", "size"],
  countdown: ["align", "fill", "color", "labelColor", "radius"],
  table: ["header", "striped", "headerBackground", "headerColor", "color", "lineColor", "fontSize"],
  gallery: ["perRow", "gap", "radius"],
  buttons: ["align", "background2", "color", "outline", "radius", "fontSize", "gap"],
};

/** Copies the look of `source` onto `target`: spacing and box always, the rest when both are the same kind. */
export function applyStyle(target: Block, source: Block): Block {
  const keys =
    target.type === source.type
      ? [...BASE_STYLE_KEYS, ...STYLE_KEYS[target.type]]
      : BASE_STYLE_KEYS;
  const from = JSON.parse(JSON.stringify(source)) as Record<string, unknown>;
  const next = { ...target } as unknown as Record<string, unknown>;
  for (const key of keys) next[key] = from[key];
  return next as unknown as Block;
}

// ---------- one-click styles ----------

export interface BlockVariation {
  id: string;
  label: string;
  /** The fields this style sets; it may read the element to keep its colours. */
  apply: (block: Block) => Record<string, unknown>;
}

const plainBox = { background: "", gradientTo: "", borderWidth: 0, boxRadius: 0, shadow: 0 };

/** Box looks that work on every kind of element. */
export const BOX_VARIATIONS: BlockVariation[] = [
  { id: "plain", label: "Plain", apply: () => plainBox },
  {
    id: "card",
    label: "Card",
    apply: () => ({
      ...plainBox,
      background: "#ffffff",
      borderWidth: 1,
      borderColor: "#e5e7eb",
      borderStyle: "solid",
      boxRadius: 12,
      shadow: 8,
    }),
  },
  {
    id: "outlined",
    label: "Outlined",
    apply: () => ({
      ...plainBox,
      borderWidth: 2,
      borderColor: "#111827",
      borderStyle: "solid",
      boxRadius: 8,
    }),
  },
  {
    id: "soft",
    label: "Soft",
    apply: () => ({ ...plainBox, background: "#f3f4f6", boxRadius: 12 }),
  },
];

function buttonAccent(block: Block): string {
  if (block.type !== "button") return BRAND;
  const accent = block.strokeWidth > 0 ? block.strokeColor : block.background2;
  return accent.toLowerCase() === "#ffffff" ? BRAND : accent;
}
const filled = (radius: number) => (block: Block) => ({
  background2: buttonAccent(block),
  color: "#ffffff",
  strokeWidth: 0,
  radius,
});

const TYPE_VARIATIONS: Partial<Record<BlockType, BlockVariation[]>> = {
  button: [
    { id: "fill", label: "Fill", apply: filled(6) },
    {
      id: "outline",
      label: "Outline",
      apply: (block) => ({
        background2: "#ffffff",
        color: buttonAccent(block),
        strokeColor: buttonAccent(block),
        strokeWidth: 2,
        radius: 6,
      }),
    },
    { id: "pill", label: "Pill", apply: filled(40) },
    { id: "square", label: "Square", apply: filled(0) },
  ],
  image: [
    { id: "square", label: "Square", apply: () => ({ radius: 0 }) },
    { id: "rounded", label: "Rounded", apply: () => ({ radius: 16 }) },
    { id: "pill", label: "Pill", apply: () => ({ radius: 60 }) },
  ],
  heading: [
    {
      id: "plain",
      label: "Plain",
      apply: (block) => ({
        fontSize: block.type === "heading" ? HEADING_SIZES[block.level] : 22,
        weight: 700,
        letterSpacing: 0,
        uppercase: false,
        lineHeight: 1.25,
      }),
    },
    {
      id: "display",
      label: "Display",
      apply: () => ({
        fontSize: 40,
        weight: 800,
        letterSpacing: 0,
        uppercase: false,
        lineHeight: 1.1,
      }),
    },
    {
      id: "eyebrow",
      label: "Small caps",
      apply: () => ({
        fontSize: 13,
        weight: 700,
        letterSpacing: 2,
        uppercase: true,
        lineHeight: 1.3,
      }),
    },
  ],
  divider: [
    { id: "thin", label: "Thin", apply: () => ({ thickness: 1, line: "solid", width: 100 }) },
    { id: "thick", label: "Thick", apply: () => ({ thickness: 4, line: "solid", width: 100 }) },
    { id: "dashed", label: "Dashed", apply: () => ({ thickness: 2, line: "dashed", width: 100 }) },
    { id: "short", label: "Short", apply: () => ({ thickness: 3, line: "solid", width: 20 }) },
  ],
};

export function blockVariations(type: BlockType): BlockVariation[] {
  return TYPE_VARIATIONS[type] ?? [];
}

export function applyVariation(block: Block, variation: BlockVariation): Block {
  return { ...block, ...variation.apply(block) } as Block;
}

export function isVariationActive(block: Block, variation: BlockVariation): boolean {
  const current = block as unknown as Record<string, unknown>;
  return Object.entries(variation.apply(block)).every(
    ([key, value]) => String(current[key]).toLowerCase() === String(value).toLowerCase(),
  );
}

// ---------- styles for every element ----------

export interface GlobalStyles {
  /** Empty means the email's default font. */
  headingFont: string;
  headingColor: string;
  textColor: string;
  textSize: number;
  buttonColor: string;
  buttonTextColor: string;
  buttonRadius: number;
}

/** The look the first heading, text and button use, shown as the current choice. */
export function readGlobalStyles(doc: EmailDoc): GlobalStyles {
  const blocks = doc.sections.flatMap((s) => s.columns.flatMap((c) => c.blocks));
  const first = <T extends BlockType>(type: T) =>
    (blocks.find((b) => b.type === type) ?? createBlock(type)) as Extract<Block, { type: T }>;
  const heading = first("heading");
  const text = first("text");
  const button = first("button");
  return {
    headingFont: heading.fontFamily,
    headingColor: heading.color,
    textColor: text.color,
    textSize: text.fontSize,
    buttonColor: button.background2,
    buttonTextColor: button.color,
    buttonRadius: button.radius,
  };
}

/** Changes every heading, text and button at once; content and layout stay as they are. */
export function applyGlobalStyles(doc: EmailDoc, patch: Partial<GlobalStyles>): EmailDoc {
  const restyle = (block: Block): Block => {
    switch (block.type) {
      case "heading":
        return {
          ...block,
          fontFamily: patch.headingFont ?? block.fontFamily,
          color: patch.headingColor ?? block.color,
        };
      case "text":
        return {
          ...block,
          color: patch.textColor ?? block.color,
          fontSize: patch.textSize ?? block.fontSize,
        };
      case "list":
        return {
          ...block,
          color: patch.textColor ?? block.color,
          fontSize: patch.textSize ?? block.fontSize,
        };
      case "button":
      case "buttons":
        return {
          ...block,
          background2: patch.buttonColor ?? block.background2,
          color: patch.buttonTextColor ?? block.color,
          radius: patch.buttonRadius ?? block.radius,
        };
      default:
        return block;
    }
  };
  return {
    ...doc,
    sections: doc.sections.map((section) => ({
      ...section,
      columns: section.columns.map((column) => ({ ...column, blocks: column.blocks.map(restyle) })),
    })),
  };
}

export function insertSection(doc: EmailDoc, section: Section, index: number): EmailDoc {
  const at = Math.max(0, Math.min(index, doc.sections.length));
  return { ...doc, sections: [...doc.sections.slice(0, at), section, ...doc.sections.slice(at)] };
}

export function removeSection(doc: EmailDoc, sectionId: string): EmailDoc {
  return { ...doc, sections: doc.sections.filter((s) => s.id !== sectionId) };
}

/** Moves a section to a slot; `index` is the slot position as seen before the move. */
export function moveSection(doc: EmailDoc, sectionId: string, index: number): EmailDoc {
  const from = doc.sections.findIndex((s) => s.id === sectionId);
  if (from < 0 || index === from || index === from + 1) return doc;
  const section = doc.sections[from]!;
  return insertSection(removeSection(doc, sectionId), section, from < index ? index - 1 : index);
}

export function duplicateSection(doc: EmailDoc, sectionId: string): EmailDoc {
  const index = doc.sections.findIndex((s) => s.id === sectionId);
  const section = doc.sections[index];
  if (!section) return doc;
  return insertSection(doc, cloneSection(section), index + 1);
}

export function updateSection(doc: EmailDoc, sectionId: string, patch: SectionPatch): EmailDoc {
  return {
    ...doc,
    sections: doc.sections.map((s) => (s.id === sectionId ? { ...s, ...patch } : s)),
  };
}

/** Changes the column layout; elements of removed columns move into the last remaining column. */
export function setSectionLayout(doc: EmailDoc, sectionId: string, widths: number[]): EmailDoc {
  return {
    ...doc,
    sections: doc.sections.map((s) => {
      if (s.id !== sectionId) return s;
      const columns: Column[] = widths.map((width, i) => ({
        ...(s.columns[i] ?? createColumn(width)),
        width,
      }));
      const overflow = s.columns.slice(widths.length).flatMap((c) => c.blocks);
      const last = columns[columns.length - 1];
      if (last) last.blocks = [...last.blocks, ...overflow];
      return { ...s, columns };
    }),
  };
}

export function updateColumn(
  doc: EmailDoc,
  sectionId: string,
  col: number,
  patch: ColumnPatch,
): EmailDoc {
  return {
    ...doc,
    sections: doc.sections.map((s) =>
      s.id !== sectionId
        ? s
        : { ...s, columns: s.columns.map((c, i) => (i === col ? { ...c, ...patch } : c)) },
    ),
  };
}

/**
 * Drags the divider after column `col`: that column becomes `width` percent wide and its right
 * neighbour takes up the difference, so the other columns and the total stay unchanged.
 */
export function resizeColumns(
  doc: EmailDoc,
  sectionId: string,
  col: number,
  width: number,
): EmailDoc {
  const section = doc.sections.find((s) => s.id === sectionId);
  const left = section?.columns[col];
  const right = section?.columns[col + 1];
  if (!section || !left || !right) return doc;
  const total = left.width + right.width;
  if (total < MIN_COLUMN_WIDTH * 2) return doc;
  const round = (n: number) => Math.round(n * 100) / 100;
  const next = round(Math.max(MIN_COLUMN_WIDTH, Math.min(width, total - MIN_COLUMN_WIDTH)));
  if (next === left.width) return doc;
  return {
    ...doc,
    sections: doc.sections.map((s) =>
      s.id !== sectionId
        ? s
        : {
            ...s,
            columns: s.columns.map((c, i) =>
              i === col
                ? { ...c, width: next }
                : i === col + 1
                  ? { ...c, width: round(total - next) }
                  : c,
            ),
          },
    ),
  };
}

// ---------- rendering ----------

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Only web, mail and merge-tag links are kept; anything else (javascript: etc.) becomes "#". */
export function safeUrl(url: string): string {
  const value = url.trim();
  if (/^(https?:\/\/|mailto:|tel:|#|\{\{)/i.test(value)) return escapeHtml(value);
  return "#";
}

/** Image sources: web links, local app assets, and uploaded pictures only. */
function safeImage(url: string): string {
  const value = url.trim();
  return /^(https?:\/\/|data:image\/|\/(?!\/))/i.test(value) ? escapeHtml(value) : "";
}

/** Adds inline styles to the tags the text editor produces, as email clients ignore stylesheets. */
export function inlineTextStyles(html: string, linkColor: string): string {
  const styles: Record<string, string> = {
    p: "margin:0 0 12px",
    ul: "margin:0 0 12px;padding-left:22px",
    ol: "margin:0 0 12px;padding-left:22px",
    li: "margin:0",
    h2: "margin:0 0 10px;font-size:22px;line-height:1.3",
    h3: "margin:0 0 8px;font-size:18px;line-height:1.3",
    blockquote: "margin:0 0 12px;padding-left:12px;border-left:3px solid #d1d5db",
    a: `color:${linkColor};text-decoration:underline`,
  };
  return html.replace(
    /<(p|ul|ol|li|h2|h3|blockquote|a)(\s[^>]*)?>/g,
    (_match, tag: string, attrs: string | undefined) => {
      const base = styles[tag] ?? "";
      const rest = attrs ?? "";
      if (/style="/.test(rest)) return `<${tag}${rest.replace(/style="/, `style="${base};`)}>`;
      return `<${tag}${rest} style="${base}">`;
    },
  );
}

const padCss = (p: Box) => `${p.top}px ${p.right}px ${p.bottom}px ${p.left}px`;

export function gradientValue(from: string, to: string, angle: number): string {
  return from && to ? `linear-gradient(${angle}deg, ${from}, ${to})` : "";
}

export function shadowValue(size: number): string {
  if (!size) return "";
  const opacity = Math.min(0.28, 0.04 + size / 160).toFixed(2);
  return `0 ${Math.max(1, Math.round(size / 3))}px ${size}px rgba(17, 24, 39, ${opacity})`;
}

function imagePlaceholder(font: string): string {
  return `<div style="${font};padding:36px 12px;border:1px dashed #cbd5e1;background:#f8fafc;color:#94a3b8;font-size:13px;text-align:center">Image — add a link or upload a file</div>`;
}

/** Time left until `target`; the email shows it as it stood when the email was made. */
export function countdownParts(
  target: string,
  now: number,
): { days: number; hours: number; minutes: number; expired: boolean } {
  const end = new Date(target).getTime();
  const left = Number.isFinite(end) ? end - now : 0;
  if (left <= 0) return { days: 0, hours: 0, minutes: 0, expired: true };
  const minutes = Math.floor(left / 60_000);
  return {
    days: Math.floor(minutes / 1440),
    hours: Math.floor((minutes % 1440) / 60),
    minutes: minutes % 60,
    expired: false,
  };
}

function mobileTextClass(block: Block): string {
  return `sj-mobile-${block.id.replace(/[^a-z0-9_-]/gi, "")}`;
}

function blockInner(
  block: Block,
  settings: EmailSettings,
  canvas: boolean,
  mobile: boolean,
  mobileClass: string,
): string {
  const font = `font-family:${block.fontFamily || settings.fontFamily}`;
  switch (block.type) {
    case "heading": {
      const tag = `h${block.level}`;
      const size = mobile && block.mobileFontSize ? block.mobileFontSize : block.fontSize;
      const extra = `${block.letterSpacing ? `letter-spacing:${block.letterSpacing}px;` : ""}${block.uppercase ? "text-transform:uppercase;" : ""}${block.italic ? "font-style:italic;" : ""}${block.underline ? "text-decoration:underline;" : ""}`;
      return `<${tag}${mobileClass ? ` class="${mobileClass}"` : ""} style="margin:0;${font};font-size:${size}px;line-height:${block.lineHeight};font-weight:${block.weight};${extra}color:${block.color};text-align:${block.align}">${escapeHtml(block.text)}</${tag}>`;
    }
    case "text": {
      const size = mobile && block.mobileFontSize ? block.mobileFontSize : block.fontSize;
      return `<div${mobileClass ? ` class="${mobileClass}"` : ""} style="${font};font-size:${size}px;line-height:${block.lineHeight};color:${block.color}">${inlineTextStyles(block.html, settings.linkColor)}</div>`;
    }
    case "button": {
      const width = block.fullWidth ? "display:block;" : "display:inline-block;";
      const stroke = block.strokeWidth
        ? `border:${block.strokeWidth}px solid ${block.strokeColor};`
        : "";
      return `<div style="text-align:${block.align}"><a href="${safeUrl(block.url)}" style="${width}${font};background:${block.background2};color:${block.color};${stroke}padding:${block.padY}px ${block.padX}px;border-radius:${block.radius}px;font-size:${block.fontSize}px;font-weight:${block.weight};${block.letterSpacing ? `letter-spacing:${block.letterSpacing}px;` : ""}${block.uppercase ? "text-transform:uppercase;" : ""}text-decoration:none;text-align:center">${escapeHtml(block.label)}</a></div>`;
    }
    case "image": {
      const src = safeImage(block.src);
      if (!src) return canvas ? imagePlaceholder(font) : "";
      const img = `<img src="${src}" alt="${escapeHtml(block.alt)}" style="display:inline-block;width:${block.width}%;max-width:100%;height:auto;border:0;border-radius:${block.radius}px" />`;
      const body = block.href ? `<a href="${safeUrl(block.href)}">${img}</a>` : img;
      return `<div style="text-align:${block.align};font-size:0;line-height:0">${body}</div>`;
    }
    case "divider":
      return `<div style="text-align:${block.align};font-size:0;line-height:0"><div style="display:inline-block;width:${block.width}%;border-top:${block.thickness}px ${block.line} ${block.color};font-size:0;line-height:0">&nbsp;</div></div>`;
    case "spacer":
      return `<div style="height:${block.height}px;line-height:${block.height}px;font-size:0">&nbsp;</div>`;
    case "social": {
      const links = block.links
        .filter((l) => l.label.trim())
        .map(
          (l) =>
            `<a href="${safeUrl(l.url)}" style="display:inline-block;margin:0 4px 6px;padding:7px 14px;border-radius:999px;background:${block.color};color:#ffffff;${font};font-size:12px;font-weight:600;text-decoration:none">${escapeHtml(l.label)}</a>`,
        )
        .join("");
      return `<div style="text-align:${block.align}">${links}</div>`;
    }
    case "menu": {
      const half = Math.round(block.gap / 2);
      const links = block.links
        .filter((l) => l.label.trim())
        .map(
          (l) =>
            `<a href="${safeUrl(l.url)}" style="display:inline-block;margin:0 ${half}px;${font};font-size:${block.fontSize}px;font-weight:600;color:${block.color};text-decoration:none">${escapeHtml(l.label)}</a>`,
        )
        .join("");
      return `<div style="text-align:${block.align}">${links}</div>`;
    }
    case "product": {
      const src = safeImage(block.image);
      const image = src
        ? `<img src="${src}" alt="${escapeHtml(block.title)}" style="display:block;width:100%;max-width:100%;height:auto;border:0;border-radius:6px" />`
        : canvas
          ? imagePlaceholder(font)
          : "";
      const old = block.oldPrice
        ? ` <span style="margin-left:6px;font-weight:400;color:#9ca3af;text-decoration:line-through">${escapeHtml(block.oldPrice)}</span>`
        : "";
      const description = block.description
        ? `<div style="margin:0 0 8px;font-size:13px;line-height:1.5;color:#6b7280">${escapeHtml(block.description)}</div>`
        : "";
      const price = block.price
        ? `<div style="margin:0 0 12px;font-size:15px;font-weight:700;color:#111827">${escapeHtml(block.price)}${old}</div>`
        : "";
      const button = block.buttonLabel
        ? `<a href="${safeUrl(block.url)}" style="display:inline-block;background:${block.accent};color:#ffffff;padding:9px 18px;border-radius:6px;font-size:13px;font-weight:600;text-decoration:none">${escapeHtml(block.buttonLabel)}</a>`
        : "";
      return `<div style="${font};text-align:${block.align}">${image}<div style="margin:12px 0 4px;font-size:16px;line-height:1.3;font-weight:700;color:${block.titleColor}">${escapeHtml(block.title)}</div>${description}${price}${button}</div>`;
    }
    case "html":
      return block.code;
    case "quote": {
      const author = block.author
        ? `<div style="margin-top:12px;font-size:13px;font-weight:700;color:${block.color}">${escapeHtml(block.author)}</div>`
        : "";
      const role = block.role
        ? `<div style="margin-top:2px;font-size:12px;color:#6b7280">${escapeHtml(block.role)}</div>`
        : "";
      return `<div style="${font};text-align:${block.align}"><div style="font-family:Georgia,'Times New Roman',serif;font-size:44px;line-height:28px;padding-top:14px;color:${block.accent}">&ldquo;</div><div style="font-size:${block.fontSize}px;line-height:1.5;${block.italic ? "font-style:italic;" : ""}color:${block.color}">${escapeHtml(block.text)}</div>${author}${role}</div>`;
    }
    case "coupon": {
      const title = block.title
        ? `<div style="font-size:13px;color:${block.color}">${escapeHtml(block.title)}</div>`
        : "";
      const note = block.note
        ? `<div style="font-size:12px;color:#6b7280">${escapeHtml(block.note)}</div>`
        : "";
      return `<div style="${font};text-align:${block.align}"><div style="display:inline-block;min-width:60%;padding:18px 24px;border:2px dashed ${block.accent};border-radius:${block.radius}px;background:${block.fill};text-align:center">${title}<div style="margin:6px 0;font-size:26px;line-height:1.2;font-weight:800;letter-spacing:3px;color:${block.accent}">${escapeHtml(block.code)}</div>${note}</div></div>`;
    }
    case "video": {
      const src = safeImage(block.thumbnail);
      const href = safeUrl(block.url);
      const image = src
        ? `<a href="${href}"><img src="${src}" alt="${escapeHtml(block.alt)}" style="display:block;width:100%;max-width:100%;height:auto;border:0;border-radius:${block.radius}px" /></a>`
        : canvas
          ? imagePlaceholder(font).replace("Image —", "Video picture —")
          : "";
      const button = block.label
        ? `<div style="margin-top:12px"><a href="${href}" style="display:inline-block;${font};background:${block.accent};color:#ffffff;padding:10px 20px;border-radius:999px;font-size:14px;font-weight:600;text-decoration:none">&#9654;&nbsp; ${escapeHtml(block.label)}</a></div>`
        : "";
      return image || button ? `<div style="text-align:center">${image}${button}</div>` : "";
    }
    case "list": {
      const markers: Record<ListMarker, string> = {
        check: "&#10003;",
        dot: "&bull;",
        arrow: "&rarr;",
        number: "",
      };
      const rows = block.items
        .filter((item) => item.trim())
        .map(
          (item, i) =>
            `<tr><td valign="top" style="padding:0 10px ${block.gap}px 0;${font};font-size:${block.fontSize}px;line-height:1.5;font-weight:700;color:${block.markerColor};white-space:nowrap">${block.marker === "number" ? `${i + 1}.` : markers[block.marker]}</td><td valign="top" style="padding:0 0 ${block.gap}px;${font};font-size:${block.fontSize}px;line-height:1.5;color:${block.color}">${escapeHtml(item)}</td></tr>`,
        )
        .join("");
      return rows
        ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0">${rows}</table>`
        : "";
    }
    case "badge":
      return `<div style="text-align:${block.align}"><span style="display:inline-block;${font};padding:5px 12px;border-radius:${block.radius}px;background:${block.background2};color:${block.color};font-size:${block.fontSize}px;line-height:1.3;font-weight:700;letter-spacing:0.5px;${block.uppercase ? "text-transform:uppercase;" : ""}">${escapeHtml(block.label)}</span></div>`;
    case "rating": {
      const full = Math.max(0, Math.min(5, Math.round(block.value)));
      const label = block.label
        ? `<span style="${font};margin-left:8px;font-size:13px;color:#6b7280;vertical-align:middle">${escapeHtml(block.label)}</span>`
        : "";
      return `<div style="text-align:${block.align}"><span style="font-size:${block.size}px;line-height:1.2;letter-spacing:2px;vertical-align:middle;color:${block.color}">${"&#9733;".repeat(full)}<span style="color:#d1d5db">${"&#9733;".repeat(5 - full)}</span></span>${label}</div>`;
    }
    case "countdown": {
      const left = countdownParts(block.target, Date.now());
      const title = block.title
        ? `<div style="margin-bottom:10px;font-size:14px;font-weight:600;color:${block.labelColor}">${escapeHtml(block.title)}</div>`
        : "";
      if (left.expired) {
        return `<div style="${font};text-align:${block.align};font-size:16px;font-weight:700;color:${block.labelColor}">${escapeHtml(block.expired)}</div>`;
      }
      const cell = (value: number, unit: string) =>
        `<td align="center" style="padding:0 4px"><div style="min-width:54px;padding:12px 8px;border-radius:${block.radius}px;background:${block.fill};color:${block.color};font-size:26px;line-height:1.1;font-weight:800">${String(value).padStart(2, "0")}</div><div style="margin-top:6px;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:${block.labelColor}">${unit}</div></td>`;
      const side =
        block.align === "left" ? "0 auto 0 0" : block.align === "right" ? "0 0 0 auto" : "0 auto";
      return `<div style="${font};text-align:${block.align}">${title}<table role="presentation" align="${block.align}" cellpadding="0" cellspacing="0" border="0" style="margin:${side}"><tr>${cell(left.days, "Days")}${cell(left.hours, "Hours")}${cell(left.minutes, "Minutes")}</tr></table></div>`;
    }
    case "table": {
      const rows = block.rows.filter((row) => row.some((value) => value.trim()));
      if (!rows.length) return "";
      const width = Math.max(...rows.map((row) => row.length));
      const body = rows
        .map((row, r) => {
          const head = block.header && r === 0;
          const stripe = !head && block.striped && (r - (block.header ? 1 : 0)) % 2 === 1;
          const cells = Array.from({ length: width }, (_, c) => {
            const style = `padding:10px 12px;border-bottom:1px solid ${block.lineColor};${font};font-size:${block.fontSize}px;line-height:1.4;text-align:${c === 0 ? "left" : "right"};${head ? `font-weight:700;background:${block.headerBackground};color:${block.headerColor}` : `color:${block.color}${stripe ? ";background:#f9fafb" : ""}`}`;
            return `<${head ? "th" : "td"} style="${style}">${escapeHtml(row[c] ?? "")}</${head ? "th" : "td"}>`;
          }).join("");
          return `<tr>${cells}</tr>`;
        })
        .join("");
      return `<table width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse">${body}</table>`;
    }
    case "gallery": {
      const perRow = Math.max(1, Math.min(4, Math.round(block.perRow)));
      const shown = block.images.filter((image) => canvas || safeImage(image.src));
      if (!shown.length) return "";
      const half = block.gap / 2;
      const rows: string[] = [];
      for (let i = 0; i < shown.length; i += perRow) {
        const cells = Array.from({ length: perRow }, (_, c) => {
          const image = shown[i + c];
          const src = image ? safeImage(image.src) : "";
          const picture =
            image && src
              ? `<img src="${src}" alt="${escapeHtml(image.alt)}" style="display:block;width:100%;max-width:100%;height:auto;border:0;border-radius:${block.radius}px" />`
              : image && canvas
                ? imagePlaceholder(font)
                : "";
          const body =
            image?.href && picture ? `<a href="${safeUrl(image.href)}">${picture}</a>` : picture;
          return `<td width="${(100 / perRow).toFixed(2)}%" valign="top" style="padding:${half}px">${body}</td>`;
        }).join("");
        rows.push(`<tr>${cells}</tr>`);
      }
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows.join("")}</table>`;
    }
    case "buttons": {
      const half = Math.round(block.gap / 2);
      const links = block.items
        .filter((item) => item.label.trim())
        .map((item, i) => {
          const outlined = block.outline && i > 0;
          return `<a href="${safeUrl(item.url)}" style="display:inline-block;margin:0 ${half}px 8px;${font};padding:11px 22px;border-radius:${block.radius}px;border:2px solid ${block.background2};background:${outlined ? "transparent" : block.background2};color:${outlined ? block.background2 : block.color};font-size:${block.fontSize}px;font-weight:600;text-decoration:none">${escapeHtml(item.label)}</a>`;
        })
        .join("");
      return links ? `<div style="text-align:${block.align}">${links}</div>` : "";
    }
  }
}

function hideAttrs(hideOn: HideOn, canvas: boolean, shown: string): { cls: string; style: string } {
  if (canvas || hideOn === "none") return { cls: "", style: "" };
  if (hideOn === "mobile") return { cls: "sj-hide-mobile", style: "" };
  return { cls: `sj-show-mobile-${shown}`, style: "display:none;mso-hide:all;" };
}

export function renderBlockHtml(
  block: Block,
  settings: EmailSettings,
  options: { canvas?: boolean; mobile?: boolean } = {},
): string {
  const canvas = options.canvas ?? false;
  const phone = (options.mobile ?? false) && block.mobileAlign !== "";
  if (phone && "align" in block && block.mobileAlign)
    block = { ...block, align: block.mobileAlign } as Block;
  const mobileClass =
    !canvas && (block.type === "heading" || block.type === "text") && block.mobileFontSize > 0
      ? mobileTextClass(block)
      : "";
  const inner = blockInner(block, settings, canvas, options.mobile ?? false, mobileClass);
  if (!inner) return "";
  const hide = hideAttrs(block.hideOn, canvas, "table");
  const gradient = gradientValue(block.background, block.gradientTo, block.gradientAngle);
  const shadow = shadowValue(block.shadow);
  const boxStyle =
    `padding:${padCss(block.pad)}` +
    (block.background ? `;background-color:${block.background}` : "") +
    (gradient ? `;background-image:${gradient}` : "") +
    (block.borderWidth
      ? `;border:${block.borderWidth}px ${block.borderStyle} ${block.borderColor}`
      : "") +
    (block.boxRadius ? `;border-radius:${block.boxRadius}px` : "") +
    (shadow ? `;box-shadow:${shadow}` : "") +
    (phone ? `;text-align:${block.mobileAlign}` : "");
  const narrow = block.boxWidth < 100;
  const margin =
    block.boxAlign === "left" ? "0 auto 0 0" : block.boxAlign === "right" ? "0 0 0 auto" : "0 auto";
  const size = narrow ? `width:${block.boxWidth}%;margin:${margin};` : "";
  const classes = [
    hide.cls,
    safeClassNames(block.cssClass),
    !canvas && block.mobileAlign ? `sj-ma-${block.mobileAlign}` : "",
  ]
    .filter(Boolean)
    .join(" ");
  const cls = classes ? ` class="${classes}"` : "";
  const m = block.margin;
  const spaced = m.top || m.right || m.bottom || m.left;
  const boxed = `<table${spaced ? "" : cls} role="presentation" width="${narrow ? `${block.boxWidth}%` : "100%"}"${narrow ? ` align="${block.boxAlign}"` : ""} cellpadding="0" cellspacing="0" border="0" style="${spaced ? "" : hide.style}${size}border-collapse:separate"><tr><td style="${boxStyle}">${inner}</td></tr></table>`;
  if (!spaced) return boxed;
  return `<table${cls} role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="${hide.style}border-collapse:separate"><tr><td style="padding:${padCss(m)}">${boxed}</td></tr></table>`;
}

/** Keeps only characters that are safe inside a class attribute. */
export function safeClassNames(value: string): string {
  return value
    .replace(/[^a-z0-9_ -]/gi, "")
    .trim()
    .replace(/\s+/g, " ");
}

/** Custom CSS can never close the style tag or open another one. */
export function safeCss(css: string): string {
  return css.replace(/</g, "").trim();
}

function mobileTextRules(doc: EmailDoc): string {
  return doc.sections
    .flatMap((section) => section.columns.flatMap((column) => column.blocks))
    .flatMap((block) =>
      (block.type === "heading" || block.type === "text") && block.mobileFontSize > 0
        ? `.${mobileTextClass(block)}{font-size:${block.mobileFontSize}px!important}`
        : [],
    )
    .join("\n");
}

export function renderEmailHtml(doc: EmailDoc, meta: { title: string; preheader: string }): string {
  const { settings } = doc;
  const sections = doc.sections
    .map((section) => {
      const half = section.gap / 2;
      const last = section.columns.length - 1;
      const columns = section.columns
        .map((c, i) => {
          const gap = section.gap
            ? `padding:0 ${i === last ? 0 : half}px 0 ${i === 0 ? 0 : half}px;`
            : "";
          const blocks = c.blocks.map((b) => renderBlockHtml(b, settings)).join("");
          const styled = c.background || c.pad || c.radius;
          const inner = styled
            ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate"><tr><td style="${c.background ? `background-color:${c.background};` : ""}padding:${c.pad}px;border-radius:${c.radius}px">${blocks}</td></tr></table>`
            : blocks;
          return `<td${section.stackOnMobile ? ' class="sj-col"' : ""} width="${c.width}%" valign="${section.valign}" style="width:${c.width}%;${gap}vertical-align:${section.valign}">${inner}</td>`;
        })
        .join("");
      const image = safeImage(section.backgroundImage);
      const gradient = gradientValue(section.background, section.gradientTo, section.gradientAngle);
      const shadow = shadowValue(section.shadow);
      const background =
        (section.background ? `background-color:${section.background};` : "") +
        (gradient ? `background-image:${gradient};` : "") +
        (image
          ? `background-image:url('${image}');background-size:${section.backgroundSize};background-position:${section.backgroundPosition};background-repeat:no-repeat;`
          : "");
      const box =
        (section.borderWidth
          ? `border:${section.borderWidth}px ${section.borderStyle} ${section.borderColor};`
          : "") +
        (section.radius ? `border-radius:${section.radius}px;` : "") +
        (shadow ? `box-shadow:${shadow};` : "");
      const hide = hideAttrs(section.hideOn, false, "row");
      return `<tr${hide.cls ? ` class="${hide.cls}"` : ""}${hide.style ? ` style="${hide.style}"` : ""}><td${section.minHeight ? ` height="${section.minHeight}" valign="${section.valign}"` : ""} style="${background}${box}${section.minHeight ? `height:${section.minHeight}px;vertical-align:${section.valign};` : ""}padding:${padCss(section.pad)}"><table class="sj-inner" role="presentation" width="${section.contentWidth}%" align="center" cellpadding="0" cellspacing="0" border="0" style="width:${section.contentWidth}%;margin:0 auto"><tr>${columns}</tr></table></td></tr>`;
    })
    .join("\n");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(meta.title)}</title>
<style>
body{margin:0;padding:0}
@media (max-width:620px){
.sj-col{display:block!important;width:100%!important;padding-left:0!important;padding-right:0!important}
.sj-inner{width:100%!important}
.sj-hide-mobile{display:none!important}
.sj-show-mobile-table{display:table!important}
.sj-show-mobile-row{display:table-row!important}
.sj-ma-left,.sj-ma-left *{text-align:left!important}
.sj-ma-center,.sj-ma-center *{text-align:center!important}
.sj-ma-right,.sj-ma-right *{text-align:right!important}
${mobileTextRules(doc)}
}
${safeCss(settings.customCss)}
</style>
</head>
<body style="margin:0;padding:0;background:${settings.bodyBackground}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(meta.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${settings.bodyBackground}"><tr><td align="center" style="padding:${settings.outerPadding}px 12px">
 <table role="presentation" width="${settings.width}" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:${settings.width}px;background:${settings.contentBackground};border-radius:${settings.contentRadius}px">
${sections}
</table>
</td></tr></table>
</body>
</html>`;
}

/** Replaces {{tags}} with a contact's values; unknown tags stay visible as [tag]. */
export function applyMergeTags(text: string, contact: Record<string, string>): string {
  return text.replace(/\{\{\s*([a-z_]+)\s*\}\}/gi, (_match, key: string) => {
    if (key === "unsubscribe_url") return "#unsubscribe";
    if (key === "company") return "Sajivan";
    const value = contact[key];
    return value ? escapeHtml(value) : `[${key}]`;
  });
}

export const MAILCHIMP_MERGE_TAGS: Record<string, string> = {
  first_name: "*|FNAME|*",
  last_name: "*|LNAME|*",
  email: "*|EMAIL|*",
  phone: "*|PHONE|*",
  city: "*|CITY|*",
  company: "*|LIST:COMPANY|*",
  unsubscribe_url: "*|UNSUB|*",
};

/** Converts the builder's readable tags when exporting HTML or plain text for Mailchimp. */
export function toMailchimpMergeTags(text: string): string {
  return text.replace(/\{\{\s*([a-z_]+)\s*\}\}/gi, (match, key: string) => {
    return MAILCHIMP_MERGE_TAGS[key.toLowerCase()] ?? match;
  });
}

function decodeTextEntities(value: string): string {
  const named: Record<string, string> = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: " ",
  };
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity, code: string) => {
    const lower = code.toLowerCase();
    const point = lower.startsWith("#x")
      ? Number.parseInt(lower.slice(2), 16)
      : lower.startsWith("#")
        ? Number.parseInt(lower.slice(1), 10)
        : null;
    if (point === null) return named[lower] ?? entity;
    return point >= 0 && point <= 0x10ffff ? String.fromCodePoint(point) : entity;
  });
}

/** Converts editor rich text to readable plain text without using a browser DOM. */
export function htmlToText(html: string): string {
  return decodeTextEntities(
    html
      .replace(
        /<a\b[^>]*href=(?:"([^"]*)"|'([^']*)')[^>]*>([\s\S]*?)<\/a>/gi,
        (_match, double: string | undefined, single: string | undefined, label: string) =>
          `${label} (${double ?? single ?? ""})`,
      )
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<li\b[^>]*>/gi, "• ")
      .replace(/<\/(p|div|li|h[1-6]|blockquote|tr)>/gi, "\n")
      .replace(/<[^>]+>/g, ""),
  )
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function linkText(link: LinkItem): string {
  return link.url && link.url !== "https://" ? `${link.label}: ${link.url}` : link.label;
}

function blockText(block: Block): string {
  switch (block.type) {
    case "heading":
      return block.text;
    case "text":
      return htmlToText(block.html);
    case "button":
      return linkText(block);
    case "image":
      return [block.alt, block.href].filter(Boolean).join(": ");
    case "divider":
      return "----------------------------------------";
    case "spacer":
      return "";
    case "social":
    case "menu":
      return block.links.map(linkText).join("\n");
    case "product":
      return [
        block.title,
        block.description,
        [block.price, block.oldPrice ? `(was ${block.oldPrice})` : ""].filter(Boolean).join(" "),
        block.buttonLabel ? linkText({ label: block.buttonLabel, url: block.url }) : "",
      ]
        .filter(Boolean)
        .join("\n");
    case "html":
      return htmlToText(block.code);
    case "quote":
      return [block.text, [block.author, block.role].filter(Boolean).join(" — ")]
        .filter(Boolean)
        .join("\n");
    case "coupon":
      return [block.title, `Code: ${block.code}`, block.note].filter(Boolean).join("\n");
    case "video":
      return [block.alt, block.label ? linkText({ label: block.label, url: block.url }) : ""]
        .filter(Boolean)
        .join("\n");
    case "list":
      return block.items
        .map((item, index) => `${block.marker === "number" ? `${index + 1}.` : "•"} ${item}`)
        .join("\n");
    case "badge":
      return block.label;
    case "rating":
      return [`${block.value} out of 5 stars`, block.label].filter(Boolean).join(" — ");
    case "countdown":
      return [block.title, `Ends: ${block.target}`].filter(Boolean).join("\n");
    case "table":
      return block.rows.map((row) => row.join(" | ")).join("\n");
    case "gallery":
      return block.images
        .map((image) => [image.alt, image.href].filter(Boolean).join(": "))
        .filter(Boolean)
        .join("\n");
    case "buttons":
      return block.items.map(linkText).join("\n");
  }
}

/** A clean text-only alternative for inboxes and readers that do not show HTML email. */
export function renderEmailText(doc: EmailDoc): string {
  return `${doc.sections
    .map((section) =>
      section.columns
        .flatMap((column) => column.blocks)
        .map(blockText)
        .filter(Boolean)
        .join("\n\n"),
    )
    .filter(Boolean)
    .join("\n\n----------------------------------------\n\n")}\n`;
}

// ---------- ready-made emails ----------

export interface EmailStarter {
  id: string;
  label: string;
  hint: string;
  subject: string;
  preheader: string;
  build: () => EmailDoc;
}

function starter(themeId: string, sections: Array<Section | undefined>): EmailDoc {
  const doc = blankDoc();
  doc.sections = sections.flatMap((section) => section ?? []);
  return themeId ? applyTheme(doc, themeId) : doc;
}

function single(blocks: Block[], pad = box(20, 0)): Section {
  const section = createSection([100], blocks);
  section.pad = pad;
  return section;
}

/** Complete emails to start from. All wording is sample text for the user to replace. */
export const EMAIL_STARTERS: EmailStarter[] = [
  {
    id: "newsletter",
    label: "Newsletter",
    hint: "Lead story, two short stories and a footer",
    subject: "{{first_name}}, here is what's new this month",
    preheader: "Fresh stories and updates, hand-picked for you.",
    build: () =>
      starter("", [
        buildPreset("header"),
        single([
          make("badge", { label: "This month" }),
          make("heading", { text: "Your monthly round-up", align: "center" }),
          make("text", {
            html: '<p style="text-align: center">Hi {{first_name}}, here are the stories we think you will enjoy most.</p>',
          }),
        ]),
        buildPreset("image-text"),
        buildPreset("features"),
        single([make("button", { label: "Read all stories", url: "https://" })]),
        buildPreset("footer"),
      ]),
  },
  {
    id: "sale",
    label: "Sale",
    hint: "Countdown, coupon code and products",
    subject: "{{first_name}}, your 20% off ends soon",
    preheader: "Use the code inside before the timer runs out.",
    build: () =>
      starter("", [
        buildPreset("header"),
        buildPreset("hero"),
        single([make("countdown", {}), make("coupon", {})]),
        buildPreset("products"),
        single([make("buttons", {})]),
        buildPreset("footer"),
      ]),
  },
  {
    id: "welcome",
    label: "Welcome",
    hint: "Greeting, three next steps and a button",
    subject: "Welcome to {{company}}, {{first_name}}",
    preheader: "Three quick steps to get started.",
    build: () =>
      starter("fresh-green", [
        buildPreset("header"),
        single(
          [
            make("heading", { text: "Welcome aboard, {{first_name}}", align: "center" }),
            make("text", {
              html: '<p style="text-align: center">We are glad you are here. Here is how to get the most out of your first week.</p>',
            }),
          ],
          box(28, 0),
        ),
        single([
          make("list", {
            marker: "number",
            items: ["Complete your profile", "Browse this week's picks", "Place your first order"],
          }),
          make("button", { label: "Get started", url: "https://" }),
        ]),
        buildPreset("testimonial"),
        buildPreset("footer"),
      ]),
  },
  {
    id: "order",
    label: "Order receipt",
    hint: "Thank-you note with an order table",
    subject: "Thanks for your order, {{first_name}}",
    preheader: "Here is a summary of what you bought.",
    build: () =>
      starter("", [
        buildPreset("header"),
        single([
          make("heading", { text: "Thank you for your order", level: 2, fontSize: 22 }),
          make("text", {
            html: "<p>Hi {{first_name}}, we have received your order and are getting it ready.</p>",
          }),
          make("table", {
            rows: [
              ["Item", "Qty", "Price"],
              ["Product name", "1", "₹499"],
              ["Another product", "2", "₹998"],
              ["Total", "", "₹1,497"],
            ],
          }),
          make("button", { label: "Track my order", url: "https://", align: "left" }),
        ]),
        buildPreset("footer"),
      ]),
  },
  {
    id: "announcement",
    label: "Announcement",
    hint: "Bold headline, picture gallery and two buttons",
    subject: "Something new from {{company}}",
    preheader: "Take a first look.",
    build: () =>
      starter("bold-mono", [
        buildPreset("header"),
        single(
          [
            make("badge", { label: "Just launched" }),
            make("heading", { text: "Meet our newest arrival", align: "center", fontSize: 34 }),
            make("text", {
              html: '<p style="text-align: center">A short line about what is new and why it matters to your reader.</p>',
            }),
          ],
          box(32, 0),
        ),
        single([make("gallery", {}), make("buttons", {})]),
        buildPreset("footer"),
      ]),
  },
];

export function buildStarter(id: string): EmailDoc | undefined {
  return EMAIL_STARTERS.find((item) => item.id === id)?.build();
}

// ---------- checks before sending ----------

export const MERGE_TAGS = [
  "first_name",
  "last_name",
  "email",
  "phone",
  "city",
  "company",
  "order_id",
  "discount_code",
  "unsubscribe_url",
];
export const SUBJECT_MAX = 60;
/** Gmail cuts off emails larger than this. */
export const MAX_EMAIL_BYTES = 102_000;

export interface EmailIssue {
  id: string;
  level: "error" | "warning";
  message: string;
  /** Where to send the user to fix it. */
  target: { kind: "block" | "section"; id: string } | { kind: "email" };
}

const noLink = (url: string) => /^(https?:\/\/|#)?$/i.test(url.trim());

export const MIN_CONTRAST = 4.5;

/** WCAG contrast ratio for two six-digit hex colours; unsupported colours return null. */
export function contrastRatio(foreground: string, background: string): number | null {
  const luminance = (color: string): number | null => {
    if (!/^#[0-9a-f]{6}$/i.test(color)) return null;
    const channels = [1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16) / 255);
    const linear = channels.map((value) =>
      value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
    );
    return (linear[0] ?? 0) * 0.2126 + (linear[1] ?? 0) * 0.7152 + (linear[2] ?? 0) * 0.0722;
  };
  const first = luminance(foreground);
  const second = luminance(background);
  if (first === null || second === null) return null;
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

/** Problems to fix before the email goes out: errors first, then warnings. */
export function checkEmail(
  doc: EmailDoc,
  meta: { subject: string; preheader: string; extraVariables?: string[] },
): EmailIssue[] {
  const allowedTags = new Set([
    ...MERGE_TAGS,
    ...(meta.extraVariables ?? []).map((v) => v.toLowerCase()),
  ]);
  const issues: EmailIssue[] = [];
  const add = (level: EmailIssue["level"], message: string, target: EmailIssue["target"]) =>
    issues.push({ id: `${issues.length}`, level, message, target });
  const email = { kind: "email" } as const;

  if (!meta.subject.trim()) add("error", "The email has no subject line.", email);
  else if (meta.subject.length > SUBJECT_MAX)
    add(
      "warning",
      `The subject line is longer than ${SUBJECT_MAX} characters and may be cut off.`,
      email,
    );
  if (!meta.preheader.trim()) add("warning", "Add preview text so inboxes show a summary.", email);

  const contexts = doc.sections.flatMap((section) =>
    section.columns.flatMap((column) => column.blocks.map((block) => ({ block, section, column }))),
  );
  const blocks = contexts.map((context) => context.block);
  if (!blocks.length) add("error", "The email is empty. Add at least one element.", email);

  for (const section of doc.sections) {
    if (blocks.length && section.columns.some((c) => c.blocks.length === 0))
      add("warning", "This section has an empty column.", { kind: "section", id: section.id });
  }

  for (const { block, section, column } of contexts) {
    const at = { kind: "block", id: block.id } as const;
    const name = BLOCK_LABELS[block.type];
    switch (block.type) {
      case "image":
        if (!safeImage(block.src))
          add("error", "This image has no picture, so it will not be sent.", at);
        else if (!block.alt.trim())
          add("warning", "This image has no description for people who cannot see it.", at);
        break;
      case "button":
      case "video":
      case "product":
        if (noLink(block.url)) add("error", `This ${name.toLowerCase()} has no link.`, at);
        break;
      case "buttons":
        if (block.items.some((item) => item.label.trim() && noLink(item.url)))
          add("error", "A button in this row has no link.", at);
        break;
      case "menu":
      case "social":
        if (block.links.some((link) => link.label.trim() && noLink(link.url)))
          add("warning", `A link in this ${name.toLowerCase()} has no address.`, at);
        break;
      case "gallery":
        if (block.images.some((image) => !safeImage(image.src)))
          add("error", "A picture in this gallery is missing, so it will not be sent.", at);
        else if (block.images.some((image) => !image.alt.trim()))
          add("warning", "A gallery picture has no description.", at);
        break;
      case "coupon":
        if (!block.code.trim()) add("error", "This coupon has no code.", at);
        break;
      case "countdown":
        if (countdownParts(block.target, Date.now()).expired)
          add("warning", "This countdown's end date has already passed.", at);
        break;
      default:
        break;
    }

    const contrastWarning = (foreground: string, background: string, label: string) => {
      const ratio = contrastRatio(foreground, background);
      if (ratio !== null && ratio < MIN_CONTRAST)
        add(
          "warning",
          `${label} has low contrast (${ratio.toFixed(2)}:1). Aim for at least ${MIN_CONTRAST}:1.`,
          at,
        );
    };
    if (block.type === "button" || block.type === "badge")
      contrastWarning(block.color, block.background2, `${name} text`);
    if (block.type === "countdown") contrastWarning(block.color, block.fill, "Countdown numbers");
    if (block.type === "table" && block.header)
      contrastWarning(block.headerColor, block.headerBackground, "Table heading text");
    if (block.type === "heading" || block.type === "text") {
      // Gradients and image backgrounds vary across the element, so do not report a guessed ratio.
      if (!block.gradientTo && !section.gradientTo && !section.backgroundImage) {
        const background = [
          block.background,
          column.background,
          section.background,
          doc.settings.contentBackground,
        ].find((color) => /^#[0-9a-f]{6}$/i.test(color));
        if (background) contrastWarning(block.color, background, `${name} text`);
      }
    }

    const unknown = new Set<string>();
    for (const match of JSON.stringify(block).matchAll(
      /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/gi,
    )) {
      const tag = match[1]?.toLowerCase();
      if (tag && !allowedTags.has(tag)) unknown.add(tag);
    }
    if (unknown.size)
      add("error", `Unknown variable: ${[...unknown].map((tag) => `{{${tag}}}`).join(", ")}.`, at);
  }

  if (blocks.length && !JSON.stringify(doc).includes("{{unsubscribe_url}}"))
    add(
      "warning",
      "There is no unsubscribe link. Add the Footer section or the unsubscribe merge tag.",
      email,
    );
  const size = renderEmailHtml(doc, { title: meta.subject, preheader: meta.preheader }).length;
  if (size > MAX_EMAIL_BYTES)
    add(
      "warning",
      `The email is ${Math.round(size / 1024)} KB. Gmail cuts off emails above 102 KB — use image links instead of uploads.`,
      email,
    );

  return [
    ...issues.filter((i) => i.level === "error"),
    ...issues.filter((i) => i.level === "warning"),
  ];
}
