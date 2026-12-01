# Society: sectors, institutions and the economics of cryptographic failure

Topic stem: `society`. Fact ids: `x-*`. Status as of 2026-12-01.

This corpus covers the outer layers of Tephra's model: which sectors governments treat as critical,
how official post-quantum (PQC) guidance orders them, what a cryptographic or quantum failure has been
estimated to cost, how ready organizations say they are, which secrets must stay secret for decades,
and how societies and institutions behaved in past cryptographic failures. It is impact-level only. A
break is described as an assumption (public-key cryptography of type X is broken); history is described as
what happened and with what consequence.

## 1. Sector criticality frameworks

### United States

The US organizes critical infrastructure into 16 sectors, from Chemical to Water and Wastewater, with
Financial Services, Healthcare and Public Health, Communications, Energy and Information Technology
among them [@cisa-ci-sectors-2026]. National Security Memorandum 22 (30 April 2024) rescinded and
replaced PPD-21 (2013), named CISA the National Coordinator for the Security and Resilience of
Critical Infrastructure, and created a category of systemically important entities chosen for "the
potential for its disruption or malfunction to cause nationally significant and cascading negative
impacts" [@nsm-22-2024].

For quantum risk specifically, CISA works at the level of the 55 National Critical Functions (NCFs)
rather than the 16 sectors. Its August 2022 Insight states that "there are potential risks from
quantum computing to each of the 55 NCFs" and that inventory across the NCFs is the first step
[@cisa-insight-pqc-ci-2022]. CISA's PQC initiative dates from July 2022 and, as of 2026, maintains a
product-categories list for PQC technologies [@cisa-quantum-initiative-2026].

The analysis behind the Insight is a RAND / Homeland Security Operational Analysis Center report for
DHS (Vermeer, Parker and Kochhar, 18 August 2022). It rated 6 NCFs high priority for assistance, 15
medium and 34 low, found that "all NCFs need to prepare for the transition", and judged that
"catch-and-exploit vulnerabilities are urgent for only a few stakeholders" [@rand-ncf-quantum-2022].
The CISA Insight turns this into three priority areas [@cisa-insight-pqc-ci-2022]:

1. **Enabling functions.** Four NCFs (Internet-based content and communication services; identity
   management and associated trust support services; IT products and services; protect sensitive
   information) must move first. Other sectors act "only after these four create products and
   services that enable further updates to take place". RAND counts three critical enablers, CISA
   lists four (see section 9).
2. **Industrial control systems.** ICS dependence is "an area of concentrated vulnerability because
   of the long replacement life cycle of ICS hardware and wide geographic distribution of
   equipment". The ICS-dependent NCFs include electricity generation, transmission and distribution,
   rail, vessel and pipeline transport, mass transit, fuels, chemicals, food and agriculture,
   wastewater and water supply.
3. **Long secrecy lifetimes.** NCFs such as Maintain Access to Medical Records, Enforce Law, Provide
   Material and Operational Support to Defense, Protect Sensitive Information, and wireless and
   satellite access services hold data whose compromise years later still matters. CISA adds a
   caveat: such data is usually kept on internal networks and rarely transmitted, "which limits its
   vulnerability".

### European Union

NIS2 sets cybersecurity obligations across 18 critical sectors; Member States had to transpose it by
17 October 2024. The sectors already covered under NIS 1 were energy, transport, healthcare, finance,
water management and digital infrastructure, with NIS2 adding others such as public electronic
communications, waste water and postal services [@ec-nis2-page-2026]. The EU PQC roadmap uses NIS2 as
its target population: Member States should get public administrations and "entities in scope of the
NIS 2 Directive" to put the quantum threat into top-level risk management
[@eu-nis-cg-pqc-roadmap-2025].

### Other national frameworks

The UK NCSC aims its timeline "primarily" at large organisations, operators of critical national
infrastructure including ICS, and companies with bespoke IT [@ncsc-uk-pqc-timelines-2025]. Canada's
roadmap binds federal departments [@cccs-pqc-roadmap-2025]. The Dutch PQC Migration Handbook (AIVD,
CWI and TNO, second edition, December 2024) sorts organisations into personas rather than sectors
[@aivd-cwi-tno-pqc-handbook-2024].

