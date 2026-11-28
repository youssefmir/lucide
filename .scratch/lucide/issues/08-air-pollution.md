# 08: Air pollution lever

Status: ready-for-agent
Blocked by: 01
Spec: [../spec.md](../spec.md)

Air pollution is linked to 2.6 % of dementia cases. It depends on where the member lives, and on the day.

## What to build

- **Where you live**: a city field with geocoding (Open-Meteo's geocoding API), or "Use my location" (browser geolocation, rounded to about 0.1°).
- **Data**: PM2.5 from the Open-Meteo Air Quality API (European CAMS data), for the past months (`past_days`, as far back as the API allows) and for today. Called from the browser.
- **Rule** in `src/screens/questionnaire/pollution.ts` (or its own folder): orange if the mean PM2.5 is above the WHO annual guideline. Also show today's value against the WHO 24-hour guideline.
- **Copy**: "You can't change the air alone, but you can cut your exposure", followed by 2 or 3 tips (check the air quality before exercising outdoors, avoid busy roads on high days, air your home at quieter times).
- **Fallback**: if the API fails, use a cached Paris sample file so the demo never breaks.

## Acceptance

- Paris gives real numbers, and the lever turns orange if the mean is above the guideline.
- With no network, the fallback is used and the screen says so.

## Notes

The WHO guideline values (we expect 5 µg/m³ for the annual mean and 15 µg/m³ for 24 hours) and the API details (`past_days` limit, resolution, terms of use) are being checked. Take them from `docs/FACTS.md` once they are there, and put them in one constants file.
