export type BannerName = 'why' | 'craft' | 'words' | 'process';

/** A film frame that dissolves into the panel from right to left. */
export function Backdrop({ name }: { name: BannerName }) {
  return (
    <img
      src={`/assets/banners/${name}-1920.avif`}
      srcSet={`/assets/banners/${name}-900.avif 900w, /assets/banners/${name}-1920.avif 1920w`}
      sizes="100vw"
      alt=""
      loading="lazy"
      decoding="async"
      className="book-backdrop absolute inset-y-0 right-0 h-full w-full object-cover md:w-3/4"
    />
  );
}
