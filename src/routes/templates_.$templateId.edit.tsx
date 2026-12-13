import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

// The builder uses browser-only editing and storage, so it loads after the page reaches the browser.
const EmailBuilder = lazy(() => import("@/components/email-builder/builder"));

export const Route = createFileRoute("/templates_/$templateId/edit")({
  head: () => ({
    meta: [
      { title: "Template builder · Sajivan Mail" },
      {
        name: "description",
        content: "Drag-and-drop email template builder with rich text, merge tags and audience previews.",
      },
      { property: "og:title", content: "Template builder · Sajivan Mail" },
      {
        property: "og:description",
        content: "Drag-and-drop email template builder with rich text, merge tags and audience previews.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: TemplateEditorPage,
});

function BuilderLoading() {
  return (
    <div className="flex h-screen items-center justify-center bg-muted text-sm text-muted-foreground">
      Loading the template builder…
    </div>
  );
}

function TemplateEditorPage() {
  const { templateId } = Route.useParams();
  return (
    <ClientOnly fallback={<BuilderLoading />}>
      <Suspense fallback={<BuilderLoading />}>
        <EmailBuilder key={templateId} templateId={templateId} />
      </Suspense>
    </ClientOnly>
  );
}
