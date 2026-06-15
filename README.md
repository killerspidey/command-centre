# 🌐 Global Command Centre

> Real-time global intelligence dashboard with a 3D rotating globe, live air traffic, maritime tracking, seismic feeds, active fire detection, conflict zones, nuclear sites, military bases, and a live news feed.

**No frameworks. No backend. No API keys required.**

Pure HTML + CSS + JavaScript. Open the file and it works.

---

## Preview

```
┌─────────────────────────────────────────────────────────────────┐
│  GLOBAL COMMAND CENTRE          00:00:00 IST          ⬇ EXPORT │
├──────────────┬──────────────────────────────┬───────────────────┤
│ LIVE AIR     │                              │  MARITIME TRAFFIC │
│ TRAFFIC      │     3D ROTATING GLOBE        │  ─────────────────│
│ ─────────    │                              │  INTEL FEED       │
│ callsign...  │   ✈ flights  ⚓ ships        │  ─────────────────│
│              │   ⚡ quakes  🔥 fires        │  BBC · REUTERS    │
│              │   ⚔ conflict ☢ nuclear      │  AL JAZEERA       │
│              │   🎯 bases   ⟳ rotate       │                   │
├──────────────┴──────────────────────────────┴───────────────────┤
│  INCIDENT FEED (USGS+GDACS+FIRMS) │ WEATHER │ SURVEILLANCE CAMS │
└─────────────────────────────────────────────────────────────────┘
```

---

## Features

