import { useMemo, useState } from "react";
import { ClientOnly, createFileRoute, Link } from "@tanstack/react-router";
import { ClipboardList, Copy, MoreHorizontal, Plus, Search, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/app-shell";
import { defaultValue, FORM_STARTERS, isInput, type FormDoc } from "@/lib/form-builder";
import {
  deleteForm,
  duplicateForm,
  saveForm,
  useSavedForms,
  type SavedForm,
} from "@/lib/forms-store";
import { FieldView, spanClass } from "@/components/form-builder/field-view";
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
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/forms")({
  head: () => ({
    meta: [
      { title: "Forms · Sajivan Mail" },
      {
        name: "description",
        content:
          "Build sign-up, contact, survey and registration forms and export them as code or JSON.",
      },
      { property: "og:title", content: "Forms · Sajivan Mail" },
      {
        property: "og:description",
        content:
          "Build sign-up, contact, survey and registration forms and export them as code or JSON.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: FormsPage,
});

const noop = () => {};

/** A small, non-interactive picture of the form. */
function FormThumbnail({ doc }: { doc: FormDoc }) {
  return (
    <div className="relative h-40 overflow-hidden bg-muted" aria-hidden inert>
      {/* Decorative, so it is drawn once the page is in the browser. */}
      <ClientOnly fallback={null}>
        <div className="w-[200%] origin-top-left scale-50 p-6">
          <div className="mx-auto grid max-w-xl grid-cols-6 gap-4 rounded-xl border border-border bg-card p-6">
            {doc.fields.slice(0, 6).map((field) => (
              <div key={field.id} className={spanClass(field.width, "desktop")}>
                <FieldView
                  field={field}
                  idPrefix="thumb"
                  value={defaultValue(field)}
                  onChange={noop}
                  requiredMark={doc.settings.requiredMark}
                />
              </div>
            ))}
          </div>
        </div>
      </ClientOnly>
    </div>
  );
}

function FormsPage() {
  const saved = useSavedForms();
  const [query, setQuery] = useState("");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sort, setSort] = useState<"recent" | "name">("recent");
  const [deleteItem, setDeleteItem] = useState<SavedForm | null>(null);
  const starters = useMemo(
    () =>
      FORM_STARTERS.map((s) => {
        const doc = s.build();
        return {
          ...s,
          doc: { ...doc, fields: doc.fields.map((f, i) => ({ ...f, id: `${s.id}-${i}` })) },
        };
      }),
    [],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return saved
      .filter((form) => !q || form.name.toLowerCase().includes(q))
      .filter((form) => !favoritesOnly || form.favorite)
      .sort((a, b) =>
        sort === "name"
          ? a.name.localeCompare(b.name)
          : Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
      );
  }, [saved, query, favoritesOnly, sort]);

  const toggleFavorite = (form: SavedForm) => {
    const favorite = !form.favorite;
    if (saveForm({ ...form, favorite }))
      toast.success(favorite ? "Added to favourites" : "Removed from favourites");
    else toast.error("This browser has no room left to save that change.");
  };

  const duplicate = (form: SavedForm) => {
    const copy = duplicateForm(form);
    if (copy) toast.success(`${copy.name} created`);
    else toast.error("This browser has no room left to duplicate the form.");
  };

  return (
    <AppShell>
      <PageHeader
        title="Forms"
        description="Design forms by drag and drop, try them, and export shadcn code or JSON."
        actions={
          <Button asChild size="sm" className="gap-1">
            <Link to="/forms/$formId/edit" params={{ formId: "new" }}>
              <Plus className="h-4 w-4" /> New form
            </Link>
          </Button>
        }
      />

      <div className="mb-5 flex flex-col gap-3 rounded-lg border border-border bg-card p-3 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search forms"
            placeholder="Search your forms by name"
            className="pl-9"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={favoritesOnly ? "default" : "outline"}
            className="gap-2"
            aria-pressed={favoritesOnly}
            onClick={() => setFavoritesOnly((value) => !value)}
          >
            <Star className={cn("h-4 w-4", favoritesOnly && "fill-current")} /> Favourites
          </Button>
          <Select value={sort} onValueChange={(value) => setSort(value as "recent" | "name")}>
            <SelectTrigger aria-label="Sort forms" className="w-full sm:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recent">Recently updated</SelectItem>
              <SelectItem value="name">Name A–Z</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <h2 className="mb-3 text-sm font-semibold">My forms</h2>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {!query && !favoritesOnly ? (
          <Link
            to="/forms/$formId/edit"
            params={{ formId: "new" }}
            className="flex min-h-[240px] cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-border bg-muted/20 text-muted-foreground transition hover:border-primary hover:bg-primary/5 hover:text-primary"
          >
            <div className="flex flex-col items-center gap-2 p-6 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Plus className="h-6 w-6" />
              </div>
              <div className="text-sm font-semibold">Start from blank</div>
              <p className="text-xs">Drag and drop fields to design your form.</p>
            </div>
          </Link>
        ) : null}

        {visible.map((form) => (
          <Card
            key={form.id}
            data-testid="saved-form"
            className="overflow-hidden transition hover:shadow-lg"
          >
            <Link
              to="/forms/$formId/edit"
              params={{ formId: form.id }}
              aria-label={`Edit ${form.name}`}
              className="relative block"
            >
              <FormThumbnail doc={form.doc} />
              <Badge variant="secondary" className="absolute left-3 top-3">
                {form.doc.fields.filter(isInput).length} fields
              </Badge>
            </Link>
            <CardContent className="p-4">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                <div className="min-w-0">
                  <div className="truncate font-semibold" title={form.name}>
                    {form.name}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Updated {form.updatedAt.slice(0, 10)}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`${form.favorite ? "Remove" : "Add"} ${form.name} ${form.favorite ? "from" : "to"} favourites`}
                    aria-pressed={form.favorite ?? false}
                    className={cn(
                      "h-8 w-8",
                      form.favorite ? "text-primary" : "text-muted-foreground",
                    )}
                    onClick={() => toggleFavorite(form)}
                  >
                    <Star className={cn("h-4 w-4", form.favorite && "fill-current")} />
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`More actions for ${form.name}`}
                        className="h-8 w-8 text-muted-foreground"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => duplicate(form)}>
                        <Copy className="h-4 w-4" /> Duplicate form
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onSelect={() => setDeleteItem(form)}
                      >
                        <Trash2 className="h-4 w-4" /> Delete form
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {visible.length === 0 && (query || favoritesOnly) ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border py-12 text-center">
          <ClipboardList className="h-8 w-8 text-muted-foreground" />
          <div className="text-sm font-semibold">No forms found</div>
          <Button
            variant="outline"
            size="sm"
            className="mt-2"
            onClick={() => {
              setQuery("");
              setFavoritesOnly(false);
            }}
          >
            Clear filters
          </Button>
        </div>
      ) : null}

      <h2 className="mb-3 mt-10 text-sm font-semibold">Ready-made forms</h2>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {starters.map((starter) => (
          <Card key={starter.id} className="overflow-hidden transition hover:shadow-lg">
            <Link
              to="/forms/$formId/edit"
              params={{ formId: `starter-${starter.id}` }}
              aria-label={`Start from the ${starter.name} form`}
              className="block"
            >
              <FormThumbnail doc={starter.doc} />
              <CardContent className="p-4">
                <div className="font-semibold">{starter.name}</div>
                <div className="text-xs text-muted-foreground">{starter.description}</div>
              </CardContent>
            </Link>
          </Card>
        ))}
      </div>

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
              This form will be removed for good. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deleteItem) deleteForm(deleteItem.id);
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
