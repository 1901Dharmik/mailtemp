import { createContext, useContext, useState, type ReactNode } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Braces,
  Link2,
  Plus,
  Trash2,
  Unlink2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { BRAND_COLORS, type Align, type Box, type LinkItem } from "@/lib/email-builder";
import {
  BUILTIN_VARIABLES,
  formatVariableToken,
  type TemplateVariable,
} from "@/lib/email-builder/variables";
import { cn } from "@/lib/utils";

/** Colours already used in the email being edited, offered as swatches in every colour picker. */
const UsedColors = createContext<string[]>([]);
export const UsedColorsProvider = UsedColors.Provider;

/** Available template variables (built-in + custom), offered in variable-aware text inputs. */
const TemplateVariablesCtx = createContext<TemplateVariable[]>(BUILTIN_VARIABLES);
export const TemplateVariablesProvider = TemplateVariablesCtx.Provider;

export function useTemplateVariablesContext(): TemplateVariable[] {
  return useContext(TemplateVariablesCtx);
}

export function Field({
  label,
  htmlFor,
  action,
  children,
}: {
  label: string;
  htmlFor?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={htmlFor} className="text-[11px] font-medium text-neutral-content">
          {label}
        </Label>
        {action}
      </div>
      {children}
    </div>
  );
}

export function GroupTitle({ children }: { children: ReactNode }) {
  return <div className="pt-1 text-[11px] font-semibold text-foreground">{children}</div>;
}

