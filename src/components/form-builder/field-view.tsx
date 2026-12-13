import { useRef, useState } from "react";
import { FileText, Star, Upload, X } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  acceptAttribute,
  FILE_KINDS,
  fileLimit,
  fileList,
  formatFileSize,
  ratingMax,
  safeRichHtml,
  sliderRange,
  stringList,
  type ButtonAlign,
  type FieldWidth,
  type FormField,
  type FormValue,
} from "@/lib/form-builder";
import { cn } from "@/lib/utils";

export type Device = "desktop" | "mobile";

const SPANS: Record<FieldWidth, string> = {
  full: "col-span-6",
  half: "col-span-3",
  third: "col-span-2",
};

/** How many of the six grid columns a field takes; phones always use the full row. */
export function spanClass(width: FieldWidth, device: Device): string {
  return device === "mobile" ? "col-span-6" : SPANS[width];
}

export const BUTTON_ROW: Record<ButtonAlign, string> = {
  left: "justify-start",
  center: "justify-center",
  right: "justify-end",
  full: "[&>button]:flex-1",
};

/** A drop area for files, with the chosen files listed underneath. */
function FileControl({
  id,
  field,
  value,
  onChange,
  invalid,
  describedBy,
}: {
  id: string;
  field: FormField;
  value: FormValue;
  onChange: (value: FormValue) => void;
  invalid: boolean;
  describedBy: string | undefined;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const files = fileList(value);
  const limit = fileLimit(field);
  const kinds = FILE_KINDS[field.accept].extensions;

  const add = (picked: FileList | null) => {
    const next = Array.from(picked ?? [], (f) => ({ name: f.name, size: f.size }));
    if (next.length === 0) return;
    onChange(limit === 1 ? next.slice(0, 1) : [...files, ...next]);
    if (input.current) input.current.value = "";
  };

  return (
    <div className="grid gap-2">
      <label
        htmlFor={id}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          add(e.dataTransfer.files);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center gap-1 rounded-lg border border-dashed border-input bg-background px-4 py-5 text-center transition hover:border-primary focus-within:border-primary",
          over && "border-primary bg-primary-light",
          invalid && "border-destructive",
        )}
      >
        <Upload className="h-5 w-5 text-muted-foreground" aria-hidden />
        <span className="text-sm font-medium text-foreground">
          {limit === 1 ? "Choose a file or drop it here" : "Choose files or drop them here"}
        </span>
        <span className="text-xs text-muted-foreground">
          {[
            kinds.length > 0 ? kinds.map((k) => k.toUpperCase()).join(", ") : "Any kind of file",
            field.maxFileMb > 0 ? `up to ${field.maxFileMb} MB` : "",
            limit > 1 ? `${limit} files at most` : "",
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
        <input
          ref={input}
          id={id}
          type="file"
          className="sr-only"
          accept={acceptAttribute(field) || undefined}
          multiple={limit > 1}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          onChange={(e) => add(e.target.files)}
        />
      </label>
      {files.length > 0 ? (
        <ul className="grid gap-1" aria-label="Chosen files">
          {files.map((file, i) => (
            <li
              key={`${file.name}-${i}`}
              className="flex items-center gap-2 rounded-md border border-border bg-background px-2 py-1.5 text-sm"
            >
              <FileText className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
              <span className="min-w-0 flex-1 truncate">{file.name}</span>
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                {formatFileSize(file.size)}
              </span>
              <button
                type="button"
                aria-label={`Remove ${file.name}`}
                onClick={() => onChange(files.filter((_, index) => index !== i))}
                className="shrink-0 rounded-sm p-0.5 text-muted-foreground hover:text-destructive"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function uniqueOptions(field: FormField): string[] {
  return [...new Set(field.options.map((o) => o.trim()).filter(Boolean))];
}

interface FieldViewProps {
  field: FormField;
  /** Prefix that keeps ids unique when a form is shown twice on one page. */
  idPrefix: string;
  value: FormValue;
  onChange: (value: FormValue) => void;
  error?: string | undefined;
  requiredMark: boolean;
  /** For a step element: where it sits, such as "Step 2 of 3". */
  stepLabel?: string | undefined;
}

/** One form element with its label, help text and error, built from the shared shadcn components. */
export function FieldView({
  field,
  idPrefix,
  value,
  onChange,
  error,
  requiredMark,
  stepLabel,
}: FieldViewProps) {
  const id = `${idPrefix}-${field.id}`;
  const describedBy = error ? `${id}-error` : field.description ? `${id}-help` : undefined;

  if (field.type === "richtext") {
    return (
      <div
        className="email-rich form-rich text-sm leading-relaxed text-foreground"
        dangerouslySetInnerHTML={{ __html: safeRichHtml(field.html) }}
      />
    );
  }
  if (field.type === "divider") return <Separator className="my-1" />;
  if (field.type === "step") {
    return (
      <div className="grid gap-1 border-t-2 border-dashed border-primary-mild pt-3">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-primary">
          {stepLabel ?? "New step"}
        </div>
        <div className="text-lg font-semibold text-foreground">
          {field.label.trim() || "Untitled step"}
        </div>
        {field.description ? (
          <p className="text-sm text-muted-foreground">{field.description}</p>
        ) : null}
      </div>
    );
  }

  const star =
    requiredMark && field.required ? (
      <span className="text-destructive" aria-hidden>
        {" "}
        *
      </span>
    ) : null;
  const help = field.description ? (
    <p id={`${id}-help`} className="text-xs text-muted-foreground">
      {field.description}
    </p>
  ) : null;
  const problem = error ? (
    <p id={`${id}-error`} role="alert" className="text-xs font-medium text-destructive">
      {error}
    </p>
  ) : null;

  if (field.type === "checkbox") {
    return (
      <div className="space-y-1.5">
        <div className="flex items-start gap-2">
          <Checkbox
            id={id}
            checked={value === true}
            aria-invalid={!!error}
            aria-describedby={describedBy}
            onCheckedChange={(checked) => onChange(checked === true)}
            className="mt-0.5"
          />
          <div className="grid gap-1">
            <Label htmlFor={id} className="leading-snug">
              {field.label}
              {star}
            </Label>
            {help}
          </div>
        </div>
        {problem}
      </div>
    );
  }

  if (field.type === "switch") {
    return (
      <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-3">
        <div className="grid gap-1">
          <Label htmlFor={id}>{field.label}</Label>
          {help}
        </div>
        <Switch id={id} checked={value === true} onCheckedChange={(checked) => onChange(checked)} />
      </div>
    );
  }

  const text = typeof value === "string" ? value : "";
  let control;
  switch (field.type) {
    case "textarea":
      control = (
        <Textarea
          id={id}
          rows={field.rows}
          value={text}
          placeholder={field.placeholder}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
        />
      );
      break;
    case "number":
      control = (
        <Input
          id={id}
          type="number"
          value={typeof value === "number" ? value : ""}
          placeholder={field.placeholder}
          min={field.min ?? undefined}
          max={field.max ?? undefined}
          step={field.step}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))}
        />
      );
      break;
    case "select":
      control = (
        <Select value={text} onValueChange={onChange}>
          <SelectTrigger id={id} aria-invalid={!!error} aria-describedby={describedBy}>
            <SelectValue placeholder={field.placeholder} />
          </SelectTrigger>
          <SelectContent>
            {uniqueOptions(field).map((o) => (
              <SelectItem key={o} value={o}>
                {o}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
      break;
    case "radio":
      control = (
        <RadioGroup
          value={text}
          onValueChange={onChange}
          aria-labelledby={`${id}-label`}
          className="grid gap-2"
        >
          {uniqueOptions(field).map((o, i) => (
            <div key={o} className="flex items-center gap-2">
              <RadioGroupItem id={`${id}-${i}`} value={o} />
              <Label htmlFor={`${id}-${i}`} className="font-normal">
                {o}
              </Label>
            </div>
          ))}
        </RadioGroup>
      );
      break;
    case "checkboxes": {
      const list = stringList(value);
      control = (
        <div role="group" aria-labelledby={`${id}-label`} className="grid gap-2">
          {uniqueOptions(field).map((o, i) => (
            <div key={o} className="flex items-center gap-2">
              <Checkbox
                id={`${id}-${i}`}
                checked={list.includes(o)}
                onCheckedChange={(checked) =>
                  onChange(checked === true ? [...list, o] : list.filter((v) => v !== o))
                }
              />
              <Label htmlFor={`${id}-${i}`} className="font-normal">
                {o}
              </Label>
            </div>
          ))}
        </div>
      );
      break;
    }
    case "file":
      control = (
        <FileControl
          id={id}
          field={field}
          value={value}
          onChange={onChange}
          invalid={!!error}
          describedBy={describedBy}
        />
      );
      break;
    case "slider": {
      const { min, max } = sliderRange(field);
      const current = typeof value === "number" ? value : min;
      control = (
        <div className="flex items-center gap-3 py-1">
          <Slider
            aria-label={field.label}
            min={min}
            max={max}
            step={field.step}
            value={[current]}
            onValueChange={(v) => onChange(v[0] ?? min)}
          />
          <span className="w-10 text-right text-sm tabular-nums">{current}</span>
        </div>
      );
      break;
    }
    case "rating": {
      const current = typeof value === "number" ? value : 0;
      control = (
        <div role="group" aria-labelledby={`${id}-label`} className="flex gap-1">
          {Array.from({ length: ratingMax(field) }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`${n} of ${ratingMax(field)}`}
              aria-pressed={current >= n}
              onClick={() => onChange(current === n ? 0 : n)}
              className={cn(
                "rounded-sm transition",
                current >= n ? "text-primary" : "text-neutral-disabled hover:text-primary-mild",
              )}
            >
              <Star className="h-6 w-6 fill-current" />
            </button>
          ))}
        </div>
      );
      break;
    }
    default: {
      const type = { phone: "tel", email: "email", url: "url", password: "password", date: "date" }[
        field.type as string
      ];
      control = (
        <Input
          id={id}
          type={type ?? "text"}
          value={text}
          placeholder={field.placeholder}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    }
  }

  const grouped = field.type === "radio" || field.type === "checkboxes" || field.type === "rating";
  return (
    <div className="space-y-1.5">
      <Label id={`${id}-label`} htmlFor={grouped || field.type === "slider" ? undefined : id}>
        {field.label}
        {star}
      </Label>
      {control}
      {help}
      {problem}
    </div>
  );
}
