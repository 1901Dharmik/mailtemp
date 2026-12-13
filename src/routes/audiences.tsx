import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { format } from "date-fns";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  MoreHorizontal,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/app-shell";
import { AddContactDialog } from "@/components/audiences/add-contact-dialog";
import {
  ImportContactsDialog,
  downloadFile,
} from "@/components/audiences/import-contacts-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toCsv } from "@/lib/contact-import";
import {
  audienceSize,
  removeContacts,
  useContacts,
  type Contact,
} from "@/lib/contacts-store";
import { audiences } from "@/lib/mock-data";

export const Route = createFileRoute("/audiences")({
  head: () => ({
    meta: [
      { title: "Audiences · Sajivan Mail" },
      {
        name: "description",
        content:
          "Add contacts one by one or import a CSV, and group them into audiences for targeted email campaigns.",
      },
      { property: "og:title", content: "Audiences · Sajivan Mail" },
      {
        property: "og:description",
        content:
          "Add contacts one by one or import a CSV, and group them into audiences for targeted email campaigns.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AudiencesPage,
});

const PAGE_SIZE = 10;
const num = (n: number) => n.toLocaleString("en-US");

const SOURCE_LABEL: Record<Contact["source"], string> = {
  sample: "Sample",
  manual: "Added manually",
  import: "CSV import",
};

function AudiencesPage() {
  const contacts = useContacts();
  const [tab, setTab] = useState("contacts");
  const [query, setQuery] = useState("");
  const [audience, setAudience] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [addOpen, setAddOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  const total = audiences.reduce((sum, a) => sum + audienceSize(a, contacts), 0);
  const subscribed = contacts.filter((c) => c.status === "subscribed").length;
  const addedByYou = contacts.filter((c) => c.source !== "sample").length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return contacts.filter(
      (c) =>
        (audience === "all" || c.audiences.includes(audience)) &&
        (status === "all" || c.status === status) &&
        (q === "" ||
          c.email.includes(q) ||
          `${c.firstName} ${c.lastName}`.toLowerCase().includes(q) ||
          c.city.toLowerCase().includes(q) ||
          c.tags.some((t) => t.toLowerCase().includes(q))),
    );
  }, [contacts, query, audience, status]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const visible = filtered.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);
  const picked = contacts.filter((c) => selected.has(c.id));
  const allVisiblePicked = visible.length > 0 && visible.every((c) => selected.has(c.id));
  const filtering = query !== "" || audience !== "all" || status !== "all";
  const defaultAudience = audience === "all" ? undefined : audience;

  function toggle(id: string, on: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function toggleVisible(on: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      for (const c of visible) {
        if (on) next.add(c.id);
        else next.delete(c.id);
      }
      return next;
    });
  }

  function remove(ids: string[]) {
    removeContacts(ids);
    setSelected((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.delete(id));
      return next;
    });
    toast.success(`${ids.length} contact${ids.length === 1 ? "" : "s"} removed`);
  }

  function exportCsv(list: Contact[]) {
    downloadFile(
      "contacts.csv",
      toCsv([
        ["email", "first_name", "last_name", "phone", "city", "tags", "audiences", "status"],
        ...list.map((c) => [
          c.email,
          c.firstName,
          c.lastName,
          c.phone,
          c.city,
          c.tags.join(";"),
          c.audiences.join(";"),
          c.status,
        ]),
      ]),
    );
  }

  const stats = [
    { label: "Total contacts", value: num(total), hint: "Across all audiences" },
    {
      label: "Subscribed",
      value: contacts.length ? `${Math.round((subscribed / contacts.length) * 100)}%` : "—",
      hint: "Of contacts listed below",
    },
    { label: "Added by you", value: num(addedByYou), hint: "Manual + CSV imports" },
    { label: "Audiences", value: String(audiences.length), hint: "Ready to target" },
  ];

  return (
    <AppShell>
      <PageHeader
        title="Audiences"
        description="Everyone you can email, and the groups you send to."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              disabled={contacts.length === 0}
              onClick={() => exportCsv(filtered)}
            >
              <Download className="h-4 w-4" /> Export
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" className="gap-2">
                  <UserPlus className="h-4 w-4" /> Add contacts
                  <ChevronDown className="h-4 w-4 opacity-80" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuItem className="items-start gap-3 py-2.5" onSelect={() => setAddOpen(true)}>
                  <UserPlus className="mt-0.5 h-4 w-4 text-primary" />
                  <div>
                    <div className="font-medium">Add a single contact</div>
                    <div className="text-xs text-neutral-content">Type in one person's details</div>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="items-start gap-3 py-2.5"
                  onSelect={() => setImportOpen(true)}
                >
                  <FileSpreadsheet className="mt-0.5 h-4 w-4 text-primary" />
                  <div>
                    <div className="font-medium">Import from CSV</div>
                    <div className="text-xs text-neutral-content">Upload many contacts at once</div>
                  </div>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        }
      />

      <div className="mb-6 grid grid-cols-2 overflow-hidden rounded-xl border border-border bg-card lg:grid-cols-4">
        {stats.map((s, i) => (
          <div
            key={s.label}
            className={
              "p-5 " +
              (i % 2 === 1 ? "border-l border-border " : "") +
              (i >= 2 ? "border-t border-border lg:border-t-0 " : "") +
              (i === 2 ? "lg:border-l" : "")
            }
          >
            <div className="text-xs font-medium text-neutral-content">{s.label}</div>
            <div className="mt-1.5 text-2xl font-semibold tabular-nums">{s.value}</div>
            <div className="mt-0.5 text-xs text-muted-foreground">{s.hint}</div>
          </div>
        ))}
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="contacts">Contacts</TabsTrigger>
          <TabsTrigger value="segments">Audiences</TabsTrigger>
        </TabsList>

        <TabsContent value="contacts" className="mt-4">
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
              <div className="relative min-w-48 flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(0);
                  }}
                  placeholder="Search by name, email, city or tag"
                  className="h-9 pl-9"
                />
              </div>
              <Select
                value={audience}
                onValueChange={(v) => {
                  setAudience(v);
                  setPage(0);
                }}
              >
                <SelectTrigger className="h-9 w-44">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All audiences</SelectItem>
                  {audiences.map((a) => (
                    <SelectItem key={a.id} value={a.name}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={status}
                onValueChange={(v) => {
                  setStatus(v);
                  setPage(0);
                }}
              >
                <SelectTrigger className="h-9 w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Any status</SelectItem>
                  <SelectItem value="subscribed">Subscribed</SelectItem>
                  <SelectItem value="unsubscribed">Unsubscribed</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {picked.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2 border-b border-primary-stroke bg-primary-light px-4 py-2 text-sm">
                <span className="font-medium">{picked.length} selected</span>
                <Button variant="ghost" size="sm" className="h-7 gap-1.5" onClick={() => exportCsv(picked)}>
                  <Download className="h-3.5 w-3.5" /> Export
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1.5 text-error-header hover:text-error-header"
                  onClick={() => remove(picked.map((c) => c.id))}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="ml-auto h-7"
                  onClick={() => setSelected(new Set())}
                >
                  Clear
                </Button>
              </div>
            ) : null}

            {visible.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-16 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-light text-primary">
                  <Users className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-semibold">
                  {filtering ? "No contacts match your filters" : "No contacts yet"}
                </h3>
                <p className="mt-1 max-w-sm text-sm text-neutral-content">
                  {filtering
                    ? "Try a different search, or clear the filters to see everyone."
                    : "Add your first contact by hand, or bring your whole list in with a CSV file."}
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {filtering ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setQuery("");
                        setAudience("all");
                        setStatus("all");
                      }}
                    >
                      Clear filters
                    </Button>
                  ) : (
                    <>
                      <Button size="sm" className="gap-2" onClick={() => setImportOpen(true)}>
                        <FileSpreadsheet className="h-4 w-4" /> Import from CSV
                      </Button>
                      <Button variant="outline" size="sm" className="gap-2" onClick={() => setAddOpen(true)}>
                        <UserPlus className="h-4 w-4" /> Add a contact
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-secondary hover:bg-secondary">
                      <TableHead className="w-10 pl-4">
                        <Checkbox
                          aria-label="Select all on this page"
                          checked={allVisiblePicked}
                          onCheckedChange={(v) => toggleVisible(v === true)}
                        />
                      </TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Audience</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="hidden xl:table-cell">City</TableHead>
                      <TableHead className="hidden xl:table-cell">Source</TableHead>
                      <TableHead className="hidden lg:table-cell">Added</TableHead>
                      <TableHead className="w-10" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visible.map((c) => {
                      const name = [c.firstName, c.lastName].filter(Boolean).join(" ");
                      const initials =
                        ((c.firstName[0] ?? "") + (c.lastName[0] ?? "")).toUpperCase() ||
                        c.email.slice(0, 2).toUpperCase();
                      return (
                        <TableRow key={c.id} data-state={selected.has(c.id) ? "selected" : undefined}>
                          <TableCell className="pl-4">
                            <Checkbox
                              aria-label={`Select ${c.email}`}
                              checked={selected.has(c.id)}
                              onCheckedChange={(v) => toggle(c.id, v === true)}
                            />
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Avatar className="h-8 w-8">
                                <AvatarFallback className="bg-primary-light text-xs font-medium text-primary-hover">
                                  {initials}
                                </AvatarFallback>
                              </Avatar>
                              <div className="min-w-0">
                                <div className="truncate font-medium">{name || c.email}</div>
                                {name ? (
                                  <div className="truncate text-xs text-neutral-content">{c.email}</div>
                                ) : null}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {c.audiences.map((a) => (
                                <Badge key={a} variant="secondary" className="whitespace-nowrap font-medium">
                                  {a}
                                </Badge>
                              ))}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={
                                c.status === "subscribed"
                                  ? "border-success-content/30 bg-success-bg font-medium text-success-header"
                                  : "border-border bg-muted font-medium text-neutral-content"
                              }
                            >
                              {c.status === "subscribed" ? "Subscribed" : "Unsubscribed"}
                            </Badge>
                          </TableCell>
                          <TableCell className="hidden text-neutral-content xl:table-cell">
                            {c.city || "—"}
                          </TableCell>
                          <TableCell className="hidden whitespace-nowrap text-neutral-content xl:table-cell">
                            {SOURCE_LABEL[c.source]}
                          </TableCell>
                          <TableCell className="hidden whitespace-nowrap text-neutral-content lg:table-cell">
                            {format(new Date(c.addedAt), "d MMM yyyy")}
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Contact actions">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onSelect={() => {
                                    void navigator.clipboard?.writeText(c.email);
                                    toast.success("Email copied");
                                  }}
                                >
                                  Copy email
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  className="text-error-header focus:text-error-header"
                                  onSelect={() => remove([c.id])}
                                >
                                  Remove contact
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}

            {filtered.length > 0 ? (
              <div className="flex items-center justify-between border-t border-border px-4 py-3 text-sm text-neutral-content">
                <span>
                  {current * PAGE_SIZE + 1}–{current * PAGE_SIZE + visible.length} of{" "}
                  {num(filtered.length)}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    aria-label="Previous page"
                    disabled={current === 0}
                    onClick={() => setPage(current - 1)}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    aria-label="Next page"
                    disabled={current >= pages - 1}
                    onClick={() => setPage(current + 1)}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ) : null}
          </Card>
        </TabsContent>

        <TabsContent value="segments" className="mt-4">
          <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {audiences.map((a) => (
              <Card key={a.id} className="transition-shadow hover:shadow-md">
                <CardContent className="p-5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-light text-primary">
                      <Users className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate font-semibold">{a.name}</div>
                      <div className="text-xs text-neutral-content">{a.description}</div>
                    </div>
                  </div>
                  <div className="mt-5 flex items-end justify-between">
                    <div>
                      <div className="text-2xl font-semibold tabular-nums">
                        {num(audienceSize(a, contacts))}
                      </div>
                      <div className="text-xs text-neutral-content">contacts</div>
                    </div>
                    <Badge
                      variant="outline"
                      className={
                        "gap-1 font-medium " +
                        (a.growth >= 0
                          ? "border-success-content/30 bg-success-bg text-success-header"
                          : "border-error-content/30 bg-error-bg text-error-header")
                      }
                    >
                      {a.growth >= 0 ? (
                        <TrendingUp className="h-3 w-3" />
                      ) : (
                        <TrendingDown className="h-3 w-3" />
                      )}
                      {a.growth >= 0 ? "+" : ""}
                      {a.growth}%
                    </Badge>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                    <span className="text-xs text-muted-foreground">Updated {a.updatedAt}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-primary"
                      onClick={() => {
                        setAudience(a.name);
                        setPage(0);
                        setTab("contacts");
                      }}
                    >
                      View contacts
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      <AddContactDialog open={addOpen} onOpenChange={setAddOpen} defaultAudience={defaultAudience} />
      <ImportContactsDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        defaultAudience={defaultAudience}
      />
    </AppShell>
  );
}
