import type { Listing } from "@estate/shared/schemas";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  CarouselViewport,
} from "@ui-sdk/solid/carousel";
import {
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/solid/dialog";
import { For, useContext } from "solid-js";
import { I18nContext } from "../../i18n/i18n.tsx";
import { ChatActionsContext } from "../chat/chat-actions.ts";
import { Badge } from "../ui/card.tsx";
import {
  BathIcon,
  BedIcon,
  CalculatorIcon,
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  MapPinIcon,
  RulerIcon,
} from "../ui/icons.tsx";
import { Photo } from "../ui/photo.tsx";

const galleryButton =
  "absolute top-1/2 z-10 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-card/90 text-foreground shadow-card backdrop-blur transition-opacity data-disabled:pointer-events-none data-disabled:opacity-0 disabled:pointer-events-none disabled:opacity-0";

export function useListingPrompts(listing: () => Listing) {
  const i18n = useContext(I18nContext);
  const actions = useContext(ChatActionsContext);
  return {
    book: () =>
      actions.sendText(i18n.t("listing.bookPrompt", { title: listing().title, id: listing().id })),
    estimate: () =>
      actions.sendText(
        i18n.t("listing.estimatePrompt", {
          title: listing().title,
          price: i18n.formatMoney(listing().price),
        }),
      ),
  };
}

export function ListingDetails(props: { listing: Listing }) {
  const i18n = useContext(I18nContext);
  const prompts = useListingPrompts(() => props.listing);

  return (
    <>
      <DialogBackdrop class="bg-black/40 backdrop-blur-[2px]" />
      <DialogContent class="max-h-[92dvh] w-[min(44rem,calc(100vw-1.5rem))] overflow-y-auto rounded-3xl border border-border bg-card p-0 text-foreground shadow-2xl">
        <div class="relative">
          <Carousel
            aria-label={i18n.t("listing.photos", { title: props.listing.title })}
            class="relative block w-full max-w-none"
          >
            <CarouselViewport class="w-full">
              <CarouselContent class="gap-0">
                <For each={props.listing.photos}>
                  {(photo) => (
                    <CarouselItem class="basis-full">
                      <Photo photo={photo} sizes="704px" class="aspect-[16/10] w-full" />
                    </CarouselItem>
                  )}
                </For>
              </CarouselContent>
            </CarouselViewport>
            <CarouselPrevious
              aria-label={i18n.t("carousel.previous")}
              class={[galleryButton, "start-3"]}
            >
              <ChevronLeftIcon class="rtl:-scale-x-100" />
            </CarouselPrevious>
            <CarouselNext aria-label={i18n.t("carousel.next")} class={[galleryButton, "end-3"]}>
              <ChevronRightIcon class="rtl:-scale-x-100" />
            </CarouselNext>
          </Carousel>
          <DialogClose
            aria-label={i18n.t("dialog.close")}
            class="absolute end-3 top-3 z-10 grid size-9 place-items-center rounded-full border-0 bg-card/90 text-foreground shadow-card backdrop-blur"
          >
            <CloseIcon class="size-5" />
          </DialogClose>
        </div>

        <div class="space-y-5 p-6">
          <div class="space-y-1.5">
            <div class="flex flex-wrap items-center gap-2">
              <Badge>{i18n.t(`listing.type.${props.listing.propertyType}`)}</Badge>
              <span class="text-[13px] text-muted-foreground">
                {i18n.t("listing.year", { year: props.listing.yearBuilt })}
              </span>
            </div>
            <DialogTitle class="font-display text-2xl font-semibold text-balance">
              {props.listing.title}
            </DialogTitle>
            <p class="flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPinIcon class="size-4" />
              {props.listing.address}, {props.listing.city}
            </p>
          </div>

          <div class="flex flex-wrap items-end justify-between gap-4 border-y border-border py-4">
            <p class="font-display text-3xl font-semibold tabular">
              {i18n.formatMoney(props.listing.price)}
            </p>
            <ul class="flex flex-wrap gap-x-5 gap-y-1 text-sm tabular">
              <li class="flex items-center gap-1.5">
                <BedIcon class="size-[18px] text-muted-foreground" />
                {i18n.t("listing.beds", { count: props.listing.bedrooms })}
              </li>
              <li class="flex items-center gap-1.5">
                <BathIcon class="size-[18px] text-muted-foreground" />
                {i18n.t("listing.baths", { count: props.listing.bathrooms })}
              </li>
              <li class="flex items-center gap-1.5">
                <RulerIcon class="size-[18px] text-muted-foreground" />
                {i18n.t("listing.area", { count: i18n.formatNumber(props.listing.areaSqft) })}
              </li>
            </ul>
          </div>

          <DialogDescription class="text-[15px] leading-7">
            {props.listing.description}
          </DialogDescription>

          <div class="space-y-2">
            <h3 class="text-[13px] font-medium text-muted-foreground">
              {i18n.t("listing.features")}
            </h3>
            <ul class="flex flex-wrap gap-2">
              <For each={props.listing.features}>
                {(feature) => (
                  <li class="rounded-full border border-border px-3 py-1 text-[13px]">{feature}</li>
                )}
              </For>
            </ul>
          </div>

          <div class="flex flex-wrap gap-2 pt-1">
            <DialogClose
              onClick={prompts.book}
              class="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full border-0 bg-primary px-5 text-sm font-medium text-primary-foreground transition-transform active:scale-[0.98]"
            >
              <CalendarIcon />
              {i18n.t("listing.book")}
            </DialogClose>
            <DialogClose
              onClick={prompts.estimate}
              class="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full border border-input bg-card px-5 text-sm font-medium transition-transform hover:bg-muted active:scale-[0.98]"
            >
              <CalculatorIcon />
              {i18n.t("listing.estimate")}
            </DialogClose>
          </div>
        </div>
      </DialogContent>
    </>
  );
}
