import { readFile, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const routeConfig = JSON.parse(
  await readFile(join(root, "src", "lib", "routeSeo.json"), "utf8")
);
const outputDirectory = join(root, "dist");
const sourceHtml = await readFile(join(outputDirectory, "index.html"), "utf8");
const origin = "https://playbrainscape.com";

function escapeAttribute(value) {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function setMeta(html, attribute, key, content) {
  const keyPattern = escapeRegExp(key);
  const tagPattern = new RegExp(
    `<meta\\s+[^>]*\\b${attribute}=["']${keyPattern}["'][^>]*\\/?>`,
    "i"
  );
  const tag = `<meta ${attribute}="${escapeAttribute(key)}" content="${escapeAttribute(content)}">`;
  return tagPattern.test(html)
    ? html.replace(tagPattern, tag)
    : html.replace("</head>", `  ${tag}\n  </head>`);
}

function setCanonical(html, url) {
  const tagPattern = /<link\s+[^>]*\brel=["']canonical["'][^>]*\/?>/i;
  const tag = `<link rel="canonical" href="${escapeAttribute(url)}">`;
  return tagPattern.test(html)
    ? html.replace(tagPattern, tag)
    : html.replace("</head>", `  ${tag}\n  </head>`);
}

for (const route of Object.values(routeConfig)) {
  let html = sourceHtml.replace(/<title>[\s\S]*?<\/title>/i, `<title>${route.title}</title>`);
  const imageUrl = `${origin}${route.image}`;
  const metadata = [
    ["name", "description", route.description],
    ["property", "og:type", "website"],
    ["property", "og:site_name", "PlayBrainscape"],
    ["property", "og:title", route.title],
    ["property", "og:description", route.description],
    ["property", "og:url", `${origin}${route.path}`],
    ["property", "og:image", imageUrl],
    ["property", "og:image:type", "image/png"],
    ["property", "og:image:width", "1200"],
    ["property", "og:image:height", "630"],
    ["property", "og:image:alt", route.title],
    ["name", "twitter:card", "summary_large_image"],
    ["name", "twitter:title", route.title],
    ["name", "twitter:description", route.description],
    ["name", "twitter:image", imageUrl],
    ["name", "twitter:image:alt", route.title],
  ];

  for (const [attribute, key, content] of metadata) {
    html = setMeta(html, attribute, key, content);
  }
  html = setCanonical(html, `${origin}${route.path}`);

  const outputName = route.path === "/" ? "index.html" : `${basename(route.path)}.html`;
  await writeFile(join(outputDirectory, outputName), html, "utf8");
}
