# What Alan offers its members (public sources)

Research done on 28 November 2026, using alan.com pages, the FAQs of public-sector contracts hosted by Alan, the letters to shareholders and a little press coverage. Alan's French help center is not public. Several Alan pages give different figures: this is flagged each time.

Rule: the Lucide care pathway only cites what is here. If something is not here, we ask the Alan team on site.

## Mission and members

- Mission, in Alan's own words: "Our mission remains to help people live in good health to 100" ([Q3 2025 letter](https://alan.com/en/blog/discover-alan/a/alan-2025-q3-letter-to-shareholders)). The [mission page](https://alan.com/en/about/a/mission) adds: make prevention the norm in care.
- In 2026: "become the new reference in prevention insurance" ([Q2 2026 letter](https://alan.com/en/blog/discover-alan/a/alan-2026-q2-letter-to-shareholders)).
- About 1.18 million members at the end of September 2026 ([Q3 2026 letter](https://alan.com/en/blog/discover-alan/a/alan-2026-q3-letter-to-shareholders)), and 35,000 to 41,000 companies depending on the page.
- Members' ages are not published anywhere. Alan only says that its members are representative of the working population.

## Hearing

- 100 % Santé (France's zero out-of-pocket scheme for glasses, hearing aids and dentures): class I hearing aids capped at €950 per ear, with no reste à charge (out-of-pocket cost). Class II, freely priced: the Sécurité sociale (French public health insurance) pays €240 per ear, and the top-up insurance adds to it up to a limit of €1,700. Renewal every 4 years ([retirement page](https://alan.com/fr-fr/assurance-sante/retraite)).
- A network of partner hearing aid specialists (450 centers, capped prices at Krys Audition and Audio 2000) appears **only** in the FAQs of public-sector contracts ([economic ministries](https://alan.com/fr-fr/l/alan-faq-agents-ministeres-economiques-et-financiers), [Cour des comptes](https://alan.com/fr-fr/l/faq-agents-retraites-cour-des-comptes)).
- **No hearing test** in the Alan app, according to all the sources found.

## Vision

- 100 % Santé in all contracts: nothing to pay on class A equipment ([glasses guide](https://alan.com/fr-fr/assurance-sante/remboursements-sante/a/remboursement-lunettes-lentilles)).
- **Alan Shop**: more than 100 frames in the app, with no reste à charge on most of them, lenses included. A valid prescription is needed ([app](https://alan.com/fr-fr/assurance-sante/pourquoi-alan/app-sante), [terms of sale](https://alan.com/fr-fr/cgv-lunettes)). Shop revenue up 80% over one year ([Q1 2026 letter](https://alan.com/en/blog/discover-alan/a/alan-2026-q1-letter-to-shareholders)).
- **Partner opticians**: Krys, Optic 2000, Lissac and others, with a 15% discount on class B frames and up to 20% off lenses ([opticians page](https://alan.com/fr-fr/assurance-sante/pourquoi-alan/opticien-partenaire)). The number varies from page to page: more than 2,000 or 3,000.
- **Acuity test on the phone**, launched in 2022 with an orthoptist (77% agreement on 61 patients). Alan still lists the opt-in acuity check in its [privacy notice](https://alan.com/fr-fr/privacy). The [launch article](https://alan.com/fr-fr/blog/etre-partenaire-sante/a/le-test-dacuite-visuelle-alan-quesaco) describes the original test.
- Mo follows up with the member after an eye exam ([Q3 2026 letter](https://alan.com/en/blog/discover-alan/a/alan-2026-q3-letter-to-shareholders)), and the app sends personalized reminders, including one for the ophthalmologist.

## Access to doctors

- Alan lists the [member dashboard](https://alan.com/app/dashboard) as the account entry point.

- **Alan Clinic** (Clinique Alan in French): chat and teleconsultation, 12 specialties, with the video partner LIVI. Prescriptions only come from a LIVI video teleconsultation, never from the chat.
- The pages contradict each other on the opening hours and the number of care staff: **do not quote any figure**.
- No page lists an ORL (ENT doctor) or an ophthalmologist among the Clinic's specialties.
- **Mo** helps find the right specialist and books teleconsultations ([10th anniversary page](https://alan.com/fr-fr/l/alan10-annonces)).
- **Alan Map** (la carte Alan in French) finds practitioners by specialty, shows their fees and estimates the reimbursement before the appointment. Alan describes [how it works for physiotherapy](https://alan.com/fr-fr/assurance-sante/remboursements-sante/a/remboursement-kine).
- Nothing shows that you can book an in-person appointment with an ORL or an ophthalmologist from the app.

## Prevention

- **Mo**, the AI assistant: open to all insured adults in France since Q2 2026. It is not a medical device, and it is still in beta ([Mo FAQ](https://alan.com/fr-fr/trust-center/mo-faq)).
- **Espace Mental**: a one-week anti-stress program, and psychologists you can reach through the Clinic.
- **Themed spaces**: 8 on the app page (Mental, back pain, baby, nutrition, women's health, sleep…), 9 on the retiree page. The nutrition space offers a chat with dietitians ([app page](https://alan.com/fr-fr/assurance-sante/pourquoi-alan/app-sante)).
- **Alan Play**: daily challenges and step counts, with points to spend in the Alan Shop. More than 30% of members take part each week ([mission page](https://alan.com/en/about/a/mission)).
- **Alan Precision**: a blood test of more than 80 biomarkers, with a personal plan and medical follow-up, from €249. More than 500 members have done it, and 17,000 are on the waiting list ([10th anniversary page](https://alan.com/fr-fr/l/alan10-annonces), Q3 2026 letter).
- **Estimating a reste à charge**: searching for a treatment in the app, Alan Map, sending a quote, or asking Mo.

## Links behind the buttons

Checked on 28 November 2026. alan.com answers any unknown path with the same catch-all page, so a short link is used only when its page has its own content. The list lives in `src/ui/alan.tsx`, and every link opens in a new tab.

- **Alan Map**: https://alan.com/map. It is an app link (alan.com's `apple-app-site-association` lists `/map`): on a phone with the Alan app, it opens the map in the app. On a computer it redirects to the [app page](https://alan.com/fr-fr/assurance-sante/pourquoi-alan/app-sante).
- **Member account**: https://alan.com/app/dashboard, also an app link.
- **Alan Play**: https://alan.com/play, the Alan Play page.
- **Alan Clinic** (https://alan.com/clinique) and **Alan Shop glasses** (https://alan.com/eyewear): Alan's own short links, which redirect to the app page.
- No public page lists ENT doctors or ophthalmologists, so "Find an ENT on Alan Map" opens Alan Map itself.
- Catch-all, not used: `/mo`, `/precision`, `/mental`, `/nutrition`, `/lunettes`. `/shop` answers 410.

## Contrats responsables

No Alan page says that its contracts are "responsables" (a contrat responsable is a top-up insurance contract that meets rules set by law). Alan writes that 100 % Santé is included in all its contracts, and that 100 % Santé is reserved for contrats responsables. Safe wording: "Alan contracts include the 100 % Santé baskets." To be confirmed with the Alan team.

## Do not say in the pitch

- That Alan already has a hearing test: it does not, and that is what we bring.
- That Alan has a network of hearing aid specialists for all its members.
- Any single figure about the Clinic (opening hours, number of care staff).
- That our vision test is a first: Alan launched its own in 2022.
