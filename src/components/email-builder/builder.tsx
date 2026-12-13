import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  ArrowLeft,
  ChevronDown,
  Copy,
  Download,
  Play,
  FileText,
  LayoutTemplate,
  Monitor,
  Redo2,
  Smartphone,
  Undo2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  applyGlobalStyles,
  applyStyle,
  readGlobalStyles,
  applyTheme,
  blankDoc,
  checkEmail,
  buildPreset,
  cloneBlock,
  cloneSection,
  createBlock,
  createSection,
  duplicateBlock,
  duplicateSection,
  findBlock,
  insertBlock,
  insertSection,
  moveBlock,
  moveSection,
  docColors,
  nudgeBlock,
  removeBlock,
  removeSection,
  renderEmailHtml,
  renderEmailText,
  resizeColumns,
  setSectionLayout,
  updateColumn,
  starterDoc,
  updateBlock,
  updateSection,
  toMailchimpMergeTags,
  type Block,
  type BlockType,
  type EmailDoc,
  type EmailIssue,
  type Section,
} from "@/lib/email-builder";
import { templates } from "@/lib/mock-data";
import {
  addTemplateVersion,
  getSavedTemplate,
  newTemplateId,
  saveTemplate,
  useTemplateVersions,
  type TemplateVersion,
} from "@/lib/templates-store";
import { ChecksButton, HistoryButton, StarterDialog } from "./extras";
import { deleteSavedBlock, saveBlock, useSavedBlocks } from "@/lib/saved-blocks-store";
import { deleteSavedSection, saveSection, useSavedSections } from "@/lib/saved-sections-store";
import { cn } from "@/lib/utils";
import { Canvas, type BlockAction, type Selection } from "./canvas";
import { UsedColorsProvider } from "./fields";
import { Layers } from "./layers";
import { nearestSlot, type DragData, type DropData } from "./dnd";
import { BlockInspector, EmailInspector, EmptyInspector, SectionInspector } from "./inspector";
import { Palette } from "./palette";
import { PreviewDialog } from "./preview-dialog";

interface History {
  past: EmailDoc[];
  present: EmailDoc;
  future: EmailDoc[];
}

function loadTemplate(templateId: string) {
  const saved = getSavedTemplate(templateId);
  if (saved)
    return { name: saved.name, subject: saved.subject, preheader: saved.preheader, doc: saved.doc };
  const sample = templates.find((t) => t.id === templateId);
  if (sample) {
    return {
      name: sample.name,
      subject: "Hi {{first_name}}, a little something from Sajivan",
      preheader: "Hand-picked for you this week.",
      doc: starterDoc(sample.name),
    };
  }
  return { name: "Untitled template", subject: "", preheader: "", doc: blankDoc() };
}

/** Autosave waits this long after the last change, and keeps a version this often. */
const AUTOSAVE_DELAY = 2000;
const VERSION_EVERY = 5 * 60_000;

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  return !!el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));
}

