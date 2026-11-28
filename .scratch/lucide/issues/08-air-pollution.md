# 08: Air pollution lever

Status: ready-for-agent
Blocked by: 01
Spec: [../spec.md](../spec.md)

Air pollution is linked to 2.6 % of dementia cases. It depends on where the member lives, and on the day.

## What to build

- **Where you live**: a city or postcode field with Open-Meteo's geocoding API (`countryCode=FR`), or "Use my location" (browser geolocation, rounded to about 0.1°). A name or a postcode can match several places (Saint-Denis; 75011 returns "Paris" before "Paris 11"), so let the user pick. Send the town centre, never a home address.
- **Data**: hourly PM2.5 from the Open-Meteo Air Quality API (CAMS Europe, a 0.1° grid of about 11 km), called from the browser: the last 12 months with `start_date` and `end_date` (`past_days` stops at 92), plus today. Credit "Open-Meteo, CAMS" next to the numbers (CC BY 4.0).
- **Rule** in its own folder (`src/screens/pollution/`, or next to the questionnaire): orange if the 12-month mean PM2.5 is above 5 µg/m³, the WHO 2021 annual guideline. Also show today's mean against the 24-hour guideline, 15 µg/m³. For scale: Paris was at 11.2 µg/m³ in 2025 at its grid cell.
- **Copy**: "You can't change the air alone, but you can cut your exposure", followed by 2 or 3 tips (check the air quality before exercising outdoors, avoid busy roads on high days, air your home at quieter times).
- **Fallback**: if the API fails, use a cached Paris sample file so the demo never breaks.

## Acceptance

- Paris gives real numbers, and the lever turns orange if the mean is above the guideline.
- With no network, the fallback is used and the screen says so.

## Notes

- Verified facts (`docs/FACTS.md`): the WHO 2021 guidelines for PM2.5 are 5 µg/m³ as an annual mean and 15 µg/m³ over 24 hours. The Lancet 2024 counts air pollution (mainly PM2.5 and PM10, long-term exposure) as a late-life factor, 2.6 % of cases, and supports the WHO guideline. Put the values in one constants file.
- Open-Meteo's free tier is for non-commercial use: fine for the hackathon demo. A real Alan feature would need a paid plan, or the CAMS data directly.

## Comments

**28 November 2026, done**, with issue 07. Merged into main.

- Paris, live: 10.2 µg/m³ over the last 12 months (orange), 22.5 today. With Open-Meteo blocked, the cached Paris sample (`paris-sample.json`, real daily means from 28 November 2025 to 28 November 2026) is used, and the card says so.
- Results: `pm25Mean`, `pm25Today`, `pm25Place` (the town, "your location", or "Paris (saved sample)").
- "Use current location" is not tested live, because it needs the browser's permission. Its 0.1° rounding is unit-tested.
