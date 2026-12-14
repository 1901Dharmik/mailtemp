import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { toast } from "sonner";
import {
  applyGlobalStyles,
  applyStyle,
  applyTheme,
  blankDoc,
  buildPreset,
  checkEmail,
  cloneBlock,
  cloneSection,
  createBlock,
  createSection,
  docColors,
  duplicateBlock,
  duplicateSection,
  findBlock,
  insertBlock,
  insertSection,
  moveBlock,
  moveSection,
  nudgeBlock,
  readGlobalStyles,
  removeBlock,
  removeSection,
  renderEmailHtml,
  renderEmailText,
  resizeColumns,
  setSectionLayout,
  starterDoc,
  updateBlock,
  updateColumn,
  updateSection,
  type Block,
  type BlockType,
  type EmailDoc,
  type EmailIssue,
  type EmailStarter,
  type GlobalStyles,
  type Section,
  type SectionPatch,
  type ColumnPatch,
} from "@/lib/email-builder";
import { renderReactTailwind } from "@/lib/email-builder/react-tailwind-export";
import {
  buildTemplateApiPayload,
  saveTemplateApi,
  type TemplateApiPayload,
  type TemplateCategoryType,
  type TemplateOriginType,
} from "@/lib/email-builder/template-api";
import {
  extractDocumentVariableKeys,
  isValidVariableKey,
  mergeVariableCatalog,
  normalizeVariableKey,
  scanDocumentVariables,
  type TemplateVariable,
} from "@/lib/email-builder/variables";
import { PREDEFINED_TEMPLATES } from "@/lib/email-builder/predefined-templates";
import { deleteSavedBlock, saveBlock, useSavedBlocks } from "@/lib/saved-blocks-store";
import { deleteSavedSection, saveSection, useSavedSections } from "@/lib/saved-sections-store";
import {
  addTemplateVersion,
  getSavedTemplate,
  newTemplateId,
  saveTemplate,
  useSavedTemplates,
  useTemplateVersions,
  type SavedTemplate,
  type TemplateVersion,
} from "@/lib/templates-store";
import type { BlockAction, Device, Selection } from "./canvas";
import type { DragData, DropData } from "./dnd";

export type LeftRailTab = "elements" | "blocks" | "sections" | "assets" | "templates" | "layers";
export type RightInspectorTab = "design" | "email" | "theme";

interface HistoryState {
  past: EmailDoc[];
  present: EmailDoc;
  future: EmailDoc[];
}

function loadInitialTemplate(templateId: string) {
  const saved = getSavedTemplate(templateId);
  if (saved) {
    return {
      name: saved.name,
      subject: saved.subject,
      preheader: saved.preheader,
      type: saved.type ?? ("marketing" as TemplateCategoryType),
      templateType: saved.templateType ?? ("custom" as TemplateOriginType),
      customVariables: saved.customVariables ?? ([] as TemplateVariable[]),
      doc: saved.doc,
      isExisting: true,
    };
  }
  const sample = PREDEFINED_TEMPLATES.find((t) => t.id === templateId);
  if (sample) {
    return {
      name: sample.name,
      subject: "Hi {{first_name}}, a little something from {{company}}",
      preheader: "Hand-picked for you this week.",
      type: sample.type,
      templateType: "predefined" as TemplateOriginType,
      customVariables: [] as TemplateVariable[],
      doc: starterDoc(sample.name),
      isExisting: false,
    };
  }
  return {
    name: "Untitled template",
    subject: "",
    preheader: "",
    type: "marketing" as TemplateCategoryType,
    templateType: "custom" as TemplateOriginType,
    customVariables: [] as TemplateVariable[],
    doc: blankDoc(),
    isExisting: false,
  };
}

function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  return !!el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));
}

