# Data

All data is plain, human-readable JSON so every change shows up clearly in a diff.

| File | What it holds |
| --- | --- |
| `acts.json` | One entry per statute: SSO code, names, and the Act's **arrest power** (`arrestPower.type` = `schedule`, `all`, `conditional`, `listed` or `none`). |
| `guides/charges.json` | Charge-drafting templates (statutory wording, CPC ss.123–124 format). Penal Code by default; a template for another Act sets `"act": "<id from acts.json>"`. Every offence row gets a draft charge even without a template; a template supplies the full particulars. |
| `guides/cpc-part19.json` | Case property guide (CPC Part 19). |
| `geo/npc.json` | NPC boundaries, simplified from `Sources/SingaporePoliceForceNPCBoundary.geojson` by `scripts/build_npc.py`. Re-run the script when the source is replaced. |
| `geo/npc-names.json` | Display names for NPC and Division codes (editable). |
| `geo/postal.json` | Every postal code with its location and address (`postal\|lat\|lng\|address` per line), for the NPC finder. Built by `scripts/build_postal.py` from community copies of OneMap's postal code data (22 Jun 2023, gaps filled from Jun 2020). Not encrypted on the published site: it is public data. |
| `meta.json` | `asOf` date shown in the footer; update it when the data is reviewed. |
| `acts/<ID>.json` | The offence rows for that statute. `PC1871.json` is the Penal Code part of the CPC 2010 First Schedule (476 rows). |

### Worked examples in charge templates

A template may carry `examples`: worked charges shown under the sample, each with a copy button.

