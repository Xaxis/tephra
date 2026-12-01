# Quantum computing and post-quantum cryptography

Topic stem: `quantum`. Facts: `research/facts/quantum.json` (ids `q-`). Sources: `research/sources/quantum.json`. Status as of 1 December 2026.

This corpus covers the cryptographically relevant quantum computer (CRQC): how large it must be, how close hardware is, what experts and agencies expect, what is exposed already (harvest now, decrypt later), the standards and deadlines for post-quantum cryptography (PQC), how far migration has measurably gone, and the breaks and scares that hit PQC candidates on the way. It records outcomes and headline numbers only, never how any attack works.

## 1. What a CRQC breaks, and how the break travels

A CRQC running Shor's algorithm solves factoring and discrete logarithms. NIST's final transition report lists the affected families as RSA, ECDSA, EdDSA, DH, ECDH and MQV, and deprecates them after 2030 and disallows them after 2035 [@nist-ir-8547-2026]. Symmetric ciphers and hashes are only weakened, by a margin current key sizes absorb (section 6).

Assume an adversary holds a CRQC of the size in the March 2026 Google estimate: under 500,000 physical superconducting qubits, solving a 256-bit elliptic curve key in minutes [@babbush-ecc-cryptocurrency-whitepaper-2026]. The consequences split by function:

- **Confidentiality fails retroactively.** Key exchange in TLS, SSH, VPNs and messaging protects recorded traffic only if it was post-quantum when recorded. Everything captured under classical key exchange becomes readable, which is why agencies treat harvest-now-decrypt-later as a present threat (section 5) [@cisa-nsa-nist-quantum-readiness-2023; @bsi-pqc-joint-statement-press-2024].
- **Authenticity fails from that day forward.** Certificates, code and firmware signatures, roots of trust and blockchain transactions can be forged once the signing key's public half is known. Signatures therefore have to migrate before a CRQC exists, which is why Google moved authentication up its own plan [@google-pqc-timeline-2029-2026], and why the UK NCSC singles out long-lived trust anchors [@ncsc-next-steps-pqc-2023].
- **Speed changes who is exposed.** A fast-clock machine (superconducting or photonic) solving keys in minutes can attack transactions in flight, not only keys exposed for years; slow-clock machines (neutral atoms, ions) would take days per key [@babbush-ecc-cryptocurrency-whitepaper-2026; @cain-oratomic-10000-atoms-2026].
- **Order of failure.** Elliptic curves need fewer quantum resources than RSA of comparable classical strength [@roetteler-ecc-resource-estimates-2017], and lattice-based PQC is not threatened by any known practical quantum algorithm (section 9) [@cloudflare-pq-still-safe-2026].

Where the world stands against that scenario (section 8): about 73% of human HTTPS requests to Cloudflare use hybrid post-quantum key agreement [@cloudflare-pq-still-safe-2026], but only 12.8% to 15% of origin servers behind it [@cloudflare-auto-key-exchange-2026; @cloudflare-pq-visibility-2026], 0.26% of mail servers for the top million domains [@schaumann-smtp-pqc-2026], and none of the Web PKI: as of June 2026 the CA/Browser Forum Baseline Requirements did not yet allow ML-DSA in TLS certificates [@schaumann-pqc-certs-2026], and Chrome plans an MTC-only quantum-resistant root store from 2027 [@google-chrome-mtc-2026]. Confidentiality of browser traffic to large CDNs is largely protected; authentication almost everywhere, and confidentiality of server-to-server and email traffic, is not.

## 2. How big a quantum computer is needed: resource estimates

All numbers below are the papers' own headline estimates under the hardware assumptions they state. They are not comparable one to one: some count logical qubits (error-corrected), others physical qubits; some assume a planar superconducting grid, others photonic modules, cat qubits, quantum LDPC codes or neutral atoms. The common superconducting baseline is a physical error rate of 0.1% (1e-3), a 1 microsecond surface code cycle and a 10 microsecond reaction time.

### RSA-2048

| Year | Estimate | Qubits | Time | Source |
| --- | --- | --- | --- | --- |
| 2019 | Gidney and Ekera | 20 million (noisy) | 8 hours | [@gidney-ekera-rsa-20m-qubits-2019] |
| 2024 | Chevignard, Fouque, Schrottenloher | 1730 logical (about 40 runs of 2^36 Toffoli gates) | not given | [@chevignard-fouque-schrottenloher-rsa-qubits-2024] |
| 2025 | Gidney | under 1 million (897,864 before rounding) | under a week (4.96 days) | [@gidney-rsa-million-qubits-2025] |
| 2026 (Feb) | Iceberg Quantum, Pinnacle (QLDPC) | under 100,000 | not in abstract | [@webster-pinnacle-rsa-2026] |
| 2026 (Mar) | Oratomic and Caltech (neutral atoms) | as few as 10,000 atoms | one to two orders of magnitude longer than P-256 (days) | [@cain-oratomic-10000-atoms-2026] |
| 2026 (Sep) | Pinnacle, fixed degree-8 connectivity | about 120,000 | one month | [@webster-frozen-pinnacle-2026] |

The 2019 estimate of 20 million noisy qubits and 8 hours was cut by Gidney in May 2025 to under one million noisy qubits and under a week, under the same physical assumptions [@gidney-rsa-million-qubits-2025]. Gidney wrote that without changing those assumptions he saw "no way" to cut the qubit count by another order of magnitude, and that he agreed with NIST's draft 2030/2035 deprecation dates "because I prefer security to not be contingent on progress being slow" [@gidney-rsa-million-qubits-2025]. Within nine months, papers that did change the assumptions reported lower counts: Iceberg Quantum's Pinnacle architecture claimed under 100,000 physical qubits using quantum LDPC codes [@webster-pinnacle-rsa-2026], and a neutral-atom design claimed cryptographically relevant Shor runs with as few as 10,000 atoms [@cain-oratomic-10000-atoms-2026]. These lower figures are contested: Google's March 2026 whitepaper says Pinnacle "relies on even more challenging degree-ten, non-planar connectivity" and "would require nearly a month of runtime" [@babbush-ecc-cryptocurrency-whitepaper-2026], and press coverage stressed that Pinnacle is validated by simulation, not hardware [@tqi-three-papers-qday-2026]. In September 2026 the Pinnacle authors published a fixed-connectivity variant needing about 120,000 physical qubits and one month [@webster-frozen-pinnacle-2026].

