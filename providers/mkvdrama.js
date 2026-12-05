/* Mkvdrama — Nuvio plugin provider.
 *
 * This is a Nuvio *plugin*, not a Stremio addon. It runs on your
 * device inside Nuvio (QuickJS/Hermes), and it does NOT scrape
 * mkvdrama.net itself — the AES handshake, ouo.io resolving and
 * Cloudflare handling all stay on your hosted server.
 *
 * It calls your hosted Mkvdrama addon (the Stremio-protocol server
 * in nuvio-addon/) and maps its /stream/... results to Nuvio
 * stream objects:
 *   GET {addonUrl}/stream/movie/tmdb:1010581.json
 *   GET {addonUrl}/stream/series/tmdb:1396:1:1.json
 *
 * Set the addon URL in the provider settings. Default is the Fly.io
 * example from DEPLOY.md — change it to your real deployed URL.
 *
 * Hermes-safe: Promise chains only, no async/await, no Node modules.
 * `fetch` and `console` are provided by Nuvio. Tested with Node 24.
 */

var DEFAULT_ADDON_URL = "https://mkvdrama-addon.fly.dev";

function getAddonUrl() {
  var settings = (typeof globalThis !== "undefined" && globalThis.SCRAPER_SETTINGS) || {};
  var url = settings.addonUrl || settings.scraperUrl || DEFAULT_ADDON_URL;
  return String(url).replace(/\/+$/, "");
}

function qualityFrom(text) {
  var m = String(text || "").match(/(2160p|1080p|720p|480p|4K)/i);
  return m ? m[1] : "1080p";
}

function sizeFrom(title) {
  var m = String(title || "").match(/\[([^\]\n]{1,20})\]/);
  return m ? m[1] : undefined;
}

function mapStream(s) {
  var out = {
    name: s.name || "Mkvdrama",
    title: s.title || s.name || "Mkvdrama",
    url: s.url,
    quality: qualityFrom((s.name || "") + " " + (s.title || ""))
  };
  var size = sizeFrom(s.title);
  if (size) out.size = size;
  // Embed streams (Vidy / Vidly) open in a browser/external player.
  if (s.externalUrl && s.externalUrl !== s.url) out.externalUrl = s.externalUrl;
  if (s.headers) out.headers = s.headers;
  return out;
}

function getStreams(tmdbId, mediaType, season, episode) {
  var addonUrl = getAddonUrl();
  var isTv = mediaType === "tv" || mediaType === "series";
  var type = isTv ? "series" : "movie";
  var itemId = isTv
    ? "tmdb:" + tmdbId + ":" + (season || 1) + ":" + (episode || 1)
    : "tmdb:" + tmdbId;
  var url = addonUrl + "/stream/" + type + "/" + encodeURIComponent(itemId) + ".json";

  console.log("[Mkvdrama] Fetching " + url);
  return fetch(url, { headers: { Accept: "application/json" } })
    .then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    })
    .then(function (data) {
      var streams = (data && data.streams) || [];
      console.log("[Mkvdrama] Found " + streams.length + " streams");
      return streams
        .filter(function (s) { return s && s.url; })
        .map(mapStream);
    })
    .catch(function (error) {
      console.error("[Mkvdrama] Error: " + error.message);
      return [];
    });
}

function onSettings() {
  return Promise.resolve([
    { type: "header", label: "Mkvdrama addon" },
    {
      type: "info",
      label: "This plugin calls your hosted Mkvdrama addon. It does not scrape mkvdrama.net on your phone."
    },
    {
      type: "text",
      key: "addonUrl",
      label: "Addon URL",
      placeholder: DEFAULT_ADDON_URL,
      description: "Public URL of your deployed addon, e.g. https://mkvdrama-addon.fly.dev — no trailing slash, no /manifest.json"
    }
  ]);
}

module.exports = { getStreams: getStreams, onSettings: onSettings };
