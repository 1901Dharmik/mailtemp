import type { ReactNode } from "react";
import { MousePointerClick, Plus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  applyVariation,
  blockVariations,
  isVariationActive,
  BLOCK_LABELS,
  BOX_VARIATIONS,
  EMAIL_THEMES,
  FONT_OPTIONS,
  HEADING_SIZES,
  LAYOUTS,
  MAX_SECTION_HEIGHT,
  MIN_CONTENT_WIDTH,
  SUBJECT_MAX,
  type Align,
  type Block,
  type BlockVariation,
  type ColumnPatch,
  type GlobalStyles,
  type EmailSettings,
  type HideOn,
  type Section,
  type SectionPatch,
} from "@/lib/email-builder";
import { cn } from "@/lib/utils";
import {
  AlignField,
  BoxField,
  ColorField,
  Field,
  GradientFields,
  GroupTitle,
  LinksField,
  RangeField,
  SelectField,
  SwitchField,
  TextField,
} from "./fields";
import { LayoutGlyph } from "./palette";

const MAX_IMAGE_BYTES = 400 * 1024;

const VISIBILITY: Array<{ value: HideOn; label: string }> = [
  { value: "none", label: "Show everywhere" },
  { value: "mobile", label: "Hide on phones" },
  { value: "desktop", label: "Hide on computers" },
];

export function EmptyInspector() {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-16 text-center text-muted-foreground">
      <MousePointerClick className="h-6 w-6" />
      <div className="text-xs font-semibold text-foreground">Nothing selected</div>
      <p className="text-xs">Click an element or a section in your email to change how it looks.</p>
    </div>
  );
}

function ImageUpload({ onPick }: { onPick: (dataUrl: string) => void }) {
  return (
    <Button asChild variant="outline" size="sm" className="w-full gap-2">
      <label className="cursor-pointer">
        <Upload className="h-4 w-4" /> Upload from computer
        <input
          type="file"
          accept="image/png,image/jpeg,image/gif,image/webp"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            if (file.size > MAX_IMAGE_BYTES) {
              toast.error(
                "That image is larger than 400 KB. Use a smaller file or paste an image link.",
              );
              return;
            }
            const reader = new FileReader();
            reader.onload = () => {
              if (typeof reader.result === "string") onPick(reader.result);
            };
            reader.readAsDataURL(file);
          }}
        />
      </label>
    </Button>
  );
}

function ImageSource({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (src: string) => void;
}) {
  const uploaded = value.startsWith("data:");
  return (
    <>
      <TextField
        id={id}
        label="Image link"
        value={uploaded ? "" : value}
        placeholder={uploaded ? "Uploaded image" : "https://"}
        onChange={onChange}
      />
      <ImageUpload onPick={onChange} />
    </>
  );
}

interface Panels {
  content: ReactNode;
  style: ReactNode;
}

