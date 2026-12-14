import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

const EmailBuilder = lazy(() => import("@/components/email-builder/builder"));

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Email Template Builder" },
      {
        name: "description",
        content:
          "Visual drag-and-drop email template builder with themes, variables, and React + Tailwind export.",
      },
    ],
  }),
  component: StandaloneBuilderHome,
});

function BuilderLoading() {
  return (
    <div className="flex h-screen items-center justify-center bg-muted text-sm text-muted-foreground">
      Loading the email builder…
    </div>
  );
}

function StandaloneBuilderHome() {
  return (
    <ClientOnly fallback={<BuilderLoading />}>
      <Suspense fallback={<BuilderLoading />}>
        <EmailBuilder templateId="t_01" />
      </Suspense>
    </ClientOnly>
  );
}
