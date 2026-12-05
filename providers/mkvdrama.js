/* CVN-MkvDrama native Nuvio provider.
 * The v3.1 scraper stays on the existing staging API. The API performs TMDB
 * matching, season/episode selection, host resolution and playable checks.
 */
var API_BASE = "https://mkvdrama-v3-staging.fly.dev";
var PROVIDER_NAME = "CVN-MkvDrama";
var DEFAULT_QUALITIES = "2160p,1080p,720p,480p";

function isHttpUrl(value) {
  return typeof value === "string" && /^https?:\/\//i.test(value);
}

function isKnownShortener(value) {
  try {
    var host = new URL(value).hostname.toLowerCase().replace(/^www\./, "");
    return host === "ouo.io" || host === "exe.io" || host === "exeygo.com" ||
      host === "cutw.in" || host === "oii.la";
  } catch (_) {
    return true;
  }
}

function getStreams(tmdbId, mediaType, season, episode) {
  if (!tmdbId) return Promise.resolve([]);
  var type = mediaType === "movie" ? "movie" : "tv";
  var params = [
    "tmdbId=" + encodeURIComponent(String(tmdbId)),
    "type=" + encodeURIComponent(type),
    "qualities=" + encodeURIComponent(DEFAULT_QUALITIES)
  ];
  if (type === "tv" && season != null) params.push("season=" + encodeURIComponent(String(season)));
  if (type === "tv" && episode != null) params.push("episode=" + encodeURIComponent(String(episode)));

  var endpoint = API_BASE + "/api/addon/streams?" + params.join("&");
  return fetch(endpoint, { headers: { "Accept": "application/json" } })
    .then(function (response) {
      if (!response.ok) throw new Error("MkvDrama API returned HTTP " + response.status);
      return response.json();
    })
    .then(function (data) {
      var rows = Array.isArray(data.streams) ? data.streams : [];
      var seen = {};
      return rows.filter(function (item) {
        if (!item || !isHttpUrl(item.url) || isKnownShortener(item.url)) return false;
        if (seen[item.url]) return false;
        seen[item.url] = true;
        return true;
      }).map(function (item) {
        var parts = [item.quality, item.filename, item.host || item.container || item.block]
          .filter(Boolean);
        return {
          name: PROVIDER_NAME,
          title: parts.join(" | ") || "MkvDrama stream",
          url: item.url,
          quality: item.quality || "Unknown",
          headers: { "Referer": "https://mkvdrama.net/" }
        };
      });
    })
    .catch(function (error) {
      console.error("[MkvDrama] Provider error:", error && error.message ? error.message : String(error));
      return [];
    });
}

module.exports = { getStreams: getStreams };