### 🌍 3D Globe
- Rotating Earth built with [globe.gl](https://github.com/vasturiano/globe-gl) + Three.js
- Dark satellite texture with cyan atmospheric glow
- Drag to spin, scroll to zoom, click any point to fly to it
- Auto-rotate toggle — stops when you interact, resume with button
- All data rendered as 3D points floating above the surface, altitude and size encoded by data value

### ✈ Live Air Traffic
- Real-time flight positions from [OpenSky Network](https://opensky-network.org/) (no key required)
- Shows callsign, country, altitude, speed (kts), heading
- Heading-aware flight icons on the globe
- Refreshes every **30 seconds**
- Falls back to 20+ demo flights (including Indian carriers) if OpenSky rate-limits

### ⚓ Maritime Traffic
- AIS vessel data: vessel name, flag, speed, destination, vessel type
- 14 representative vessels across global shipping lanes
- Naval vessels, tankers, container ships, cruise ships highlighted by type

### ⚡ Seismic & Disaster Feed
- Live earthquakes from [USGS GeoJSON Feed](https://earthquake.usgs.gov/earthquakes/feed/) (2.5+ magnitude, last 24h)
- Global disaster alerts from [GDACS RSS](https://www.gdacs.org/) — floods, tropical cyclones, volcanoes, droughts
- M6+ earthquakes trigger a flashing red alert banner
- Refreshes every **60 seconds**

### 🔥 Active Fires (NASA FIRMS)
- Fire detections from [NASA FIRMS VIIRS](https://firms.modaps.eosdis.nasa.gov/) via CORS proxy
- Falls back to 35 curated hotspot coordinates (Amazon, Congo Basin, Southeast Asia, Siberia, Sahel, Australia, US West) if the API is unavailable
- Refreshes every **120 seconds**

### ⚔ Conflict Zones
- 24 active conflict zones curated from open OSINT sources
- Covers: Gaza, Ukraine (Donetsk/Zaporizhzhia/Kharkiv/Kursk), Sudan, Yemen, DRC, Myanmar, Mali, Burkina Faso, Somalia, Pakistan KPK, Haiti, Colombia, Mexico
- Color-coded by intensity: purple = high, orange = medium, amber = low
- Each marker shows conflict type and active actors

### ☢ Nuclear Facilities
- 25 publicly documented nuclear sites
- Includes: power plants, enrichment facilities, weapons labs, submarine bases, test sites
- Sources: IAEA public records, open academic databases, Wikipedia

### 🎯 Military Bases
- 25 major military installations (publicly documented)
- Covers US overseas bases, Russian expeditionary bases, Chinese overseas facilities, Indian naval/air bases, NATO installations
- Source: open-source military geography, Jane's, Wikipedia

### 📰 Live Intel Feed
- RSS aggregation from BBC World, Reuters, Al Jazeera
- Stories sorted by recency, displayed with source label and age
- Click any story to open the original source
- Refreshes every **180 seconds**

### 🌦 Global Weather
- Live conditions for 8 cities: New York, London, Moscow, Beijing, Sydney, Dubai, Tokyo, Mumbai
- Powered by [Open-Meteo](https://open-meteo.com/) (free, no key required)
- Toggle between °C and °F
- Shows temperature, weather code (CLR/RAIN/STRM etc.), wind speed in knots
- Refreshes every **300 seconds**

### 📡 Surveillance Cams
- Live public DOT/traffic camera feeds
- Times Square NYC, London TFL, I-95 Maryland
- Graceful fallback to "NO SIGNAL" if feed is unavailable
- Refreshes every **90 seconds**

---

## Data Sources

| Layer | Source | Refresh | Key Required |
|---|---|---|---|
| Flights | OpenSky Network API | 30s | No |
| Ships | Static demo data | — | No (AISStream for live) |
| Earthquakes | USGS GeoJSON Feed | 60s | No |
| Disasters | GDACS RSS | 60s | No |
| Fires | NASA FIRMS VIIRS | 120s | No (basic endpoint) |
| Conflict Zones | Curated OSINT | Static | No |
| Nuclear Sites | Open public records | Static | No |
| Military Bases | Open public records | Static | No |
| News | BBC / Reuters / Al Jazeera RSS | 180s | No |
| Weather | Open-Meteo | 300s | No |
| Webcams | Public DOT feeds | 90s | No |

---

## File Structure

```
command-centre/
├── index.html      # Markup and layout only — no inline JS or CSS
├── style.css       # All styles, CSS variables, responsive rules
├── app.js          # All logic: globe, data fetching, rendering, exports
└── README.md
```

---

## Getting Started

### Option 1 — Local (recommended for live feeds)

```bash
git clone https://github.com/YOUR_USERNAME/command-centre.git
cd command-centre
python3 -m http.server 8080
```

Then open `http://localhost:8080` in your browser.

> **Why a local server?** Some live feeds (NASA FIRMS, RSS via proxy) require HTTP context. Opening `index.html` directly via `file://` may block those requests due to browser CORS policy. Everything else (USGS, OpenSky, Open-Meteo) works either way.

### Option 2 — GitHub Pages (instant hosting)

1. Push this repo to GitHub
2. Go to **Settings → Pages → Source → main branch → / (root)**
3. Your dashboard will be live at `https://YOUR_USERNAME.github.io/command-centre`

### Option 3 — Direct file open

For static layers (conflicts, nuclear, bases, demo flights/ships, weather) just double-click `index.html`. Live feeds degrade gracefully to demo data when CORS blocks them.

---

## Controls

| Action | Result |
|---|---|
| Drag globe | Rotate manually |
| Scroll / pinch | Zoom in/out |
| Click a point | Fly camera to that location |
| `R` key | Reset globe to default view |
| `ESC` key | Exit fullscreen |
| ⟳ ROTATE button | Toggle auto-rotation |
| Layer buttons | Show/hide each data layer independently |
| Search box | Fly to a matching flight callsign or vessel name |
| ⬇ EXPORT | Download CSV for flights, ships, quakes, fires, conflicts |

---

## Color Coding

| Color | Meaning |
|---|---|
| 🔵 Cyan | Flights |
| 🟡 Gold | Ships |
| 🔴 Red | High-magnitude quakes (M6+) |
| 🟡 Amber | Medium quakes (M4–6) |
| 🟢 Green | Low quakes / Nuclear sites |
| 🟠 Orange | Active fires / Medium conflicts |
| 🟣 Purple | High-intensity conflict zones |
| 🔶 Red-Orange | Military bases |

---

## Tech Stack

| Component | Technology |
|---|---|
| Globe | [globe.gl](https://github.com/vasturiano/globe-gl) (Three.js) |
| Rendering | WebGL via Three.js |
| Language | Vanilla JavaScript (ES2020+) |
| Styling | Pure CSS with custom properties |
| CORS proxy | [allorigins.win](https://allorigins.win) for RSS feeds |
| Fonts | Space Mono, Inter (Google Fonts) |

No npm. No build step. No bundler. No framework.

---

## Limitations & Known Issues

- **Ships are demo data.** Live AIS requires [AISStream](https://aisstream.io/) (free API key) or [datalastic.com](https://datalastic.com/). PRs welcome.
- **NASA FIRMS** requires a free MAP_KEY for production use. The basic endpoint used here may rate-limit. Register at [firms.modaps.eosdis.nasa.gov](https://firms.modaps.eosdis.nasa.gov/api/area/).
- **OpenSky** rate-limits unauthenticated requests to ~10/hour. Anonymous users share a pool — dashboard falls back to demo flights when the limit is hit.
- **RSS feeds** (BBC, Reuters, Al Jazeera) route through allorigins.win proxy. If the proxy is down, the intel feed shows "FEEDS UNAVAILABLE".
- **WebGL required.** The globe will not render in browsers without WebGL support or if hardware acceleration is disabled.
- **Conflict and static layer data** reflects the situation as of the build date and is not auto-updated. Data should be reviewed and updated periodically.

---

## Roadmap

- [ ] Live AIS ship tracking via AISStream WebSocket
- [ ] ACLED conflict event feed (free API key required)
- [ ] NASA FIRMS with registered MAP_KEY for higher rate limits
- [ ] URL state persistence (lat/lon/zoom/active layers in URL params)
- [ ] Dark/light theme toggle
- [ ] Mobile touch controls optimization
- [ ] Country instability index overlay

---

## About

Built as part of ongoing work in cybersecurity, network security, and SOC tooling. This project was developed to demonstrate real-time data aggregation, OSINT layer integration, and client-side geospatial visualization — skills directly applicable to threat intelligence and situational awareness work.

**Author:** Ghost (killerspidey)
**Stack:** HTML · CSS · JavaScript · globe.gl · Three.js
**License:** MIT

---

## Disclaimer

All data displayed is sourced from publicly available, open APIs and open-source intelligence. Static datasets (conflict zones, nuclear facilities, military bases) are compiled from open academic, journalistic, and governmental sources. This project is intended for educational and research purposes only.
