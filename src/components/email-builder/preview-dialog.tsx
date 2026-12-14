import { useMemo, useState } from "react";
import { Monitor, Smartphone } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { SAMPLE_RECIPIENTS } from "@/lib/email-builder/predefined-templates";
import {
  buildPreviewValues,
  interpolateVariables,
  type TemplateVariable,
} from "@/lib/email-builder/variables";

export function PreviewDialog({
  open,
  onOpenChange,
  html,
  subject,
  preheader,
  variables,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  html: string;
  subject: string;
  preheader: string;
  variables: TemplateVariable[];
}) {
  const [recipientId, setRecipientId] = useState(SAMPLE_RECIPIENTS[0]?.id ?? "");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");

  const recipient = SAMPLE_RECIPIENTS.find((r) => r.id === recipientId) ?? SAMPLE_RECIPIENTS[0];

  const { values, fallbacks } = useMemo(() => {
    const contactOverrides: Record<string, string> = recipient
      ? {
          first_name: recipient.firstName,
          last_name: recipient.lastName,
          email: recipient.email,
          city: recipient.city,
        }
      : {};
    const fb: Record<string, string> = {};
    for (const v of variables) {
      if (v.fallback) fb[v.key] = v.fallback;
    }
    return {
      values: buildPreviewValues(variables, contactOverrides),
      fallbacks: fb,
    };
  }, [recipient, variables]);

  const rendered = useMemo(
    () => interpolateVariables(html, values, fallbacks),
    [fallbacks, html, values],
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] flex-col gap-4 sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Preview</DialogTitle>
          <DialogDescription>
            Preview how this email renders with sample recipient data and your template variables.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <div className="space-y-1.5">
            <Label className="text-xs">Sample recipient</Label>
            <Select value={recipient?.id ?? ""} onValueChange={setRecipientId}>
              <SelectTrigger aria-label="Sample recipient">
                <SelectValue placeholder="Choose sample recipient" />
              </SelectTrigger>
              <SelectContent>
                {SAMPLE_RECIPIENTS.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.firstName} {r.lastName} · {r.email} ({r.segment})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            value={device}
            onValueChange={(v) => {
              if (v) setDevice(v as "desktop" | "mobile");
            }}
          >
            <ToggleGroupItem value="desktop" aria-label="Desktop preview">
              <Monitor className="h-4 w-4" />
            </ToggleGroupItem>
            <ToggleGroupItem value="mobile" aria-label="Mobile preview">
              <Smartphone className="h-4 w-4" />
            </ToggleGroupItem>
          </ToggleGroup>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-border">
          <div className="border-b border-border bg-muted/50 px-4 py-2.5 text-xs">
            <div className="truncate text-sm font-semibold text-foreground">
              {interpolateVariables(subject, values, fallbacks) || "(no subject)"}
            </div>
            <div className="truncate text-neutral-content">
              {interpolateVariables(preheader, values, fallbacks)}
            </div>
            <div className="mt-0.5 truncate text-muted-foreground">
              to {recipient?.email ?? "recipient@example.com"}
            </div>
          </div>
          <ScrollArea className="h-[60vh] bg-muted">
            <iframe
              title="Email preview"
              sandbox=""
              srcDoc={rendered}
              className="mx-auto block h-[60vh] border-0 bg-white"
              style={{ width: device === "mobile" ? 375 : "100%" }}
            />
          </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  );
}
