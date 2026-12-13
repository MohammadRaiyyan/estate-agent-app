import { For } from "solid-js";
import { Card } from "../ui/card.tsx";
import { Skeleton, TextSkeleton } from "../ui/skeleton.tsx";

// Mirrors ListingCard line for line so the swap to real results doesn't shift the page.
export function ListingsSkeleton() {
  return (
    <div class="flex gap-4 overflow-hidden pt-1 pb-3">
      <For each={[0, 1, 2]}>
        {() => (
          <Card class="flex shrink-0 grow-0 basis-[min(18.5rem,82%)] flex-col overflow-hidden">
            <Skeleton class="h-[13.5rem] rounded-none" />
            <div class="flex flex-col gap-3 p-4">
              <div class="space-y-2">
                <Skeleton class="h-7 w-2/5" />
                <Skeleton class="h-4 w-4/5" />
                <Skeleton class="h-3.5 w-3/5" />
              </div>
              <Skeleton class="h-3.5 w-11/12" />
              <Skeleton class="h-3.5 w-3/4" />
              <Skeleton class="h-8 w-full rounded-full" />
            </div>
          </Card>
        )}
      </For>
    </div>
  );
}

export function MortgageSkeleton() {
  return (
    <Card class="max-w-sm space-y-5 p-5">
      <div class="space-y-2">
        <Skeleton class="h-3.5 w-1/3" />
        <Skeleton class="h-10 w-3/5" />
        <Skeleton class="h-3.5 w-1/4" />
      </div>
      <div class="space-y-4">
        <Skeleton class="h-4 w-full" />
        <Skeleton class="h-1.5 w-full rounded-full" />
      </div>
      <div class="space-y-2.5 border-t border-border pt-4">
        <Skeleton class="h-4 w-full" />
        <Skeleton class="h-4 w-full" />
      </div>
    </Card>
  );
}

export function SourcesSkeleton() {
  return <Skeleton class="h-8 w-36 rounded-full" />;
}

export function BookingSkeleton() {
  return (
    <Card class="max-w-sm space-y-4 p-5">
      <Skeleton class="h-5 w-1/2" />
      <TextSkeleton lines={3} />
      <Skeleton class="h-9 w-2/5 rounded-full" />
    </Card>
  );
}

export function ConversationSkeleton() {
  return (
    <div class="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10 sm:px-6">
      <Skeleton class="ms-auto h-10 w-2/5 rounded-[20px]" />
      <TextSkeleton lines={3} />
      <ListingsSkeleton />
      <Skeleton class="ms-auto h-10 w-1/3 rounded-[20px]" />
      <TextSkeleton lines={2} />
    </div>
  );
}
