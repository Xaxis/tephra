# Critical infrastructure and long-lived systems

Topic stem: `deps-critical` (fact ids `dc-`). As of 2026-12-01.

This corpus records, for each critical or long-lived system, which cryptographic primitives it
depends on and for what role, how many units or users exist, how long keys and devices live, how
hard replacement is (software update, hardware swap, or reissue of physical documents), what PQC
plans have been stated, and how long comparable replacements took in the past. It is impact-level
only: a break is written as "assume primitive X is broken", never how.

How to read it:

- Facts marked `documented` were reported or measured by the source; `estimate` means the source
  itself projects or estimates. Tephra's own modelling choices are not written here.
- Several origin servers blocked automated fetching. In those cases the same document was opened as
  an Internet Archive snapshot (the `url` field keeps the original address); three short items
  (Visa tokens, BIS Papers 158 summary, a 1999 press report of the Commerce Department Y2K estimate)
  were read through a page-reading tool and could not be checked character by character against a
  saved copy. Those facts carry `medium` confidence at most.
- Where two sources disagree, both are recorded and the disagreement is named.

## 1. Card payments

### Dependencies by role

An EMV chip transaction uses two kinds of cryptography, and a break affects them very differently.

- **Online cryptograms (ARQC) are symmetric.** The card computes a cryptogram that the issuer
  verifies, using Triple DES or AES [@emvco-quantum-emv-chip-threat-2025]. AES has been in the EMV
  specifications since 2010, but two-key Triple DES is still "in popular use today"
  [@emvco-quantum-emv-chip-threat-2025]. FS-ISAC reports the same in card manufacturing: most
  symmetric keys are two-key Triple-DES and AES is "available, not in use in many cases"
  [@fsisac-quantum-payment-card-industry-2025].
- **Offline data authentication (SDA, DDA, CDA) is public key.** The terminal verifies
  card-generated signatures [@emvco-quantum-emv-chip-threat-2025]. The EMV contact specification
  has used RSA since its inception; ECC was added by Specification Bulletin 243 in 2020
  [@emvco-ecc-faq-2020]. The chain has three levels: a scheme CA signs an Issuer Public Key
  certificate that every card supporting offline authentication or offline enciphered PIN must
  carry, and every terminal supporting those functions must hold the scheme CA public keys
  [@visa-vsdc-ca-key-assessment-2021].
- **CA key lengths and expiry.** Visa's CA issues 1408-bit, 1536-bit (transit host card emulation
  only) and 1984-bit RSA keys. In September 2021 Visa kept the 1408-bit key's expiry at 31 December
  2024 and extended the 1984-bit key to 31 December 2031 (from 2030); CA keys "are scheduled to
  expire while they are still considered secure" [@visa-vsdc-ca-key-assessment-2021]. EMVCo notes
  1984 bits is EMV's longest RSA length and that NIST said in 2010 it would not support it after
  2030 [@emvco-ecc-faq-2020]. A card's expiry may not exceed its certificate's
  [@visa-vsdc-ca-key-assessment-2021], so CA key expiry caps card validity. Dates are reviewed
  annually; later extensions appear in secondary sources, but the current EMVCo key-length bulletin
  (no. 30, July 2026) is behind a licence click-through and was not opened, so 2031 is the latest
  primary figure here.
- **PIN protection.** Online PINs are encrypted under terminal PIN keys, mostly in ISO PIN block
  formats 0, 1 or 3, which means two-key or three-key Triple-DES; AES requires format 4
  [@fsisac-pqc-pci-use-cases-atm-pos-2025]. Offline PIN relies on the card's public key. ATM and
  POS remote key loading uses manufacturer certificates that "tend to be 2048-bit RSA"
  [@fsisac-pqc-pci-use-cases-atm-pos-2025], and RSA-2048 is also used in card manufacturing
  [@fsisac-quantum-payment-card-industry-2025].
- **E-commerce and tokens.** EMVCo expects to add PQC to the TLS layer that protects EMV
  e-commerce (3-D Secure) transactions [@emvco-quantum-emv-chip-threat-2025]. Visa had issued more
  than 10 billion network tokens by June 2024, and 29% of Visa transactions used tokens
  [@visa-10-billion-tokens-2024]. The algorithms behind token provisioning and wallet keys were not
  documented in the sources opened.
- **Payment HSMs.** ABI Research assessed "the top eight payment HSM vendors" in March 2025, with
  Thales (payShield) first, Futurex second and Utimaco third; no market shares were published, so
  vendor concentration is unmeasured [@abi-payment-hsm-ranking-2025]. One vendor reports generally
  available PQC firmware since August 2024 [@pcissc-quantum-leap-futurex-2026].

### Scale

At the end of 2025 more than 15.6 billion EMV chip cards were in circulation, more than 97% of
card-present transactions globally were EMV chip, and over 70% of issued cards were EMV-enabled
[@emvco-newsletter-q2-2026; @emvco-deployment-statistics-2025]. A year earlier the count was 14.7
billion [@emvco-annual-report-2025]. FS-ISAC estimates that over 20 billion devices in the payment
card industry must migrate to quantum-safe cryptography [@fsisac-quantum-payment-card-industry-2025].

### Lifetimes and replacement

- Cards: most debit cards are issued for three to five years [@chase-expired-debit-card], and the
  issuer key behind them is used for cards "expected to be valid over several years"
  [@europol-qsff-prioritising-pqc-2026]. The card fleet turns over on that cycle, but only once the
  scheme CA, issuer systems and terminal estate support a new algorithm.
- Terminals: POS upgrade cycles typically span 5 to 7 years, and premature replacement would
  disrupt depreciation schedules [@europol-qsff-prioritising-pqc-2026].

### Impact of a break and stated plans

EMVCo's position: quantum computing is not expected to pose a practical threat to EMV "before 2040,
maybe never" [@emvco-annual-report-2025]; harvest-now-decrypt-later does not apply because chip
authentication needs no long-term confidentiality; and the exposed component is offline (public key)
authentication [@emvco-quantum-emv-chip-threat-2025]. Europol's forum, citing EMVCo, scores the
impact as counterfeit cards usable for offline payments, with online authorisation unaffected and
some offline payments forceable online, and records that EMVCo "has not announced plans to integrate
PQC into its specifications nor provided a roadmap" [@europol-qsff-prioritising-pqc-2026]. EMVCo
first wrote on quantum in 2016 and published a second position statement on 24 August 2026
[@emvco-quantum-emv-chip-threat-2025]. PCI SSC does not mandate algorithms for PCI use cases
[@fsisac-quantum-payment-card-industry-2025] and runs a PQC blog series for stakeholders
[@pcissc-quantum-leap-futurex-2026]; no PCI PQC deadline was found.

