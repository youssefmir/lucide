/**
 * The air pollution lever: every value in one place, with its source.
 * Facts: docs/FACTS.md, section 12 (Lancet Commission 2024, WHO 2021, Open-Meteo).
 */

/**
 * WHO Air Quality Guidelines 2021, table 0.1: PM2.5 annual mean, in µg/m³.
 * The Lancet Commission 2024 supports this guideline. Above it, the lever turns orange.
 * https://www.who.int/publications/i/item/9789240034228
 */
export const WHO_PM25_ANNUAL = 5

/**
 * WHO Air Quality Guidelines 2021, table 0.1: PM2.5 24-hour mean, in µg/m³.
 * It is a 99th percentile: 3 to 4 days above it per year are allowed.
 */
export const WHO_PM25_24H = 15

/** WHO 2021: the 24-hour guideline is a 99th percentile, so this many days a year may be above it. */
export const WHO_24H_DAYS_ALLOWED = '3 to 4'

/**
 * The browser position is rounded to this step before it leaves the device: 0.1° is about
 * 11 km, the size of one CAMS Europe grid cell, so precision is not lost and no home address leaks.
 */
export const LOCATION_STEP_DEG = 0.1

/** CAMS Europe grid, as Open-Meteo documents it: 0.1°, about 11 km. */
export const GRID_KM = 11

/**
 * Open-Meteo, free tier: no key, non-commercial use only (fine for the hackathon demo;
 * a real Alan feature needs a paid plan, or the CAMS data directly).
 * https://open-meteo.com/en/docs/air-quality-api
 */
export const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search'
export const AIR_QUALITY_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality'
export const COUNTRY_CODE = 'FR'
export const PLACES_COUNT = 5
export const TIMEZONE = 'Europe/Paris'
export const REQUEST_TIMEOUT_MS = 10_000

/** The data are under CC BY 4.0: this credit sits next to the numbers. */
export const CREDIT = 'Open-Meteo, CAMS'
export const CREDIT_URL = 'https://open-meteo.com/en/docs/air-quality-api'
export const LICENCE = 'CC BY 4.0'
export const LICENCE_URL = 'https://creativecommons.org/licenses/by/4.0/'
