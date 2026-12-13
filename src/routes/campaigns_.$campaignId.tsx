import { createFileRoute, Link, useParams, notFound } from "@tanstack/react-router";
import {
  ArrowLeft, Send, Calendar as CalendarIcon, Pause, Play, Copy, Trash2,
  MailCheck, MailOpen, MousePointerClick, AlertTriangle, UserMinus, Clock,
  CheckCircle2, Circle,
} from "lucide-react";
import { AppShell, PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  getCampaign, statusStyles, deliveryEvents, eventTypeStyles,
  type CampaignStatus,
} from "@/lib/mock-data";

export const Route = createFileRoute("/campaigns_/$campaignId")({
  loader: ({ params }) => {
    const campaign = getCampaign(params.campaignId);
    if (!campaign) throw notFound();
    return { campaign };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.campaign.name ?? "Campaign"} · Sajivan Mail` },
      { name: "description", content: "Campaign delivery status, engagement and event stream." },
      { property: "og:title", content: `${loaderData?.campaign.name ?? "Campaign"} · Sajivan Mail` },
      { property: "og:description", content: "Campaign delivery status, engagement and event stream." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: ({ error }) => <div className="p-8 text-sm text-destructive">{error instanceof Error ? error.message : String(error)}</div>,
  notFoundComponent: () => (
    <AppShell><div className="p-6 text-sm text-muted-foreground">Campaign not found.</div></AppShell>
  ),
  component: CampaignDetailPage,
});

function CampaignDetailPage() {
  const { campaignId } = useParams({ from: "/campaigns_/$campaignId" });
  const { campaign } = Route.useLoaderData();

  const delivered = Math.round(campaign.recipients * 0.982);
  const opened = Math.round(delivered * (campaign.openRate / 100 || 0.42));
  const clicked = Math.round(delivered * (campaign.clickRate / 100 || 0.09));
  const bounced = campaign.recipients - delivered;
  const unsub = Math.round(delivered * 0.003);
  const sendProgress =
    campaign.status === "sent" ? 100 :
    campaign.status === "sending" ? 62 :
    campaign.status === "scheduled" ? 0 : 0;

  const s = campaign.status;
  const steps: Array<{ key: string; label: string; done: boolean; current?: boolean }> = [
    { key: "draft", label: "Draft created", done: true },
    { key: "review", label: "Reviewed & approved", done: s !== "draft" },
    { key: "scheduled", label: "Scheduled", done: s === "scheduled" || s === "sending" || s === "sent" },
    { key: "sending", label: "Sending", done: s === "sending" || s === "sent", current: s === "sending" },
    { key: "delivered", label: "Delivered", done: s === "sent" },
  ];

  return (
    <AppShell>
      <div className="pb-4">
        <Button asChild variant="ghost" size="sm" className="mb-3 gap-1">
          <Link to="/campaigns"><ArrowLeft className="h-4 w-4" /> All campaigns</Link>
        </Button>
        <PageHeader
          title={campaign.name}
          description={campaign.subject}
          actions={
            <>
              <Badge variant="outline" className={`rounded-full capitalize ${statusStyles[campaign.status as CampaignStatus]}`}>
                {campaign.status}
              </Badge>
              <Button variant="outline" size="sm" className="gap-2"><Copy className="h-4 w-4" /> Duplicate</Button>
              {campaign.status === "draft" && (
                <>
                  <Button variant="outline" size="sm" className="gap-2"><CalendarIcon className="h-4 w-4" /> Schedule</Button>
                  <Button size="sm" className="gap-2"><Send className="h-4 w-4" /> Send now</Button>
                </>
              )}
              {campaign.status === "scheduled" && (
                <Button variant="outline" size="sm" className="gap-2"><Pause className="h-4 w-4" /> Pause</Button>
              )}
              {campaign.status === "sending" && (
                <Button variant="outline" size="sm" className="gap-2"><Pause className="h-4 w-4" /> Pause send</Button>
              )}
              {campaign.status === "paused" && (
                <Button size="sm" className="gap-2"><Play className="h-4 w-4" /> Resume</Button>
              )}
              <Button asChild size="sm" variant="outline" className="gap-2">
                <Link to="/analytics/$campaignId" params={{ campaignId }}>View analytics</Link>
              </Button>
            </>
          }
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          {/* Send workflow progress */}
          <Card>
            <CardContent className="space-y-4 p-5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold">Send workflow</div>
                  <p className="text-xs text-muted-foreground">
                    Track this campaign from draft through delivery.
                  </p>
                </div>
                <div className="text-right text-xs text-muted-foreground">
                  {campaign.status === "sending"
                    ? `${Math.round(sendProgress)}% sent · ETA 4m`
                    : campaign.status === "scheduled"
                      ? `Scheduled for ${campaign.sentAt ? new Date(campaign.sentAt).toLocaleString() : "—"}`
                      : campaign.status === "sent"
                        ? `Completed ${campaign.sentAt ? new Date(campaign.sentAt).toLocaleString() : ""}`
                        : "Not started"}
                </div>
              </div>
              <Progress value={sendProgress} className="h-1.5" />
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {steps.map((s) => (
                  <div
                    key={s.key}
                    className={
                      "rounded-md border p-3 text-xs " +
                      (s.current
                        ? "border-primary-stroke bg-primary-light"
                        : s.done
                          ? "border-success-content/30 bg-success-bg"
                          : "border-border bg-muted/40")
                    }
                  >
                    <div className="flex items-center gap-1.5">
                      {s.done ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-success-header" />
                      ) : s.current ? (
                        <Clock className="h-3.5 w-3.5 text-primary-brand" />
                      ) : (
                        <Circle className="h-3.5 w-3.5 text-muted-foreground" />
                      )}
                      <span className="font-medium">{s.label}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Engagement summary */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <Metric icon={<MailCheck className="h-4 w-4" />} label="Delivered" value={delivered.toLocaleString()} tone="success" />
            <Metric icon={<MailOpen className="h-4 w-4" />} label="Opens" value={opened.toLocaleString()} tone="primary" />
            <Metric icon={<MousePointerClick className="h-4 w-4" />} label="Clicks" value={clicked.toLocaleString()} tone="prediction" />
            <Metric icon={<AlertTriangle className="h-4 w-4" />} label="Bounces" value={bounced.toLocaleString()} tone="error" />
            <Metric icon={<UserMinus className="h-4 w-4" />} label="Unsubs" value={unsub.toLocaleString()} tone="warning" />
          </div>

          {/* Event stream */}
          <Card>
            <CardContent className="p-0">
              <div className="flex items-center justify-between border-b border-border p-4">
                <div>
                  <div className="text-sm font-semibold">Delivery event stream</div>
                  <p className="text-xs text-muted-foreground">Live per-recipient events for this campaign.</p>
                </div>
                <Tabs defaultValue="all">
                  <TabsList className="h-8">
                    <TabsTrigger value="all" className="h-6 px-3 text-xs">All</TabsTrigger>
                    <TabsTrigger value="opens" className="h-6 px-3 text-xs">Opens</TabsTrigger>
                    <TabsTrigger value="clicks" className="h-6 px-3 text-xs">Clicks</TabsTrigger>
                    <TabsTrigger value="issues" className="h-6 px-3 text-xs">Issues</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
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
                        {new Date(e.at).toLocaleTimeString()}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardContent className="space-y-3 p-4 text-sm">
              <div className="text-sm font-semibold">Details</div>
              <Row label="Audience" value={campaign.audience} />
              <Row label="Recipients" value={campaign.recipients.toLocaleString()} />
              <Row label="From" value="Sajivan <hello@mail.sajivan.com>" />
              <Row label="Reply-to" value="care@sajivan.com" />
              <Separator />
              <Row label="Created" value={new Date(campaign.updatedAt).toLocaleDateString()} />
              <Row label={campaign.status === "sent" ? "Sent" : "Scheduled"} value={campaign.sentAt ? new Date(campaign.sentAt).toLocaleString() : "—"} />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-2 p-4 text-sm">
              <div className="text-sm font-semibold">Danger zone</div>
              <p className="text-xs text-muted-foreground">Deleting a campaign removes its history and stats.</p>
              <Button variant="outline" size="sm" className="mt-2 w-full gap-2 border-error-content/40 text-error-content hover:bg-error-bg">
                <Trash2 className="h-4 w-4" /> Delete campaign
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-foreground">{value}</span>
    </div>
  );
}

function Metric({
  icon, label, value, tone,
}: { icon: React.ReactNode; label: string; value: string; tone: "success" | "primary" | "prediction" | "error" | "warning" }) {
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
        <div className={`inline-flex h-8 w-8 items-center justify-center rounded-md ${tones[tone]}`}>
          {icon}
        </div>
        <div className="mt-2 text-2xl font-semibold tabular-nums">{value}</div>
        <div className="text-xs text-muted-foreground">{label}</div>
      </CardContent>
    </Card>
  );
}