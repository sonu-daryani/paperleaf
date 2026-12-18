import { useEffect, useState } from 'react';
import type { ImgHTMLAttributes } from 'react';

export const DEFAULT_PRODUCT_IMAGE = '/product-placeholder.svg';

type FallbackImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & {
  src?: string | null;
  fallbackSrc?: string;
};

export function FallbackImage({
  src,
  fallbackSrc = DEFAULT_PRODUCT_IMAGE,
  alt = '',
  ...props
}: FallbackImageProps) {
  const [currentSrc, setCurrentSrc] = useState(src || fallbackSrc);

  useEffect(() => {
    setCurrentSrc(src || fallbackSrc);
  }, [src, fallbackSrc]);

  return (
    <img
      {...props}
      src={currentSrc}
      alt={alt}
      onError={() => {
        if (currentSrc !== fallbackSrc) {
          setCurrentSrc(fallbackSrc);
        }
      }}
    />
  );
}
