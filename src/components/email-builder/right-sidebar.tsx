import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type {
  Block,
  ColumnPatch,
  EmailSettings,
  GlobalStyles,
  Section,
  SectionPatch,
} from "@/lib/email-builder";
import type { TemplateCategoryType, TemplateOriginType } from "@/lib/email-builder/template-api";
import type { VariableUsage } from "@/lib/email-builder/variables";
import { BlockInspector, EmptyInspector } from "./inspector/block-inspector";
import { EmailInspector } from "./inspector/email-inspector";
import { SectionInspector } from "./inspector/section-inspector";
import { ThemeInspector } from "./inspector/theme-inspector";
import type { RightInspectorTab } from "./use-email-builder";

interface RightSidebarProps {
  activeTab: RightInspectorTab;
  onTabChange: (tab: RightInspectorTab) => void;
  selectedBlock?: Block;
  selectedSection?: Section;
  subject: string;
  preheader: string;
  templateCategoryType: TemplateCategoryType;
  templateOriginType: TemplateOriginType;
  settings: EmailSettings;
  globalStyles: GlobalStyles;
  activeThemeId: string | null;
  variableUsages: VariableUsage[];
  onChangeBlock: (block: Block) => void;
  onChangeSection: (id: string, patch: SectionPatch) => void;
  onLayoutSection: (id: string, widths: number[]) => void;
  onChangeColumn: (id: string, col: number, patch: ColumnPatch) => void;
  onSubject: (value: string) => void;
  onPreheader: (value: string) => void;
  onCategoryType: (value: TemplateCategoryType) => void;
  onOriginType: (value: TemplateOriginType) => void;
  onSettings: (patch: Partial<EmailSettings>) => void;
  onApplyTheme: (themeId: string) => void;
  onGlobalStyles: (patch: Partial<GlobalStyles>) => void;
}

export function RightSidebar(props: RightSidebarProps) {
  return (
    <aside
      aria-label="Inspector"
      className="fg-panel flex h-full w-full min-w-0 flex-col bg-background"
    >
      <Tabs
        value={props.activeTab}
        onValueChange={(v) => props.onTabChange(v as RightInspectorTab)}
        className="flex min-h-0 flex-1 flex-col gap-0"
      >
        <div className="flex h-10 shrink-0 items-center border-b border-border px-2">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="design">Design</TabsTrigger>
            <TabsTrigger value="email">Email</TabsTrigger>
            <TabsTrigger value="theme">Theme</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="design" className="mt-0 min-h-0 flex-1 overflow-hidden">
          <ScrollArea className="h-full w-full [&_[data-radix-scroll-area-viewport]>div]:!block">
            {props.selectedBlock ? (
              <BlockInspector
                key={props.selectedBlock.id}
                block={props.selectedBlock}
                onChange={props.onChangeBlock}
              />
            ) : props.selectedSection ? (
              <SectionInspector
                key={props.selectedSection.id}
                section={props.selectedSection}
                onChange={(patch) => props.onChangeSection(props.selectedSection!.id, patch)}
                onLayout={(widths) => props.onLayoutSection(props.selectedSection!.id, widths)}
                onColumn={(col, patch) =>
                  props.onChangeColumn(props.selectedSection!.id, col, patch)
                }
              />
            ) : (
              <EmptyInspector
                onOpenEmail={() => props.onTabChange("email")}
                onOpenTheme={() => props.onTabChange("theme")}
              />
            )}
          </ScrollArea>
        </TabsContent>

        <TabsContent value="email" className="mt-0 min-h-0 flex-1 overflow-hidden">
          <ScrollArea className="h-full w-full [&_[data-radix-scroll-area-viewport]>div]:!block">
            <EmailInspector
              subject={props.subject}
              preheader={props.preheader}
              templateCategoryType={props.templateCategoryType}
              templateOriginType={props.templateOriginType}
              settings={props.settings}
              variableUsages={props.variableUsages}
              onSubject={props.onSubject}
              onPreheader={props.onPreheader}
              onCategoryType={props.onCategoryType}
              onOriginType={props.onOriginType}
              onSettings={props.onSettings}
            />
          </ScrollArea>
        </TabsContent>

        <TabsContent value="theme" className="mt-0 min-h-0 flex-1 overflow-hidden">
          <ScrollArea className="h-full w-full [&_[data-radix-scroll-area-viewport]>div]:!block">
            <ThemeInspector
              activeThemeId={props.activeThemeId}
              settings={props.settings}
              globalStyles={props.globalStyles}
              onApplyTheme={props.onApplyTheme}
              onSettings={props.onSettings}
              onGlobalStyles={props.onGlobalStyles}
            />
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </aside>
  );
}
