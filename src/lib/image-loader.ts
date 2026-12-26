import type { ImageLoaderProps } from "next/image";

export default function tewuImageLoader({
  src,
  width,
  quality,
}: ImageLoaderProps): string {
  const q = quality ?? 75;
  if (src.startsWith("https://res.cloudinary.com/")) {
    return src.replace("/upload/", `/upload/f_auto,q_${q},w_${width},c_limit/`);
  }
  if (src.startsWith("https://images.unsplash.com/")) {
    const sep = src.includes("?") ? "&" : "?";
    return `${src}${sep}w=${width}&q=${q}&auto=format&fit=max`;
  }
  return src;
}