export function VariablePickerButton({
  onInsert,
  label = "Insert variable",
}: {
  onInsert: (token: string) => void;
  label?: string;
}) {
  const variables = useTemplateVariablesContext();
  const custom = variables.filter((v) => v.custom);
  const builtIn = variables.filter((v) => !v.custom);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={label}
          title={label}
          className="inline-flex h-5 items-center gap-1 rounded px-1.5 text-[10px] font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
          <Braces className="h-3 w-3" />
          <span>Var</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-72 w-56 overflow-y-auto">
        {custom.length > 0 ? (
          <>
            <DropdownMenuLabel className="text-[11px]">Custom variables</DropdownMenuLabel>
            {custom.map((v) => (
              <DropdownMenuItem key={v.key} onSelect={() => onInsert(formatVariableToken(v.key))}>
                <span className="min-w-0 flex-1 truncate">{v.label}</span>
                <code className="ml-2 text-[10px] text-muted-foreground">{`{{${v.key}}}`}</code>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
          </>
        ) : null}
        <DropdownMenuLabel className="text-[11px]">Built-in variables</DropdownMenuLabel>
        {builtIn.map((v) => (
          <DropdownMenuItem key={v.key} onSelect={() => onInsert(formatVariableToken(v.key))}>
            <span className="min-w-0 flex-1 truncate">{v.label}</span>
            <code className="ml-2 text-[10px] text-muted-foreground">{`{{${v.key}}}`}</code>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function TextField({
  id,
  label,
  value,
  onChange,
  placeholder,
  allowVariables = false,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  allowVariables?: boolean;
}) {
  return (
    <Field
      label={label}
      htmlFor={id}
      action={
        allowVariables ? (
          <VariablePickerButton
            label={`Insert variable into ${label}`}
            onInsert={(token) =>
              onChange(value ? `${value}${value.endsWith(" ") ? "" : " "}${token}` : token)
            }
          />
        ) : undefined
      }
    >
      <Input
        id={id}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );
}

export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
}) {
  return (
    <Field label={label}>
      <Select value={value} onValueChange={(v) => onChange(v as T)}>
        <SelectTrigger aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

export function SwitchField({
  id,
  label,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between">
      <Label htmlFor={id} className="text-[11px] font-medium text-neutral-content">
        {label}
      </Label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

const CHECKER =
  "repeating-conic-gradient(var(--neutral-disabled) 0 25%, var(--neutral-white) 0 50%) 0 0 / 10px 10px";

function Swatches({
  colors,
  current,
  onPick,
}: {
  colors: string[];
  current: string;
  onPick: (c: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {colors.map((c) => (
        <button
          key={c}
          type="button"
          title={c}
          aria-label={`Use ${c}`}
          onClick={() => onPick(c)}
          className={cn(
            "h-6 w-6 rounded-md border border-border transition hover:scale-110",
            c === current.toLowerCase() && "ring-2 ring-primary ring-offset-1",
          )}
          style={{ background: c }}
        />
      ))}
    </div>
  );
}

export function ColorField({
  id,
  label,
  value,
  onChange,
  allowEmpty = false,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  allowEmpty?: boolean;
}) {
  const used = useContext(UsedColors);
  const valid = /^#[0-9a-f]{6}$/i.test(value);
  const inEmail = used.filter((c) => !BRAND_COLORS.includes(c)).slice(0, 14);
  return (
    <Field label={label} htmlFor={id}>
      <div className="flex items-center gap-2">
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={`${label} picker`}
              className="h-9 w-9 shrink-0 rounded-md border border-border"
              style={{ background: valid ? value : CHECKER }}
            />
          </PopoverTrigger>
          <PopoverContent align="start" className="w-64 space-y-3 p-3">
            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-neutral-content">Brand colours</div>
              <Swatches colors={BRAND_COLORS} current={value} onPick={onChange} />
            </div>
            {inEmail.length ? (
              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-neutral-content">
                  Used in this email
                </div>
                <Swatches colors={inEmail} current={value} onPick={onChange} />
              </div>
            ) : null}
            <label className="flex cursor-pointer items-center justify-between gap-2 rounded-md border border-border px-2 py-1.5 text-xs font-medium">
              Custom colour
              <input
                type="color"
                aria-label={`${label} custom colour`}
                className="h-6 w-10 cursor-pointer border-0 bg-transparent p-0"
                value={valid ? value : "#ffffff"}
                onChange={(e) => onChange(e.target.value)}
              />
            </label>
            {allowEmpty ? (
              <Button variant="outline" size="sm" className="w-full" onClick={() => onChange("")}>
                No colour
              </Button>
            ) : null}
          </PopoverContent>
        </Popover>
        <Input
          id={id}
          value={value}
          placeholder={allowEmpty ? "None" : "#000000"}
          className="font-mono text-xs"
          onChange={(e) => {
            const next = e.target.value.trim();
            if (next === "" && !allowEmpty) return;
            onChange(next);
          }}
        />
      </div>
    </Field>
  );
}

export function RangeField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit = "px",
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-neutral-content">{label}</span>
        <span className="text-xs tabular-nums text-muted-foreground">
          {value}
          {unit}
        </span>
      </div>
      <Slider
        aria-label={label}
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={(v) => onChange(v[0] ?? value)}
      />
    </div>
  );
}

const SIDES = [
  { key: "top", label: "Top" },
  { key: "right", label: "Right" },
  { key: "bottom", label: "Bottom" },
  { key: "left", label: "Left" },
] as const;

/** Spacing on each of the four sides, with a toggle to change them all together. */
export function BoxField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: Box;
  onChange: (value: Box) => void;
}) {
  const same = value.top === value.right && value.top === value.bottom && value.top === value.left;
  const [linked, setLinked] = useState(same);
  const set = (side: keyof Box, raw: string) => {
    const n = Math.max(0, Math.min(200, Math.round(Number(raw) || 0)));
    onChange(linked ? { top: n, right: n, bottom: n, left: n } : { ...value, [side]: n });
  };
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-neutral-content">{label}</span>
        <button
          type="button"
          aria-pressed={linked}
          aria-label={`${label}: change all sides together`}
          title={linked ? "All sides change together" : "Each side changes on its own"}
          onClick={() => setLinked((v) => !v)}
          className={cn(
            "inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-muted",
            linked && "bg-primary-light text-primary-hover hover:bg-primary-light",
          )}
        >
          {linked ? <Link2 className="h-3.5 w-3.5" /> : <Unlink2 className="h-3.5 w-3.5" />}
        </button>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {SIDES.map((side) => (
          <label key={side.key} className="space-y-1 text-center text-[10px] text-muted-foreground">
            <Input
              type="number"
              min={0}
              max={200}
              aria-label={`${label} ${side.label.toLowerCase()}`}
              value={value[side.key]}
              className="h-8 px-1 text-center text-xs text-foreground"
              onChange={(e) => set(side.key, e.target.value)}
            />
            {side.label}
          </label>
        ))}
      </div>
    </div>
  );
}

export function GradientFields({
  id,
  from,
  to,
  angle,
  onChange,
}: {
  id: string;
  from: string;
  to: string;
  angle: number;
  onChange: (patch: { background?: string; gradientTo?: string; gradientAngle?: number }) => void;
}) {
  if (!from) return null;
  return (
    <>
      <ColorField
        id={`${id}-gradient`}
        label="Gradient end colour"
        value={to}
        allowEmpty
        onChange={(gradientTo) => onChange({ gradientTo })}
      />
      {to ? (
        <RangeField
          label="Gradient direction"
          unit="°"
          value={angle}
          min={0}
          max={360}
          step={45}
          onChange={(gradientAngle) => onChange({ gradientAngle })}
        />
      ) : null}
    </>
  );
}

export function AlignField({
  value,
  onChange,
  label = "Alignment",
}: {
  value: Align;
  onChange: (value: Align) => void;
  label?: string;
}) {
  return (
    <Field label={label}>
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        value={value}
        onValueChange={(v) => {
          if (v) onChange(v as Align);
        }}
        className="justify-start"
      >
        <ToggleGroupItem value="left" aria-label="Align left">
          <AlignLeft className="h-4 w-4" />
        </ToggleGroupItem>
        <ToggleGroupItem value="center" aria-label="Align center">
          <AlignCenter className="h-4 w-4" />
        </ToggleGroupItem>
        <ToggleGroupItem value="right" aria-label="Align right">
          <AlignRight className="h-4 w-4" />
        </ToggleGroupItem>
      </ToggleGroup>
    </Field>
  );
}

export function LinksField({
  links,
  onChange,
}: {
  links: LinkItem[];
  onChange: (links: LinkItem[]) => void;
}) {
  const patch = (i: number, p: Partial<LinkItem>) =>
    onChange(links.map((l, j) => (j === i ? { ...l, ...p } : l)));
  return (
    <>
      <div className="space-y-2">
        {links.map((link, i) => (
          <div key={i} className="space-y-1.5 rounded-md border border-border p-2">
            <div className="flex items-center gap-2">
              <Input
                aria-label={`Link ${i + 1} name`}
                value={link.label}
                placeholder="Name"
                onChange={(e) => patch(i, { label: e.target.value })}
              />
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Remove link ${i + 1}`}
                className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                onClick={() => onChange(links.filter((_, j) => j !== i))}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            <Input
              aria-label={`Link ${i + 1} address`}
              value={link.url}
              placeholder="https://"
              onChange={(e) => patch(i, { url: e.target.value })}
            />
          </div>
        ))}
      </div>
      <Button
        variant="outline"
        size="sm"
        className="w-full gap-1"
        onClick={() => onChange([...links, { label: "New link", url: "https://" }])}
      >
        <Plus className="h-4 w-4" /> Add link
      </Button>
    </>
  );
}