## 2. How official PQC guidance orders sectors and data

Every jurisdiction examined converges on the same two prioritization axes: **how long the data must
stay secret** and **how long the system takes to replace**. They differ in dates.

| Jurisdiction | Priority rule | Key dates | Source |
| --- | --- | --- | --- |
| US federal (2022 to 2024) | High impact systems, high value assets, data still mission-sensitive in 2035 | 2035 goal | [@whitehouse-nsm-10-2022; @cisa-acdi-strategy-2024] |
| US federal (from June 2026) | Same classes, but data still mission-sensitive in 2030 | Key establishment by 31 Dec 2030, signatures by 31 Dec 2031, remainder 2035 | [@whitehouse-eo-pqc-2026; @omb-m-26-15-2026] |
| US critical infrastructure | High impact systems, ICS, long-term secrecy | Advisory; SRMAs assist operators | [@cisa-nsa-nist-quantum-readiness-2023; @whitehouse-eo-pqc-2026] |
| EU | High risk if a confidentiality break 10 or more years later still causes significant damage, or if transition takes more than 8 years with high impact | National plans by end 2026, high-risk by end 2030, as much as feasible by 2035 | [@eu-nis-cg-pqc-roadmap-2025] |
| UK | Systems with long-lived or valuable data, critical communications | Discovery by 2028, priority migrations by 2031, complete by 2035 | [@ncsc-uk-pqc-timelines-2025] |
| Canada (federal) | Systems susceptible to harvest-now-decrypt-later are high priority | Plans April 2026, high priority by end 2031, all by end 2035 | [@cccs-pqc-roadmap-2025] |
| Switzerland (finance) | Board-approved PQC roadmap for supervised institutions | Mid-2027 (vendor-reported) | [@keyfactor-finma-2026] |

Points that matter for blast-radius modelling:

- **The US horizon moved five years earlier in 2026.** CISA's 2024 inventory strategy keyed priority
  to "data that if recorded now, and later decrypted by a CRQC in 2035, would still be considered
  mission sensitive" [@cisa-acdi-strategy-2024]. OMB M-26-15 (24 June 2026) replaced this with data
  "expected to remain mission-sensitive in 2030" and an objective of "mitigating as much quantum risk
  as feasible by December 31, 2030" [@omb-m-26-15-2026]. The June 2026 executive order also tasks
  Sector Risk Management Agencies, with CISA, "to assist critical infrastructure owners and operators
  in developing their PQC migration plans" [@whitehouse-eo-pqc-2026]. For private critical
  infrastructure this is assistance, not a mandate.
- **Sector order.** The NCSC expects "many (but not all) banking and financial services
  organisations, and companies in the telecoms sector" to see "an earlier focus on migration", while
  sectors "with complex physical infrastructure that rely on OT" face a less clear path with fewer
  products [@ncsc-uk-pqc-timelines-2025]. Survey data agree (section 4).
- **Software updates are a named high-risk case.** The EU roadmap rates securing software updates as
  high risk because transition effort exceeds 8 years and impact is high [@eu-nis-cg-pqc-roadmap-2025].
- **Societal stakes are stated outright.** The EU roadmap justifies its timeline by "the severe
  consequences broken cryptography would have on safeguarding data and securing sensitive
  communications which are vital for the EU’s and its Member States’ society, economy, security and
  prosperity" [@eu-nis-cg-pqc-roadmap-2025]. NSM-10 says a CRQC "could jeopardize civilian and military
  communications, undermine supervisory and control systems for critical infrastructure, and defeat
  security protocols for most Internet-based financial transactions" [@whitehouse-nsm-10-2022]. OMB
  adds that a CRQC "could take control of or impersonate devices, systems, and people"
  [@omb-m-26-15-2026].
- **Financial sector bodies.** Europol's Quantum Safe Financial Forum (7 February 2025) urged banks to
  prioritise migration, said "there is no need for additional legislation", and preferred a voluntary
  regulator and industry framework [@europol-qsff-2025]. The BIS published a financial-system
  quantum-readiness roadmap (BIS Paper 158, 7 July 2025) that cautions "against regarding this change
  as simple algorithm replacement" [@bis-paper-158-2025]; BIS Project Leap had already tested PQC
  between two central banks in 2023 [@bis-project-leap-2023].
