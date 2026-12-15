import { type Photo as PhotoData, photoUrl } from "@estate/shared/schemas";

export function Photo(props: { photo: PhotoData; sizes: string; class?: string }) {
  return (
    <figure class={["relative overflow-hidden bg-muted", props.class]}>
      <img
        src={photoUrl(props.photo, 960)}
        srcset={`${photoUrl(props.photo, 500)} 500w, ${photoUrl(props.photo, 960)} 960w`}
        sizes={props.sizes}
        alt={props.photo.alt}
        loading="lazy"
        decoding="async"
        class="size-full object-cover transition-transform duration-700 ease-out-soft group-hover/card:scale-[1.04]"
      />
      <figcaption class="absolute end-2 bottom-2 z-10 max-w-[calc(100%-1rem)] truncate rounded-full bg-black/65 px-2 py-0.5 text-[10px] text-white backdrop-blur-sm">
        <a
          href={props.photo.sourceUrl}
          target="_blank"
          rel="noreferrer"
          class="text-white no-underline visited:text-white hover:underline"
        >
          {props.photo.credit} · {props.photo.license}
        </a>
      </figcaption>
    </figure>
  );
}