### 256-bit elliptic curves (P-256, secp256k1, Curve25519)

Elliptic curve keys need fewer quantum resources than RSA keys of comparable classical strength. Roetteler et al. (2017) put P-256 at 2330 logical qubits and about 1.26 x 10^11 Toffoli gates, against 6146 logical qubits for RSA-3072, and concluded that "ECC is an easier target than RSA" [@roetteler-ecc-resource-estimates-2017].

| Year | Estimate | Logical qubits | Physical qubits and time | Source |
| --- | --- | --- | --- | --- |
| 2017 | Roetteler et al. (P-256) | 2330 | not given | [@roetteler-ecc-resource-estimates-2017] |
| 2020 | Haner et al. (256-bit) | 2124 | not given | [@haner-ecc-improved-circuits-2020] |
| 2022 | Webber et al. (Bitcoin, secp256k1) | not given | 317 million for 1 hour; 13 million for 1 day | [@webber-bitcoin-hardware-specs-2022] |
| 2023 | Gouzien et al. (cat qubits) | not given | 126,133 cat qubits, 9 hours | [@gouzien-cat-qubit-ecdlp-2023] |
| 2023 | Litinski (photonic active volume) | 50 million Toffoli gates per key | one key per 10 minutes with 6000 modules of 1152 qubits; 38 hours per key on a 2D-local device | [@litinski-ecc-50m-toffoli-2023] |
| 2025 | Gu et al. (P-256, 2D lattice) | about 4300 | not given | [@gu-ecc-2d-lattice-2025] |
| 2026 (Feb) | Chevignard, Fouque, Schrottenloher | 1193 (22 runs, 2^38.98 Toffoli each) | not given | [@chevignard-fouque-schrottenloher-ecdlp-qubits-2026] |
| 2026 (Mar) | Google Quantum AI et al. (secp256k1) | under 1200 (under 90M Toffoli) or under 1450 (under 70M Toffoli) | under 500,000, 18 to 23 minutes; about 9 minutes from a precomputed state | [@babbush-ecc-cryptocurrency-whitepaper-2026] |
| 2026 (Mar) | Oratomic and Caltech (P-256, neutral atoms) | not given | 26,000 atoms, a few days | [@cain-oratomic-10000-atoms-2026] |
| 2026 (Jun) | Khajeian (distributed) | 856 to 1154 per node | not given | [@khajeian-distributed-ecdlp-2026] |

The March 2026 Google Quantum AI whitepaper (with the Ethereum Foundation and Stanford) is the most consequential update. It estimates that 256-bit ECDLP can run "with either <1200 logical qubits and <90 million Toffoli gates or <1450 logical qubits and <70 million Toffoli gates", executable "in minutes using fewer than half a million physical qubits" on a planar superconducting machine at 1e-3 error [@babbush-ecc-cryptocurrency-whitepaper-2026]. Google called this "an approximately 20-fold reduction" in physical qubits [@google-research-ecc-disclosure-blog-2026]. Its consequence for Bitcoin is that a first fast-clock CRQC could attack transactions while they wait in the mempool, not only long-exposed keys: from a precomputed state it might take about 9 minutes against a 10 minute average block time, giving an idealised on-spend success probability of "slightly less than 41%" [@babbush-ecc-cryptocurrency-whitepaper-2026]. A little over 1.7 million BTC (nearly 9% of supply) sit in P2PK scripts with exposed public keys, and dormant vulnerable holdings may reach 2.3 million BTC [@babbush-ecc-cryptocurrency-whitepaper-2026].

The paper is also a dissemination precedent. Google withheld the circuits, published a zero-knowledge proof of the resource counts, and said "we engaged with the U.S. government" before publishing [@babbush-ecc-cryptocurrency-whitepaper-2026; @google-research-ecc-disclosure-blog-2026]. Bloomberg covered it "within hours" [@tqi-three-papers-qday-2026]. A co-author's personal view that there is "at least a 10% chance" of a secp256k1 key being recovered by 2032 was reported by one outlet as a Google estimate [@pcgamer-google-qday-2032-2026]; it is one person's opinion.

None of the opened estimates names Curve25519 or Ed25519 specifically. They are stated for 256-bit prime-field curves in general (Roetteler, Haner, CFS 2026, Khajeian), for P-256 (Roetteler, Gu, Oratomic) or for secp256k1 "and similar elliptic curves" (Google) [@babbush-ecc-cryptocurrency-whitepaper-2026]. Applying these figures to Curve25519 is an inference, not a sourced estimate.


## 3. Hardware: where the machines are (as of November 2026)

No opened source reports a quantum computer breaking a cryptographic key of real-world size, and Google's own Willow paper says orders of magnitude remain before practical computation [@google-willow-nature-2024]. The relevant progress is in error correction: logical qubits whose error rate falls as more physical qubits are added. Vendor plans below are recorded as estimates, not achievements.

**Google.** Willow (December 2024) has 105 physical qubits [@google-willow-blog-2024]. Its surface-code memory was below threshold: logical error per cycle fell by a factor of 2.14 each time code distance rose by two, and the distance-7 logical qubit (101 physical qubits) reached 0.143% error per cycle and outlived its best physical qubit by a factor of 2.4 [@google-willow-nature-2024]. In October 2025 Google reported a 13,000-fold speedup for its Quantum Echoes algorithm on Willow, and named a long-lived logical qubit as its next milestone [@google-quantum-echoes-2025]. In March 2026 it started a neutral-atom program and said it is "increasingly confident" that commercially relevant superconducting machines arrive by the end of this decade [@google-neutral-atoms-2026].

**IBM.** IBM's June 2025 roadmap plans Starling by 2029 in Poughkeepsie: 200 logical qubits running 100 million operations; its successor Blue Jay targets 2,000 logical qubits and 1 billion operations [@ibm-starling-roadmap-2025]. In November 2025 IBM showed Loon (fault-tolerance hardware elements), Nighthawk (120 qubits, 218 tunable couplers) and real-time qLDPC decoding in under 480 nanoseconds [@ibm-loon-nighthawk-2025]. In November 2026 it reaffirmed Starling for 2029, said the community reached verifiable quantum advantage in 2026 on non-cryptographic problems, and reported Loon median gate error near 0.3% against a Starling target in the low 0.01% range [@ibm-qdc-2026; @ibm-path-to-starling-2026]. Two Nighthawk processors were linked by meter-scale couplers in October 2026 [@ibm-l-couplers-2026]. No opened IBM source gives a year for Blue Jay.