- **Standards scaffolding.** NIST's NCCoE migration project published
  SP 1800-38 draft volumes (latest draft listed 19 December 2023) [@nist-sp1800-38-draft-2023]. NIST
  finalized CSWP 39 on crypto agility on 19 December 2025 [@nist-cswp-39-crypto-agility-2025].

## 3. Economic impact estimates

### Quantum or cryptographic failure, modelled

There is one widely cited dollar figure for a quantum attack on a core financial system, and it is a
single think-tank model. Hudson Institute's *Prosperity at Risk* (Herman and Butler, 3 April 2023)
modelled a quantum-enabled attack that stops settlement on Fedwire. It projects annual real GDP
declines "from over 10 percent in the baseline scenario to 17 percent in the maximum impact attack
scenario" and "a loss of between $2 and $3.3 trillion in indirect losses alone, as measured by
GDP-at-risk", over a resulting six-month recession [@hudson-prosperity-at-risk-2023]. The mechanism
is settlement failure: "liquidity issues for receiving parties, contract breaches, and payment and
obligation failures". It is a single think-tank model, so its facts carry low confidence (`x-hudson-*`).

Other modelled exposures are narrower:

- **Public ledgers.** A Federal Reserve staff paper (FEDS 2025-093, September 2025) argues that a
  ledger can adopt PQC for future integrity but "data privacy of the network’s previously recorded
  transactions remains vulnerable" because anyone can hold a full replica to decrypt later
  [@fed-hndl-distributed-ledger-2025]. Deloitte estimated that over 4 million BTC, about 25% of all
  bitcoin, sat in quantum-exposed addresses, "over 40 billion USD" at an undated price
  [@deloitte-quantum-bitcoin].
- **Federal migration cost** is covered in section 4 (USD 7.1 billion).

No Lloyd's, RAND, Brookings, Atlantic Council, Moody's, McKinsey, BCG or KPMG dollar estimate of a
quantum or cryptographic-failure scenario was opened in this session (see Gaps).

### Calibration: past systemic incidents

None of these is a cryptographic break of a primitive, but each calibrates the cost of simultaneous,
software-wide failure or of a trust-infrastructure failure.

| Incident | Scale | Cost figure | Kind | Source |
| --- | --- | --- | --- | --- |
| WannaCry (12 May 2017) | over 200,000 computers, at least 100 countries; at least 80 of 236 NHS trusts | NHS: GBP 92m rough estimate (GBP 20m during, GBP 72m after) | estimate | [@nao-wannacry-2018; @dhsc-cyber-resilience-2018] |
| NotPetya (June 2017) | worldwide; Merck about USD 870m, Maersk about USD 300m | over USD 10bn total (White House assessment) | estimate | [@whitehouse-notpetya-attribution-2018; @wired-notpetya-greenberg-2018] |
| SolarWinds (Dec 2020) | several federal agencies breached through a trusted update | no cost figure opened | documented | [@cisa-ed-21-01-2020; @gao-solarwinds-2022] |
| CrowdStrike (July 2024) | 8.5 million Windows devices, under 1% of Windows | Fortune 500 direct loss at least USD 5.4bn; insured USD 0.4bn to 1.5bn | estimate | [@microsoft-crowdstrike-2024; @cybersecuritydive-crowdstrike-losses-2024] |
| Y2K (1995 to 2001) | economy-wide remediation | US: over USD 100bn (Commerce, 1999) or USD 134bn plus 13bn (IDC, 2006); world: USD 308bn | estimate | [@govexec-y2k-1999; @computerworld-y2k-2009] |
| Heartbleed (April 2014) | flaw in a widely used TLS library; 39% of US internet users changed passwords or cancelled accounts | "$500 million is a good starting point" (journalist analogy by way of Nimda) | estimate | [@kerner-heartbleed-cost-2014; @pew-heartbleed-2014] |

Observations for Tephra's model:

- **Concentration beats percentage.** Microsoft stressed that under 1% of Windows machines failed in
  the CrowdStrike event, yet "the broad economic and societal impacts reflect the use of CrowdStrike
  by enterprises that run many critical services" [@microsoft-crowdstrike-2024]. Parametrix put the
  heaviest Fortune 500 losses in healthcare (USD 1.94bn) and banking (USD 1.15bn), and expected
  insurance to cover only 10% to 20% [@cybersecuritydive-crowdstrike-losses-2024]. A cryptographic
  break that hits a shared trust anchor would share this shape.