| Field | Meaning |
| --- | --- |
| `title`, `scenario` | Short name and one-line facts. |
| `values` | A value for every field (`select` fields take the option's index or text). |
| `accused`, `when` | Optional `{name, id, age}` (plus `co`, the co-accused's name and ID, for an `s34` example) and `{date, time, place}`; otherwise the standard sample is used. |
| `s34`, `attempt` | `true` to read with s.34 / s.512 (Penal Code only). |
| `amalgamated` | `{count, from, to, places}` for a CPC s.124(4) charge. |
| `readWith` | Extra section(s) to read with, e.g. `"74C(2)"`, or `"16"` for a Liquor Control Zone. |
| `changes`, `tips` | What this example changes compared with the basic charge, and extra notes. |

A template may also set `offenceUnder` when the offence and penalty sections differ (e.g. GEWCA s.11(1), punishable under s.17(1)); the ending then reads "an offence under …, punishable under …". `punishable` may use `{field}` placeholders, e.g. a select field for the penalty limb.

## Row fields

| Field | Meaning |
| --- | --- |
| `section` | Section as written (e.g. `379`, `14(2)`, `57(1)(c)`). |
| `offence` | Short description. |
| `arrest` | `yes` · `no` · `conditional` (e.g. only in an officer's view) · `depends` (e.g. on the offence abetted / repeat conviction) · `check` (not settled — verify). |
| `arrestText` | Full wording / reasoning, citing the provision relied on. |
| `process` | `Warrant`, `Summons`, or explanatory text. |
| `bail` / `bailText` | `yes` · `no` · `depends` · `check`, plus wording. |
| `punishment` | Maximum punishment as stated in the Act / First Schedule. |
| `link` | Optional — only when the auto-built SSO link is wrong (e.g. subsidiary legislation). |
| `note` | Optional caveat shown in amber in the UI. |

## How arrest/bail status is determined

1. **Penal Code:** the CPC 2010 First Schedule entry (columns 3–5).
2. **Act-specific power** (e.g. LCSCA s.30, GEWCA s.40, VA s.6, WC s.63D): overrides the CPC term default for *arrest*. Bail still follows the term unless the Act says otherwise.
3. **CPC 2010 First Schedule — offences against other laws:** death or imprisonment of 3 years and upwards → may arrest without warrant, warrant, not bailable. Under 3 years or fine only → shall not arrest without warrant, summons, bailable.

## CPC First Schedule amendments already reflected

- S 818/2025 (in force 30 Dec 2025): s.420 split into 420(1) and 420(2).
- S 42/2026 (in force 30 Jan 2026): third-column "not" deleted (now arrestable) for listed sections including 167, 177 (2nd item), 181, 182, 189, 193, 196–200, 203, 204A, 204B, 205, 218–220, 355, 376B(2), 376C(2) 2nd item, 404.
- Act 21 of 2025 s.24 (in force 17 Aug 2026): changes for PC 195 (first item), 292(1A)/(1B), 292B(1)/(2), 304B, 304C, 376E(4), 376EA(4), 377BD(6)/(7), 401.
- Act 10 of 2025 s.48(1)(b) (from 15 Sep 2026): PC 298 / 298A rows deleted (savings for pre-commencement offences); see MRHA 2025 ss.39–40.

## Validation

Run `python3 scripts/validate.py` before committing. CI runs it on every push. It fails on broken JSON, missing fields or bad values, including unexpanded `$(...)` shell text (the bug that wiped files in Oct–Nov 2026). It also warns where a row's arrest or bail status disagrees with the CPC term default and no Act override explains it.

## Sources

`Sources/` holds PDF consolidations downloaded from SSO by the owner. SSO can't be reached from the cloud sessions, so these are the reference texts for verification. Extract text with `pdftotext -layout "Sources/<Act>.pdf" -`. Each PDF states its "version in force from" date on every page.

## Change log

- **24 Dec 2026, twelfth run (charge samples, rolling)**: wording checked against `Sources/Women’s Charter 1961.pdf` (in force from 17/8/2026; ss.2 'brothel' and 'prostitution', 58, 58A, 58B, 60A, 60B, 61, 61A, 62, 62A, 62B, 63C, 63D, 65, 146, 148, 174), `Sources/Penal Code 1871.pdf` (in force from 15/9/2026; ss.354A, 379A(3), 385, 387, 411, 414), `Sources/Vandalism Act 1966.pdf` (s.2 'act of vandalism', 'public property', s.3) and `Sources/Misuse of Drugs Act 1973.pdf` (in force from 1/6/2026; s.8, s.33(3A), First Schedule Part 1, Fourth Schedule).
  - **New templates (6, all Women's Charter)**: s.60A(6) (knowingly contravening a protection order); s.60B(9) (domestic exclusion, stay away or no contact order made with a protection order; a select prints the s.60B(2) paragraph); s.61(11) (expedited order, with the date of service); s.62(4) (emergency order by a protector, with date and manner of service). These four print 'an offence under section …, punishable under section 63C(1)(b)' (or (a) for the aggravated limb, chosen by select). s.146 (living on the earnings of prostitution under s.146(1), or receiving gratification for a service aiding prostitution under s.146(1A); punishment s.146(1AA) or (1B), (a) or (b) for repeat offenders); s.148(1) (keeping, managing or assisting in the management of a brothel, with the three limbs of the s.2 definition; punishment s.148(5)(a)/(b)). Each has 2 worked examples.
  - **Extra examples (6)**, each the second for its template: PC 354A(1) (fear of instant hurt with a knife in a lift lobby), 385 (protection money from a hawker, harm to property), 411(2) (stolen catalytic converters, component parts), 414(1) (money mule disposing of scam cash, fraud limb), Vandalism Act s.3 (stickers on an LTA bus shelter, limb (a)(ii), public property), MDA s.8(b) (synthetic cannabinoid, s.8(b)(i)). Added a third 'Without' option to the Vandalism Act s.3 template for property of a statutory body, and the missing Source line to the PC 385 notes. There are now 179 templates and 354 worked examples.
  - **Skipped**: PC 174A and 441 from the priority 2 list have no rows in `data/acts/PC1871.json`, so no template can attach to them. Next runs: the rest of the Women's Charter (60C(9), 61A(10), 140, 141, 142, 143(1), 144(1), 145, 146A, 147(1)/(2), 148(2) to (4), 174(3)), then CYPA, Moneylenders Act, Gambling Control Act 2022, Immigration Act, Public Order Act, RTA ss.64, 65, 67, MRHA 2025 and the Massage Establishments Act.
  - **Check before use**: the order references in the family violence examples (e.g. 'the Family Justice Courts … in FC/PPO 1234/2026') are a made-up style; use the court and case number exactly as on the certified order. For the aggravated limb of s.63C, the particulars need a line saying the order protects a vulnerable adult and giving the previous conviction: the template does not add it. s.146 has two selects that must match (offence limb and punishment row); the notes say so. The s.62(4) affixed-service example relies on other evidence for knowledge. Brothel limb (c) wording is shortened ('advertised or represented as being used for the purpose of prostitution').

- **24 Dec 2026, eleventh run (charge samples, rolling)**: wording checked against `Sources/Miscellaneous Offences (Public Order and Nuisance).pdf` (in force from 17/8/2026; ss.2, 13, 14A, 14B, 22, 22A, 39A, 39G, 39H, 39I, 40), `Sources/Penal Code 1871.pdf` (in force from 15/9/2026; ss.283, 290, 337, 340, 342, 353, 427, 452, 453, 504), `Sources/Protection from Harassment Act 2014.pdf` (in force from 17/8/2026; s.3) and `Sources/Criminal Procedure Code 2010.pdf` (in force from 15/9/2026; s.66).
  - **New templates (6, all MOA)**: s.13(1) (obstructing a public road; a limb select covers (a) to (e) and prints the paragraph, e.g. 'an offence under section 13(1)(c), punishable under section 13(1)'); s.14A(2) (obscene or indecent call to an emergency number; public telephone switches to s.14A(2) read with s.14A(3)(b)); s.14B(1) (subscriber whose line was used for a s.14A offence); s.22 (loitering, or found in a building, without a satisfactory account; limbs (a) and (b)); s.22A(2) (carrying a truncheon, handcuffs or specified equipment in a public place, in contravention of s.22A(1); licensee or non-licensee wording); s.39G(1) (retailer, telco or employee fraudulently registering a SIM card; first or repeat conviction under s.39G(2)(a)(i)/(ii), caning by 'read with 39G(3)'). Each has 2 worked examples.
  - **Extra examples (6)**, each the second for its template: PC 353 (two brothers push an officer, read with s.34), 342 (shop owner locks a suspected shoplifter in a storeroom), 504 (taunting a driver, 'to commit an offence' limb), 337 (hammer falls from a corridor ledge, negligent limb (b)), 427(1) (spray-painting a parking enforcement camera, public agency limb, following illustration (a)), 452 (climbing in with cable ties, preparation for wrongful restraint). Added the missing Source line to the PC 427(1) notes. There are now 173 templates and 336 worked examples.
  - **Skipped**: nothing this run. MOA priority-3 rows now all have templates except ss.6, 9, 10(1), 11, 14, 17, 19, 27, 32, 33(1). Next runs: the Women's Charter (family violence and vice offences), CYPA, Moneylenders Act, Gambling Control Act 2022, Immigration Act, Public Order Act, Road Traffic Act ss.64, 65, 67, MRHA 2025 and the Massage Establishments Act.
  - **Check before use**: s.14A and s.14B depend on the Minister's Gazette order declaring emergency numbers (not in `Sources/`); the examples assume 999 and 995. s.22A 'specified weapon or equipment' is set by Gazette notification (not in `Sources/`), so the examples use only a truncheon and handcuffs, which the section names itself. s.22 leaves out the 'reputed thief' wording of limb (a), which is unclear on its own; add it by hand if relied on. s.39G(1) is written for an individual employee; for the retailer or telco itself, change the punishment to s.39G(2)(b) by hand. s.14B(1) uses the date and place of the s.14A call in the charge heading; confirm that is how the owner wants subscriber charges framed.

- **24 Dec 2026, tenth run (charge samples, rolling)**: wording checked against `Sources/Miscellaneous Offences (Public Order and Nuisance).pdf` (in force from 17/8/2026; ss.2, 14E, 20, 21, 27A, 28, 39A, 39C, 39D, 39E, 39I, 40 and the Schedule), `Sources/Protection from Harassment Act 2014.pdf` (in force from 17/8/2026; ss.2(1) 'identity information', 3, 4, 5, 6) and `Sources/Penal Code 1871.pdf` (in force from 15/9/2026; ss.294, 336, 337, 339–341, 350, 352, 377BF). Built on the unmerged `charge-revamp-3` branch.
  - **New templates (6, all MOA)**: s.39C(1) (providing, or consenting to the use of, one's own personal information to register a SIM card for crime; punishable under s.39C(4)(a), caning under s.39C(5) by 'read with'); s.39D(2) (selling, renting, lending or supplying another person's or an unregistered SIM card; s.39D(9)(a)(i)/(ii), caning s.39D(11)); s.39E(1) (buying, renting or selling another person's SIM card for consideration; the act select sets limb (a) or (b), punishment s.39E(3)(a)(i)/(ii)); s.21 (wilful trespass; seven kinds of property); s.27A (appearing nude; the place select sets s.27A(1)(a) or (b)); s.14E(1) (publishing a public servant's or related person's identity information with a false statement of fact; purpose select sets limb (a) or (b)). 12 worked examples for them. There are now 167 templates.
  - **Extra examples (6)**, each the second for its template: PHA s.3 (threatening behaviour with a hammer, limb (a)), PHA s.4 (insulting note on a windscreen, limb (b)), PC 352 (shove on a bus), 341 (blocking a neighbour's path to the lift), 336 (flower pot on a parapet ledge, negligent limb (b)), MOA s.20 (disorderly at a temple gate). There are now 318 worked examples.
  - **Skipped**: nothing on this run's list. Left for the next run: MOA ss.13(1), 14A(2), 14B(1), 22, 22A(2), 39G(1); then the Women's Charter, CYPA, Moneylenders Act and the rest of priority 3.
  - **Check before use**: s.27A 'private place' is not defined in the Act; the second example treats a flat bedroom seen from a public footpath as a private place exposed to public view. s.39E(1)(a) (buying or renting) has no 'from' party in the template; add 'from one ...' by hand if known. s.14E(1) is new from 17/8/2026 (Act 21 of 2025); its examples assume a statutory board enforcement officer is a public servant (check that board's Act). s.39C(1) charges use 'your personal information', following the section's wording ('the person's personal information').

- **24 Dec 2026, ninth run (charge samples, rolling)**: wording checked against `Sources/Miscellaneous Offences (Public Order and Nuisance).pdf` (in force from 17/8/2026; ss.14A, 14B, 14D, 35, 39A, 39B, 39C, 39D, 39E, 39F, 39I, 40 and the Schedule (scam offences)) and `Sources/Penal Code 1871.pdf` (in force from 15/9/2026; ss.382, 390–395, 442, 451, 465, 471). Built on the unmerged `charge-revamp-3` branch.
  - **New templates (6, all MOA)**: s.14A(1) (harassing call to an emergency number; a 'telephone used' select switches to s.14A(1) read with s.14A(3)(a) for a public telephone); s.14D (communicating a false or fabricated message; transmit or cause to be transmitted); s.35 (fraudulent possession of property; possess or convey; a previous-conviction select switches the punishment to s.35(5)); s.39B(1) (providing one's own SIM card; punishable under s.39B(4)(a), caning under s.39B(5) by 'read with'); s.39D(1) (buying, renting, borrowing or receiving another person's or an unregistered SIM card; s.39D(9)(a)(i)/(ii), caning s.39D(10)); s.39F(1) (possessing such SIM cards; s.39F(6)(a)(i)/(ii), caning s.39F(7)). 12 worked examples for them. There are now 161 templates.
  - **Extra examples (6)**, each for a template with fewer than 2: PC 382 (pickpocket with a companion posted to restrain, illustration (b)), 394 (hurt in an attempted robbery), 395 (five men rob a delivery rider), 451 (coffee shop storeroom, building used for the custody of property), 465 (fake employment letter, intent to commit fraud), 471 (forged tenancy agreement handed to a school, read with s.465). There are now 300 worked examples. Source lines added to the PC 382, 465 and 471 notes.
  - **Skipped**: PC 174A, 343 and 429 from priority 2 have no row in `data/acts/PC1871.json`, so no template was added (add rows first if wanted). Priority 1 and the rest of priority 2 are done. Left for the next run: MOA ss.14A(2), 14B(1), 14E(1), 13(1), 21, 22A(2), 27A, 39C(1), 39D(2), 39E(1), 39G(1); then the Women's Charter, CYPA, Moneylenders Act and the rest of priority 3.
  - **Check before use**: s.14A applies only to numbers the Minister has declared by Gazette order (s.14A(4)(a)); the order is not in `Sources/`, and the examples assume 999 and 995 are declared. The s.39B/39D/39F templates assume an individual accused (the company limbs are in the notes). s.35(5) previous-conviction charges: the template only switches the punishment section; add the previous conviction to the charge sheet as your prosecutors prefer. s.35 is used when the owner is not traced; the examples treat 'stolen or fraudulently obtained' as one phrase where both are suspected (the section says 'stolen or fraudulently obtained').

- **23 Dec 2026, eighth run (charge samples, rolling)**: wording checked against `Sources/Computer Misuse Act 1993.pdf` (in force from 30/12/2025; ss.2, 7, 8, 8A, 9, 10, 11), `Sources/Vandalism Act 1966.pdf` (in force from 31/12/2021; ss.2, 3, 4) and `Sources/Penal Code 1871.pdf` (in force from 15/9/2026; ss.300, 302, 354, 380, 425–426, 441–442, 447–448). Built on the unmerged `charge-revamp-3` branch.
  - **New templates (6)**: CMA s.7 (unauthorised obstruction of use of a computer; limbs (a)/(b), punishment s.7(1)(c), 7(1)(d) or 7(2)); CMA s.8(1) (unauthorised disclosure of an access code; purpose select sets 8(1)(a)–(c), punishable under s.8(2)(a)/(b)); CMA s.8A(1) (disclosing one's own Singpass password or access; caning under s.8A(5) shown by 'read with'); CMA s.9(1) (obtaining, retaining or supplying personal information obtained by a s.3–6 offence; punishable under s.9(5)); CMA s.10(1) (obtaining, making or supplying hacking tools or passwords; limbs 10(1)(a)(i), (a)(ii), (b), punishable under s.10(3)); Vandalism Act s.4(2) (failing, refusing or neglecting to produce written authority or consent on demand). 12 worked examples for them. There are now 155 templates.
  - **Extra examples (6)**, each for a template with fewer than 2: PC 302(1) (first example: stabbing with intent to kill), 302(2) (first example: s.300(c) limb, head injuries with a pipe), 354(2) (MRT escalator), 426 (phone smashed in a quarrel), 447 (entering a landed house compound to steal fruit, intent to commit an offence), 448 (storeroom, building used for the custody of property). There are now 282 worked examples. Source lines added to those six templates' notes.
  - **Wording fix**: PC 302(2) limb options printed '(s.300(b))' etc. inside the charge; the bracketed references are removed (a note now says which option is which limb).
  - **Skipped**: nothing on this run's list. Left for the next run: Vandalism Act done; next MOPONA (other sections), Women's Charter, CYPA, Moneylenders Act and the rest of priority 3. CMA s.11(1) (protected computers) is an enhanced punishment, not a separate offence; read with it on the ss.3, 5, 6, 7 templates.
  - **Check before use**: CMA s.9(1) and s.10(1) limb (b) use 'supply'; change to 'offer to supply', 'transmit' or 'make available' by hand where needed. CMA s.8A(1) template states the purpose as 'for a person to commit, or to facilitate the commission by a person of, an offence under any written law' (s.8A(1)(b) says 'any person'); confirm the form. The existing PC 447 example 'Refusing to leave an ex-partner's flat' describes entering, not remaining; the template only covers entry (s.441 also covers unlawfully remaining after lawful entry), so a remaining limb may be worth adding. The s.4(2) Vandalism examples assume HDB is the relevant public authority for a void deck pillar (Town Councils may manage it); check who can give written authority in each case.

- **23 Dec 2026, seventh run (charge samples, rolling)**: wording checked against `Sources/Penal Code 1871.pdf` (in force from 15/9/2026; ss.188, 302, 307, 323, 326, 383–384, 392, 395, 405, 408–409, 411, 420, 442, 449–450), `Sources/Misuse of Drugs Act 1973.pdf` (in force from 1/6/2026; ss.2 ('traffic'), 5, 17, 18, 33(1)–(3), Second Schedule s.5 entries) and `Sources/Computer Misuse Act 1993.pdf` (in force from 30/12/2025; ss.2, 3, 4, 5, 6, 8B, First and Second Schedules). Built on the unmerged `charge-revamp-3` branch.
  - **New templates (6)**: PC 188 (disobedience to an order promulgated by a public servant; an 'effect' select switches between s.188(1)(a) and s.188(2)(a)); MDA s.5 (trafficking; limbs 5(1)(a), 5(1)(a) read with 5(2), 5(1)(b), 5(1)(c); punishable under s.33(1)); CMA s.4 (access with intent to commit an offence involving property, fraud, dishonesty or bodily harm; punishable under s.4(3)); CMA s.5 (unauthorised modification; s.5(1)(a), 5(1)(b) or 5(2)); CMA s.6 (unauthorised use or interception of a computer service; limbs (a)–(c), punishment 6(1)(d), 6(1)(e) or 6(2)); CMA s.8B(1) (obtaining, retaining or supplying another person's Singpass credential; s.8B(5)(a)/(b), with s.8B(5A) caning shown by 'read with'). 12 worked examples for them. There are now 149 templates.
  - **Extra examples (6)**, each for a template with fewer than 2: PC 449 (first example: entering a flat armed to kill, intended offence s.302(1)), 450 (first example: entering a flat with a chopper, intended offence s.326), 384 (threat to reputation, paid by PayNow), 408(1) (delivery driver keeps a parcel, single charge), 409(1) (property agent keeps a tenant's deposit, limb (b)), 411(1) (money mule retains scam proceeds). There are now 264 worked examples.
  - **Wording fix**: PC 450 note gave robbery between 7 pm and 7 am (s.392) as an offence punishable with imprisonment for life; s.392 carries 3 to 14 years and caning for night robbery. The note now gives s.326 and s.307(1) (hurt caused) instead.
  - **Skipped**: nothing on this run's list. Left for the next run: CMA ss.7, 8(1), 8A, 9, 10, then the Vandalism Act, MOPONA, Women's Charter, CYPA, Moneylenders Act and the rest of priority 3. The Corruption, Drug Trafficking and Other Serious Crimes (Confiscation of Benefits) Act is not in `Sources/` (please upload; mentioned in the s.411 money-mule tip).
  - **Check before use**: PC 188(2) is charged as 'an offence under s.188(1), punishable under s.188(2)(a)', and the template states the s.188(1) harm (obstruction etc. to persons lawfully employed) alongside the graver effect; confirm this is the form you want. The s.188 examples assume NParks and PUB officers are public servants lawfully empowered to close the areas: the empowering Acts are not in `Sources/`. MDA s.5 Second Schedule bands quoted in the notes (methamphetamine 167/250 g, diamorphine 10/15 g, cannabis 330/500 g) were read from the PDF's table layout; check the line before any capital charge. CMA s.8B(1)(b) template uses 'supply'; change to 'offer to supply', 'transmit' or 'make available' by hand where needed.

- **23 Dec 2026, sixth run (charge samples, rolling)**: wording checked against `Sources/Penal Code 1871.pdf` (in force from 15/9/2026; ss.21, 30, 403, 405–406, 415, 417, 463–467, 470, 474, 477A, 489A–489D), `Sources/Misuse of Drugs Act 1973.pdf` (in force from 1/6/2026; ss.8, 9, 17, 18, 33(1)–(3B), First and Second Schedules), `Sources/Computer Misuse Act 1993.pdf` (in force from 30/12/2025; ss.2(5), 3, 4, 11), `Sources/Protection from Harassment Act 2014.pdf` (in force from 17/8/2026; ss.5, 18), `Sources/Moneylenders Act 2008.pdf` (in force from 16/10/2026; ss.5(1), 19) and `Sources/Criminal Procedure Code 2010.pdf` (in force from 15/9/2026; s.124). Built on the unmerged `charge-revamp-3` branch.
  - **New templates (6)**: PC 474 (possession of a forged document intending to use it as genuine; a description select names the s.466 or s.467 item and prints the section), 477A (falsification of accounts by a clerk, officer or servant; nine acts, three employer links), 489C (possession of forged or counterfeit currency or bank notes); MDA s.8(a) (possession of a controlled drug; class select, and a previous-conviction select switches the punishment between s.33(1) and s.33(3B)), MDA s.9 (pipes, syringes and utensils; punishable under s.33(1) and the Second Schedule); CMA s.3(1) (unauthorised access; a select sets s.3(1)(a), s.3(1)(b) or s.3(2)). 12 worked examples for them, including an amalgamated s.477A charge. There are now 143 templates.
  - **Extra examples (6)**, each for a template with fewer than 2: PHA s.5 (two, the first for that template: threat in a corridor, limb (a)(i); WhatsApp threats, limb (b)(i)), Moneylenders Act s.19 (first example), PC 403 (money transferred by mistake), 406 (flatmates' bill money), 417 (fake recruiter collects NRIC photos and Singpass details). There are now 246 worked examples.
  - **Wording fix**: PHA s.5 now reads "use ... words or behaviour towards" or "make ... communication to" the victim, as s.5(1) does (it read "make a threatening communication towards").
  - **Skipped**: nothing on this run's list. Left for the next run: MDA s.5(1), CMA ss.4, 5, 6, 8B, then the rest of priority 3.
  - **Check before use**: PC 417's existing particulars do not state the s.415 harm element ("which act ... causes or is likely to cause damage or harm"); worth adding to the template. s.474 identity-card example treats an ICA-issued card as a document made by a public servant (s.466 limb); the identity card and passport laws are not in `Sources/`. MDA s.8(a) repeat example relies on the Second Schedule line for cannabis under 330 g being "subject to section 33(3B)", as the PDF shows.

- **23 Dec 2026, fifth run (charge samples, rolling)**: wording checked against `Sources/Penal Code 1871.pdf` (in force from 15/9/2026; ss.30, 47, 383–385, 391, 410–412, 421–424, 425, 428, 435–436, 463–468, 470–471), `Sources/Vandalism Act 1966.pdf` (2020 Revised Edition; ss.2–3) and `Sources/Misuse of Drugs Act 1973.pdf` (in force from 1/6/2026; ss.8, 33(3A), Fourth Schedule). Built on the unmerged `charge-revamp-3` branch.
  - **New templates (6)**: PC 412 (receiving property stolen in a gang-robbery; both limbs in a select), 421 (removal, concealment or transfer without adequate consideration to defeat creditors; own or another person's creditors), 424 (concealing or removing property, assisting, or dishonestly releasing a claim), 428 (mischief by killing, poisoning, maiming or rendering useless an animal), 436 (mischief by fire or explosive with intent to destroy a building; all eight building uses; `deathOrLife` set as it carries life imprisonment), 467 (forgery of a valuable security, will, authority or receipt; eight 'purports' options and the s.463 intents). 12 worked examples for them. There are now 137 templates.
  - **Extra examples (6)**, each the first for its template: PC 385 (threat to post private photos, nothing paid), 411(2) (stolen motorcycle with false plate), 465 (fake tenancy agreement), 471 (edited MC emailed to employer, read with s.468); Vandalism Act s.3 (spray-painted shop shutter, private property); MDA s.8(b) (methamphetamine, a Fourth Schedule specified drug). There are now 228 worked examples.
  - **Wording fix**: PC 435 note said s.436 carries "up to 20 years"; the Act says imprisonment for life, or up to 10 years, and liable to fine.
  - **Priority 1 complete**: every offence on the owner's most-charged list already has at least 3 worked examples, so nothing was added there this run.
  - **Skipped**: PC 429 and 441 (no rows; s.429 repealed by Act 51 of 2007). Left for the next run: PC 474, 477A, 489C, then other Acts.
  - **Check before use**: s.421 places "without adequate consideration" with the deliver/transfer limbs only (how the section reads); s.428 names the animal's owner (for an ownerless community animal, the Animals and Birds Act, not in `Sources/`, may fit better); the MDA s.8(b) template keeps its existing ending ("which is an offence under section 8(b)") rather than `offenceUnder`.

- **23 Dec 2026, fourth run (charge samples, rolling)**: wording checked against `Sources/Penal Code 1871.pdf` (in force from 15/9/2026; ss.354A, 376A, 376E, 376EC, 377BB, 377BG–377BJ, 377C, 377CA, 391, 394, 395, 409, 442, 451, 452, 458A). Built on the unmerged `charge-revamp-3` branch.
  - **New templates (6)**: PC 376E (sexual grooming of a minor below 16; five meeting/travel limbs, in-Singapore or overseas intent, victim-age select switches s.376E(4)(a)/(b)), 376EC (exploitative sexual communication with a minor of 16 or 17; relationship stated in the charge, s.377CA presumptions in notes), 377BG (using or involving a child in production of child abuse material; limb select sets s.377BG(1)(a)/(b)/(c)), 377BH (producing child abuse material), 377BI (distributing or selling, or possessing for that purpose), 377BJ (advertising, s.377BJ(1), or seeking, s.377BJ(2), set by the limb select). 12 worked examples for them. There are now 131 templates.
  - **Template changes**: PC 377BB gains limb (6) (installing equipment or constructing/adapting a structure to enable voyeurism), with two new fields used only for that limb; existing examples given placeholder values for them. PC 409(1) capacity select rewritten to the current s.409(1)(a)–(h) (adds partner, key executive and fiduciary; `[designation]` text replaced by Role / Company fields), notes corrected (20 years and liable to fine). Source lines added to 354A(1), 394, 395, 451, 452.
  - **Extra examples (7)**: PC 377BB (limb 6, hidden camera), 409(1) (director), 354A(1) (wrongful restraint), 394 (punch during bag snatch), 395 (five youths in a park), 451 (window entry to steal), 452 (armed with a knife). There are now 210 worked examples.
  - **Skipped**: PC 174A, 429 and 441 have no rows in `data/acts/PC1871.json`, so no template can match them. PC 343 and 188 as before.
  - **Check before use**: s.376E examples are dated after 17/8/2026 (Act 21 of 2025 form). PC 354A(2) (lift / victim below 14) and 376EA rows still have no template. Existing PC1871 rows for 377BG–377BJ give the punishment as "and fine, or caning"; the Act says "shall also be liable to fine or to caning" (worth aligning in a data review).

- **23 Dec 2026, third run (charge samples, rolling)**: wording checked against `Sources/Penal Code 1871.pdf` (in force from 15/9/2026; ss.73, 292, 300 Exception 1, 334–335, 340–348, 354, 359–365, 382, 425–426), `Sources/Road Traffic Act 1961.pdf` (in force from 23/9/2026, s.81, cited in an example) and `Sources/Corrosive and Explosive Substances and Offensive W.pdf` (in force from 17/8/2026, s.8). Built on the unmerged `charge-revamp-3` branch.
  - **New templates (6)**: PC 292(1) (sale, distribution or possession for sale of obscene objects; the select names limb (a) or (b) as the offence, punishable under s.292(1); notes point to the (1A)/(1B)/(1C) rows), 334 (hurt on grave and sudden provocation), 335 (grievous hurt on grave and sudden provocation), 347 (wrongful confinement to extort property or constrain an illegal act; four purpose options), 363 (kidnapping from lawful guardianship or from Singapore), 365 (kidnapping or abducting with intent to confine secretly). 12 worked examples for them. There are now 125 templates.
  - **Extra examples (6)**: PC 177 (vehicle owner names a false driver under RTA s.81, limb (2)(a)), 354(2) (first example), 382 (first example; knife carried in case of resistance), 426 (first example), 342 (first example; domestic worker, read with s.73(1)); CESOWA s.8(1) (group with a parang). There are now 191 worked examples.
  - **Skipped**: PC 343 (repealed by Act 15 of 2019, no row). PC 188 still skipped (needs a real promulgated order).
  - **Check before use**: s.292 is in its Act 21 of 2025 form from 17/8/2026, so both examples are dated after that; s.382 example likewise. The s.363 template has a guardian field that is not used for kidnapping from Singapore (the example fills it with "not applicable").

- **23 Dec 2026, second run (charge samples, rolling)**: wording checked against `Sources/Penal Code 1871.pdf` (in force from 15/9/2026), `Sources/Criminal Procedure Code 2010.pdf` (in force from 15/9/2026, ss.22, 39 and 86), `Sources/Corrosive and Explosive Substances and Offensive W.pdf` (in force from 17/8/2026, ss.6 and 7), `Sources/Guns, Explosives and Weapons Control Act 2021.pdf` (in force from 1/7/2025, ss.2(3), 11 and 17) and `Sources/Immigration Act 1959.pdf` (in force from 30/9/2026, s.57(1)(d), cited in a note). Built on the unmerged `charge-revamp-3` branch.
  - **New templates (6)**: PC 187 (omitting to assist a public servant; s.187(1)/(2) chosen by a select, notes cover the CPC s.86 duty), 193 (giving false evidence; oath or statutory duty, judicial or other proceeding), 199 (false statement in a declaration receivable as evidence), 212 (harbouring an offender; limb (a)/(b)/(c) set by the punishment of the offence harboured), 228 (insult or interruption to a public servant sitting in a judicial proceeding or ADR), 308 (attempt to commit culpable homicide; hurt / no-hurt limbs). 12 worked examples for them. There are now 119 templates.
  - **Extra examples (7)**: PC 377BC (read with s.34), 377BD (gaining access, limb (1)(b)), 377BE (amalgamated), 267B (car park fight); CESOWA s.6(1) (everyday tool, 'for protection'), s.7(1) (giving a weapon to help another injure, s.7(1A)(a)(iv)); GEWCA s.11 (major part of a gun, limb (d)(i)). There are now 173 worked examples.
  - **Template change**: CESOWA s.7(1) intention select gains the s.7(1A)(a)(iv) option (facilitating another person to injure using the weapon). CESOWA s.8(1) example note now matches the option wording ('were found in the company of').
  - **Skipped**: PC 188 (disobeying a promulgated order): a worked example needs a real order and its empowering law, which are not in `Sources/`; left for a later run or for the owner to supply an order commonly used.
  - **Check before use**: s.193 police-statement example treats a CPC s.22 investigation as a stage of a judicial proceeding under Explanation 2 (7-year limb), and s.199 examples assume LTA / HDB are authorised by law to receive the declarations as evidence; both are flagged in the example tips.

- **23 Dec 2026 (charge samples, rolling)**: wording checked against `Sources/Penal Code 1871.pdf` (in force from 15/9/2026), `Sources/Criminal Procedure Code 2010.pdf` (in force from 15/9/2026, ss.22 and 424) and `Sources/Corrosive and Explosive Substances and Offensive W.pdf` (in force from 17/8/2026, s.8). Built on the unmerged `charge-revamp-3` branch.
  - **New templates (6)**: PC 143 (member of an unlawful assembly), 147 (rioting), 148 (rioting armed with a deadly weapon), 171 (wearing garb or carrying token of a public servant), 176 (omitting to give notice or information, limbs (1)(a) and (2)(a); notes cover the CPC s.424 duty), 179 (refusing to answer a public servant; notes cover the CPC s.22(2) self-incrimination exception). 10 worked examples for them. There are now 113 templates.
  - **Extra examples (7)**: PC 323A (vulnerable victim, read with s.74A(2)), 328 (knowing hurt was likely), 379A (read with s.34), 380 (amalgamated), 420(1) (read with s.34, delivery to a third person), 182 (false stolen-car report); CESOWA s.8(1) ('found in the company of'). There are now 154 worked examples.
  - **Wording fix**: CESOWA s.8(1) no longer reads "did be found in the company of"; the choice is now "did consort with" / "were found in the company of".
  - **Example field**: an `s34` example may give the co-accused in `accused.co`; the app already reads it (no code change).
  - **Skipped**: PC 174A (on the wish list) does not appear in `Sources/Penal Code 1871.pdf` (in force from 15/9/2026) or in `PC1871.json`, so there is no template.

- **22 Dec 2026 (charge revamp part 3)**: wording checked against the PDFs in `Sources/`.
  - **New templates (27)**: PHA ss.6, 7 (stalking), 10 (breach of protection order); CESOWA ss.3, 4, 5; GEWCA ss.29, 32(1), 33(1) (weapons and noxious substances, punished under s.34); LCSCA ss.12, 14(1), 14(4), 21, 31; DPA ss.4, 16; PC ss.170, 201, 204A, 224, 268A, 279, 304A, 333, 376EB, 420A, 435. There are now 107 templates and 137 worked examples.
  - **Course-of-conduct charges**: a template with `"period": true` (PHA s.7) is worded "between [start date] and [end date], at [places]" instead of a single date and time. An example gives `from`, `to` and `places` in `when`.
  - **Skipped**: GEWCA licensing, manufacture, import/export and explosives offences; LCSCA licensing offences and ss.19–20 (Liquor Control Zone banning notices; the PDF text did not extract cleanly). PC 454–458 are repealed (Act 15 of 2019).
  - **Check before use**: whether a GEWCA First Schedule weapon is a 'prohibited weapon' depends on the Regulations, which are not in `Sources/`; the examples flag this.

- **22 Dec 2026 (charge revamp part 2)**: wording checked against `Sources/Penal Code 1871.pdf` (in force from 15/9/2026) and `Sources/Destitute Persons Act 1989.pdf` (in force from 1/7/2026).
  - **New templates (16)**: PC 377BB, 377BC, 377BD (including production, s.377BD(5)), 377BE, 377BF, 377BK, 186, 332, 336, 337, 338, 294, 290, 507, 419; DPA s.17 (limbs (a), (b), (c)). PC 377BA rebuilt to cover all five ways (word, sound, gesture, object, intrusion upon privacy). There are now 80 templates.
  - **Worked examples**: 108 in total. New examples for every new template and for PC 324, 354(1), 384, 392, 403, 406, 408(1) (amalgamated), 411(1), 414(1), 417, 427(1), 447, 448, 506, 352, 353, 341, 504, PHA s.3 and s.4, MOPONA s.20. All people and cases are made up.
  - **Subsection per choice**: a select field can carry `under` (one entry per option). `{field:under}` in `particulars`, `punishable` or `offenceUnder` prints the subsection for the chosen option, e.g. `section 377BB({limb:under})` → `377BB(5)`, or the victim's age choice → `377BB(8)`. Rows keyed by their punishment subsection (e.g. `377BB(7)`, `336(a)`) now find the whole-section template.
  - **Wording fixes**: comma after the victim's ID where the particulars ran straight on (324, 342, 384, 506 and others); 324 placeholder to-wit now matches a weapon.
  - **Not done**: "Destitute Persons Act s.17B / 17C" do not exist; read as s.17(b) and (c). PC 377BB(6), 377BG–377BJ and 377BL have no template yet. Abetment (s.109) is not yet a toggle.

- **21 Dec 2026 (scheduled review)**: SSO was not tried again (it returned 403 on every earlier run); everything below was checked against the PDFs in `Sources/`.
  - **A. CPC First Schedule vs `PC1871.json`**: rows 429–478 (s.438 to s.512(2), the last rows of the Penal Code part) checked against `Sources/Criminal Procedure Code 2010.pdf` (in force from 15/9/2026): section, arrest, process, bail and maximum punishment. No differences found. Each row is marked `verified`. **This completes the first full pass of the Penal Code part. Next run: restart at row 1 only if the CPC changes; otherwise spot-check after any amendment.** The "offences against other laws" default rows are not rows in `PC1871.json`; they are applied as rule 2.
  - **B. Row audit (12 rows, Women's Charter 1961)** against `Sources/Women’s Charter 1961.pdf` (in force from 17/8/2026):
    - ss.140, 141, 142, 145, 146, 146A: each punishment now cites its penalty subsection (and repeat-offender subsection). Corrections: s.140 no longer mentions caning (s.140(2) was deleted by Act 21 of 2025 wef 17/8/2026); s.142 and s.146A had "confirm on SSO" text, replaced with the actual bands (s.142(2)/(3): 7 years and fine up to $100,000, repeat 10 years and $150,000; s.146A(1): fine up to $100,000 or 5 years or both, repeat $150,000 or 7 years). Arrest (s.174(1)) and bail unchanged.
    - ss.60A(6), 60B(9), 60C(9), 61(11), 61A(10), 62(4): each is "a family violence offence punishable under s.63C"; s.63C punishment and s.63D (arrestable) match. Now marked `verified`. No change to status.
  - **C. Added (10 rows, GEWCA 2021)** from `Sources/Guns, Explosives and Weapons Control Act 2021.pdf` (in force from 1/7/2025): ss.23(1), 23(4), 24(1), 25(1), 26(1) (explosives, punished under s.27), 28(1) (breach of explosive licence conditions), 31, 32(1), 33(1) (weapons and noxious substances, punished under s.34) and 35(1) (breach of weapon licence conditions). All arrestable (s.40). Bail follows the term: not bailable where a prohibited explosive/weapon or other explosive is involved, bailable for precursors, other weapons and noxious substances (`depends`); ss.28(1) and 35(1) are bailable. s.26(2) and s.33(3) were not read and are not indexed.
  - **D. Charge templates (4)**: PC 352, 353, 341, 342, wording from `Sources/Penal Code 1871.pdf` (in force from 15/9/2026). None is in CPC s.124(3) and none is punishable with death or life imprisonment. There are now 54 templates. (PC 509 was on the wish list but is repealed by Act 15 of 2019, so it was skipped.)
  - **E/F**: The CPC Part 19 guide and the NPC GeoJSON are unchanged since the last build, so no action was needed.
  - **Still open**: RTA rows 63(4), 64(2), 64(3), 64(5), 65(2), 65B and 5 MRHA subsidiary-legislation rows (S 600/2026, please upload) are not yet verified. All WC rows are now verified. GEWCA ss.26(2), 33(3) not yet indexed.

- **17 Dec 2026 (scheduled review)**: SSO was not tried again (it returned 403 on every earlier run); everything below was checked against the PDFs in `Sources/`.
  - **A. CPC First Schedule vs `PC1871.json`**: rows 369–428 (s.377BI(2) to s.428, in file order) checked against `Sources/Criminal Procedure Code 2010.pdf` (in force from 15/9/2026): section, arrest, process, bail and maximum punishment. No differences found. Each row is marked `verified`. **Next run: start at row 429 (s.438).**
  - **B. Row audit (16 rows)**:
    - MRHA 2025 ss.7(1)(a), 7(1)(b)-(d), 7(1)(e)-(f), 10, 21, 26, 29, 30, 39, 40 against `Sources/Maintenance of Racial Harmony Act 2025.pdf` (in force from 15/9/2026). All correct; now marked `verified`. The 5 subsidiary-legislation rows (S 600/2026) are not in `Sources/` (please upload) and stay unverified.
    - RTA 1961 against `Sources/Road Traffic Act 1961.pdf` (in force from 23/9/2026). Corrections:
      - s.68: the Act has an arrest power (s.68(5)), which the row said was missing. Arrest is now `yes`. Bail is unchanged (bailable, max 3 months / 6 months).
      - s.70: replaced "confirm on SSO" with the penalty. s.70(4) punishes failure to provide a specimen as if the offence were s.67 (driving) or s.68 (in charge).
      - s.65(3), 65(4), 65(5): full s.65(5), (7), (8) penalty bands, including the serious offender and serious repeat offender tiers. "Confirm" text removed. s.65(3) bail is now `depends`: a repeat offender can get up to 4 years, which is not bailable under the CPC default.
      - s.67: added the s.67(2) and (2A) disqualification rules. Status unchanged.
  - **C. Added (15 rows)**:
    - CYPA ss.54(19), 60(6), 68(5), 111(4), 112(5), from `Sources/Children and Young Persons Act 1993.pdf` (in force from 1/7/2026). No police arrest power: not arrestable, summons, bailable.
    - Moneylenders Act ss.11(12), 11(13), 13(12), 14(12), 15(5), 16(5), 17(15), 20(1), 20(2), 25(2), from `Sources/Moneylenders Act 2008.pdf` (in force from 16/10/2026). Only s.19 and s.47 are arrestable (s.86); these carry fines or up to 12 months / 2 years, so they follow the CPC default (not arrestable, summons, bailable).
    - Massage Establishments Act 2017: all its penalty provisions are already indexed, so nothing was added.
  - **D. Charge templates (4)**: PC 414(1) (`dateRange` set: s.414 is in CPC s.124(3)(a)) and PC 504, wording from `Sources/Penal Code 1871.pdf` (in force from 15/9/2026); PHA s.5 (`"act": "PHA2014"`, punishable under s.5(2)) and Moneylenders Act s.19 (`"act": "MA2008"`, punishable under s.19(1)), wording from the PDFs. There are now 50 templates. None is punishable with death or life imprisonment.
  - **E/F**: The CPC Part 19 guide and the NPC GeoJSON are unchanged since the last build, so no action was needed.
  - **Still open**: no row-by-row audit yet of the older WC rows or the remaining RTA rows (35, 43, 63(4), 64, 65B, 65(2) not yet verified against the 23/9/2026 text). Please upload S 600/2026 (MRHA regulations) to verify those 5 rows.

- **14 Dec 2026 (scheduled review)**: SSO returned 403, so everything below was checked against the PDFs in `Sources/`.
  - **A. CPC First Schedule vs `PC1871.json`**: rows 307–366 (s.367 to s.377BH(2), in file order) checked against `Sources/Criminal Procedure Code 2010.pdf` (in force from 15/9/2026), columns 2–6. Each row is marked `verified`. The Act 21 of 2025 (wef 17/8/2026) changes listed above for s.376E(4), s.376EA(4) and s.377BD(6)/(7) had not in fact been applied. Fixed, and confirmed in `Sources/Penal Code 1871.pdf` (in force from 15/9/2026):
    - s.376E(4)(a): now 7 years, or fine, or both (was 4 years).
    - s.376E(4)(b): now 5 years, or fine, or both (was 3 years).
    - s.376EA(4): now 5 years, or fine, or both (was 3 years).
    - Added the 2 missing rows: s.377BD(6) (producing intimate image or recording: 2 years, or fine, or both) and s.377BD(7) (victim below 14: 2 years, and fine, or caning). Both arrestable, warrant, not bailable. `PC1871.json` now has 478 rows.
    - Status was unchanged for every row. **Next run: start at row 369 (s.377BI(2)).**
  - **B. Row audit (27 rows)**: IA 1959, all 27 rows not yet verified (ss.5, 6(1), 6(2), 9(5), 15(3)(a), 15(3)(b), 36, 57(1)(a) to 57(1)(n), 57A, 57B, 57C), against `Sources/Immigration Act 1959.pdf` (in force from 30/9/2026). All punishments and statuses were correct, and every IA row is now verified. Changes:
    - s.57(1)(e): replaced "Caning may apply ... confirm s.57(1A) on SSO" with the actual rule. Employing more than 5 immigration offenders at the same time adds caning (s.57(1A)). If the offender cannot be caned, the fine in lieu is up to $10,000 (s.57(1B)).
    - s.9(5): the s.9(6) higher band is now stated in full: 2 to 5 years, and liable to a fine up to $10,000 and to caning. The fine in lieu of caning is up to $6,000 (s.9(7)).
    - Minor wording only for s.5 (bail text) and s.57(1)(a).
  - **C. Added (10 rows)**:
    - WC 1961 ss.143(1), 144(1), 147(1), 147(2), 148(1), 148(2), 148(3), 148(4), from `Sources/Women’s Charter 1961.pdf` (in force from 17/8/2026). All carry 5 years (s.147(2): 7 years), with higher repeat-offender tiers, so they are arrestable and not bailable under the CPC default. The arrest text also cites the s.174(1) power.
    - WC s.174(3), obstructing an arrest or seizure under s.174(1): 12 months, not arrestable, summons, bailable.
    - CYPA s.28(2), removing a committed child or young person from care, or harbouring one who has escaped: 6 months, not arrestable, summons, bailable. Source: `Sources/Children and Young Persons Act 1993.pdf` (in force from 1/7/2026).
  - **D. Charge templates (4)**:
    - PC 411(2): receiving or retaining a stolen motor vehicle or component part. `dateRange` is set because s.411 is in CPC s.124(3)(a).
    - PC 449: house-breaking to commit an offence punishable with death. `deathOrLife` is set because the maximum is life imprisonment.
    - PC 450: house-breaking to commit an offence punishable with life imprisonment (maximum 15 years).
    - MDA s.8(b): consumption (`"act": "MDA1973"`), punishable under s.33(3A). The notes cover the s.33(4AA) minimum and s.33A.
    - Wording is from `Sources/Penal Code 1871.pdf` (in force from 15/9/2026) and `Sources/Misuse of Drugs Act 1973.pdf` (in force from 1/6/2026). There are now 46 templates.
  - **E/F**: The CPC Part 19 guide and the NPC GeoJSON are unchanged since the last build, so no action was needed.
  - **Still open**: no row-by-row audit yet of MRHA (15 rows), WC (the 12 older rows) or RTA (12 rows not yet verified).

- **7 Dec 2026 (scheduled review)**: SSO returned 403, so everything below was checked against the PDFs in `Sources/`.
  - **A. CPC First Schedule vs `PC1871.json`**: rows 247–306 (s.307(2) to s.366, in file order) checked against `Sources/Criminal Procedure Code 2010.pdf` (in force from 15/9/2026), columns 2–6. No differences found. Each row is marked `verified`. **Next run: start at row 307 (s.367).**
  - **B. Row audit (17 rows)**: POA 2009, all 17 existing rows, against `Sources/Public Order Act 2009.pdf` (in force from 1/10/2025). All punishments and statuses were correct. Changes:
    - Rows renamed to the subsection that sets the penalty: 26(5), 27(3), 28(2), 31(2), 32A(4).
    - s.26(5) now also covers using a prohibited item so that it enters the area (s.26(3)(b)). s.39 now cites s.29(3) and s.38(2).
    - ss.16(1), 16(2), 16(4) cite their penalty paragraphs and the 5-year repeat-offender rule (s.16(5)).
    - Arrest text reworded: arrestable only in an officer's view (s.40), otherwise the CPC default applies.
  - **C. Added (15 rows)**:
    - MDA Part 2A (psychoactive substances): ss.11F(1), 11G(1), 11H(1), 11I(1)(a), 11I(1)(b) (punished under s.33(3C)/(3D)), 11K(1), 11L(1), 11M(1), 11N, from `Sources/Misuse of Drugs Act 1973.pdf` (in force from 1/6/2026). All arrestable (s.25) and not bailable (3 years or more).
    - MOPONA Part 6A SIM-card offences: ss.39E(1), 39F(1), 39G(1), from the MOPONA PDF (in force from 17/8/2026). Arrestable (s.39I), not bailable (3 years). 39F and 39G carry caning of up to 12 strokes in scam cases; 39E does not.
    - POA ss.6A(5), 30(5), 30(10) (12 months: arrestable only in view, bailable).
  - **D. Charge templates (4)**: PC 385, 420(2) (cheating by remote communication, s.416B) and 427(1) (mischief disrupting a key service), wording from `Sources/Penal Code 1871.pdf` (in force from 15/9/2026); Vandalism Act s.3 (`"act": "VA1966"`), wording from `Sources/Vandalism Act 1966.pdf` (2020 Revised Edition). There are now 42 templates. None is in CPC s.124(3), and none is punishable with death or life imprisonment.
  - **E/F**: The CPC Part 19 guide and the NPC GeoJSON are unchanged since the last build, so no action was needed.
  - **Still open**: no row-by-row audit yet of IA (other rows), MRHA, WC or RTA (rows not yet verified). The POA PDF is in force from 1/10/2025 and the Vandalism Act and LCSCA PDFs are 2020 Revised Editions, so newer consolidations would help.

- **3 Dec 2026 (scheduled review)**: SSO returned 403, so everything below was checked against the PDFs in `Sources/`.
  - **A. CPC First Schedule vs `PC1871.json`**: rows 181–240 (s.268C to s.307(1) second item, in file order) checked against `Sources/Criminal Procedure Code 2010.pdf` (in force from 15/9/2026), columns 2–6. Each row is marked `verified`. Differences, all from Act 21 of 2025 (wef 17/8/2026) and confirmed in `Sources/Penal Code 1871.pdf` (in force from 15/9/2026):
    - s.292(1A): the entry is now "Sale, etc., by electronic means of obscene objects to 10 or more individuals" (was the old "depicting minor below 16 years" wording). Status and punishment unchanged.
    - Added the 6 missing rows: s.292(1B) (two items: 4 years and fine; 2 years, or fine, or both), s.292(1C) (two items, same split), s.292B(1) (5 years and fine) and s.292B(2) (7 years and fine). All arrestable, warrant, bailable. `PC1871.json` now has 476 rows.
    - s.304B and s.304C: punishment is now "Imprisonment for life, or imprisonment for 30 years, and fine, or caning" (was 20 years, no life).
    - **Next run: start at s.307(2) (row 247 after the insertions).**
  - **B. Row audit (28 rows)**:
    - LCSCA 2015, all 16 rows, against `Sources/Liquor Control (Supply and Consumption) Act 2015.pdf`. That PDF is the 2020 Revised Edition (amendments up to 1/12/2021, in operation 31/12/2021) with no later in-force date, so a newer consolidation would help. All punishments and statuses were correct. Each punishment now cites its penalty subsection; ss.14(1), 14(2), 14(4) now note the s.16 Liquor Control Zone enhancement (1.5x). Arrest text reworded to match s.30.
    - MOPONA 1906, all 12 existing rows, against `Sources/Miscellaneous Offences (Public Order and Nuisance).pdf` (in force from 17/8/2026). Corrections:
      - s.11: punishment was "Typically fine (see Act)"; now fine up to $1,000 (s.11(1)), and up to $2,000 for repeat spitting (s.11(2)).
      - s.14A renamed 14A(1) (emergency-number harassment calls) and the s.14A(3)(a) public-telephone tier added (fine up to $10,000 or 2 years). The obscene-call limb is now its own row, 14A(2).
      - s.27: arrest text adds s.28 (any person may arrest anyone found offending against Part 4).
      - s.35: arrest text now gives the full CPC s.64(1)(d) condition.
      - The other rows were correct.
  - **C. Added (14 rows, MOPONA)**: ss.9, 10(1), 13(1), 14A(2), 14B(1), 14E(1), 17, 22A(2), 32, 33(1), 39B(1), 39C(1), 39D(1), 39D(2), from the MOPONA PDF (in force from 17/8/2026). Touting (ss.32, 33) is arrestable under s.34 but bailable (under 3 years). The SIM-card offences (Part 6A) are arrestable under s.39I and carry 3 years, so they are not bailable; caning of up to 12 strokes applies in scam cases (Act 21 of 2025, wef 30/12/2025). ss.14A(2) and 14E(1) carry 3 years: arrestable and not bailable under the CPC default. The others are arrestable only in an officer's view (s.40) and bailable.
  - **D. Charge templates (4)**: PC 354A(1) and PC 452 (wording from `Sources/Penal Code 1871.pdf`, in force from 15/9/2026); MOPONA s.20 (`"act": "MOPONA1906"`, punishable under s.20) and PHA s.4 (`"act": "PHA2014"`, punishable under s.4(2)), wording from the PDFs (in force from 17/8/2026). There are now 38 templates. None is in CPC s.124(3), and none is punishable with death or life imprisonment.
  - **E/F**: The CPC Part 19 guide and the NPC GeoJSON are unchanged since the last build, so no action was needed.
  - **Still open**: no row-by-row audit yet of IA (other rows), MRHA, POA, WC or RTA (rows not yet verified). The MDA psychoactive-substance offences (Part 2A, ss.11F–11N) and the MOPONA SIM-card offences ss.39E–39G are not yet indexed.

- **30 Nov 2026 (scheduled review)**: SSO returned 403, so everything below was checked against the PDFs in `Sources/`.
  - **A. CPC First Schedule vs `PC1871.json`**: rows 121–180 (s.204B to s.268B, in file order) checked against `Sources/Criminal Procedure Code 2010.pdf` (in force from 15/9/2026), columns 2–6. No differences found. Each row is marked `verified`. **Next run: start at row 181 (s.268C).**
  - **B. Row audit (22 rows)**:
    - CMA 1993 ss.3–10 (10 rows) against `Sources/Computer Misuse Act 1993.pdf` (in force from 30/12/2025). Corrections:
      - s.3: bail is now `depends`. A first offence (2 years) is bailable, but a repeat conviction (3 years), damage (s.3(2), 7 years) or a protected computer (s.11, 20 years) is not.
      - ss.3, 5, 6, 7: added the s.11(1) protected-computer tier (fine up to $100,000 or up to 20 years or both).
      - ss.8A, 8B: added the caning of up to 12 strokes for scam offences (s.8A(5), s.8B(5A)/(5B), Act 21 of 2025, wef 30/12/2025).
      - Each punishment now cites its penalty subsection. Rows renamed 3(1), 8(1), 8A(1), 8B(1), 9(1), 10(1).
    - MDA 1973 ss.5, 6, 7, 8(a), 8(b), 8A, 9, 10, 11, 11A, 11B, 30 (12 rows) against `Sources/Misuse of Drugs Act 1973.pdf` (in force from 1/6/2026). Corrections:
      - ss.5, 6, 7: replaced "confirm on SSO" with the Second Schedule Class A/B/C bands. s.6 notes the death penalty for manufacturing morphine, diamorphine, cocaine or methamphetamine.
      - s.8(a): added the specified-quantity bands and the s.33(3B) repeat tier.
      - s.11: added the Class C band (max 5 years or $10,000; min 12 months or $2,000).
      - s.30: renamed 30(1)(a)–(c). Para (d), furnishing false information, carries only 12 months under the Second Schedule, so it is now its own row and is bailable.
      - The other rows were correct.
  - **C. Added (10 rows)**:
    - MDA ss.10A(1), 11E, 30(1)(d), 31(2), 31(2A).
    - CYPA ss.67(2), 104, 105, 116(2), from `Sources/Children and Young Persons Act 1993.pdf` (in force from 1/7/2026). Police have no arrest power under the Act, so the CPC defaults apply (not arrestable, summons, bailable).
    - CMA s.11(1).
  - **D. Charge templates (4)**: PC 395 (gang-robbery), 465 (forgery), 468 (forgery for the purpose of cheating) and 471 (using a forged document as genuine). Wording is from `Sources/Penal Code 1871.pdf` (in force from 15/9/2026). There are now 34 templates. None is in CPC s.124(3), and none is punishable with death or life imprisonment. The s.471 note says to cite the forgery punishment section with it.
  - **E/F**: The CPC Part 19 guide and the NPC GeoJSON are unchanged since the last build, so no action was needed.
  - **Still open**: no row-by-row audit yet of IA (other rows), LCSCA, MOPONA, MRHA, POA, WC or RTA (rows not yet verified). The MDA psychoactive-substance offences (Part 2A, ss.11F–11N) are not yet indexed.

- **28 Nov 2026 (2)**: OSINT tab gains Link · URL, Crypto wallet, Vehicle plate, IMEI, NRIC · FIN, Malaysian IC and bank account checks (see the main README).

- **28 Nov 2026**: OneMap's address search now needs a login (returns 401), so the NPC finder looks addresses up on the device in `geo/postal.json` (123,060 postal codes with addresses, from community copies of OneMap data dated 22 Jun 2023, gaps filled from Jun 2020). Postal codes and street addresses (with common short forms such as AMK, Ave, St, Blk) work offline. Buildings newer than the list are not found; the app links to Google Maps so coordinates can be entered. Also: Google Lens rejects photo uploads from other sites (403), so the Lens button now uses the share menu on phones and copy-and-paste on computers; proxycheck.io no longer answers browser pages, so it is a link-out in the IP check; crt.sh is given 30 s.

- **26 Nov 2026 (scheduled review)**: SSO returned 403, so everything below was checked against the PDFs in `Sources/`.
  - **A. CPC First Schedule vs `PC1871.json`**: rows 61–120 (s.155 to s.204A, in file order) checked against `Sources/Criminal Procedure Code 2010.pdf` (in force from 15/9/2026), columns 2–6. One difference: s.195 (first item, offence punishable with 7 years or more) punishment is now "The same as for the offence, but not caning" (the word "but not caning" was missing). Each row is marked `verified`. **Next run: start at row 121 (s.204B).**
  - **B. Row audit (18 rows)**:
    - MA 2008 ss.19, 47, 48 against `Sources/Moneylenders Act 2008.pdf` (in force from 16/10/2026). Corrections:
      - s.19: caning is "liable to" only (not more than 6 strokes, or 12 for a repeat offence, under s.19(2)). The data wrongly said there were higher mandatory strokes where damage or hurt was caused. That rule is in s.47(3), not s.19.
      - s.47: added the repeat-offence tier (2–9 years, $6,000–$60,000), the body-corporate fine and the full s.47(3) caning bands.
      - s.48: status settled. s.48 deems these acts abetment of s.47 under PC Chapter 5. The CPC First Schedule entries for PC ss.109/116 follow the offence abetted, and s.47 is arrestable and non-bailable (s.86), so s.48 is now arrest `yes`, bail `no`. Restoration note removed.
    - PHA 2014 ss.3, 4, 5, 6, 7, 10 against `Sources/Protection from Harassment Act 2014.pdf` (in force from 17/8/2026). Each punishment now cites its penalty subsection and the s.8 repeat tier. The s.8A (vulnerable person) and s.8B (intimate partner) doubling is noted for ss.3, 4, 5, 7 and 10; it does not apply to s.6. Descriptions now include the s.5(1A) and s.6(1A) identity-information limbs. Status is unchanged.
    - VA 1966 ss.3, 4 against `Sources/Vandalism Act 1966.pdf`. This is the 2020 Revised Edition, with amendments up to 1/12/2021; it has no later in-force date, so a newer consolidation would help. Both rows are correct. s.4 is now s.4(2), the penalty subsection.
    - CESOWA 1958 ss.4, 6, 7 against `Sources/Corrosive and Explosive Substances and Offensive W.pdf` (in force from 17/8/2026). Corrections:
      - s.6(1): Act 21 of 2025 (wef 17/8/2026) changed the penalty to "liable to caning". The mandatory "not less than 6 strokes" now applies only to prohibited weapons under s.6(1A).
      - s.7(1): replaced "See Act" with 5 years and liable to caning, or 2–8 years and liable to caning for a second or subsequent offence.
      - s.4 arrest text now cites the CPC default.
      - Sections renamed 6(1) and 7(1).
    - DPA 1989 ss.4, 16, 17 against `Sources/Destitute Persons Act 1989.pdf` (in force from 1/7/2026). All correct. The s.16 and s.17 descriptions now list each limb.
    - IA 1959 s.57D(1) against `Sources/Immigration Act 1959.pdf` (in force from 30/9/2026). The punishment text no longer mixes in the s.57D(4) limb, which clears the validator bail warning; s.57D(4) is now its own row.
  - **C. Added (15 rows)**:
    - New Act: Massage Establishments Act 2017 (`MEA2017`) from `Sources/Massage Establishments Act 2017.pdf` (in force from 17/8/2026). 10 rows: ss.5(1), 5(2), 5(3), 13(1)/(2), 19(4), 20(1), 21(1), 24(7), 26(2), 27(1). The Act has no arrest provision, so arrest power is "none" and the CPC term defaults apply. s.5(1)/(2) is `depends`: 2 years for a first offence, 5 years for a repeat offender. The premises-closure offences (ss.19–21, 3 years) are arrestable and not bailable. The Exemption Order and Rules PDFs were not indexed.
    - CESOWA ss.3, 5, 8(1).
    - IA ss.57D(2), 57D(4).
  - **D. Charge templates (4)**:
    - PC 382, 394 and 451, wording from `Sources/Penal Code 1871.pdf` (in force from 15/9/2026).
    - PHA s.3 (`"act": "PHA2014"`, punishable under s.3(2)), wording from the PHA PDF (in force from 17/8/2026).
    - 30 templates in total. None is in CPC s.124(3) and none is punishable with death or life imprisonment.
  - **E/F**: The CPC Part 19 guide and the NPC GeoJSON are unchanged since the last build, so no action was needed.
  - **Still open**: no row-by-row audit yet of MDA, CMA, IA (other rows), LCSCA, MOPONA, MRHA, POA, WC or RTA (rows not yet verified).

- **23 Nov 2026 (scheduled review)**: SSO returned 403, so everything below was checked against the PDFs in `Sources/`.
  - **A. CPC First Schedule vs `PC1871.json`**: rows 1–60 (s.73 to s.154, in file order) checked against `Sources/Criminal Procedure Code 2010.pdf` (in force from 15/9/2026), columns 2–6. No differences found. Each row is now marked `verified`. **Next run: start at row 61 (s.155).**
  - **B. Row audit (27 rows)**:
    - GCA 2022 ss.18, 19, 20, 21, 23, 26, 27, 36 against `Sources/Gambling Control Act 2022.pdf` (in force from 21/9/2026). Replaced "See Act" punishments with the actual figures, including the lower s.6(2)/8(3)/10(2) tier and repeat-offender tier, and cited each section's own arrestable-offence subsection. s.27 is now 27(1), 27(2). Restoration notes removed.
    - GEWCA 2021 ss.11–16, 18, 19, 21, 22, 29, 30, 36, 37 against `Sources/Guns, Explosives and Weapons Control Act 2021.pdf` (in force from 1/7/2025). Corrections:
      - s.13 is 12 months (18 months for a repeat offender) under s.17(2), so it is **bailable** (was "not bailable").
      - ss.11, 12, 14, 15, 16, 21, 22 and 30: bail is now `depends`. For example, other gun accessories and explosive precursors carry 24 months, so those are bailable.
      - ss.11–16: full s.17 penalty bands. ss.21–22: s.27 bands. ss.29–30: s.34 bands. s.36: 12 months (s.36(3)). s.37: 36 months (s.37(2)).
      - s.19 is now 19(1), 19(2) (s.20(1)).
      - Restoration notes removed.
    - RTA 1961 ss.35(1), 35(2), 43(4), 84, 127 and the row filed as "116", against `Sources/Road Traffic Act 1961.pdf` (in force from 23/9/2026). Corrections:
      - The "116" row (taking and driving away without consent) is **s.96(1)**: fine up to $1,000 or up to 3 months, arrestable under s.96(4), bailable. s.116 is speed trials. Added 96(4) to the RTA arrest-power list in `acts.json`.
      - Vehicle forfeiture for repeat offenders is under s.35AA, not s.35(4).
      - s.84 punishments are from s.84(8)/(9) and the s.131(2) general penalty. Arrest is now `conditional` (s.127(6)).
      - s.127 status settled from the text.
      - Restoration notes removed.
  - **C. Added (15 rows)**:
    - New Act: Children and Young Persons Act 1993 (`CYPA1993`) from `Sources/Children and Young Persons Act 1993.pdf` (in force from 1/7/2026). 10 rows: ss.6, 7, 8(1), 8(2)/(3), 14(2), 16(1), 16(2), 17, 21(3), 26. Arrest power is "none" for police (CPC term defaults); the s.22 Director-General/protector arrest power is recorded.
    - GCA ss.22, 24, 25, 27(5).
    - GEWCA s.19(3).
  - **D. Charge templates (4)**: PC 354(2), 379A, 381, 392 (robbery), wording from `Sources/Penal Code 1871.pdf` (in force from 15/9/2026). 26 templates in total. None is in CPC s.124(3), so none has dateRange; none is punishable with death or life imprisonment.
  - **E/F**: The CPC Part 19 guide and the NPC GeoJSON are unchanged since the last build, so no action was needed.
  - **Still open**: Massage Establishments Act 2017 is uploaded but not yet indexed. IA s.57D(1) bail (validator warning) still needs checking. The newly uploaded MDA PDF is not yet used for a row audit.

- **13 Nov 2026 (5)**: NPC finder tab. Boundaries come from data.gov.sg "Singapore Police Force NPC Boundary" (source updated 30/06/2026), 141 shapes simplified to about 1 m. Addresses are found with the OneMap search API in the browser. NPC names for 26 codes plus APD; BD, BK, JE, SK and WL are shown as codes until confirmed.

- **13 Nov 2026 (4)**: 12 more charge templates (PC 325, 326, 377BA, 380, 384, 406, 408(1), 409(1), 417, 426, 447, 448), wording from `Sources/Penal Code 1871.pdf` (in force from 15/9/2026), 22 in total. The generator now supports common intention (read with s.34), attempt (read with s.512(1) or (2), using s.512 as in that text), and a saved-charges list.

- **13 Nov 2026 (3)**: Added the charge generator (`guides/charges.json`). It has 10 templates (PC 302(1), 302(2), 379, 403, 323, 324, 354(1), 411(1), 420(1), 506), with wording taken from `Sources/Penal Code 1871.pdf` (in force from 15/9/2026) and the format from CPC ss.123–124. Removed case law from the Part 19 guide.

- **13 Nov 2026 (2)**:
  - CPC Part 19 guide (`data/guides/cpc-part19.json`): ss.364–372 checked against `Sources/Criminal Procedure Code 2010.pdf` (in force from 15/9/2026). Corrections: the s.370 report goes to the *relevant court* (trial or inquiry court, else a Magistrate's Court); s.370 as amended by Act 24 of 2024 (absconded persons, continued seizure); s.371 (48-hour notice, $500 threshold); s.372 (6-month public notice, $1,000 Gazette and sale thresholds).
  - Arrest provisions in `acts.json` checked against the Source PDFs for PHA, MOA, CESOWA, GEWCA, GCA, LCSCA, VA, DPA, MA, CMA, POA, IA, MRHA and WC. Each entry is now marked `verified`.
  - MOA: also records s.22(2), s.28, s.34 and s.39I.
  - CESOWA: express arrest clauses are ss.6–8.
  - Not yet checked row by row: individual offence rows (punishments).

- **13 Nov 2026** — Converted the gzip/base64 chunks and `extra-part*.json` files to per-Act JSON. Restored rows lost by earlier automated commits: GCA 2022 ss.18–36 (8 rows), GEWCA ss.13–16, 18, 19, 30, 36, 37, and RTA ss.35(1), 35(2), 43(4). Restored rows carry a `note` asking for re-verification. Dropped GEWCA ss.17 and 20 as standalone rows; they are penalty sections, not offences.

Always verify against [sso.agc.gov.sg](https://sso.agc.gov.sg).
