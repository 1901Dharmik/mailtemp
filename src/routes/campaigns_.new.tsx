import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Save, Send, Eye, Sparkles } from "lucide-react";
import { AppShell, PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { audiences } from "@/lib/mock-data";

export const Route = createFileRoute("/campaigns_/new")({
  head: () => ({
    meta: [
      { title: "New campaign · Sajivan Mail" },
      {
        name: "description",
        content:
          "Create a new email campaign — pick an audience, write your subject line, design the email and schedule the send.",
      },
      { property: "og:title", content: "New campaign · Sajivan Mail" },
      { property: "og:description", content: "Create a new email campaign — pick an audience, write your subject line, design the email and schedule the send." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NewCampaign,
});

const steps = [
  { n: 1, label: "Details", active: true },
  { n: 2, label: "Audience", active: false },
  { n: 3, label: "Content", active: false },
  { n: 4, label: "Review & send", active: false },
];

function NewCampaign() {
  return (
    <AppShell>
      <div className="mb-4">
        <Button variant="ghost" size="sm" className="gap-2" asChild>
          <Link to="/campaigns">
            <ArrowLeft className="h-4 w-4" /> Back to campaigns
          </Link>
        </Button>
      </div>

      <PageHeader
        title="New campaign"
        description="Draft a broadcast email in a few quick steps."
        actions={
          <>
            <Button variant="outline" size="sm" className="gap-2">
              <Save className="h-4 w-4" /> Save draft
            </Button>
            <Button variant="outline" size="sm" className="gap-2">
              <Eye className="h-4 w-4" /> Preview
            </Button>
            <Button size="sm" className="gap-2">
              <Send className="h-4 w-4" /> Schedule send
            </Button>
          </>
        }
      />

      <ol className="mb-6 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-3 text-sm">
        {steps.map((s, i) => (
          <li key={s.n} className="flex items-center gap-2">
            <div
              className={
                "flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold " +
                (s.active
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground")
              }
            >
              {s.n}
            </div>
            <span
              className={s.active ? "font-medium" : "text-muted-foreground"}
            >
              {s.label}
            </span>
            {i < steps.length - 1 ? (
              <span className="mx-2 h-px w-6 bg-border" />
            ) : null}
          </li>
        ))}
      </ol>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="space-y-5 p-6">
            <div>
              <Label htmlFor="name">Campaign name</Label>
              <Input
                id="name"
                className="mt-1.5"
                placeholder="e.g. August newsletter"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Internal name — recipients won't see this.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="from-name">From name</Label>
                <Input id="from-name" className="mt-1.5" defaultValue="Sajivan Ayurveda" />
              </div>
              <div>
                <Label htmlFor="from-email">From email</Label>
                <Input
                  id="from-email"
                  className="mt-1.5"
                  defaultValue="hello@mail.sajivan.com"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="subject">Subject line</Label>
              <Input
                id="subject"
                className="mt-1.5"
                placeholder="What should recipients see in their inbox?"
              />
              <div className="mt-1.5 flex items-center gap-2 text-xs">
                <span className="text-muted-foreground">45 characters recommended</span>
                <Button variant="ghost" size="sm" className="ml-auto h-7 gap-1 text-primary">
                  <Sparkles className="h-3.5 w-3.5" /> Generate with AI
                </Button>
              </div>
            </div>

            <div>
              <Label htmlFor="preview">Preview text</Label>
              <Textarea
                id="preview"
                className="mt-1.5"
                rows={2}
                placeholder="The snippet shown after the subject line in the inbox."
              />
            </div>

            <div>
              <Label htmlFor="audience">Audience</Label>
              <Select>
                <SelectTrigger id="audience" className="mt-1.5">
                  <SelectValue placeholder="Select an audience" />
                </SelectTrigger>
                <SelectContent>
                  {audiences.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name} — {a.contacts.toLocaleString()} contacts
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardContent className="p-5">
              <h3 className="text-sm font-semibold">Inbox preview</h3>
              <div className="mt-3 rounded-lg border border-border bg-muted/40 p-4">
                <div className="text-sm font-semibold">Sajivan Ayurveda</div>
                <div className="mt-1 text-sm font-medium">
                  Your subject line will appear here
                </div>
                <div className="text-xs text-muted-foreground">
                  Preview text will show right after…
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 text-primary">
                <Sparkles className="h-4 w-4" />
                <h3 className="text-sm font-semibold">AI suggestions</h3>
              </div>
              <ul className="mt-3 space-y-2 text-sm text-foreground">
                <li className="rounded-md border border-primary/20 bg-background/60 p-2">
                  "Your monsoon self-care ritual is inside 🌿"
                </li>
                <li className="rounded-md border border-primary/20 bg-background/60 p-2">
                  "3 herbs, 1 evening routine — feel it tonight"
                </li>
                <li className="rounded-md border border-primary/20 bg-background/60 p-2">
                  "Handpicked wellness picks for July"
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}