**Quantinuum.** Helios (November 2025) has 98 trapped-ion qubits with 99.921% two-qubit fidelity, and Quantinuum reports 48 error-corrected logical qubits beating physical performance [@quantinuum-helios-launch-2025; @ransford-helios-arxiv-2025]. In October 2026 it reported 99.9995% logical fidelity, a factor-12 error suppression per distance step, and expects Apollo, a universal fault-tolerant machine, by 2029 [@quantinuum-qec-record-2026]. A 2026 Microsoft and Quantinuum study reported 11-fold to 800-fold error reduction with up to 12 logical qubits [@tqi-microsoft-quantinuum-qec-2026].

**Microsoft.** Majorana 1 (February 2025) was announced with eight topological qubits on a chip designed to scale to a million, and a promise of industrial-scale machines "in years, not decades" [@microsoft-majorana1-2025]. Its companion Nature paper says the measurements do not by themselves establish that the states are topological [@microsoft-nature-parity-2025]. Physicists at the March 2025 APS summit were mostly unconvinced, and one critic called the claims a "fairytale"; Microsoft stood by its results [@sciencenews-majorana-skeptics-2025; @register-majorana-2025]. Its timeline claims are contested.

**Others.** IonQ targets 2 million physical and 80,000 logical qubits by 2030; its June 2025 blog gave 40,000 to 80,000 logical qubits [@ionq-roadmap-2026; @ionq-accelerated-roadmap-2025]. PsiQuantum raised a $1 billion series E in September 2025 (reported valuation $7 billion) for sites in Brisbane and Chicago, after almost A$1 billion of Australian and Queensland commitments [@optics-psiquantum-series-e-2025; @pm-australia-psiquantum-2024]. Caltech built a 6,100-atom array with about 13 seconds of coherence in 2025 [@caltech-6100-qubit-array-2025], and Google says neutral-atom arrays reached about ten thousand qubits by March 2026 [@google-neutral-atoms-2026]. The 2026 neutral-atom Shor estimate (10,000 to 26,000 atoms) is the same order as these array sizes, but those arrays are not error-corrected computers [@cain-oratomic-10000-atoms-2026].

**Gap between estimates and hardware.** The best 2026 estimates ask for about 1,200 to 1,450 logical qubits for 256-bit ECC [@babbush-ecc-cryptocurrency-whitepaper-2026]. Announced roadmaps target 200 logical qubits (IBM, 2029), 2,000 logical qubits (IBM Blue Jay, year not given) and 80,000 logical qubits (IonQ, 2030) [@ibm-starling-roadmap-2025; @ionq-roadmap-2026]. Logical qubit counts from different vendors are not defined the same way, and none of these roadmap claims is independently verified.


## 4. When: expert surveys, Mosca's inequality and agency estimates

**Mosca's inequality.** If the time data must stay secret (x) plus the time to migrate (y) exceeds the time until a CRQC exists (z), data encrypted today is already exposed. GRI's 2025 report states it as: if "the quantum threat time is less than the combined duration of the shelf-life and migration times, organizations may fail to shield their assets" [@gri-quantum-threat-timeline-2025]. Mosca's own 2015 estimate was "a 1/2 chance of breaking RSA-2048 by 2031" [@mosca-will-we-be-ready-2015].

**Global Risk Institute / evolutionQ Quantum Threat Timeline.** The survey defines a CRQC as a machine that factors RSA-2048 in under 24 hours [@gri-quantum-threat-timeline-2025]. Probabilities are averages of expert likelihood bins, given as a range from a "pessimistic" (lower-bin) to an "optimistic" (upper-bin) reading.

| Edition (published) | Experts | Within 5 years | Within 10 years | Within 15 years | Within 20 years |
| --- | --- | --- | --- | --- | --- |
| 2023 (as restated in 2024) | not opened | about 11% (optimistic) | about 31% (optimistic) | | |
| 2024 (Dec 2024) | 32 | about 14% (optimistic) | 19% to 34% | | |
| 2025 (Mar 2026) | 26 | about 15% (optimistic) | 28% to 49% | 51% to 70% | about 69% (pessimistic) |

Sources: [@gri-quantum-threat-timeline-2024; @gri-quantum-threat-timeline-2025]. In the 2025 edition, 22 of 26 experts (85%) rated a CRQC within 30 years "likely" or better, and half (13 of 26) gave at least 1% within 5 years [@gri-quantum-threat-timeline-2025]. The 10-year optimistic figure rose from 31% (2023) to 34% (2024) to 49% (2025 edition).

**Agencies and vendors.** Germany's BSI estimates, "as of the year 2025", that CRQCs are "likely to be available within 15 years", expects one "by the year 2040", and says qLDPC demonstrators could bring this down to "about 10 years" [@bsi-quantum-computer-status-2025]. Its previous version said 16 years [@bsi-pqc-forum-status-2025]. Google set a 2029 deadline for its own migration in March 2026, citing progress in hardware, error correction and factoring estimates [@google-pqc-timeline-2029-2026]. One scenario paper places a full 256-bit secp256k1 break "within a 2027--2033 window" under its stated assumptions [@dallaire-demers-ecdlp-challenges-2025].


## 5. Harvest now, decrypt later

Encrypted traffic recorded today can be decrypted once a CRQC exists, so confidentiality is already exposed for data with long secrecy lifetimes. Signatures are different: they cannot be forged until a CRQC exists, so they need to migrate before that day, whereas encryption needed to be post-quantum before the data was recorded.

