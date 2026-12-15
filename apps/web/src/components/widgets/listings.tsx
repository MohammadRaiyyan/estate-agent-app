import type { Listing } from "@estate/shared/schemas";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  CarouselViewport,
} from "@ui-sdk/solid/carousel";
import { For, Show, useContext } from "solid-js";
import { I18nContext } from "../../i18n/i18n.tsx";
import { Dialog, DialogTrigger } from "@ui-sdk/solid/dialog";
import { Button } from "../ui/button.tsx";
import { Badge, Card } from "../ui/card.tsx";
import {
  BathIcon,
  BedIcon,
  CalculatorIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  InfoIcon,
  MapPinIcon,
  RulerIcon,
  SearchIcon,
} from "../ui/icons.tsx";
import { Photo } from "../ui/photo.tsx";
import { ListingDetails, useListingPrompts } from "./listing-details.tsx";
import { ListingsSkeleton } from "./skeletons.tsx";
import { type ToolPart, ToolResult } from "./tool-result.tsx";

const navButton =
  "absolute top-[calc(var(--photo-h)/2)] z-10 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-card/90 text-foreground shadow-card backdrop-blur transition-opacity data-disabled:pointer-events-none data-disabled:opacity-0 disabled:pointer-events-none disabled:opacity-0";

export function ListingsWidget(props: { part: ToolPart<"searchListings"> }) {
  const i18n = useContext(I18nContext);
  return (
    <ToolResult
      part={props.part}
      pendingLabel={i18n.t("tool.searchingListings")}
      icon={SearchIcon}
      skeleton={ListingsSkeleton}
    >
      {(output) => (
        <Show
          when={output().listings.length > 0}
          fallback={<p class="text-sm text-muted-foreground">{i18n.t("listing.none")}</p>}
        >
          <div class="space-y-3">
            <Show when={output().relaxed.length > 0}>
              <p class="flex items-center gap-2 text-[13px] text-muted-foreground" role="note">
                <InfoIcon />
                {i18n.t("listing.relaxed", {
                  filters: i18n.formatList(
                    output().relaxed.map((filter) => i18n.t(`relaxed.${filter}`)),
                  ),
                })}
              </p>
            </Show>
            <Carousel
              aria-label={i18n.t("listing.carousel")}
              class="relative block w-full max-w-none [--photo-h:13.5rem]"
            >
              <CarouselViewport class="-mx-1 w-full px-1 pt-1 pb-3">
                <CarouselContent class="gap-4">
                  <For each={output().listings}>
                    {(listing) => (
                      <CarouselItem class="shrink-0 grow-0 basis-[min(18.5rem,82%)]">
                        <ListingCard listing={listing} />
                      </CarouselItem>
                    )}
                  </For>
                </CarouselContent>
              </CarouselViewport>
              <CarouselPrevious
                aria-label={i18n.t("carousel.previous")}
                class={[navButton, "-start-3"]}
              >
                <ChevronLeftIcon class="rtl:-scale-x-100" />
              </CarouselPrevious>
              <CarouselNext aria-label={i18n.t("carousel.next")} class={[navButton, "-end-3"]}>
                <ChevronRightIcon class="rtl:-scale-x-100" />
              </CarouselNext>
            </Carousel>
          </div>
        </Show>
      )}
    </ToolResult>
  );
}

function ListingCard(props: { listing: Listing }) {
  const i18n = useContext(I18nContext);
  const prompts = useListingPrompts(() => props.listing);
  const detailsLabel = () => i18n.t("listing.details", { title: props.listing.title });

  return (
    <Dialog>
      <Card class="group/card flex h-full flex-col overflow-hidden transition-[translate,box-shadow] duration-300 ease-out-soft hover:-translate-y-0.5 hover:shadow-lg">
        <div class="relative overflow-hidden">
          <Show when={props.listing.photos[0]}>
            {(photo) => <Photo photo={photo()} sizes="296px" class="h-(--photo-h)" />}
          </Show>
          <DialogTrigger
            aria-label={detailsLabel()}
            class="absolute inset-0 cursor-zoom-in border-0 bg-transparent p-0"
          />
          <Badge class="pointer-events-none absolute start-3 top-3 bg-card/90 text-foreground backdrop-blur">
            {i18n.t(`listing.type.${props.listing.propertyType}`)}
          </Badge>
        </div>
        <div class="flex flex-1 flex-col gap-3 p-4">
          <div class="space-y-1">
            <p class="font-display text-2xl font-semibold tabular">
              {i18n.formatMoney(props.listing.price)}
            </p>
            <h3 class="font-medium leading-snug">
              <DialogTrigger class="block h-auto w-full truncate border-0 bg-transparent p-0 text-start font-medium hover:underline">
                {props.listing.title}
              </DialogTrigger>
            </h3>
            <p class="flex items-center gap-1 text-[13px] text-muted-foreground">
              <MapPinIcon class="size-3.5" />
              <span class="truncate">
                {props.listing.address}, {props.listing.city}
              </span>
            </p>
          </div>
          <ul class="flex flex-wrap gap-x-3.5 gap-y-1 text-[13px] text-muted-foreground tabular">
            <li class="flex items-center gap-1.5">
              <BedIcon class="size-4" />
              {i18n.t("listing.beds", { count: props.listing.bedrooms })}
            </li>
            <li class="flex items-center gap-1.5">
              <BathIcon class="size-4" />
              {i18n.t("listing.baths", { count: props.listing.bathrooms })}
            </li>
            <li class="flex items-center gap-1.5">
              <RulerIcon class="size-4" />
              {i18n.t("listing.area", { count: i18n.formatNumber(props.listing.areaSqft) })}
            </li>
          </ul>
          <p class="line-clamp-1 text-[13px] text-muted-foreground">
            {i18n.t("listing.year", { year: props.listing.yearBuilt })}
            {" · "}
            {props.listing.features.slice(0, 2).join(" · ")}
          </p>
          <div class="mt-auto flex gap-2">
            <Button variant="soft" size="sm" class="flex-1" onClick={prompts.book}>
              {i18n.t("listing.book")}
            </Button>
            <Button
              variant="soft"
              size="icon-sm"
              aria-label={i18n.t("listing.estimate")}
              title={i18n.t("listing.estimate")}
              onClick={prompts.estimate}
            >
              <CalculatorIcon />
            </Button>
          </div>
        </div>
      </Card>
      <ListingDetails listing={props.listing} />
    </Dialog>
  );
}
