import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

const EmailBuilder = lazy(() => import("@/components/email-builder/builder"));

export const Route = createFileRoute("/templates_/$templateId/edit")({
  head: () => ({
    meta: [
      { title: "Edit Template · Email Builder" },
      {
        name: "description",
        content:
          "Drag-and-drop email template builder with themes, variables, and React + Tailwind export.",
      },
      { property: "og:title", content: "Edit Template · Email Builder" },
      {
        property: "og:description",
        content:
          "Drag-and-drop email template builder with themes, variables, and React + Tailwind export.",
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
      Loading the email builder…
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
