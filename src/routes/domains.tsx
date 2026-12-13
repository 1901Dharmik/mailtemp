import { createFileRoute } from "@tanstack/react-router";
import { Plus, Globe2, CheckCircle2, Clock, XCircle, Copy } from "lucide-react";
import { AppShell, PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { domains } from "@/lib/mock-data";

export const Route = createFileRoute("/domains")({
  head: () => ({
    meta: [
      { title: "Domains · Sajivan Mail" },
      {
        name: "description",
        content:
          "Verify sending domains with SPF, DKIM and DMARC to send email from your brand safely.",
      },
      { property: "og:title", content: "Domains · Sajivan Mail" },
      { property: "og:description", content: "Verify sending domains with SPF, DKIM and DMARC to send email from your brand safely." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DomainsPage,
});

const statusMap = {
  verified: { icon: CheckCircle2, tone: "text-emerald-600 bg-emerald-50 border-emerald-200", label: "Verified" },
  pending: { icon: Clock, tone: "text-amber-600 bg-amber-50 border-amber-200", label: "Pending" },
  failed: { icon: XCircle, tone: "text-rose-600 bg-rose-50 border-rose-200", label: "Failed" },
} as const;

function DomainsPage() {
  return (
    <AppShell>
      <PageHeader
        title="Sending domains"
        description="Authenticate the domains you send from with SPF, DKIM and DMARC."
        actions={
          <Button size="sm" className="gap-1">
            <Plus className="h-4 w-4" /> Add domain
          </Button>
        }
      />

      <div className="space-y-4">
        {domains.map((d) => {
          const s = statusMap[d.status];
          const Icon = s.icon;
          return (
            <Card key={d.id}>
              <CardContent className="p-5">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Globe2 className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{d.domain}</span>
                      <Badge variant="outline" className={`gap-1 rounded-full ${s.tone}`}>
                        <Icon className="h-3 w-3" />
                        {s.label}
                      </Badge>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {d.region} · added {d.addedAt}
                    </div>
                  </div>
                  <Button variant="outline" size="sm">Manage DNS</Button>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  {[
                    { label: "SPF", value: "v=spf1 include:mail.sajivan.com ~all" },
                    { label: "DKIM", value: "sajivan._domainkey → k=rsa; p=…" },
                    { label: "DMARC", value: "v=DMARC1; p=quarantine; rua=…" },
                  ].map((r) => (
                    <div key={r.label} className="rounded-md border border-border bg-muted/30 p-3">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span>{r.label}</span>
                        <Button variant="ghost" size="icon" className="h-6 w-6">
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                      <div className="mt-1 truncate font-mono text-[11px] text-muted-foreground">
                        {r.value}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </AppShell>
  );
}