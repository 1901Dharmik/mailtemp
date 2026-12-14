import { Braces } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { SUBJECT_MAX, type EmailSettings } from "@/lib/email-builder";
import {
  TEMPLATE_CATEGORY_OPTIONS,
  TEMPLATE_ORIGIN_OPTIONS,
  type TemplateCategoryType,
  type TemplateOriginType,
} from "@/lib/email-builder/template-api";
import type { VariableUsage } from "@/lib/email-builder/variables";
import { cn } from "@/lib/utils";
import { Field, GroupTitle, RangeField, SelectField, TextField } from "../fields";

interface EmailInspectorProps {
  subject: string;
  preheader: string;
  templateCategoryType: TemplateCategoryType;
  templateOriginType: TemplateOriginType;
  settings: EmailSettings;
  variableUsages: VariableUsage[];
  onSubject: (value: string) => void;
  onPreheader: (value: string) => void;
  onCategoryType: (value: TemplateCategoryType) => void;
  onOriginType: (value: TemplateOriginType) => void;
  onSettings: (patch: Partial<EmailSettings>) => void;
}

export function EmailInspector({
  subject,
  preheader,
  templateCategoryType,
  templateOriginType,
  settings,
  variableUsages,
  onSubject,
  onPreheader,
  onCategoryType,
  onOriginType,
  onSettings,
}: EmailInspectorProps) {
  return (
    <div className="space-y-4 p-3">
      <div className="space-y-3">
        <GroupTitle>Template details</GroupTitle>
        <div className="grid grid-cols-2 gap-2">
          <SelectField
            label="Type"
            value={templateCategoryType}
            options={TEMPLATE_CATEGORY_OPTIONS}
            onChange={onCategoryType}
          />
          <SelectField
            label="Template type"
            value={templateOriginType}
            options={TEMPLATE_ORIGIN_OPTIONS}
            onChange={onOriginType}
          />
        </div>
        <TextField
          id="email-subject"
          label="Subject line"
          value={subject}
          placeholder="Hi {{first_name}}, welcome!"
          allowVariables
          onChange={onSubject}
        />
        <p
          data-testid="subject-count"
          className={cn(
            "-mt-1.5 text-[11px] tabular-nums",
            subject.length > SUBJECT_MAX ? "text-error-content" : "text-muted-foreground",
          )}
        >
          {subject.length} / {SUBJECT_MAX} characters
        </p>
        <TextField
          id="email-preheader"
          label="Preview text"
          value={preheader}
          placeholder="Short inbox summary…"
          allowVariables
          onChange={onPreheader}
        />
      </div>

      <Separator />

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <GroupTitle>Detected variables</GroupTitle>
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {variableUsages.length} used
          </span>
        </div>
        {variableUsages.length > 0 ? (
          <div className="space-y-1">
            {variableUsages.map((usage) => (
              <div
                key={usage.key}
                className="flex items-center justify-between rounded-md bg-muted/60 px-2 py-1 text-[11px]"
              >
                <code className="font-mono text-foreground">{`{{${usage.key}}}`}</code>
                <span
                  className={cn(
                    "tabular-nums",
                    usage.known ? "text-muted-foreground" : "font-medium text-error-content",
                  )}
                >
                  {usage.known ? `${usage.count}×` : "Undefined"}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-md border border-dashed border-border px-2.5 py-2 text-[11px] text-muted-foreground">
            <Braces className="h-3.5 w-3.5 shrink-0" />
            <span>No variables used yet. Insert via Var buttons or type {`{{name}}`}.</span>
          </div>
        )}
      </div>

      <Separator />

      <div className="space-y-3">
        <GroupTitle>Layout</GroupTitle>
        <RangeField
          label="Email width"
          value={settings.width}
          min={480}
          max={720}
          step={10}
          onChange={(width) => onSettings({ width })}
        />
        <RangeField
          label="Corner radius"
          value={settings.contentRadius}
          min={0}
          max={32}
          step={2}
          onChange={(contentRadius) => onSettings({ contentRadius })}
        />
        <RangeField
          label="Outer padding"
          value={settings.outerPadding}
          min={0}
          max={64}
          step={4}
          onChange={(outerPadding) => onSettings({ outerPadding })}
        />
      </div>

      <Separator />

      <div className="space-y-2">
        <GroupTitle>Custom CSS</GroupTitle>
        <Field label="Exported stylesheet rules" htmlFor="email-custom-css">
          <Textarea
            id="email-custom-css"
            value={settings.customCss}
            rows={5}
            spellCheck={false}
            placeholder=".promo-box { border: 1px dashed #111827; }"
            className="font-mono text-xs"
            onChange={(e) => onSettings({ customCss: e.target.value })}
          />
        </Field>
      </div>
    </div>
  );
}
