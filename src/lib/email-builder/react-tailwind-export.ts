// Pure React + Tailwind CSS code generator for EmailDoc.
// Replaces legacy Mailchimp export with clean, typed JSX + Tailwind utility classes.

import {
  countdownParts,
  gradientValue,
  safeUrl,
  shadowValue,
  type Align,
  type Block,
  type Box,
  type EmailDoc,
  type Section,
} from "../email-builder";
import { extractDocumentVariableKeys, type TemplateVariable } from "./variables";

const ALIGN_CLASS: Record<Align, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

const JUSTIFY_CLASS: Record<Align, string> = {
  left: "justify-start",
  center: "justify-center",
  right: "justify-end",
};

const ITEMS_VALIGN = {
  top: "items-start",
  middle: "items-center",
  bottom: "items-end",
} as const;

const WEIGHT_CLASS: Record<number, string> = {
  400: "font-normal",
  500: "font-medium",
  600: "font-semibold",
  700: "font-bold",
  800: "font-extrabold",
};

function toPascalCase(name: string): string {
  const cleaned = name
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join("");
  const base = cleaned || "EmailTemplate";
  return /^[0-9]/.test(base) ? `Email${base}` : base.endsWith("Email") ? base : `${base}Email`;
}

function escapeJsxText(value: string): string {
  return value.replace(/[&<>]/g, (c) => (c === "&" ? "&amp;" : c === "<" ? "&lt;" : "&gt;"));
}

/** Converts text containing {{var}} tokens into JSX interpolation expressions. */
function jsxTextWithVars(value: string): string {
  const parts: string[] = [];
  const pattern = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g;
  let lastIndex = 0;
  for (const match of value.matchAll(pattern)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      parts.push(escapeJsxText(value.slice(lastIndex, idx)));
    }
    const key = match[1]!.toLowerCase();
    parts.push(`{${key}}`);
    lastIndex = idx + match[0].length;
  }
  if (lastIndex < value.length) {
    parts.push(escapeJsxText(value.slice(lastIndex)));
  }
  return parts.join("");
}