- **Recorded costs are floors with wide error.** DHSC wrote that "it is not possible to estimate with
  certainty the financial impact of the WannaCry attack" [@dhsc-cyber-resilience-2018], and the NAO
  found that the Department did not know the cost of disruption [@nao-wannacry-2018]. NotPetya's
  USD 10bn rests on an unpublished White House assessment [@wired-notpetya-greenberg-2018].
- **Y2K is the closest planned-migration analogue.** A known deadline, economy-wide inventory and
  replacement took roughly seven years (1995 to 2001) and on the order of USD 100bn in the US, of
  which the federal government spent about USD 8bn [@govexec-y2k-1999].

## 4. Migration cost and readiness

### Cost

ONCD (July 2024) projects that migrating prioritized US federal civilian systems to PQC between 2025
and 2035 "will be approximately $7.1 billion in 2024 dollars" [@oncd-pqc-report-2024]. The figure
excludes national security systems, whose estimates are separate, and ONCD calls it "a rough order of
magnitude rather than precise calculations". Systems that cannot accept new algorithms (hardwired in
hardware or firmware) and must be replaced are "a significant portion of the overall estimate". No
comparable whole-economy migration cost was opened in this session.

### Duration

| Estimate | Source |
| --- | --- |
| "might take well over five years", judging from previous transitions | [@eu-nis-cg-pqc-roadmap-2025] |
| SHA-1 to SHA-256 took many organisations over five years after implementations existed | [@aivd-cwi-tno-pqc-handbook-2024] |
| 10 to 15 years across devices (Moody's, as cited by Capgemini) | [@capgemini-future-encrypted-2025] |
| US federal: 2025 to 2035 cost window; now 2030 and 2031 for priority systems | [@oncd-pqc-report-2024; @whitehouse-eo-pqc-2026] |
| "a small set of more rarely used technologies" may miss 2035 | [@ncsc-uk-pqc-timelines-2025] |

### Readiness surveys (2025)

| Survey | Sample | Headline readiness numbers | Source |
| --- | --- | --- | --- |
| ISACA Quantum Pulse Poll, 28 Apr 2025 | over 2,600 professionals | 62% worried encryption will break; 5% have a defined strategy; 56% cite harvest-now-decrypt-later; 55% have taken no steps; 44% never heard of the NIST standards | [@isaca-quantum-pulse-poll-2025] |
| Capgemini *Future encrypted*, Jul 2025 | 1,000 organizations, revenue at least USD 1bn, 13 sectors, 13 countries | 65% concerned about harvest-now-decrypt-later; 30% ignoring the threat; 35% keep a centralized cryptographic inventory; 23% have infrastructure for quick algorithm replacement; 11% are "quantum-safe champions"; 39% of boards discuss quantum | [@capgemini-pr-future-encrypted-2025; @capgemini-future-encrypted-2025] |
| Keyfactor / Wakefield, 30 Jul 2025 | 450 cybersecurity leaders | 48% not prepared (56% of mid-sized); 42% actively addressing quantum risk | [@keyfactor-quantum-readiness-2025] |
| Financial sector survey cited by Europol | 200 financial sector leaders (2023) | 86% unprepared; 84% expect to need quantum-safe solutions within 2 to 5 years | [@europol-qsff-2025] |
| WEF Global Cybersecurity Outlook | 2024 focus group; 2026 survey | 40% had started quantum risk assessment (2025 report); 37% expect quantum to affect cybersecurity within 12 months (2026 report) | [@wef-gco-2025; @wef-gco-2026] |

The single most relevant readiness number for a *sudden* break: only 40% of Capgemini's respondents
said they could respond effectively to a critical vulnerability in a widely used cryptographic
library, and 36% to "credible evidence that quantum computers can break current public-key
algorithms" [@capgemini-future-encrypted-2025]. These are self-reported.

Sector ordering in the surveys matches the NCSC's expectation. Among Capgemini's early adopters,
"banking (47%) and telecom (45%) sectors are leading the charge in planning for PQC adoption within the
next two years", followed by defense and high tech (43% each); consumer products and retail show "less
urgency" [@capgemini-future-encrypted-2025; @capgemini-pr-future-encrypted-2025]. WEF expects "the
greatest systemic exposure" to "come from legacy encryption in embedded and industrial systems that
cannot easily migrate" [@wef-gco-2026], the same population CISA flagged in 2022.

### Crypto-agility

NIST CSWP 39 defines crypto agility as "the capabilities needed to replace and adapt cryptographic
algorithms in protocols, applications, software, hardware, firmware, and infrastructures while
preserving security and ongoing operations" [@nist-cswp-39-crypto-agility-2025]. The Estonian ROCA case
(section 6) is the clearest documented instance of agility paying off: RIA wrote that Estonia "would
have been much more severely impacted if there were not several crypto libraries embedded in the
firmware of the ID card" [@ria-roca-eid-lessons-pdf-2018]. Capgemini's 23% figure for infrastructure
designed for quick algorithm replacement is the only survey measure of agility opened here
[@capgemini-future-encrypted-2025].

## 5. Long-lived secrets and harvest-now-decrypt-later exposure

### How long secrets must last (documented legal floors and ceilings)

| Data class | Required lifetime | Source |
| --- | --- | --- |
| US classified information | Default declassification at 10 years, up to 25; automatic declassification at 25 years | [@eo-13526-2009] |
| Human intelligence sources, WMD design | Exempt at 50 years; ceiling 75 years unless further exempted | [@eo-13526-2009] |
| US hospital medical records (Medicare condition) | At least 5 years retention | [@ecfr-42-cfr-482-24] |
| US Bank Secrecy Act records | 5 years retention | [@ecfr-31-cfr-1010-430] |
| US broker-dealer records | At least 6 years retention | [@ecfr-17-cfr-240-17a-4] |
| EU "high-risk" confidentiality use case | Damage still significant after 10 or more years | [@eu-nis-cg-pqc-roadmap-2025] |
| Dutch handbook, highest impact score | Data that still significantly impacts business or individuals in 10 to 20 years: state secrets, intellectual property, confidential contracts, special personal information | [@aivd-cwi-tno-pqc-handbook-2024] |

Retention rules are floors on how long records exist, not on how long they are sensitive. A medical
diagnosis or a human source's identity stays sensitive for a lifetime; EO 13526 encodes that for
sources with its 50 and 75 year provisions [@eo-13526-2009]. CISA lists PII, PHI, industrial trade
secrets, national security data and justice system information as long-secrecy categories
[@cisa-insight-pqc-ci-2022]. The Dutch handbook names governments, hospitals, financial organisations
and insurers (personal data) and the military, intelligence services, universities and
sensitive-technology firms (organisational secrets) as most exposed, and expects that owners of
harvested data "will still be held accountable" if it is decrypted later
[@aivd-cwi-tno-pqc-handbook-2024]. Europol adds "long-term investment strategies and confidential
agreements" in finance [@europol-qsff-2025].

### Recording traffic is a realistic premise

State acquisition of communications at backbone scale is documented, not hypothetical. The PCLOB
(2 July 2014) described NSA upstream collection carried out "with the compelled assistance (through a
Section 702 directive) of the providers that control the telecommunications backbone", and NSA
acquiring "approximately 250 million Internet communications annually" as of 2011 [@pclob-702-2014].
UK law provides for bulk interception warrants for overseas-related communications
[@uk-ipa-2016-s136]. These sources establish capability and legal authority to acquire traffic; they
say nothing about retention of encrypted traffic for future decryption.

