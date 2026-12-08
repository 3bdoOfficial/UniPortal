import { useEffect, useRef, useState } from "react";
import api from "../services/api";
import { resolveImageUrl } from "../utils/imageUrl";

const isDirectPreviewUrl = (url) =>
  !url || url.startsWith("blob:") || url.startsWith("data:");

/**
 * Resolves a protected backend upload path into an authenticated blob URL
 * so images and links work without exposing JWTs in URLs.
 */
function useProtectedFileUrl(rawUrl, onErrorCallback) {
  const resolvedUrl = isDirectPreviewUrl(rawUrl)
    ? rawUrl || ""
    : resolveImageUrl(rawUrl);
  const direct = isDirectPreviewUrl(resolvedUrl);

  const onErrorRef = useRef(onErrorCallback);
  useEffect(() => {
    onErrorRef.current = onErrorCallback;
  }, [onErrorCallback]);

  const [state, setState] = useState({
    source: "",
    blobUrl: "",
    error: false,
  });

  useEffect(() => {
    if (!resolvedUrl || direct) return undefined;

    let cancelled = false;
    let createdUrl = "";

    api
      .get(resolvedUrl, { responseType: "blob" })
      .then((res) => {
        if (cancelled) return;
        createdUrl = URL.createObjectURL(res.data);
        setState({ source: resolvedUrl, blobUrl: createdUrl, error: false });
      })
      .catch(() => {
        if (cancelled) return;
        setState({ source: resolvedUrl, blobUrl: "", error: true });
        onErrorRef.current?.();
      });

    return () => {
      cancelled = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [resolvedUrl, direct]);

  if (!resolvedUrl) {
    return { url: "", error: false, loading: false };
  }

  if (direct) {
    return { url: resolvedUrl, error: false, loading: false };
  }

  const matchesCurrent = state.source === resolvedUrl;
  return {
    url: matchesCurrent ? state.blobUrl : "",
    error: matchesCurrent ? state.error : false,
    loading: !matchesCurrent,
  };
}

export function ProtectedImage({ src, alt, style, onError }) {
  const { url, error } = useProtectedFileUrl(src, onError);

  if (error || !url) return null;

  return <img src={url} alt={alt} style={style} onError={onError} />;
}

export function ProtectedFileLink({
  href,
  children,
  style,
  title,
}) {
  const { url, error } = useProtectedFileUrl(href);

  if (error || !url) return null;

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