**Disagreement.** EMVCo says two-key Triple DES keeps "a significant security margin" against
quantum attack [@emvco-quantum-emv-chip-threat-2025]; the FS-ISAC working group writes that
Triple-DES terminal master and PIN keys "would be vulnerable to quantum", and that a recorded remote
key loading session would expose the terminal master key if RSA-2048 fell
[@fsisac-pqc-pci-use-cases-atm-pos-2025]. They also differ on timing: EMVCo's 2040 horizon against
the Quantum Safe Financial Forum's 10 to 15 years from 2025 [@europol-qsff-call-to-action-2025].

## 2. Interbank messaging and settlement

- **Swift.** More than 11,500 institutions in 200 (narrative) or 224 (statistics table) countries
  and territories, carrying the equivalent of world GDP roughly every three days
  [@swift-annual-review-2024]. Swift has completed "an initial quantum impact assessment" and is
  experimenting with PQC while designing the transition, with no dates [@swift-annual-review-2024].
  Its PKI and HSM arrangements were not documented in an opened source. As a format-migration
  precedent, cross-border ISO 20022 adoption on Swift was 32.9% at the end of 2024 and about 40% by
  April 2025, seven months before the November 2025 end of MT coexistence
  [@swift-annual-review-2024]; whether coexistence ended on schedule was not verified.
- **T2 (Eurosystem RTGS).** T2 replaced TARGET2 in March 2023 and uses ISO 20022 [@ecb-t2-2026].
  Participants reach it through ESMIG via network service providers (Swift, Nexi-Colt), and each
  payment message's business application header carries a digital signature that uses RSA today
  [@bis-project-leap-phase2-2025].
- **Fedwire.** The Fedwire Funds Service has migrated to ISO 20022, with a further release planned
  for November 2027 [@frbs-fedwire-iso20022-center-2026]. Volume statistics were not retrievable as
  text.
- **CHIPS.** More than USD 2 trillion cleared and settled on an average day; 43 direct participant
  banks [@tch-chips-2026].
- **CLS.** Over 75 settlement members and over 38,000 users [@cls-about-2026]; 18 currencies
  [@bis-project-leap-phase2-2025].
- RTGS systems such as Fedwire, T2, CHAPS and BOJ-NET "settle transactions worth many multiples of
  GDP per year" [@bis-project-leap-phase2-2025].

**Tests.** Project Leap Phase 1 (2023) ran a hybrid quantum-safe VPN for payment messages between
the Bank of France and the Bundesbank. Phase 2 (report of 11 December 2025) replaced the RSA header
signature on T2 liquidity transfers with CRYSTALS-Dilithium (round 3; standardised ML-DSA was not
tested), had to replace the physical HSM with a software key file, measured significantly higher
processing time, and found systems need "substantial time and resources" to accept hybrid
cryptography [@bis-project-leap-phase2-2025].

**Roadmaps.** The BIS roadmap (July 2025) cautions against treating the change as "simple algorithm
replacement" [@bis-papers-158-quantum-readiness-2025]. The G7 Cyber Expert Group (September 2024)
asked financial entities to prepare "as soon as possible" given long lead times, without dates
[@g7-ceg-quantum-statement-2024]. Its roadmap of 12 January 2026
[@treasury-g7-ceg-roadmap-release-2026] is explicitly non-binding but names a range: 2030 to 2032 for
the most critical systems, and 2035 as the overall target that many jurisdictions point to
[@g7-ceg-pqc-roadmap-2026]. Europol's Quantum Safe Financial Forum (2025) expects threatening
machines within 10 to 15 years and prefers a voluntary framework to new legislation
[@europol-qsff-call-to-action-2025]; its 2026 report ranks use cases by quantum risk and migration
time and puts hardware-intensive use cases on asset lifecycles [@europol-qsff-prioritising-pqc-2026].

**Impact estimate.** The Hudson Institute estimated that a quantum-enabled compromise of a bank's
access to Fedwire would cut annual US real GDP by over 10% (baseline) to 17% (maximum scenario)
[@hudson-prosperity-at-risk-2023], which the BIS restates as USD 2 to 3.3 trillion of indirect losses
[@bis-project-leap-phase2-2025]. This is one scenario model and is recorded as low confidence.

## 3. Government and military communications

**US National Security Systems.** CNSA 2.0 requires AES-256, ML-KEM-1024, ML-DSA-87 and SHA-384 or
SHA-512 at all classification levels, with LMS and XMSS allowed for software and firmware signing
[@nsa-cnsa2-faq-2024]. It will "effectively deprecate" RSA, DH, ECDH and ECDSA in NSS once mandated,
and larger RSA or ECC keys are not an accepted mitigation [@nsa-cnsa2-csa-2022; @nsa-cnsa2-faq-2024].

Milestones by category from the 2022 advisory [@nsa-cnsa2-csa-2022]:

| Category | Exclusive CNSA 2.0 use by |
| --- | --- |
| Software and firmware signing | 2030 |
| Traditional networking equipment (VPNs, routers) | 2030 |
| Web browsers, servers and cloud services | 2033 |
| Operating systems | 2033 |
| Niche equipment (constrained devices, large PKI) | 2033 |
| Custom applications and legacy equipment | updated or replaced by 2033 |

The December 2024 FAQ reports the CNSSP 15 policy dates: no enforced transition before the end of
2025 for NIAP or CSfC validated systems, all new NSS acquisitions CNSA 2.0 compliant from 1 January
2027, equipment that cannot support CNSA 2.0 phased out by 31 December 2030, CNSA 2.0 mandated by
31 December 2031, and all NSS quantum-resistant by 2035 [@nsa-cnsa2-faq-2024]. The same update
revoked eight years of CNSSP 15 waivers; NSA warns fielded equipment may need a hardware refresh,
and prioritises firmware signing because validation algorithms are often "locked in for the life of
a system" [@nsa-cnsa2-faq-2024]. NSM-10 sets the government-wide 2035 goal and required symmetric
protections (HAIPE exclusion keys or VPN symmetric keys) around quantum-vulnerable key exchanges in
NSS by the end of 2023 [@whitehouse-nsm10-2022]. Type 1 (high-grade) equipment follows separate
modernisation guidance; the public FAQ gives no algorithm or date detail [@nsa-cnsa2-faq-2024].

