# CVN-MkvDrama for Nuvio

Native Nuvio stream provider. This is a plugin, not a Stremio-compatible addon.

## What it does

- Receives the TMDB ID and requested movie or TV episode from Nuvio.
- Calls the existing `mkvdrama-v3-staging.fly.dev` API at `/api/addon/streams`.
- Uses the v3.1 backend for TMDB matching, season/episode-aware selection, host resolution, and playable-link checks.
- Returns verified stream URLs and quality labels to Nuvio.
- Does not return known shortener URLs such as OUO or exe.io pages.

## Install

1. Publish the contents of this folder to the root of a public GitHub repository.
2. In a Nuvio build that supports plugins, open **Settings → Content & Discovery → Plugins → Add Repository**.
3. Paste the raw URL to your repository's `manifest.json`, for example:
   `https://raw.githubusercontent.com/YOUR-USERNAME/YOUR-REPOSITORY/main/manifest.json`
4. Refresh the repository and enable **CVN-MkvDrama**.

Do not add this URL under Addons. Plugins and Stremio-protocol addons are different systems.

## Backend requirement

The provider expects the v3.1 API endpoint `/api/addon/streams` to be deployed at:
`https://mkvdrama-v3-staging.fly.dev`

The plugin package does not deploy or modify any Fly.io app. The live apps are not touched. If the staging service does not yet run the v3.1 API, the backend must be updated on the staging app before streams can work.

## Limitations

- Scraping and host resolution remain on the staging API. The JavaScript provider runs locally in Nuvio but is not a fully self-contained scraper.
- A host that requires a human verification challenge may still produce no playable result. The plugin does not bypass those challenges.