### Agencies say collection-now is a current risk

- US: DHS says "an adversary can collect currently encrypted data and break it when quantum
  computation becomes available" [@dhs-quantum-2025]; CISA, NSA and NIST say actors "could be
  targeting data today" in "a catch now, break later or harvest now, decrypt later operation"
  [@cisa-nsa-nist-quantum-readiness-2023]; ONCD says an actor "could collect encrypted data in bulk
  today" [@oncd-pqc-report-2024]; the June 2026 executive order cites "the risk of adversaries
  collecting United States information now, and decrypting it later" [@whitehouse-eo-pqc-2026].
- EU, Canada, Netherlands: the EU roadmap names "store now, decrypt later" for "governmental data,
  sensitive personal data, trade or business secrets" [@eu-nis-cg-pqc-roadmap-2025]; Canada makes any
  HNDL-susceptible system high priority [@cccs-pqc-roadmap-2025]; the AIVD-backed handbook says
  "today’s encrypted data is already at risk" [@aivd-cwi-tno-pqc-handbook-2024].
- Financial supervisors: BIS notes the risk extends "to data harvested today" [@bis-paper-158-2025].

All of these are statements of possibility. None of the opened sources attributes a specific
harvest-now-decrypt-later campaign to a named actor. CISA and RAND temper the premise: most
long-secrecy data rarely crosses networks, and catch-and-exploit is urgent for few stakeholders
[@cisa-insight-pqc-ci-2022; @rand-ncf-quantum-2022].

