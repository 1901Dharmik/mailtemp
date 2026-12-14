import { Check } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import {
  EMAIL_THEMES,
  FONT_OPTIONS,
  type EmailSettings,
  type GlobalStyles,
} from "@/lib/email-builder";
import { cn } from "@/lib/utils";
import { ColorField, GroupTitle, RangeField, SelectField } from "../fields";

interface ThemeInspectorProps {
  activeThemeId: string | null;
  settings: EmailSettings;
  globalStyles: GlobalStyles;
  onApplyTheme: (themeId: string) => void;
  onSettings: (patch: Partial<EmailSettings>) => void;
  onGlobalStyles: (patch: Partial<GlobalStyles>) => void;
}

export function ThemeInspector({
  activeThemeId,
  settings,
  globalStyles,
  onApplyTheme,
  onSettings,
  onGlobalStyles,
}: ThemeInspectorProps) {
  return (
    <div className="space-y-4 p-3">
      <div className="space-y-1">
        <div className="text-xs font-semibold text-foreground">Brand themes</div>
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Recolor the entire email in one click. Your copy, images, and layout stay intact.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {EMAIL_THEMES.map((theme) => {
          const active = activeThemeId === theme.id;
          return (
            <button
              key={theme.id}
              type="button"
              aria-label={`Apply ${theme.name} theme`}
              aria-pressed={active}
              onClick={() => onApplyTheme(theme.id)}
              className={cn(
                "relative rounded-md border bg-card p-2 text-left transition hover:border-primary",
                active ? "border-primary bg-primary-light/40" : "border-border",
              )}
            >
              {active ? (
                <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Check className="h-2.5 w-2.5" />
                </span>
              ) : null}
              <span className="mb-2 flex gap-1">
                {theme.colors.map((color) => (
                  <span
                    key={color}
                    className="h-4 flex-1 rounded-xs border border-black/10"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </span>
              <span className="block truncate text-[11px] font-semibold text-foreground">
                {theme.name}
              </span>
              <span className="mt-0.5 block line-clamp-2 text-[10px] leading-3.5 text-muted-foreground">
                {theme.description}
              </span>
            </button>
          );
        })}
      </div>

      <Separator />

      <div className="space-y-3">
        <GroupTitle>Typography</GroupTitle>
        <SelectField
          label="Default font family"
          value={settings.fontFamily}
          options={FONT_OPTIONS}
          onChange={(fontFamily) => onSettings({ fontFamily })}
        />
        <SelectField
          label="Headings font"
          value={globalStyles.headingFont || "inherit"}
          options={[{ value: "inherit", label: "Same as default" }, ...FONT_OPTIONS]}
          onChange={(value) => onGlobalStyles({ headingFont: value === "inherit" ? "" : value })}
        />
        <RangeField
          label="Body text size"
          value={globalStyles.textSize}
          min={12}
          max={24}
          onChange={(textSize) => onGlobalStyles({ textSize })}
        />
      </div>

      <Separator />

      <div className="space-y-3">
        <GroupTitle>Global colors</GroupTitle>
        <ColorField
          id="theme-heading-color"
          label="Headings color"
          value={globalStyles.headingColor}
          onChange={(headingColor) => onGlobalStyles({ headingColor })}
        />
        <ColorField
          id="theme-text-color"
          label="Body text color"
          value={globalStyles.textColor}
          onChange={(textColor) => onGlobalStyles({ textColor })}
        />
        <ColorField
          id="theme-link-color"
          label="Link color"
          value={settings.linkColor}
          onChange={(linkColor) => onSettings({ linkColor })}
        />
        <ColorField
          id="theme-body-bg"
          label="Outer background"
          value={settings.bodyBackground}
          onChange={(bodyBackground) => onSettings({ bodyBackground })}
        />
        <ColorField
          id="theme-content-bg"
          label="Email surface"
          value={settings.contentBackground}
          onChange={(contentBackground) => onSettings({ contentBackground })}
        />
      </div>

      <Separator />

      <div className="space-y-3">
        <GroupTitle>Buttons</GroupTitle>
        <ColorField
          id="theme-btn-bg"
          label="Button fill"
          value={globalStyles.buttonColor}
          onChange={(buttonColor) => onGlobalStyles({ buttonColor })}
        />
        <ColorField
          id="theme-btn-text"
          label="Button text"
          value={globalStyles.buttonTextColor}
          onChange={(buttonTextColor) => onGlobalStyles({ buttonTextColor })}
        />
        <RangeField
          label="Button radius"
          value={globalStyles.buttonRadius}
          min={0}
          max={40}
          onChange={(buttonRadius) => onGlobalStyles({ buttonRadius })}
        />
      </div>
    </div>
  );
}
