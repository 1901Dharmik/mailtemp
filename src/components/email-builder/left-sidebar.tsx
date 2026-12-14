import {
  Boxes,
  Image as ImageIcon,
  Layers as LayersIcon,
  LayoutTemplate,
  PanelLeftClose,
  Rows3,
  Shapes,
  type LucideIcon,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Block, BlockType, EmailDoc, EmailStarter, Section } from "@/lib/email-builder";
import type { SavedBlock } from "@/lib/saved-blocks-store";
import type { SavedSection } from "@/lib/saved-sections-store";
import type { SavedTemplate } from "@/lib/templates-store";
import { cn } from "@/lib/utils";
import type { Selection } from "./canvas";
import { Layers } from "./layers";
import { AssetsPanel } from "./panels/assets-panel";
import { BlocksPanel } from "./panels/blocks-panel";
import { ElementsPanel } from "./panels/elements-panel";
import { SectionsPanel } from "./panels/sections-panel";
import { TemplatesPanel } from "./panels/templates-panel";
import type { LeftRailTab } from "./use-email-builder";

const RAIL_ITEMS: Array<{ id: LeftRailTab; label: string; icon: LucideIcon }> = [
  { id: "elements", label: "Elements", icon: Shapes },
  { id: "blocks", label: "Blocks", icon: Boxes },
  { id: "sections", label: "Sections", icon: Rows3 },
  { id: "assets", label: "Assets", icon: ImageIcon },
  { id: "templates", label: "Templates", icon: LayoutTemplate },
  { id: "layers", label: "Layers", icon: LayersIcon },
];

const PANEL_TITLES: Record<LeftRailTab, string> = {
  elements: "Elements",
  blocks: "Blocks",
  sections: "Sections",
  assets: "Assets",
  templates: "Templates",
  layers: "Layers",
};

interface LeftIconRailProps {
  activeTab: LeftRailTab | null;
  onToggleTab: (tab: LeftRailTab) => void;
}

/** Fixed slim Figma-style vertical icon rail sitting to the left of the resizable workspace. */
export function LeftIconRail({ activeTab, onToggleTab }: LeftIconRailProps) {
  return (
    <nav
      data-testid="left-rail"
      aria-label="Library navigation"
      className="flex w-16 shrink-0 flex-col items-center gap-1 border-r border-border bg-background px-1.5 py-2"
    >
      {RAIL_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            aria-label={item.label}
            aria-pressed={active}
            onClick={() => onToggleTab(item.id)}
            className={cn(
              "flex w-full flex-col items-center justify-center gap-1 rounded-md py-2 text-[10px] font-medium transition",
              active
                ? "bg-primary-light text-primary-hover"
                : "text-neutral-content hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="leading-none">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

interface LeftDrawerProps {
  activeTab: LeftRailTab;
  onCloseDrawer: () => void;
  doc: EmailDoc;
  selection: Selection;
  onSelect: (selection: Selection) => void;
  onAddBlock: (type: BlockType) => void;
  onAddSection: (widths: number[], preset?: string) => void;
  savedBlocks: SavedBlock[];
  savedSections: SavedSection[];
  savedTemplates: SavedTemplate[];
  onAddSavedBlock: (block: Block) => void;
  onDeleteSavedBlock: (id: string) => void;
  onAddSavedSection: (section: Section) => void;
  onDeleteSavedSection: (id: string) => void;
  onUseAsset: (url: string, alt: string) => void;
  onPickStarter: (starter: EmailStarter) => void;
  onPickSavedTemplate: (template: SavedTemplate) => void;
}

/** Resizable left sidebar drawer backed by shadcn ScrollArea. */
export function LeftDrawer(props: LeftDrawerProps) {
  const { activeTab, onCloseDrawer } = props;

  return (
    <aside
      aria-label={`${PANEL_TITLES[activeTab]} panel`}
      className="fg-panel flex h-full w-full min-w-0 flex-col bg-background"
    >
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-border px-3">
        <span className="truncate text-xs font-semibold text-foreground">
          {PANEL_TITLES[activeTab]}
        </span>
        <button
          type="button"
          aria-label={`Collapse ${PANEL_TITLES[activeTab]} panel`}
          title="Collapse panel"
          onClick={onCloseDrawer}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
          <PanelLeftClose className="h-3.5 w-3.5" />
        </button>
      </div>

      <ScrollArea className="min-h-0 flex-1 [&_[data-radix-scroll-area-viewport]>div]:!block">
        {activeTab === "elements" ? <ElementsPanel onAddBlock={props.onAddBlock} /> : null}
        {activeTab === "blocks" ? (
          <BlocksPanel
            onAddBlock={props.onAddBlock}
            savedBlocks={props.savedBlocks}
            onAddSaved={props.onAddSavedBlock}
            onDeleteSaved={props.onDeleteSavedBlock}
          />
        ) : null}
        {activeTab === "sections" ? (
          <SectionsPanel
            onAddSection={props.onAddSection}
            savedSections={props.savedSections}
            onAddSavedSection={props.onAddSavedSection}
            onDeleteSavedSection={props.onDeleteSavedSection}
          />
        ) : null}
        {activeTab === "assets" ? <AssetsPanel onUseAsset={props.onUseAsset} /> : null}
        {activeTab === "templates" ? (
          <TemplatesPanel
            savedTemplates={props.savedTemplates}
            onPickStarter={props.onPickStarter}
            onPickSaved={props.onPickSavedTemplate}
          />
        ) : null}
        {activeTab === "layers" ? (
          <Layers
            doc={props.doc}
            selection={props.selection}
            onSelect={(next) => {
              props.onSelect(next);
              if (next) {
                document
                  .querySelector(`[data-node-id="${next.id}"]`)
                  ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
              }
            }}
          />
        ) : null}
      </ScrollArea>
    </aside>
  );
}
