import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ChevronDown,
  Code2,
  Copy,
  Download,
  FileCode2,
  FileText,
  Monitor,
  Play,
  Redo2,
  Save,
  Smartphone,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { EmailIssue } from "@/lib/email-builder";
import type { TemplateCategoryType } from "@/lib/email-builder/template-api";
import type { TemplateVariable, VariableUsage } from "@/lib/email-builder/variables";
import type { TemplateVersion } from "@/lib/templates-store";
import type { Device } from "./canvas";
import { downloadTextFile } from "./export-dialog";
import { ChecksButton, HistoryButton } from "./extras";
import { VariablesPopover } from "./variables-popover";

interface TopBarProps {
  name: string;
  templateCategoryType: TemplateCategoryType;
  dirty: boolean;
  saving: boolean;
  canUndo: boolean;
  canRedo: boolean;
  device: Device;
  zoom: number;
  issues: EmailIssue[];
  versions: TemplateVersion[];
  variableCatalog: TemplateVariable[];
  variableUsages: VariableUsage[];
  onNameChange: (name: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onDeviceChange: (device: Device) => void;
  onZoomChange: (zoom: number) => void;
  onGoToIssue: (issue: EmailIssue) => void;
  onRestoreVersion: (version: TemplateVersion) => void;
  onAddVariable: (input: {
    key: string;
    label?: string;
    sampleValue?: string;
    fallback?: string;
  }) => boolean;
  onUpdateVariable: (
    key: string,
    patch: Partial<Pick<TemplateVariable, "label" | "sampleValue" | "fallback">>,
  ) => void;
  onRemoveVariable: (key: string) => void;
  onOpenPreview: () => void;
  onOpenExportDialog: () => void;
  onExportHtml: () => string;
  onExportReactTailwind: () => string;
  onExportText: () => string;
  onSave: () => void;
}

export function TopBar(props: TopBarProps) {
  const slug = (props.name.trim() || "email-template").replace(/[^\w-]+/g, "-").toLowerCase();

  const copyText = (text: string, label: string) => {
    void navigator.clipboard.writeText(text).then(
      () => toast.success(`${label} copied`),
      () => toast.error(`Could not copy ${label.toLowerCase()}.`),
    );
  };

  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-4 border-b border-border bg-background px-3">
      {/* Left: Back, editable template title, quiet metadata */}
      <div className="flex min-w-0 items-center gap-2">
        <Button asChild variant="ghost" size="icon" className="h-8 w-8 shrink-0">
          <Link to="/templates" aria-label="Back to templates" title="Back to templates">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <Input
          aria-label="Template name"
          value={props.name}
          onChange={(e) => props.onNameChange(e.target.value)}
          className="h-8 w-44 border-transparent bg-transparent px-2 text-sm font-semibold shadow-none hover:border-border focus-visible:border-primary sm:w-56"
        />
        <span className="hidden items-center gap-1.5 whitespace-nowrap text-xs text-muted-foreground lg:flex">
          <span className="capitalize">{props.templateCategoryType}</span>
          <span aria-hidden="true">·</span>
          <span>{props.saving ? "Saving…" : props.dirty ? "Unsaved" : "Saved"}</span>
        </span>
      </div>

      {/* Center: Canvas editing controls */}
      <div className="flex shrink-0 items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          aria-label="Undo"
          title="Undo (Ctrl+Z)"
          disabled={!props.canUndo}
          onClick={props.onUndo}
        >
          <Undo2 className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          aria-label="Redo"
          title="Redo (Ctrl+Shift+Z)"
          disabled={!props.canRedo}
          onClick={props.onRedo}
        >
          <Redo2 className="h-4 w-4" />
        </Button>

        <Separator orientation="vertical" className="mx-1 h-5" />

        <ToggleGroup
          type="single"
          size="sm"
          value={props.device}
          onValueChange={(v) => {
            if (v) props.onDeviceChange(v as Device);
          }}
          className="gap-0.5 rounded-md bg-muted p-0.5"
        >
          <ToggleGroupItem
            value="desktop"
            aria-label="Desktop view"
            title="Desktop view"
            className="h-7 w-7 min-w-7 p-0 data-[state=on]:bg-background data-[state=on]:text-foreground data-[state=on]:shadow-xs"
          >
            <Monitor className="h-3.5 w-3.5" />
          </ToggleGroupItem>
          <ToggleGroupItem
            value="mobile"
            aria-label="Mobile view"
            title="Mobile view"
            className="h-7 w-7 min-w-7 p-0 data-[state=on]:bg-background data-[state=on]:text-foreground data-[state=on]:shadow-xs"
          >
            <Smartphone className="h-3.5 w-3.5" />
          </ToggleGroupItem>
        </ToggleGroup>

        <Separator orientation="vertical" className="mx-1 hidden h-5 sm:block" />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="hidden h-8 min-w-14 gap-1 px-2 text-xs tabular-nums sm:inline-flex"
              aria-label={`Zoom ${props.zoom}%`}
            >
              {props.zoom}% <ChevronDown className="h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="center">
            {[50, 75, 90, 100, 110, 125].map((value) => (
              <DropdownMenuItem key={value} onSelect={() => props.onZoomChange(value)}>
                {value}% {value === 100 ? "· Actual size" : ""}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Right: Variables, Checks, History, Preview, Export (React + Tailwind), Save */}
      <div className="flex shrink-0 items-center gap-1">
        <VariablesPopover
          catalog={props.variableCatalog}
          usages={props.variableUsages}
          onAdd={props.onAddVariable}
          onUpdate={props.onUpdateVariable}
          onRemove={props.onRemoveVariable}
        />
        <HistoryButton versions={props.versions} onRestore={props.onRestoreVersion} />
        <ChecksButton issues={props.issues} onGo={props.onGoToIssue} />
        <Button
          variant="ghost"
          size="sm"
          className="h-8 gap-1.5 px-2.5 text-xs whitespace-nowrap"
          onClick={props.onOpenPreview}
        >
          <Play className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Preview</span>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="h-8 gap-1 px-2.5 text-xs whitespace-nowrap"
            >
              Export <ChevronDown className="h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuItem onSelect={props.onOpenExportDialog}>
              <Code2 className="h-4 w-4" /> Open code &amp; API viewer
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>React + Tailwind</DropdownMenuLabel>
            <DropdownMenuItem
              onSelect={() => {
                downloadTextFile(
                  props.onExportReactTailwind(),
                  `${slug}.tsx`,
                  "text/typescript;charset=utf-8",
                );
                toast.success("React + Tailwind component downloaded");
              }}
            >
              <FileCode2 className="h-4 w-4" /> Download React + Tailwind (.tsx)
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => copyText(props.onExportReactTailwind(), "React + Tailwind JSX")}
            >
              <Copy className="h-4 w-4" /> Copy React + Tailwind JSX
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>HTML &amp; Plain text</DropdownMenuLabel>
            <DropdownMenuItem
              onSelect={() =>
                downloadTextFile(props.onExportHtml(), `${slug}.html`, "text/html;charset=utf-8")
              }
            >
              <Download className="h-4 w-4" /> Download HTML (.html)
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => copyText(props.onExportHtml(), "Email HTML")}>
              <Copy className="h-4 w-4" /> Copy HTML
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => downloadTextFile(props.onExportText(), `${slug}.txt`)}
            >
              <FileText className="h-4 w-4" /> Download plain text (.txt)
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button
          size="sm"
          className="h-8 gap-1.5 px-3 text-xs whitespace-nowrap"
          disabled={props.saving}
          onClick={props.onSave}
        >
          <Save className="h-3.5 w-3.5" />
          {props.saving ? "Saving…" : "Save"}
        </Button>
      </div>
    </header>
  );
}