export function useEmailBuilder(templateId: string) {
  const navigate = useNavigate();
  const [initial] = useState(() => loadInitialTemplate(templateId));

  // Core document & metadata state
  const [name, setName] = useState(initial.name);
  const [subject, setSubject] = useState(initial.subject);
  const [preheader, setPreheader] = useState(initial.preheader);
  const [templateCategoryType, setTemplateCategoryType] = useState<TemplateCategoryType>(
    initial.type,
  );
  const [templateOriginType, setTemplateOriginType] = useState<TemplateOriginType>(
    initial.templateType,
  );
  const [customVariables, setCustomVariables] = useState<TemplateVariable[]>(
    initial.customVariables,
  );
  const [activeThemeId, setActiveThemeId] = useState<string | null>(null);

  // History & dirty tracking
  const [history, setHistory] = useState<HistoryState>({
    past: [],
    present: initial.doc,
    future: [],
  });
  const historyRef = useRef(history);
  const lastEdit = useRef<{ key: string; at: number } | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lastApiPayload, setLastApiPayload] = useState<TemplateApiPayload | null>(null);

  // Workspace UI state
  const [selection, setSelection] = useState<Selection>(null);
  const [leftTab, setLeftTab] = useState<LeftRailTab | null>("elements");
  const [rightTab, setRightTab] = useState<RightInspectorTab>("email");
  const [device, setDevice] = useState<Device>("desktop");
  const [zoom, setZoom] = useState(100);
  const [drag, setDrag] = useState<DragData | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [toolbarSlot, setToolbarSlot] = useState<HTMLElement | null>(null);
  const [clip, setClip] = useState<Block | null>(null);
  const [styleClip, setStyleClip] = useState<Block | null>(null);

  const storedId = useRef(templateId === "new" ? "" : templateId);
  const isPersistedRef = useRef(initial.isExisting);

  // External browser stores
  const allVersions = useTemplateVersions();
  const savedTemplates = useSavedTemplates();
  const savedBlocks = useSavedBlocks();
  const savedSections = useSavedSections();

  const doc = history.present;
  const usedColors = useMemo(() => docColors(doc), [doc]);
  const variableCatalog = useMemo(() => mergeVariableCatalog(customVariables), [customVariables]);
  const variableUsages = useMemo(
    () => scanDocumentVariables(doc, { subject, preheader }, customVariables),
    [doc, subject, preheader, customVariables],
  );
  const extractedVariables = useMemo(
    () => extractDocumentVariableKeys(doc, { subject, preheader }, customVariables),
    [doc, subject, preheader, customVariables],
  );
  const issues = useMemo(
    () =>
      checkEmail(doc, {
        subject,
        preheader,
        extraVariables: customVariables.map((v) => v.key),
      }),
    [doc, subject, preheader, customVariables],
  );
  const versions = useMemo(
    () => allVersions.filter((v) => v.templateId === storedId.current),
    [allVersions],
  );
  const globalStyles = useMemo(() => readGlobalStyles(doc), [doc]);

  // ----- History & mutation helpers -----
  const writeHistory = useCallback((next: HistoryState) => {
    historyRef.current = next;
    setHistory(next);
  }, []);

  const apply = useCallback(
    (fn: (current: EmailDoc) => EmailDoc, mergeKey?: string) => {
      const h = historyRef.current;
      const next = fn(h.present);
      if (next === h.present) return;
      const now = Date.now();
      const merge =
        !!mergeKey && lastEdit.current?.key === mergeKey && now - lastEdit.current.at < 1000;
      lastEdit.current = mergeKey ? { key: mergeKey, at: now } : null;
      writeHistory({
        past: merge ? h.past : [...h.past.slice(-99), h.present],
        present: next,
        future: [],
      });
      setDirty(true);
    },
    [writeHistory],
  );

  const undo = useCallback(() => {
    const h = historyRef.current;
    const previous = h.past[h.past.length - 1];
    if (!previous) return;
    lastEdit.current = null;
    writeHistory({
      past: h.past.slice(0, -1),
      present: previous,
      future: [h.present, ...h.future],
    });
    setDirty(true);
  }, [writeHistory]);

  const redo = useCallback(() => {
    const h = historyRef.current;
    const next = h.future[0];
    if (!next) return;
    lastEdit.current = null;
    writeHistory({ past: [...h.past, h.present], present: next, future: h.future.slice(1) });
    setDirty(true);
  }, [writeHistory]);

  const select = useCallback((next: Selection) => {
    setSelection(next);
    if (next) setRightTab("design");
  }, []);

  // ----- Block, Section, Asset & Template insertion -----
  const insertBlockSmart = useCallback(
    (block: Block) => {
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
    },
    [apply, select, selection],
  );

  const addBlock = useCallback(
    (type: BlockType) => insertBlockSmart(createBlock(type)),
    [insertBlockSmart],
  );

  const addSavedBlock = useCallback(
    (saved: Block) => insertBlockSmart(cloneBlock(saved)),
    [insertBlockSmart],
  );

  /** Clicking an asset updates the selected image/product/video block, or inserts a new image block. */
  const applyOrInsertAsset = useCallback(
    (url: string, alt: string) => {
      const current = historyRef.current.present;
      const loc = selection?.kind === "block" ? findBlock(current, selection.id) : undefined;
      if (loc) {
        if (loc.block.type === "image") {
          apply((d) => updateBlock(d, { ...loc.block, src: url, alt: loc.block.alt || alt }));
          toast.success("Image updated");
          return;
        }
        if (loc.block.type === "product") {
          apply((d) => updateBlock(d, { ...loc.block, image: url }));
          toast.success("Product image updated");
          return;
        }
        if (loc.block.type === "video") {
          apply((d) => updateBlock(d, { ...loc.block, thumbnail: url }));
          toast.success("Video thumbnail updated");
          return;
        }
      }
      const img = createBlock("image");
      if (img.type === "image") {
        img.src = url;
        img.alt = alt;
      }
      insertBlockSmart(img);
      toast.success("Image added to email");
    },
    [apply, insertBlockSmart, selection],
  );

  const addSection = useCallback(
    (widths: number[], preset?: string) => {
      const section = (preset ? buildPreset(preset) : undefined) ?? createSection(widths);
      apply((d) => {
        const after =
          selection?.kind === "section" ? d.sections.findIndex((s) => s.id === selection.id) : -1;
        return insertSection(d, section, after >= 0 ? after + 1 : d.sections.length);
      });
      select({ kind: "section", id: section.id });
    },
    [apply, select, selection],
  );

  const addSavedSection = useCallback(
    (saved: Section) => {
      const section = cloneSection(saved);
      apply((d) => {
        const after =
          selection?.kind === "section" ? d.sections.findIndex((s) => s.id === selection.id) : -1;
        return insertSection(d, section, after >= 0 ? after + 1 : d.sections.length);
      });
      select({ kind: "section", id: section.id });
    },
    [apply, select, selection],
  );

  const saveReusableSection = useCallback((id: string) => {
    const section = historyRef.current.present.sections.find((item) => item.id === id);
    if (!section) return;
    if (saveSection(section)) toast.success("Section saved for reuse");
    else toast.error("Browser storage is full.");
  }, []);

  const applyStarterTemplate = useCallback(
    (starter: EmailStarter) => {
      const built = starter.build();
      apply(() => built);
      if (!subject.trim()) setSubject(starter.subject);
      if (!preheader.trim()) setPreheader(starter.preheader);
      setSelection(null);
      toast.success(`${starter.label} template loaded`);
    },
    [apply, preheader, subject],
  );

  const applySavedTemplate = useCallback(
    (saved: SavedTemplate) => {
      apply(() => saved.doc);
      setSubject(saved.subject);
      setPreheader(saved.preheader);
      if (saved.customVariables) setCustomVariables(saved.customVariables);
      setSelection(null);
      toast.success(`Loaded "${saved.name}" into canvas`);
    },
    [apply],
  );

  // ----- Block actions & clipboard -----
  const removeSelectedBlock = useCallback(
    (id: string) => {
      apply((d) => removeBlock(d, id));
      setSelection((s) => (s?.kind === "block" && s.id === id ? null : s));
    },
    [apply],
  );

  const blockAction = useCallback(
    (id: string, action: BlockAction) => {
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
          if (saveBlock(loc.block)) toast.success("Saved to reusable blocks");
          else toast.error("Browser storage is full.");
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
    },
    [apply, clip, removeSelectedBlock, select, styleClip],
  );

  const pasteAtEnd = useCallback(() => {
    if (!clip) return;
    const copy = cloneBlock(clip);
    apply((d) => insertSection(d, createSection([100], [copy]), d.sections.length));
    select({ kind: "block", id: copy.id });
  }, [apply, clip, select]);

  // ----- Custom variables management -----
  const addCustomVariable = useCallback(
    (input: { key: string; label?: string; sampleValue?: string; fallback?: string }) => {
      const normalized = normalizeVariableKey(input.key);
      if (!isValidVariableKey(normalized)) {
        toast.error(
          "Variable key must start with a letter and use lowercase letters, digits, or underscores.",
        );
        return false;
      }
      if (variableCatalog.some((v) => v.key === normalized)) {
        toast.error(`Variable {{${normalized}}} already exists.`);
        return false;
      }
      const nextVar: TemplateVariable = {
        key: normalized,
        label: input.label?.trim() || normalized.replace(/_/g, " "),
        sampleValue: input.sampleValue?.trim() || "",
        fallback: input.fallback?.trim() || "",
        custom: true,
      };
      setCustomVariables((prev) => [...prev, nextVar]);
      setDirty(true);
      toast.success(`Variable {{${normalized}}} added`);
      return true;
    },
    [variableCatalog],
  );

  const updateCustomVariable = useCallback(
    (key: string, patch: Partial<Pick<TemplateVariable, "label" | "sampleValue" | "fallback">>) => {
      setCustomVariables((prev) => {
        const exists = prev.some((v) => v.key === key);
        if (exists) {
          return prev.map((v) => (v.key === key ? { ...v, ...patch } : v));
        }
        const base = variableCatalog.find((v) => v.key === key);
        if (!base) return prev;
        return [...prev, { ...base, ...patch, custom: true }];
      });
      setDirty(true);
    },
    [variableCatalog],
  );

  const removeCustomVariable = useCallback((key: string) => {
    setCustomVariables((prev) => prev.filter((v) => v.key !== key));
    setDirty(true);
  }, []);

  // ----- Drag and drop -----
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const onDragStart = useCallback((e: DragStartEvent) => {
    setDrag((e.active.data.current as DragData | undefined) ?? null);
  }, []);

  const onDragEnd = useCallback(
    (e: DragEndEvent) => {
      setDrag(null);
      const from = e.active.data.current as DragData | undefined;
      const to = e.over?.data.current as DropData | undefined;
      if (!from || !to) return;

      if (from.kind === "new-block" || from.kind === "saved-block" || from.kind === "asset") {
        let block: Block;
        if (from.kind === "new-block") block = createBlock(from.type);
        else if (from.kind === "saved-block") block = cloneBlock(from.block);
        else {
          const img = createBlock("image");
          if (img.type === "image") {
            img.src = from.url;
            img.alt = from.alt;
          }
          block = img;
        }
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
              : ((from.preset ? buildPreset(from.preset) : undefined) ??
                createSection(from.widths));
          apply((d) => insertSection(d, section, to.index));
          select({ kind: "section", id: section.id });
        } else if (from.kind === "section") {
          apply((d) => moveSection(d, from.id, to.index));
        }
      }
    },
    [apply, select],
  );

  // ----- Exports & API payload -----
  const exportHtml = useCallback(
    () => renderEmailHtml(doc, { title: subject || name, preheader }),
    [doc, name, preheader, subject],
  );

  const exportText = useCallback(() => renderEmailText(doc), [doc]);

  const exportReactTailwind = useCallback(
    () =>
      renderReactTailwind(doc, {
        name,
        subject,
        preheader,
        variables: variableCatalog,
      }),
    [doc, name, preheader, subject, variableCatalog],
  );

  const buildCurrentPayload = useCallback((): TemplateApiPayload => {
    const id = storedId.current || (templateId === "new" ? "tpl_draft" : templateId);
    return buildTemplateApiPayload({
      id,
      name,
      subject,
      preheader,
      type: templateCategoryType,
      templateType: templateOriginType,
      doc,
      customVariables,
    });
  }, [
    customVariables,
    doc,
    name,
    preheader,
    subject,
    templateCategoryType,
    templateId,
    templateOriginType,
  ]);

  // ----- Manual Persistence & Dummy API Save (auto-save disabled) -----
  const save = useCallback(async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error("Give the template a name before saving.");
      return;
    }
    if (!storedId.current) storedId.current = newTemplateId();

    const payload = buildTemplateApiPayload({
      id: storedId.current,
      name: trimmed,
      subject,
      preheader,
      type: templateCategoryType,
      templateType: templateOriginType,
      doc,
      customVariables,
    });

    const templateRecord: SavedTemplate = {
      id: storedId.current,
      name: trimmed,
      subject,
      preheader,
      type: templateCategoryType,
      templateType: templateOriginType,
      variables: payload.variables,
      customVariables,
      template: payload.template,
      doc,
      updatedAt: new Date().toISOString(),
    };

    if (!saveTemplate(templateRecord)) {
      toast.error("Browser storage is full. Remove large uploaded images and try again.");
      return;
    }

    addTemplateVersion(templateRecord);
    setDirty(false);

    setSaving(true);
    try {
      const response = await saveTemplateApi(payload, isPersistedRef.current);
      isPersistedRef.current = true;
      setLastApiPayload(response.data);
      toast.success("Template saved", {
        description: `Logged ${response.method} ${response.endpoint} (${response.data.variables.length} variables)`,
      });
      if (storedId.current !== templateId) {
        void navigate({
          to: "/templates/$templateId/edit",
          params: { templateId: storedId.current },
          replace: true,
        });
      }
    } finally {
      setSaving(false);
    }
  }, [
    customVariables,
    doc,
    name,
    navigate,
    preheader,
    subject,
    templateCategoryType,
    templateId,
    templateOriginType,
  ]);

  // Warn before closing tab with unsaved changes
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Global keyboard shortcuts
  const shortcutsRef = useRef({ blockAction, pasteAtEnd, save });
  shortcutsRef.current = { blockAction, pasteAtEnd, save };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();
      if (mod && key === "s") {
        e.preventDefault();
        void shortcutsRef.current.save();
        return;
      }
      if (e.defaultPrevented || isTypingTarget(e.target)) return;
      if (mod && (key === "d" || key === "c") && selection?.kind === "block") {
        e.preventDefault();
        shortcutsRef.current.blockAction(selection.id, key === "d" ? "duplicate" : "copy");
        return;
      }
      if (mod && key === "v") {
        if (selection?.kind === "block") shortcutsRef.current.blockAction(selection.id, "paste");
        else shortcutsRef.current.pasteAtEnd();
        return;
      }
      if (mod && key === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (mod && key === "y") {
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

  // ----- Issue navigation & version restore -----
  const goToIssue = useCallback(
    (issue: EmailIssue) => {
      const target = issue.target;
      if (target.kind === "email") {
        setSelection(null);
        setRightTab("email");
        return;
      }
      select({ kind: target.kind, id: target.id });
      document
        .querySelector(`[data-node-id="${target.id}"]`)
        ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    },
    [select],
  );

  const restoreVersion = useCallback(
    (version: TemplateVersion) => {
      setName(version.name);
      setSubject(version.subject);
      setPreheader(version.preheader);
      if (version.type) setTemplateCategoryType(version.type);
      if (version.templateType) setTemplateOriginType(version.templateType);
      if (version.customVariables) setCustomVariables(version.customVariables);
      setSelection(null);
      apply(() => version.doc);
      setDirty(true);
      toast.success("Version restored");
    },
    [apply],
  );

  // ----- Theme & Style helpers -----
  const handleApplyTheme = useCallback(
    (themeId: string) => {
      apply((d) => applyTheme(d, themeId));
      setActiveThemeId(themeId);
      toast.success("Theme applied");
    },
    [apply],
  );

  const handleGlobalStyles = useCallback(
    (patch: Partial<GlobalStyles>) => {
      apply((d) => applyGlobalStyles(d, patch), "global-styles");
    },
    [apply],
  );

  const selectedBlock =
    selection?.kind === "block" ? findBlock(doc, selection.id)?.block : undefined;
  const selectedSection =
    selection?.kind === "section" ? doc.sections.find((s) => s.id === selection.id) : undefined;

  return {
    // Metadata
    name,
    setName: (v: string) => {
      setName(v);
      setDirty(true);
    },
    subject,
    setSubject: (v: string) => {
      setSubject(v);
      setDirty(true);
    },
    preheader,
    setPreheader: (v: string) => {
      setPreheader(v);
      setDirty(true);
    },
    templateCategoryType,
    setTemplateCategoryType: (v: TemplateCategoryType) => {
      setTemplateCategoryType(v);
      setDirty(true);
    },
    templateOriginType,
    setTemplateOriginType: (v: TemplateOriginType) => {
      setTemplateOriginType(v);
      setDirty(true);
    },

    // Document & selection
    doc,
    history,
    dirty,
    saving,
    lastApiPayload,
    usedColors,
    globalStyles,
    activeThemeId,
    selection,
    select,
    selectedBlock,
    selectedSection,

    // Workspace panels & controls
    leftTab,
    setLeftTab,
    toggleLeftTab: (tab: LeftRailTab) => setLeftTab((cur) => (cur === tab ? null : tab)),
    rightTab,
    setRightTab,
    device,
    setDevice,
    zoom,
    setZoom,
    drag,
    setDrag,
    previewOpen,
    setPreviewOpen,
    exportOpen,
    setExportOpen,
    toolbarSlot,
    setToolbarSlot,
    canPaste: clip !== null,
    canPasteStyle: styleClip !== null,

    // Stores & derived lists
    savedBlocks,
    savedSections,
    savedTemplates,
    deleteSavedBlock,
    deleteSavedSection,
    issues,
    versions,

    // Variables
    variableCatalog,
    variableUsages,
    extractedVariables,
    addCustomVariable,
    updateCustomVariable,
    removeCustomVariable,

    // Mutations
    undo,
    redo,
    addBlock,
    addSavedBlock,
    applyOrInsertAsset,
    addSection,
    addSavedSection,
    saveReusableSection,
    applyStarterTemplate,
    applySavedTemplate,
    blockAction,
    updateBlock: (block: Block) => apply((d) => updateBlock(d, block), `block:${block.id}`),
    duplicateSection: (id: string) => {
      const next = duplicateSection(historyRef.current.present, id);
      apply(() => next);
    },
    removeSection: (id: string) => {
      apply((d) => removeSection(d, id));
      setSelection(null);
    },
    updateSection: (id: string, patch: SectionPatch) =>
      apply((d) => updateSection(d, id, patch), `section:${id}`),
    setSectionLayout: (id: string, widths: number[]) =>
      apply((d) => setSectionLayout(d, id, widths)),
    updateColumn: (id: string, col: number, patch: ColumnPatch) =>
      apply((d) => updateColumn(d, id, col, patch), `column:${id}:${col}`),
    resizeColumns: (id: string, col: number, width: number) =>
      apply((d) => resizeColumns(d, id, col, width), `columns:${id}`),
    updateSettings: (patch: Partial<EmailDoc["settings"]>) =>
      apply((d) => ({ ...d, settings: { ...d.settings, ...patch } }), "settings"),
    applyTheme: handleApplyTheme,
    applyGlobalStyles: handleGlobalStyles,
    goToIssue,
    restoreVersion,

    // DnD
    sensors,
    onDragStart,
    onDragEnd,

    // Export & Save
    exportHtml,
    exportText,
    exportReactTailwind,
    buildCurrentPayload,
    save,
  };
}
