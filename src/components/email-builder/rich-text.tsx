import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { EditorContent, mergeAttributes, Node, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import { Color, FontFamily, FontSize, TextStyle } from "@tiptap/extension-text-style";
import Highlight from "@tiptap/extension-highlight";
import Image from "@tiptap/extension-image";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import { TableKit } from "@tiptap/extension-table";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { Details, DetailsContent, DetailsSummary } from "@tiptap/extension-details";
import Youtube from "@tiptap/extension-youtube";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Braces,
  Code,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListCollapse,
  ListOrdered,
  ListTodo,
  MessageSquareWarning,
  Minus,
  Pilcrow,
  Quote,
  RemoveFormatting,
  SquareCode,
  Strikethrough,
  Subscript as SubscriptIcon,
  Superscript as SuperscriptIcon,
  Table as TableIcon,
  Underline,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FONT_OPTIONS } from "@/lib/email-builder";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  BUILTIN_VARIABLES,
  formatVariableToken,
  type TemplateVariable,
} from "@/lib/email-builder/variables";
import { cn } from "@/lib/utils";

const extensions = [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    code: false,
    codeBlock: false,
    horizontalRule: false,
    link: { openOnClick: false, autolink: true },
  }),
  TextAlign.configure({ types: ["heading", "paragraph"] }),
  TextStyle,
  Color,
  FontFamily,
];

type NoticeTone = "info" | "success" | "warning";
const NOTICE_TONES: Array<{ value: NoticeTone; label: string }> = [
  { value: "info", label: "Information" },
  { value: "success", label: "Good news" },
  { value: "warning", label: "Warning" },
];

/** A tinted box around some text, for notes and warnings. */
const Callout = Node.create({
  name: "callout",
  group: "block",
  content: "block+",
  defining: true,
  addAttributes() {
    return {
      tone: {
        default: "info",
        parseHTML: (element) => element.getAttribute("data-callout") ?? "info",
        renderHTML: (attributes) => ({ "data-callout": attributes["tone"] as string }),
      },
    };
  },
  parseHTML() {
    return [{ tag: "div[data-callout]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes), 0];
  },
});

/** Everything the editor can do; used where the result is shown on a web page, not in an email. */
const fullExtensions = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3] },
    link: { openOnClick: false, autolink: true },
  }),
  TextAlign.configure({ types: ["heading", "paragraph"] }),
  TextStyle,
  Color,
  FontFamily,
  FontSize,
  Highlight,
  Subscript,
  Superscript,
  Image.configure({ allowBase64: true }),
  TableKit.configure({ table: { resizable: false } }),
  TaskList,
  TaskItem.configure({ nested: true }),
  // Sections always start closed for visitors; the arrow only opens them while editing.
  Details,
  DetailsSummary,
  DetailsContent,
  Youtube.configure({ nocookie: true, width: 640, height: 360 }),
  Callout,
];

/** Pictures added from the computer are stored inside the form, so they must stay small. */
const MAX_PICTURE_BYTES = 300_000;

const TEXT_SIZES = [
  { value: "12px", label: "Small" },
  { value: "default", label: "Normal size" },
  { value: "18px", label: "Large" },
  { value: "24px", label: "Extra large" },
  { value: "32px", label: "Huge" },
];

/**
 * The editor the person is working in. When the same text is open in two editors (in the form
 * and in the side panel), only this one reports changes; the other just mirrors it, so it can
 * never send back an older version while someone is typing.
 */
let activeEditor: Editor | null = null;

interface RichTextProps {
  html: string;
  onChange: (html: string) => void;
  /** Where the formatting bar is shown. */
  toolbarSlot: HTMLElement | null;
  /** Offer the email variables menu. Forms turn this off. */
  showMergeTags?: boolean;
  /** Available template variables (built-in + custom). */
  variables?: TemplateVariable[];
  /** Adds pictures, tables, quotes, code, highlights and text sizes. Emails keep the basic set. */
  full?: boolean;
}

