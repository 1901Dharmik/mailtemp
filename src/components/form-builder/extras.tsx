import { useEffect, useState } from "react";
import { AlertTriangle, Check, CircleAlert, Copy, Download, ListChecks } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import {
  FIELD_LABELS,
  FORM_STARTERS,
  isInput,
  type FormDoc,
  type FormIssue,
  type FormStarter,
} from "@/lib/form-builder";
import { cn } from "@/lib/utils";
import { FIELD_ICONS } from "./palette";

export function downloadText(text: string, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function copyText(text: string, done: string) {
  navigator.clipboard.writeText(text).then(
    () => toast.success(done),
    () => toast.error("Your browser blocked copying. Use Download instead."),
  );
}

export function StarterDialog({
  open,
  onOpenChange,
  hasContent,
  onPick,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hasContent: boolean;
  onPick: (starter: FormStarter, doc: FormDoc) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Start with a ready-made form</DialogTitle>
          <DialogDescription>
            {hasContent
              ? "Picking one replaces the form you have now. Undo brings it back."
              : "Pick one to change, or close this to start from an empty form."}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          {FORM_STARTERS.map((starter) => {
            const doc = starter.build();
            return (
              <button
                key={starter.id}
                type="button"
                aria-label={`Use the ${starter.name} form`}
                onClick={() => onPick(starter, doc)}
                className="rounded-lg border border-border p-3 text-left transition hover:border-primary hover:bg-primary-light"
              >
                <div className="text-sm font-semibold">{starter.name}</div>
                <div className="mt-0.5 text-xs text-muted-foreground">{starter.description}</div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {doc.fields.filter(isInput).map((field) => {
                    const Icon = FIELD_ICONS[field.type];
                    return (
                      <span
                        key={field.id}
                        title={FIELD_LABELS[field.type]}
                        className="inline-flex h-5 w-5 items-center justify-center rounded-sm bg-muted text-muted-foreground"
                      >
                        <Icon className="h-3 w-3" />
                      </span>
                    );
                  })}
                </div>
              </button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ChecksButton({
  issues,
  onGo,
}: {
  issues: FormIssue[];
  onGo: (issue: FormIssue) => void;
}) {
  const errors = issues.filter((i) => i.level === "error").length;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 gap-1.5 px-2 text-xs"
          aria-label={`Check form: ${issues.length} to fix`}
        >
          <ListChecks className="h-4 w-4" />
          <span
            className={cn(
              "rounded-full px-1.5 text-[10px] font-semibold tabular-nums",
              issues.length === 0
                ? "bg-success-bg text-success-header"
                : errors > 0
                  ? "bg-error-bg text-error-header"
                  : "bg-warning-bg text-warning-header",
            )}
          >
            {issues.length}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 p-0">
        <div className="border-b border-border px-3 py-2 text-xs font-semibold">Check form</div>
        {issues.length === 0 ? (
          <div className="flex items-center gap-2 px-3 py-4 text-xs text-success-header">
            <Check className="h-4 w-4" /> Everything looks ready.
          </div>
        ) : (
          <ul className="max-h-72 overflow-y-auto py-1">
            {issues.map((issue, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => onGo(issue)}
                  className="flex w-full items-start gap-2 px-3 py-2 text-left text-xs hover:bg-muted"
                >
                  {issue.level === "error" ? (
                    <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-error-content" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning-content" />
                  )}
                  <span>{issue.message}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}

function PanelBar({
  title,
  hint,
  text,
  filename,
  type,
  copied,
  children,
}: {
  title: string;
  hint: string;
  text: string;
  filename: string;
  type: string;
  copied: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-2.5">
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold">{title}</div>
        <div className="text-xs text-muted-foreground">{hint}</div>
      </div>
      {children}
      <Button
        variant="outline"
        size="sm"
        className="gap-1.5"
        onClick={() => copyText(text, copied)}
      >
        <Copy className="h-3.5 w-3.5" /> Copy
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="gap-1.5"
        onClick={() => downloadText(text, filename, type)}
      >
        <Download className="h-3.5 w-3.5" /> Download
      </Button>
    </div>
  );
}

export function CodePanel({
  code,
  install,
  filename,
}: {
  code: string;
  install: string;
  filename: string;
}) {
  return (
    <div className="mx-auto flex h-full max-w-4xl flex-col overflow-hidden rounded-lg bg-background shadow-frame">
      <PanelBar
        title="shadcn code"
        hint="A React component using shadcn/ui, React Hook Form and zod."
        text={code}
        filename={filename}
        type="text/plain;charset=utf-8"
        copied="Code copied"
      />
      <div className="flex items-center gap-2 border-b border-border bg-muted/40 px-4 py-2">
        <code data-testid="install-command" className="min-w-0 flex-1 truncate font-mono text-xs">
          {install}
        </code>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 gap-1.5 text-xs"
          onClick={() => copyText(install, "Install command copied")}
        >
          <Copy className="h-3 w-3" /> Copy command
        </Button>
      </div>
      <pre
        data-testid="form-code"
        tabIndex={0}
        className="min-h-0 flex-1 overflow-auto p-4 font-mono text-xs leading-relaxed text-foreground"
      >
        {code}
      </pre>
    </div>
  );
}

export function JsonPanel({
  json,
  filename,
  onApply,
}: {
  json: string;
  filename: string;
  /** Returns an error message, or null when the JSON was applied. */
  onApply: (text: string) => string | null;
}) {
  const [text, setText] = useState(json);
  const [error, setError] = useState<string | null>(null);
  // Follow the form while the box holds no edits of its own.
  const [base, setBase] = useState(json);
  useEffect(() => {
    if (json !== base) {
      if (text === base) setText(json);
      setBase(json);
    }
  }, [json, base, text]);
  const changed = text !== json;

  return (
    <div className="mx-auto flex h-full max-w-4xl flex-col overflow-hidden rounded-lg bg-background shadow-frame">
      <PanelBar
        title="JSON"
        hint="The whole form as data. Edit or paste JSON here, then apply it."
        text={text}
        filename={filename}
        type="application/json"
        copied="JSON copied"
      >
        {changed ? (
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setText(json);
                setError(null);
              }}
            >
              Discard
            </Button>
            <Button
              size="sm"
              onClick={() => {
                const problem = onApply(text);
                setError(problem);
                // Back in step with the form, so the box shows the applied result.
                if (!problem) setText(base);
              }}
            >
              Apply JSON
            </Button>
          </>
        ) : null}
      </PanelBar>
      {error ? (
        <div
          role="alert"
          className="border-b border-border bg-error-bg px-4 py-2 text-xs text-error-header"
        >
          {error}
        </div>
      ) : null}
      <Textarea
        aria-label="Form JSON"
        spellCheck={false}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setError(null);
        }}
        className="min-h-0 flex-1 resize-none rounded-none border-0 p-4 font-mono text-xs leading-relaxed shadow-none focus-visible:ring-0"
      />
    </div>
  );
}