/** Converts a URL/attribute string containing {{var}} tokens into a JSX prop expression. */
function jsxAttrValue(value: string): string {
  const pattern = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g;
  if (!pattern.test(value)) {
    return JSON.stringify(value);
  }
  const exact = value.trim().match(/^\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}$/);
  if (exact) {
    return `{${exact[1]!.toLowerCase()}}`;
  }
  const tpl = value
    .replace(/\\/g, "\\\\")
    .replace(/`/g, "\\`")
    .replace(/\$\{/g, "\\${")
    .replace(/\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g, (_, k: string) => `\${${k.toLowerCase()}}`);
  return `{\`${tpl}\`}`;
}

function boxClasses(prefix: "p" | "m", box: Box): string[] {
  const { top, right, bottom, left } = box;
  if (top === 0 && right === 0 && bottom === 0 && left === 0) return [];
  if (top === right && right === bottom && bottom === left) return [`${prefix}-[${top}px]`];
  const out: string[] = [];
  if (top === bottom && top > 0) out.push(`${prefix}y-[${top}px]`);
  else {
    if (top > 0) out.push(`${prefix}t-[${top}px]`);
    if (bottom > 0) out.push(`${prefix}b-[${bottom}px]`);
  }
  if (left === right && left > 0) out.push(`${prefix}x-[${left}px]`);
  else {
    if (right > 0) out.push(`${prefix}r-[${right}px]`);
    if (left > 0) out.push(`${prefix}l-[${left}px]`);
  }
  return out;
}

function visibilityClass(hideOn: Block["hideOn"]): string {
  if (hideOn === "mobile") return "hidden sm:block";
  if (hideOn === "desktop") return "block sm:hidden";
  return "";
}

function joinClasses(...classes: Array<string | false | undefined>): string {
  return classes.filter(Boolean).join(" ").trim();
}

function indent(code: string, spaces: number): string {
  const pad = " ".repeat(spaces);
  return code
    .split("\n")
    .map((line) => (line.trim() ? `${pad}${line}` : ""))
    .join("\n");
}

function sanitizeColor(color: string): string {
  return color.replace(/\s+/g, "_");
}

function blockWrapperProps(block: Block): { className: string; styleEntries: string[] } {
  const classes: string[] = [
    visibilityClass(block.hideOn),
    ...boxClasses("p", block.pad),
    ...boxClasses("m", block.margin),
  ];
  const styleEntries: string[] = [];

  if (block.boxWidth < 100) {
    classes.push(`w-[${block.boxWidth}%]`);
    if (block.boxAlign === "center") classes.push("mx-auto");
    else if (block.boxAlign === "right") classes.push("ml-auto");
  }
  if (block.background && !block.gradientTo) {
    classes.push(`bg-[${sanitizeColor(block.background)}]`);
  }
  if (block.background && block.gradientTo) {
    styleEntries.push(
      `backgroundImage: ${JSON.stringify(gradientValue(block.background, block.gradientTo, block.gradientAngle))}`,
    );
  }
  if (block.borderWidth > 0) {
    classes.push(
      `border-[${block.borderWidth}px]`,
      block.borderStyle === "dashed"
        ? "border-dashed"
        : block.borderStyle === "dotted"
          ? "border-dotted"
          : "border-solid",
      `border-[${sanitizeColor(block.borderColor)}]`,
    );
  }
  if (block.boxRadius > 0) {
    classes.push(`rounded-[${block.boxRadius}px]`);
  }
  if (block.shadow > 0) {
    styleEntries.push(`boxShadow: ${JSON.stringify(shadowValue(block.shadow))}`);
  }
  if (block.fontFamily) {
    styleEntries.push(`fontFamily: ${JSON.stringify(block.fontFamily)}`);
  }

  return { className: joinClasses(...classes), styleEntries };
}

function renderBlockJsx(block: Block): string {
  const wrapper = blockWrapperProps(block);
  const styleAttr = wrapper.styleEntries.length
    ? ` style={{ ${wrapper.styleEntries.join(", ")} }}`
    : "";
  const wrap = (inner: string, extraClasses = "") => {
    const cls = joinClasses(wrapper.className, extraClasses);
    const clsAttr = cls ? ` className="${cls}"` : "";
    return `<div${clsAttr}${styleAttr}>\n${indent(inner, 2)}\n</div>`;
  };

  switch (block.type) {
    case "heading": {
      const Tag = `h${block.level}`;
      const cls = joinClasses(
        "m-0",
        ALIGN_CLASS[block.align],
        `text-[${block.fontSize}px]`,
        `text-[${sanitizeColor(block.color)}]`,
        WEIGHT_CLASS[block.weight] ?? `font-[${block.weight}]`,
        `leading-[${block.lineHeight}]`,
        block.letterSpacing > 0 && `tracking-[${block.letterSpacing}px]`,
        block.uppercase && "uppercase",
        block.italic && "italic",
        block.underline && "underline",
      );
      return wrap(`<${Tag} className="${cls}">${jsxTextWithVars(block.text)}</${Tag}>`);
    }

    case "text": {
      const cls = joinClasses(
        `text-[${block.fontSize}px]`,
        `leading-[${block.lineHeight}]`,
        `text-[${sanitizeColor(block.color)}]`,
        "space-y-3 [&_a]:underline",
      );
      // Preserve simple HTML paragraphs cleanly as JSX or template literal if variables are present
      const stripped = block.html
        .replace(/<\/p>\s*<p[^>]*>/gi, "\n")
        .replace(/<[^>]+>/g, "")
        .trim();
      const hasRichMarkup = /<(strong|em|b|i|u|a|ul|ol|li|h2|h3|blockquote|span)\b/i.test(
        block.html,
      );
      if (!hasRichMarkup && stripped) {
        const paragraphs = stripped
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line) => `<p className="m-0">${jsxTextWithVars(line)}</p>`)
          .join("\n");
        return wrap(`<div className="${cls}">\n${indent(paragraphs, 2)}\n</div>`);
      }
      const htmlExpr = jsxAttrValue(block.html);
      const htmlValue = htmlExpr.startsWith("{") ? htmlExpr.slice(1, -1) : htmlExpr;
      return wrap(`<div className="${cls}" dangerouslySetInnerHTML={{ __html: ${htmlValue} }} />`);
    }

    case "button": {
      const btnCls = joinClasses(
        "inline-block no-underline transition-opacity hover:opacity-90",
        block.fullWidth && "w-full text-center",
        `bg-[${sanitizeColor(block.background2)}]`,
        `text-[${sanitizeColor(block.color)}]`,
        `text-[${block.fontSize}px]`,
        WEIGHT_CLASS[block.weight] ?? `font-[${block.weight}]`,
        `px-[${block.padX}px] py-[${block.padY}px]`,
        `rounded-[${block.radius}px]`,
        block.uppercase && "uppercase",
        block.letterSpacing > 0 && `tracking-[${block.letterSpacing}px]`,
        block.strokeWidth > 0 &&
          `border-[${block.strokeWidth}px] border-solid border-[${sanitizeColor(block.strokeColor)}]`,
      );
      return wrap(
        `<div className="flex ${JUSTIFY_CLASS[block.align]}">\n  <a href=${jsxAttrValue(safeUrl(block.url))} className="${btnCls}">\n    ${jsxTextWithVars(block.label)}\n  </a>\n</div>`,
      );
    }

    case "buttons": {
      const items = block.items
        .map((item, idx) => {
          const isOutline = block.outline && idx > 0;
          const btnCls = joinClasses(
            "inline-block px-5 py-2.5 font-semibold no-underline transition-opacity hover:opacity-90",
            `text-[${block.fontSize}px] rounded-[${block.radius}px]`,
            isOutline
              ? `border-2 border-[${sanitizeColor(block.background2)}] bg-transparent text-[${sanitizeColor(block.background2)}]`
              : `bg-[${sanitizeColor(block.background2)}] text-[${sanitizeColor(block.color)}]`,
          );
          return `<a href=${jsxAttrValue(safeUrl(item.url))} className="${btnCls}">${jsxTextWithVars(item.label)}</a>`;
        })
        .join("\n");
      return wrap(
        `<div className="flex flex-wrap ${JUSTIFY_CLASS[block.align]} gap-[${block.gap}px]">\n${indent(items, 2)}\n</div>`,
      );
    }

    case "image": {
      const imgCls = joinClasses(
        "block h-auto max-w-full",
        `w-[${block.width}%]`,
        block.align === "center" && "mx-auto",
        block.align === "right" && "ml-auto",
        block.radius > 0 && `rounded-[${block.radius}px]`,
      );
      const src = block.src || "https://placehold.co/600x320";
      const imgTag = `<img src=${jsxAttrValue(src)} alt=${jsxAttrValue(block.alt)} className="${imgCls}" />`;
      if (block.href.trim()) {
        return wrap(
          `<a href=${jsxAttrValue(safeUrl(block.href))} className="block">\n  ${imgTag}\n</a>`,
        );
      }
      return wrap(imgTag);
    }

    case "divider": {
      const lineCls = joinClasses(
        "border-0",
        `border-t-[${block.thickness}px]`,
        block.line === "dashed"
          ? "border-dashed"
          : block.line === "dotted"
            ? "border-dotted"
            : "border-solid",
        `border-[${sanitizeColor(block.color)}]`,
        `w-[${block.width}%]`,
        block.align === "center" && "mx-auto",
        block.align === "right" && "ml-auto",
      );
      return wrap(`<hr className="${lineCls}" />`);
    }

    case "spacer":
      return `<div className="h-[${block.height}px]" aria-hidden="true" />`;

    case "social": {
      const links = block.links
        .map(
          (l) =>
            `<a href=${jsxAttrValue(safeUrl(l.url))} className="inline-block rounded-full bg-[${sanitizeColor(block.color)}] px-3 py-1 text-xs font-medium text-white no-underline">${jsxTextWithVars(l.label)}</a>`,
        )
        .join("\n");
      return wrap(
        `<div className="flex flex-wrap ${JUSTIFY_CLASS[block.align]} gap-2">\n${indent(links, 2)}\n</div>`,
      );
    }

    case "menu": {
      const links = block.links
        .map(
          (l) =>
            `<a href=${jsxAttrValue(safeUrl(l.url))} className="text-[${block.fontSize}px] font-medium text-[${sanitizeColor(block.color)}] no-underline hover:underline">${jsxTextWithVars(l.label)}</a>`,
        )
        .join("\n");
      return wrap(
        `<nav className="flex flex-wrap ${JUSTIFY_CLASS[block.align]} gap-[${block.gap}px]">\n${indent(links, 2)}\n</nav>`,
      );
    }

    case "product": {
      const imgLine = block.image
        ? `<img src=${jsxAttrValue(block.image)} alt=${jsxAttrValue(block.title)} className="mb-3 block w-full rounded-lg object-cover" />\n`
        : "";
      const oldPrice = block.oldPrice
        ? ` <span className="ml-2 text-sm text-neutral-400 line-through">${jsxTextWithVars(block.oldPrice)}</span>`
        : "";
      return wrap(
        `<div className="space-y-2 ${ALIGN_CLASS[block.align]}">\n${indent(
          `${imgLine}<h3 className="m-0 text-base font-semibold text-[${sanitizeColor(block.titleColor)}]">${jsxTextWithVars(block.title)}</h3>\n<p className="m-0 text-sm text-neutral-600">${jsxTextWithVars(block.description)}</p>\n<div className="text-base font-bold text-neutral-900">${jsxTextWithVars(block.price)}${oldPrice}</div>\n<a href=${jsxAttrValue(safeUrl(block.url))} className="mt-2 inline-block rounded-md bg-[${sanitizeColor(block.accent)}] px-4 py-2 text-sm font-semibold text-white no-underline">${jsxTextWithVars(block.buttonLabel)}</a>`,
          2,
        )}\n</div>`,
      );
    }

    case "quote": {
      const textCls = joinClasses(
        "m-0",
        `text-[${block.fontSize}px]`,
        `text-[${sanitizeColor(block.color)}]`,
        block.italic && "italic",
      );
      return wrap(
        `<blockquote className="m-0 border-l-4 border-[${sanitizeColor(block.accent)}] pl-4 ${ALIGN_CLASS[block.align]}">\n  <p className="${textCls}">“${jsxTextWithVars(block.text)}”</p>\n  <footer className="mt-2 text-xs font-semibold text-neutral-700">${jsxTextWithVars(block.author)}${block.role ? ` · <span className="font-normal text-neutral-500">${jsxTextWithVars(block.role)}</span>` : ""}</footer>\n</blockquote>`,
      );
    }

    case "coupon":
      return wrap(
        `<div className="rounded-[${block.radius}px] border-2 border-dashed border-[${sanitizeColor(block.accent)}] bg-[${sanitizeColor(block.fill)}] p-4 ${ALIGN_CLASS[block.align]}">\n  <div className="text-xs font-medium text-[${sanitizeColor(block.color)}]">${jsxTextWithVars(block.title)}</div>\n  <div className="my-1.5 font-mono text-2xl font-bold tracking-widest text-[${sanitizeColor(block.accent)}]">${jsxTextWithVars(block.code)}</div>\n  ${block.note ? `<div className="text-xs text-neutral-500">${jsxTextWithVars(block.note)}</div>` : ""}\n</div>`,
      );

    case "video": {
      const thumb = block.thumbnail
        ? `<img src=${jsxAttrValue(block.thumbnail)} alt=${jsxAttrValue(block.alt)} className="w-full rounded-[${block.radius}px] object-cover" />`
        : `<div className="flex h-44 items-center justify-center rounded-[${block.radius}px] bg-neutral-900 text-sm text-white">${jsxTextWithVars(block.label)}</div>`;
      return wrap(
        `<a href=${jsxAttrValue(safeUrl(block.url))} className="block text-center no-underline">\n  ${thumb}\n  <span className="mt-2 inline-block rounded-md bg-[${sanitizeColor(block.accent)}] px-4 py-1.5 text-xs font-semibold text-white">▶ ${jsxTextWithVars(block.label)}</span>\n</a>`,
      );
    }

    case "list": {
      const markerSymbol = (idx: number) =>
        block.marker === "check"
          ? "✓"
          : block.marker === "arrow"
            ? "→"
            : block.marker === "number"
              ? `${idx + 1}.`
              : "•";
      const items = block.items
        .filter((i) => i.trim())
        .map(
          (item, idx) =>
            `<li className="flex items-start gap-2 text-[${block.fontSize}px] text-[${sanitizeColor(block.color)}]">\n  <span className="font-semibold text-[${sanitizeColor(block.markerColor)}]">${markerSymbol(idx)}</span>\n  <span>${jsxTextWithVars(item)}</span>\n</li>`,
        )
        .join("\n");
      return wrap(
        `<ul className="m-0 list-none space-y-[${block.gap}px] p-0">\n${indent(items, 2)}\n</ul>`,
      );
    }

    case "badge":
      return wrap(
        `<div className="${ALIGN_CLASS[block.align]}">\n  <span className="inline-block rounded-[${block.radius}px] bg-[${sanitizeColor(block.background2)}] px-3 py-1 text-[${block.fontSize}px] font-semibold text-[${sanitizeColor(block.color)}]${block.uppercase ? " uppercase tracking-wider" : ""}">${jsxTextWithVars(block.label)}</span>\n</div>`,
      );

    case "rating": {
      const stars =
        "★".repeat(Math.max(0, Math.min(5, Math.round(block.value)))) +
        "☆".repeat(Math.max(0, 5 - Math.round(block.value)));
      return wrap(
        `<div className="flex items-center ${JUSTIFY_CLASS[block.align]} gap-2">\n  <span className="text-[${block.size}px] text-[${sanitizeColor(block.color)}]">${stars}</span>\n  ${block.label ? `<span className="text-xs text-neutral-600">${jsxTextWithVars(block.label)}</span>` : ""}\n</div>`,
      );
    }

    case "countdown": {
      const parts = countdownParts(block.target);
      const boxes = [
        { v: parts.days, l: "Days" },
        { v: parts.hours, l: "Hours" },
        { v: parts.minutes, l: "Mins" },
        { v: parts.seconds, l: "Secs" },
      ]
        .map(
          (p) =>
            `<div className="min-w-[56px] rounded-[${block.radius}px] bg-[${sanitizeColor(block.fill)}] px-3 py-2 text-center">\n  <div className="text-lg font-bold tabular-nums text-[${sanitizeColor(block.color)}]">${String(p.v).padStart(2, "0")}</div>\n  <div className="text-[10px] uppercase text-[${sanitizeColor(block.labelColor)}]">${p.l}</div>\n</div>`,
        )
        .join("\n");
      return wrap(
        `<div className="${ALIGN_CLASS[block.align]}">\n  <div className="mb-2 text-xs font-semibold text-neutral-700">${jsxTextWithVars(block.title)}</div>\n  <div className="inline-flex gap-2">\n${indent(boxes, 4)}\n  </div>\n</div>`,
      );
    }

    case "table": {
      const rows = block.rows
        .map((row, rIdx) => {
          const isHead = block.header && rIdx === 0;
          const rowCls = isHead
            ? `bg-[${sanitizeColor(block.headerBackground)}] text-[${sanitizeColor(block.headerColor)}] font-semibold`
            : block.striped && rIdx % 2 === 1
              ? "bg-neutral-50"
              : "";
          const cells = row
            .map((cell) => {
              const CellTag = isHead ? "th" : "td";
              return `<${CellTag} className="border-b border-[${sanitizeColor(block.lineColor)}] px-3 py-2 text-left text-[${block.fontSize}px]">${jsxTextWithVars(cell)}</${CellTag}>`;
            })
            .join("");
          return `<tr${rowCls ? ` className="${rowCls}"` : ""}>${cells}</tr>`;
        })
        .join("\n");
      return wrap(
        `<table className="w-full border-collapse text-[${sanitizeColor(block.color)}]">\n  <tbody>\n${indent(rows, 4)}\n  </tbody>\n</table>`,
      );
    }

    case "gallery": {
      const imgs = block.images
        .map(
          (img) =>
            `<img src=${jsxAttrValue(img.src || "https://placehold.co/300x200")} alt=${jsxAttrValue(img.alt)} className="w-full rounded-[${block.radius}px] object-cover" />`,
        )
        .join("\n");
      return wrap(
        `<div className="grid grid-cols-${Math.max(1, Math.min(4, block.perRow))} gap-[${block.gap}px]">\n${indent(imgs, 2)}\n</div>`,
      );
    }

    case "html":
      return wrap(`<div dangerouslySetInnerHTML={{ __html: ${JSON.stringify(block.code)} }} />`);
  }
}

