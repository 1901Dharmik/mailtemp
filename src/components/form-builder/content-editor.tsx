import { useState } from "react";
import { RichText } from "@/components/email-builder/rich-text";

/** The Tiptap editor with its formatting bar, boxed for the settings panel. */
export function ContentEditor({
  html,
  onChange,
}: {
  html: string;
  onChange: (html: string) => void;
}) {
  const [toolbarSlot, setToolbarSlot] = useState<HTMLElement | null>(null);

  return (
    <div
      data-testid="content-editor"
      className="overflow-hidden rounded-md border border-border bg-background focus-within:border-primary"
    >
      <div ref={setToolbarSlot} />
      <div className="email-rich form-rich max-h-80 min-h-32 overflow-y-auto p-2 text-sm leading-relaxed text-foreground [&_.tiptap]:min-h-28">
        <RichText
          html={html}
          toolbarSlot={toolbarSlot}
          showMergeTags={false}
          full
          onChange={onChange}
        />
      </div>
    </div>
  );
}
