import { MousePointerClick } from "lucide-react";
import { Input } from "@/components/ui/input";
import { ContentEditor } from "./content-editor";
import { Textarea } from "@/components/ui/textarea";
import {
  Field,
  GroupTitle,
  RangeField,
  SelectField,
  SwitchField,
  TextField,
} from "@/components/email-builder/fields";
import {
  FIELD_LABELS,
  FILE_KINDS,
  fileLimit,
  hasLength,
  hasOptions,
  hasPlaceholder,
  isInput,
  isValidFieldName,
  MAX_FILE_MB,
  MAX_FILES,
  MAX_FORM_WIDTH,
  MIN_FORM_WIDTH,
  type ButtonAlign,
  type FileKind,
  type ProgressStyle,
  type FieldWidth,
  type FormField,
  type FormSettings,
} from "@/lib/form-builder";

const FORM_TYPES: Array<{ value: "simple" | "steps"; label: string }> = [
  { value: "simple", label: "Simple (one page)" },
  { value: "steps", label: "Multiple steps" },
];
const PROGRESS_STYLES: Array<{ value: ProgressStyle; label: string }> = [
  { value: "steps", label: "Numbered steps" },
  { value: "bar", label: "Progress bar" },
  { value: "none", label: "Hidden" },
];

const WIDTHS: Array<{ value: FieldWidth; label: string }> = [
  { value: "full", label: "Full row" },
  { value: "half", label: "Half row" },
  { value: "third", label: "One third" },
];

const KINDS = (Object.keys(FILE_KINDS) as FileKind[]).map((value) => ({
  value,
  label: FILE_KINDS[value].label,
}));

const ALIGNS: Array<{ value: ButtonAlign; label: string }> = [
  { value: "left", label: "Left" },
  { value: "center", label: "Centre" },
  { value: "right", label: "Right" },
  { value: "full", label: "Full width" },
];

function NumberField({
  id,
  label,
  value,
  onChange,
  placeholder = "No limit",
}: {
  id: string;
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  placeholder?: string;
}) {
  return (
    <Field label={label} htmlFor={id}>
      <Input
        id={id}
        type="number"
        value={value ?? ""}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
      />
    </Field>
  );
}

export function EmptyInspector() {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-16 text-center text-muted-foreground">
      <MousePointerClick className="h-8 w-8" />
      <div className="text-sm font-medium text-foreground">Nothing selected</div>
      <p className="text-xs">Click a field in your form to change it.</p>
    </div>
  );
}