function renderSectionJsx(section: Section): string {
  const secClasses = joinClasses(
    "w-full",
    visibilityClass(section.hideOn),
    ...boxClasses("p", section.pad),
    section.background && !section.gradientTo && `bg-[${sanitizeColor(section.background)}]`,
    section.borderWidth > 0 &&
      `border-[${section.borderWidth}px] border-${section.borderStyle} border-[${sanitizeColor(section.borderColor)}]`,
    section.radius > 0 && `rounded-[${section.radius}px]`,
    section.minHeight > 0 && `min-h-[${section.minHeight}px]`,
  );

  const secStyles: string[] = [];
  if (section.background && section.gradientTo) {
    secStyles.push(
      `backgroundImage: ${JSON.stringify(gradientValue(section.background, section.gradientTo, section.gradientAngle))}`,
    );
  }
  if (section.backgroundImage) {
    secStyles.push(`backgroundImage: ${JSON.stringify(`url(${section.backgroundImage})`)}`);
    secStyles.push(`backgroundSize: ${JSON.stringify(section.backgroundSize)}`);
    secStyles.push(`backgroundPosition: ${JSON.stringify(section.backgroundPosition)}`);
  }
  if (section.shadow > 0) {
    secStyles.push(`boxShadow: ${JSON.stringify(shadowValue(section.shadow))}`);
  }

  const rowClasses = joinClasses(
    "mx-auto flex",
    section.stackOnMobile ? "flex-col sm:flex-row" : "flex-row",
    ITEMS_VALIGN[section.valign],
    section.contentWidth < 100 ? `w-[${section.contentWidth}%]` : "w-full",
    section.gap > 0 && `gap-[${section.gap}px]`,
  );

  const columnsJsx = section.columns
    .map((col) => {
      const colClasses = joinClasses(
        "min-w-0",
        section.stackOnMobile
          ? `w-full sm:w-[${Math.round(col.width)}%]`
          : `w-[${Math.round(col.width)}%]`,
        col.background && `bg-[${sanitizeColor(col.background)}]`,
        col.pad > 0 && `p-[${col.pad}px]`,
        col.radius > 0 && `rounded-[${col.radius}px]`,
      );
      const blocksJsx = col.blocks.map((b) => renderBlockJsx(b)).join("\n");
      return `<div className="${colClasses}">\n${indent(blocksJsx || "{/* Empty column */}", 2)}\n</div>`;
    })
    .join("\n");

  const styleAttr = secStyles.length ? ` style={{ ${secStyles.join(", ")} }}` : "";
  return `<section className="${secClasses}"${styleAttr}>\n  <div className="${rowClasses}">\n${indent(columnsJsx, 4)}\n  </div>\n</section>`;
}