**Why classification lifetimes matter.** US records are automatically declassified at 25 years,
exempted records at no more than 50 years, and further exempted records at no more than 75 years
[@us-eo13526-2009]. Data encrypted under a quantum-vulnerable key exchange today and recorded by an
adversary stays sensitive for that long. In the UK, department records transfer to the archives at
20 years (a transfer rule, not a classification period) [@tna-transfer-legal-obligations].

**Europe and NATO.** The NIS Cooperation Group roadmap (v1.1, 11 June 2025) asks every Member State
to complete first steps and an initial national roadmap by 31 December 2026, to finish high-risk use
cases by 31 December 2030 and medium-risk ones by 31 December 2035, says products with lifetimes
beyond 2030 should be PQC-upgradable with post-quantum signed updates, and judges the transition
"might take well over five years" [@nis-cg-pqc-roadmap-2025]. A public survey ran from 11 August to
29 September 2025 [@ec-pqc-roadmap-page-2026]. NATO's strategy lists a transition of its
cryptographic systems to quantum-safe cryptography as a desired outcome without a date
[@nato-quantum-strategy-2024]; its 2026 roadmap lists PQC standards adoption as ongoing and a NATO HQ
to SHAPE quantum-resilient communications pilot [@nato-quantum-roadmap-2026]. No public PQC statement
for EU classified systems was found.

## 4. Identity documents

**ePassports.** The chip signature cannot be refreshed during the document's life. ICAO Doc 9303
Part 12 lets issuers sign with RSA (RSASSA-PSS recommended), DSA or ECDSA with explicit curve
parameters, so NIST or Brainpool curves are both possible; LDS2 and visa signers must use ECDSA
[@icao-doc9303-p12-2021]. For 10-year passports, CSCA private keys are used 3 to 5 years with 13 to
15 years of public-key validity, and Document Signer keys sign for at most 3 months with about 10
years of validity [@icao-doc9303-p12-2021]. ICAO says more than 140 States and entities issue
ePassports and over 1 billion are in circulation [@icao-epassport-basics]; the ICAO PKD had 104
participants by April 2025 [@icao-pkd-participants-2025]. No public ICAO PQC document was found;
BSI states ICAO work on quantum-safe methods is under way [@bsi-tr03116-2-2025]. Replacement after a
break means reissuing physical documents, bounded by the 10-year validity.

**Germany (nPA and passport).** ECDSA and ECKA on Brainpool curves; two-key 3DES remains only for
documents still in the field; BSI forecasts algorithm suitability only 4 years ahead (to 2028)
because documents live long; revoking the Document Signer certificate disables the chip while the
physical document stays valid [@bsi-tr03116-2-2025]. The card is valid 10 years (6 years under age
24) [@bmi-personalausweis-gueltigkeit]. The number of cards in circulation was not found.

**Estonia, the re-keying precedent.** After a researcher alerted RIA on 30 August 2017, Estonia
announced 750,000 affected cards [@err-estonia-id-750k-2017]; RIA later put it at close to 800,000
cards issued between October 2014 and October 2017, suspended certificates on 740,000 cards on
3 November 2017, began issuing ECC cards on 25 October 2017, and by 31 March 2018 had updated 494,000
cards (94% of cards in digital use, 354,000 remotely) [@ria-cyber-assessment-2018]. The ROCA paper
found more than half of sampled citizen eIDs and all e-resident keys vulnerable [@nemec-roca-2017].
RIA reports Spain revoked 17 million cards' certificates and Slovakia 60,000 certificates in the same
incident [@ria-cyber-assessment-2018]. Remote re-keying worked because the card could generate a new
key pair in another algorithm; a printed document signature cannot be re-keyed this way.

**Mobile credentials.** ISO/IEC 18013-5 allows ECDSA on NIST and Brainpool curves and EdDSA; AAMVA
narrows North American mDLs to ECDSA on P-256, P-384 and P-521 and recommends the signed mobile
security object be valid for no more than 30 days, against a 5 to 7 year legal credential life
[@aamva-mdl-guidelines-2026]. TSA accepts mDLs or state digital IDs from 23 jurisdictions as of
25 November 2026 [@tsa-digital-id-states-2026]. The EUDI Regulation requires each Member State to
provide a wallet within 24 months of the implementing acts [@eu-reg-2024-1183], which the Commission
states as "by the end of 2026" [@ec-eudi-regulation-page-2026]. Short-lived signed objects make
re-signing cheap; the issuing and device keys remain the dependency.

## 5. IoT and firmware

IoT Analytics counted 18.5 billion connected IoT devices in 2024 and expected 21.1 billion by the end
of 2025 and 39 billion in 2030 [@iota-iot-2025]. These are a market research firm's figures and the
2025 number is a forecast; the firm's earlier 2024 forecast (18.8 billion) was revised down.

The root of trust in microcontroller-class devices is often a public-key hash burned into
one-time-programmable fuses and checked by unchangeable ROM. Espressif's Secure Boot v2 stores a
digest of an RSA-3072, ECDSA-256 or ECDSA-192 public key in eFuse; the ROM bootloader cannot be
changed, and every later bootloader or app must be signed by a key matching a digest already in
eFuse [@espressif-sbv2]. ESP32-C6 has three revocable digest slots, which allows rotation among keys
provisioned at manufacture but not a change of algorithm [@espressif-sbv2]. NXP's i.MX High
Assurance Boot v4 is RSA-based and fuses the hash of the Super Root Key into OTP [@nxp-an4581]. Per
these vendor documents, the accepted signature algorithm is fixed for the device's life, so a change
of root algorithm needs hardware replacement or a key provisioned in advance.

