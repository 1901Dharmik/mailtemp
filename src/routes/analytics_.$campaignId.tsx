import { createFileRoute, Link, useParams, notFound } from "@tanstack/react-router";
import { useMemo } from "react";
import {
  ArrowLeft, Download, MailCheck, MailOpen, MousePointerClick,
  AlertTriangle, UserMinus, TrendingUp,
} from "lucide-react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, PieChart, Pie, Cell, Legend,
} from "recharts";
import { AppShell, PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import {
  getCampaign, statusStyles, clickedLinks, deliveryEvents, eventTypeStyles,
  type CampaignStatus,
} from "@/lib/mock-data";

export const Route = createFileRoute("/analytics_/$campaignId")({
  loader: ({ params }) => {
    const campaign = getCampaign(params.campaignId);
    if (!campaign) throw notFound();
    return { campaign };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `Analytics · ${loaderData?.campaign.name ?? "Campaign"} · Sajivan Mail` },
      { name: "description", content: "Detailed opens, clicks, bounces and unsubscribe reporting with exports." },
      { property: "og:title", content: `Analytics · ${loaderData?.campaign.name ?? "Campaign"} · Sajivan Mail` },
      { property: "og:description", content: "Detailed opens, clicks, bounces and unsubscribe reporting with exports." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: ({ error }) => <div className="p-8 text-sm text-destructive">{error instanceof Error ? error.message : String(error)}</div>,
  notFoundComponent: () => (
    <AppShell><div className="p-6 text-sm text-muted-foreground">Campaign not found.</div></AppShell>
  ),
  component: AnalyticsDetailPage,
});

function AnalyticsDetailPage() {
  const { campaignId } = useParams({ from: "/analytics_/$campaignId" });
  const { campaign } = Route.useLoaderData();

  const delivered = Math.round(campaign.recipients * 0.982);
  const opened = Math.round(delivered * (campaign.openRate / 100 || 0.42));
  const clicked = Math.round(delivered * (campaign.clickRate / 100 || 0.09));
  const bounced = campaign.recipients - delivered;
  const unsub = Math.round(delivered * 0.003);

  const timeline = [
    { h: "0h", opens: 210, clicks: 42 },
    { h: "1h", opens: 640, clicks: 128 },
    { h: "2h", opens: 980, clicks: 224 },
    { h: "4h", opens: 1320, clicks: 302 },
    { h: "8h", opens: 1680, clicks: 380 },
    { h: "12h", opens: 1810, clicks: 402 },
    { h: "24h", opens: 2010, clicks: 452 },
    { h: "48h", opens: 2140, clicks: 471 },
  ];

  const devices = [
    { name: "Mobile", value: 62, color: "#0563e6" },
    { name: "Desktop", value: 28, color: "#3a84ec" },
    { name: "Tablet", value: 10, color: "#60a5fa" },
  ];

  const bounceMix = [
    { type: "Soft bounce", count: Math.round(bounced * 0.6), color: "#d9a541" },
    { type: "Hard bounce", count: Math.round(bounced * 0.35), color: "#c52031" },
    { type: "Blocked", count: Math.round(bounced * 0.05), color: "#4f7d97" },
  ];

  const csv = useMemo(() => buildCsv(campaign, { delivered, opened, clicked, bounced, unsub }), [campaign, delivered, opened, clicked, bounced, unsub]);

  const download = (name: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = name; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell>
      <div className="pb-4">
        <Button asChild variant="ghost" size="sm" className="mb-3 gap-1">
          <Link to="/analytics"><ArrowLeft className="h-4 w-4" /> All analytics</Link>
        </Button>
        <PageHeader
          title={campaign.name}
          description={`Detailed report · ${campaign.audience} · ${campaign.recipients.toLocaleString()} recipients`}
          actions={
            <>
              <Badge variant="outline" className={`rounded-full capitalize ${statusStyles[campaign.status as CampaignStatus]}`}>
                {campaign.status}
              </Badge>
              <Button variant="outline" size="sm" className="gap-2" onClick={() => download(`${campaign.id}-report.csv`, csv, "text/csv")}>
                <Download className="h-4 w-4" /> Export CSV
              </Button>
              <Button variant="outline" size="sm" className="gap-2" onClick={() => download(`${campaign.id}-report.json`, JSON.stringify({ campaign, delivered, opened, clicked, bounced, unsub, timeline, devices, links: clickedLinks }, null, 2), "application/json")}>
                <Download className="h-4 w-4" /> JSON
              </Button>
              <Button asChild size="sm" className="gap-2">
                <Link to="/campaigns/$campaignId" params={{ campaignId }}>Open campaign</Link>
              </Button>
            </>
          }
        />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <BigMetric label="Delivered" value={delivered.toLocaleString()} rate={`${((delivered / campaign.recipients) * 100).toFixed(1)}%`} tone="success" icon={<MailCheck className="h-4 w-4" />} />
        <BigMetric label="Unique opens" value={opened.toLocaleString()} rate={`${((opened / delivered) * 100).toFixed(1)}%`} tone="primary" icon={<MailOpen className="h-4 w-4" />} />
        <BigMetric label="Unique clicks" value={clicked.toLocaleString()} rate={`${((clicked / delivered) * 100).toFixed(1)}%`} tone="prediction" icon={<MousePointerClick className="h-4 w-4" />} />
        <BigMetric label="Bounces" value={bounced.toLocaleString()} rate={`${((bounced / campaign.recipients) * 100).toFixed(2)}%`} tone="error" icon={<AlertTriangle className="h-4 w-4" />} />
        <BigMetric label="Unsubscribes" value={unsub.toLocaleString()} rate={`${((unsub / delivered) * 100).toFixed(2)}%`} tone="warning" icon={<UserMinus className="h-4 w-4" />} />
      </div>

      <Tabs defaultValue="opens" className="mt-4">
        <TabsList>
          <TabsTrigger value="opens">Opens</TabsTrigger>
          <TabsTrigger value="clicks">Clicks</TabsTrigger>
          <TabsTrigger value="bounces">Bounces</TabsTrigger>
          <TabsTrigger value="devices">Devices & clients</TabsTrigger>
          <TabsTrigger value="events">Event log</TabsTrigger>
        </TabsList>

        <TabsContent value="opens" className="mt-3">
          <Card>
            <CardContent className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold">Opens over time</div>
                  <p className="text-xs text-muted-foreground">Cumulative unique opens since send.</p>
                </div>
                <TrendingUp className="h-4 w-4 text-success-header" />
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={timeline}>
                    <defs>
                      <linearGradient id="opensG" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="#0563e6" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#0563e6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                    <XAxis dataKey="h" stroke="#979797" fontSize={12} />
                    <YAxis stroke="#979797" fontSize={12} />
                    <Tooltip />
                    <Area type="monotone" dataKey="opens" stroke="#0563e6" fill="url(#opensG)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="clicks" className="mt-3">
          <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
            <Card>
              <CardContent className="p-5">
                <div className="mb-3 text-sm font-semibold">Clicks over time</div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={timeline}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                      <XAxis dataKey="h" stroke="#979797" fontSize={12} />
                      <YAxis stroke="#979797" fontSize={12} />
                      <Tooltip />
                      <Bar dataKey="clicks" fill="#3a84ec" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <div className="mb-3 text-sm font-semibold">Top clicked links</div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Destination</TableHead>
                      <TableHead className="text-right">Clicks</TableHead>
                      <TableHead className="text-right">Unique</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {clickedLinks.map((l) => (
                      <TableRow key={l.url}>
                        <TableCell className="max-w-[280px] truncate text-primary">{l.url}</TableCell>
                        <TableCell className="text-right tabular-nums">{l.clicks}</TableCell>
                        <TableCell className="text-right tabular-nums">{l.unique}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="bounces" className="mt-3">
          <Card>
            <CardContent className="space-y-4 p-5">
              <div className="text-sm font-semibold">Bounce breakdown</div>
              {bounceMix.map((b) => {
                const pct = bounced ? Math.round((b.count / bounced) * 100) : 0;
                return (
                  <div key={b.type} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium">{b.type}</span>
                      <span className="text-muted-foreground">{b.count.toLocaleString()} · {pct}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-muted">
                      <div className="h-2 rounded-full" style={{ width: `${pct}%`, background: b.color }} />
                    </div>
                  </div>
                );
              })}
              <div className="rounded-md border border-warning-content/30 bg-warning-bg p-3 text-xs text-warning-header">
                Hard-bounced addresses are automatically suppressed from future sends.
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="devices" className="mt-3">
          <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
            <Card>
              <CardContent className="p-5">
                <div className="mb-3 text-sm font-semibold">Device split</div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={devices} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2}>
                        {devices.map((d) => <Cell key={d.name} fill={d.color} />)}
                      </Pie>
                      <Legend />
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <div className="mb-3 text-sm font-semibold">Top mail clients</div>
                <div className="space-y-3">
                  {[
                    { name: "Gmail", pct: 54 },
                    { name: "Apple Mail", pct: 26 },
                    { name: "Outlook", pct: 12 },
                    { name: "Yahoo Mail", pct: 5 },
                    { name: "Other", pct: 3 },
                  ].map((c) => (
                    <div key={c.name} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium">{c.name}</span>
                        <span className="text-muted-foreground">{c.pct}%</span>
                      </div>
                      <Progress value={c.pct} className="h-1.5" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="events" className="mt-3">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead>Contact</TableHead>
                    <TableHead>Event</TableHead>
                    <TableHead>Detail</TableHead>
                    <TableHead className="text-right">When</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {deliveryEvents.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell>
                        <div className="font-medium">{e.contact}</div>
                        <div className="text-xs text-muted-foreground">{e.email}</div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`rounded-full capitalize ${eventTypeStyles[e.type]}`}>
                          {e.type}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{e.meta ?? "—"}</TableCell>
                      <TableCell className="text-right text-xs text-muted-foreground">
                        {new Date(e.at).toLocaleString()}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}

function BigMetric({
  label, value, rate, tone, icon,
}: { label: string; value: string; rate: string; tone: "success" | "primary" | "prediction" | "error" | "warning"; icon: React.ReactNode }) {
  const tones: Record<string, string> = {
    success: "text-success-header bg-success-bg",
    primary: "text-primary-hover bg-primary-light",
    prediction: "text-prediction-header bg-prediction-bg",
    error: "text-error-header bg-error-bg",
    warning: "text-warning-header bg-warning-bg",
  };
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className={`inline-flex h-8 w-8 items-center justify-center rounded-md ${tones[tone]}`}>{icon}</div>
          <span className="text-xs text-muted-foreground">{rate}</span>
        </div>
        <div className="mt-2 text-2xl font-semibold tabular-nums">{value}</div>
        <div className="text-xs text-muted-foreground">{label}</div>
      </CardContent>
    </Card>
  );
}

function buildCsv(
  campaign: { id: string; name: string; audience: string; recipients: number },
  m: { delivered: number; opened: number; clicked: number; bounced: number; unsub: number },
) {
  const rows = [
    ["metric", "value"],
    ["campaign_id", campaign.id],
    ["campaign_name", campaign.name],
    ["audience", campaign.audience],
    ["recipients", String(campaign.recipients)],
    ["delivered", String(m.delivered)],
    ["opened", String(m.opened)],
    ["clicked", String(m.clicked)],
    ["bounced", String(m.bounced)],
    ["unsubscribed", String(m.unsub)],
  ];
  return rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
}