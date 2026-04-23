import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { lanes, nodes } from "../src/data.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const outputDir = path.join(projectRoot, "public", "reference-images");
const manifestPath = path.join(projectRoot, "src", "reference-images.js");
const useCommons = process.argv.includes("--commons");
const laneMap = new Map(lanes.map((lane) => [lane.id, lane]));
const curatedQueries = {
  ollie: ["Ollie skateboard"],
  kickflip: ["Kickflip skateboard"],
  heelflip: ["Heelflip skateboard"],
  boardslide: ["Boardslide skateboard"],
  "fifty-fifty": ["50-50 grind skateboard"],
  "drop-in": ["Drop in skateboarding"],
  "rock-to-fakie": ["Rock to Fakie skateboard"],
  manual: ["Manual skateboarding trick"],
  boneless: ["Boneless skateboard"],
  caveman: ["Caveman skateboard"],
  "cross-step": ["Cross Step longboard"],
  "coleman-slide": ["Coleman slide longboard"],
  "indy-grab": ["Indy grab skateboard"],
  "melon-grab": ["Melon grab skateboard"],
  cruising: ["Skateboarding cruising"],
  carving: ["Skateboard carving"],
};

const curatedThumbUrls = {
  ollie:
    "https://upload.wikimedia.org/wikipedia/commons/thumb/0/06/Ollie_DSC1028_%285048200524%29.jpg/960px-Ollie_DSC1028_%285048200524%29.jpg",
  kickflip:
    "https://upload.wikimedia.org/wikipedia/commons/3/3d/Esplanade_Kickflip_Fakie_%2837814611%29.jpg",
  heelflip: "https://upload.wikimedia.org/wikipedia/commons/b/bf/Heelflip.jpg",
  boardslide:
    "https://upload.wikimedia.org/wikipedia/commons/thumb/7/75/Boardslide_in_an_orange_shirt_at_Far_Rockaway_Skatepark_-_2019.jpg/960px-Boardslide_in_an_orange_shirt_at_Far_Rockaway_Skatepark_-_2019.jpg",
  "fifty-fifty":
    "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a8/0768Partially_nude_boys_of_the_Philippines_skateboarding_50.jpg/960px-0768Partially_nude_boys_of_the_Philippines_skateboarding_50.jpg",
  "drop-in":
    "https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/Drop_In_%28Unsplash%29.jpg/960px-Drop_In_%28Unsplash%29.jpg",
  boneless:
    "https://upload.wikimedia.org/wikipedia/commons/5/5d/ANDY_CVAR_BONELESS_AS_BRIAN_LOTTI_WATCHES_-_LAS_VEGAS_1988_%282908577148%29.jpg",
  caveman:
    "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Caveman-10_%2843766786942%29.jpg/960px-Caveman-10_%2843766786942%29.jpg",
  "coleman-slide":
    "https://upload.wikimedia.org/wikipedia/commons/thumb/2/24/A_boy_performing_a_slide_on_his_longboard.jpg/960px-A_boy_performing_a_slide_on_his_longboard.jpg",
  "indy-grab":
    "https://upload.wikimedia.org/wikipedia/commons/thumb/8/83/Indy_grab_at_Millennium_Skate_Park_during_NYC_Skate_Coalition%27s_Pool_Series_event_-_October_2019.jpg/960px-Indy_grab_at_Millennium_Skate_Park_during_NYC_Skate_Coalition%27s_Pool_Series_event_-_October_2019.jpg",
};

await fs.mkdir(outputDir, { recursive: true });

const manifest = {};

for (const node of nodes) {
  const existing = await findExistingAsset(node.id);

  if (existing && !shouldTryReplacing(existing, node.id)) {
    manifest[node.id] = `/reference-images/${existing}`;
    continue;
  }

  let downloaded = null;

  if (useCommons) {
    downloaded = await fetchCommonsThumb(node);
  }

  if (downloaded) {
    await removeSiblingSvg(node.id);
    manifest[node.id] = `/reference-images/${downloaded}`;
    continue;
  }

  if (existing) {
    manifest[node.id] = `/reference-images/${existing}`;
    continue;
  }

  const fallbackFile = `${node.id}.svg`;
  await fs.writeFile(path.join(outputDir, fallbackFile), renderFallbackSvg(node), "utf8");
  manifest[node.id] = `/reference-images/${fallbackFile}`;
}

