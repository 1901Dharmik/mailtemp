import { DndContext, DragOverlay } from "@dnd-kit/core";
import { Monitor, Smartphone } from "lucide-react";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Canvas } from "./canvas";
import { nearestSlot } from "./dnd";
import { ExportDialog } from "./export-dialog";
import { TemplateVariablesProvider, UsedColorsProvider } from "./fields";
import { LeftDrawer, LeftIconRail } from "./left-sidebar";
import { PreviewDialog } from "./preview-dialog";
import { RightSidebar } from "./right-sidebar";
import { TopBar } from "./top-bar";
import { useEmailBuilder } from "./use-email-builder";

/**
 * Email Template Studio
 * Clean, modular orchestration layer using shadcn ResizablePanelGroup and ScrollArea.
 */
export default function EmailBuilder({ templateId }: { templateId: string }) {
  const b = useEmailBuilder(templateId);

  return (
    <DndContext
      sensors={b.sensors}
      collisionDetection={nearestSlot}
      onDragStart={b.onDragStart}
      onDragEnd={b.onDragEnd}
      onDragCancel={() => b.setDrag(null)}
    >
      <UsedColorsProvider value={b.usedColors}>
        <TemplateVariablesProvider value={b.variableCatalog}>
          <div className="flex h-screen flex-col overflow-hidden bg-canvas text-foreground">
            <TopBar
              name={b.name}
              templateCategoryType={b.templateCategoryType}
              dirty={b.dirty}
              saving={b.saving}
              canUndo={b.history.past.length > 0}
              canRedo={b.history.future.length > 0}
              device={b.device}
              zoom={b.zoom}
              issues={b.issues}
              versions={b.versions}
              variableCatalog={b.variableCatalog}
              variableUsages={b.variableUsages}
              onNameChange={b.setName}
              onUndo={b.undo}
              onRedo={b.redo}
              onDeviceChange={b.setDevice}
              onZoomChange={b.setZoom}
              onGoToIssue={b.goToIssue}
              onRestoreVersion={b.restoreVersion}
              onAddVariable={b.addCustomVariable}
              onUpdateVariable={b.updateCustomVariable}
              onRemoveVariable={b.removeCustomVariable}
              onOpenPreview={() => b.setPreviewOpen(true)}
              onOpenExportDialog={() => b.setExportOpen(true)}
              onExportHtml={b.exportHtml}
              onExportReactTailwind={b.exportReactTailwind}
              onExportText={b.exportText}
              onSave={() => void b.save()}
            />

            <div className="flex min-h-0 flex-1 overflow-hidden">
              <LeftIconRail activeTab={b.leftTab} onToggleTab={b.toggleLeftTab} />

              <ResizablePanelGroup orientation="horizontal" className="min-h-0 min-w-0 flex-1">
                {b.leftTab ? (
                  <>
                    <ResizablePanel
                      id="left-drawer"
                      defaultSize={264}
                      minSize={220}
                      maxSize={420}
                      className="flex min-w-0 flex-col"
                    >
                      <LeftDrawer
                        activeTab={b.leftTab}
                        onCloseDrawer={() => b.setLeftTab(null)}
                        doc={b.doc}
                        selection={b.selection}
                        onSelect={b.select}
                        onAddBlock={b.addBlock}
                        onAddSection={b.addSection}
                        savedBlocks={b.savedBlocks}
                        savedSections={b.savedSections}
                        savedTemplates={b.savedTemplates}
                        onAddSavedBlock={b.addSavedBlock}
                        onDeleteSavedBlock={b.deleteSavedBlock}
                        onAddSavedSection={b.addSavedSection}
                        onDeleteSavedSection={b.deleteSavedSection}
                        onUseAsset={b.applyOrInsertAsset}
                        onPickStarter={b.applyStarterTemplate}
                        onPickSavedTemplate={b.applySavedTemplate}
                      />
                    </ResizablePanel>
                    <ResizableHandle withHandle className="transition-colors hover:bg-primary/40" />
                  </>
                ) : null}

                <ResizablePanel
                  id="canvas-stage"
                  minSize={360}
                  className="relative flex min-w-0 flex-col"
                >
                  <main className="relative flex h-full min-h-0 min-w-0 flex-1 flex-col">
                    <div ref={b.setToolbarSlot} className="shrink-0 bg-background" />
                    <ScrollArea className="min-h-0 flex-1">
                      <div className="min-h-full px-6 pb-16 pt-6" onClick={() => b.select(null)}>
                        <div
                          data-testid="canvas-zoom-layer"
                          className="mx-auto w-fit max-w-full"
                          style={{ zoom: b.zoom / 100 }}
                        >
                          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-neutral-content">
                            {b.device === "desktop" ? (
                              <Monitor className="h-3.5 w-3.5 text-primary" />
                            ) : (
                              <Smartphone className="h-3.5 w-3.5 text-primary" />
                            )}
                            <span className="truncate text-foreground">
                              {b.name.trim() || "Untitled email"}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums text-muted-foreground">
                              {b.device === "desktop"
                                ? `${b.doc.settings.width}px desktop`
                                : "375px mobile"}
                            </span>
                          </div>

                          <div
                            data-testid="email-frame"
                            className="px-4 pb-12 shadow-frame"
                            style={{
                              background: b.doc.settings.bodyBackground,
                              paddingTop: b.doc.settings.outerPadding,
                            }}
                          >
                            <Canvas
                              doc={b.doc}
                              device={b.device}
                              selection={b.selection}
                              dragging={b.drag !== null}
                              toolbarSlot={b.toolbarSlot}
                              onSelect={b.select}
                              onChangeBlock={b.updateBlock}
                              canPaste={b.canPaste}
                              canPasteStyle={b.canPasteStyle}
                              onBlockAction={b.blockAction}
                              onDuplicateSection={b.duplicateSection}
                              onSaveSection={b.saveReusableSection}
                              onRemoveSection={b.removeSection}
                              onAddSection={b.addSection}
                              onResizeColumns={b.resizeColumns}
                              onResizeSection={b.updateSection}
                            />
                          </div>
                        </div>
                      </div>
                      <ScrollBar orientation="horizontal" />
                    </ScrollArea>
                  </main>
                </ResizablePanel>

                <ResizableHandle withHandle className="transition-colors hover:bg-primary/40" />

                <ResizablePanel
                  id="right-inspector"
                  defaultSize={300}
                  minSize={260}
                  maxSize={440}
                  className="flex min-w-0 flex-col"
                >
                  <RightSidebar
                    activeTab={b.rightTab}
                    onTabChange={b.setRightTab}
                    selectedBlock={b.selectedBlock}
                    selectedSection={b.selectedSection}
                    subject={b.subject}
                    preheader={b.preheader}
                    templateCategoryType={b.templateCategoryType}
                    templateOriginType={b.templateOriginType}
                    settings={b.doc.settings}
                    globalStyles={b.globalStyles}
                    activeThemeId={b.activeThemeId}
                    variableUsages={b.variableUsages}
                    onChangeBlock={b.updateBlock}
                    onChangeSection={b.updateSection}
                    onLayoutSection={b.setSectionLayout}
                    onChangeColumn={b.updateColumn}
                    onSubject={b.setSubject}
                    onPreheader={b.setPreheader}
                    onCategoryType={b.setTemplateCategoryType}
                    onOriginType={b.setTemplateOriginType}
                    onSettings={b.updateSettings}
                    onApplyTheme={b.applyTheme}
                    onGlobalStyles={b.applyGlobalStyles}
                  />
                </ResizablePanel>
              </ResizablePanelGroup>
            </div>
          </div>

          <DragOverlay dropAnimation={null}>
            {b.drag ? (
              <div className="inline-flex cursor-grabbing items-center gap-2 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground shadow-lg">
                {b.drag.label}
              </div>
            ) : null}
          </DragOverlay>

          <PreviewDialog
            open={b.previewOpen}
            onOpenChange={b.setPreviewOpen}
            html={b.exportHtml()}
            subject={b.subject}
            preheader={b.preheader}
            variables={b.variableCatalog}
          />

          <ExportDialog
            open={b.exportOpen}
            onOpenChange={b.setExportOpen}
            templateName={b.name}
            reactTailwindCode={b.exportReactTailwind()}
            htmlCode={b.exportHtml()}
            plainText={b.exportText()}
            apiPayload={b.buildCurrentPayload()}
          />
        </TemplateVariablesProvider>
      </UsedColorsProvider>
    </DndContext>
  );
}
