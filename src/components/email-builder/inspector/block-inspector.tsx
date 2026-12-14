import type { ReactNode } from "react";
import { MousePointerClick, Palette, Plus, Settings2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  applyVariation,
  BLOCK_LABELS,
  blockVariations,
  BOX_VARIATIONS,
  FONT_OPTIONS,
  HEADING_SIZES,
  isVariationActive,
  type Align,
  type Block,
  type BlockVariation,
  type HideOn,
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
  VariablePickerButton,
} from "../fields";

const MAX_IMAGE_BYTES = 400 * 1024;

const VISIBILITY: Array<{ value: HideOn; label: string }> = [
  { value: "none", label: "Show everywhere" },
  { value: "mobile", label: "Hide on mobile" },
  { value: "desktop", label: "Hide on desktop" },
];

const PHONE_ALIGN: Array<{ value: "same" | Align; label: string }> = [
  { value: "same", label: "Same as desktop" },
  { value: "left", label: "Left" },
  { value: "center", label: "Center" },
  { value: "right", label: "Right" },
];

const WEIGHT_OPTIONS = [
  { value: "400", label: "Regular" },
  { value: "600", label: "Semi-bold" },
  { value: "700", label: "Bold" },
  { value: "800", label: "Extra bold" },
];

export function EmptyInspector({
  onOpenEmail,
  onOpenTheme,
}: {
  onOpenEmail: () => void;
  onOpenTheme: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <MousePointerClick className="h-5 w-5" />
      </div>
      <div className="space-y-1">
        <div className="text-xs font-semibold text-foreground">No element selected</div>
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Click any element or section on the canvas to inspect and style its properties.
        </p>
      </div>
      <div className="flex gap-2 pt-1">
        <Button
          variant="outline"
          size="sm"
          className="h-7 gap-1.5 text-[11px]"
          onClick={onOpenEmail}
        >
          <Settings2 className="h-3.5 w-3.5" /> Email
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="h-7 gap-1.5 text-[11px]"
          onClick={onOpenTheme}
        >
          <Palette className="h-3.5 w-3.5" /> Theme
        </Button>
      </div>
    </div>
  );
}

