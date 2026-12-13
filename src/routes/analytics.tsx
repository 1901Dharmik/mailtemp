import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LineChart,
  Line,
} from "recharts";
import { Download, Calendar } from "lucide-react";
import { AppShell, PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { performanceSeries, campaigns } from "@/lib/mock-data";

export const Route = createFileRoute("/analytics")({
  head: () => ({
    meta: [
      { title: "Analytics · Sajivan Mail" },
      {
        name: "description",
        content:
          "Deep email analytics — sends, opens, clicks, conversions, and per-campaign performance.",
      },
      { property: "og:title", content: "Analytics · Sajivan Mail" },
      { property: "og:description", content: "Deep email analytics — sends, opens, clicks, conversions, and per-campaign performance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AnalyticsPage,
});

const rateTrend = performanceSeries.map((d) => ({
  day: d.day,
  open: +((d.opens / d.sent) * 100).toFixed(1),
  click: +((d.clicks / d.sent) * 100).toFixed(1),
}));

function AnalyticsPage() {
  const top = campaigns
    .filter((c) => c.status === "sent")
    .sort((a, b) => b.openRate - a.openRate);

  return (
    <AppShell>
      <PageHeader
        title="Analytics"
        description="Track how every send performs over time."
        actions={
          <>
            <Button variant="outline" size="sm" className="gap-2">
              <Calendar className="h-4 w-4" /> Last 7 days
            </Button>
            <Button variant="outline" size="sm" className="gap-2">
              <Download className="h-4 w-4" /> Export
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Sends, opens & clicks</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={performanceSeries} margin={{ top: 10, right: 8, left: -12 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef1f5" />
                <XAxis dataKey="day" fontSize={12} stroke="#94a3b8" tickLine={false} axisLine={false} />
                <YAxis fontSize={12} stroke="#94a3b8" tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="sent" fill="oklch(0.58 0.22 258)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="opens" fill="oklch(0.72 0.17 155)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="clicks" fill="oklch(0.82 0.16 80)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Engagement rates</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rateTrend} margin={{ top: 10, right: 8, left: -12 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef1f5" />
                <XAxis dataKey="day" fontSize={12} stroke="#94a3b8" tickLine={false} axisLine={false} />
                <YAxis fontSize={12} stroke="#94a3b8" tickLine={false} axisLine={false} unit="%" />
                <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="open" stroke="oklch(0.55 0.17 155)" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="click" stroke="oklch(0.58 0.22 258)" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Top performing campaigns</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-border">
            {top.map((c, i) => (
              <Link
                key={c.id}
                to="/analytics/$campaignId"
                params={{ campaignId: c.id }}
                className="grid grid-cols-12 items-center gap-4 px-6 py-4 text-sm transition hover:bg-muted/40"
              >
                <div className="col-span-1 text-lg font-bold text-muted-foreground">#{i + 1}</div>
                <div className="col-span-5">
                  <div className="font-medium">{c.name}</div>
                  <div className="text-xs text-muted-foreground">{c.subject}</div>
                </div>
                <div className="col-span-2 text-right tabular-nums">
                  <div className="text-xs text-muted-foreground">Recipients</div>
                  <div className="font-semibold">{c.recipients.toLocaleString()}</div>
                </div>
                <div className="col-span-2 text-right tabular-nums">
                  <div className="text-xs text-muted-foreground">Open rate</div>
                  <div className="font-semibold text-emerald-600">{c.openRate}%</div>
                </div>
                <div className="col-span-2 text-right tabular-nums">
                  <div className="text-xs text-muted-foreground">Click rate</div>
                  <div className="font-semibold text-primary">{c.clickRate}%</div>
                </div>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>
    </AppShell>
  );
}