import { useMemo, useState } from "react";
import { Check, Code2, Copy, Download, FileCode2, FileJson, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { TemplateApiPayload } from "@/lib/email-builder/template-api";

export function downloadTextFile(
  content: string,
  filename: string,
  mime = "text/plain;charset=utf-8",
) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

interface ExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  templateName: string;
  reactTailwindCode: string;
  htmlCode: string;
  plainText: string;
  apiPayload: TemplateApiPayload;
}

export function ExportDialog({
  open,
  onOpenChange,
  templateName,
  reactTailwindCode,
  htmlCode,
  plainText,
  apiPayload,
}: ExportDialogProps) {
  const [tab, setTab] = useState<"react" | "html" | "text" | "api">("react");
  const [copied, setCopied] = useState(false);

  const safeSlug = (templateName.trim() || "email-template").replace(/[^\w-]+/g, "-").toLowerCase();

  const apiJson = useMemo(() => JSON.stringify(apiPayload, null, 2), [apiPayload]);

  const activeSpec = {
    react: {
      code: reactTailwindCode,
      filename: `${safeSlug}.tsx`,
      mime: "text/typescript;charset=utf-8",
      label: "React + Tailwind TSX",
    },
    html: {
      code: htmlCode,
      filename: `${safeSlug}.html`,
      mime: "text/html;charset=utf-8",
      label: "HTML email",
    },
    text: {
      code: plainText,
      filename: `${safeSlug}.txt`,
      mime: "text/plain;charset=utf-8",
      label: "Plain text",
    },
    api: {
      code: apiJson,
      filename: `${safeSlug}-payload.json`,
      mime: "application/json;charset=utf-8",
      label: "API payload JSON",
    },
  }[tab];

  const handleCopy = () => {
    void navigator.clipboard.writeText(activeSpec.code).then(
      () => {
        setCopied(true);
        toast.success(`${activeSpec.label} copied`);
        setTimeout(() => setCopied(false), 1500);
      },
      () => toast.error("Could not copy to clipboard."),
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[88vh] flex-col gap-4 sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Export template</DialogTitle>
          <DialogDescription>
            Export as a typed React + Tailwind component, production HTML, plain text, or inspect
            the clean API storage payload.
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={tab}
          onValueChange={(v) => setTab(v as typeof tab)}
          className="flex min-h-0 flex-1 flex-col gap-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <TabsList>
              <TabsTrigger value="react" className="gap-1.5 text-xs">
                <FileCode2 className="h-3.5 w-3.5" /> React + Tailwind
              </TabsTrigger>
              <TabsTrigger value="html" className="gap-1.5 text-xs">
                <Code2 className="h-3.5 w-3.5" /> HTML
              </TabsTrigger>
              <TabsTrigger value="text" className="gap-1.5 text-xs">
                <FileText className="h-3.5 w-3.5" /> Plain text
              </TabsTrigger>
              <TabsTrigger value="api" className="gap-1.5 text-xs">
                <FileJson className="h-3.5 w-3.5" /> API payload
              </TabsTrigger>
            </TabsList>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs"
                onClick={handleCopy}
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-success-content" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copied ? "Copied" : "Copy"}
              </Button>
              <Button
                size="sm"
                className="h-8 gap-1.5 text-xs"
                onClick={() =>
                  downloadTextFile(activeSpec.code, activeSpec.filename, activeSpec.mime)
                }
              >
                <Download className="h-3.5 w-3.5" /> Download {activeSpec.filename}
              </Button>
            </div>
          </div>

          <TabsContent value={tab} className="mt-0 min-h-0 flex-1 overflow-hidden">
            <ScrollArea className="h-[54vh] w-full rounded-lg border border-border bg-neutral-950">
              <pre className="p-4 font-mono text-xs leading-relaxed text-neutral-100">
                <code>{activeSpec.code}</code>
              </pre>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