function panels(block: Block, onChange: (block: Block) => void): Panels {
  switch (block.type) {
    case "heading":
      return {
        content: (
          <>
            <TextField
              id="heading-text"
              label="Heading text"
              value={block.text}
              onChange={(text) => onChange({ ...block, text })}
            />
            <SelectField
              label="Heading level"
              value={String(block.level) as "1" | "2" | "3"}
              options={[
                { value: "1", label: "Main heading" },
                { value: "2", label: "Subheading" },
                { value: "3", label: "Small heading" },
              ]}
              onChange={(v) => {
                const level = Number(v) as 1 | 2 | 3;
                onChange({ ...block, level, fontSize: HEADING_SIZES[level] });
              }}
            />
            <AlignField value={block.align} onChange={(align) => onChange({ ...block, align })} />
          </>
        ),
        style: (
          <>
            <ColorField
              id="heading-color"
              label="Text colour"
              value={block.color}
              onChange={(color) => onChange({ ...block, color })}
            />
            <RangeField
              label="Text size"
              value={block.fontSize}
              min={12}
              max={64}
              onChange={(fontSize) => onChange({ ...block, fontSize })}
            />
            <SwitchField
              id="heading-mobile-size"
              label="Different text size on phones"
              checked={block.mobileFontSize > 0}
              onChange={(enabled) =>
                onChange({
                  ...block,
                  mobileFontSize: enabled ? Math.max(12, Math.round(block.fontSize * 0.8)) : 0,
                })
              }
            />
            {block.mobileFontSize > 0 ? (
              <RangeField
                label="Phone text size"
                value={block.mobileFontSize}
                min={12}
                max={48}
                onChange={(mobileFontSize) => onChange({ ...block, mobileFontSize })}
              />
            ) : null}
            <SelectField
              label="Thickness"
              value={String(block.weight)}
              options={[
                { value: "400", label: "Regular" },
                { value: "600", label: "Semi-bold" },
                { value: "700", label: "Bold" },
                { value: "800", label: "Extra bold" },
              ]}
              onChange={(v) => onChange({ ...block, weight: Number(v) })}
            />
            <RangeField
              label="Line height"
              unit="×"
              value={block.lineHeight}
              min={1}
              max={2}
              step={0.05}
              onChange={(lineHeight) => onChange({ ...block, lineHeight })}
            />
            <RangeField
              label="Letter spacing"
              value={block.letterSpacing}
              min={0}
              max={10}
              step={0.5}
              onChange={(letterSpacing) => onChange({ ...block, letterSpacing })}
            />
            <SwitchField
              id="heading-upper"
              label="ALL CAPITALS"
              checked={block.uppercase}
              onChange={(uppercase) => onChange({ ...block, uppercase })}
            />
            <SwitchField
              id="heading-italic"
              label="Italic"
              checked={block.italic}
              onChange={(italic) => onChange({ ...block, italic })}
            />
            <SwitchField
              id="heading-underline"
              label="Underline"
              checked={block.underline}
              onChange={(underline) => onChange({ ...block, underline })}
            />
          </>
        ),
      };
    case "text":
      return {
        content: (
          <p className="rounded-md bg-primary-light p-3 text-xs text-primary-hover">
            Type directly in the email. The formatting bar above the email has bold, lists, links,
            colours and merge tags.
          </p>
        ),
        style: (
          <>
            <ColorField
              id="text-color"
              label="Text colour"
              value={block.color}
              onChange={(color) => onChange({ ...block, color })}
            />
            <RangeField
              label="Text size"
              value={block.fontSize}
              min={11}
              max={24}
              onChange={(fontSize) => onChange({ ...block, fontSize })}
            />
            <SwitchField
              id="text-mobile-size"
              label="Different text size on phones"
              checked={block.mobileFontSize > 0}
              onChange={(enabled) =>
                onChange({ ...block, mobileFontSize: enabled ? block.fontSize : 0 })
              }
            />
            {block.mobileFontSize > 0 ? (
              <RangeField
                label="Phone text size"
                value={block.mobileFontSize}
                min={11}
                max={24}
                onChange={(mobileFontSize) => onChange({ ...block, mobileFontSize })}
              />
            ) : null}
            <RangeField
              label="Line height"
              unit="×"
              value={block.lineHeight}
              min={1}
              max={2.2}
              step={0.05}
              onChange={(lineHeight) => onChange({ ...block, lineHeight })}
            />
          </>
        ),
      };
    case "button":
      return {
        content: (
          <>
            <TextField
              id="button-label"
              label="Button text"
              value={block.label}
              onChange={(label) => onChange({ ...block, label })}
            />
            <TextField
              id="button-url"
              label="Link address"
              value={block.url}
              placeholder="https://"
              onChange={(url) => onChange({ ...block, url })}
            />
            <AlignField value={block.align} onChange={(align) => onChange({ ...block, align })} />
            <SwitchField
              id="button-full"
              label="Full width"
              checked={block.fullWidth}
              onChange={(fullWidth) => onChange({ ...block, fullWidth })}
            />
          </>
        ),
        style: (
          <>
            <ColorField
              id="button-bg"
              label="Button colour"
              value={block.background2}
              onChange={(background2) => onChange({ ...block, background2 })}
            />
            <ColorField
              id="button-color"
              label="Text colour"
              value={block.color}
              onChange={(color) => onChange({ ...block, color })}
            />
            <RangeField
              label="Text size"
              value={block.fontSize}
              min={11}
              max={24}
              onChange={(fontSize) => onChange({ ...block, fontSize })}
            />
            <SelectField
              label="Thickness"
              value={String(block.weight)}
              options={[
                { value: "400", label: "Regular" },
                { value: "600", label: "Semi-bold" },
                { value: "700", label: "Bold" },
                { value: "800", label: "Extra bold" },
              ]}
              onChange={(v) => onChange({ ...block, weight: Number(v) })}
            />
            <RangeField
              label="Letter spacing"
              value={block.letterSpacing}
              min={0}
              max={6}
              step={0.5}
              onChange={(letterSpacing) => onChange({ ...block, letterSpacing })}
            />
            <SwitchField
              id="button-upper"
              label="ALL CAPITALS"
              checked={block.uppercase}
              onChange={(uppercase) => onChange({ ...block, uppercase })}
            />
            <RangeField
              label="Height (inner spacing)"
              value={block.padY}
              min={4}
              max={30}
              onChange={(padY) => onChange({ ...block, padY })}
            />
            <RangeField
              label="Width (inner spacing)"
              value={block.padX}
              min={8}
              max={80}
              onChange={(padX) => onChange({ ...block, padX })}
            />
            <RangeField
              label="Rounded corners"
              value={block.radius}
              min={0}
              max={40}
              onChange={(radius) => onChange({ ...block, radius })}
            />
            <RangeField
              label="Outline thickness"
              value={block.strokeWidth}
              min={0}
              max={6}
              onChange={(strokeWidth) => onChange({ ...block, strokeWidth })}
            />
            {block.strokeWidth > 0 ? (
              <ColorField
                id="button-stroke"
                label="Outline colour"
                value={block.strokeColor}
                onChange={(strokeColor) => onChange({ ...block, strokeColor })}
              />
            ) : null}
          </>
        ),
      };
    case "image":
      return {
        content: (
          <>
            <ImageSource
              id="image-src"
              value={block.src}
              onChange={(src) => onChange({ ...block, src })}
            />
            <TextField
              id="image-alt"
              label="Description (shown if the image is blocked)"
              value={block.alt}
              onChange={(alt) => onChange({ ...block, alt })}
            />
            <TextField
              id="image-href"
              label="Opens this link when clicked"
              value={block.href}
              placeholder="https://"
              onChange={(href) => onChange({ ...block, href })}
            />
          </>
        ),
        style: (
          <>
            <RangeField
              label="Width"
              unit="%"
              value={block.width}
              min={10}
              max={100}
              step={5}
              onChange={(width) => onChange({ ...block, width })}
            />
            <AlignField value={block.align} onChange={(align) => onChange({ ...block, align })} />
            <RangeField
              label="Rounded corners"
              value={block.radius}
              min={0}
              max={60}
              onChange={(radius) => onChange({ ...block, radius })}
            />
          </>
        ),
      };
    case "divider":
      return {
        content: null,
        style: (
          <>
            <ColorField
              id="divider-color"
              label="Line colour"
              value={block.color}
              onChange={(color) => onChange({ ...block, color })}
            />
            <SelectField
              label="Line style"
              value={block.line}
              options={[
                { value: "solid", label: "Solid" },
                { value: "dashed", label: "Dashed" },
                { value: "dotted", label: "Dotted" },
              ]}
              onChange={(line) => onChange({ ...block, line })}
            />
            <RangeField
              label="Thickness"
              value={block.thickness}
              min={1}
              max={8}
              onChange={(thickness) => onChange({ ...block, thickness })}
            />
            <RangeField
              label="Width"
              unit="%"
              value={block.width}
              min={10}
              max={100}
              step={5}
              onChange={(width) => onChange({ ...block, width })}
            />
            <AlignField value={block.align} onChange={(align) => onChange({ ...block, align })} />
          </>
        ),
      };
    case "spacer":
      return {
        content: null,
        style: (
          <RangeField
            label="Height"
            value={block.height}
            min={4}
            max={160}
            step={4}
            onChange={(height) => onChange({ ...block, height })}
          />
        ),
      };
    case "social":
      return {
        content: (
          <>
            <LinksField links={block.links} onChange={(links) => onChange({ ...block, links })} />
            <AlignField value={block.align} onChange={(align) => onChange({ ...block, align })} />
          </>
        ),
        style: (
          <ColorField
            id="social-color"
            label="Button colour"
            value={block.color}
            onChange={(color) => onChange({ ...block, color })}
          />
        ),
      };
    case "menu":
      return {
        content: (
          <>
            <LinksField links={block.links} onChange={(links) => onChange({ ...block, links })} />
            <AlignField value={block.align} onChange={(align) => onChange({ ...block, align })} />
          </>
        ),
        style: (
          <>
            <ColorField
              id="menu-color"
              label="Text colour"
              value={block.color}
              onChange={(color) => onChange({ ...block, color })}
            />
            <RangeField
              label="Text size"
              value={block.fontSize}
              min={11}
              max={22}
              onChange={(fontSize) => onChange({ ...block, fontSize })}
            />
            <RangeField
              label="Space between links"
              value={block.gap}
              min={4}
              max={60}
              step={2}
              onChange={(gap) => onChange({ ...block, gap })}
            />
          </>
        ),
      };
    case "product":
      return {
        content: (
          <>
            <ImageSource
              id="product-image"
              value={block.image}
              onChange={(image) => onChange({ ...block, image })}
            />
            <TextField
              id="product-title"
              label="Product name"
              value={block.title}
              onChange={(title) => onChange({ ...block, title })}
            />
            <TextField
              id="product-description"
              label="Short description"
              value={block.description}
              onChange={(description) => onChange({ ...block, description })}
            />
            <div className="grid grid-cols-2 gap-2">
              <TextField
                id="product-price"
                label="Price"
                value={block.price}
                onChange={(price) => onChange({ ...block, price })}
              />
              <TextField
                id="product-old-price"
                label="Old price"
                value={block.oldPrice}
                placeholder="Optional"
                onChange={(oldPrice) => onChange({ ...block, oldPrice })}
              />
            </div>
            <TextField
              id="product-button"
              label="Button text"
              value={block.buttonLabel}
              onChange={(buttonLabel) => onChange({ ...block, buttonLabel })}
            />
            <TextField
              id="product-url"
              label="Link address"
              value={block.url}
              placeholder="https://"
              onChange={(url) => onChange({ ...block, url })}
            />
          </>
        ),
        style: (
          <>
            <AlignField value={block.align} onChange={(align) => onChange({ ...block, align })} />
            <ColorField
              id="product-title-color"
              label="Name colour"
              value={block.titleColor}
              onChange={(titleColor) => onChange({ ...block, titleColor })}
            />
            <ColorField
              id="product-accent"
              label="Button colour"
              value={block.accent}
              onChange={(accent) => onChange({ ...block, accent })}
            />
          </>
        ),
      };
    case "html":
      return {
        content: (
          <Field label="HTML code" htmlFor="html-code">
            <Textarea
              id="html-code"
              value={block.code}
              rows={12}
              spellCheck={false}
              placeholder={"<p>Paste your own HTML here</p>"}
              className="font-mono text-xs"
              onChange={(e) => onChange({ ...block, code: e.target.value })}
            />
            <p className="text-xs text-muted-foreground">
              Sent exactly as written. Scripts do not run in emails, so keep to plain HTML and
              inline styles.
            </p>
          </Field>
        ),
        style: null,
      };
    case "quote":
      return {
        content: (
          <>
            <Field label="Quote" htmlFor="quote-text">
              <Textarea
                id="quote-text"
                rows={4}
                value={block.text}
                onChange={(e) => onChange({ ...block, text: e.target.value })}
              />
            </Field>
            <TextField
              id="quote-author"
              label="Name"
              value={block.author}
              onChange={(author) => onChange({ ...block, author })}
            />
            <TextField
              id="quote-role"
              label="Line under the name"
              value={block.role}
              placeholder="Optional"
              onChange={(role) => onChange({ ...block, role })}
            />
            <AlignField value={block.align} onChange={(align) => onChange({ ...block, align })} />
          </>
        ),
        style: (
          <>
            <ColorField
              id="quote-color"
              label="Text colour"
              value={block.color}
              onChange={(color) => onChange({ ...block, color })}
            />
            <ColorField
              id="quote-accent"
              label="Quote mark colour"
              value={block.accent}
              onChange={(accent) => onChange({ ...block, accent })}
            />
            <RangeField
              label="Text size"
              value={block.fontSize}
              min={12}
              max={28}
              onChange={(fontSize) => onChange({ ...block, fontSize })}
            />
            <SwitchField
              id="quote-italic"
              label="Italic"
              checked={block.italic}
              onChange={(italic) => onChange({ ...block, italic })}
            />
          </>
        ),
      };
    case "coupon":
      return {
        content: (
          <>
            <TextField
              id="coupon-code"
              label="Coupon code"
              value={block.code}
              onChange={(code) => onChange({ ...block, code })}
            />
            <TextField
              id="coupon-title"
              label="Line above the code"
              value={block.title}
              onChange={(title) => onChange({ ...block, title })}
            />
            <TextField
              id="coupon-note"
              label="Line below the code"
              value={block.note}
              placeholder="Optional"
              onChange={(note) => onChange({ ...block, note })}
            />
            <AlignField value={block.align} onChange={(align) => onChange({ ...block, align })} />
          </>
        ),
        style: (
          <>
            <ColorField
              id="coupon-accent"
              label="Code and border colour"
              value={block.accent}
              onChange={(accent) => onChange({ ...block, accent })}
            />
            <ColorField
              id="coupon-fill"
              label="Fill colour"
              value={block.fill}
              onChange={(fill) => onChange({ ...block, fill })}
            />
            <ColorField
              id="coupon-color"
              label="Text colour"
              value={block.color}
              onChange={(color) => onChange({ ...block, color })}
            />
            <RangeField
              label="Rounded corners"
              value={block.radius}
              min={0}
              max={30}
              onChange={(radius) => onChange({ ...block, radius })}
            />
          </>
        ),
      };
    case "video":
      return {
        content: (
          <>
            <ImageSource
              id="video-thumbnail"
              value={block.thumbnail}
              onChange={(thumbnail) => onChange({ ...block, thumbnail })}
            />
            <TextField
              id="video-url"
              label="Video link"
              value={block.url}
              placeholder="https://youtube.com/watch?v=…"
              onChange={(url) => onChange({ ...block, url })}
            />
            <TextField
              id="video-label"
              label="Button text"
              value={block.label}
              onChange={(label) => onChange({ ...block, label })}
            />
            <TextField
              id="video-alt"
              label="Description (shown if the picture is blocked)"
              value={block.alt}
              onChange={(alt) => onChange({ ...block, alt })}
            />
            <p className="text-xs text-muted-foreground">
              Videos cannot play inside an email, so the picture and button open your video link.
            </p>
          </>
        ),
        style: (
          <>
            <ColorField
              id="video-accent"
              label="Button colour"
              value={block.accent}
              onChange={(accent) => onChange({ ...block, accent })}
            />
            <RangeField
              label="Rounded corners"
              value={block.radius}
              min={0}
              max={40}
              onChange={(radius) => onChange({ ...block, radius })}
            />
          </>
        ),
      };
    case "list":
      return {
        content: (
          <>
            <Field label="List items (one per line)" htmlFor="list-items">
              <Textarea
                id="list-items"
                rows={6}
                value={block.items.join("\n")}
                onChange={(e) => onChange({ ...block, items: e.target.value.split("\n") })}
              />
            </Field>
            <SelectField
              label="Marker"
              value={block.marker}
              options={[
                { value: "check", label: "Tick ✓" },
                { value: "dot", label: "Dot •" },
                { value: "arrow", label: "Arrow →" },
                { value: "number", label: "Numbers 1. 2. 3." },
              ]}
              onChange={(marker) => onChange({ ...block, marker })}
            />
          </>
        ),
        style: (
          <>
            <ColorField
              id="list-color"
              label="Text colour"
              value={block.color}
              onChange={(color) => onChange({ ...block, color })}
            />
            <ColorField
              id="list-marker-color"
              label="Marker colour"
              value={block.markerColor}
              onChange={(markerColor) => onChange({ ...block, markerColor })}
            />
            <RangeField
              label="Text size"
              value={block.fontSize}
              min={11}
              max={24}
              onChange={(fontSize) => onChange({ ...block, fontSize })}
            />
            <RangeField
              label="Space between items"
              value={block.gap}
              min={0}
              max={24}
              step={2}
              onChange={(gap) => onChange({ ...block, gap })}
            />
          </>
        ),
      };
    case "badge":
      return {
        content: (
          <>
            <TextField
              id="badge-label"
              label="Badge text"
              value={block.label}
              onChange={(label) => onChange({ ...block, label })}
            />
            <AlignField value={block.align} onChange={(align) => onChange({ ...block, align })} />
          </>
        ),
        style: (
          <>
            <ColorField
              id="badge-bg"
              label="Badge colour"
              value={block.background2}
              onChange={(background2) => onChange({ ...block, background2 })}
            />
            <ColorField
              id="badge-color"
              label="Text colour"
              value={block.color}
              onChange={(color) => onChange({ ...block, color })}
            />
            <RangeField
              label="Text size"
              value={block.fontSize}
              min={10}
              max={20}
              onChange={(fontSize) => onChange({ ...block, fontSize })}
            />
            <RangeField
              label="Rounded corners"
              value={Math.min(block.radius, 20)}
              min={0}
              max={20}
              onChange={(radius) => onChange({ ...block, radius: radius >= 20 ? 999 : radius })}
            />
            <SwitchField
              id="badge-upper"
              label="ALL CAPITALS"
              checked={block.uppercase}
              onChange={(uppercase) => onChange({ ...block, uppercase })}
            />
          </>
        ),
      };
    case "rating":
      return {
        content: (
          <>
            <RangeField
              label="Stars"
              unit=" of 5"
              value={block.value}
              min={0}
              max={5}
              onChange={(value) => onChange({ ...block, value })}
            />
            <TextField
              id="rating-label"
              label="Text beside the stars"
              value={block.label}
              placeholder="e.g. 4.8 from 1,200 reviews"
              onChange={(label) => onChange({ ...block, label })}
            />
            <AlignField value={block.align} onChange={(align) => onChange({ ...block, align })} />
          </>
        ),
        style: (
          <>
            <ColorField
              id="rating-color"
              label="Star colour"
              value={block.color}
              onChange={(color) => onChange({ ...block, color })}
            />
            <RangeField
              label="Star size"
              value={block.size}
              min={12}
              max={48}
              onChange={(size) => onChange({ ...block, size })}
            />
          </>
        ),
      };
    case "countdown":
      return {
        content: (
          <>
            <Field label="Ends on" htmlFor="countdown-target">
              <Input
                id="countdown-target"
                type="datetime-local"
                value={block.target}
                onChange={(e) => onChange({ ...block, target: e.target.value })}
              />
            </Field>
            <TextField
              id="countdown-title"
              label="Text above the timer"
              value={block.title}
              onChange={(title) => onChange({ ...block, title })}
            />
            <TextField
              id="countdown-expired"
              label="Text once the time is up"
              value={block.expired}
              onChange={(expired) => onChange({ ...block, expired })}
            />
            <AlignField value={block.align} onChange={(align) => onChange({ ...block, align })} />
            <p className="text-xs text-muted-foreground">
              An email cannot tick like a clock. The time left is worked out when the email is made,
              so each reader sees how much time was left at that moment.
            </p>
          </>
        ),
        style: (
          <>
            <ColorField
              id="countdown-fill"
              label="Box colour"
              value={block.fill}
              onChange={(fill) => onChange({ ...block, fill })}
            />
            <ColorField
              id="countdown-color"
              label="Number colour"
              value={block.color}
              onChange={(color) => onChange({ ...block, color })}
            />
            <ColorField
              id="countdown-label"
              label="Label colour"
              value={block.labelColor}
              onChange={(labelColor) => onChange({ ...block, labelColor })}
            />
            <RangeField
              label="Rounded corners"
              value={block.radius}
              min={0}
              max={24}
              onChange={(radius) => onChange({ ...block, radius })}
            />
          </>
        ),
      };
    case "table":
      return {
        content: (
          <>
            <Field label="Rows (one per line, columns split with |)" htmlFor="table-rows">
              <Textarea
                id="table-rows"
                rows={7}
                className="font-mono text-xs"
                value={block.rows.map((row) => row.join(" | ")).join("\n")}
                onChange={(e) =>
                  onChange({
                    ...block,
                    rows: e.target.value
                      .split("\n")
                      .map((line) => line.split("|").map((value) => value.trim())),
                  })
                }
              />
            </Field>
            <SwitchField
              id="table-header"
              label="First row is a heading"
              checked={block.header}
              onChange={(header) => onChange({ ...block, header })}
            />
            <SwitchField
              id="table-striped"
              label="Shade every other row"
              checked={block.striped}
              onChange={(striped) => onChange({ ...block, striped })}
            />
          </>
        ),
        style: (
          <>
            <ColorField
              id="table-head-bg"
              label="Heading row colour"
              value={block.headerBackground}
              onChange={(headerBackground) => onChange({ ...block, headerBackground })}
            />
            <ColorField
              id="table-head-color"
              label="Heading text colour"
              value={block.headerColor}
              onChange={(headerColor) => onChange({ ...block, headerColor })}
            />
            <ColorField
              id="table-color"
              label="Text colour"
              value={block.color}
              onChange={(color) => onChange({ ...block, color })}
            />
            <ColorField
              id="table-line"
              label="Line colour"
              value={block.lineColor}
              onChange={(lineColor) => onChange({ ...block, lineColor })}
            />
            <RangeField
              label="Text size"
              value={block.fontSize}
              min={11}
              max={20}
              onChange={(fontSize) => onChange({ ...block, fontSize })}
            />
          </>
        ),
      };
    case "gallery": {
      const setImage = (i: number, patch: Partial<(typeof block.images)[number]>) =>
        onChange({
          ...block,
          images: block.images.map((image, j) => (j === i ? { ...image, ...patch } : image)),
        });
      return {
        content: (
          <>
            {block.images.map((image, i) => (
              <div key={i} className="space-y-2 rounded-md border border-border p-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  Picture {i + 1}
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove picture ${i + 1}`}
                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                    onClick={() =>
                      onChange({ ...block, images: block.images.filter((_, j) => j !== i) })
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <ImageSource
                  id={`gallery-src-${i}`}
                  value={image.src}
                  onChange={(src) => setImage(i, { src })}
                />
                <TextField
                  id={`gallery-alt-${i}`}
                  label="Description"
                  value={image.alt}
                  onChange={(alt) => setImage(i, { alt })}
                />
                <TextField
                  id={`gallery-href-${i}`}
                  label="Opens this link (optional)"
                  value={image.href}
                  placeholder="https://"
                  onChange={(href) => setImage(i, { href })}
                />
              </div>
            ))}
            <Button
              variant="outline"
              size="sm"
              className="w-full gap-1"
              disabled={block.images.length >= 8}
              onClick={() =>
                onChange({ ...block, images: [...block.images, { src: "", alt: "", href: "" }] })
              }
            >
              <Plus className="h-4 w-4" /> Add picture
            </Button>
          </>
        ),
        style: (
          <>
            <RangeField
              label="Pictures per row"
              unit=""
              value={block.perRow}
              min={1}
              max={4}
              onChange={(perRow) => onChange({ ...block, perRow })}
            />
            <RangeField
              label="Space between pictures"
              value={block.gap}
              min={0}
              max={24}
              step={2}
              onChange={(gap) => onChange({ ...block, gap })}
            />
            <RangeField
              label="Rounded corners"
              value={block.radius}
              min={0}
              max={30}
              onChange={(radius) => onChange({ ...block, radius })}
            />
          </>
        ),
      };
    }
    case "buttons":
      return {
        content: (
          <>
            <LinksField links={block.items} onChange={(items) => onChange({ ...block, items })} />
            <AlignField value={block.align} onChange={(align) => onChange({ ...block, align })} />
          </>
        ),
        style: (
          <>
            <ColorField
              id="buttons-bg"
              label="Button colour"
              value={block.background2}
              onChange={(background2) => onChange({ ...block, background2 })}
            />
            <ColorField
              id="buttons-color"
              label="Text colour"
              value={block.color}
              onChange={(color) => onChange({ ...block, color })}
            />
            <SwitchField
              id="buttons-outline"
              label="Outline the other buttons"
              checked={block.outline}
              onChange={(outline) => onChange({ ...block, outline })}
            />
            <RangeField
              label="Rounded corners"
              value={block.radius}
              min={0}
              max={30}
              onChange={(radius) => onChange({ ...block, radius })}
            />
            <RangeField
              label="Text size"
              value={block.fontSize}
              min={11}
              max={22}
              onChange={(fontSize) => onChange({ ...block, fontSize })}
            />
            <RangeField
              label="Space between buttons"
              value={block.gap}
              min={0}
              max={32}
              step={2}
              onChange={(gap) => onChange({ ...block, gap })}
            />
          </>
        ),
      };
  }
}

function VariationChips({
  label,
  block,
  variations,
  onChange,
}: {
  label: string;
  block: Block;
  variations: BlockVariation[];
  onChange: (block: Block) => void;
}) {
  return (
    <Field label={label}>
      <div className="flex flex-wrap gap-1.5">
        {variations.map((variation) => {
          const active = isVariationActive(block, variation);
          return (
            <button
              key={variation.id}
              type="button"
              aria-pressed={active}
              aria-label={`${label}: ${variation.label}`}
              onClick={() => onChange(applyVariation(block, variation))}
              className={cn(
                "rounded-full border border-border px-3 py-1 text-xs font-medium text-foreground transition hover:border-primary",
                active && "border-primary bg-primary-light text-primary-hover",
              )}
            >
              {variation.label}
            </button>
          );
        })}
      </div>
    </Field>
  );
}

const PHONE_ALIGN: Array<{ value: "same" | Align; label: string }> = [
  { value: "same", label: "Same as on computers" },
  { value: "left", label: "Left" },
  { value: "center", label: "Centre" },
  { value: "right", label: "Right" },
];

export function BlockInspector({
  block,
  onChange,
}: {
  block: Block;
  onChange: (block: Block) => void;
}) {
  const { content, style } = panels(block, onChange);
  const first = content ? "content" : style ? "style" : "advanced";
  return (
    <div className="p-3">
      <div className="mb-2 text-xs font-semibold">{BLOCK_LABELS[block.type]}</div>
      <Tabs defaultValue={first}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="content" disabled={!content}>
            Content
          </TabsTrigger>
          <TabsTrigger value="style" disabled={!style}>
            Style
          </TabsTrigger>
          <TabsTrigger value="advanced">Advanced</TabsTrigger>
        </TabsList>
        <TabsContent value="content" className="space-y-4 pt-3">
          {content}
        </TabsContent>
        <TabsContent value="style" className="space-y-4 pt-3">
          {blockVariations(block.type).length ? (
            <VariationChips
              label="Quick style"
              block={block}
              variations={blockVariations(block.type)}
              onChange={onChange}
            />
          ) : null}
          {!["image", "divider", "spacer", "html", "rating"].includes(block.type) ? (
            <SelectField
              label="Font family"
              value={block.fontFamily || "inherit"}
              options={[{ value: "inherit", label: "Email default" }, ...FONT_OPTIONS]}
              onChange={(value) =>
                onChange({ ...block, fontFamily: value === "inherit" ? "" : value })
              }
            />
          ) : null}
          {style}
        </TabsContent>
        <TabsContent value="advanced" className="space-y-4 pt-3">
          <GroupTitle>Spacing</GroupTitle>
          <BoxField
            label="Space around"
            value={block.pad}
            onChange={(pad) => onChange({ ...block, pad })}
          />
          <BoxField
            label="Space outside"
            value={block.margin}
            onChange={(margin) => onChange({ ...block, margin })}
          />
          <p className="text-xs text-muted-foreground">
            Space around sits inside the background and border. Space outside pushes the whole box
            away from its neighbours.
          </p>
          <Separator />
          <GroupTitle>Size</GroupTitle>
          <RangeField
            label="Element width"
            unit="%"
            value={block.boxWidth}
            min={20}
            max={100}
            step={5}
            onChange={(boxWidth) => onChange({ ...block, boxWidth })}
          />
          {block.boxWidth < 100 ? (
            <AlignField
              label="Position in column"
              value={block.boxAlign}
              onChange={(boxAlign) => onChange({ ...block, boxAlign })}
            />
          ) : null}
          <p className="text-xs text-muted-foreground">
            You can also drag the blue edge of the selected element in the email.
          </p>
          <Separator />
          <GroupTitle>Box</GroupTitle>
          <VariationChips
            label="Box style"
            block={block}
            variations={BOX_VARIATIONS}
            onChange={onChange}
          />
          <ColorField
            id="box-bg"
            label="Background colour"
            value={block.background}
            allowEmpty
            onChange={(background) =>
              onChange({ ...block, background, gradientTo: background ? block.gradientTo : "" })
            }
          />
          <GradientFields
            id="box"
            from={block.background}
            to={block.gradientTo}
            angle={block.gradientAngle}
            onChange={(patch) => onChange({ ...block, ...patch })}
          />
          <RangeField
            label="Border thickness"
            value={block.borderWidth}
            min={0}
            max={8}
            onChange={(borderWidth) => onChange({ ...block, borderWidth })}
          />
          {block.borderWidth > 0 ? (
            <>
              <ColorField
                id="box-border"
                label="Border colour"
                value={block.borderColor}
                onChange={(borderColor) => onChange({ ...block, borderColor })}
              />
              <SelectField
                label="Border style"
                value={block.borderStyle}
                options={[
                  { value: "solid", label: "Solid" },
                  { value: "dashed", label: "Dashed" },
                  { value: "dotted", label: "Dotted" },
                ]}
                onChange={(borderStyle) => onChange({ ...block, borderStyle })}
              />
            </>
          ) : null}
          <RangeField
            label="Rounded corners"
            value={block.boxRadius}
            min={0}
            max={40}
            onChange={(boxRadius) => onChange({ ...block, boxRadius })}
          />
          <RangeField
            label="Shadow"
            value={block.shadow}
            min={0}
            max={32}
            step={2}
            onChange={(shadow) => onChange({ ...block, shadow })}
          />
          <Separator />
          <GroupTitle>Devices</GroupTitle>
          <SelectField
            label="Visibility"
            value={block.hideOn}
            options={VISIBILITY}
            onChange={(hideOn) => onChange({ ...block, hideOn })}
          />
          {"align" in block || block.type === "text" ? (
            <SelectField
              label="Alignment on phones"
              value={block.mobileAlign || "same"}
              options={PHONE_ALIGN}
              onChange={(value) =>
                onChange({ ...block, mobileAlign: value === "same" ? "" : value })
              }
            />
          ) : null}
          <Separator />
          <GroupTitle>Custom code</GroupTitle>
          <TextField
            id="block-css-class"
            label="CSS class name"
            value={block.cssClass}
            placeholder="for example: promo-box"
            onChange={(cssClass) => onChange({ ...block, cssClass })}
          />
          <p className="text-xs text-muted-foreground">
            Optional. Use this name in the custom CSS box under Email details.
          </p>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export function SectionInspector({
  section,
  onChange,
  onLayout,
  onColumn,
}: {
  section: Section;
  onChange: (patch: SectionPatch) => void;
  onLayout: (widths: number[]) => void;
  onColumn: (col: number, patch: ColumnPatch) => void;
}) {
  const current = section.columns.map((c) => c.width).join("/");
  const first = section.columns[0];
  return (
    <div className="p-3">
      <div className="mb-2 text-xs font-semibold">Section</div>
      <Tabs defaultValue="layout">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="layout">Layout</TabsTrigger>
          <TabsTrigger value="style">Style</TabsTrigger>
        </TabsList>
        <TabsContent value="layout" className="space-y-4 pt-3">
          <Field label="Columns">
            <div className="grid grid-cols-6 gap-1.5">
              {LAYOUTS.map((layout) => (
                <button
                  key={layout.id}
                  type="button"
                  title={layout.label}
                  aria-label={layout.label}
                  aria-pressed={layout.widths.join("/") === current}
                  onClick={() => onLayout(layout.widths)}
                  className={cn(
                    "rounded-md border border-border p-1 transition hover:border-primary",
                    layout.widths.join("/") === current && "border-primary bg-primary-light",
                  )}
                >
                  <LayoutGlyph widths={layout.widths} />
                </button>
              ))}
            </div>
          </Field>
          {section.columns.length === 2 && first ? (
            <RangeField
              label="Left column width"
              unit="%"
              value={Math.round(first.width)}
              min={20}
              max={80}
              step={5}
              onChange={(w) => onLayout([w, 100 - w])}
            />
          ) : null}
          {section.columns.length > 1 ? (
            <>
              <RangeField
                label="Space between columns"
                value={section.gap}
                min={0}
                max={48}
                step={2}
                onChange={(gap) => onChange({ gap })}
              />
              <SelectField
                label="Line up columns"
                value={section.valign}
                options={[
                  { value: "top", label: "At the top" },
                  { value: "middle", label: "In the middle" },
                  { value: "bottom", label: "At the bottom" },
                ]}
                onChange={(valign) => onChange({ valign })}
              />
              <SwitchField
                id="section-stack"
                label="Stack columns on phones"
                checked={section.stackOnMobile}
                onChange={(stackOnMobile) => onChange({ stackOnMobile })}
              />
            </>
          ) : null}
          <BoxField
            label="Space inside section"
            value={section.pad}
            onChange={(pad) => onChange({ pad })}
          />
          <Separator />
          <GroupTitle>Size</GroupTitle>
          <RangeField
            label="Minimum height"
            value={section.minHeight}
            min={0}
            max={MAX_SECTION_HEIGHT}
            step={10}
            onChange={(minHeight) => onChange({ minHeight })}
          />
          <RangeField
            label="Content width"
            unit="%"
            value={section.contentWidth}
            min={MIN_CONTENT_WIDTH}
            max={100}
            step={5}
            onChange={(contentWidth) => onChange({ contentWidth })}
          />
          <p className="text-xs text-muted-foreground">
            In the email, drag the bottom edge of a section to make it taller, its right edge to
            make it narrower, and the lines between columns to change their widths. A height of 0
            fits the content.
          </p>
          <Separator />
          <GroupTitle>Columns</GroupTitle>
          {section.columns.map((column, col) => (
            <div key={col} className="space-y-3 rounded-lg border border-border p-3">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>Column {col + 1}</span>
                <span className="font-normal tabular-nums text-muted-foreground">
                  {Math.round(column.width)}% wide
                </span>
              </div>
              <ColorField
                id={`column-bg-${col}`}
                label="Background colour"
                value={column.background}
                allowEmpty
                onChange={(background) => onColumn(col, { background })}
              />
              <RangeField
                label="Space inside"
                value={column.pad}
                min={0}
                max={40}
                step={2}
                onChange={(pad) => onColumn(col, { pad })}
              />
              <RangeField
                label="Rounded corners"
                value={column.radius}
                min={0}
                max={40}
                step={2}
                onChange={(radius) => onColumn(col, { radius })}
              />
            </div>
          ))}
        </TabsContent>
        <TabsContent value="style" className="space-y-4 pt-3">
          <ColorField
            id="section-bg"
            label="Background colour"
            value={section.background}
            allowEmpty
            onChange={(background) =>
              onChange({ background, gradientTo: background ? section.gradientTo : "" })
            }
          />
          <GradientFields
            id="section"
            from={section.background}
            to={section.gradientTo}
            angle={section.gradientAngle}
            onChange={onChange}
          />
          <RangeField
            label="Section rounded corners"
            value={section.radius}
            min={0}
            max={40}
            onChange={(radius) => onChange({ radius })}
          />
          <RangeField
            label="Section shadow"
            value={section.shadow}
            min={0}
            max={32}
            step={2}
            onChange={(shadow) => onChange({ shadow })}
          />
          <RangeField
            label="Section border"
            value={section.borderWidth}
            min={0}
            max={8}
            onChange={(borderWidth) => onChange({ borderWidth })}
          />
          {section.borderWidth > 0 ? (
            <>
              <ColorField
                id="section-border"
                label="Section border colour"
                value={section.borderColor}
                onChange={(borderColor) => onChange({ borderColor })}
              />
              <SelectField
                label="Section border style"
                value={section.borderStyle}
                options={[
                  { value: "solid", label: "Solid" },
                  { value: "dashed", label: "Dashed" },
                  { value: "dotted", label: "Dotted" },
                ]}
                onChange={(borderStyle) => onChange({ borderStyle })}
              />
            </>
          ) : null}
          <Separator />
          <TextField
            id="section-bg-image"
            label="Background image link"
            value={section.backgroundImage.startsWith("data:") ? "" : section.backgroundImage}
            placeholder={
              section.backgroundImage.startsWith("data:") ? "Uploaded image" : "https://"
            }
            onChange={(backgroundImage) => onChange({ backgroundImage })}
          />
          <ImageUpload onPick={(backgroundImage) => onChange({ backgroundImage })} />
          {section.backgroundImage ? (
            <div className="grid grid-cols-2 gap-2">
              <SelectField
                label="Image fit"
                value={section.backgroundSize}
                options={[
                  { value: "cover", label: "Fill section" },
                  { value: "contain", label: "Fit whole image" },
                ]}
                onChange={(backgroundSize) => onChange({ backgroundSize })}
              />
              <SelectField
                label="Image position"
                value={section.backgroundPosition}
                options={[
                  { value: "left", label: "Left" },
                  { value: "center", label: "Centre" },
                  { value: "right", label: "Right" },
                ]}
                onChange={(backgroundPosition) => onChange({ backgroundPosition })}
              />
            </div>
          ) : null}
          {section.backgroundImage ? (
            <Button
              variant="ghost"
              size="sm"
              className="w-full"
              onClick={() => onChange({ backgroundImage: "" })}
            >
              Remove background image
            </Button>
          ) : null}
          <p className="text-xs text-muted-foreground">
            Some email apps, such as older Outlook, do not show background images. Set a background
            colour too.
          </p>
          <Separator />
          <SelectField
            label="Visibility"
            value={section.hideOn}
            options={VISIBILITY}
            onChange={(hideOn) => onChange({ hideOn })}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export function EmailInspector({
  subject,
  preheader,
  settings,
  onSubject,
  onPreheader,
  onSettings,
  onTheme,
  globalStyles,
  onGlobalStyles,
}: {
  subject: string;
  preheader: string;
  settings: EmailSettings;
  onSubject: (value: string) => void;
  onPreheader: (value: string) => void;
  onSettings: (patch: Partial<EmailSettings>) => void;
  onTheme: (themeId: string) => void;
  globalStyles: GlobalStyles;
  onGlobalStyles: (patch: Partial<GlobalStyles>) => void;
}) {
  return (
    <div className="space-y-4 p-3">
      <div className="text-sm font-semibold">Email details</div>
      <TextField id="email-subject" label="Subject line" value={subject} onChange={onSubject} />
      <p
        data-testid="subject-count"
        className={cn(
          "-mt-2 text-xs",
          subject.length > SUBJECT_MAX ? "text-error-content" : "text-muted-foreground",
        )}
      >
        {subject.length} of {SUBJECT_MAX} characters
      </p>
      <TextField
        id="email-preheader"
        label="Preview text"
        value={preheader}
        onChange={onPreheader}
      />
      <Separator />
      <GroupTitle>Brand themes</GroupTitle>
      <p className="text-xs text-muted-foreground">
        Recolour the whole email in one click. Your text, images and links stay in place.
      </p>
      <div className="grid grid-cols-2 gap-2">
        {EMAIL_THEMES.map((theme) => (
          <button
            key={theme.id}
            type="button"
            aria-label={`Apply ${theme.name} theme`}
            onClick={() => onTheme(theme.id)}
            className="rounded-lg border border-border bg-card p-2.5 text-left transition hover:border-primary hover:shadow-sm"
          >
            <span className="mb-2 flex gap-1">
              {theme.colors.map((color) => (
                <span
                  key={color}
                  className="h-5 flex-1 rounded-sm border border-border/60"
                  style={{ backgroundColor: color }}
                />
              ))}
            </span>
            <span className="block text-xs font-semibold text-foreground">{theme.name}</span>
            <span className="mt-0.5 block text-[10px] leading-4 text-muted-foreground">
              {theme.description}
            </span>
          </button>
        ))}
      </div>
      <Separator />
      <GroupTitle>Look</GroupTitle>
      <SelectField
        label="Default font family"
        value={settings.fontFamily}
        options={FONT_OPTIONS}
        onChange={(fontFamily) => onSettings({ fontFamily })}
      />
      <RangeField
        label="Email width"
        value={settings.width}
        min={480}
        max={720}
        step={10}
        onChange={(width) => onSettings({ width })}
      />
      <ColorField
        id="email-body-bg"
        label="Outer background"
        value={settings.bodyBackground}
        onChange={(bodyBackground) => onSettings({ bodyBackground })}
      />
      <ColorField
        id="email-content-bg"
        label="Email background"
        value={settings.contentBackground}
        onChange={(contentBackground) => onSettings({ contentBackground })}
      />
      <ColorField
        id="email-link"
        label="Link colour"
        value={settings.linkColor}
        onChange={(linkColor) => onSettings({ linkColor })}
      />
      <RangeField
        label="Rounded email corners"
        value={settings.contentRadius}
        min={0}
        max={32}
        step={2}
        onChange={(contentRadius) => onSettings({ contentRadius })}
      />
      <RangeField
        label="Space around email"
        value={settings.outerPadding}
        min={0}
        max={64}
        step={4}
        onChange={(outerPadding) => onSettings({ outerPadding })}
      />
      <Separator />
      <GroupTitle>Styles for every element</GroupTitle>
      <p className="text-xs text-muted-foreground">
        A change here restyles every heading, text and button in the email at once.
      </p>
      <SelectField
        label="All headings: font"
        value={globalStyles.headingFont || "inherit"}
        options={[{ value: "inherit", label: "Email default" }, ...FONT_OPTIONS]}
        onChange={(value) => onGlobalStyles({ headingFont: value === "inherit" ? "" : value })}
      />
      <ColorField
        id="global-heading-color"
        label="All headings: colour"
        value={globalStyles.headingColor}
        onChange={(headingColor) => onGlobalStyles({ headingColor })}
      />
      <ColorField
        id="global-text-color"
        label="All text: colour"
        value={globalStyles.textColor}
        onChange={(textColor) => onGlobalStyles({ textColor })}
      />
      <RangeField
        label="All text: size"
        value={globalStyles.textSize}
        min={12}
        max={24}
        onChange={(textSize) => onGlobalStyles({ textSize })}
      />
      <ColorField
        id="global-button-color"
        label="All buttons: colour"
        value={globalStyles.buttonColor}
        onChange={(buttonColor) => onGlobalStyles({ buttonColor })}
      />
      <ColorField
        id="global-button-text"
        label="All buttons: text colour"
        value={globalStyles.buttonTextColor}
        onChange={(buttonTextColor) => onGlobalStyles({ buttonTextColor })}
      />
      <RangeField
        label="All buttons: rounded corners"
        value={globalStyles.buttonRadius}
        min={0}
        max={40}
        onChange={(buttonRadius) => onGlobalStyles({ buttonRadius })}
      />
      <Separator />
      <GroupTitle>Custom CSS</GroupTitle>
      <Field label="Extra CSS for the finished email" htmlFor="email-custom-css">
        <Textarea
          id="email-custom-css"
          value={settings.customCss}
          rows={6}
          spellCheck={false}
          placeholder={".promo-box { border: 2px dashed #111827; }"}
          className="font-mono text-xs"
          onChange={(e) => onSettings({ customCss: e.target.value })}
        />
      </Field>
      <p className="text-xs text-muted-foreground">
        Shown in Preview and in the exported email, not while editing. Some email apps, such as
        Gmail on phones, ignore custom CSS.
      </p>
    </div>
  );
}
