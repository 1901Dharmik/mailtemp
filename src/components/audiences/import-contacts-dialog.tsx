import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileSpreadsheet,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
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
import {
  IMPORT_FIELDS,
  MAX_FILE_BYTES,
  MAX_IMPORT_ROWS,
  autoMapColumns,
  parseCsv,
  toCsv,
  validateImport,
  type ColumnTarget,
  type ImportRow,
  type ParsedCsv,
} from "@/lib/contact-import";
import { audienceNames, importContacts, useContacts } from "@/lib/contacts-store";
import { cn } from "@/lib/utils";

const STEPS = ["Upload", "Match columns", "Review", "Done"] as const;
const PREVIEW_LIMIT = 50;

const SAMPLE_CSV = toCsv([
  ["email", "first_name", "last_name", "phone", "city", "tags"],
  ["neha@example.com", "Neha", "Joshi", "+91 98765 43210", "Pune", "vip"],
  ["arjun@example.com", "Arjun", "Rao", "", "Mysuru", "newsletter;wellness"],
]);

export function downloadFile(name: string, content: string, type = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

const ISSUE_LABEL: Record<ImportRow["status"], string> = {
  valid: "Ready",
  invalid: "Invalid",
  duplicate_in_file: "Duplicate in file",
  already_exists: "Already a contact",
};

export function ImportContactsDialog({
  open,
  onOpenChange,
  defaultAudience,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultAudience?: string | undefined;
}) {
  const contacts = useContacts();
  const fallback = audienceNames[0] ?? "";
  const inputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState(0);
  const [fileName, setFileName] = useState("");
  const [csv, setCsv] = useState<ParsedCsv | null>(null);
  const [mapping, setMapping] = useState<ColumnTarget[]>([]);
  const [uploadError, setUploadError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [audience, setAudience] = useState(defaultAudience ?? fallback);
  const [updateExisting, setUpdateExisting] = useState(false);
  const [consent, setConsent] = useState(false);
  const [frozen, setFrozen] = useState<ImportRow[] | null>(null);
  const [result, setResult] = useState({ added: 0, updated: 0, skipped: 0 });

  function reset() {
    setStep(0);
    setFileName("");
    setCsv(null);
    setMapping([]);
    setUploadError("");
    setUpdateExisting(false);
    setConsent(false);
    setFrozen(null);
  }

  useEffect(() => {
    if (open) {
      reset();
      setAudience(defaultAudience ?? fallback);
    }
  }, [open, defaultAudience, fallback]);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setUploadError("");
    if (!/\.(csv|txt)$/i.test(file.name)) {
      setUploadError("That file isn't a CSV. Export your sheet as .csv and try again.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setUploadError("This file is larger than 5 MB. Split it into smaller files.");
      return;
    }
    const parsed = parseCsv(await file.text());
    if (parsed.headers.length === 0) {
      setUploadError("This file is empty.");
      return;
    }
    if (parsed.rows.length === 0) {
      setUploadError("We found a header row but no contacts under it.");
      return;
    }
    if (parsed.rows.length > MAX_IMPORT_ROWS) {
      setUploadError(
        `This file has ${parsed.rows.length.toLocaleString("en-US")} rows. The limit is ${MAX_IMPORT_ROWS.toLocaleString("en-US")} per import.`,
      );
      return;
    }
    setFileName(file.name);
    setCsv(parsed);
    setMapping(autoMapColumns(parsed.headers));
    setStep(1);
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    void handleFile(e.dataTransfer.files[0]);
  }

  function setColumn(index: number, target: ColumnTarget) {
    setMapping((prev) =>
      prev.map((current, i) => {
        if (i === index) return target;
        // a field can only come from one column
        return target !== "skip" && current === target ? "skip" : current;
      }),
    );
  }

  const emailMapped = mapping.includes("email");

  const live = useMemo(
    () =>
      csv && step === 2
        ? validateImport(
            csv.rows,
            mapping,
            contacts.map((c) => c.email),
          )
        : [],
    [csv, mapping, contacts, step],
  );
  const rows = frozen ?? live;

  const groups = useMemo(() => {
    const ready: ImportRow[] = [];
    const duplicates: ImportRow[] = [];
    const invalid: ImportRow[] = [];
    for (const r of rows) {
      if (r.status === "valid") ready.push(r);
      else if (r.status === "invalid") invalid.push(r);
      else duplicates.push(r);
    }
    return { ready, duplicates, invalid };
  }, [rows]);

  const existingCount = groups.duplicates.filter((r) => r.status === "already_exists").length;
  const importable = groups.ready.length + (updateExisting ? existingCount : 0);
  const issues = [...groups.duplicates, ...groups.invalid];

  function runImport() {
    const outcome = importContacts(rows, { audience, updateExisting });
    setFrozen(rows);
    setResult({ ...outcome, skipped: rows.length - outcome.added - outcome.updated });
    setStep(3);
    toast.success(`${outcome.added + outcome.updated} contacts saved to ${audience}`);
  }

  function downloadIssues() {
    downloadFile(
      "import-issues.csv",
      toCsv([
        ["row", "email", "issue", "details"],
        ...issues
          .sort((a, b) => a.line - b.line)
          .map((r) => [String(r.line), r.values.email, ISSUE_LABEL[r.status], r.errors.join("; ")]),
      ]),
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-3xl">
        <DialogHeader className="border-b border-border px-6 pb-4 pt-6">
          <DialogTitle>Import contacts from a CSV file</DialogTitle>
          <DialogDescription>
            Nothing is saved until you review the results and confirm.
          </DialogDescription>
          <ol className="flex items-center gap-2 pt-3">
            {STEPS.map((label, i) => (
              <li key={label} className="flex items-center gap-2">
                <span
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-full border text-xs font-semibold",
                    i < step && "border-primary bg-primary text-primary-foreground",
                    i === step && "border-primary bg-primary-light text-primary",
                    i > step && "border-border text-muted-foreground",
                  )}
                >
                  {i < step ? <Check className="h-3.5 w-3.5" /> : i + 1}
                </span>
                <span
                  className={cn(
                    "hidden text-sm sm:inline",
                    i === step ? "font-medium text-foreground" : "text-neutral-content",
                  )}
                >
                  {label}
                </span>
                {i < STEPS.length - 1 ? <span className="h-px w-4 bg-border sm:w-8" /> : null}
              </li>
            ))}
          </ol>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          {step === 0 ? (
            <div className="space-y-4">
              <div
                role="button"
                tabIndex={0}
                onClick={() => inputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                className={cn(
                  "flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors",
                  dragging
                    ? "border-primary bg-primary-light"
                    : "border-border bg-secondary hover:border-primary-mild",
                )}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-light text-primary">
                  <UploadCloud className="h-6 w-6" />
                </div>
                <p className="mt-4 text-sm font-medium">Drag your CSV here, or click to browse</p>
                <p className="mt-1 text-xs text-neutral-content">
                  .csv up to 5 MB · {MAX_IMPORT_ROWS.toLocaleString("en-US")} contacts per import
                </p>
                <input
                  ref={inputRef}
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={(e) => {
                    void handleFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </div>

              {uploadError ? (
                <div className="flex items-start gap-2 rounded-lg border border-error-content/30 bg-error-bg p-3 text-sm text-error-header">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {uploadError}
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-4">
                <div className="flex items-center gap-3">
                  <FileSpreadsheet className="h-5 w-5 text-neutral-content" />
                  <div>
                    <p className="text-sm font-medium">Not sure about the format?</p>
                    <p className="text-xs text-neutral-content">
                      One contact per row, with an email column. Other columns are optional.
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  onClick={() => downloadFile("contacts-sample.csv", SAMPLE_CSV)}
                >
                  <Download className="h-4 w-4" /> Sample file
                </Button>
              </div>
            </div>
          ) : null}

          {step === 1 && csv ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-secondary px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <FileSpreadsheet className="h-5 w-5 shrink-0 text-primary" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{fileName}</p>
                    <p className="text-xs text-neutral-content">
                      {csv.rows.length.toLocaleString("en-US")} rows · {csv.headers.length} columns
                    </p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" className="gap-1" onClick={reset}>
                  <X className="h-4 w-4" /> Remove
                </Button>
              </div>

              <div className="overflow-x-auto rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-secondary hover:bg-secondary">
                      <TableHead>Column in your file</TableHead>
                      <TableHead>Example</TableHead>
                      <TableHead className="w-48">Save as</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {csv.headers.map((header, i) => {
                      const sample = csv.rows.find((r) => r.cells[i])?.cells[i] ?? "—";
                      const target = mapping[i] ?? "skip";
                      return (
                        <TableRow key={`${header}-${i}`}>
                          <TableCell className="font-medium">{header}</TableCell>
                          <TableCell className="max-w-40 truncate text-neutral-content">
                            {sample}
                          </TableCell>
                          <TableCell>
                            <Select
                              value={target}
                              onValueChange={(v) => setColumn(i, v as ColumnTarget)}
                            >
                              <SelectTrigger
                                className={cn("h-9", target === "skip" && "text-muted-foreground")}
                              >
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="skip">Don't import</SelectItem>
                                {IMPORT_FIELDS.map((f) => (
                                  <SelectItem key={f.key} value={f.key}>
                                    {f.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {!emailMapped ? (
                <div className="flex items-start gap-2 rounded-lg border border-warning-content/30 bg-warning-bg p-3 text-sm text-warning-header">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  Choose which column holds the email address to continue.
                </div>
              ) : null}

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Add contacts to</Label>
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
                <div className="space-y-2">
                  <Label>If a contact already exists</Label>
                  <RadioGroup
                    value={updateExisting ? "update" : "skip"}
                    onValueChange={(v) => setUpdateExisting(v === "update")}
                    className="gap-2"
                  >
                    <label className="flex items-center gap-2 text-sm">
                      <RadioGroupItem value="skip" /> Skip it
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                      <RadioGroupItem value="update" /> Update it with the file's details
                    </label>
                  </RadioGroup>
                </div>
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-3">
                <SummaryTile
                  tone="success"
                  icon={<CheckCircle2 className="h-4 w-4" />}
                  label={updateExisting && existingCount ? "Ready to add" : "Ready to import"}
                  value={groups.ready.length}
                />
                <SummaryTile
                  tone="warning"
                  icon={<Copy className="h-4 w-4" />}
                  label={updateExisting ? "Duplicates (existing updated)" : "Duplicates skipped"}
                  value={groups.duplicates.length}
                />
                <SummaryTile
                  tone="error"
                  icon={<AlertCircle className="h-4 w-4" />}
                  label="Invalid, skipped"
                  value={groups.invalid.length}
                />
              </div>

              <Tabs defaultValue={groups.ready.length ? "ready" : "duplicates"}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <TabsList>
                    <TabsTrigger value="ready">Ready · {groups.ready.length}</TabsTrigger>
                    <TabsTrigger value="duplicates">
                      Duplicates · {groups.duplicates.length}
                    </TabsTrigger>
                    <TabsTrigger value="invalid">Invalid · {groups.invalid.length}</TabsTrigger>
                  </TabsList>
                  {issues.length ? (
                    <Button variant="ghost" size="sm" className="gap-2" onClick={downloadIssues}>
                      <Download className="h-4 w-4" /> Download issues
                    </Button>
                  ) : null}
                </div>
                <TabsContent value="ready">
                  <PreviewTable rows={groups.ready} empty="No rows are ready to import." />
                </TabsContent>
                <TabsContent value="duplicates">
                  <PreviewTable rows={groups.duplicates} showIssue empty="No duplicates found." />
                </TabsContent>
                <TabsContent value="invalid">
                  <PreviewTable rows={groups.invalid} showIssue empty="Every row passed the checks." />
                </TabsContent>
              </Tabs>

              <label className="flex items-start gap-3 rounded-lg border border-border bg-secondary p-3 text-sm">
                <Checkbox
                  checked={consent}
                  onCheckedChange={(v) => setConsent(v === true)}
                  className="mt-0.5"
                />
                <span>
                  These people gave permission to receive marketing emails from us.
                  <span className="block text-xs text-neutral-content">
                    They'll be added to <strong>{audience}</strong> as subscribed.
                  </span>
                </span>
              </label>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="flex flex-col items-center py-8 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-success-bg text-success-content">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-lg font-semibold">Import complete</h3>
              <p className="mt-1 text-sm text-neutral-content">
                Your contacts are now in <strong>{audience}</strong>.
              </p>
              <dl className="mt-6 grid w-full max-w-md grid-cols-3 divide-x divide-border rounded-lg border border-border">
                {[
                  ["Added", result.added],
                  ["Updated", result.updated],
                  ["Skipped", result.skipped],
                ].map(([label, value]) => (
                  <div key={label} className="p-4">
                    <dd className="text-2xl font-bold tabular-nums">{value}</dd>
                    <dt className="text-xs text-neutral-content">{label}</dt>
                  </div>
                ))}
              </dl>
              {issues.length && result.skipped ? (
                <Button variant="link" size="sm" className="mt-3 gap-2" onClick={downloadIssues}>
                  <Download className="h-4 w-4" /> Download skipped rows
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border px-6 py-4">
          {step === 0 ? (
            <>
              <span />
              <Button variant="ghost" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
            </>
          ) : null}
          {step === 1 ? (
            <>
              <Button variant="ghost" className="gap-1" onClick={reset}>
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
              <Button className="gap-1" disabled={!emailMapped} onClick={() => setStep(2)}>
                Check contacts <ArrowRight className="h-4 w-4" />
              </Button>
            </>
          ) : null}
          {step === 2 ? (
            <>
              <Button variant="ghost" className="gap-1" onClick={() => setStep(1)}>
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
              <Button disabled={!consent || importable === 0} onClick={runImport}>
                {importable === 0
                  ? "Nothing to import"
                  : `Import ${importable.toLocaleString("en-US")} contact${importable === 1 ? "" : "s"}`}
              </Button>
            </>
          ) : null}
          {step === 3 ? (
            <>
              <Button variant="ghost" onClick={reset}>
                Import another file
              </Button>
              <Button onClick={() => onOpenChange(false)}>Done</Button>
            </>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function SummaryTile({
  tone,
  icon,
  label,
  value,
}: {
  tone: "success" | "warning" | "error";
  icon: React.ReactNode;
  label: string;
  value: number;
}) {
  const tones = {
    success: "border-success-content/30 bg-success-bg text-success-header",
    warning: "border-warning-content/30 bg-warning-bg text-warning-header",
    error: "border-error-content/30 bg-error-bg text-error-header",
  };
  return (
    <div className={cn("rounded-lg border p-4", tones[tone])}>
      <div className="flex items-center gap-2 text-xs font-medium">
        {icon}
        {label}
      </div>
      <div className="mt-1 text-2xl font-bold tabular-nums text-foreground">
        {value.toLocaleString("en-US")}
      </div>
    </div>
  );
}

function PreviewTable({
  rows,
  showIssue,
  empty,
}: {
  rows: ImportRow[];
  showIssue?: boolean;
  empty: string;
}) {
  if (rows.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border py-10 text-center text-sm text-neutral-content">
        {empty}
      </div>
    );
  }
  return (
    <div>
      <div className="max-h-64 overflow-auto rounded-lg border border-border">
        <Table>
          <TableHeader>
            <TableRow className="bg-secondary hover:bg-secondary">
              <TableHead className="w-14">Row</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Name</TableHead>
              {showIssue ? <TableHead>Issue</TableHead> : <TableHead>City</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.slice(0, PREVIEW_LIMIT).map((r) => (
              <TableRow key={r.line}>
                <TableCell className="tabular-nums text-neutral-content">{r.line}</TableCell>
                <TableCell className="max-w-52 truncate font-medium">
                  {r.values.email || <span className="text-muted-foreground">(empty)</span>}
                </TableCell>
                <TableCell className="max-w-40 truncate">
                  {[r.values.firstName, r.values.lastName].filter(Boolean).join(" ") || "—"}
                </TableCell>
                {showIssue ? (
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={
                        r.status === "invalid"
                          ? "border-error-content/30 bg-error-bg font-medium text-error-header"
                          : "border-warning-content/30 bg-warning-bg font-medium text-warning-header"
                      }
                    >
                      {ISSUE_LABEL[r.status]}
                    </Badge>
                    <div className="mt-1 text-xs text-neutral-content">{r.errors.join(" · ")}</div>
                  </TableCell>
                ) : (
                  <TableCell>{r.values.city || "—"}</TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {rows.length > PREVIEW_LIMIT ? (
        <p className="mt-2 text-xs text-neutral-content">
          Showing the first {PREVIEW_LIMIT} of {rows.length.toLocaleString("en-US")} rows.
        </p>
      ) : null}
    </div>
  );
}