const content = `export const referenceImages = ${JSON.stringify(manifest, null, 2)}\n`;
await fs.writeFile(manifestPath, content);

console.log(`wrote ${Object.keys(manifest).length} reference images`);

async function findExistingAsset(id) {
  const files = await fs.readdir(outputDir);
  const match = files.find(
    (file) =>
      file === `${id}.jpg` ||
      file === `${id}.jpeg` ||
      file === `${id}.png` ||
      file === `${id}.webp` ||
      file === `${id}.svg`,
  );
  return match || null;
}

function shouldTryReplacing(existing, id) {
  return useCommons && existing.endsWith(".svg") && id in curatedQueries;
}

async function removeSiblingSvg(id) {
  try {
    await fs.unlink(path.join(outputDir, `${id}.svg`));
  } catch {}
}

async function fetchCommonsThumb(node) {
  if (curatedThumbUrls[node.id]) {
    const direct = await downloadImage(curatedThumbUrls[node.id], node.id);
    if (direct) return direct;
  }

  const queries = [
    ...(curatedQueries[node.id] || []),
    `${node.label} skateboarding`,
    `${node.label} skateboard`,
    `${node.label} skateboard trick`,
  ];

  for (const query of queries) {
    try {
      const url = new URL("https://commons.wikimedia.org/w/api.php");
      url.searchParams.set("action", "query");
      url.searchParams.set("generator", "search");
      url.searchParams.set("gsrsearch", query);
      url.searchParams.set("gsrnamespace", "6");
      url.searchParams.set("prop", "imageinfo");
      url.searchParams.set("iiprop", "url");
      url.searchParams.set("iiurlwidth", "640");
      url.searchParams.set("format", "json");

      const response = await fetch(url, {
        headers: { "user-agent": "skate-trick-graph/0.1 (reference image fetcher)" },
      });
      if (!response.ok) continue;

      const data = await response.json();
      const pages = Object.values(data?.query?.pages || {});
      const page = pages.find(validCommonsPage);
      const thumbUrl = page?.imageinfo?.[0]?.thumburl;
      if (!thumbUrl) continue;

      const fileName = await downloadImage(thumbUrl, node.id);
      if (fileName) return fileName;
    } catch {
      // try next query
    }
  }

  return null;
}

async function downloadImage(url, id) {
  const imageResponse = await fetch(url, {
    headers: { "user-agent": "skate-trick-graph/0.1 (reference image fetcher)" },
  });
  if (!imageResponse.ok) return null;

  const type = imageResponse.headers.get("content-type") || "";
  const extension = type.includes("png") ? "png" : type.includes("webp") ? "webp" : "jpg";
  const fileName = `${id}.${extension}`;
  const arrayBuffer = await imageResponse.arrayBuffer();
  await fs.writeFile(path.join(outputDir, fileName), Buffer.from(arrayBuffer));
  return fileName;
}

function validCommonsPage(entry) {
  const title = String(entry?.title || "").toLowerCase();
  const thumbUrl = entry?.imageinfo?.[0]?.thumburl;
  if (!thumbUrl) return false;
  if (title.endsWith(".svg") || title.endsWith(".pdf")) return false;
  if (
    title.includes("sign") ||
    title.includes("diagram") ||
    title.includes("logo") ||
    title.includes("map")
  )
    return false;
  return true;
}

function renderFallbackSvg(node) {
  const lane = laneMap.get(node.lane);
  const words = escapeXml(node.label);
  const laneLabel = escapeXml(lane.label);
  const color = lane.color;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 720" role="img" aria-label="${words}">
  <rect width="1200" height="720" fill="#f7f7f5"/>
  <rect x="56" y="56" width="1088" height="608" rx="40" fill="#ffffff" stroke="${color}" stroke-width="14"/>
  <rect x="96" y="96" width="180" height="52" rx="26" fill="${color}" opacity="0.12"/>
  <text x="186" y="129" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="24" font-weight="700" fill="${color}">${escapeXml(node.kind)}</text>
  <text x="600" y="332" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="88" font-weight="800" fill="#111111">${words}</text>
  <text x="600" y="408" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="30" font-weight="600" fill="#666666">${laneLabel}</text>
  <text x="600" y="560" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="22" fill="#888888">Reference image placeholder</text>
</svg>`;
}

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}
