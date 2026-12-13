import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { contactSchema, parseTags, type ContactFieldKey } from "@/lib/contact-import";
import { addContact, audienceNames } from "@/lib/contacts-store";

const empty = { email: "", firstName: "", lastName: "", phone: "", city: "", tags: "" };

type Errors = Partial<Record<ContactFieldKey, string>>;

export function AddContactDialog({
  open,
  onOpenChange,
  defaultAudience,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultAudience?: string | undefined;
}) {
  const fallback = audienceNames[0] ?? "";
  const [values, setValues] = useState(empty);
  const [audience, setAudience] = useState(defaultAudience ?? fallback);
  const [subscribed, setSubscribed] = useState(true);
  const [errors, setErrors] = useState<Errors>({});

  useEffect(() => {
    if (open) {
      setValues(empty);
      setErrors({});
      setSubscribed(true);
      setAudience(defaultAudience ?? fallback);
    }
  }, [open, defaultAudience, fallback]);

  const set = (key: keyof typeof empty) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    if (key !== "tags") setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  function save(keepOpen: boolean) {
    const parsed = contactSchema.safeParse(values);
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as ContactFieldKey;
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    const result = addContact(parsed.data, {
      tags: parseTags(values.tags),
      audience,
      status: subscribed ? "subscribed" : "unsubscribed",
    });
    if (!result.ok) {
      setErrors({ email: "This email is already in your contacts" });
      return;
    }
    toast.success("Contact added", { description: `${parsed.data.email} → ${audience}` });
    if (keepOpen) {
      setValues(empty);
      setErrors({});
    } else onOpenChange(false);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    save(false);
  }

  const field = (
    key: ContactFieldKey,
    label: string,
    props: { type?: string; placeholder?: string; required?: boolean; autoFocus?: boolean } = {},
  ) => (
    <div className="space-y-1.5">
      <Label htmlFor={`contact-${key}`}>
        {label}
        {props.required ? <span className="text-destructive"> *</span> : null}
      </Label>
      <Input
        id={`contact-${key}`}
        type={props.type ?? "text"}
        placeholder={props.placeholder}
        autoFocus={props.autoFocus}
        value={values[key]}
        onChange={set(key)}
        aria-invalid={errors[key] ? true : undefined}
        className={errors[key] ? "border-destructive focus-visible:ring-destructive/30" : ""}
      />
      {errors[key] ? <p className="text-xs text-error-header">{errors[key]}</p> : null}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add a contact</DialogTitle>
          <DialogDescription>
            Add one person to an audience. Only the email address is required.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} noValidate className="space-y-4">
          {field("email", "Email address", {
            type: "email",
            placeholder: "name@example.com",
            required: true,
            autoFocus: true,
          })}
          <div className="grid gap-4 sm:grid-cols-2">
            {field("firstName", "First name", { placeholder: "Aarav" })}
            {field("lastName", "Last name", { placeholder: "Sharma" })}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {field("phone", "Phone number", { type: "tel", placeholder: "+91 98765 43210" })}
            {field("city", "City", { placeholder: "Mumbai" })}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Audience</Label>
              <Select value={audience} onValueChange={setAudience}>
                <SelectTrigger>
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
              <Label htmlFor="contact-tags">Tags</Label>
              <Input
                id="contact-tags"
                placeholder="vip, diwali-2026"
                value={values.tags}
                onChange={set("tags")}
              />
            </div>
          </div>

          <label className="flex items-start justify-between gap-4 rounded-lg border border-border bg-secondary p-3">
            <span>
              <span className="block text-sm font-medium">Subscribed to marketing emails</span>
              <span className="block text-xs text-neutral-content">
                Turn on only if this person gave you permission to email them.
              </span>
            </span>
            <Switch checked={subscribed} onCheckedChange={setSubscribed} />
          </label>

          <DialogFooter className="gap-2 sm:space-x-0">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="button" variant="outline" onClick={() => save(true)}>
              Save &amp; add another
            </Button>
            <Button type="submit">Add contact</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