export function RichText({
  html,
  onChange,
  toolbarSlot,
  showMergeTags = true,
  variables = BUILTIN_VARIABLES,
  full = false,
}: RichTextProps) {
  const editor = useEditor({
    extensions: full ? fullExtensions : extensions,
    content: html,
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    editorProps: { attributes: { class: "outline-hidden", "aria-label": "Text content" } },
    onFocus: ({ editor: current }) => {
      activeEditor = current;
    },
    onUpdate: ({ editor: current }) => {
      if (activeEditor && activeEditor !== current && !activeEditor.isDestroyed) return;
      onChange(current.getHTML());
    },
  });

  // Keep the editor in step with undo/redo done outside it.
  useEffect(() => {
    if (editor && html !== editor.getHTML())
      editor.commands.setContent(html, { emitUpdate: false });
  }, [editor, html]);

  return (
    <>
      <EditorContent editor={editor} />
      {editor && toolbarSlot
        ? createPortal(
            <Toolbar
              editor={editor}
              showMergeTags={showMergeTags}
              variables={variables}
              full={full}
            />,
            toolbarSlot,
          )
        : null}
    </>
  );
}

function Toolbar({
  editor,
  showMergeTags,
  variables,
  full,
}: {
  editor: Editor;
  showMergeTags: boolean;
  variables: TemplateVariable[];
  full: boolean;
}) {
  return (
    <div
      role="toolbar"
      aria-label="Text formatting"
      className="flex flex-wrap items-center justify-center gap-0.5 border-b border-border bg-background px-3 py-1.5 shadow-xs"
      onClick={(e) => e.stopPropagation()}
      onMouseDownCapture={() => {
        activeEditor = editor;
      }}
      onFocusCapture={() => {
        activeEditor = editor;
      }}
    >
      <Select
        value={(editor.getAttributes("textStyle")["fontFamily"] as string | undefined) || "inherit"}
        onValueChange={(value) => {
          if (value === "inherit") editor.chain().focus().unsetFontFamily().run();
          else editor.chain().focus().setFontFamily(value).run();
        }}
      >
        <SelectTrigger
          aria-label="Selected text font family"
          className="h-8 w-36 text-xs"
          onMouseDown={(event) => event.preventDefault()}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="inherit">Element default</SelectItem>
          {FONT_OPTIONS.map((font) => (
            <SelectItem key={font.value} value={font.value}>
              {font.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {full ? (
        <Select
          value={(editor.getAttributes("textStyle")["fontSize"] as string | undefined) || "default"}
          onValueChange={(value) => {
            if (value === "default") editor.chain().focus().unsetFontSize().run();
            else editor.chain().focus().setFontSize(value).run();
          }}
        >
          <SelectTrigger
            aria-label="Selected text size"
            className="h-8 w-28 text-xs"
            onMouseDown={(event) => event.preventDefault()}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TEXT_SIZES.map((size) => (
              <SelectItem key={size.value} value={size.value}>
                {size.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}
      <Divider />
      <Tool
        label="Bold"
        active={editor.isActive("bold")}
        onRun={() => editor.chain().focus().toggleBold().run()}
      >
        <Bold />
      </Tool>
      <Tool
        label="Italic"
        active={editor.isActive("italic")}
        onRun={() => editor.chain().focus().toggleItalic().run()}
      >
        <Italic />
      </Tool>
      <Tool
        label="Underline"
        active={editor.isActive("underline")}
        onRun={() => editor.chain().focus().toggleUnderline().run()}
      >
        <Underline />
      </Tool>
      <Tool
        label="Strikethrough"
        active={editor.isActive("strike")}
        onRun={() => editor.chain().focus().toggleStrike().run()}
      >
        <Strikethrough />
      </Tool>
      {full ? (
        <>
          <Tool
            label="Highlight"
            active={editor.isActive("highlight")}
            onRun={() => editor.chain().focus().toggleHighlight().run()}
          >
            <Highlighter />
          </Tool>
          <Tool
            label="Small text below the line"
            active={editor.isActive("subscript")}
            onRun={() => editor.chain().focus().unsetSuperscript().toggleSubscript().run()}
          >
            <SubscriptIcon />
          </Tool>
          <Tool
            label="Small text above the line"
            active={editor.isActive("superscript")}
            onRun={() => editor.chain().focus().unsetSubscript().toggleSuperscript().run()}
          >
            <SuperscriptIcon />
          </Tool>
          <Tool
            label="Code"
            active={editor.isActive("code")}
            onRun={() => editor.chain().focus().toggleCode().run()}
          >
            <Code />
          </Tool>
        </>
      ) : null}
      <Divider />
      <Tool
        label="Paragraph"
        active={editor.isActive("paragraph")}
        onRun={() => editor.chain().focus().setParagraph().run()}
      >
        <Pilcrow />
      </Tool>
      {full ? (
        <Tool
          label="Main heading"
          active={editor.isActive("heading", { level: 1 })}
          onRun={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        >
          <Heading1 />
        </Tool>
      ) : null}
      <Tool
        label="Large subheading"
        active={editor.isActive("heading", { level: 2 })}
        onRun={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
      >
        <Heading2 />
      </Tool>
      <Tool
        label="Small subheading"
        active={editor.isActive("heading", { level: 3 })}
        onRun={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
      >
        <Heading3 />
      </Tool>
      <Divider />
      <Tool
        label="Bulleted list"
        active={editor.isActive("bulletList")}
        onRun={() => editor.chain().focus().toggleBulletList().run()}
      >
        <List />
      </Tool>
      <Tool
        label="Numbered list"
        active={editor.isActive("orderedList")}
        onRun={() => editor.chain().focus().toggleOrderedList().run()}
      >
        <ListOrdered />
      </Tool>
      {full ? (
        <>
          <Tool
            label="Checklist"
            active={editor.isActive("taskList")}
            onRun={() => editor.chain().focus().toggleTaskList().run()}
          >
            <ListTodo />
          </Tool>
          <Tool
            label="Quote"
            active={editor.isActive("blockquote")}
            onRun={() => editor.chain().focus().toggleBlockquote().run()}
          >
            <Quote />
          </Tool>
          <Tool
            label="Code block"
            active={editor.isActive("codeBlock")}
            onRun={() => editor.chain().focus().toggleCodeBlock().run()}
          >
            <SquareCode />
          </Tool>
          <Tool
            label="Dividing line"
            onRun={() => editor.chain().focus().setHorizontalRule().run()}
          >
            <Minus />
          </Tool>
          <NoticeTool editor={editor} />
          <Tool
            label="Show/hide section"
            active={editor.isActive("details")}
            onRun={() =>
              editor.isActive("details")
                ? editor.chain().focus().unsetDetails().run()
                : editor.chain().focus().setDetails().insertContent("Section title").run()
            }
          >
            <ListCollapse />
          </Tool>
        </>
      ) : null}
      <Divider />
      <Tool
        label="Align left"
        active={editor.isActive({ textAlign: "left" })}
        onRun={() => editor.chain().focus().setTextAlign("left").run()}
      >
        <AlignLeft />
      </Tool>
      <Tool
        label="Align center"
        active={editor.isActive({ textAlign: "center" })}
        onRun={() => editor.chain().focus().setTextAlign("center").run()}
      >
        <AlignCenter />
      </Tool>
      <Tool
        label="Align right"
        active={editor.isActive({ textAlign: "right" })}
        onRun={() => editor.chain().focus().setTextAlign("right").run()}
      >
        <AlignRight />
      </Tool>
      {full ? (
        <Tool
          label="Align both sides"
          active={editor.isActive({ textAlign: "justify" })}
          onRun={() => editor.chain().focus().setTextAlign("justify").run()}
        >
          <AlignJustify />
        </Tool>
      ) : null}
      <Divider />
      <LinkTool editor={editor} />
      {full ? (
        <>
          <ImageTool editor={editor} />
          <VideoTool editor={editor} />
          <TableTool editor={editor} />
        </>
      ) : null}
      <label
        title="Text colour"
        className="relative inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md hover:bg-muted"
      >
        <span className="text-sm font-semibold leading-none">A</span>
        <span
          className="absolute inset-x-2 bottom-1 h-1 rounded-sm"
          style={{
            background:
              (editor.getAttributes("textStyle")["color"] as string | undefined) ?? "currentColor",
          }}
        />
        <input
          type="color"
          aria-label="Text colour"
          className="absolute inset-0 cursor-pointer opacity-0"
          value={normalizeHex(editor.getAttributes("textStyle")["color"] as string | undefined)}
          onChange={(e) => editor.chain().focus().setColor(e.target.value).run()}
        />
      </label>
      <Tool
        label="Clear formatting"
        onRun={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
      >
        <RemoveFormatting />
      </Tool>
      {showMergeTags ? (
        <>
          <Divider />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-8 gap-1.5 px-2 text-xs">
                <Braces className="h-3.5 w-3.5" /> Variables
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="max-h-72 w-60 overflow-y-auto">
              {variables.some((v) => v.custom) ? (
                <>
                  <DropdownMenuLabel className="text-[11px]">Custom variables</DropdownMenuLabel>
                  {variables
                    .filter((v) => v.custom)
                    .map((v) => (
                      <DropdownMenuItem
                        key={v.key}
                        onSelect={() =>
                          editor.chain().focus().insertContent(formatVariableToken(v.key)).run()
                        }
                      >
                        <span className="flex-1 truncate">{v.label}</span>
                        <code className="text-[11px] text-muted-foreground">{`{{${v.key}}}`}</code>
                      </DropdownMenuItem>
                    ))}
                  <DropdownMenuSeparator />
                </>
              ) : null}
              <DropdownMenuLabel className="text-[11px]">Built-in variables</DropdownMenuLabel>
              {variables
                .filter((v) => !v.custom)
                .map((v) => (
                  <DropdownMenuItem
                    key={v.key}
                    onSelect={() =>
                      editor.chain().focus().insertContent(formatVariableToken(v.key)).run()
                    }
                  >
                    <span className="flex-1 truncate">{v.label}</span>
                    <code className="text-[11px] text-muted-foreground">{`{{${v.key}}}`}</code>
                  </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      ) : null}
    </div>
  );
}

function normalizeHex(value: string | undefined): string {
  return value && /^#[0-9a-f]{6}$/i.test(value) ? value : "#000000";
}

function Divider() {
  return <span className="mx-1 h-5 w-px bg-border" />;
}

function Tool({
  label,
  active,
  onRun,
  children,
}: {
  label: string;
  active?: boolean;
  onRun: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active ?? false}
      // Keep the text selection while the button is pressed.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onRun}
      className={cn(
        "inline-flex h-8 w-8 items-center justify-center rounded-md text-neutral-content transition hover:bg-muted hover:text-foreground [&_svg]:h-4 [&_svg]:w-4",
        active &&
          "bg-primary-light text-primary-hover hover:bg-primary-light hover:text-primary-hover",
      )}
    >
      {children}
    </button>
  );
}

const TOOL_BUTTON =
  "inline-flex h-8 w-8 items-center justify-center rounded-md text-neutral-content transition hover:bg-muted hover:text-foreground";

function ImageTool({ editor }: { editor: Editor }) {
  const [open, setOpen] = useState(false);
  const [src, setSrc] = useState("https://");
  const [alt, setAlt] = useState("");
  const [problem, setProblem] = useState("");
  const valid = /^https?:\/\/\S+\.\S+/.test(src.trim());

  const upload = (file: File | undefined) => {
    if (!file) return;
    if (!/^image\/(png|jpeg|gif|webp)$/.test(file.type)) {
      setProblem("Choose a PNG, JPG, GIF or WebP picture.");
      return;
    }
    if (file.size > MAX_PICTURE_BYTES) {
      setProblem("That picture is larger than 300 KB. Use a smaller one or paste its address.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      editor
        .chain()
        .focus()
        .setImage({ src: reader.result, alt: alt.trim() || file.name.replace(/\.\w+$/, "") })
        .run();
      setOpen(false);
      setProblem("");
      setAlt("");
    };
    reader.readAsDataURL(file);
  };

  const insert = () => {
    if (!valid) return;
    editor.chain().focus().setImage({ src: src.trim(), alt: alt.trim() }).run();
    setOpen(false);
    setSrc("https://");
    setAlt("");
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" title="Picture" aria-label="Picture" className={TOOL_BUTTON}>
          <ImagePlus className="h-4 w-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-80 space-y-2 p-3">
        <div className="text-xs font-medium">Picture address</div>
        <Input
          autoFocus
          aria-label="Picture address"
          value={src}
          placeholder="https://example.com/photo.jpg"
          onChange={(e) => setSrc(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") insert();
          }}
        />
        <div className="text-xs font-medium">Description for people who cannot see it</div>
        <Input
          aria-label="Picture description"
          value={alt}
          placeholder="What the picture shows"
          onChange={(e) => setAlt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") insert();
          }}
        />
        {problem ? (
          <p role="alert" className="text-xs font-medium text-destructive">
            {problem}
          </p>
        ) : null}
        <div className="flex items-center justify-between gap-2">
          <label className="cursor-pointer text-xs font-medium text-primary hover:underline">
            Upload from computer
            <input
              type="file"
              aria-label="Upload a picture"
              accept="image/png,image/jpeg,image/gif,image/webp"
              className="sr-only"
              onChange={(e) => {
                upload(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          <Button size="sm" disabled={!valid} onClick={insert}>
            Add picture
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function VideoTool({ editor }: { editor: Editor }) {
  const [open, setOpen] = useState(false);
  const [src, setSrc] = useState("");
  const valid = /^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be|youtube-nocookie\.com)\/\S+/.test(
    src.trim(),
  );

  const insert = () => {
    if (!valid) return;
    editor.chain().focus().setYoutubeVideo({ src: src.trim() }).run();
    setOpen(false);
    setSrc("");
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" title="Video" aria-label="Video" className={TOOL_BUTTON}>
          <Video className="h-4 w-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-80 space-y-2 p-3">
        <div className="text-xs font-medium">YouTube video address</div>
        <Input
          autoFocus
          aria-label="Video address"
          value={src}
          placeholder="https://www.youtube.com/watch?v=…"
          onChange={(e) => setSrc(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") insert();
          }}
        />
        <div className="flex justify-end">
          <Button size="sm" disabled={!valid} onClick={insert}>
            Add video
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function NoticeTool({ editor }: { editor: Editor }) {
  const active = editor.isActive("callout");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          title="Notice box"
          aria-label="Notice box"
          className={cn(TOOL_BUTTON, active && "bg-primary-light text-primary-hover")}
        >
          <MessageSquareWarning className="h-4 w-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        // Go back to the text, not to the button, so typing carries on where it was.
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          editor.commands.focus();
        }}
      >
        {NOTICE_TONES.map((tone) => (
          <DropdownMenuItem
            key={tone.value}
            onSelect={() =>
              active
                ? editor.chain().focus().updateAttributes("callout", { tone: tone.value }).run()
                : editor.chain().focus().wrapIn("callout", { tone: tone.value }).run()
            }
          >
            {tone.label}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={!active}
          onSelect={() => editor.chain().focus().lift("callout").run()}
        >
          Remove the box
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function TableTool({ editor }: { editor: Editor }) {
  const inTable = editor.isActive("table");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          title="Table"
          aria-label="Table"
          className={cn(TOOL_BUTTON, inTable && "bg-primary-light text-primary-hover")}
        >
          <TableIcon className="h-4 w-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        // Go back to the text, not to the button, so typing carries on where it was.
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          editor.commands.focus();
        }}
      >
        <DropdownMenuItem
          onSelect={() =>
            editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
          }
        >
          Add a table
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={!inTable}
          onSelect={() => editor.chain().focus().addRowAfter().run()}
        >
          Add row below
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={!inTable}
          onSelect={() => editor.chain().focus().addColumnAfter().run()}
        >
          Add column to the right
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={!inTable}
          onSelect={() => editor.chain().focus().toggleHeaderRow().run()}
        >
          Heading row on or off
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={!inTable}
          onSelect={() => editor.chain().focus().deleteRow().run()}
        >
          Delete row
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={!inTable}
          onSelect={() => editor.chain().focus().deleteColumn().run()}
        >
          Delete column
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={!inTable}
          onSelect={() => editor.chain().focus().deleteTable().run()}
        >
          Delete table
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function LinkTool({ editor }: { editor: Editor }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const active = editor.isActive("link");

  const apply = () => {
    const href = url.trim();
    if (href) editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    else editor.chain().focus().extendMarkRange("link").unsetLink().run();
    setOpen(false);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next)
          setUrl((editor.getAttributes("link")["href"] as string | undefined) ?? "https://");
        setOpen(next);
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          title="Link"
          aria-label="Link"
          aria-pressed={active}
          className={cn(
            "inline-flex h-8 w-8 items-center justify-center rounded-md text-neutral-content transition hover:bg-muted hover:text-foreground",
            active && "bg-primary-light text-primary-hover",
          )}
        >
          <Link2 className="h-4 w-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-80 space-y-2 p-3">
        <div className="text-xs font-medium">Link address</div>
        <Input
          autoFocus
          value={url}
          placeholder="https://"
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") apply();
          }}
        />
        <div className="flex justify-end gap-2">
          {active ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                editor.chain().focus().extendMarkRange("link").unsetLink().run();
                setOpen(false);
              }}
            >
              Remove link
            </Button>
          ) : null}
          <Button size="sm" onClick={apply}>
            Apply
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