### Journalism, civil society and private messaging

Signal, whose protocol carries "private communications exchanged daily by billions of people", added
a post-quantum layer in September 2023 specifically against "Harvest Now, Decrypt Later (HNDL)"
[@signal-pqxdh-2023]. Any message recorded before such upgrades keeps its pre-upgrade protection, which
is the exposure that matters for source protection. ENISA recorded a Dutch MP's claim that DigiNotar's
delayed disclosure "had put lives at risk" when Iranian users' traffic was intercepted
[@enisa-black-tulip-2011]. No source specific to journalists' source protection under a quantum break
was opened (see Gaps).

## 6. Authenticity versus confidentiality: societal consequences

Confidentiality failures are retroactive and silent: harvested data leaks years later with no
moment of failure. Authenticity failures are prospective and loud: forged signatures, certificates
or update packages work only until the trust anchor is replaced, but they let an attacker act as
someone else in the meantime. The documented cases show what each looks like at society scale.

### Identity documents and e-government: Estonia and ROCA (2017 to 2018)

ROCA made about 800,000 Estonian ID cards issued since October 2014 "theoretically vulnerable"
[@ria-roca-eid-lessons-pdf-2018]. The card was the authentication and signature means for "close to
5,000 public and private sector services", and the 2017 Emergency Act lists ID-card authentication and
digital signature as vital services. The crisis team faced a direct trade-off: revoking at once
"would have disrupted the use of e-health systems, the digital services of Tax and Customs Board and
government document exchange platform as well as financial transactions". The only unaffected
alternative, mobile ID, had just over 100,000 users.

Response and outcome [@ria-roca-eid-lessons-pdf-2018]:

- Notification on 30 August 2017; extraordinary government meeting on 4 September; public press
  conference on 5 September; banks and telecoms notified.
- Municipal elections on 5 to 11 October 2017 proceeded with record internet voting: 31.7% of all
  voters.
- Remote certificate updates began 25 October. When holders were called to update on 31 October,
  demand caused downtime until 2 November.
- Certificates on 740,000 cards were suspended on 3 November 2017; unupdated certificates were revoked
  on 1 April 2018, by which time 94% of electronically used cards had been updated.