Update practice is slow. A Fraunhofer ISI analysis of 175 million devices found firmware in Germany
averaged 689 days old at the end of 2021 and an EU-wide update delay of 930 days
[@fraunhofer-isi-iot-2023]. The EU Cyber Resilience Act sets a support period of at least five years
(shorter only for products expected to be used for less), notes industrial control systems are often
used much longer, applies its reporting obligations from 11 September 2026 and the rest from
11 December 2027 [@eu-cra-2024]. An IETF PQUIP draft (November 2026) says constrained devices will
have to adopt PQC signatures for code signing, favours stateful hash-based signatures or SLH-DSA for
firmware, and advises making PQC an input to hardware selection [@ietf-pqc-constrained].

## 6. Satellites and space

Geostationary communications satellites are typically designed for 15-year lives
[@spacenews-geo-15yr; @lockheed-a2100-15yr-2011], but operators fly them longer: 31% of commercial GEO
comsats were operating past expected retirement in 2020, and one all-electric satellite launched in
2015 was estimated to have fuel until 2042 [@spacenews-geo-15yr].

CCSDS Space Data Link Security is symmetric: its baseline is AES-GCM with a 256-bit key, key
management is outside the protocol, and some missions preload security associations before launch
[@ccsds-355x0b2]. A public-key break therefore reaches SDLS mainly through ground-segment key
distribution, while a key preloaded before launch is a lifetime commitment. A study of three LEO
satellites found "hardly any modern security concepts", and among 19 surveyed developers only a few
encrypt or authenticate telecommands [@rub-satsec-press-2023; @willbold-thesis-abstract]. On-orbit
hardware cannot be swapped, so the algorithms a satellite can verify are bounded by what was
launched.

Galileo OSNMA authenticates navigation data with a TESLA key chain (HMAC-SHA-256 or CMAC-AES) whose
root key is signed with ECDSA P-256 or P-521; the ECDSA keys are anchored to a SHA-256 Merkle root
that can be loaded into receivers at the factory and is expected to be renewed only after more than
10 years [@gsc-osnma-sis-icd]. The hash-based anchor is quantum-robust; each signed root key relies on
ECDSA. OSNMA initial service was declared on 24 July 2025 [@euspa-osnma-operational-2025], and since
December 2025 all newly registered EU trucks and buses must carry a smart tachograph with OSNMA
[@gsc-osnma-one-year]. GPS has no operational civil authentication: Chimera was built for testing on
NTS-3 [@ion-chimera-navi616], and an August 2026 Internet-Draft still describes it as proposed for a
future service [@ietf-gnss-chimera-2026].

Starlink: 11,181 satellites in orbit (11,166 working) out of 13,122 launched as of 1 December 2026,
per an independent orbital catalogue [@mcdowell-starlink-stats-2026], and 13.6 million consumer
subscribers at the end of Q3 2026 per a press report [@bbb-starlink-13m-2026]. Starlink's
cryptographic design was not documented in an opened source.

## 7. Industrial control systems and energy

NIST SP 800-82r3 puts OT component lifetimes at 10 to 15 years and sometimes longer, says an OT
system can exceed 20 years, and notes many legacy systems cannot encrypt [@nist-sp800-82r3]. NISTIR
7628r1 (2014) says smart grid equipment is often required to last 20 years on average and that DNP3,
Modbus and Profibus have "few or no security capabilities built in"; at the time it placed quantum
computing possibly beyond the lifetimes of equipment being deployed [@nistir-7628r1].

- **Modbus/TCP Security** wraps Modbus in TLS 1.2 or later with X.509v3 certificates; RSA key
  exchange is mandatory and ECC optional with P-256 [@modbus-tcp-security-2021]. Plain Modbus has no
  cryptography to break.
- **IEC 62351** part 5 covers security for IEC 60870-5 and DNP3 and part 9 covers certificate and key
  management [@iec-syc-62351]. DNP3 Secure Authentication details were not opened.
- **OPC UA** supports RSA policies (Basic256Sha256, Aes128_Sha256_RsaOaep) [@opcua-part2-2025] and ECC
  policies on NIST, Brainpool and Edwards curves [@opcua-part6-2026].
- **Germany's Smart Meter Gateway PKI** signs certificates and CRLs with ECDSA on NIST or Brainpool
  curves (Brainpool recommended); BSI's requirements rest on a six-year forecast through 2030, and
  every gateway security module must support all listed curves [@bsi-tr03116-3]. Root certificates
  are valid 8 years and gateway certificates 2 years, and link certificates allow a move to new
  algorithms [@bsi-tr03109-4]; gateways can only use what their security modules support. The law
  targets 20% of mandatory metering points by end 2025 and 90% by end 2032 [@msbg-45].
- **Great Britain's smart meters**: 42.0 million smart and advanced meters at the end of September
  2026, 73% of all meters, 93% of smart meters in smart mode, and replacements of existing smart
  meters made up 54% of domestic installations in Q3 2026 [@desnz-smart-meters-q3-2026]. The
  algorithms in the GB smart metering system were not captured.

No grid operator or energy regulator PQC guidance was found.

## 8. Transport

**V2X.** C-ITS messages carry ECDSA signatures per IEEE 1609.2 [@etsi-ts103097-v211]; EU root CA
certificates use NIST P-256, brainpoolP256r1 or brainpoolP384r1 [@etsi-ts102941-v221]. The average US
light vehicle was 12.8 years old in 2025 (passenger cars 14.5 years), with 289 million vehicles in
operation [@spglobal-vehicle-age-2025]. ECU firmware signing algorithms were not documented in an
opened source. UN R155 (cybersecurity) applies in the EU to new whole-vehicle type approvals from
6 July 2022 and to existing approvals from 7 July 2024, and UN R156 (software updates) to new type
approvals from 6 July 2022 [@uk-vca-un-r155-r156-dates].

**Aviation.** ADS-B has no authentication at the data link layer [@strohmeier-adsb-2015], so it has
no cryptographic dependency to lose. LDACS, a future datalink, has security designed in and, because
of a service life "possibly greater than 30 years", plans both elliptic-curve and post-quantum
security levels [@rfc9372-ldacs].

**Rail.** ETCS EuroRadio authenticates train-to-trackside messages with Triple-DES keys
[@era-subset-037-2-v400], managed off-line between key management centres [@era-subset-038-v400].
On-line key management distributes keys over TLS [@era-subset-137-v400], and ERTMS end-to-end
security mandates TLS with ECDHE-ECDSA or ECDHE-RSA on secp256r1 and brainpoolP256r1
[@era-subset-146-v400].

