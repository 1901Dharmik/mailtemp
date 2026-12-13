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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { audienceNames, useContacts } from "@/lib/contacts-store";
import { applyMergeTags } from "@/lib/email-builder";

export function PreviewDialog({
  open,
  onOpenChange,
  html,
  subject,
  preheader,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  html: string;
  subject: string;
  preheader: string;
}) {
  const contacts = useContacts();
  const [audience, setAudience] = useState(audienceNames[0] ?? "");
  const [contactId, setContactId] = useState("");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");

  const inAudience = useMemo(
    () => contacts.filter((c) => c.audiences.includes(audience)),
    [contacts, audience],
  );
  const contact = inAudience.find((c) => c.id === contactId) ?? inAudience[0];
  const values: Record<string, string> = contact
    ? {
        first_name: contact.firstName,
        last_name: contact.lastName,
        email: contact.email,
        city: contact.city,
      }
    : {};
  const rendered = useMemo(() => applyMergeTags(html, values), [html, contact]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] flex-col gap-4 sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Preview</DialogTitle>
          <DialogDescription>
            See this email exactly as a contact in each audience would receive it.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div className="space-y-1.5">
            <Label className="text-xs">Audience</Label>
            <Select
              value={audience}
              onValueChange={(v) => {
                setAudience(v);
                setContactId("");
              }}
            >
              <SelectTrigger aria-label="Audience">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {audienceNames.map((name) => (
                  <SelectItem key={name} value={name}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Preview as</Label>
            <Select
              value={contact?.id ?? ""}
              onValueChange={setContactId}
              disabled={inAudience.length === 0}
            >
              <SelectTrigger aria-label="Preview as">
                <SelectValue placeholder="No contacts in this audience" />
              </SelectTrigger>
              <SelectContent>
                {inAudience.slice(0, 50).map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {[c.firstName, c.lastName].filter(Boolean).join(" ") || c.email} · {c.email}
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
              {applyMergeTags(subject, values) || "(no subject)"}
            </div>
            <div className="truncate text-neutral-content">{applyMergeTags(preheader, values)}</div>
            <div className="mt-0.5 truncate text-muted-foreground">
              to {contact?.email ?? "recipient@example.com"}
            </div>
          </div>
          <div className="flex-1 overflow-auto bg-muted">
            <iframe
              title="Email preview"
              sandbox=""
              srcDoc={rendered}
              className="mx-auto block h-[60vh] border-0 bg-white"
              style={{ width: device === "mobile" ? 375 : "100%" }}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
