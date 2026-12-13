import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  ArrowLeft,
  ChevronDown,
  LayoutTemplate,
  Monitor,
  Play,
  Redo2,
  Smartphone,
  Undo2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  addField,
  blankForm,
  buildFormStarter,
  checkForm,
  componentName,
  createField,
  duplicateField,
  exportFormJson,
  FIELD_LABELS,
  FORM_STARTERS,
  formSteps,
  generateFormCode,
  importFormJson,
  installCommand,
  isMultiStep,
  moveField,
  removeField,
  richTextToPlain,
  setFieldLabel,
  toMultiStep,
  toSingleStep,
  updateField,
  updateSettings,
  type FieldType,
  type FormDoc,
  type FormIssue,
} from "@/lib/form-builder";
import { getSavedForm, newSavedFormId, saveForm } from "@/lib/forms-store";
import { cn } from "@/lib/utils";
import { Canvas, type FieldAction } from "./canvas";
import type { DragData, DropData } from "./dnd";
import {
  ChecksButton,
  CodePanel,
  copyText,
  downloadText,
  JsonPanel,
  StarterDialog,
} from "./extras";
import type { Device } from "./field-view";
import { FormPreview } from "./form-preview";
import { EmptyInspector, FieldInspector, FormInspector } from "./inspector";
import { FIELD_ICONS, Palette } from "./palette";

interface History {
  past: FormDoc[];
  present: FormDoc;
  future: FormDoc[];
}

const AUTOSAVE_DELAY = 2000;
const STARTER_PREFIX = "starter-";

function loadForm(formId: string): { name: string; doc: FormDoc; stored: boolean } {
  if (formId.startsWith(STARTER_PREFIX)) {
    const starter = FORM_STARTERS.find((s) => s.id === formId.slice(STARTER_PREFIX.length));
    if (starter) return { name: starter.name, doc: starter.build(), stored: false };
  }
  const saved = getSavedForm(formId);
  if (saved) return { name: saved.name, doc: saved.doc, stored: true };
  return { name: "Untitled form", doc: blankForm(), stored: false };
}

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  return !!el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));
}