**Maritime.** AIS has been in use since 2002 and was on about 300,000 vessels by 2014; researchers
showed that its protocol specification, not only implementations, admits spoofing
[@trendmicro-ais-security-2014].

## 9. Telecom

Mobile subscriber authentication (5G AKA) is symmetric: a 128-bit or 256-bit long-term key K in the
USIM and home network [@3gpp-ts33501-v19-7-2026], processed by MILENAGE (128-bit AES kernel)
[@3gpp-ts35206-milenage-2025], TUAK (Keccak, 128-bit or 256-bit K) [@3gpp-ts35231-tuak-2026] or, from
Release 19, MILENAGE-256 [@3gpp-ts35234-milenage256-2026]. eSIMs must support both TUAK and MILENAGE
[@gsma-sgp22-v3-1-2023]. The public-key exposure is SUCI: subscriber identity is concealed with ECIES
Profile A (X25519) or Profile B (secp256r1), both mandatory in handset and home network, with
AES-128-CTR for the payload [@3gpp-ts33501-v19-7-2026]. GSMA finds the Diffie-Hellman step
quantum-vulnerable for either profile and exposed to store-now-decrypt-later, names ML-KEM the most
suitable replacement, says a CRQC would reinstate IMSI-catchers, and expects existing ECIES systems
will likely not be changed [@gsma-pq03-2024]. 3GPP's Release 19 cryptographic inventory does not
resolve PQC migration [@3gpp-tr33938-inventory-2026].

SIM over-the-air security deprecates triple DES (kept for pre-Release 18 cards) in favour of AES
[@etsi-ts102225-ota-2025]. Consumer eSIM provisioning servers must support NIST P-256
[@gsma-sgp22-v3-1-2023]; a recorded profile download decrypted later would expose all past
communications of that profile, while M2M provisioning uses AES-128 [@gsma-pq03-2024]. SIM
provisioning data has a lifespan of several years [@gsma-pq01-2023]. SS7 dates from 1975 and lacks
integrity checks and encryption, and Diameter inherited its weaknesses
[@enisa-signalling-security-2018]; these exposures do not depend on breaking a primitive.

Scale: 8.8 billion connections and 5.8 billion unique subscribers [@gsma-mobile-economy-2026]. GSMA
forecasts eSIM at 42% of SIM technologies by 2030 [@gsma-mobile-economy-2026]. The GSMA Post-Quantum
Telco Network Taskforce published PQ.01 (17 February 2023), PQ.03 (22 February 2024) and PQ.06
(27 May 2026, hybrid ML-KEM in IKEv2 for base-station links) [@gsma-pq01-2023; @gsma-pq03-2024;
@gsma-pq06-2026]. Operator demonstrations include SoftBank and SandboxAQ's hybrid test in 2023
[@softbank-sandboxaq-pqc-2023] and Telia Finland, Nokia and QMill's ML-KEM base-station link in
November 2026 [@tqi-telia-nokia-qmill-2026].

## 10. Health

FDA's premarket cybersecurity guidance was reissued on 27 June 2025 and superseded on 3 February
2026; it asks for cryptography expected to stay strong "throughout the service life of the device"
[@fda-premarket-cyber-2026]. Section 524B took effect on 29 March 2023 [@fda-cyber-faq]. The HSCC
warns that legacy healthcare technologies and their risks "can persist indefinitely" where
organisations cannot refresh infrastructure [@hscc-malts-2023]. Numeric medical device service
lifetimes and connected device counts were not found in a primary source.

Under current HHS guidance, ePHI at rest is secured if encrypted consistently with NIST SP 800-111,
and data in motion if protected by FIPS 140-2 validated means such as TLS per SP 800-52
[@hhs-breach-guidance-2009; @hhs-hipaa-nprm-2025]. At rest the dependency is symmetric storage
encryption; in transit it is TLS. The January 2025 NPRM proposes
mandatory encryption at rest and in transit and notes quantum computers would break much of today's
asymmetric cryptography [@hhs-hipaa-nprm-2025]. It is not final: the Spring 2025 agenda projected a
final rule in May 2026 [@reginfo-0945aa22-spring2025], and the 2026 agenda moved it to long-term
actions with July 2027 [@reginfo-0945aa22-2026].

## 11. Replacement-time precedents

| Precedent | What was replaced | Duration documented | Source |
| --- | --- | --- | --- |
| Algorithm transitions in general | Standardisation to full integration | 10 to 20 years (NIST estimate) | @nist-ir-8547-ipd-2024 |
| DES to AES | AES approved November 2001; DES withdrawn 19 May 2005; two-key TDEA encryption disallowed 2019; TDEA withdrawn 1 January 2024 | 22 years from AES to TDEA withdrawal, and payments still use two-key 3DES in 2026 | @fr-fips-46-3-withdrawal-2005; @nist-sp-800-131a-r2-2019; @nist-tdea-withdrawal-2023; @emvco-quantum-emv-chip-threat-2025 |
| US EMV migration | 1.2 billion cards, 12 million terminals | Announced August 2011; liability shift October 2015; 80% of storefronts by June 2019; fuel dispensers April 2021 (slipped from 2017) | @visa-us-chip-migration-2011; @chicagofed-emv-migration-2015; @visa-chip-card-update-2019-06; @mastercard-afd-liability-shift-2020 |
| Y2K remediation | Date handling in software | US about USD 100 billion over 1995 to 2001 (USD 8 billion federal); worldwide USD 600 billion (Gartner) to over USD 1.6 trillion (Capers Jones) | @govexec-y2k-costs-1999; @senate-y2k-investigating-1999 |
| US analog TV sunset | Analog broadcast reception | Deadline set in 1997 for end 2006, reset in 2005 to February 2009, executed 12 June 2009; USD 2.15 billion in coupons; about 11 million households unprepared in 2005 | @ntia-dtv-outside-the-box-2010 |
| GB smart meter rollout | Electricity and gas meters | Target set in 2011 for 2019, extended in 2013 to end 2020 and later to end 2021; 73% smart or advanced at end of September 2026; about 4 million first-generation meters stranded in 2023; comms hubs to be replaced before 2G/3G close by 2033 | @nao-smart-meters-2023; @desnz-smart-meters-q3-2026 |
| 2G/3G shutdowns | Mobile network generations | US 3G shut during 2022; UK 3G, in service since 2003, switched off early 2024 to late 2025 (O2 planned early 2026); UK 2G by 2033; 152 networks shut by November 2024 and 131 more planned by 2030 | @fcc-3g-phaseout-2022; @ofcom-2g3g-switchoff-2025; @gsma-mobile-economy-2025 |
| Estonian ID card re-keying (ROCA) | RSA keys on 740,000 to 800,000 smart cards | About 5 months from disclosure (30 August 2017) to the 31 March 2018 update deadline, reaching 94% of cards in digital use, mostly remotely | @ria-cyber-assessment-2018 |
| Swift ISO 20022 | Cross-border message format | About 40% adoption by April 2025 ahead of the November 2025 end of coexistence | @swift-annual-review-2024 |

