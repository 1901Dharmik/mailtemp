import { Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  LAYOUTS,
  MAX_SECTION_HEIGHT,
  MIN_CONTENT_WIDTH,
  type ColumnPatch,
  type HideOn,
  type Section,
  type SectionPatch,
} from "@/lib/email-builder";
import { cn } from "@/lib/utils";
import {
  BoxField,
  ColorField,
  Field,
  GradientFields,
  GroupTitle,
  RangeField,
  SelectField,
  SwitchField,
  TextField,
} from "../fields";
import { LayoutGlyph } from "../palette";

const MAX_IMAGE_BYTES = 400 * 1024;

const VISIBILITY: Array<{ value: HideOn; label: string }> = [
  { value: "none", label: "Show everywhere" },
  { value: "mobile", label: "Hide on mobile" },
  { value: "desktop", label: "Hide on desktop" },
];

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

  const handleUploadBg = (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Image is larger than 400 KB. Use a smaller file or link.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") onChange({ backgroundImage: reader.result });
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="p-3">
      <div className="mb-2 text-xs font-semibold text-foreground">Section</div>
      <Tabs defaultValue="layout">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="layout">Layout</TabsTrigger>
          <TabsTrigger value="style">Style</TabsTrigger>
        </TabsList>

        <TabsContent value="layout" className="space-y-4 pt-3">
          <Field label="Columns">
            <div className="grid grid-cols-3 gap-1.5">
              {LAYOUTS.map((layout) => (
                <button
                  key={layout.id}
                  type="button"
                  title={layout.label}
                  aria-label={layout.label}
                  aria-pressed={layout.widths.join("/") === current}
                  onClick={() => onLayout(layout.widths)}
                  className={cn(
                    "rounded-md border border-border p-1.5 transition hover:border-primary",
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
                label="Column gap"
                value={section.gap}
                min={0}
                max={48}
                step={2}
                onChange={(gap) => onChange({ gap })}
              />
              <SelectField
                label="Vertical align"
                value={section.valign}
                options={[
                  { value: "top", label: "Top" },
                  { value: "middle", label: "Middle" },
                  { value: "bottom", label: "Bottom" },
                ]}
                onChange={(valign) => onChange({ valign })}
              />
              <SwitchField
                id="section-stack"
                label="Stack on mobile"
                checked={section.stackOnMobile}
                onChange={(stackOnMobile) => onChange({ stackOnMobile })}
              />
            </>
          ) : null}

          <BoxField label="Padding" value={section.pad} onChange={(pad) => onChange({ pad })} />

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

          <Separator />
          <GroupTitle>Columns</GroupTitle>
          {section.columns.map((column, col) => (
            <div key={col} className="space-y-3 rounded-md border border-border p-2.5">
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span>Column {col + 1}</span>
                <span className="font-normal tabular-nums text-muted-foreground">
                  {Math.round(column.width)}%
                </span>
              </div>
              <ColorField
                id={`column-bg-${col}`}
                label="Background"
                value={column.background}
                allowEmpty
                onChange={(background) => onColumn(col, { background })}
              />
              <RangeField
                label="Padding"
                value={column.pad}
                min={0}
                max={40}
                step={2}
                onChange={(pad) => onColumn(col, { pad })}
              />
              <RangeField
                label="Corners"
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
            label="Background"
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
            label="Corner radius"
            value={section.radius}
            min={0}
            max={40}
            onChange={(radius) => onChange({ radius })}
          />
          <RangeField
            label="Shadow"
            value={section.shadow}
            min={0}
            max={32}
            step={2}
            onChange={(shadow) => onChange({ shadow })}
          />
          <RangeField
            label="Border width"
            value={section.borderWidth}
            min={0}
            max={8}
            onChange={(borderWidth) => onChange({ borderWidth })}
          />
          {section.borderWidth > 0 ? (
            <>
              <ColorField
                id="section-border"
                label="Border color"
                value={section.borderColor}
                onChange={(borderColor) => onChange({ borderColor })}
              />
              <SelectField
                label="Border style"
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
            label="Background image URL"
            value={section.backgroundImage.startsWith("data:") ? "" : section.backgroundImage}
            placeholder={
              section.backgroundImage.startsWith("data:") ? "Uploaded image" : "https://"
            }
            onChange={(backgroundImage) => onChange({ backgroundImage })}
          />
          <Button asChild variant="outline" size="sm" className="w-full gap-1.5 text-xs">
            <label className="cursor-pointer">
              <Upload className="h-3.5 w-3.5" /> Upload background
              <input
                type="file"
                accept="image/png,image/jpeg,image/gif,image/webp"
                className="sr-only"
                onChange={(e) => {
                  handleUploadBg(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
          </Button>
          {section.backgroundImage ? (
            <Button
              variant="ghost"
              size="sm"
              className="w-full text-xs"
              onClick={() => onChange({ backgroundImage: "" })}
            >
              Remove background image
            </Button>
          ) : null}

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
