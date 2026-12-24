# Aurora watch, Adelaide

A one-page, phone-friendly answer to "can I see the southern lights from Adelaide tonight?"

- **Simple view** (default): a plain verdict for tonight, dark hours, clouds, Moon, what's happening right now, the next three nights, and nearby spots with directions. Detail sits behind the ⓘ buttons.
- **Detailed view**: storm signals, a historical prior from 644 Earth-arriving CMEs (Richardson and Cane ICME list, 1996 to mid-2026), and a site map.

Live data comes straight from the browser: NOAA SWPC JSON feeds (Kp forecast, 1-minute Kp, real-time solar wind) and Open-Meteo cloud cover. No keys, no server. It refreshes every 15 minutes while open and keeps the last good copy on the phone.

It can't send alerts by itself; that needs a server.

## Building

`index.html` is generated: `python3 src/build.py` splices `src/simple*.{html,css,js}` into `src/v1.html`.