Two patterns recur: deadlines slip (analog TV twice, EMV fuel dispensers, GB smart meters twice
and still 73% in 2026, the HIPAA rule), and the old primitive survives in a niche long after it is retired elsewhere
(two-key 3DES in payments, 3DES on pre-Release 18 SIMs, 3DES in fielded German ID documents).

## Disagreements between sources

- **Threat timing.** EMVCo: not before 2040, maybe never [@emvco-annual-report-2025]. Quantum Safe
  Financial Forum: 10 to 15 years from 2025 [@europol-qsff-call-to-action-2025]. G7 CEG (2024): an
  operational quantum computer "increasingly possible within a decade" [@g7-ceg-quantum-statement-2024].
  NISTIR 7628r1 (2014): possibly beyond equipment lifetimes then being deployed [@nistir-7628r1].
- **Triple DES under quantum attack.** EMVCo: significant margin [@emvco-quantum-emv-chip-threat-2025];
  FS-ISAC: vulnerable [@fsisac-pqc-pci-use-cases-atm-pos-2025].
- **EMV CA key expiry.** Visa's primary 2021 bulletin gives 31 December 2031 for 1984-bit keys
  [@visa-vsdc-ca-key-assessment-2021]; secondary sources report later dates that could not be
  confirmed.
- **Swift reach.** 200 countries and territories in narrative, 224 in the statistics table of the
  same report [@swift-annual-review-2024].
- **Estonian ROCA scope.** 750,000 cards [@err-estonia-id-750k-2017], close to 800,000 cards and
  740,000 suspended certificates [@ria-cyber-assessment-2018].
- **Y2K cost.** Worldwide estimates differ by a factor of almost three [@senate-y2k-investigating-1999].
- **Lifetimes.** OT components 10 to 15 years versus OT systems over 20 years [@nist-sp800-82r3];
  smart grid equipment 20 years [@nistir-7628r1]; LDACS possibly over 30 years [@rfc9372-ldacs]; GEO
  design life 15 years against 31% flying past it [@spacenews-geo-15yr]; CRA minimum support 5 years
  [@eu-cra-2024].
- **IoT counts.** IoT Analytics forecast 18.8 billion for 2024 and later counted 18.5 billion
  [@iota-iot-2025].

## Gaps and open questions

- EMV: current EMVCo CA key-length bulletin (KL no. 30, 2026) not opened; Mastercard's 2025 PQC
  white paper blocked; algorithms for token provisioning, mobile wallets and 3-D Secure message
  encryption not documented; payment HSM market shares unmeasured.
- Swift PKI and HSM architecture, Fedwire participant count and volumes, and confirmation that
  ISO 20022 coexistence ended in November 2025 were not obtained. FS-ISAC's broader PQC paper series
  beyond the two payment papers was not opened.
- NSA Type 1 equipment: no public algorithm, unit count or transition date beyond "high-grade
  equipment". No public PQC statement for EU classified systems. NATO has no public completion date.
- ICAO has no public PQC document opened; ICAO PKD count after mid-2025 not verified; German nPA
  cards in circulation not found; Estonia's current card curve not confirmed from a primary source;
  EUDI wallet signature profile and live-wallet count not found; ISO/IEC 18013-5 itself is paywalled.
- 3GPP Release 20 PQC study status not checked; GSMA PQ.04 and PQ.05 not located; GSMA FS.11/FS.19
  are member-only.
- US SCMS (IEEE 1609.2 is paywalled), vehicle ECU firmware signing algorithms, DNP3 Secure
  Authentication details, GB smart metering (GBCS) algorithms, Germany's actual gateway rollout
  count, CCSDS 352.0-B-2 and SDLS extended procedures, and the GPS Chimera signature algorithm were
  not captured.
- No primary numeric source for IoT field lifetimes, medical device service lifetimes or connected
  medical device counts; firmware update measurements are end-2021 data.
- No grid operator or energy regulator PQC guidance found.
- Starlink satellite count is from an independent catalogue, and subscribers from a press report of
  SpaceX results; no SpaceX primary filing opened.

## Edges for the dependency graph

Weights are given only where a source measured a share or count; otherwise "unmeasured".