export default function EmailBuilder({ templateId }: { templateId: string }) {
  const navigate = useNavigate();
  const [initial] = useState(() => loadTemplate(templateId));
  const [name, setName] = useState(initial.name);
  const [subject, setSubject] = useState(initial.subject);
  const [preheader, setPreheader] = useState(initial.preheader);
  const [history, setHistory] = useState<History>({ past: [], present: initial.doc, future: [] });
  const historyRef = useRef(history);
  const lastEdit = useRef<{ key: string; at: number } | null>(null);
  const [dirty, setDirty] = useState(false);
  const [selection, setSelection] = useState<Selection>(null);
  const [leftPanel, setLeftPanel] = useState<"elements" | "layers">("elements");
  const [rightPanel, setRightPanel] = useState<"edit" | "email">("email");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [zoom, setZoom] = useState(100);
  const [drag, setDrag] = useState<DragData | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [toolbarSlot, setToolbarSlot] = useState<HTMLElement | null>(null);
  const [clip, setClip] = useState<Block | null>(null);
  const [styleClip, setStyleClip] = useState<Block | null>(null);
  const [starterOpen, setStarterOpen] = useState(
    () => templateId === "new" && initial.doc.sections.length === 0,
  );
  /** The id this template is stored under; a new template gets one at its first save. */
  const storedId = useRef(templateId === "new" ? "" : templateId);
  const lastVersionAt = useRef(0);
  const autosaveWarned = useRef(false);
  const allVersions = useTemplateVersions();

  const doc = history.present;
  const usedColors = useMemo(() => docColors(doc), [doc]);
  const savedBlocks = useSavedBlocks();
  const savedSections = useSavedSections();

  const write = useCallback((next: History) => {
    historyRef.current = next;
    setHistory(next);
  }, []);

  /** Applies an edit. Edits sharing a `mergeKey` within a second count as one undo step. */
  const apply = useCallback(
    (fn: (doc: EmailDoc) => EmailDoc, mergeKey?: string) => {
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

  const select = useCallback((next: Selection) => {
    setSelection(next);
    if (next) setRightPanel("edit");
  }, []);

  const removeSelectedBlock = useCallback(
    (id: string) => {
      apply((d) => removeBlock(d, id));
      setSelection((s) => (s?.kind === "block" && s.id === id ? null : s));
    },
    [apply],
  );

  const blockAction = (id: string, action: BlockAction) => {
    const current = historyRef.current.present;
    const loc = findBlock(current, id);
    if (!loc) return;
    switch (action) {
      case "duplicate": {
        const result = duplicateBlock(current, id);
        apply(() => result.doc);
        if (result.id) select({ kind: "block", id: result.id });
        break;
      }
      case "copy":
        setClip(loc.block);
        toast.success("Element copied");
        break;
      case "paste": {
        if (!clip) return;
        const copy = cloneBlock(clip);
        apply((d) => insertBlock(d, copy, loc.sectionId, loc.col, loc.index + 1));
        select({ kind: "block", id: copy.id });
        break;
      }
      case "copy-style":
        setStyleClip(loc.block);
        toast.success("Style copied");
        break;
      case "paste-style":
        if (styleClip) apply((d) => updateBlock(d, applyStyle(loc.block, styleClip)));
        break;
      case "save":
        if (saveBlock(loc.block)) toast.success("Saved to your reusable elements");
        else toast.error("This browser has no room left to save the element.");
        break;
      case "up":
        apply((d) => nudgeBlock(d, id, -1));
        break;
      case "down":
        apply((d) => nudgeBlock(d, id, 1));
        break;
      case "delete":
        removeSelectedBlock(id);
        break;
    }
  };

  /** Pastes the copied element at the end of the email when nothing is selected. */
  const pasteAtEnd = () => {
    if (!clip) return;
    const copy = cloneBlock(clip);
    apply((d) => insertSection(d, createSection([100], [copy]), d.sections.length));
    select({ kind: "block", id: copy.id });
  };

  const shortcuts = useRef({ blockAction, pasteAtEnd });
  shortcuts.current = { blockAction, pasteAtEnd };

  // Warn before closing the tab with unsaved work.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // A menu or popover that just handled the key (Escape to close) keeps the selection.
      if (e.defaultPrevented || isTyping(e.target)) return;
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();
      if (mod && (key === "d" || key === "c") && selection?.kind === "block") {
        e.preventDefault();
        shortcuts.current.blockAction(selection.id, key === "d" ? "duplicate" : "copy");
        return;
      }
      if (mod && key === "v") {
        if (selection?.kind === "block") shortcuts.current.blockAction(selection.id, "paste");
        else shortcuts.current.pasteAtEnd();
        return;
      }
      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      } else if ((e.key === "Delete" || e.key === "Backspace") && selection) {
        e.preventDefault();
        if (selection.kind === "block") removeSelectedBlock(selection.id);
        else {
          apply((d) => removeSection(d, selection.id));
          setSelection(null);
        }
      } else if (e.key === "Escape") {
        setSelection(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [apply, redo, removeSelectedBlock, selection, undo]);

  // ----- adding by click -----
  const addBlock = (type: BlockType) => {
    const block = createBlock(type);
    const current = historyRef.current.present;
    const loc = selection?.kind === "block" ? findBlock(current, selection.id) : undefined;
    const section =
      selection?.kind === "section"
        ? current.sections.find((s) => s.id === selection.id)
        : undefined;
    if (loc) apply((d) => insertBlock(d, block, loc.sectionId, loc.col, loc.index + 1));
    else if (section)
      apply((d) => insertBlock(d, block, section.id, 0, section.columns[0]?.blocks.length ?? 0));
    else apply((d) => insertSection(d, createSection([100], [block]), d.sections.length));
    select({ kind: "block", id: block.id });
  };

  const addSavedBlock = (saved: Block) => {
    const block = cloneBlock(saved);
    const current = historyRef.current.present;
    const loc = selection?.kind === "block" ? findBlock(current, selection.id) : undefined;
    const section =
      selection?.kind === "section"
        ? current.sections.find((s) => s.id === selection.id)
        : undefined;
    if (loc) apply((d) => insertBlock(d, block, loc.sectionId, loc.col, loc.index + 1));
    else if (section)
      apply((d) => insertBlock(d, block, section.id, 0, section.columns[0]?.blocks.length ?? 0));
    else apply((d) => insertSection(d, createSection([100], [block]), d.sections.length));
    select({ kind: "block", id: block.id });
  };

  const addSection = (widths: number[], preset?: string) => {
    const section = (preset ? buildPreset(preset) : undefined) ?? createSection(widths);
    apply((d) => {
      const after =
        selection?.kind === "section" ? d.sections.findIndex((s) => s.id === selection.id) : -1;
      return insertSection(d, section, after >= 0 ? after + 1 : d.sections.length);
    });
    select({ kind: "section", id: section.id });
  };

  const addSavedSection = (saved: Section) => {
    const section = cloneSection(saved);
    apply((d) => {
      const after =
        selection?.kind === "section" ? d.sections.findIndex((s) => s.id === selection.id) : -1;
      return insertSection(d, section, after >= 0 ? after + 1 : d.sections.length);
    });
    select({ kind: "section", id: section.id });
  };

  const saveReusableSection = (id: string) => {
    const section = historyRef.current.present.sections.find((item) => item.id === id);
    if (!section) return;
    if (saveSection(section)) toast.success("Section saved for reuse in any template");
    else toast.error("This browser has no room left to save the section.");
  };

  // ----- drag and drop -----
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const onDragStart = (e: DragStartEvent) =>
    setDrag((e.active.data.current as DragData | undefined) ?? null);

  const onDragEnd = (e: DragEndEvent) => {
    setDrag(null);
    const from = e.active.data.current as DragData | undefined;
    const to = e.over?.data.current as DropData | undefined;
    if (!from || !to) return;

    if (from.kind === "new-block" || from.kind === "saved-block") {
      const block = from.kind === "new-block" ? createBlock(from.type) : cloneBlock(from.block);
      if (to.kind === "col-slot")
        apply((d) => insertBlock(d, block, to.sectionId, to.col, to.index));
      else apply((d) => insertSection(d, createSection([100], [block]), to.index));
      select({ kind: "block", id: block.id });
    } else if (from.kind === "block") {
      if (to.kind === "col-slot")
        apply((d) => moveBlock(d, from.id, to.sectionId, to.col, to.index));
      else {
        const loc = findBlock(historyRef.current.present, from.id);
        if (!loc) return;
        const section = createSection([100], [loc.block]);
        apply((d) => insertSection(removeBlock(d, from.id), section, to.index));
      }
    } else if (to.kind === "sec-slot") {
      if (from.kind === "new-section" || from.kind === "saved-section") {
        const section =
          from.kind === "saved-section"
            ? cloneSection(from.section)
            : ((from.preset ? buildPreset(from.preset) : undefined) ?? createSection(from.widths));
        apply((d) => insertSection(d, section, to.index));
        select({ kind: "section", id: section.id });
      } else {
        apply((d) => moveSection(d, from.id, to.index));
      }
    }
  };

  // ----- save / export -----
  const exportHtml = () => renderEmailHtml(doc, { title: subject || name, preheader });
  const exportText = () => renderEmailText(doc);
  const exportMailchimp = () => toMailchimpMergeTags(exportHtml());

  /** Stores the template. `auto` saves stay quiet and keep a version only every few minutes. */
  const persist = (auto: boolean): boolean => {
    const trimmed = name.trim();
    if (!trimmed) {
      if (!auto) toast.error("Give the template a name before saving.");
      return false;
    }
    if (!storedId.current) storedId.current = newTemplateId();
    const template = {
      id: storedId.current,
      name: trimmed,
      subject,
      preheader,
      doc,
      updatedAt: new Date().toISOString(),
    };
    if (!saveTemplate(template)) {
      if (!auto || !autosaveWarned.current)
        toast.error(
          "This browser has no room left to save the template. Remove uploaded images and try again.",
        );
      autosaveWarned.current = true;
      return false;
    }
    if (!auto || Date.now() - lastVersionAt.current > VERSION_EVERY) {
      addTemplateVersion(template);
      lastVersionAt.current = Date.now();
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
  }, [dirty, doc, name, subject, preheader]);

  const issues = useMemo(() => checkEmail(doc, { subject, preheader }), [doc, subject, preheader]);
  const versions = allVersions.filter((v) => v.templateId === storedId.current);

  const goToIssue = (issue: EmailIssue) => {
    const target = issue.target;
    if (target.kind === "email") {
      setSelection(null);
      setRightPanel("email");
      return;
    }
    select({ kind: target.kind, id: target.id });
    document
      .querySelector(`[data-node-id="${target.id}"]`)
      ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };

  const restoreVersion = (version: TemplateVersion) => {
    setName(version.name);
    setSubject(version.subject);
    setPreheader(version.preheader);
    setSelection(null);
    apply(() => version.doc);
    setDirty(true);
    toast.success("Earlier version restored. Undo brings back what you had.");
  };

  const save = () => {
    if (!persist(false)) return;
    const id = storedId.current;
    toast.success("Template saved");
    if (id !== templateId) {
      void navigate({
        to: "/templates/$templateId/edit",
        params: { templateId: id },
        replace: true,
      });
    }
  };

  const selectedBlock =
    selection?.kind === "block" ? findBlock(doc, selection.id)?.block : undefined;
  const selectedSection =
    selection?.kind === "section" ? doc.sections.find((s) => s.id === selection.id) : undefined;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={nearestSlot}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setDrag(null)}
    >
      <div className="flex h-screen bg-canvas text-foreground">
        <UsedColorsProvider value={usedColors}>
          <aside className="fg-panel flex w-60 shrink-0 flex-col border-r border-border bg-background">
            <div className="flex h-12 shrink-0 items-center gap-1 border-b border-border px-2">
              <Button asChild variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                <Link to="/templates" aria-label="Back to templates" title="Back to templates">
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              </Button>
              <Input
                aria-label="Template name"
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
                  <TabsTrigger value="elements">Elements</TabsTrigger>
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
              <TabsContent value="elements" className="mt-0 min-h-0 flex-1 overflow-y-auto">
                <Palette
                  onAddBlock={addBlock}
                  onAddSection={addSection}
                  savedBlocks={savedBlocks}
                  savedSections={savedSections}
                  onAddSaved={addSavedBlock}
                  onDeleteSaved={deleteSavedBlock}
                  onAddSavedSection={addSavedSection}
                  onDeleteSavedSection={deleteSavedSection}
                />
              </TabsContent>
              <TabsContent value="layers" className="mt-0 min-h-0 flex-1 overflow-y-auto">
                <Layers
                  doc={doc}
                  selection={selection}
                  onSelect={(next) => {
                    setSelection(next);
                    if (next) {
                      document
                        .querySelector(`[data-node-id="${next.id}"]`)
                        ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
                    }
                  }}
                />
              </TabsContent>
            </Tabs>
          </aside>

          <main className="relative flex min-w-0 flex-1 flex-col">
            <div ref={setToolbarSlot} className="shrink-0 bg-background" />
            <div
              className="min-h-0 flex-1 overflow-auto px-6 pb-28 pt-6"
              onClick={() => setSelection(null)}
            >
              <div
                data-testid="canvas-zoom-layer"
                className="mx-auto w-fit max-w-full"
                style={{ zoom: zoom / 100 }}
              >
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-primary">
                  {device === "desktop" ? (
                    <Monitor className="h-3 w-3" />
                  ) : (
                    <Smartphone className="h-3 w-3" />
                  )}
                  <span className="truncate">{name.trim() || "Untitled email"}</span>
                  <span className="text-muted-foreground">
                    {device === "desktop" ? `${doc.settings.width}px desktop` : "375px mobile"}
                  </span>
                </div>
                <div
                  data-testid="email-frame"
                  className="px-4 pb-12 shadow-frame"
                  style={{
                    background: doc.settings.bodyBackground,
                    paddingTop: doc.settings.outerPadding,
                  }}
                >
                  <Canvas
                    doc={doc}
                    device={device}
                    selection={selection}
                    dragging={drag !== null}
                    toolbarSlot={toolbarSlot}
                    onSelect={select}
                    onChangeBlock={(block) =>
                      apply((d) => updateBlock(d, block), `block:${block.id}`)
                    }
                    canPaste={clip !== null}
                    canPasteStyle={styleClip !== null}
                    onBlockAction={blockAction}
                    onDuplicateSection={(id) => {
                      const next = duplicateSection(historyRef.current.present, id);
                      apply(() => next);
                    }}
                    onSaveSection={saveReusableSection}
                    onRemoveSection={(id) => {
                      apply((d) => removeSection(d, id));
                      setSelection(null);
                    }}
                    onAddSection={addSection}
                    onResizeColumns={(id, col, width) =>
                      apply((d) => resizeColumns(d, id, col, width), `columns:${id}`)
                    }
                    onResizeSection={(id, patch) =>
                      apply((d) => updateSection(d, id, patch), `section:${id}`)
                    }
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
                    if (v) setDevice(v as "desktop" | "mobile");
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
                  aria-label="Ready-made emails"
                  title="Ready-made emails"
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
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 min-w-14 gap-1 px-2 text-xs tabular-nums"
                      aria-label={`Zoom ${zoom}%`}
                    >
                      {zoom}% <ChevronDown className="h-3 w-3" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="center" side="top">
                    {[50, 75, 90, 100, 110, 125].map((value) => (
                      <DropdownMenuItem key={value} onSelect={() => setZoom(value)}>
                        {value}% {value === 100 ? "· Actual size" : ""}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  aria-label="Zoom in"
                  title="Zoom in"
                  disabled={zoom >= 125}
                  onClick={() => setZoom((value) => Math.min(125, value + 10))}
                >
                  <ZoomIn className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </main>

          <aside className="fg-panel flex w-72 shrink-0 flex-col border-l border-border bg-background">
            <div className="flex h-12 shrink-0 items-center gap-1 border-b border-border px-2">
              <HistoryButton versions={versions} onRestore={restoreVersion} />
              <ChecksButton issues={issues} onGo={goToIssue} />
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                aria-label="Preview"
                title="Preview"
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
                    <DropdownMenuItem
                      onSelect={() => {
                        const file = (name.trim() || "template")
                          .replace(/[^\w-]+/g, "-")
                          .toLowerCase();
                        downloadBlob(
                          new Blob([exportHtml()], { type: "text/html;charset=utf-8" }),
                          `${file}.html`,
                        );
                      }}
                    >
                      <Download className="h-4 w-4" /> Download HTML file
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onSelect={() => {
                        navigator.clipboard.writeText(exportHtml()).then(
                          () => toast.success("Email HTML copied"),
                          () => toast.error("Could not copy. Download the HTML file instead."),
                        );
                      }}
                    >
                      <Copy className="h-4 w-4" /> Copy HTML
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel>Mailchimp</DropdownMenuLabel>
                    <DropdownMenuItem
                      onSelect={() => {
                        const file = (name.trim() || "template")
                          .replace(/[^\w-]+/g, "-")
                          .toLowerCase();
                        downloadBlob(
                          new Blob([exportMailchimp()], { type: "text/html;charset=utf-8" }),
                          `${file}-mailchimp.html`,
                        );
                        toast.success("Mailchimp HTML downloaded", {
                          description:
                            "Phone and city tags need matching audience fields in Mailchimp.",
                        });
                      }}
                    >
                      <Download className="h-4 w-4" /> Download Mailchimp HTML
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onSelect={() => {
                        navigator.clipboard.writeText(exportMailchimp()).then(
                          () => toast.success("Mailchimp HTML copied"),
                          () =>
                            toast.error(
                              "Could not copy. Download the Mailchimp HTML file instead.",
                            ),
                        );
                      }}
                    >
                      <Copy className="h-4 w-4" /> Copy Mailchimp HTML
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel>Plain text</DropdownMenuLabel>
                    <DropdownMenuItem
                      onSelect={() => {
                        const file = (name.trim() || "template")
                          .replace(/[^\w-]+/g, "-")
                          .toLowerCase();
                        downloadBlob(
                          new Blob([exportText()], { type: "text/plain;charset=utf-8" }),
                          `${file}.txt`,
                        );
                      }}
                    >
                      <FileText className="h-4 w-4" /> Download plain text
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onSelect={() => {
                        navigator.clipboard.writeText(exportText()).then(
                          () => toast.success("Plain-text email copied"),
                          () =>
                            toast.error("Could not copy. Download the plain-text file instead."),
                        );
                      }}
                    >
                      <FileText className="h-4 w-4" /> Copy plain text
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <Button size="sm" className="h-8 gap-1.5 px-3 text-xs" onClick={save}>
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
                  <TabsTrigger value="edit">Design</TabsTrigger>
                  <TabsTrigger value="email">Email</TabsTrigger>
                </TabsList>
              </div>
              <TabsContent value="edit" className="mt-0 min-h-0 flex-1 overflow-y-auto">
                {selectedBlock ? (
                  <BlockInspector
                    key={selectedBlock.id}
                    block={selectedBlock}
                    onChange={(block) => apply((d) => updateBlock(d, block), `block:${block.id}`)}
                  />
                ) : selectedSection ? (
                  <SectionInspector
                    key={selectedSection.id}
                    section={selectedSection}
                    onChange={(patch) =>
                      apply(
                        (d) => updateSection(d, selectedSection.id, patch),
                        `section:${selectedSection.id}`,
                      )
                    }
                    onLayout={(widths) =>
                      apply((d) => setSectionLayout(d, selectedSection.id, widths))
                    }
                    onColumn={(col, patch) =>
                      apply(
                        (d) => updateColumn(d, selectedSection.id, col, patch),
                        `column:${selectedSection.id}:${col}`,
                      )
                    }
                  />
                ) : (
                  <EmptyInspector />
                )}
              </TabsContent>
              <TabsContent value="email" className="mt-0 min-h-0 flex-1 overflow-y-auto">
                <EmailInspector
                  subject={subject}
                  preheader={preheader}
                  settings={doc.settings}
                  onSubject={(v) => {
                    setSubject(v);
                    setDirty(true);
                  }}
                  onPreheader={(v) => {
                    setPreheader(v);
                    setDirty(true);
                  }}
                  onSettings={(patch) =>
                    apply((d) => ({ ...d, settings: { ...d.settings, ...patch } }), "settings")
                  }
                  globalStyles={readGlobalStyles(doc)}
                  onGlobalStyles={(patch) => apply((d) => applyGlobalStyles(d, patch))}
                  onTheme={(themeId) => {
                    apply((d) => applyTheme(d, themeId));
                    toast.success("Theme applied — your content is unchanged");
                  }}
                />
              </TabsContent>
            </Tabs>
          </aside>
        </UsedColorsProvider>
      </div>

      <DragOverlay dropAnimation={null}>
        {drag ? (
          <div className="inline-flex cursor-grabbing items-center gap-2 rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground shadow-lg">
            {drag.label}
          </div>
        ) : null}
      </DragOverlay>

      <StarterDialog
        open={starterOpen}
        onOpenChange={setStarterOpen}
        hasContent={doc.sections.length > 0}
        onPick={(starter, built) => {
          apply(() => built);
          if (!subject.trim()) setSubject(starter.subject);
          if (!preheader.trim()) setPreheader(starter.preheader);
          setSelection(null);
          setStarterOpen(false);
          toast.success(`${starter.label} design added. Replace the sample text with your own.`);
        }}
      />
      <PreviewDialog
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        html={exportHtml()}
        subject={subject}
        preheader={preheader}
      />
    </DndContext>
  );
}
