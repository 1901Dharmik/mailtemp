import { Check } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import type { FormStep, ProgressStyle } from "@/lib/form-builder";
import { cn } from "@/lib/utils";

/** Shows where the visitor is in a form with several steps. */
export function StepProgress({
  steps,
  current,
  style,
  compact,
}: {
  steps: FormStep[];
  current: number;
  style: ProgressStyle;
  /** Phones show only the title of the current step. */
  compact: boolean;
}) {
  if (style === "none") return null;
  if (style === "bar") {
    return (
      <div data-testid="step-progress" className="grid gap-2">
        <p className="text-sm text-muted-foreground">
          Step {current + 1} of {steps.length}
        </p>
        <Progress
          aria-label="Progress through the form"
          value={((current + 1) / steps.length) * 100}
        />
      </div>
    );
  }
  return (
    <ol data-testid="step-progress" className="flex items-center gap-2">
      {steps.map((step, index) => (
        <li
          key={step.id}
          aria-current={index === current ? "step" : undefined}
          className="flex min-w-0 flex-1 items-center gap-2 last:flex-none"
        >
          <span
            className={cn(
              "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-medium",
              index <= current
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground",
            )}
          >
            {index < current ? <Check className="h-3.5 w-3.5" /> : index + 1}
          </span>
          <span
            className={cn(
              "truncate text-sm",
              index === current ? "font-medium text-foreground" : "text-muted-foreground",
              compact && index !== current && "sr-only",
            )}
          >
            {step.title}
          </span>
          {index < steps.length - 1 ? <span className="h-px min-w-3 flex-1 bg-border" /> : null}
        </li>
      ))}
    </ol>
  );
}

export function StepHeading({ step }: { step: FormStep }) {
  if (!step.explicit) return null;
  return (
    <div className="grid gap-1">
      <h3 className="text-lg font-semibold text-foreground">{step.title}</h3>
      {step.description ? (
        <p className="text-sm text-muted-foreground">{step.description}</p>
      ) : null}
    </div>
  );
}