- **US.** CISA, NSA and NIST warned in August 2023 that threat actors could be targeting data with long secrecy lifetimes in "catch now, break later or harvest now, decrypt later" operations, and put high-impact systems, industrial control systems and long-term confidentiality first [@cisa-nsa-nist-quantum-readiness-2023]. NIST IR 8547 (final) says systems protecting long-term confidentiality warrant the earliest transitions [@nist-ir-8547-2026].
- **UK.** NCSC says HNDL is likely worthwhile only for very high-value data because of storage cost, but is a relevant threat now for long-lived data; long-lived trust-anchor signing keys also need early attention [@ncsc-next-steps-pqc-2023].
- **EU and member states.** ENISA (2021) said data needing confidentiality for more than 10 years needs action now and that threat actors record and select traffic to store [@enisa-pqc-mitigation-2021]. ANSSI (2022) flagged the risk for classified information [@anssi-pqc-position-2022]. Eighteen member states said in November 2024 that the most sensitive uses must be protected "as soon as possible, latest by the end of 2030", naming sensitive personal data and commercial secrets [@eu-pqc-joint-statement-2024; @bsi-pqc-joint-statement-press-2024]. BSI calls store-now-decrypt-later the most imminent quantum threat [@bsi-pqc-joint-statement-press-2024].
- **Finance.** Europol's Quantum Safe Financial Forum warned in February 2025 that criminals may already be storing data [@reuters-europol-qsff-2025]. A Federal Reserve Board staff paper (September 2025) notes that migrating a ledger to PQC does not protect the privacy of transactions already recorded [@fed-hndl-distributed-ledger-2025].
- **Industry.** Google said in 2026 that store-now-decrypt-later collection is likely already happening [@google-quantum-era-call-2026] and prioritises signature migration because signatures must be safe before a CRQC [@google-pqc-timeline-2029-2026].

Data with long secrecy lifetimes named by these sources: classified information, sensitive personal data, commercial secrets, long-term confidential records of high-value systems, and the transaction history of public ledgers.

## 6. Symmetric ciphers and hashes (Grover)

Grover's algorithm gives at most a square-root speedup on key search, and NIST notes it parallelises poorly [@nist-pqc-faq]. The official positions differ in conservatism:

- **NIST.** "AES 128 will remain secure for decades to come" and AES-192 and AES-256 "will still be safe for a very long time" [@nist-pqc-faq]. IR 8547 (final, October 2026) says symmetric primitives with at least 128 bits of classical security meet PQC Category 1, Category 1 is defined by AES-128 key search, and NIST does not expect to move off AES, SHA-2 or SHA-3; 112-bit symmetric security is disallowed in 2030 [@nist-ir-8547-2026].
- **UK NCSC.** AES with at least 128-bit keys can continue to be used; SHA-256 is not significantly affected [@ncsc-next-steps-pqc-2023].
- **ANSSI (2022).** More conservative: prefer AES-256 and 384-bit hash outputs [@anssi-pqc-position-2022].
- **NSA CNSA 2.0.** For national security systems, only AES-256, SHA-384/512, ML-KEM-1024, ML-DSA-87, LMS and XMSS [@ietf-cnsa2-tls-profile-2026; @nsa-cnsa-2-faq-2024]. NSA's own Grover rationale could not be opened (see gaps).

Across these sources the quantum break is in public-key cryptography; symmetric encryption and hashing lose margin that 256-bit keys (and, for NIST and NCSC, 128-bit keys) absorb.

## 7. Standards and policy deadlines

### NIST standards

| Item | Status (as of November 2026) | Source |
| --- | --- | --- |
| FIPS 203 (ML-KEM), FIPS 204 (ML-DSA), FIPS 205 (SLH-DSA) | Approved 13 August 2024, after an eight-year process that assessed 82 submissions from 25 countries | [@nist-pqc-fips-release-2024; @nist-pqc-news-2026] |
| FIPS 206 (FN-DSA, from FALCON) | Still "in development" on NIST's page updated 27 October 2026; in September 2025 the draft was described as written and awaiting approval | [@nist-pqc-standardization-page-2026; @perlner-fips-206-status-2025] |
| HQC (backup KEM) | Selected 11 March 2025, draft planned in about a year and final in 2027; still under development in October 2026, no draft published | [@nist-hqc-selection-2025; @nist-ir-8547-2026] |
| Additional signatures on-ramp | 50 submissions, 40 in round 1 (2023), 14 in round 2 (October 2024), 9 in round 3 (May 2026: FAEST, HAWK, MAYO, MQOM, QR-UOV, SDitH, SNOVA, SQIsign, UOV) | [@nist-ir-8610-2026] |
| SP 800-227 (KEM recommendations) | Final, September 2025 | [@nist-sp-800-227-2025] |
| SP 800-230 (extra SLH-DSA parameter sets) | Draft, April 2026, limited to 2^24 signatures per key | [@nist-sp-800-230-ipd-2026] |
| NIST IR 8547 (transition) | Draft 12 November 2024; final 27 October 2026 | [@nist-pqc-news-2026; @nist-ir-8547-2026] |

NIST IR 8547 (final) deprecates quantum-vulnerable public-key algorithms (RSA, ECDSA, EdDSA, DH, ECDH, MQV) after 2030 and disallows them after 2035 [@nist-ir-8547-2026]. The final text applies the 2030 deprecation to every strength; the November 2024 draft had deprecated only 112-bit strengths such as RSA-2048 in 2030 and let 128-bit-and-up strengths such as P-256 run to 2035 [@nist-ir-8547-ipd-2024; @nist-ir-8547-2026]. NIST notes that previous cryptographic transitions took 10 to 20 years [@nist-ir-8547-2026], and says it has no plans to select more KEMs beyond ML-KEM and HQC [@nist-ir-8547-2026].

### United States

