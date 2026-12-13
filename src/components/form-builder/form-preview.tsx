import { useMemo, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  defaultValues,
  firstStepWithError,
  formSteps,
  isInput,
  isMultiStep,
  validateFields,
  validateForm,
  type FormDoc,
  type FormValues,
} from "@/lib/form-builder";
import { cn } from "@/lib/utils";
import { BUTTON_ROW, FieldView, spanClass, type Device } from "./field-view";
import { StepHeading, StepProgress } from "./steps";

/** The form as visitors get it: it can be filled in, checks the answers and shows what was sent. */
export function FormPreview({
  doc,
  device,
  idPrefix,
  showAnswers = false,
}: {
  doc: FormDoc;
  device: Device;
  idPrefix: string;
  showAnswers?: boolean;
}) {
  const initial = useMemo(() => defaultValues(doc), [doc]);
  const [values, setValues] = useState<FormValues>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState<FormValues | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const s = doc.settings;
  const steps = useMemo(() => formSteps(doc), [doc]);
  const multi = isMultiStep(doc);
  const last = steps.length - 1;
  const index = Math.min(stepIndex, last);
  const fields = steps[index]?.fields ?? [];
  const current = steps[index];

  const reset = () => {
    setValues(initial);
    setErrors({});
    setStepIndex(0);
  };

  return (
    <form
      noValidate
      aria-label="Form preview"
      className={cn("w-full", s.card && "rounded-xl border border-border bg-card p-6 shadow-xs")}
      onSubmit={(e) => {
        e.preventDefault();
        if (index < last) {
          // Only this step's answers are checked before moving on.
          const stepErrors = validateFields(fields, values);
          setErrors(stepErrors);
          if (Object.keys(stepErrors).length === 0) setStepIndex(index + 1);
          return;
        }
        const found = validateForm(doc, values);
        setErrors(found);
        if (Object.keys(found).length > 0) {
          setSent(null);
          const at = firstStepWithError(doc, found);
          if (at >= 0) setStepIndex(at);
          return;
        }
        setSent(values);
        reset();
      }}
    >
      <div className="grid grid-cols-6" style={{ gap: s.gap }}>
        {multi && s.progress !== "none" ? (
          <div className="col-span-6">
            <StepProgress
              steps={steps}
              current={index}
              style={s.progress}
              compact={device === "mobile"}
            />
          </div>
        ) : null}
        {multi && current?.explicit ? (
          <div className="col-span-6">
            <StepHeading step={current} />
          </div>
        ) : null}
        {fields.map((field) => (
          <div key={field.id} className={spanClass(field.width, device)}>
            <FieldView
              field={field}
              idPrefix={idPrefix}
              value={values[field.name]}
              error={isInput(field) ? errors[field.name] : undefined}
              requiredMark={s.requiredMark}
              onChange={(value) => {
                setValues((v) => ({ ...v, [field.name]: value }));
                setSent(null);
                if (errors[field.name])
                  setErrors((e) =>
                    Object.fromEntries(Object.entries(e).filter(([k]) => k !== field.name)),
                  );
              }}
            />
          </div>
        ))}
        <div className={cn("col-span-6 flex gap-2", BUTTON_ROW[s.buttonAlign])}>
          {index > 0 ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setErrors({});
                setStepIndex(index - 1);
              }}
            >
              {s.backLabel || "Back"}
            </Button>
          ) : null}
          {s.showReset ? (
            <Button type="button" variant="outline" onClick={reset}>
              {s.resetLabel || "Clear"}
            </Button>
          ) : null}
          <Button type="submit">
            {index < last ? s.nextLabel || "Next" : s.submitLabel || "Submit"}
          </Button>
        </div>
      </div>
      {sent ? (
        <div
          role="status"
          className="mt-4 rounded-lg border border-success-content/30 bg-success-bg p-3"
        >
          <div className="flex items-center gap-2 text-sm font-medium text-success-header">
            <CheckCircle2 className="h-4 w-4" /> {s.successMessage || "Sent"}
          </div>
          {showAnswers ? (
            <pre
              data-testid="sent-answers"
              className="mt-2 overflow-x-auto rounded-md bg-background p-2 font-mono text-[11px] leading-relaxed text-foreground"
            >
              {JSON.stringify(sent, null, 2)}
            </pre>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}
