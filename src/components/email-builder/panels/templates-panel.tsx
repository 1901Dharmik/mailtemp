import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { EMAIL_STARTERS, renderEmailHtml, type EmailStarter } from "@/lib/email-builder";
import type { SavedTemplate } from "@/lib/templates-store";
import { cn } from "@/lib/utils";

export function TemplatesPanel({
  savedTemplates,
  onPickStarter,
  onPickSaved,
}: {
  savedTemplates: SavedTemplate[];
  onPickStarter: (starter: EmailStarter) => void;
  onPickSaved: (template: SavedTemplate) => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "predefined" | "custom">("all");
  const q = query.trim().toLowerCase();

  const starterPreviews = useMemo(
    () =>
      EMAIL_STARTERS.map((starter) => ({
        starter,
        html: renderEmailHtml(starter.build(), { title: starter.label, preheader: "" }),
      })),
    [],
  );

  const visibleStarters = useMemo(() => {
    if (filter === "custom") return [];
    return starterPreviews.filter(
      ({ starter }) => !q || `${starter.label} ${starter.hint}`.toLowerCase().includes(q),
    );
  }, [filter, q, starterPreviews]);

  const visibleCustom = useMemo(() => {
    if (filter === "predefined") return [];
    return savedTemplates.filter(
      (t) => !q || `${t.name} ${t.subject} ${t.type ?? ""}`.toLowerCase().includes(q),
    );
  }, [filter, q, savedTemplates]);

  return (
    <div className="space-y-3 p-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-label="Search templates"
          placeholder="Search templates…"
          className="pl-8"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="flex items-center gap-1 rounded-md bg-muted p-0.5">
        {(["all", "predefined", "custom"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={cn(
              "flex-1 rounded px-2 py-1 text-[10px] font-medium capitalize transition",
              filter === tab
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {visibleCustom.length > 0 ? (
        <div className="space-y-2">
          <div className="text-[11px] font-semibold text-foreground">Custom templates</div>
          {visibleCustom.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onPickSaved(item)}
              aria-label={`Load custom template ${item.name}`}
              className="group block w-full overflow-hidden rounded-md border border-border bg-background text-left transition hover:border-primary"
            >
              <div className="relative h-24 overflow-hidden bg-muted">
                <iframe
                  title={`${item.name} preview`}
                  sandbox=""
                  tabIndex={-1}
                  aria-hidden
                  srcDoc={renderEmailHtml(item.doc, { title: item.name, preheader: "" })}
                  className="pointer-events-none h-[320px] w-[285%] origin-top-left scale-[0.35] border-0"
                />
              </div>
              <div className="px-2.5 py-2">
                <div className="truncate text-xs font-medium text-foreground">{item.name}</div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                  <span className="capitalize">{item.type ?? "marketing"}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.variables?.length ?? 0} vars</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      ) : null}

      {visibleStarters.length > 0 ? (
        <div className="space-y-2">
          <div className="text-[11px] font-semibold text-foreground">Predefined starters</div>
          {visibleStarters.map(({ starter, html }) => (
            <button
              key={starter.id}
              type="button"
              onClick={() => onPickStarter(starter)}
              aria-label={`Load ${starter.label} starter template`}
              className="group block w-full overflow-hidden rounded-md border border-border bg-background text-left transition hover:border-primary"
            >
              <div className="relative h-28 overflow-hidden bg-muted">
                <iframe
                  title={`${starter.label} starter preview`}
                  sandbox=""
                  tabIndex={-1}
                  aria-hidden
                  srcDoc={html}
                  className="pointer-events-none h-[360px] w-[285%] origin-top-left scale-[0.35] border-0"
                />
              </div>
              <div className="px-2.5 py-2">
                <div className="text-xs font-medium text-foreground">{starter.label}</div>
                <div className="mt-0.5 line-clamp-1 text-[10px] text-muted-foreground">
                  {starter.hint}
                </div>
              </div>
            </button>
          ))}
        </div>
      ) : null}

      {!visibleStarters.length && !visibleCustom.length ? (
        <p className="py-8 text-center text-xs text-muted-foreground">No matching templates.</p>
      ) : null}
    </div>
  );
}
