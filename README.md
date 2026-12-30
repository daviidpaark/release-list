# Release List

A Spicetify custom app that displays new releases from artists you follow in a chronological, day-by-day feed with filtering, customizable release types, and local caching. Find it in the left sidebar under the calendar icon.

Companion to [Random Library](https://github.com/daviidpaark/random-library); both apps share the same card and artwork design. Inspired by [jakubito/spotify-release-list](https://github.com/jakubito/spotify-release-list).

## Features

- **Grouping Modes**
  - **Day-by-Day Timeline** (default): Releases grouped into daily sections (*Today*, *Yesterday*, day of week, or calendar date), with how many albums, EPs and singles each has.
  - **Day, split by type**: Daily sections split into *Albums*, *EPs*, and *Singles*.
  - **By Release Type**: *Albums* first, then *EPs*, then *Singles*, each sorted chronologically.
  - Albums come before EPs, and singles follow as compact rows. Within a day, order by artist or release date; grouping by type keeps each type in date order.
- **Filters and Search**
  - Toggle **Albums**, **EPs**, and **Singles** on the filter bar, which shows how many of each there are. Your choices are remembered.
  - Spotify groups EPs with singles, so a single with 4 or more tracks is classified as an EP.
  - Search by release title or artist name.
  - Range: the last *7*, *14*, *30*, *60* or *90 days*, *All time*, or custom dates. When a range is empty, a button widens it to the next one with releases.
  - Sort by *Newest First* or *Oldest First*.
- **Library Status**
  - A `+` on hover saves a release to your library, and a `✓` marks the saved ones.
  - Clicking the ✓ asks before removing the release.
  - **`In Library`** filter chip to show only saved releases.
- **Cards and Artwork**
  - Hover to reveal a green play button that starts playback immediately.
  - Click a card or title to open the album page; click an artist name to open the artist page.
  - A colored dot marks **Albums**, **EPs**, and **Singles**, with a color picker, `#RRGGBB` input, and reset button for each.
  - Cards, names and buttons work with the keyboard, colors follow your Spicetify theme, and the grid scales from ultra-wide displays down to compact split-screen windows.

## How It Works

- Catalog data is cached locally in IndexedDB (`ReleaseListDB`), so opening the app loads cached results without network requests.
- New releases are fetched only when you press **Refresh** or trigger a resync from Settings. A line under the header shows the progress, and a message at the end says how many releases are new.
- **Refresh** sends one request per followed artist and only pages a full discography when that artist's release count has changed. **Full resync** pages every discography again.
- Releases from artists you no longer follow are removed on the next sync.
- After showing new releases, the first **Refresh** each day also checks a seventh of the followed artists for upcoming (pre-save) releases, so a new one can take about a week of daily refreshes to appear. The first sync and every full resync check everyone. These show in a collapsible **Coming Soon** section above the feed; clicking one opens Spotify's countdown page, where you can pre-save it.
- Sync runs with at most **3 concurrent requests** and an **80ms delay** between requests to avoid HTTP `429 Too Many Requests` errors.
- When Spotify does answer `429`, every worker pauses (5s, then 15s, then 30s) and the request is retried, so no artist is skipped.
- Limit scan depth to *90 Days*, *180 Days*, *365 Days*, or *All Time* to avoid pulling entire discographies.
- [Random Library](https://github.com/daviidpaark/random-library) reads this cache (read-only) to show release dates for your saved albums and to build its **Discover** mode.

## Settings

Click the gear in the top bar:

- **Feed**: Grouping mode and order within a day.
- **Colors**: Release type colors.
- **Web Sync**: An optional Web Sync address. With the address of a [Streaming Library](https://github.com/daviidpaark/streaming-library) container set, **Sync now** and **Refresh** push the release catalog to it so you can browse it from a phone. On another computer with the same address, Release List loads that catalog whenever it is newer than its own instead of syncing again; the public read-only address works for loading. With the read-only address, **Refresh** loads the server's catalog instead of syncing from Spotify, and **Sync to Web Now** is hidden.
- **Sync**: Catalog depth, full resync, and last sync details (duration, requests, changed artists, failures and their reasons, rate-limit pauses).
- **Storage**: Cached release and artist counts, and clearing the catalog.

## Requirements

- [Spicetify](https://spicetify.app) installed and configured (`spicetify backup` run at least once)
- Spotify desktop app

## Install

### Windows (PowerShell)

```powershell
iwr -useb "https://raw.githubusercontent.com/daviidpaark/release-list/main/install.ps1" | iex
```

### macOS / Linux

```bash
curl -fsSL "https://raw.githubusercontent.com/daviidpaark/release-list/main/install.sh" | bash
```

The script will:

1. Verify `spicetify` is in your PATH and locate your `config-xpui.ini`
2. Download `index.js` and `manifest.json` into your Spicetify `CustomApps/release-list/` folder
3. Register `release-list` in `config-xpui.ini`
4. Run `spicetify apply`

Restart Spotify if it was already open.

## Uninstall

### Windows (PowerShell)

```powershell
iwr -useb "https://raw.githubusercontent.com/daviidpaark/release-list/main/uninstall.ps1" | iex
```

### macOS / Linux

```bash
curl -fsSL "https://raw.githubusercontent.com/daviidpaark/release-list/main/uninstall.sh" | bash
```

## Icons

Icons come from [Material Icons](https://github.com/google/material-design-icons) (Apache 2.0), [Feather](https://github.com/feathericons/feather) (MIT), and the glyph set Spotify's desktop client exposes through Spicetify (`Spicetify.SVGIcons`).

## Disclaimer

This project is an independent, open-source custom app and is not affiliated with, sponsored by, or endorsed by Spotify. Spotify is a registered trademark of Spotify AB.

## AI Disclosure

> [!NOTE]
> This is a personal homelab project developed with the assistance of **GitHub Copilot (Claude Sonnet / Opus)**, **Google Antigravity (Gemini Flash / Pro)**, and **Claude Code (Claude Opus)**. It is shared publicly for other Spotify and Spicetify users. Feedback and issue reports are welcome.

## License

[MIT License](LICENSE) © 2026 David Park