- Usage did not fall: 6 million digital signatures in February 2017, 10 million in February 2018
  (the agency's own measure of trust).
- Elsewhere, Spain revoked 17 million affected cards and Slovakia 60,000 certificates, forcing new card
  applications; identity documents of at least 10 countries were affected.
- RIA's lessons: vendor and international notification channels "failed Estonia this time", and
  remote update plus multiple crypto libraries in firmware made recovery possible.

For Tephra this is a calibrated recovery curve for a national identity trust anchor: about seven
months from notification to final revocation, with roughly 6% of active users not migrated.

### Trust infrastructure: DigiNotar and Dutch e-government (2011)

DigiNotar's compromise led to its bankruptcy. Fox-IT's findings, as summarized by ENISA, indicate
false certificates were used for almost two months to intercept users in Iran, with about 300,000
OCSP requests from Iranian addresses as an indication of scale [@enisa-black-tulip-2011]. DigiNotar
also issued certificates for the Dutch government's PKIoverheid program. Mozilla first exempted those
at the Dutch government's request; after the government audited DigiNotar and "rescinded this
assessment", all DigiNotar certificates were distrusted [@mozilla-diginotar-2011]. Because DigiNotar had
no record of all rogue certificates, "the only remedy was to remove the root certificate of Diginotar
from all the browsers. This was a major issue for many websites in the Netherlands"
[@enisa-black-tulip-2011]. ENISA's conclusion, "CAs of this size are too large to fail", applies
directly to a quantum break of the root keys behind web PKI.

### Software updates

The EU roadmap treats update signing as high risk [@eu-nis-cg-pqc-roadmap-2025]. Two non-quantum events
show the consequences of a failed update channel. SolarWinds: a compromised signed update let an actor
"breach several federal agencies' networks that used the software" [@gao-solarwinds-2022], and CISA's
ED 21-01 ordered agencies to "disconnect or power down" the product [@cisa-ed-21-01-2020]. CrowdStrike: a
single faulty, legitimate update took down 8.5 million machines in one day [@microsoft-crowdstrike-2024].
Forged signatures after a signature-scheme break would combine the SolarWinds trust abuse with the
CrowdStrike reach; that combination is Tephra's inference, not a documented event.

### Financial settlement

Hudson's scenario centres on settlement finality in Fedwire [@hudson-prosperity-at-risk-2023]. BIS
frames cyber incidents in the financial system as able to "threaten global stability"
[@bis-paper-158-2025], and Project Leap describes the quantum threat as "potentially exposing all
financial transactions and much of our existing stored financial data to attack"
[@bis-project-leap-2023].

### Public reaction

Heartbleed is the best-measured public response to a cryptographic-library failure. Pew found, about
three weeks after disclosure, that "39% of internet users have changed passwords or canceled
accounts; 6% think their personal information was swiped" [@pew-heartbleed-2014]. In Estonia the
public reaction was heavy demand on update services rather than abandonment of eID
[@ria-roca-eid-lessons-pdf-2018]. In the Netherlands the reaction was political, with a member of
parliament saying lives were put at risk [@enisa-black-tulip-2011].

## 7. Institutional response machinery

- **United States.** CISA is the National Coordinator for critical infrastructure, working through
  Sector Risk Management Agencies [@nsm-22-2024]. For PQC, OMB and the National Cyber Director lead
  federal coordination and SRMAs assist operators [@whitehouse-eo-pqc-2026]. CISA used an emergency
  directive for SolarWinds [@cisa-ed-21-01-2020].
- **European Union.** EU-CyCLONe, made up of Member States' cyber crisis management authorities with
  ENISA as secretariat, supports "the coordinated management of large-scale cybersecurity incidents
  and crises at operational level" [@enisa-eu-cyclone-2026].
- **Finance.** The G7 Cyber Expert Group (chaired by the US Treasury and the Bank of England) issued
  quantum recommendations in September 2024, and the Bank of Italy ran a G7 workshop that month toward
  a shared roadmap [@bis-paper-158-2025]. Europol convenes the Quantum Safe Financial Forum
  [@europol-qsff-2025].
- **National crisis practice.** Estonia's ROCA response ran through an inter-agency crisis team (RIA,
  the Police and Border Guard Board, ministries) with an early decision for transparent public
  communication [@ria-roca-eid-lessons-pdf-2018]. In DigiNotar, the Dutch government's GovCERT
  assessment directly changed browser vendors' trust decisions [@mozilla-diginotar-2011].
- **Exercises.** No public tabletop or crisis exercise on a quantum or cryptographic-failure scenario
  was verified in this session. The closest documented items are the 2024 G7 workshop and Europol's
  forum (see Gaps).

## 8. Readiness and timing beliefs, side by side

- Experts (Global Risk Institute 2024, via BIS): 27% expect a CRQC within 10 years, 50% within 15
  [@bis-paper-158-2025].
- Europol forum: "within the next 10 to 15 years" [@europol-qsff-2025].
- Capgemini early adopters: one in six expect Q-day within five years, about six in ten within a
  decade [@capgemini-pr-future-encrypted-2025].
- OMB (June 2026): "steady advancements in the quantum computing field may yield a CRQC in the coming
  decade" [@omb-m-26-15-2026].

These sit against migration-duration estimates of 5 to 15 years (section 4).

## 9. Where sources disagree

- **Number of enabling NCFs.** RAND: three critical enablers [@rand-ncf-quantum-2022]. CISA: four
  NCFs most important for migration [@cisa-insight-pqc-ci-2022]. Recorded as separate facts.
