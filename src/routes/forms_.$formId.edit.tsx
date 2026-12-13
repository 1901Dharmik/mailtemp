import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

// The builder uses browser-only editing and storage, so it loads after the page reaches the browser.
const FormBuilder = lazy(() => import("@/components/form-builder/builder"));

export const Route = createFileRoute("/forms_/$formId/edit")({
  head: () => ({
    meta: [
      { title: "Form builder · Sajivan Mail" },
      {
        name: "description",
        content: "Drag-and-drop form builder with rich text, live preview, shadcn code and JSON.",
      },
      { property: "og:title", content: "Form builder · Sajivan Mail" },
      {
        property: "og:description",
        content: "Drag-and-drop form builder with rich text, live preview, shadcn code and JSON.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: FormEditorPage,
});

function BuilderLoading() {
  return (
    <div className="flex h-screen items-center justify-center bg-muted text-sm text-muted-foreground">
      Loading the form builder…
    </div>
  );
}

function FormEditorPage() {
  const { formId } = Route.useParams();
  return (
    <ClientOnly fallback={<BuilderLoading />}>
      <Suspense fallback={<BuilderLoading />}>
        <FormBuilder key={formId} formId={formId} />
      </Suspense>
    </ClientOnly>
  );
}
