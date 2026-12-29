import type { ComponentPropsWithRef } from 'react';
import placeholders from '@/content/placeholders.json';

type StillProps = ComponentPropsWithRef<'img'> & { src: string; sizes: string };

/** An image that holds a blurred preview of itself until the real file lands. */
export function Still({ src, sizes, alt = '', style, ...rest }: StillProps) {
  const tiny = (placeholders as Record<string, string>)[src];
  return (
    <img
      src={src}
      srcSet={`${src.replace('.avif', '-640.avif')} 640w, ${src} 1600w`}
      sizes={sizes}
      alt={alt}
      loading="lazy"
      decoding="async"
      style={{
        backgroundImage: tiny && `url(data:image/webp;base64,${tiny})`,
        backgroundSize: 'cover',
        ...style,
      }}
      {...rest}
    />
  );
}
