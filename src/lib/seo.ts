export interface RouteSeo {
  title: string;
  description: string;
  path: string;
  image: string;
}

const ORIGIN = "https://playbrainscape.com";

export function applyRouteSeo({ title, description, path, image }: RouteSeo): void {
  document.title = title;

  const setMeta = (attr: "name" | "property", key: string, content: string) => {
    let element = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
    if (!element) {
      element = document.createElement("meta");
      element.setAttribute(attr, key);
      document.head.appendChild(element);
    }
    element.setAttribute("content", content);
  };

  setMeta("name", "description", description);
  setMeta("property", "og:type", "website");
  setMeta("property", "og:site_name", "PlayBrainscape");
  setMeta("property", "og:title", title);
  setMeta("property", "og:description", description);
  setMeta("property", "og:url", `${ORIGIN}${path}`);
  setMeta("property", "og:image", `${ORIGIN}${image}`);
  setMeta("property", "og:image:type", "image/png");
  setMeta("property", "og:image:width", "1200");
  setMeta("property", "og:image:height", "630");
  setMeta("property", "og:image:alt", title);
  setMeta("name", "twitter:card", "summary_large_image");
  setMeta("name", "twitter:title", title);
  setMeta("name", "twitter:description", description);
  setMeta("name", "twitter:image", `${ORIGIN}${image}`);
  setMeta("name", "twitter:image:alt", title);

  let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement("link");
    canonical.setAttribute("rel", "canonical");
    document.head.appendChild(canonical);
  }
  canonical.setAttribute("href", `${ORIGIN}${path}`);
}