export function FieldInspector({
  field,
  onChange,
  onLabel,
}: {
  field: FormField;
  onChange: (patch: Partial<FormField>) => void;
  onLabel: (label: string) => void;
}) {
  const id = (key: string) => `fi-${field.id}-${key}`;
  const input = isInput(field);

  return (
    <div className="space-y-3 p-3">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {FIELD_LABELS[field.type]}
      </div>

      {field.type === "richtext" ? (
        <>
          <GroupTitle>Content</GroupTitle>
          <ContentEditor html={field.html} onChange={(html) => onChange({ html })} />
          <p className="text-xs leading-relaxed text-muted-foreground">
            Write here or straight in the form. The buttons above the text add headings, lists,
            checklists, notices, show/hide sections, pictures, videos and tables.
          </p>
        </>
      ) : null}

      {field.type === "step" ? (
        <>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Everything below this element, up to the next step, is shown as one step of the form.
          </p>
          <TextField id={id("title")} label="Step title" value={field.label} onChange={onLabel} />
          <TextField
            id={id("intro")}
            label="Short description"
            value={field.description}
            placeholder="Shown under the title"
            onChange={(description) => onChange({ description })}
          />
        </>
      ) : null}

      {input ? (
        <>
          <TextField id={id("label")} label="Label" value={field.label} onChange={onLabel} />
          <TextField
            id={id("help")}
            label="Help text"
            value={field.description}
            placeholder="Shown under the field"
            onChange={(description) => onChange({ description })}
          />
          {hasPlaceholder(field.type) ? (
            <TextField
              id={id("placeholder")}
              label="Placeholder"
              value={field.placeholder}
              onChange={(placeholder) => onChange({ placeholder })}
            />
          ) : null}
          {field.type !== "switch" && field.type !== "slider" ? (
            <SwitchField
              id={id("required")}
              label="Required"
              checked={field.required}
              onChange={(required) => onChange({ required })}
            />
          ) : null}
        </>
      ) : null}

      {hasOptions(field.type) ? (
        <Field label="Options (one per line)" htmlFor={id("options")}>
          <Textarea
            id={id("options")}
            rows={Math.min(10, Math.max(4, field.options.length + 1))}
            value={field.options.join("\n")}
            onChange={(e) => onChange({ options: e.target.value.split("\n") })}
          />
        </Field>
      ) : null}

      {field.type === "textarea" ? (
        <RangeField
          label="Height"
          unit=" lines"
          min={2}
          max={12}
          value={field.rows}
          onChange={(rows) => onChange({ rows })}
        />
      ) : null}

      {hasLength(field.type) ? (
        <>
          <GroupTitle>Length</GroupTitle>
          <div className="grid grid-cols-2 gap-2">
            <NumberField
              id={id("minlen")}
              label="Fewest characters"
              value={field.minLength || null}
              onChange={(v) => onChange({ minLength: Math.max(0, Math.round(v ?? 0)) })}
            />
            <NumberField
              id={id("maxlen")}
              label="Most characters"
              value={field.maxLength || null}
              onChange={(v) => onChange({ maxLength: Math.max(0, Math.round(v ?? 0)) })}
            />
          </div>
        </>
      ) : null}

      {field.type === "number" || field.type === "slider" ? (
        <>
          <GroupTitle>Range</GroupTitle>
          <div className="grid grid-cols-2 gap-2">
            <NumberField
              id={id("min")}
              label="Smallest"
              value={field.min}
              placeholder={field.type === "slider" ? "0" : "No limit"}
              onChange={(min) => onChange({ min })}
            />
            <NumberField
              id={id("max")}
              label="Largest"
              value={field.max}
              placeholder={field.type === "slider" ? "100" : "No limit"}
              onChange={(max) => onChange({ max })}
            />
          </div>
          <NumberField
            id={id("step")}
            label="Step"
            value={field.step}
            placeholder="1"
            onChange={(v) => onChange({ step: v && v > 0 ? v : 1 })}
          />
        </>
      ) : null}

      {field.type === "file" ? (
        <>
          <GroupTitle>Files</GroupTitle>
          <SelectField
            label="Allowed files"
            value={field.accept}
            options={KINDS}
            onChange={(accept) => onChange({ accept })}
          />
          <RangeField
            label="Most files"
            unit=""
            min={1}
            max={MAX_FILES}
            value={fileLimit(field)}
            onChange={(max) => onChange({ max })}
          />
          <SwitchField
            id={id("sizelimit")}
            label="Limit the file size"
            checked={field.maxFileMb > 0}
            onChange={(on) => onChange({ maxFileMb: on ? 10 : 0 })}
          />
          {field.maxFileMb > 0 ? (
            <RangeField
              label="Largest file"
              unit=" MB"
              min={1}
              max={MAX_FILE_MB}
              value={field.maxFileMb}
              onChange={(maxFileMb) => onChange({ maxFileMb })}
            />
          ) : null}
        </>
      ) : null}

      {field.type === "rating" ? (
        <RangeField
          label="Stars"
          unit=""
          min={3}
          max={10}
          value={field.max ?? 5}
          onChange={(max) => onChange({ max })}
        />
      ) : null}

      {field.type !== "step" ? (
        <>
          <GroupTitle>Layout</GroupTitle>
          <SelectField
            label="Width"
            value={field.width}
            options={WIDTHS}
            onChange={(width) => onChange({ width })}
          />
        </>
      ) : null}

      {input ? (
        <>
          <GroupTitle>Advanced</GroupTitle>
          <TextField
            id={id("name")}
            label="Field name (used in code and JSON)"
            value={field.name}
            onChange={(name) => onChange({ name: name.replace(/[^A-Za-z0-9_]/g, "") })}
          />
          {!isValidFieldName(field.name) ? (
            <p className="text-[11px] text-destructive">
              Use letters and numbers only, starting with a letter.
            </p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

export function FormInspector({
  settings,
  onChange,
  multiStep,
  stepCount,
  onMultiStep,
}: {
  settings: FormSettings;
  onChange: (patch: Partial<FormSettings>) => void;
  multiStep: boolean;
  stepCount: number;
  onMultiStep: (on: boolean) => void;
}) {
  return (
    <div className="space-y-3 p-3">
      <GroupTitle>Form type</GroupTitle>
      <SelectField
        label="Type"
        value={multiStep ? "steps" : "simple"}
        options={FORM_TYPES}
        onChange={(type) => onMultiStep(type === "steps")}
      />
      {multiStep ? (
        <>
          <p className="text-xs leading-relaxed text-muted-foreground">
            This form has {stepCount} {stepCount === 1 ? "step" : "steps"}. Add a “New step” element
            from the Fields list to start another, and drag it to where the step should begin.
          </p>
          <SelectField
            label="Progress display"
            value={settings.progress}
            options={PROGRESS_STYLES}
            onChange={(progress) => onChange({ progress })}
          />
          <div className="grid grid-cols-2 gap-2">
            <TextField
              id="fs-next"
              label="Next button text"
              value={settings.nextLabel}
              onChange={(nextLabel) => onChange({ nextLabel })}
            />
            <TextField
              id="fs-back"
              label="Back button text"
              value={settings.backLabel}
              onChange={(backLabel) => onChange({ backLabel })}
            />
          </div>
        </>
      ) : (
        <p className="text-xs leading-relaxed text-muted-foreground">
          All fields are shown on one page.
        </p>
      )}

      <GroupTitle>Buttons</GroupTitle>
      <TextField
        id="fs-submit"
        label="Send button text"
        value={settings.submitLabel}
        onChange={(submitLabel) => onChange({ submitLabel })}
      />
      <SelectField
        label="Button position"
        value={settings.buttonAlign}
        options={ALIGNS}
        onChange={(buttonAlign) => onChange({ buttonAlign })}
      />
      <SwitchField
        id="fs-reset"
        label="Show a clear button"
        checked={settings.showReset}
        onChange={(showReset) => onChange({ showReset })}
      />
      {settings.showReset ? (
        <TextField
          id="fs-reset-label"
          label="Clear button text"
          value={settings.resetLabel}
          onChange={(resetLabel) => onChange({ resetLabel })}
        />
      ) : null}

      <GroupTitle>After sending</GroupTitle>
      <Field label="Thank-you message" htmlFor="fs-success">
        <Textarea
          id="fs-success"
          rows={3}
          value={settings.successMessage}
          onChange={(e) => onChange({ successMessage: e.target.value })}
        />
      </Field>

      <GroupTitle>Layout</GroupTitle>
      <RangeField
        label="Form width"
        min={MIN_FORM_WIDTH}
        max={MAX_FORM_WIDTH}
        step={10}
        value={settings.width}
        onChange={(width) => onChange({ width })}
      />
      <RangeField
        label="Space between fields"
        min={4}
        max={48}
        step={2}
        value={settings.gap}
        onChange={(gap) => onChange({ gap })}
      />
      <SwitchField
        id="fs-card"
        label="Show inside a card"
        checked={settings.card}
        onChange={(card) => onChange({ card })}
      />
      <SwitchField
        id="fs-mark"
        label="Mark required fields with *"
        checked={settings.requiredMark}
        onChange={(requiredMark) => onChange({ requiredMark })}
      />
    </div>
  );
}