| Date | Instrument | What it sets | Source |
| --- | --- | --- | --- |
| 4 May 2022 | NSM-10 | Goal of mitigating as much quantum risk as feasible by 2035 | [@whitehouse-nsm-10-2022] |
| Sep 2022 (FAQ updated Dec 2024) | NSA CNSA 2.0 | New NSS acquisitions compliant from 1 Jan 2027; non-compliant equipment phased out by 31 Dec 2030; mandatory by 31 Dec 2031; all NSS quantum-resistant by 2035. Software/firmware signing and traditional networking exclusive by 2030, browsers, servers and cloud exclusive by 2033 | [@nsa-cnsa-2-faq-2024; @fedscoop-cnsa-2-2022; @fcw-cnsa-2-2022] |
| 18 Nov 2022 | OMB M-23-02 | Annual inventories of quantum-vulnerable systems, first by 4 May 2023, until 2035 | [@omb-m-23-02-2022] |
| 21 Dec 2022 | Quantum Computing Cybersecurity Preparedness Act (P.L. 117-260) | OMB migration guidance within 1 year of NIST standards | [@congress-qccpa-2022] |
| Jul 2024 | ONCD report | About $7.1 billion (2024 dollars) to migrate prioritized non-NSS federal systems, 2025 to 2035 | [@oncd-pqc-report-2024] |
| 16 Jan 2025 | EO 14144 | CISA PQC product-category list; solicitations to require PQC within 90 days of listing; PQC or hybrid key establishment as soon as practicable | [@whitehouse-eo-14144-2025] |
| 6 Jun 2025 | EO 14306 | Reset the product list deadline to 1 Dec 2025; TLS 1.3 or successor by 2 Jan 2030 | [@whitehouse-eo-14306-2025] |
| 23 Jan 2026 | CISA product categories | Published late; four categories with widely available PQC (cloud, collaboration, web software, endpoint security) | [@cisa-pqc-product-categories-2026] |
| 22 Jun 2026 | EO 14412 | High value assets and high impact systems: PQC key establishment by 31 Dec 2030, PQC signatures by 31 Dec 2031; FAR rule for contractors by 31 Dec 2030; NIST pilot by end 2027; CBOM minimum elements in 270 days | [@whitehouse-eo-14412-2026] |
| 24 Jun 2026 | OMB M-26-15 | Agency plans within 120 days; phases to 2030 (key establishment), 2031 (signatures), 2035 (everything); systems that cannot support PQC to be replaced | [@omb-m-26-15-2026] |

NSA will not require hybrid classical-plus-PQC products for national security systems and excludes SLH-DSA from CNSA 2.0 in favour of stateful LMS and XMSS for firmware signing [@nsa-cnsa-2-faq-2024]. The CNSA 2.0 category dates for software signing, networking and browsers come from press reports of the 2022 advisory because the advisory itself could not be opened [@fedscoop-cnsa-2-2022; @fcw-cnsa-2-2022].

### Europe

The European Commission's Recommendation (EU) 2024/1101 of 11 April 2024 started a coordinated roadmap [@eu-recommendation-2024-1101]. The Coordinated Implementation Roadmap adopted in June 2025 asks Member States to start by the end of 2026, to move high-risk use cases by the end of 2030, and to move as many systems as feasible by 2035; quantum-vulnerable mechanisms shall not be used stand-alone after 2030 (high risk) and 2035 (medium risk) [@eu-nis-cg-pqc-roadmap-2025; @ec-pqc-policy-page-2026]. Its April 2026 FAQ says there is no clear guidance on whether hybrids are a long- or short-term strategy [@eu-nis-cg-pqc-roadmap-faq-2026]. A Commission Quantum Act proposal including faster PQC deployment followed in November 2026 [@ec-pqc-policy-page-2026]. Agencies of 18 states (November 2024) and then 21 states (June 2025) signed joint statements that strongly recommend hybrids and set end-2030 for the most sensitive uses [@eu-pqc-joint-statement-2024; @eu-joint-statement-pqc-2025]. Germany's federal guideline of 11 September 2026 requires high-risk uses to be quantum-safe by end-2030 and medium-risk by end-2035 [@bsi-bmi-bmds-pqc-guideline-2026]. France's ANSSI said hybridation "will be mandatory for phases 1 and 2" of its transition and expected the first hybrid PQC product visas around 2024 to 2025 [@anssi-pqc-position-2022; @anssi-pqc-followup-2023].

### Other countries and finance

