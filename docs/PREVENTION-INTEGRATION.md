# Lucide prevention in Alan

## Try the product

- Continue as a guest, open Health checks and choose a concern, and complete a check without an account or a watch.
- In **Steadiness at home**, open the hallway example. Confirm the cable, save the action, open the paired before and after image, and mark the action done. The bathroom example adds a bath mat and slippers. Personal photos and the comparison stay in memory while the page is open. Confirmed actions you save stay on this browser.
- Import a room photo. [OWL-ViT](https://huggingface.co/Xenova/owlvit-base-patch32) can suggest rugs, cords, boxes, shoes, clothes or towels, bags, low stools and toys. [SlimSAM](https://huggingface.co/Xenova/slimsam-77-uniform/tree/7c8459c48dabad6291b384c97be46c451c25d6c4) outlines the objects from their boxes. The card keeps the name and advice if a mask is unavailable. Use the [CDC checklist](https://www.cdc.gov/steadi/pdf/steadi-brochure-checkforsafety-508.pdf) to verify lighting, stairs, walking space and bathroom supports in person.
- The supervised Timed Up and Go uses a stopwatch. Five chair rises can use a stopwatch or [MediaPipe Pose Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker?tab=Web). The camera records the five standing timestamps locally, with no video saved or sent. A tracking failure cancels the attempt. Both times and any fracture referral appear in the downloadable checklist. Ask the member to take this to their GP or physiotherapist.
- On **Sleep**, answer the breathing questions and add a morning to the diary. The diary can be downloaded and stays on this browser across visits.
- On **Breathing**, record recurring symptoms and exposures. The summary can be taken to a GP to discuss spirometry.
- The deployed Docker image uses an generated watch fixture with variable days and missing readings for the two named demo profiles. The hackathon dataset and its summary stay outside the public image. Guest and local accounts do not load synthetic readings as their own.

## Alan hand-off

Each check shows an action as soon as there is a result. The member can add selected checks to a shared care summary, remove entries and download a copy. The summary keeps the saved observations and their dates in the browser. The account buttons open Alan's documented [member entry point](https://alan.com/app/dashboard), with public details for [Mo and the clinic](https://alan.com/fr-fr/trust-center/mo-faq), [physiotherapy and Alan Map](https://alan.com/fr-fr/assurance-sante/remboursements-sante/a/remboursement-kine), [Alan Play](https://alan.com/play) and [Alan Shop](https://alan.com/eyewear). The care plan's buttons open [Alan Map](https://alan.com/map), [Alan Clinic](https://alan.com/clinique), Alan Play and Alan Shop. Every link opens in a new tab; `docs/ALAN.md` lists how each one was checked. Alan offers a [visual acuity check](https://alan.com/fr-fr/blog/etre-partenaire-sante/a/le-test-dacuite-visuelle-alan-quesaco). The product can use a result the member supplies and guide them to an eye appointment. Importing an Alan test result, attaching a summary in Mo, opening a specific in-app view or reading individual coverage requires an approved Alan integration. The guest flow generates its care plan locally.

## Optional Thryve staging connection

The staging integration uses the [user endpoint](https://docs.thryve.health/integrate-your-web-app/create-thryve-user), the [web connection widget](https://docs.thryve.health/connect-data-sources), the [daily data endpoint](https://docs.thryve.health/access-data-via-wearable-api/get-daily-data) and the [deletion endpoint](https://docs.thryve.health/further-resources/v5-api-reference/delete-end-user). Configure these server variables in the staging environment.

| Variable | Value |
|---|---|
| `THRYVE_ACCOUNT_AUTH` | The account API credentials as `username:password` |
| `THRYVE_APP_AUTH` | The staging application's credentials as `authID:authSecret` |
| `THRYVE_SESSION_SECRET` | A stable random signing secret of at least 32 characters |
| `THRYVE_APP_ORIGIN` | The exact origin opening Lucide, e.g. `https://lucide.example` |
| `THRYVE_ENVIRONMENT` | `qa` selects the hackathon API and widget hosts. The default is `production`. |

Enable steps (1000) and sleep duration (2000) for a supported web source in the Thryve dashboard. In the guest flow, allow the two measures, open the widget, authorize the source, then refresh watch history. The app requests the last 28 complete days. It reports coverage and a single source per measure, selected by coverage. It uses an opaque, signed cookie for this browser to refer to its connection. The disconnect action queues removal at Thryve and clears the cookie after Thryve accepts the request.

For a preset hackathon profile, use the paired QA credentials and put its ID in `THRYVE_END_USER_ID` in your local shell. Run `npm run thryve:check -- YYYY-MM-DD YYYY-MM-DD` with the profile's historical date range. The command reads the profile directly from QA and prints the count of days with steps and sleep. An empty result exits with code `2`. Configure the account, app and session credentials as secrets on the QA service for the personal watch connection flow.

Apple Health and Health Connect require native mobile SDK integration. A production Alan rollout should bind the connection to an authenticated Alan member on the server and use the team's approved data handling and retention policies. The prototype leaves the connection disabled until all staging variables are configured.

## Research sources

- [EWGSOP2](https://pubmed.ncbi.nlm.nih.gov/30312372/) describes chair rises as a measure of lower-limb strength. The result on screen is time in seconds for discussion with a clinician.
- [Carney et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC3250369/) describes the Consensus Sleep Diary. This diary uses a subset of the questions to prepare an appointment.
- [Aaron et al.](https://www.nejm.org/doi/full/10.1056/NEJMoa2401389) studied structured care after asthma or COPD was confirmed by spirometry. [HAS](https://www.has-sante.fr/jcms/p_3118475/fr/detecter-et-diagnostiquer-la-bpco-meme-sans-symptome-apparent) describes the role of spirometry.
- [Shepstone et al.](https://pubmed.ncbi.nlm.nih.gov/29254858/) reports the SCOOP trial in women aged 70 to 85. Its observed reduction in hip fractures was a secondary outcome.
- [Stark et al.](https://doi.org/10.1001/jamanetworkopen.2021.22044) studied a home hazard removal programme. A lower fall rate was a secondary outcome of the intervention.

## Apple Health and Google Health

Apple Health ZIP and XML exports can be imported from the watch and sleep checks. The browser worker reads only step and sleep records, covers the last 28 complete days, and keeps one source per measure. The file stays on the page. If you choose Add to my summary, Lucide saves the aggregate values, the source and the dates in this browser. [Apple export instructions](https://support.apple.com/en-gb/guide/iphone/iph5ede58c3d/ios).

[Google Health](https://developers.google.com/health/setup) uses a separate optional configuration: set `GOOGLE_HEALTH_CLIENT_ID`, `GOOGLE_HEALTH_CLIENT_SECRET`, `GOOGLE_HEALTH_SESSION_SECRET` (32 or more characters) and `GOOGLE_HEALTH_APP_ORIGIN` (exact HTTPS origin). Register `<origin>/api/google-health/callback` as a Google Cloud Web OAuth redirect URI. Enable the Google Health API and test users with activated Google Health profiles. Lucide requests activity and sleep read scopes. The browser holds an encrypted, short-lived token and can disconnect. The data panel reports reconciled daily steps and main sleep from the past 28 complete days. Native Apple Health and Android Health Connect sync need mobile permissions and an app integration.