/** Generates a clean, self-contained, typed React + Tailwind CSS component from an EmailDoc. */
export function renderReactTailwind(
  doc: EmailDoc,
  meta: {
    name: string;
    subject: string;
    preheader: string;
    variables?: TemplateVariable[];
  },
): string {
  const componentName = toPascalCase(meta.name || "EmailTemplate");
  const varKeys = extractDocumentVariableKeys(
    doc,
    { subject: meta.subject, preheader: meta.preheader },
    [],
  );
  const catalogMap = new Map((meta.variables ?? []).map((v) => [v.key, v]));

  const propsInterface = varKeys.length
    ? `export interface ${componentName}Props {\n${varKeys
        .map((key) => `  ${key}?: string;`)
        .join("\n")}\n}\n\n`
    : "";

  const destructuredProps = varKeys.length
    ? `{\n${varKeys
        .map((key) => {
          const def =
            catalogMap.get(key)?.sampleValue || catalogMap.get(key)?.fallback || `{{${key}}}`;
          return `  ${key} = ${JSON.stringify(def)},`;
        })
        .join("\n")}\n}: ${componentName}Props`
    : "";

  const sectionsJsx = doc.sections.map((section) => renderSectionJsx(section)).join("\n");
  const outerCls = joinClasses(
    "w-full",
    `bg-[${sanitizeColor(doc.settings.bodyBackground)}]`,
    `py-[${doc.settings.outerPadding}px] px-4`,
  );
  const containerCls = joinClasses(
    "mx-auto w-full overflow-hidden",
    `max-w-[${doc.settings.width}px]`,
    `bg-[${sanitizeColor(doc.settings.contentBackground)}]`,
    doc.settings.contentRadius > 0 && `rounded-[${doc.settings.contentRadius}px]`,
  );

  const preheaderJsx = meta.preheader.trim()
    ? `      <span className="sr-only">${jsxTextWithVars(meta.preheader)}</span>\n`
    : "";

  return `import React from "react";

${propsInterface}export function ${componentName}(${destructuredProps}) {
  return (
    <div
      className="${outerCls}"
      style={{ fontFamily: ${JSON.stringify(doc.settings.fontFamily)} }}
    >
${preheaderJsx}      <div className="${containerCls}">
${indent(sectionsJsx || "{/* Add sections to build your email */}", 8)}
      </div>
    </div>
  );
}

export default ${componentName};
`;
}
