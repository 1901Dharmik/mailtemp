import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import {
  Send,
  MailOpen,
  MousePointerClick,
  UserPlus,
  ArrowUpRight,
  Plus,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { AppShell, PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  campaigns,
  performanceSeries,
  statusStyles,
} from "@/lib/mock-data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Overview · Sajivan Mail" },
      {
        name: "description",
        content:
          "Email marketing overview: campaigns, audience growth, opens, clicks, and deliverability at a glance.",
      },
      { property: "og:title", content: "Overview · Sajivan Mail" },
      { property: "og:description", content: "Email marketing overview: campaigns, audience growth, opens, clicks, and deliverability at a glance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

const stats = [
  {
    label: "Emails sent (7d)",
    value: "38,300",
    delta: "+12.4%",
    icon: Send,
    tone: "text-primary bg-primary/10",
  },
  {
    label: "Open rate",
    value: "49.6%",
    delta: "+3.1%",
    icon: MailOpen,
    tone: "text-emerald-600 bg-emerald-50",
  },
  {
    label: "Click rate",
    value: "11.8%",
    delta: "+0.8%",
    icon: MousePointerClick,
    tone: "text-amber-600 bg-amber-50",
  },
  {
    label: "New subscribers",
    value: "1,204",
    delta: "+18.7%",
    icon: UserPlus,
    tone: "text-violet-600 bg-violet-50",
  },
];

function Index() {
  const recent = campaigns.slice(0, 4);
  return (
    <AppShell>
      <PageHeader
        title="Good morning, Dharmik 👋"
        description="Here's how Sajivan Mail performed over the last 7 days."
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link to="/analytics">View analytics</Link>
            </Button>
            <Button size="sm" className="gap-1" asChild>
              <Link to="/campaigns/new">
                <Plus className="h-4 w-4" /> New campaign
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} className="border-border/80">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      {s.label}
                    </div>
                    <div className="mt-2 text-3xl font-bold tracking-tight">
                      {s.value}
                    </div>
                  </div>
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-lg ${s.tone}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
                <div className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                  <ArrowUpRight className="h-3.5 w-3.5" />
                  {s.delta} vs last week
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <div>
              <CardTitle className="text-base">Sending activity</CardTitle>
              <p className="text-xs text-muted-foreground">
                Emails sent, opens and clicks — last 7 days
              </p>
            </div>
            <Badge variant="secondary" className="rounded-full">7d</Badge>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={performanceSeries}
                margin={{ top: 10, right: 8, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="gSent" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="oklch(0.58 0.22 258)" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="oklch(0.58 0.22 258)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gOpen" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="oklch(0.72 0.17 155)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="oklch(0.72 0.17 155)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef1f5" />
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    border: "1px solid #e2e8f0",
                    fontSize: 12,
                  }}
                />
                <Area type="monotone" dataKey="sent" stroke="oklch(0.58 0.22 258)" fill="url(#gSent)" strokeWidth={2} />
                <Area type="monotone" dataKey="opens" stroke="oklch(0.55 0.17 155)" fill="url(#gOpen)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Deliverability</CardTitle>
            <p className="text-xs text-muted-foreground">Last 30 days</p>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              { label: "Delivered", value: 98.2, tone: "bg-emerald-500" },
              { label: "Bounced", value: 1.1, tone: "bg-amber-500" },
              { label: "Spam complaints", value: 0.04, tone: "bg-rose-500" },
              { label: "Unsubscribes", value: 0.6, tone: "bg-slate-500" },
            ].map((r) => (
              <div key={r.label}>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{r.label}</span>
                  <span className="font-semibold tabular-nums">{r.value}%</span>
                </div>
                <div className="mt-1 h-1.5 w-full rounded-full bg-muted">
                  <div
                    className={`h-full rounded-full ${r.tone}`}
                    style={{ width: `${Math.min(r.value * 5, 100)}%` }}
                  />
                </div>
              </div>
            ))}
            <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
              Your reputation with mailbox providers is <strong>excellent</strong>. Keep list hygiene up.
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div>
            <CardTitle className="text-base">Recent campaigns</CardTitle>
            <p className="text-xs text-muted-foreground">
              The latest sends across your workspace
            </p>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/campaigns">View all</Link>
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-border">
            {recent.map((c) => (
              <div key={c.id} className="flex items-center gap-4 px-6 py-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium">{c.name}</span>
                    <Badge
                      variant="outline"
                      className={`rounded-full text-[10px] font-medium capitalize ${statusStyles[c.status]}`}
                    >
                      {c.status}
                    </Badge>
                  </div>
                  <div className="mt-0.5 truncate text-xs text-muted-foreground">
                    {c.subject}
                  </div>
                </div>
                <div className="hidden text-right sm:block">
                  <div className="text-xs text-muted-foreground">Recipients</div>
                  <div className="text-sm font-semibold tabular-nums">
                    {c.recipients.toLocaleString()}
                  </div>
                </div>
                <div className="hidden text-right md:block">
                  <div className="text-xs text-muted-foreground">Open</div>
                  <div className="text-sm font-semibold tabular-nums">
                    {c.openRate}%
                  </div>
                </div>
                <div className="hidden text-right md:block">
                  <div className="text-xs text-muted-foreground">Click</div>
                  <div className="text-sm font-semibold tabular-nums">
                    {c.clickRate}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </AppShell>
  );
}
