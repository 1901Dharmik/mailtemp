<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture rules

- Contact validation, CSV parsing and duplicate detection live in `src/lib/contact-import.ts` as pure functions with no React or browser APIs. Why: the single-contact form and the CSV import must share one rule set, and it is unit-tested with vitest (`bunx vitest run`).
- Contacts are read and written only through `src/lib/contacts-store.ts` (browser storage, hydrated after mount). Why: one place to swap for a real database later, and no SSR hydration mismatch.
- The email design model (blocks, sections, drag-and-drop edits, HTML export, merge tags) lives in `src/lib/email-builder.ts` as pure functions with no React, browser APIs or `@/` imports. Why: the builder canvas, the preview and the exported email must render through the same `renderBlockHtml`, and it is unit-tested with vitest.
- Saved templates are read and written only through `src/lib/templates-store.ts` (browser storage, hydrated after mount). Why: one place to swap for a real database later.
- The builder UI in `src/components/email-builder/` is loaded with `React.lazy` inside `<ClientOnly>` from its route. Why: Tiptap, dnd-kit and browser storage must not run during server rendering.

- Element fonts inherit the email default unless overridden; inline text fonts use Tiptap TextStyle marks. Why: font choices must survive editing, preview, export and saved-template reload.
- Drag-to-resize in the builder canvas goes through the one `ResizeHandle` in `canvas.tsx`, which only measures; the size limits and the resulting document come from `src/lib/email-builder.ts` (`resizeColumns`, `updateSection`, the `MIN_*`/`MAX_*` constants). Why: the sliders in the panel and the dragged edges must agree, and the rules stay unit-tested.
- Ready-made emails (`EMAIL_STARTERS`) and the pre-send checklist (`checkEmail`) live in `src/lib/email-builder.ts`; the builder only displays them. Why: the rules for what counts as a problem stay pure and unit-tested.
- Autosave and earlier versions go through `persist` in `builder.tsx` and `addTemplateVersion`/`useTemplateVersions` in `src/lib/templates-store.ts`; a new template keeps its URL until a manual save. Why: navigating remounts the builder and would drop undo history mid-edit.
- Reusable sections use `src/lib/saved-sections-store.ts`; inserting one always calls `cloneSection` from `email-builder.ts`. Why: every reused section and block needs fresh ids, and older saved sections need the same document normalization as templates.
- One-click styles (`BOX_VARIATIONS`, `blockVariations`, `applyVariation`) and email-wide restyling (`readGlobalStyles`, `applyGlobalStyles`) live in `src/lib/email-builder.ts`; the inspector only lists and calls them. Why: a style must give the same result from every panel and stays unit-tested.
- Custom CSS and element class names reach the exported email only through `safeCss` and `safeClassNames`. Why: user-typed code must never close the style tag or break out of an attribute.
- The builder's compact, Figma-like control sizes come from the unlayered `.fg-panel` rules in `src/styles.css`, applied on the two side panels in `builder.tsx`; the shared shadcn components stay untouched. Why: the rest of the app keeps its normal control sizes.
- The form design model (fields, edits, answer validation, checks, JSON import/export, shadcn code generation, starters) lives in `src/lib/form-builder.ts` as pure functions with no React, browser APIs or `@/` imports. Why: the canvas, the try-it preview and the exported code must follow one rule set (`fieldError` and `fieldSchema` mirror each other), and it is unit-tested with vitest.
- Saved forms are read and written only through `src/lib/forms-store.ts`; the builder in `src/components/form-builder/` is loaded with `React.lazy` inside `<ClientOnly>` and renders every field through `FieldView`. Why: one place to swap for a real database later, and canvas, preview and thumbnails cannot drift apart.
- Rich text in forms passes through `safeRichHtml` before it is stored from JSON, rendered or exported. Why: pasted or imported JSON must not inject scripts.
- Multi-step forms are one flat field list split at `step` elements by `formSteps`; preview and exported code check one step at a time. Why: drag-and-drop, JSON and undo keep one list.
- `RichText` adds pictures, tables etc. only with `full` (forms); each tag it produces must be allowed in `safeRichHtml`. Why: emails cannot show them.
- With one text open in two `RichText` editors, only `activeEditor` reports changes. Why: the mirror would send back stale text.
