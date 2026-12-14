import { useMemo } from "react";
import { AlertTriangle, CheckCircle2, CircleAlert, History, ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  EMAIL_STARTERS,
  renderEmailHtml,
  type EmailDoc,
  type EmailIssue,
  type EmailStarter,
} from "@/lib/email-builder";
import type { TemplateVersion } from "@/lib/templates-store";
import { cn } from "@/lib/utils";

/** Lets the user start from a complete email instead of an empty page. */
export function StarterDialog({
  open,
  onOpenChange,
  hasContent,
  onPick,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hasContent: boolean;
  onPick: (starter: EmailStarter, doc: EmailDoc) => void;
}) {
  const built = useMemo(
    () => (open ? EMAIL_STARTERS.map((item) => ({ item, doc: item.build() })) : []),
    [open],
  );
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Start from a ready-made email</DialogTitle>
          <DialogDescription>
            {hasContent
              ? "Picking a design replaces what is in your email now. You can undo it."
              : "Pick a design and change the words, pictures and colours to make it yours."}
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {built.map(({ item, doc }) => (
            <button
              key={item.id}
              type="button"
              aria-label={`Use the ${item.label} design`}
              onClick={() => onPick(item, doc)}
              className="overflow-hidden rounded-lg border border-border bg-card text-left transition hover:border-primary hover:shadow-md"
            >
              <span className="relative block h-44 overflow-hidden bg-muted">
                <iframe
                  title={`${item.label} design`}
                  sandbox=""
                  tabIndex={-1}
                  aria-hidden
                  srcDoc={renderEmailHtml(doc, { title: item.label, preheader: "" })}
                  className="pointer-events-none h-[440px] w-[250%] origin-top-left scale-[0.4] border-0"
                />
              </span>
              <span className="block p-3">
                <span className="block text-sm font-semibold text-foreground">{item.label}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{item.hint}</span>
              </span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="flex min-h-44 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border p-3 text-center transition hover:border-primary"
          >
            <span className="text-sm font-semibold text-foreground">
              {hasContent ? "Keep my email" : "Blank email"}
            </span>
            <span className="text-xs text-muted-foreground">
              {hasContent ? "Close without changing anything" : "Build it yourself from scratch"}
            </span>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** The list of problems to fix before sending; clicking one jumps to it. */
export function ChecksButton({
  issues,
  onGo,
}: {
  issues: EmailIssue[];
  onGo: (issue: EmailIssue) => void;
}) {
  const errors = issues.filter((issue) => issue.level === "error").length;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 gap-1.5 px-2"
          aria-label={`Check email, ${issues.length} to fix`}
        >
          <ListChecks className="h-4 w-4" />
          <span
            data-testid="issue-count"
            className={cn(
              "rounded-full px-1.5 text-[11px] font-semibold tabular-nums",
              errors
                ? "bg-error-bg text-error-content"
                : issues.length
                  ? "bg-warning-bg text-warning-header"
                  : "bg-success-bg text-success-content",
            )}
          >
            {issues.length}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="border-b border-border px-3 py-2.5">
          <div className="text-sm font-semibold">Before you send</div>
          <div className="text-xs text-muted-foreground">
            {issues.length
              ? "Click a line to go to the part that needs fixing."
              : "Everything looks ready."}
          </div>
        </div>
        {issues.length ? (
          <ScrollArea className="max-h-80 [&_[data-radix-scroll-area-viewport]>div]:!block">
            <ul className="p-1.5">
              {issues.map((issue) => (
                <li key={issue.id}>
                  <button
                    type="button"
                    onClick={() => onGo(issue)}
                    className="flex w-full items-start gap-2 rounded-md px-2 py-2 text-left text-xs transition hover:bg-muted"
                  >
                    {issue.level === "error" ? (
                      <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-error-content" />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning-header" />
                    )}
                    <span className="min-w-0 flex-1 text-foreground">{issue.message}</span>
                  </button>
                </li>
              ))}
            </ul>
          </ScrollArea>
        ) : (
          <div className="flex items-center gap-2 px-3 py-4 text-xs text-foreground">
            <CheckCircle2 className="h-4 w-4 text-success-content" /> No problems found.
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

/** Earlier saved versions of this template. */
export function HistoryButton({
  versions,
  onRestore,
}: {
  versions: TemplateVersion[];
  onRestore: (version: TemplateVersion) => void;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          aria-label="Earlier versions"
          title="Earlier versions"
        >
          <History className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="border-b border-border px-3 py-2.5">
          <div className="text-sm font-semibold">Earlier versions</div>
          <div className="text-xs text-muted-foreground">
            Snapshots are stored when you save manually. The last 10 versions are kept in this
            browser.
          </div>
        </div>
        {versions.length ? (
          <ScrollArea className="max-h-80 [&_[data-radix-scroll-area-viewport]>div]:!block">
            <ul className="p-1.5">
              {versions.map((version) => (
                <li
                  key={version.versionId}
                  className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-muted"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-foreground">
                      {new Date(version.updatedAt).toLocaleString(undefined, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                    <span className="block truncate text-muted-foreground">
                      {version.name} · {version.doc.sections.length} sections
                    </span>
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => onRestore(version)}
                  >
                    Restore
                  </Button>
                </li>
              ))}
            </ul>
          </ScrollArea>
        ) : (
          <p className="px-3 py-4 text-xs text-muted-foreground">
            No versions yet. Click Save to store a snapshot of this template.
          </p>
        )}
      </PopoverContent>
    </Popover>
  );
}