function ImageSourceField({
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
    <div className="space-y-2">
      <TextField
        id={id}
        label="Image URL"
        value={uploaded ? "" : value}
        placeholder={uploaded ? "Uploaded image" : "https://"}
        onChange={onChange}
      />
      <Button asChild variant="outline" size="sm" className="w-full gap-1.5 text-xs">
        <label className="cursor-pointer">
          <Upload className="h-3.5 w-3.5" /> Upload image
          <input
            type="file"
            accept="image/png,image/jpeg,image/gif,image/webp"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              if (file.size > MAX_IMAGE_BYTES) {
                toast.error("Image is larger than 400 KB. Use a smaller file or add from Assets.");
                return;
              }
              const reader = new FileReader();
              reader.onload = () => {
                if (typeof reader.result === "string") onChange(reader.result);
              };
              reader.readAsDataURL(file);
            }}
          />
        </label>
      </Button>
    </div>
  );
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
              onClick={() => onChange(applyVariation(block, variation))}
              className={cn(
                "rounded-md border border-border px-2.5 py-1 text-[11px] font-medium text-foreground transition hover:border-primary",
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

function renderContentFields(block: Block, onChange: (block: Block) => void): ReactNode {
  switch (block.type) {
    case "heading":
      return (
        <>
          <TextField
            id="heading-text"
            label="Heading text"
            value={block.text}
            allowVariables
            onChange={(text) => onChange({ ...block, text })}
          />
          <SelectField
            label="Level"
            value={String(block.level) as "1" | "2" | "3"}
            options={[
              { value: "1", label: "H1 · Main heading" },
              { value: "2", label: "H2 · Subheading" },
              { value: "3", label: "H3 · Small heading" },
            ]}
            onChange={(v) => {
              const level = Number(v) as 1 | 2 | 3;
              onChange({ ...block, level, fontSize: HEADING_SIZES[level] });
            }}
          />
          <AlignField value={block.align} onChange={(align) => onChange({ ...block, align })} />
        </>
      );
    case "text":
      return (
        <p className="rounded-md bg-primary-light p-2.5 text-[11px] leading-relaxed text-primary-hover">
          Edit text directly on the canvas. Use the top formatting bar for links, lists, colors, and
          variables.
        </p>
      );
    case "button":
      return (
        <>
          <TextField
            id="button-label"
            label="Label"
            value={block.label}
            allowVariables
            onChange={(label) => onChange({ ...block, label })}
          />
          <TextField
            id="button-url"
            label="Link URL"
            value={block.url}
            placeholder="https://"
            allowVariables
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
      );
    case "buttons":
      return (
        <>
          <LinksField links={block.items} onChange={(items) => onChange({ ...block, items })} />
          <AlignField value={block.align} onChange={(align) => onChange({ ...block, align })} />
        </>
      );
    case "image":
      return (
        <>
          <ImageSourceField
            id="image-src"
            value={block.src}
            onChange={(src) => onChange({ ...block, src })}
          />
          <TextField
            id="image-alt"
            label="Alt text"
            value={block.alt}
            allowVariables
            onChange={(alt) => onChange({ ...block, alt })}
          />
          <TextField
            id="image-href"
            label="Click URL"
            value={block.href}
            placeholder="https://"
            allowVariables
            onChange={(href) => onChange({ ...block, href })}
          />
        </>
      );
    case "social":
    case "menu":
      return (
        <>
          <LinksField links={block.links} onChange={(links) => onChange({ ...block, links })} />
          <AlignField value={block.align} onChange={(align) => onChange({ ...block, align })} />
        </>
      );
    case "product":
      return (
        <>
          <ImageSourceField
            id="product-image"
            value={block.image}
            onChange={(image) => onChange({ ...block, image })}
          />
          <TextField
            id="product-title"
            label="Product name"
            value={block.title}
            allowVariables
            onChange={(title) => onChange({ ...block, title })}
          />
          <TextField
            id="product-description"
            label="Description"
            value={block.description}
            allowVariables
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
              label="Compare at"
              value={block.oldPrice}
              placeholder="Optional"
              onChange={(oldPrice) => onChange({ ...block, oldPrice })}
            />
          </div>
          <TextField
            id="product-button"
            label="CTA text"
            value={block.buttonLabel}
            onChange={(buttonLabel) => onChange({ ...block, buttonLabel })}
          />
          <TextField
            id="product-url"
            label="Product URL"
            value={block.url}
            placeholder="https://"
            allowVariables
            onChange={(url) => onChange({ ...block, url })}
          />
        </>
      );
    case "quote":
      return (
        <>
          <Field
            label="Quote"
            htmlFor="quote-text"
            action={
              <VariablePickerButton
                onInsert={(token) => onChange({ ...block, text: `${block.text} ${token}`.trim() })}
              />
            }
          >
            <Textarea
              id="quote-text"
              rows={3}
              value={block.text}
              onChange={(e) => onChange({ ...block, text: e.target.value })}
            />
          </Field>
          <TextField
            id="quote-author"
            label="Author"
            value={block.author}
            allowVariables
            onChange={(author) => onChange({ ...block, author })}
          />
          <TextField
            id="quote-role"
            label="Role / company"
            value={block.role}
            placeholder="Optional"
            onChange={(role) => onChange({ ...block, role })}
          />
          <AlignField value={block.align} onChange={(align) => onChange({ ...block, align })} />
        </>
      );
    case "coupon":
      return (
        <>
          <TextField
            id="coupon-code"
            label="Coupon code"
            value={block.code}
            allowVariables
            onChange={(code) => onChange({ ...block, code })}
          />
          <TextField
            id="coupon-title"
            label="Headline"
            value={block.title}
            allowVariables
            onChange={(title) => onChange({ ...block, title })}
          />
          <TextField
            id="coupon-note"
            label="Footnote"
            value={block.note}
            placeholder="Optional"
            onChange={(note) => onChange({ ...block, note })}
          />
          <AlignField value={block.align} onChange={(align) => onChange({ ...block, align })} />
        </>
      );
    case "video":
      return (
        <>
          <ImageSourceField
            id="video-thumbnail"
            value={block.thumbnail}
            onChange={(thumbnail) => onChange({ ...block, thumbnail })}
          />
          <TextField
            id="video-url"
            label="Video URL"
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
        </>
      );
    case "list":
      return (
        <>
          <Field label="Items (one per line)" htmlFor="list-items">
            <Textarea
              id="list-items"
              rows={5}
              value={block.items.join("\n")}
              onChange={(e) => onChange({ ...block, items: e.target.value.split("\n") })}
            />
          </Field>
          <SelectField
            label="Marker"
            value={block.marker}
            options={[
              { value: "check", label: "Check ✓" },
              { value: "dot", label: "Bullet •" },
              { value: "arrow", label: "Arrow →" },
              { value: "number", label: "Numbered 1. 2." },
            ]}
            onChange={(marker) => onChange({ ...block, marker })}
          />
        </>
      );
    case "badge":
      return (
        <>
          <TextField
            id="badge-label"
            label="Badge text"
            value={block.label}
            allowVariables
            onChange={(label) => onChange({ ...block, label })}
          />
          <AlignField value={block.align} onChange={(align) => onChange({ ...block, align })} />
        </>
      );
    case "rating":
      return (
        <>
          <RangeField
            label="Stars"
            unit=" / 5"
            value={block.value}
            min={0}
            max={5}
            onChange={(value) => onChange({ ...block, value })}
          />
          <TextField
            id="rating-label"
            label="Caption"
            value={block.label}
            onChange={(label) => onChange({ ...block, label })}
          />
          <AlignField value={block.align} onChange={(align) => onChange({ ...block, align })} />
        </>
      );
    case "countdown":
      return (
        <>
          <Field label="Target date" htmlFor="countdown-target">
            <Input
              id="countdown-target"
              type="datetime-local"
              value={block.target}
              onChange={(e) => onChange({ ...block, target: e.target.value })}
            />
          </Field>
          <TextField
            id="countdown-title"
            label="Headline"
            value={block.title}
            allowVariables
            onChange={(title) => onChange({ ...block, title })}
          />
          <TextField
            id="countdown-expired"
            label="Expired message"
            value={block.expired}
            onChange={(expired) => onChange({ ...block, expired })}
          />
          <AlignField value={block.align} onChange={(align) => onChange({ ...block, align })} />
        </>
      );
    case "table":
      return (
        <>
          <Field label="Rows (split columns with |)" htmlFor="table-rows">
            <Textarea
              id="table-rows"
              rows={6}
              className="font-mono text-xs"
              value={block.rows.map((r) => r.join(" | ")).join("\n")}
              onChange={(e) =>
                onChange({
                  ...block,
                  rows: e.target.value
                    .split("\n")
                    .map((line) => line.split("|").map((cell) => cell.trim())),
                })
              }
            />
          </Field>
          <SwitchField
            id="table-header"
            label="Header row"
            checked={block.header}
            onChange={(header) => onChange({ ...block, header })}
          />
          <SwitchField
            id="table-striped"
            label="Striped rows"
            checked={block.striped}
            onChange={(striped) => onChange({ ...block, striped })}
          />
        </>
      );
    case "gallery": {
      const updateImg = (idx: number, patch: Partial<(typeof block.images)[number]>) =>
        onChange({
          ...block,
          images: block.images.map((img, i) => (i === idx ? { ...img, ...patch } : img)),
        });
      return (
        <>
          {block.images.map((img, i) => (
            <div key={i} className="space-y-2 rounded-md border border-border p-2">
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span>Image {i + 1}</span>
                <button
                  type="button"
                  aria-label={`Remove image ${i + 1}`}
                  className="inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:text-destructive"
                  onClick={() =>
                    onChange({ ...block, images: block.images.filter((_, j) => j !== i) })
                  }
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <ImageSourceField
                id={`gallery-src-${i}`}
                value={img.src}
                onChange={(src) => updateImg(i, { src })}
              />
              <TextField
                id={`gallery-alt-${i}`}
                label="Alt text"
                value={img.alt}
                onChange={(alt) => updateImg(i, { alt })}
              />
            </div>
          ))}
          <Button
            variant="outline"
            size="sm"
            className="w-full gap-1 text-xs"
            disabled={block.images.length >= 8}
            onClick={() =>
              onChange({ ...block, images: [...block.images, { src: "", alt: "", href: "" }] })
            }
          >
            <Plus className="h-3.5 w-3.5" /> Add image
          </Button>
        </>
      );
    }
    case "html":
      return (
        <Field label="Custom HTML" htmlFor="html-code">
          <Textarea
            id="html-code"
            value={block.code}
            rows={10}
            spellCheck={false}
            placeholder="<p>Paste custom HTML here</p>"
            className="font-mono text-xs"
            onChange={(e) => onChange({ ...block, code: e.target.value })}
          />
        </Field>
      );
    case "divider":
    case "spacer":
      return null;
  }
}

function renderStyleFields(block: Block, onChange: (block: Block) => void): ReactNode {
  switch (block.type) {
    case "heading":
      return (
        <>
          <ColorField
            id="heading-color"
            label="Text color"
            value={block.color}
            onChange={(color) => onChange({ ...block, color })}
          />
          <RangeField
            label="Font size"
            value={block.fontSize}
            min={12}
            max={64}
            onChange={(fontSize) => onChange({ ...block, fontSize })}
          />
          <SelectField
            label="Weight"
            value={String(block.weight)}
            options={WEIGHT_OPTIONS}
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
          <SwitchField
            id="heading-upper"
            label="Uppercase"
            checked={block.uppercase}
            onChange={(uppercase) => onChange({ ...block, uppercase })}
          />
          <SwitchField
            id="heading-italic"
            label="Italic"
            checked={block.italic}
            onChange={(italic) => onChange({ ...block, italic })}
          />
        </>
      );
    case "text":
      return (
        <>
          <ColorField
            id="text-color"
            label="Text color"
            value={block.color}
            onChange={(color) => onChange({ ...block, color })}
          />
          <RangeField
            label="Font size"
            value={block.fontSize}
            min={11}
            max={24}
            onChange={(fontSize) => onChange({ ...block, fontSize })}
          />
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
      );
    case "button":
      return (
        <>
          <ColorField
            id="button-bg"
            label="Button fill"
            value={block.background2}
            onChange={(background2) => onChange({ ...block, background2 })}
          />
          <ColorField
            id="button-color"
            label="Text color"
            value={block.color}
            onChange={(color) => onChange({ ...block, color })}
          />
          <RangeField
            label="Font size"
            value={block.fontSize}
            min={11}
            max={24}
            onChange={(fontSize) => onChange({ ...block, fontSize })}
          />
          <RangeField
            label="Vertical padding"
            value={block.padY}
            min={4}
            max={30}
            onChange={(padY) => onChange({ ...block, padY })}
          />
          <RangeField
            label="Horizontal padding"
            value={block.padX}
            min={8}
            max={80}
            onChange={(padX) => onChange({ ...block, padX })}
          />
          <RangeField
            label="Corner radius"
            value={block.radius}
            min={0}
            max={40}
            onChange={(radius) => onChange({ ...block, radius })}
          />
        </>
      );
    case "buttons":
      return (
        <>
          <ColorField
            id="buttons-bg"
            label="Button fill"
            value={block.background2}
            onChange={(background2) => onChange({ ...block, background2 })}
          />
          <ColorField
            id="buttons-color"
            label="Text color"
            value={block.color}
            onChange={(color) => onChange({ ...block, color })}
          />
          <SwitchField
            id="buttons-outline"
            label="Outline secondary buttons"
            checked={block.outline}
            onChange={(outline) => onChange({ ...block, outline })}
          />
          <RangeField
            label="Corner radius"
            value={block.radius}
            min={0}
            max={30}
            onChange={(radius) => onChange({ ...block, radius })}
          />
          <RangeField
            label="Gap"
            value={block.gap}
            min={0}
            max={32}
            step={2}
            onChange={(gap) => onChange({ ...block, gap })}
          />
        </>
      );
    case "image":
      return (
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
            label="Corner radius"
            value={block.radius}
            min={0}
            max={60}
            onChange={(radius) => onChange({ ...block, radius })}
          />
        </>
      );
    case "divider":
      return (
        <>
          <ColorField
            id="divider-color"
            label="Line color"
            value={block.color}
            onChange={(color) => onChange({ ...block, color })}
          />
          <SelectField
            label="Style"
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
        </>
      );
    case "spacer":
      return (
        <RangeField
          label="Height"
          value={block.height}
          min={4}
          max={160}
          step={4}
          onChange={(height) => onChange({ ...block, height })}
        />
      );
    case "social":
      return (
        <ColorField
          id="social-color"
          label="Button color"
          value={block.color}
          onChange={(color) => onChange({ ...block, color })}
        />
      );
    case "menu":
      return (
        <>
          <ColorField
            id="menu-color"
            label="Text color"
            value={block.color}
            onChange={(color) => onChange({ ...block, color })}
          />
          <RangeField
            label="Font size"
            value={block.fontSize}
            min={11}
            max={22}
            onChange={(fontSize) => onChange({ ...block, fontSize })}
          />
          <RangeField
            label="Link gap"
            value={block.gap}
            min={4}
            max={60}
            step={2}
            onChange={(gap) => onChange({ ...block, gap })}
          />
        </>
      );
    case "product":
      return (
        <>
          <AlignField value={block.align} onChange={(align) => onChange({ ...block, align })} />
          <ColorField
            id="product-title-color"
            label="Title color"
            value={block.titleColor}
            onChange={(titleColor) => onChange({ ...block, titleColor })}
          />
          <ColorField
            id="product-accent"
            label="CTA color"
            value={block.accent}
            onChange={(accent) => onChange({ ...block, accent })}
          />
        </>
      );
    case "quote":
      return (
        <>
          <ColorField
            id="quote-color"
            label="Text color"
            value={block.color}
            onChange={(color) => onChange({ ...block, color })}
          />
          <ColorField
            id="quote-accent"
            label="Accent color"
            value={block.accent}
            onChange={(accent) => onChange({ ...block, accent })}
          />
          <RangeField
            label="Font size"
            value={block.fontSize}
            min={12}
            max={28}
            onChange={(fontSize) => onChange({ ...block, fontSize })}
          />
        </>
      );
    case "coupon":
      return (
        <>
          <ColorField
            id="coupon-accent"
            label="Code & border color"
            value={block.accent}
            onChange={(accent) => onChange({ ...block, accent })}
          />
          <ColorField
            id="coupon-fill"
            label="Background fill"
            value={block.fill}
            onChange={(fill) => onChange({ ...block, fill })}
          />
          <RangeField
            label="Corner radius"
            value={block.radius}
            min={0}
            max={30}
            onChange={(radius) => onChange({ ...block, radius })}
          />
        </>
      );
    case "video":
      return (
        <>
          <ColorField
            id="video-accent"
            label="Button color"
            value={block.accent}
            onChange={(accent) => onChange({ ...block, accent })}
          />
          <RangeField
            label="Corner radius"
            value={block.radius}
            min={0}
            max={40}
            onChange={(radius) => onChange({ ...block, radius })}
          />
        </>
      );
    case "list":
      return (
        <>
          <ColorField
            id="list-color"
            label="Text color"
            value={block.color}
            onChange={(color) => onChange({ ...block, color })}
          />
          <ColorField
            id="list-marker-color"
            label="Marker color"
            value={block.markerColor}
            onChange={(markerColor) => onChange({ ...block, markerColor })}
          />
          <RangeField
            label="Font size"
            value={block.fontSize}
            min={11}
            max={24}
            onChange={(fontSize) => onChange({ ...block, fontSize })}
          />
        </>
      );
    case "badge":
      return (
        <>
          <ColorField
            id="badge-bg"
            label="Fill color"
            value={block.background2}
            onChange={(background2) => onChange({ ...block, background2 })}
          />
          <ColorField
            id="badge-color"
            label="Text color"
            value={block.color}
            onChange={(color) => onChange({ ...block, color })}
          />
          <RangeField
            label="Corner radius"
            value={Math.min(block.radius, 20)}
            min={0}
            max={20}
            onChange={(radius) => onChange({ ...block, radius: radius >= 20 ? 999 : radius })}
          />
        </>
      );
    case "rating":
      return (
        <>
          <ColorField
            id="rating-color"
            label="Star color"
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
      );
    case "countdown":
      return (
        <>
          <ColorField
            id="countdown-fill"
            label="Box fill"
            value={block.fill}
            onChange={(fill) => onChange({ ...block, fill })}
          />
          <ColorField
            id="countdown-color"
            label="Number color"
            value={block.color}
            onChange={(color) => onChange({ ...block, color })}
          />
          <RangeField
            label="Corner radius"
            value={block.radius}
            min={0}
            max={24}
            onChange={(radius) => onChange({ ...block, radius })}
          />
        </>
      );
    case "table":
      return (
        <>
          <ColorField
            id="table-head-bg"
            label="Header fill"
            value={block.headerBackground}
            onChange={(headerBackground) => onChange({ ...block, headerBackground })}
          />
          <ColorField
            id="table-head-color"
            label="Header text"
            value={block.headerColor}
            onChange={(headerColor) => onChange({ ...block, headerColor })}
          />
          <ColorField
            id="table-line"
            label="Border color"
            value={block.lineColor}
            onChange={(lineColor) => onChange({ ...block, lineColor })}
          />
        </>
      );
    case "gallery":
      return (
        <>
          <RangeField
            label="Columns"
            unit=""
            value={block.perRow}
            min={1}
            max={4}
            onChange={(perRow) => onChange({ ...block, perRow })}
          />
          <RangeField
            label="Gap"
            value={block.gap}
            min={0}
            max={24}
            step={2}
            onChange={(gap) => onChange({ ...block, gap })}
          />
          <RangeField
            label="Corner radius"
            value={block.radius}
            min={0}
            max={30}
            onChange={(radius) => onChange({ ...block, radius })}
          />
        </>
      );
    case "html":
      return null;
  }
}

export function BlockInspector({
  block,
  onChange,
}: {
  block: Block;
  onChange: (block: Block) => void;
}) {
  const content = renderContentFields(block, onChange);
  const style = renderStyleFields(block, onChange);
  const defaultTab = content ? "content" : style ? "style" : "box";

  return (
    <div className="p-3">
      <div className="mb-2 text-xs font-semibold text-foreground">{BLOCK_LABELS[block.type]}</div>
      <Tabs defaultValue={defaultTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="content" disabled={!content}>
            Content
          </TabsTrigger>
          <TabsTrigger value="style" disabled={!style}>
            Style
          </TabsTrigger>
          <TabsTrigger value="box">Box</TabsTrigger>
        </TabsList>

        <TabsContent value="content" className="space-y-3.5 pt-3">
          {content}
        </TabsContent>

        <TabsContent value="style" className="space-y-3.5 pt-3">
          {blockVariations(block.type).length > 0 ? (
            <VariationChips
              label="Presets"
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

        <TabsContent value="box" className="space-y-3.5 pt-3">
          <GroupTitle>Spacing</GroupTitle>
          <BoxField
            label="Padding"
            value={block.pad}
            onChange={(pad) => onChange({ ...block, pad })}
          />
          <BoxField
            label="Margin"
            value={block.margin}
            onChange={(margin) => onChange({ ...block, margin })}
          />

          <Separator />
          <GroupTitle>Size</GroupTitle>
          <RangeField
            label="Width"
            unit="%"
            value={block.boxWidth}
            min={20}
            max={100}
            step={5}
            onChange={(boxWidth) => onChange({ ...block, boxWidth })}
          />
          {block.boxWidth < 100 ? (
            <AlignField
              label="Box alignment"
              value={block.boxAlign}
              onChange={(boxAlign) => onChange({ ...block, boxAlign })}
            />
          ) : null}

          <Separator />
          <GroupTitle>Container</GroupTitle>
          <VariationChips
            label="Quick box"
            block={block}
            variations={BOX_VARIATIONS}
            onChange={onChange}
          />
          <ColorField
            id="box-bg"
            label="Background"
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
            label="Border width"
            value={block.borderWidth}
            min={0}
            max={8}
            onChange={(borderWidth) => onChange({ ...block, borderWidth })}
          />
          {block.borderWidth > 0 ? (
            <ColorField
              id="box-border"
              label="Border color"
              value={block.borderColor}
              onChange={(borderColor) => onChange({ ...block, borderColor })}
            />
          ) : null}
          <RangeField
            label="Corner radius"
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
          <GroupTitle>Responsive</GroupTitle>
          <SelectField
            label="Visibility"
            value={block.hideOn}
            options={VISIBILITY}
            onChange={(hideOn) => onChange({ ...block, hideOn })}
          />
          {"align" in block || block.type === "text" ? (
            <SelectField
              label="Mobile alignment"
              value={block.mobileAlign || "same"}
              options={PHONE_ALIGN}
              onChange={(v) => onChange({ ...block, mobileAlign: v === "same" ? "" : v })}
            />
          ) : null}
          <TextField
            id="box-css-class"
            label="Custom CSS class"
            value={block.cssClass}
            placeholder="promo-card"
            onChange={(cssClass) => onChange({ ...block, cssClass })}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