| Dependent system | Dependency | Role | Share or weight | Lifetime / replacement time | Source key |
| --- | --- | --- | --- | --- | --- |
| EMV offline data authentication (SDA/DDA/CDA) | RSA (1408, 1984 bit CA keys) | signature (scheme CA, issuer, card) | 15.6 billion cards; 0.97 of card-present transactions are EMV (offline share unmeasured) | 1984-bit CA key to 2031-12-31 (2021 bulletin); cards 3 to 5 years | visa-vsdc-ca-key-assessment-2021; emvco-newsletter-q2-2026; chase-expired-debit-card |
| EMV offline data authentication | ECDSA (SB 243) | signature | unmeasured | cards 3 to 5 years | emvco-ecc-faq-2020 |
| EMV online cryptogram (ARQC) | 2-key 3DES | MAC | unmeasured ("popular use") | cards 3 to 5 years | emvco-quantum-emv-chip-threat-2025 |
| EMV online cryptogram (ARQC) | AES | MAC | unmeasured | cards 3 to 5 years | emvco-quantum-emv-chip-threat-2025 |
| Online PIN (ATM, POS) | 3DES (ISO PIN block 0, 1, 3) | encryption | unmeasured ("most current implementations") | terminals 5 to 7 years | fsisac-pqc-pci-use-cases-atm-pos-2025; europol-qsff-prioritising-pqc-2026 |
| ATM/POS remote key loading | RSA-2048 | manufacturer certificates for key loading | unmeasured | terminals 5 to 7 years | fsisac-pqc-pci-use-cases-atm-pos-2025 |
| Card manufacturing and personalisation | RSA-2048; 2-key 3DES | signature, key transport; encryption | unmeasured | unknown | fsisac-quantum-payment-card-industry-2025 |
| EMV terminals | RSA (CA public keys stored in terminal) | signature verification | unmeasured | 5 to 7 years | visa-vsdc-ca-key-assessment-2021; europol-qsff-prioritising-pqc-2026 |
| EMV e-commerce (3-D Secure) | TLS (algorithms not documented) | channel protection | unmeasured | unknown | emvco-quantum-emv-chip-threat-2025 |
| Payment tokenisation | unmeasured | unmeasured | 10 billion Visa tokens; 0.29 of Visa transactions | unknown | visa-10-billion-tokens-2024 |
| Payment HSMs | algorithms not documented; one vendor's PQC firmware generally available since 2024-08 | key management | 8 ranked vendors; shares unmeasured | unknown | abi-payment-hsm-ranking-2025; pcissc-quantum-leap-futurex-2026 |
| T2 (Eurosystem RTGS) messages | RSA | signature (business application header) | liquidity transfers are the most common T2 transaction type | T2 live since 2023-03 | bis-project-leap-phase2-2025; ecb-t2-2026 |
| T2 / ESMIG access | HSM-held private keys | signature | unmeasured | HSM had to be bypassed to test PQC | bis-project-leap-phase2-2025 |
| Swift messaging | unmeasured (PKI not documented) | not documented | 11,500+ institutions; world GDP every 3 days | ISO 20022 migration about 40% by 2025-04 | swift-annual-review-2024 |
| Fedwire Funds Service | unmeasured | not documented | modelled 0.10 to 0.17 of annual US real GDP at risk (estimate) | ISO 20022 release 2027-11 | hudson-prosperity-at-risk-2023; frbs-fedwire-iso20022-center-2026 |
| CHIPS | unmeasured | not documented | USD 2 trillion per day; 43 banks | unknown | tch-chips-2026 |
| CLS | unmeasured | not documented | 75+ members, 38,000+ users, 18 currencies | unknown | cls-about-2026; bis-project-leap-phase2-2025 |
| Financial sector critical systems | RSA, ECC | key exchange, signature | unmeasured | G7 CEG: critical by 2030 to 2032, overall 2035 | g7-ceg-pqc-roadmap-2026 |
| US NSS commercial equipment | RSA, DH, ECDH, ECDSA | key exchange, signature | unmeasured | new acquisitions CNSA 2.0 from 2027-01-01; phase-out by 2030-12-31; all by 2035 | nsa-cnsa2-faq-2024 |
| US NSS firmware and software signing | RSA, ECDSA (to LMS, XMSS, ML-DSA) | signature | unmeasured | "locked in for the life of a system"; exclusive CNSA 2.0 by 2030 | nsa-cnsa2-faq-2024; nsa-cnsa2-csa-2022 |
| US NSS networking equipment | DH, ECDH | key exchange | unmeasured | exclusive CNSA 2.0 by 2030; symmetric exclusion keys by 2023 | nsa-cnsa2-csa-2022; whitehouse-nsm10-2022 |
| US NSS browsers, servers, cloud, OS, niche, legacy | RSA, ECC | key exchange, signature | unmeasured | 2033 | nsa-cnsa2-csa-2022 |
| US classified traffic (recorded now) | any quantum-vulnerable key exchange | confidentiality | unmeasured | sensitivity 25, 50 or 75 years | us-eo13526-2009 |
| EU high-risk use cases | RSA, ECC | key exchange, signature | unmeasured | by 2030-12-31; medium risk by 2035-12-31 | nis-cg-pqc-roadmap-2025 |
| ePassport passive authentication | RSA or ECDSA (NIST or Brainpool) | signature (CSCA, Document Signer) | over 1 billion documents; more than 140 issuers; 104 PKD participants | documents 10 years; CSCA public key 13 to 15 years; reissue of physical documents | icao-doc9303-p12-2021; icao-epassport-basics; icao-pkd-participants-2025 |
| LDS2 and visa signers | ECDSA | signature | unmeasured | 10 years | icao-doc9303-p12-2021 |
| German nPA and passport | ECDSA, ECKA on Brainpool | signature, key agreement | unmeasured | 10 years (6 under 24); chip revocable, document stays valid | bsi-tr03116-2-2025; bmi-personalausweis-gueltigkeit |
| German documents in the field | 2-key 3DES | encryption, MAC | unmeasured | until fielded documents expire | bsi-tr03116-2-2025 |
| Estonian ID card (2014 to 2017 cards) | RSA (Infineon RSALib) | signature, authentication | 740,000 to 800,000 cards; over 0.5 of sampled citizen eIDs | about 5 months to re-key 0.94 of cards in digital use | ria-cyber-assessment-2018; nemec-roca-2017 |
| Mobile driving licences (AAMVA) | ECDSA P-256, P-384, P-521 | signature | 23 TSA-accepted jurisdictions | signed object up to 30 days; credential 5 to 7 years | aamva-mdl-guidelines-2026; tsa-digital-id-states-2026 |
| Mobile driving licences (ISO 18013-5) | ECDSA (NIST, Brainpool), EdDSA | signature | unmeasured | unknown | aamva-mdl-guidelines-2026 |
| EU Digital Identity Wallet | unmeasured | signature | unmeasured | wallets due by end of 2026 | eu-reg-2024-1183; ec-eudi-regulation-page-2026 |
| MCU secure boot (ESP32 class) | RSA-3072 or ECDSA P-256 | signature (key digest in eFuse) | unmeasured | fixed at provisioning; hardware swap or spare key | espressif-sbv2 |
| MCU secure boot (i.MX HABv4) | RSA | signature (key hash in OTP) | unmeasured | device life | nxp-an4581 |
| IoT fleet | via secure boot rows | signature | 21.1 billion devices (2025 forecast) | firmware 689 days old (DE), 930-day update delay (EU), end 2021; CRA support at least 5 years | iota-iot-2025; fraunhofer-isi-iot-2023; eu-cra-2024 |
| CCSDS SDLS links | AES-256-GCM | encryption, MAC | baseline | GEO design life 15 years; keys may be preloaded before launch | ccsds-355x0b2; spacenews-geo-15yr |
| Galileo OSNMA | ECDSA P-256 or P-521 | signature (TESLA root key) | unmeasured | Merkle root renewal after more than 10 years | gsc-osnma-sis-icd |
| Galileo OSNMA | SHA-256 Merkle tree; HMAC-SHA-256 or CMAC-AES | hash-based anchor; MAC | unmeasured | more than 10 years | gsc-osnma-sis-icd |
| EU smart tachographs | via Galileo OSNMA | position authentication | all newly registered EU trucks and buses since 2025-12 | unknown | gsc-osnma-one-year |
| Starlink | unmeasured | unmeasured | 11,181 satellites in orbit; 13.6 million subscribers | unknown | mcdowell-starlink-stats-2026; bbb-starlink-13m-2026 |
| Modbus/TCP Security | RSA (mandatory), ECDHE/ECDSA P-256 (optional), AES-128-GCM | key exchange, signature, encryption | unmeasured | OT 10 to 15+ years; systems over 20 years | modbus-tcp-security-2021; nist-sp800-82r3 |
| Plain Modbus, DNP3 without SA | none | none | unmeasured | 20 years | nistir-7628r1 |
| OPC UA | RSA (Basic256Sha256 and others); ECC (NIST, Brainpool, Edwards) | signature, key transport, key exchange | unmeasured | OT 10 to 15+ years | opcua-part2-2025; opcua-part6-2026 |
| IEC 62351 / DNP3 SA | X.509 PKI (algorithms not captured) | signature, key management | unmeasured | smart grid equipment about 20 years | iec-syc-62351; nistir-7628r1 |
| German Smart Meter Gateway PKI | ECDSA, ECKA on Brainpool or NIST curves | signature, key exchange | rollout 0.2 by 2025, 0.9 by 2032 (targets) | root certs 8 years, gateway certs 2 years; BSI forecast to 2030 | bsi-tr03116-3; bsi-tr03109-4; msbg-45 |
| GB smart meters | unmeasured (GBCS not captured) | unmeasured | 42.0 million meters | target 2019 slipped; 0.73 by 2026-09; hubs replaced before 2033 | desnz-smart-meters-q3-2026; nao-smart-meters-2023 |
| V2X (EU C-ITS) | ECDSA P-256, brainpoolP256r1, brainpoolP384r1 | signature | unmeasured | US light vehicles average 12.8 years | etsi-ts102941-v221; etsi-ts103097-v211; spglobal-vehicle-age-2025 |
| Vehicles (type approval) | unmeasured | software update and cybersecurity management | 289 million US vehicles in operation | EU R155 for new type approvals from 2022-07-06, existing ones from 2024-07-07 | uk-vca-un-r155-r156-dates; spglobal-vehicle-age-2025 |
| ETCS EuroRadio | 3DES | MAC | unmeasured | unknown | era-subset-037-2-v400; era-subset-038-v400 |
| ETCS on-line key management and end-to-end security | ECDHE-ECDSA, ECDHE-RSA (secp256r1, brainpoolP256r1) | key exchange, signature | unmeasured | unknown | era-subset-137-v400; era-subset-146-v400 |
| LDACS | elliptic curves (pre-quantum level); Falcon-class and Kyber or SABER considered (post-quantum level) | signature, key exchange | design stage | service life possibly over 30 years | rfc9372-ldacs |
| ADS-B | none | none | n/a | n/a | strohmeier-adsb-2015 |
| AIS | none | none | about 300,000 vessels (2014) | n/a | trendmicro-ais-security-2014 |
| 5G AKA and SIM authentication | AES-128 (MILENAGE), Keccak (TUAK) | MAC, key derivation | 8.8 billion connections | unknown; 256-bit sets from Release 19 | 3gpp-ts35206-milenage-2025; 3gpp-ts35231-tuak-2026; gsma-mobile-economy-2026 |
| 5G SUCI | X25519 (Profile A), ECDH secp256r1 (Profile B) | key exchange (ECIES) | unmeasured | home network key on USIM; GSMA expects legacy ECIES unchanged | 3gpp-ts33501-v19-7-2026; gsma-pq03-2024 |
| SIM OTA (SCP80) | 3DES (legacy), AES | encryption, MAC | unmeasured | 3DES deprecated from Release 18; fielded cards keep it | etsi-ts102225-ota-2025 |
| Consumer eSIM provisioning (SGP.22) | ECDSA and ECKA on P-256 | signature, key agreement | eSIM 0.42 of SIM technologies by 2030 (estimate) | profile downloads exposed to store-now-decrypt-later | gsma-sgp22-v3-1-2023; gsma-pq03-2024; gsma-mobile-economy-2026 |
| M2M eSIM provisioning (SGP.02) | AES-128 | encryption, MAC | unmeasured | unknown | gsma-pq03-2024 |
| RAN backhaul (base station to security gateway) | DH, ECDH (IKEv2) | key exchange | unmeasured | hybrid ML-KEM prototypes 2026 | gsma-pq06-2026; tqi-telia-nokia-qmill-2026 |
| SS7 and Diameter interconnect | none | none | 2G/3G under 0.2 of connections (2024) | SS7 since 1975 | enisa-signalling-security-2018; gsma-mobile-economy-2025 |
| Medical devices | not documented (FDA asks for cryptography strong for the device's service life) | unmeasured | unmeasured | legacy can persist indefinitely | fda-premarket-cyber-2026; hscc-malts-2023 |
| Health records at rest | symmetric storage encryption (SP 800-111) | encryption | unmeasured | unknown | hhs-breach-guidance-2009; hhs-hipaa-nprm-2025 |
| Health records in transit | TLS (asymmetric handshake per HHS NPRM) | key exchange, encryption | unmeasured | unknown | hhs-breach-guidance-2009; hhs-hipaa-nprm-2025 |