- **UK NCSC (March 2025):** discovery and plan by 2028, highest-priority migration by 2031, all systems by 2035; NCSC judges 10 years sufficient for standards, products and uptake [@ncsc-uk-pqc-timelines-2025].
- **Canada (June 2025):** department plans by April 2026, high-priority systems by end-2031, the rest by end-2035 [@cccs-pqc-roadmap-2025].
- **China:** ICCS launched its own next-generation call (NGCC) on 5 February 2025; 84 public-key and 35 hash proposals entered round 1, which is expected to finish by June 2027 [@iccs-ngcc-launch-2025; @iccs-ngcc-notices-2026].
- **South Korea:** KpqC selected four algorithms (AIMer, HAETAE, NTRU+, SMAUG-T), final specifications 30 January 2026 [@kpqc-algorithms-2026].
- **Japan:** an FSA study group recommends PQC be usable in banks' high-priority systems by around the mid-2030s [@jfsa-pqc-study-report-2024]. No whole-of-government Japanese target was found.
- **Singapore:** MAS advisory on quantum risk for financial institutions, 20 February 2024 [@mas-quantum-advisory-2024].
- **Finance-wide:** the G7 Cyber Expert Group (January 2026) notes 2035 as the common target and suggests the most critical financial systems in 2030 to 2032 [@g7-ceg-pqc-roadmap-2026; @treasury-g7-ceg-quantum-2024]; the BIS published a quantum-readiness roadmap on 7 July 2025 [@bis-paper-158-2025].
- **Australia** (ASD's reported plan to cease traditional asymmetric cryptography by 2030) and **India** could not be sourced (see gaps).

The resulting picture: 2030 to 2031 for the most sensitive systems (US, EU, Germany, Canada, UK highest priority, CNSA 2.0) and 2035 for everything (NSM-10, NIST IR 8547, EU, UK, Canada, G7). Vendors set themselves earlier dates: Google, Google Cloud and Cloudflare 2029; Microsoft 2033 [@google-pqc-timeline-2029-2026; @cloudflare-pq-roadmap-2026; @microsoft-quantum-safe-program-2025].

## 8. Migration status, measured

Key agreement (protecting confidentiality against harvest-now-decrypt-later) has moved fast because a few browsers, operating systems and CDNs control most of it. Authentication (signatures and certificates) has barely started on the public web. Server-side support and non-web protocols lag far behind clients. Cloudflare enabled hybrid X25519+Kyber for all websites and APIs it serves in October 2022, so on its network client support was the limiting factor [@cloudflare-pq-ga-2023].

### Share of human HTTPS traffic to Cloudflare using post-quantum key agreement

| Date | Share | Source |
| --- | --- | --- |
| Start of 2024 | under 3% | [@cloudflare-radar-origin-pq-2026] |
| Early March 2024 | nearly 2% (Chrome's 10% experiment) | [@cloudflare-pq-state-2024] |
| May 2024 (after Chrome 124) | about 12% | [@cloudflare-radar-yir-2024] |
| End of November 2024 | 13% | [@cloudflare-radar-yir-2024] |
| Start of 2025 | 29% | [@cloudflare-radar-yir-2025] |
| March 2025 | over 35% | [@cloudflare-zero-trust-pq-2025] |
| Last week of October 2025 | majority | [@cloudflare-pq-state-2025] |
| Early December 2025 | 52% | [@cloudflare-radar-yir-2025] |
| February 2026 | well over 60% | [@cloudflare-pq-sase-2026] |
| April 2026 | over 65% | [@cloudflare-pq-roadmap-2026] |
| June 2026 | over two-thirds | [@cloudflare-pq-eo-2026] |
| Late September 2026 | about 70% | [@cloudflare-pq-visibility-2026] |
| 1 December 2026 | 73% | [@cloudflare-pq-still-safe-2026] |

Each step tracks a client default: Chrome 124 (April 2024), Chrome on Android and Firefox (late 2024), Chrome 131's switch to standardized ML-KEM, and Apple's OS 26 releases (September 2025), after which PQ support in iOS requests rose from just under 2% to 11% in four days and past 25% by December 2025 [@cloudflare-radar-yir-2024; @cloudflare-pq-state-2025; @cloudflare-radar-yir-2025].

### Servers and other protocols

- **Origins behind Cloudflare** supported PQ key agreement at 0.5% in 2023, 3.7% in October 2025, about 10% in February 2026 and 12.8% in September 2026; about 15% of origin connections actually used hybrid ML-KEM in late September 2026, against about 70% on the browser side [@cloudflare-pq-state-2025; @cloudflare-radar-origin-pq-2026; @cloudflare-auto-key-exchange-2026; @cloudflare-pq-visibility-2026]. The 12.8% and 15% figures measure different things (support versus use).
- **Top sites.** Independent scans of the Tranco list found about 28% of the top 100,000 supporting PQ key exchange in March 2025 and 49.16% of the responsive top 1 million (489,492 of 995,782) on 1 September 2026; 99.99% of PQ-capable sites offer X25519MLKEM768 [@schaumann-pqc-use-2025-03; @schaumann-pqc-use-2026-09].
- **CDNs.** Amazon CloudFront added PQ key agreement by default in September 2025; Akamai offered it opt-in from August 2025 [@schaumann-pqc-use-2025-09].
- **Email.** Only 0.26% of mail servers for the top 1 million domains (965 of 367,190) supported X25519MLKEM768 for SMTP STARTTLS in January 2026, although those servers handle about 14% of the domains, almost all via Google [@schaumann-smtp-pqc-2026].
- **SSH** was first: OpenSSH 9.0 made sntrup761x25519 the default on 8 April 2022, 9.9 added mlkem768x25519-sha256, 10.0 made it the default on 9 April 2025, 10.1 warns when a connection is not post-quantum, and 10.6 (October 2026) enabled a hybrid ML-DSA signature [@openssh-release-notes; @openssh-pq-page]. No measurement of PQ SSH share was opened.

### Defaults in clients and libraries

| Component | Milestone | Date | Source |
| --- | --- | --- | --- |
| Chrome 116 | X25519Kyber768 available | Aug 2023 | [@google-chrome-kyber-2023] |
| Chrome 124 | X25519Kyber768 default on desktop | 17 Apr 2024 | [@chromestatus-x25519kyber768; @cloudflare-radar-yir-2024] |
| Chrome 131 | switch to X25519MLKEM768 | Nov 2024 | [@google-chrome-mlkem-2024] |
| Firefox 132 | mlkem768x25519 default on desktop | 29 Oct 2024 | [@mozilla-firefox-132-release-notes] |
| Apple iOS/macOS 26 | X25519MLKEM768 advertised by default in TLS 1.3 | Sep 2025 | [@apple-quantum-secure-tls-2026] |
| OpenSSL 3.5 (LTS to 2030) | ML-KEM, ML-DSA, SLH-DSA; X25519MLKEM768 in default keyshares | 8 Apr 2025 | [@openssl-3-5-release-2025; @openssl-news-3-5] |
| Go 1.23 / 1.24 | Kyber draft default / X25519MLKEM768 default | Aug 2024 / Feb 2025 | [@go-1-23-release-notes; @go-1-24-release-notes] |
| Go 1.27 | ML-DSA in TLS 1.3 and X.509 | Aug 2026 | [@go-1-27-release-notes] |
| JDK 24 / JDK 27 | ML-KEM and ML-DSA APIs / hybrid PQ TLS default | Mar 2025 / Sep 2026 | [@openjdk-jdk-24; @openjdk-jep-527] |
| Windows, .NET 10 | ML-KEM and ML-DSA generally available | Nov 2025 | [@microsoft-pqc-apis-ga-2025] |
| IETF | RFC 10024 standardizes hybrid ML-KEM groups for TLS 1.3 | Aug 2026 | [@ietf-rfc-10024] |

Chrome measured about a 4% handshake slowdown from PQ key agreement, and set a 10% budget for PQ authentication that plain ML-DSA certificate chains exceed [@cloudflare-pq-state-2025]. Apple warns that OS 26 devices may fail to reach legacy servers that cannot read the larger ClientHello [@apple-quantum-secure-tls-2026].

### Messaging

Signal added PQXDH on 19 September 2023 and SPQR (a post-quantum ratchet, the "Triple Ratchet") on 2 October 2025 [@signal-pqxdh-2023; @signal-spqr-2025]. Apple announced iMessage PQ3 on 21 February 2024 with iOS 17.4 [@apple-imessage-pq3-2024]. As of February 2026 WhatsApp's PQ work was still in progress and Android's default E2EE messaging had not been upgraded [@feistyduck-newsletter-134-2026]. Meta reported in April 2026 that it is deploying post-quantum encryption across its internal infrastructure in a multi-year process [@meta-pqc-migration-2026].

### Cloud and platform vendors

AWS KMS made ML-DSA generally available on 13 June 2025 and supports ML-KEM keys; CloudFront, IAM, KMS and S3 endpoints offer hybrid ML-KEM [@aws-kms-mldsa-2025; @aws-kms-pq-keys-docs; @aws-pqc-overview-2026]. Google Cloud KMS previewed ML-DSA and SLH-DSA in February 2025 and had ML-KEM, ML-DSA and SLH-DSA generally available by August 2026 [@google-cloud-kms-qs-signatures-2025; @google-cloud-pqc-roadmap-2026]. Vendor completion targets: Google 2029, Google Cloud 2029, Cloudflare 2029 (including authentication), Microsoft 2033 with early adoption by 2029 [@google-pqc-timeline-2029-2026; @google-cloud-pqc-roadmap-2026; @cloudflare-pq-roadmap-2026; @microsoft-quantum-safe-program-2025].

### Web PKI

As of June 2026 the CA/Browser Forum Baseline Requirements did not allow ML-DSA in Web PKI TLS certificates [@schaumann-pqc-certs-2026]. Chrome has no near-term plan to put PQ X.509 certificates in its root store and is pursuing Merkle Tree Certificates (MTCs): it plans to bootstrap public MTCs in Q1 2027 and open an MTC-only Quantum-resistant Root Store to more CAs in Q3 2027 [@google-chrome-mtc-2026]. The Cloudflare and Chrome MTC experiment served MTCs to 50% of Chrome Beta 146 and ended in August 2026, with landmark MTCs 9% faster at the median than classical chains [@cloudflare-pq-ca-mtc-2026]. Let's Encrypt plans MTC production in 2027, funded by a Sovereign Tech Agency contract worth over 1 million euros [@letsencrypt-pq-certs-2026; @letsencrypt-sta-pq-funding-2026]. Cloudflare shipped ML-DSA authentication to origins in July 2026 [@cloudflare-pq-auth-origins-2026].

### Enterprise readiness

ISACA's April 2025 poll of more than 2,600 professionals found 5% of organisations had a defined quantum strategy, 55% had taken no steps, 62% worried quantum computing will break today's internet encryption, and 44% had never heard of the NIST PQC standards [@isaca-quantum-pulse-poll-2025].

## 9. PQC breaks, scares and fallbacks

**Most candidates did not survive.** NIST received 82 submissions in 2017 and accepted 69 into round 1 [@nist-ir-8413-third-round-2022]. By November 2023, Bernstein counted 48% of the 69 as broken (smallest parameters easier than AES-128), including 36% of those NIST advanced to round 2 [@bernstein-qrcsp-microblog-2023; @bernstein-qrcsp-2023].

**Late-stage classical breaks.** Rainbow, a round-3 signature finalist, fell in February 2022 to an attack recovering SL1 keys in about 53 hours on a laptop; NIST did not select it [@beullens-rainbow-2022; @nist-ir-8413-third-round-2022]. SIKE advanced to NIST's fourth round in July 2022 and was broken weeks later (posted 30 July 2022). The current revision of that paper breaks SIKEp434 in about ten minutes on a single core, and the SIKE team now says SIKE and SIDH "are insecure and should not be used" [@castryck-decru-sidh-2022; @sike-team-statement]. Both breaks were classical: a CRQC was not needed. Of the four KEMs studied in NIST's fourth round (BIKE, Classic McEliece, HQC, SIKE), only HQC was selected [@nist-ir-8545-2025].

**The Chen scare (April 2024).** On 10 April 2024 Yilei Chen posted a claimed polynomial-time quantum algorithm for LWE, the problem family under ML-KEM and ML-DSA [@chen-quantum-lattice-2024; @schneier-lattice-quantum-2024]. Commentators warned that, if improved, it "could render obsolete an entire generation" of lattice schemes [@green-chen-algorithm-2024]. On 18 April, eight days after posting, Chen acknowledged a bug found independently by Hongxun Wu and Thomas Vidick; the main claim "does not hold" [@chen-quantum-lattice-2024; @schneier-lattice-quantum-2024]. A separate note pointing to an error was submitted on 16 April [@shmueli-chen-error-2024]. Schneier's conclusion was that NIST "should not delay anything" [@schneier-lattice-quantum-2024]. The episode is the template of a fast-falsified claim: preprint, community review within days, retraction, no standards change.

**Implementation flaws in ML-KEM and ML-DSA.** These are not breaks of the designs. KyberSlash showed secret-dependent division timings in several Kyber implementations, including the reference code, with keys recovered "within minutes" or "a few hours" on embedded test platforms [@bernstein-kyberslash-2024]. The reference code was patched on 1 and 30 December 2023 and Signal patched downstream on 5 January 2024, but the tracker still listed unpatched libraries on 22 August 2025 [@kyberslash-libraries-2025]. A separate compiler-introduced leak (CVE-2024-37880) could recover an ML-KEM-512 key "in minutes" [@nvd-cve-2024-37880]. Power-analysis attacks with physical access have extracted ML-DSA keys from a hardware root of trust with 10,000 traces [@karabulut-caliptra-mldsa-cpa-2025] and, in a September 2026 preprint, from 4 traces on an unprotected ML-DSA-87 implementation and 90 on a masked one [@zhao-mldsa-horizontal-fusion-2026].

**Why hybrids, and what if a PQC standard falls.** Hybrid key exchange such as X25519MLKEM768 aims for a shared secret that "remains secure as long as one of the component key exchange mechanisms remains unbroken" [@ietf-tls-hybrid-design-16]. Assume ML-KEM is broken classically after deployment: hybrid TLS sessions still have X25519's classical security, so recorded traffic is safe from non-quantum adversaries, but not from a future CRQC. Assume instead a CRQC arrives and ML-KEM holds: the ML-KEM half protects. The fallbacks NIST has named are HQC, a code-based KEM "based on different math than ML-KEM" [@nist-hqc-selection-2025], and SLH-DSA, a hash-based signature "intended as a backup method in case ML-DSA proves vulnerable" [@nist-pqc-fips-release-2024]. NIST said it must "be prepared in case of an attack that defeats the algorithms in these three standards" [@nist-pqc-fips-release-2024], and its December 2025 crypto-agility paper describes the capability to "replace and adapt cryptographic algorithms" without stopping operations [@nist-cswp-39-crypto-agility-2025]. A break of ML-DSA after migration would hit signatures (certificates, firmware, software updates); one of ML-KEM would expose any harvested traffic protected by ML-KEM alone.

**AI-discovered lattice algorithms (30 November 2026).** Anthropic published four papers on lattice problems with a Lean 4 formalization, stating that "the results were discovered by an internal research Claude model" and that "the algorithms are not practical for the parameter sets of ML-KEM and ML-DSA" [@anthropic-formal-math-lattices-2026]. The main paper's title calls its quantum algorithms "galactic" [@anthropic-formal-math-lattices-2026]. One day later Cloudflare assessed that a straightforward implementation would need "at least billions" of logical qubits, would be orders of magnitude slower than the best classical attacks on ML-KEM and ML-DSA, and that quantum computers are "far more likely to break elliptic curves and RSA before lattices" [@cloudflare-pq-still-safe-2026]. Unlike the Chen episode, the results came with machine-checked proofs and the authors' own statement of no practical impact on day one, and a major vendor's public assessment followed within a day.

## 10. Where the sources disagree

- **How few qubits.** Gidney (2025) saw no further order-of-magnitude reduction under surface-code assumptions [@gidney-rsa-million-qubits-2025]; Pinnacle (QLDPC) and Oratomic (neutral atoms) claim 100,000 and 10,000 to 26,000 under different assumptions [@webster-pinnacle-rsa-2026; @cain-oratomic-10000-atoms-2026]; Google's authors question Pinnacle's connectivity and month-long runtime [@babbush-ecc-cryptocurrency-whitepaper-2026].
- **Secondary reports of primary results.** Cloudflare dates the Google ECC result to early April 2026 (the paper is dated 30 March, the blog 31 March) and summarises Oratomic as about 10,000 qubits for P-256 (the paper says a few days at 26,000) [@cloudflare-pq-roadmap-2026; @babbush-ecc-cryptocurrency-whitepaper-2026; @cain-oratomic-10000-atoms-2026]. A press headline attributed a co-author's personal "at least 10%" by 2032 to Google [@pcgamer-google-qday-2032-2026].
- **When a CRQC arrives.** BSI's study says likely within 15 years of 2025, about 2040 [@bsi-quantum-computer-status-2025]; Germany's federal guideline plans on the early 2030s for high-security systems [@bsi-bmi-bmds-pqc-guideline-2026]; BSI's 2024 statement cites experts expecting the 2030s [@bsi-pqc-joint-statement-press-2024]; OMB says advances "may yield a CRQC in the coming decade" [@omb-m-26-15-2026]; NIST in 2024 cited experts predicting one within a decade [@nist-pqc-fips-release-2024]; GRI's 2025 survey puts 10 years at 28% to 49% [@gri-quantum-threat-timeline-2025]; coverage of Europol's 2025 forum framed it as at least a decade away [@infosecurity-europol-qsff-2025].
- **AES-128.** NIST and NCSC say it stays secure; ANSSI (2022) prefers AES-256; CNSA 2.0 allows only AES-256 [@nist-pqc-faq; @ncsc-next-steps-pqc-2023; @anssi-pqc-position-2022; @nsa-cnsa-2-faq-2024].
- **Hybrids.** NSA will not require them; 21 European agencies strongly recommend them; the EU roadmap FAQ leaves their long-term role open [@nsa-cnsa-2-faq-2024; @eu-joint-statement-pqc-2025; @eu-nis-cg-pqc-roadmap-faq-2026].
- **NIST IR 8547 draft versus final.** The draft deprecated only 112-bit strengths in 2030; the final deprecates all strengths [@nist-ir-8547-ipd-2024; @nist-ir-8547-2026].
- **Hardware claims.** Microsoft's topological-qubit claims versus its own Nature paper and outside physicists [@microsoft-majorana1-2025; @microsoft-nature-parity-2025; @sciencenews-majorana-skeptics-2025]; IonQ's 80,000 versus 40,000 to 80,000 logical qubits for 2030 [@ionq-roadmap-2026; @ionq-accelerated-roadmap-2025].
- **Deployment dates and measures.** Cloudflare dates Chrome's desktop default to March 2024 in one post and 17 April 2024 elsewhere [@cloudflare-pq-state-2025; @cloudflare-radar-yir-2024]; origin figures of 12.8% (support) and 15% (use) measure different things [@cloudflare-auto-key-exchange-2026; @cloudflare-pq-visibility-2026].

## Gaps and open questions

- **NSA primary documents.** The CNSA 2.0 advisory could not be opened (403); category dates for software signing, networking and browsers rely on press reports, and the FAQ was read via an archived copy. NSA's own Grover rationale for AES-256 was not found.
- **Countries.** Australia's ASD guidance (reported plan to stop traditional asymmetric cryptography by 2030) was unreachable from this environment. No Indian national PQC roadmap and no whole-of-government Japanese target were found; Singapore is covered only by the 2024 MAS advisory; France's ANSSI material after 2023 was not opened.
- **Curve25519.** No opened estimate names Curve25519 or Ed25519; estimates are for generic 256-bit prime-field curves, P-256 or secp256k1.
- **Hardware.** No IBM source gives a year for Blue Jay; delivery of IBM Kookaburra in 2026 is unconfirmed; no Microsoft Majorana updates after 2025 were found; Europol's own page needs JavaScript and is cited via Reuters and Infosecurity coverage. Logical-qubit counts across vendors use different definitions.
- **Estimates.** A reported May 2026 Pinnacle revision with lower figures was not verified against the arXiv text (the abstract still says fewer than 100,000). Google's March 2026 blog was read through an extraction tool because the page needs JavaScript.
- **Surveys.** The 2023 GRI edition was not opened directly (its figures come from the 2024 report). No Keyfactor, Capgemini, IBM, Entrust or DigiCert readiness survey was opened; ISACA's April 2025 poll is the only enterprise number.
- **Measurement.** No measurement of post-quantum SSH share, Microsoft Edge defaults, Azure-specific PQ services, Firefox on Android, or a WhatsApp primary source.
- **Breaks.** No source counting broken candidates in NIST's additional-signature on-ramp was opened. HNDL statements are assessments; no source documents a specific confirmed harvesting incident.
- **Search budget.** The session's web search quota ran out partway through, so some 2026 developments (other national roadmaps, late-2026 hardware results) may be missing.
