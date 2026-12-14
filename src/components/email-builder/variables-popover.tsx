import { useState } from "react";
import { Braces, Check, Copy, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  formatVariableToken,
  normalizeVariableKey,
  type TemplateVariable,
  type VariableUsage,
} from "@/lib/email-builder/variables";
import { cn } from "@/lib/utils";

interface VariablesPopoverProps {
  catalog: TemplateVariable[];
  usages: VariableUsage[];
  onAdd: (input: {
    key: string;
    label?: string;
    sampleValue?: string;
    fallback?: string;
  }) => boolean;
  onUpdate: (
    key: string,
    patch: Partial<Pick<TemplateVariable, "label" | "sampleValue" | "fallback">>,
  ) => void;
  onRemove: (key: string) => void;
}

export function VariablesPopover({
  catalog,
  usages,
  onAdd,
  onUpdate,
  onRemove,
}: VariablesPopoverProps) {
  const [newKey, setNewKey] = useState("");
  const [newSample, setNewSample] = useState("");
  const [newFallback, setNewFallback] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const usageMap = new Map(usages.map((u) => [u.key, u]));
  const unknownUsages = usages.filter((u) => !u.known);

  const handleCopy = (key: string) => {
    const token = formatVariableToken(key);
    void navigator.clipboard.writeText(token).then(
      () => {
        setCopiedKey(key);
        toast.success(`Copied ${token}`);
        setTimeout(() => setCopiedKey((c) => (c === key ? null : c)), 1400);
      },
      () => toast.error("Could not copy variable."),
    );
  };

  const handleAdd = () => {
    if (!newKey.trim()) return;
    const ok = onAdd({
      key: newKey,
      sampleValue: newSample,
      fallback: newFallback,
    });
    if (ok) {
      setNewKey("");
      setNewSample("");
      setNewFallback("");
    }
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 gap-1.5 px-2.5 text-xs"
          aria-label={`Manage variables, ${usages.length} used`}
        >
          <Braces className="h-3.5 w-3.5" />
          <span>Variables</span>
          <span className="tabular-nums text-muted-foreground">{usages.length}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-96 p-0">
        <div className="border-b border-border px-3.5 py-2.5">
          <div className="text-xs font-semibold text-foreground">Template variables</div>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Define custom variables, configure preview values, and copy tokens to paste anywhere.
          </p>
        </div>

        <ScrollArea className="h-[420px] [&_[data-radix-scroll-area-viewport]>div]:!block">
          <div className="space-y-3 p-3.5">
            {/* Quick fix for undefined variables found in the template */}
            {unknownUsages.length > 0 ? (
              <div className="space-y-1.5 rounded-md border border-error-content/30 bg-error-bg p-2.5">
                <div className="text-[11px] font-semibold text-error-header">
                  Undefined variables in template
                </div>
                {unknownUsages.map((u) => (
                  <div key={u.key} className="flex items-center justify-between gap-2 text-xs">
                    <code className="font-mono text-error-content">{`{{${u.key}}}`}</code>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-6 px-2 text-[11px]"
                      onClick={() => onAdd({ key: u.key, sampleValue: u.key.replace(/_/g, " ") })}
                    >
                      Define variable
                    </Button>
                  </div>
                ))}
              </div>
            ) : null}

            {/* Add new custom variable */}
            <div className="space-y-2 rounded-md border border-border bg-muted/30 p-2.5">
              <div className="text-[11px] font-semibold text-foreground">Add custom variable</div>
              <div className="grid grid-cols-2 gap-1.5">
                <Input
                  aria-label="New variable key"
                  placeholder="e.g. promo_code"
                  value={newKey}
                  className="h-8 font-mono text-xs"
                  onChange={(e) => setNewKey(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleAdd();
                  }}
                />
                <Input
                  aria-label="New variable sample value"
                  placeholder="Sample (e.g. Pro)"
                  value={newSample}
                  className="h-8 text-xs"
                  onChange={(e) => setNewSample(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleAdd();
                  }}
                />
              </div>
              <div className="flex items-center gap-1.5">
                <Input
                  aria-label="New variable fallback value"
                  placeholder="Fallback if empty (optional)"
                  value={newFallback}
                  className="h-8 flex-1 text-xs"
                  onChange={(e) => setNewFallback(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleAdd();
                  }}
                />
                <Button
                  size="sm"
                  className="h-8 shrink-0 gap-1 px-2.5 text-xs"
                  disabled={!normalizeVariableKey(newKey)}
                  onClick={handleAdd}
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </Button>
              </div>
            </div>

            <Separator />

            {/* Variable catalog */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-semibold text-foreground">
                <span>Available variables</span>
                <span className="font-normal tabular-nums text-muted-foreground">
                  {catalog.length} total
                </span>
              </div>
              <div className="space-y-1.5">
                {catalog.map((variable) => {
                  const usedCount = usageMap.get(variable.key)?.count ?? 0;
                  const copied = copiedKey === variable.key;
                  return (
                    <div
                      key={variable.key}
                      className={cn(
                        "rounded-md border p-2 transition",
                        usedCount > 0 ? "border-primary/40 bg-primary-light/25" : "border-border",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <code className="truncate font-mono text-[11px] font-medium text-foreground">
                            {`{{${variable.key}}}`}
                          </code>
                          {usedCount > 0 ? (
                            <span className="text-[10px] font-medium tabular-nums text-primary-hover">
                              · {usedCount}×
                            </span>
                          ) : null}
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Copy ${variable.key}`}
                            title="Copy token"
                            onClick={() => handleCopy(variable.key)}
                            className="inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
                          >
                            {copied ? (
                              <Check className="h-3 w-3 text-success-content" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                          {variable.custom ? (
                            <button
                              type="button"
                              aria-label={`Delete variable ${variable.key}`}
                              title="Delete custom variable"
                              onClick={() => onRemove(variable.key)}
                              className="inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-error-bg hover:text-error-content"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          ) : null}
                        </div>
                      </div>
                      <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                        <Input
                          aria-label={`${variable.key} preview value`}
                          value={variable.sampleValue}
                          placeholder="Preview value"
                          className="h-7 text-[11px]"
                          onChange={(e) => onUpdate(variable.key, { sampleValue: e.target.value })}
                        />
                        <Input
                          aria-label={`${variable.key} fallback value`}
                          value={variable.fallback}
                          placeholder="Fallback"
                          className="h-7 text-[11px]"
                          onChange={(e) => onUpdate(variable.key, { fallback: e.target.value })}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