- **Breadth of harvest-now-decrypt-later.** Agencies describe bulk collection now as a broad risk
  [@oncd-pqc-report-2024; @whitehouse-eo-pqc-2026]; CISA and RAND judge it urgent for few stakeholders
  because long-secrecy data rarely transits networks [@cisa-insight-pqc-ci-2022; @rand-ncf-quantum-2022].
- **US deadlines.** 2035 under NSM-10 and M-23-02 versus 2030 and 2031 under the June 2026 order and
  M-26-15 [@whitehouse-nsm-10-2022; @omb-m-26-15-2026; @whitehouse-eo-pqc-2026]. EU and UK keep 2030
  and 2031 for priority use and 2035 for completion; a CEPS task force criticism of the EU dates was
  seen in search results but not opened.
- **Y2K cost.** USD 100bn (Commerce, 1999) versus USD 134bn plus 13bn (IDC, 2006)
  [@govexec-y2k-1999; @computerworld-y2k-2009].
- **Estonian card count.** About 800,000 affected cards versus 740,000 suspended certificates in the
  same RIA document [@ria-roca-eid-lessons-pdf-2018].
- **CrowdStrike insured loss.** Parametrix implies 10% to 20% of at least USD 5.4bn; CyberCube gives
  USD 400m to 1.5bn for the standalone cyber market [@cybersecuritydive-crowdstrike-losses-2024].
- **Regulation.** Europol's forum says no new legislation is needed [@europol-qsff-2025], while FINMA
  (vendor-reported) and the US executive branch have set binding dates for their own populations
  [@keyfactor-finma-2026; @whitehouse-eo-pqc-2026].

## Gaps and open questions

- **Search budget.** The session's shared web-search budget ran out partway through. Sources were then
  reached only through known URLs and publishers' own site navigation, so some requested items were not
  located.
- **Insurance views.** No Lloyd's systemic cyber scenario, cyber catastrophe model or insurer
  statement on quantum risk was opened. The Lloyd's systemic-risk page did not render its content.
- **Consultancy and think-tank estimates.** No RAND (beyond the NCF report), Brookings, Atlantic
  Council, Moody's (only a secondary citation), Deloitte (beyond bitcoin), McKinsey, BCG or KPMG
  economic estimate of a quantum or cryptographic-failure scenario was opened. Hudson is the only
  macroeconomic quantum-attack figure here.
- **Readiness surveys not reached.** IBM's Quantum Safe Readiness Index (IBM pages returned not found),
  Entrust/Ponemon, DigiCert and Utimaco (sites blocked automated access).
- **Crisis exercises.** No public tabletop on a quantum or cryptographic-failure scenario (Europol,
  FS-ISAC, think tanks) was verified.
- **NIS2 sector annex and CERT-EU role.** EUR-Lex blocked automated access; only the Commission's
  18-sector summary was used. CERT-EU's crisis role was not sourced.
- **NCCoE SP 1800-38 status.** Only draft volumes (latest listed 19 December 2023) were confirmed;
  whether final volumes exist as of 2026 is unverified (NCCoE site refused automated access).
- **FINMA Guidance 05/2026.** Known only from a vendor blog; FINMA's own text not opened.
- **Historical harvest-then-decrypt precedents.** Venona and the Crypto AG operation would show long
  lag between collection and exploitation, but NSA, FBI and press pages for them were not reachable.
- **GCHQ Tempora** reporting (The Guardian) could not be fetched; UK bulk capability rests on statute
  only.
- **Medical and financial secrecy beyond US federal floors.** State medical-record retention, UK NHS
  retention schedules and EU AML retention were not opened.
- **Heartbleed measured costs and patch curves.** Only a journalist's USD 500m analogy and Pew's
  public-response survey were opened; primary measurement papers (for example Durumeric et al. 2014)
  could not be downloaded here and may be covered by other topics.
- **SolarWinds cost and customer count** were not opened (SEC filings require a contact header).
- **Diplomatic cables and journalists' sources.** No primary source quantifying exposure of
  diplomatic traffic or journalist-source communications to a future decryption was found.
- **Deloitte bitcoin estimate date.** The page metadata says 2024-10-26, but the text appears older
  and its USD value rests on an unstated price date.
