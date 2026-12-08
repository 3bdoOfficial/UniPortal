import api from "../services/api";

export const resolveImageUrl = (imageUrl) => {
  if (!imageUrl || typeof imageUrl !== "string") return "";

  const trimmed = imageUrl.trim();
  if (!trimmed) return "";

  if (
    /^https?:\/\//i.test(trimmed) ||
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("data:")
  ) {
    return trimmed;
  }

  const apiBase = api.defaults.baseURL || "http://localhost:5000/api";
  const backendOrigin = apiBase.replace(/\/api\/?$/, "");
  const normalizedPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;

  return `${backendOrigin}${normalizedPath}`;
};