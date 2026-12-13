import { type Locale, localeInfo, locales } from "@estate/shared/i18n/locales";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/solid/segmented-control";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/solid/select";
import { usePreference } from "@ui-sdk/solid/preferences";
import { For, useContext } from "solid-js";
import { I18nContext } from "../../i18n/i18n.tsx";
import { type ColorSchemeChoice, colorScheme } from "../../lib/color-scheme.ts";
import { Button } from "../ui/button.tsx";
import { HistoryDrawer } from "./history.tsx";
import { HavenMark, MoonIcon, PlusIcon, SunIcon, SystemIcon } from "../ui/icons.tsx";

const languages = locales.map((locale) => ({ value: locale, label: localeInfo[locale].name }));

const schemeIcons = { light: SunIcon, dark: MoonIcon, system: SystemIcon } as const;

export function Header(props: {
  currentChatId: string;
  onSelectChat: (chatId: string) => void;
  onNewChat: () => void;
}) {
  const i18n = useContext(I18nContext);
  return (
    <header class="sticky top-0 z-20 border-b border-border/70 bg-background/80 backdrop-blur-xl backdrop-saturate-150">
      <div class="mx-auto flex h-16 max-w-5xl items-center gap-2 px-4 sm:gap-3 sm:px-6">
        <HistoryDrawer
          currentChatId={props.currentChatId}
          onSelect={props.onSelectChat}
          onNewChat={props.onNewChat}
        />
        <h1>
          <a href="/" class="flex items-center gap-2.5 no-underline">
            <span class="grid size-8 place-items-center rounded-[10px] bg-primary text-primary-foreground">
              <HavenMark class="size-[18px]" />
            </span>
            <span class="font-display text-xl font-semibold max-[420px]:sr-only">Haven</span>
          </a>
        </h1>
        <span class="hidden text-sm text-muted-foreground md:inline">{i18n.t("app.subtitle")}</span>

        <div class="ms-auto flex items-center gap-2">
          <LanguageSelect />
          <ThemeSwitch />
          <Button variant="solid" size="sm" onClick={() => props.onNewChat()}>
            <PlusIcon class="size-4" />
            <span class="max-sm:sr-only">{i18n.t("app.newChat")}</span>
          </Button>
        </div>
      </div>
    </header>
  );
}

function LanguageSelect() {
  const i18n = useContext(I18nContext);
  return (
    <Select
      items={languages}
      value={i18n.locale()}
      onValueChange={(value) => value && i18n.setLocale(value as Locale)}
    >
      <SelectLabel class="sr-only">{i18n.t("app.language")}</SelectLabel>
      <SelectTrigger class="h-8 w-auto min-w-28 gap-2 rounded-full border-input bg-card px-3 text-[13px]">
        <SelectValue />
      </SelectTrigger>
      <SelectContent class="rounded-xl">
        <For each={languages}>
          {(language) => <SelectItem value={language.value}>{language.label}</SelectItem>}
        </For>
      </SelectContent>
    </Select>
  );
}

function ThemeSwitch() {
  const i18n = useContext(I18nContext);
  const scheme = usePreference(colorScheme);
  return (
    <SegmentedControl
      aria-label={i18n.t("app.theme")}
      value={scheme().value}
      onValueChange={(value) => value && colorScheme.set(value as ColorSchemeChoice)}
      class="rounded-full"
    >
      <SegmentedControlIndicator class="rounded-full bg-card shadow-sm transition-[translate,width] duration-300 ease-out-soft" />
      <For each={["light", "dark", "system"] as const}>
        {(choice) => {
          const Icon = schemeIcons[choice];
          return (
            <SegmentedControlItem
              value={choice}
              class="h-7 rounded-full px-2.5 text-muted-foreground data-checked:text-foreground"
            >
              <Icon class="size-4" />
              <span class="sr-only">{i18n.t(`theme.${choice}`)}</span>
            </SegmentedControlItem>
          );
        }}
      </For>
    </SegmentedControl>
  );
}
