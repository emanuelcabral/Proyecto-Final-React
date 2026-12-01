import { useEffect } from "react";

function upsertMeta(attrName, attrValue, content) {
  if (!content) return;
  let tag = document.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attrName, attrValue);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
}

export default function Seo({
  title,
  description,
  noIndex = false,
  ogType = "website",
  image = "",
}) {
  useEffect(() => {
    const tituloFinal = title
      ? `${title} | Vivero Malva`
      : "Vivero Malva | Plantas, macetas y sustratos";

    document.title = tituloFinal;

    if (description) {
      upsertMeta("name", "description", description);
      upsertMeta("property", "og:description", description);
    }

    upsertMeta("property", "og:title", tituloFinal);
    upsertMeta("property", "og:type", ogType);
    upsertMeta("name", "robots", noIndex ? "noindex, nofollow" : "index, follow");

    if (image) {
      upsertMeta("property", "og:image", image);
    }
  }, [title, description, noIndex, ogType, image]);

  return null;
}