export default function FormBuilder({ formId }: { formId: string }) {
  const navigate = useNavigate();
  const [initial] = useState(() => loadForm(formId));
  const [name, setName] = useState(initial.name);
  const [history, setHistory] = useState<History>({ past: [], present: initial.doc, future: [] });
  const historyRef = useRef(history);
  const lastEdit = useRef<{ key: string; at: number } | null>(null);
  const [dirty, setDirty] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [view, setView] = useState<"design" | "code" | "json">("design");
  const [leftPanel, setLeftPanel] = useState<"fields" | "layers">("fields");
  const [rightPanel, setRightPanel] = useState<"field" | "form">("form");
  const [device, setDevice] = useState<Device>("desktop");
  const [zoom, setZoom] = useState(100);
  const [drag, setDrag] = useState<DragData | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [toolbarSlot, setToolbarSlot] = useState<HTMLElement | null>(null);
  const [starterOpen, setStarterOpen] = useState(
    () => !initial.stored && initial.doc.fields.length === 0,
  );
  /** The id this form is stored under; a new form gets one at its first save. */
  const storedId = useRef(initial.stored ? formId : "");
  const autosaveWarned = useRef(false);

  const doc = history.present;

  const write = useCallback((next: History) => {
    historyRef.current = next;
    setHistory(next);
  }, []);

  /** Applies an edit. Edits sharing a `mergeKey` within a second count as one undo step. */
  const apply = useCallback(
    (fn: (doc: FormDoc) => FormDoc, mergeKey?: string) => {
      const h = historyRef.current;
      const next = fn(h.present);
      if (next === h.present) return;
      const now = Date.now();
      const merge =
        !!mergeKey && lastEdit.current?.key === mergeKey && now - lastEdit.current.at < 1000;
      lastEdit.current = mergeKey ? { key: mergeKey, at: now } : null;
      write({
        past: merge ? h.past : [...h.past.slice(-99), h.present],
        present: next,
        future: [],
      });
      setDirty(true);
    },
    [write],
  );

  const undo = useCallback(() => {
    const h = historyRef.current;
    const previous = h.past[h.past.length - 1];
    if (!previous) return;
    lastEdit.current = null;
    write({ past: h.past.slice(0, -1), present: previous, future: [h.present, ...h.future] });
    setDirty(true);
  }, [write]);

  const redo = useCallback(() => {
    const h = historyRef.current;
    const next = h.future[0];
    if (!next) return;
    lastEdit.current = null;
    write({ past: [...h.past, h.present], present: next, future: h.future.slice(1) });
    setDirty(true);
  }, [write]);

  const select = useCallback((id: string | null) => {
    setSelectedId(id);
    setRightPanel(id ? "field" : "form");
  }, []);

  const scrollTo = (id: string) =>
    requestAnimationFrame(() =>
      document
        .querySelector(`[data-node-id="${id}"]`)
        ?.scrollIntoView({ block: "nearest", behavior: "smooth" }),
    );

  const addByClick = (type: FieldType) => {
    const field = createField(type);
    const fields = historyRef.current.present.fields;
    const after = fields.findIndex((f) => f.id === selectedId);
    apply((d) => addField(d, field, after >= 0 ? after + 1 : undefined));
    setView("design");
    select(field.id);
    scrollTo(field.id);
  };

  const fieldAction = useCallback(
    (id: string, action: FieldAction) => {
      const current = historyRef.current.present;
      const index = current.fields.findIndex((f) => f.id === id);
      if (index < 0) return;
      if (action === "up") apply((d) => moveField(d, id, index - 1));
      else if (action === "down") apply((d) => moveField(d, id, index + 1));
      else if (action === "duplicate") {
        const copy = duplicateField(current, id);
        if (!copy) return;
        apply(() => copy.doc);
        select(copy.id);
      } else {
        apply((d) => removeField(d, id));
        select(null);
      }
    },
    [apply, select],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target)) return;
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();
      if (mod && key === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (mod && key === "y") {
        e.preventDefault();
        redo();
      } else if (mod && key === "d" && selectedId) {
        e.preventDefault();
        fieldAction(selectedId, "duplicate");
      } else if ((e.key === "Delete" || e.key === "Backspace") && selectedId) {
        e.preventDefault();
        fieldAction(selectedId, "remove");
      } else if (e.key === "Escape") {
        select(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fieldAction, redo, select, selectedId, undo]);

  // ----- drag and drop -----
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  const onDragStart = (e: DragStartEvent) =>
    setDrag((e.active.data.current as DragData | undefined) ?? null);
  const onDragEnd = (e: DragEndEvent) => {
    setDrag(null);
    const from = e.active.data.current as DragData | undefined;
    const to = e.over?.data.current as DropData | undefined;
    if (!from || !to) return;
    const fields = historyRef.current.present.fields;
    const index = to.kind === "end" ? fields.length : fields.findIndex((f) => f.id === to.id);
    if (index < 0) return;
    if (from.kind === "new") {
      const field = createField(from.type);
      apply((d) => addField(d, field, index));
      select(field.id);
    } else if (to.kind === "end" || to.id !== from.id) {
      apply((d) => moveField(d, from.id, index));
    }
  };

  // ----- save / export -----
  const code = useMemo(() => generateFormCode(doc, { name }), [doc, name]);
  const json = useMemo(() => exportFormJson(doc, { name: name.trim() }), [doc, name]);
  const install = useMemo(() => installCommand(doc), [doc]);
  const issues = useMemo(() => checkForm(doc), [doc]);
  const fileBase = (name.trim() || "form").replace(/[^\w-]+/g, "-").toLowerCase();

  const persist = (auto: boolean): boolean => {
    const trimmed = name.trim();
    if (!trimmed) {
      if (!auto) toast.error("Give the form a name before saving.");
      return false;
    }
    if (!storedId.current) storedId.current = newSavedFormId();
    const existing = getSavedForm(storedId.current);
    const ok = saveForm({
      id: storedId.current,
      name: trimmed,
      doc,
      updatedAt: new Date().toISOString(),
      ...(existing?.favorite ? { favorite: true } : {}),
    });
    if (!ok) {
      if (!auto || !autosaveWarned.current)
        toast.error("This browser has no room left to save the form.");
      autosaveWarned.current = true;
      return false;
    }
    setDirty(false);
    return true;
  };
  const persistRef = useRef(persist);
  persistRef.current = persist;

  // Autosave shortly after the last change.
  useEffect(() => {
    if (!dirty) return;
    const timer = setTimeout(() => persistRef.current(true), AUTOSAVE_DELAY);
    return () => clearTimeout(timer);
  }, [dirty, doc, name]);

  const save = () => {
    if (!persist(false)) return;
    toast.success("Form saved");
    if (storedId.current !== formId) {
      void navigate({
        to: "/forms/$formId/edit",
        params: { formId: storedId.current },
        replace: true,
      });
    }
  };

  const applyJson = (text: string): string | null => {
    const result = importFormJson(text);
    if (!result.ok) return result.error;
    apply(() => result.doc);
    if (result.name) setName(result.name);
    setDirty(true);
    select(null);
    toast.success("JSON applied to the form. Undo brings back what you had.");
    return null;
  };

  const goToIssue = (issue: FormIssue) => {
    setView("design");
    if (!issue.fieldId) {
      select(null);
      return;
    }
    select(issue.fieldId);
    scrollTo(issue.fieldId);
  };

  const selected = doc.fields.find((f) => f.id === selectedId);
  const frameWidth = device === "desktop" ? doc.settings.width : 375;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setDrag(null)}
    >
      <div className="flex h-screen bg-canvas text-foreground">
        <aside className="fg-panel flex w-60 shrink-0 flex-col border-r border-border bg-background">
          <div className="flex h-12 shrink-0 items-center gap-1 border-b border-border px-2">
            <Button asChild variant="ghost" size="icon" className="h-8 w-8 shrink-0">
              <Link to="/forms" aria-label="Back to forms" title="Back to forms">
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </Button>
            <Input
              aria-label="Form name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setDirty(true);
              }}
              className="fg-title min-w-0 flex-1"
            />
          </div>
          <Tabs
            value={leftPanel}
            onValueChange={(v) => setLeftPanel(v as typeof leftPanel)}
            className="flex min-h-0 flex-1 flex-col gap-0"
          >
            <div className="flex h-10 shrink-0 items-center justify-between border-b border-border px-2">
              <TabsList>
                <TabsTrigger value="fields">Fields</TabsTrigger>
                <TabsTrigger value="layers">Layers</TabsTrigger>
              </TabsList>
              <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap pr-1 text-[11px] text-muted-foreground">
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    dirty ? "bg-warning-content" : "bg-success-content",
                  )}
                />
                {dirty ? "Unsaved" : "Saved"}
              </span>
            </div>
            <TabsContent value="fields" className="mt-0 min-h-0 flex-1 overflow-y-auto">
              <Palette onAdd={addByClick} />
            </TabsContent>
            <TabsContent value="layers" className="mt-0 min-h-0 flex-1 overflow-y-auto">
              {doc.fields.length === 0 ? (
                <p className="px-3 py-4 text-xs text-muted-foreground">
                  Fields you add are listed here in order.
                </p>
              ) : (
                <ul className="p-1.5">
                  {doc.fields.map((field) => {
                    const Icon = FIELD_ICONS[field.type];
                    const title =
                      field.type === "richtext"
                        ? richTextToPlain(field.html) || "Empty text"
                        : field.type === "divider"
                          ? "Divider"
                          : field.label || "No label";
                    return (
                      <li key={field.id}>
                        <button
                          type="button"
                          aria-current={field.id === selectedId}
                          onClick={() => {
                            setView("design");
                            select(field.id);
                            scrollTo(field.id);
                          }}
                          className={cn(
                            "flex h-7 w-full items-center gap-2 rounded-[5px] px-2 text-left text-xs hover:bg-panel-field",
                            field.id === selectedId &&
                              "bg-primary-light text-primary-hover hover:bg-primary-light",
                          )}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                          <span className="min-w-0 flex-1 truncate">{title}</span>
                          {field.required ? <span className="text-destructive">*</span> : null}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </TabsContent>
          </Tabs>
        </aside>

        <main className="relative flex min-w-0 flex-1 flex-col">
          <div className="fg-panel flex h-12 shrink-0 items-center justify-center border-b border-border bg-background px-3">
            <Tabs value={view} onValueChange={(v) => setView(v as typeof view)}>
              <TabsList aria-label="View">
                <TabsTrigger value="design">Design</TabsTrigger>
                <TabsTrigger value="code">Code</TabsTrigger>
                <TabsTrigger value="json">JSON</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <div ref={setToolbarSlot} className="shrink-0 bg-background" />

          {view === "design" ? (
            <>
              <div
                className="min-h-0 flex-1 overflow-auto px-6 pb-28 pt-6"
                onClick={() => select(null)}
              >
                <div
                  data-testid="canvas-zoom-layer"
                  className="mx-auto max-w-full"
                  style={{ zoom: zoom / 100, width: frameWidth }}
                >
                  <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-primary">
                    {device === "desktop" ? (
                      <Monitor className="h-3 w-3" />
                    ) : (
                      <Smartphone className="h-3 w-3" />
                    )}
                    <span className="truncate">{name.trim() || "Untitled form"}</span>
                    <span className="text-muted-foreground">
                      {device === "desktop" ? `${doc.settings.width}px desktop` : "375px mobile"}
                    </span>
                  </div>
                  <div
                    data-testid="form-frame"
                    className={cn(
                      "bg-background shadow-frame",
                      doc.settings.card ? "rounded-xl p-4" : "p-2",
                    )}
                  >
                    <Canvas
                      doc={doc}
                      device={device}
                      selectedId={selectedId}
                      dragging={drag !== null}
                      toolbarSlot={toolbarSlot}
                      onSelect={select}
                      onChangeHtml={(id, html) =>
                        apply((d) => updateField(d, id, { html }), `html:${id}`)
                      }
                      onAction={fieldAction}
                    />
                  </div>
                </div>
              </div>

              <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-3">
                <div
                  role="toolbar"
                  aria-label="Canvas tools"
                  className="pointer-events-auto flex items-center gap-0.5 rounded-xl border border-border bg-background p-1 shadow-toolbar"
                >
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    aria-label="Undo"
                    title="Undo"
                    disabled={history.past.length === 0}
                    onClick={undo}
                  >
                    <Undo2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    aria-label="Redo"
                    title="Redo"
                    disabled={history.future.length === 0}
                    onClick={redo}
                  >
                    <Redo2 className="h-4 w-4" />
                  </Button>
                  <Separator orientation="vertical" className="mx-1 h-5" />
                  <ToggleGroup
                    type="single"
                    size="sm"
                    value={device}
                    onValueChange={(v) => {
                      if (v) setDevice(v as Device);
                    }}
                    className="gap-0.5"
                  >
                    <ToggleGroupItem
                      value="desktop"
                      aria-label="Desktop view"
                      title="Desktop view"
                      className="h-8 w-8 min-w-8 p-0 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                    >
                      <Monitor className="h-4 w-4" />
                    </ToggleGroupItem>
                    <ToggleGroupItem
                      value="mobile"
                      aria-label="Mobile view"
                      title="Mobile view"
                      className="h-8 w-8 min-w-8 p-0 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                    >
                      <Smartphone className="h-4 w-4" />
                    </ToggleGroupItem>
                  </ToggleGroup>
                  <Separator orientation="vertical" className="mx-1 h-5" />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    aria-label="Ready-made forms"
                    title="Ready-made forms"
                    onClick={() => setStarterOpen(true)}
                  >
                    <LayoutTemplate className="h-4 w-4" />
                  </Button>
                  <Separator orientation="vertical" className="mx-1 h-5" />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    aria-label="Zoom out"
                    title="Zoom out"
                    disabled={zoom <= 50}
                    onClick={() => setZoom((value) => Math.max(50, value - 10))}
                  >
                    <ZoomOut className="h-4 w-4" />
                  </Button>
                  <span className="min-w-10 text-center text-xs tabular-nums">{zoom}%</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    aria-label="Zoom in"
                    title="Zoom in"
                    disabled={zoom >= 150}
                    onClick={() => setZoom((value) => Math.min(150, value + 10))}
                  >
                    <ZoomIn className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="min-h-0 flex-1 p-6">
              {view === "code" ? (
                <CodePanel
                  code={code}
                  install={install}
                  filename={`${componentName(name || "My")
                    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
                    .toLowerCase()}.tsx`}
                />
              ) : (
                <JsonPanel json={json} filename={`${fileBase}.json`} onApply={applyJson} />
              )}
            </div>
          )}
        </main>

        <aside className="fg-panel flex w-72 shrink-0 flex-col border-l border-border bg-background">
          <div className="flex h-12 shrink-0 items-center gap-1 border-b border-border px-2">
            <ChecksButton issues={issues} onGo={goToIssue} />
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              aria-label="Preview"
              title="Preview and try the form"
              onClick={() => setPreviewOpen(true)}
            >
              <Play className="h-4 w-4" />
            </Button>
            <div className="ml-auto flex items-center gap-1.5">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="h-8 gap-1 px-2.5 text-xs">
                    Export <ChevronDown className="h-3 w-3" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => copyText(code, "Code copied")}>
                    Copy shadcn code
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() =>
                      downloadText(code, `${fileBase}.tsx`, "text/plain;charset=utf-8")
                    }
                  >
                    Download code file
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => copyText(json, "JSON copied")}>
                    Copy JSON
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() => downloadText(json, `${fileBase}.json`, "application/json")}
                  >
                    Download JSON file
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button size="sm" className="h-8 px-3 text-xs" onClick={save}>
                Save
              </Button>
            </div>
          </div>
          <Tabs
            value={rightPanel}
            onValueChange={(v) => setRightPanel(v as typeof rightPanel)}
            className="flex min-h-0 flex-1 flex-col gap-0"
          >
            <div className="flex h-10 shrink-0 items-center border-b border-border px-2">
              <TabsList>
                <TabsTrigger value="field">Field</TabsTrigger>
                <TabsTrigger value="form">Form</TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="field" className="mt-0 min-h-0 flex-1 overflow-y-auto">
              {selected ? (
                <FieldInspector
                  key={selected.id}
                  field={selected}
                  onChange={(patch) =>
                    apply(
                      (d) => updateField(d, selected.id, patch),
                      `field:${selected.id}:${Object.keys(patch).join()}`,
                    )
                  }
                  onLabel={(label) =>
                    apply((d) => setFieldLabel(d, selected.id, label), `label:${selected.id}`)
                  }
                />
              ) : (
                <EmptyInspector />
              )}
            </TabsContent>
            <TabsContent value="form" className="mt-0 min-h-0 flex-1 overflow-y-auto">
              <FormInspector
                settings={doc.settings}
                onChange={(patch) =>
                  apply((d) => updateSettings(d, patch), `settings:${Object.keys(patch).join()}`)
                }
                multiStep={isMultiStep(doc)}
                stepCount={formSteps(doc).length}
                onMultiStep={(on) => apply((d) => (on ? toMultiStep(d) : toSingleStep(d)))}
              />
            </TabsContent>
          </Tabs>
        </aside>
      </div>

      <DragOverlay dropAnimation={null}>
        {drag ? (
          <div className="inline-flex cursor-grabbing items-center gap-2 rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground shadow-lg">
            {drag.kind === "new" ? FIELD_LABELS[drag.type] : drag.label}
          </div>
        ) : null}
      </DragOverlay>

      <StarterDialog
        open={starterOpen}
        onOpenChange={setStarterOpen}
        hasContent={doc.fields.length > 0}
        onPick={(starter, built) => {
          apply(() => built);
          if (!name.trim() || name === "Untitled form") setName(starter.name);
          select(null);
          setStarterOpen(false);
          toast.success(`${starter.name} form added. Replace the sample wording with your own.`);
        }}
      />

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto bg-muted">
          <DialogHeader>
            <DialogTitle>Try the form</DialogTitle>
            <DialogDescription>
              Fill it in and send it to see the checks and the answers it collects. Nothing is sent
              anywhere.
            </DialogDescription>
          </DialogHeader>
          <div
            className="mx-auto w-full"
            style={{ maxWidth: device === "desktop" ? doc.settings.width : 375 }}
          >
            <FormPreview
              key={previewOpen ? "open" : "closed"}
              doc={doc}
              device={device}
              idPrefix="preview"
              showAnswers
            />
          </div>
        </DialogContent>
      </Dialog>
    </DndContext>
  );
}
