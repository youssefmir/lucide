// The studies, standards and data behind every figure and test in Lucide.
// Each entry is in docs/FACTS.md (section in the comment). The Sources sheet lists them.

export interface Source {
  /** What the member sees it for. */
  usedFor: string
  citation: string
  url: string
}

export interface SourceGroup {
  title: string
  sources: Source[]
}

export const SOURCE_GROUPS: readonly SourceGroup[] = [
  {
    title: 'The 14 levers',
    sources: [
      {
        // FACTS 1
        usedFor: 'The 14 risk factors and their share of dementia cases',
        citation:
          'Livingston G, et al. Dementia prevention, intervention, and care: 2024 report of the Lancet standing Commission. The Lancet 2024; 404: 572–628, table 1.',
        url: 'https://doi.org/10.1016/S0140-6736(24)01296-0',
      },
    ],
  },
  {
    title: 'Hearing',
    sources: [
      {
        // FACTS 6a
        usedFor: 'The digits-in-noise test',
        citation:
          'Smits C, Kapteyn TS, Houtgast T. Development and validation of an automatic speech-in-noise screening test by telephone. International Journal of Audiology 2004; 43 (1): 15–28.',
        url: 'https://pubmed.ncbi.nlm.nih.gov/14974624/',
      },
      {
        // FACTS 6b
        usedFor: 'The reference for normal hearing',
        citation:
          'Jansen S, et al. The French digit triplet test: a hearing screening tool for speech intelligibility in noise. International Journal of Audiology 2010; 49 (5): 378–387.',
        url: 'https://doi.org/10.3109/14992020903431272',
      },
      {
        // FACTS 6
        usedFor: 'The same kind of test in the WHO hearWHO app',
        citation: 'WHO. Frequently asked questions about hearing checks and the hearWHO app.',
        url: 'https://www.who.int/news-room/questions-and-answers/item/frequently-asked-questions-about-hearing-checks-and-the-hearwho-app',
      },
      {
        // FACTS 7
        usedFor: 'How hearing changes with age, in the dinner at 70',
        citation: 'ISO 7029:2000. Acoustics: statistical distribution of hearing thresholds as a function of age.',
        url: 'https://www.iso.org/standard/42916.html',
      },
      {
        // FACTS 2c
        usedFor: 'Hearing aids and cognitive decline',
        citation:
          'Yeo BSY, et al. Association of hearing aids and cochlear implants with cognitive decline and dementia: a systematic review and meta-analysis. JAMA Neurology 2023; 80 (2): 134–141.',
        url: 'https://pubmed.ncbi.nlm.nih.gov/36469314/',
      },
      {
        // FACTS 2a
        usedFor: 'The ACHIEVE trial on hearing care',
        citation:
          'Lin FR, et al. Hearing intervention versus health education control to reduce cognitive decline in older adults with hearing loss (ACHIEVE). The Lancet 2023; 402: 786–797.',
        url: 'https://doi.org/10.1016/S0140-6736(23)01406-X',
      },
    ],
  },
  {
    title: 'Vision',
    sources: [
      {
        // FACTS 8a
        usedFor: 'The threshold for visual impairment (5/10)',
        citation: 'WHO. World report on vision, 2019.',
        url: 'https://www.who.int/docs/default-source/documents/publications/world-vision-report-accessible.pdf',
      },
      {
        // FACTS 3
        usedFor: 'Cataract surgery and dementia',
        citation:
          'Lee CS, et al. Association between cataract extraction and development of dementia. JAMA Internal Medicine 2022; 182 (2): 134–141.',
        url: 'https://pubmed.ncbi.nlm.nih.gov/34870676/',
      },
    ],
  },
  {
    title: 'Steps and sleep',
    sources: [
      {
        // FACTS 4
        usedFor: 'The two daily step targets',
        citation:
          'del Pozo Cruz B, et al. Association of daily step count and intensity with incident dementia in 78,430 adults living in the UK. JAMA Neurology 2022; 79 (10): 1059–1063.',
        url: 'https://doi.org/10.1001/jamaneurol.2022.2672',
      },
      {
        // FACTS 5
        usedFor: 'Short sleep, shown as a side signal',
        citation:
          'Sabia S, et al. Association of sleep duration in middle and old age with incidence of dementia. Nature Communications 2021; 12: 2289.',
        url: 'https://doi.org/10.1038/s41467-021-22354-2',
      },
    ],
  },
  {
    title: 'Air and questions',
    sources: [
      {
        // FACTS 12
        usedFor: 'The PM2.5 guidelines (5 µg/m³ a year, 15 µg/m³ a day)',
        citation: 'WHO global air quality guidelines, 2021, table 0.1.',
        url: 'https://www.who.int/publications/i/item/9789240034228',
      },
      {
        // FACTS 12
        usedFor: 'The air where you live',
        citation: 'Open-Meteo Air Quality API, with data from CAMS (Copernicus), CC BY 4.0.',
        url: 'https://open-meteo.com/en/docs/air-quality-api',
      },
      {
        // FACTS 13
        usedFor: 'The two mood questions',
        citation:
          'Kroenke K, Spitzer RL, Williams JBW. The Patient Health Questionnaire-2: validity of a two-item depression screener. Medical Care 2003; 41 (11): 1284–1292.',
        url: 'https://pubmed.ncbi.nlm.nih.gov/14583691/',
      },
    ],
  },
  {
    title: 'Watch data',
    sources: [
      {
        // FACTS 10
        usedFor: 'The steps and sleep of the demo members',
        citation: 'Thryve, a synthetic data set of one year of wearable data for 1,000 people.',
        url: 'https://www.thryve.health/',
      },
    ],
  },
]
