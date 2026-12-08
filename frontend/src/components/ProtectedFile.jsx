import { resolveImageUrl } from "../utils/imageUrl";

/**
 * Renders an uploaded Cloudinary image (or local blob/data preview) safely.
 */
export function ProtectedImage({ src, alt, style, onError }) {
  const url = resolveImageUrl(src);
  if (!url) return null;

  return <img src={url} alt={alt} style={style} onError={onError} />;
}

/**
 * Renders a direct link to an uploaded Cloudinary image asset.
 */
export function ProtectedFileLink({ href, children, style, title }) {
  const url = resolveImageUrl(href);
  if (!url) return null;

  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      style={style}
      title={title}
    >
      {children}
    </a>
  );
}
