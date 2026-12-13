import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Copy,
  LayoutTemplate,
  MoreHorizontal,
  Plus,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { renderEmailHtml, starterDoc } from "@/lib/email-builder";
import { templates, type Template } from "@/lib/mock-data";
import {
  deleteTemplate,
  duplicateTemplate,
  saveTemplate,
  useSavedTemplates,
  type SavedTemplate,
} from "@/lib/templates-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/templates")({
  head: () => ({
    meta: [
      { title: "Templates · Sajivan Mail" },
      {
        name: "description",
        content:
          "Reusable email templates — promotional, transactional, newsletters and lifecycle emails, on-brand.",
      },
      { property: "og:title", content: "Templates · Sajivan Mail" },
      {
        property: "og:description",
        content:
          "Reusable email templates — promotional, transactional, newsletters and lifecycle emails, on-brand.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TemplatesPage,
});

function DesignThumbnail({ template }: { template: SavedTemplate }) {
  return (
    <div className="relative h-40 overflow-hidden bg-muted">
      <iframe
        title={`${template.name} preview`}
        sandbox=""
        tabIndex={-1}
        aria-hidden
        srcDoc={renderEmailHtml(template.doc, { title: template.name, preheader: "" })}
        className="pointer-events-none h-[400px] w-[250%] origin-top-left scale-[0.4] border-0"
      />
    </div>
  );
}

function sampleDesign(sample: Template): SavedTemplate {
  return {
    id: sample.id,
    name: sample.name,
    subject: "Hi {{first_name}}, a little something from Sajivan",
    preheader: "Hand-picked for you this week.",
    doc: starterDoc(sample.name),
    updatedAt: sample.updatedAt,
  };
}

type TemplateListItem = {
  id: string;
  name: string;
  category: Template["category"] | "My template";
  updatedAt: string;
  favorite: boolean;
  design: SavedTemplate;
  custom: boolean;
};

function TemplatesPage() {
  const saved = useSavedTemplates();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sort, setSort] = useState<"recent" | "name">("recent");
  const [deleteItem, setDeleteItem] = useState<TemplateListItem | null>(null);

  const items = useMemo<TemplateListItem[]>(() => {
    const sampleIds = new Set(templates.map((template) => template.id));
    const custom = saved.filter((template) => !sampleIds.has(template.id));
    const edited = new Map(saved.filter((template) => sampleIds.has(template.id)).map((t) => [t.id, t]));
    return [
      ...custom.map((template) => ({
        id: template.id,
        name: template.name,
        category: "My template" as const,
        updatedAt: template.updatedAt,
        favorite: template.favorite ?? false,
        design: template,
        custom: true,
      })),
      ...templates.map((sample) => {
        const design = edited.get(sample.id) ?? sampleDesign(sample);
        return {
          id: sample.id,
          name: design.name,
          category: sample.category,
          updatedAt: design.updatedAt,
          favorite: design.favorite ?? false,
          design,
          custom: false,
        };
      }),
    ];
  }, [saved]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((item) => !q || `${item.name} ${item.category} ${item.design.subject}`.toLowerCase().includes(q))
      .filter((item) => category === "all" || item.category === category)
      .filter((item) => !favoritesOnly || item.favorite)
      .sort((a, b) =>
        sort === "name"
          ? a.name.localeCompare(b.name)
          : Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
      );
  }, [items, query, category, favoritesOnly, sort]);

  const toggleFavorite = (item: TemplateListItem) => {
    const favorite = !item.favorite;
    if (saveTemplate({ ...item.design, favorite, updatedAt: new Date().toISOString() }))
      toast.success(favorite ? "Added to favourites" : "Removed from favourites");
    else toast.error("This browser has no room left to save that change.");
  };

  const duplicate = (item: TemplateListItem) => {
    const copy = duplicateTemplate(item.design);
    if (copy) toast.success(`${copy.name} created`);
    else toast.error("This browser has no room left to duplicate the template.");
  };

  return (
    <AppShell>
      <PageHeader
        title="Templates"
        description="Reusable, on-brand designs for every kind of email."
        actions={
          <Button asChild size="sm" className="gap-1">
            <Link to="/templates/$templateId/edit" params={{ templateId: "new" }}>
              <Plus className="h-4 w-4" /> New template
            </Link>
          </Button>
        }
      />

      <div className="mb-5 flex flex-col gap-3 rounded-lg border border-border bg-card p-3 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search templates"
            placeholder="Search by name, subject or category"
            className="pl-9"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger aria-label="Template category" className="w-full sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["all", "My template", "Promotional", "Transactional", "Newsletter", "Lifecycle"].map(
                (value) => (
                  <SelectItem key={value} value={value}>
                    {value === "all" ? "All categories" : value}
                  </SelectItem>
                ),
              )}
            </SelectContent>
          </Select>
          <Button
            variant={favoritesOnly ? "default" : "outline"}
            className="gap-2"
            aria-pressed={favoritesOnly}
            onClick={() => setFavoritesOnly((value) => !value)}
          >
            <Star className={cn("h-4 w-4", favoritesOnly && "fill-current")} /> Favourites
          </Button>
          <Select value={sort} onValueChange={(value) => setSort(value as "recent" | "name")}>
            <SelectTrigger aria-label="Sort templates" className="w-full sm:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recent">Recently updated</SelectItem>
              <SelectItem value="name">Name A–Z</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="mb-3 text-xs text-muted-foreground">
        Showing {visible.length} of {items.length} templates
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {!query && category === "all" && !favoritesOnly ? (
          <Link
            to="/templates/$templateId/edit"
            params={{ templateId: "new" }}
            className="flex min-h-[260px] cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-border bg-muted/20 text-muted-foreground transition hover:border-primary hover:bg-primary/5 hover:text-primary"
          >
            <div className="flex flex-col items-center gap-2 p-6 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Plus className="h-6 w-6" />
              </div>
              <div className="text-sm font-semibold">Start from blank</div>
              <p className="text-xs">Drag and drop elements to design your email.</p>
            </div>
          </Link>
        ) : null}

        {visible.map((item) => (
          <Card
            key={item.id}
            data-testid="saved-template"
            className="overflow-hidden transition hover:shadow-lg"
          >
            <Link
              to="/templates/$templateId/edit"
              params={{ templateId: item.id }}
              aria-label={`Edit ${item.name}`}
              className="relative block"
            >
              <DesignThumbnail template={item.design} />
              <Badge variant="secondary" className="absolute left-3 top-3">
                {item.category}
              </Badge>
            </Link>
            <CardContent className="p-4">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                <div className="min-w-0">
                  <div className="truncate font-semibold" title={item.name}>
                    {item.name}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Updated {item.updatedAt.slice(0, 10)}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`${item.favorite ? "Remove" : "Add"} ${item.name} ${item.favorite ? "from" : "to"} favourites`}
                    aria-pressed={item.favorite}
                    className={cn("h-8 w-8", item.favorite ? "text-primary" : "text-muted-foreground")}
                    onClick={() => toggleFavorite(item)}
                  >
                    <Star className={cn("h-4 w-4", item.favorite && "fill-current")} />
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link to="/templates/$templateId/edit" params={{ templateId: item.id }}>
                      Edit
                    </Link>
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`More actions for ${item.name}`}
                        className="h-8 w-8 text-muted-foreground"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => duplicate(item)}>
                        <Copy className="h-4 w-4" /> Duplicate template
                      </DropdownMenuItem>
                      {item.custom ? (
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onSelect={() => setDeleteItem(item)}
                        >
                          <Trash2 className="h-4 w-4" /> Delete template
                        </DropdownMenuItem>
                      ) : null}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border py-16 text-center">
          <LayoutTemplate className="h-8 w-8 text-muted-foreground" />
          <div className="text-sm font-semibold">No templates found</div>
          <p className="text-xs text-muted-foreground">Try a different search or clear the filters.</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-2"
            onClick={() => {
              setQuery("");
              setCategory("all");
              setFavoritesOnly(false);
            }}
          >
            Clear filters
          </Button>
        </div>
      ) : null}

      <AlertDialog
        open={deleteItem !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteItem(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleteItem?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              This template will be removed for good. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deleteItem) deleteTemplate(deleteItem.id);
                setDeleteItem(null);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}
