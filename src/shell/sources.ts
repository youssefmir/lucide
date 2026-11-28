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
    title: 'Falls, sleep and breathing',
    sources: [
      {
        // FACTS 14
        usedFor: 'Removing tripping hazards at home',
        citation: 'Stark S, et al. Home hazard removal to reduce falls among community-dwelling older adults. JAMA Network Open 2021.',
        url: 'https://doi.org/10.1001/jamanetworkopen.2021.22044',
      },
      {
        // FACTS 14
        usedFor: 'The five chair rises',
        citation: 'Cruz-Jentoft AJ, et al. Sarcopenia: revised European consensus on definition and diagnosis. Age and Ageing 2019.',
        url: 'https://pubmed.ncbi.nlm.nih.gov/30312372/',
      },
      {
        // FACTS 15
        usedFor: 'Questions in the sleep diary',
        citation: 'Carney CE, et al. The Consensus Sleep Diary: standardizing prospective sleep self-monitoring. Sleep 2012.',
        url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3250369/',
      },
      {
        // FACTS 15
        usedFor: 'The GP discussion about breathing symptoms and spirometry',
        citation: 'Haute Autorité de Santé. Détecter et diagnostiquer la BPCO.',
        url: 'https://www.has-sante.fr/jcms/p_3118475/fr/detecter-et-diagnostiquer-la-bpco-meme-sans-symptome-apparent',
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
        usedFor: 'Wearable history shown in Lucide',
        citation: 'Thryve provides the optional wearable connection. Demo profiles use illustrative readings.',
        url: 'https://www.thryve.health/',
      },
      {
        usedFor: "Today's quest: daily steps and sleep of the Thryve hackathon data profiles",
        citation: 'Thryve Web API, daily dynamic values (QA environment).',
        url: 'https://docs.thryve.health/',
      },
    ],
  },
  {
    title: 'The avatar',
    sources: [
      {
        usedFor: 'The body',
        citation: 'MakeHuman Community hm08 base mesh, CC0 1.0, fitted by Pulsar.',
        url: 'https://github.com/makehumancommunity/mpfb2',
      },
      {
        usedFor: 'The organs of the male body',
        citation: 'BodyParts3D, © The Database Center for Life Science, CC BY 4.0.',
        url: 'https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html',
      },
      {
        usedFor: 'The organs of the female body, and the male lungs',
        citation: 'HuBMAP Consortium, Human Reference Atlas 3D reference organs, CC BY 4.0.',
        url: 'https://humanatlas.io/3d-reference-library',
      },
    ],
  },
]
