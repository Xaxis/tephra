# Systemic cryptographic failures: blast radius and remediation curves

Scope: how many systems real systemic cryptographic failures touched, and how fast those systems were
patched, re-keyed, reissued or replaced, with what was still exposed months and years later. Disclosure
timelines (who knew what, when) are covered by another topic; dates appear here only where they anchor a
remediation curve. Every number below is from a source opened for this corpus. Where this corpus derives a
ratio or a half-life from two documented measurements, it says so and shows the inputs; those derived
values are arithmetic on quoted figures, not new measurements.

All shares are fractions of the population each source measured, and populations differ: "Alexa Top 1
Million HTTPS sites", "all IPv4 HTTPS hosts", "browser-trusted sites", and SSL Pulse's monthly survey of
roughly 135,000 to 200,000 popular HTTPS sites with trusted certificates are not interchangeable. SSL Pulse
figures here are computed by this corpus from the raw monthly counts in the published dataset, using the
`trusted` site count as the denominator, which is how the dataset itself computes its own percentages
(for example its RC4 block reports `"supported": 91787` with `"supported_p": 56.3` against 163,030 trusted
sites in October 2013) [@ssllabs-ssl-pulse-dataset].

## 1. Randomness failures

### Debian OpenSSL PRNG (2006 to 2008, and the long tail)

The vulnerable Debian OpenSSL package (0.9.8c-1) entered Debian unstable on 2006-09-17 and was announced
in DSA-1571 on 2008-05-13; affected material included SSH keys, OpenVPN keys, DNSSEC keys and keys for
X.509 certificates, and the advisory told users to regenerate cryptographic material
[@debian-dsa1571-2008]. Keys made by the bug fell into a tiny fixed set: only 294,912 distinct keys per key
size were generated over a two-year period [@heninger-mining-ps-qs-2012].

Remediation was unusually slow. Yilek et al. scanned over 50,000 SSL/TLS web servers daily, starting on
day 4 after disclosure and continuing for 173 days; 751 hosts showed vulnerable certificates, and 30% of
hosts vulnerable when the survey began were still vulnerable almost six months later
[@yilek-debian-keys-2009]. 507 of the 751 were fixed during the survey; 206 were still vulnerable on the
final day [@yilek-debian-keys-2009]. The authors contrast this with the typical pattern for critical,
externally visible vulnerabilities, a fast exponential fixing phase with a half-life of 10 to 20 days,
whereas the Debian curve was "a long, slow, flat, fixing cycle" [@yilek-debian-keys-2009]. Certificate
authorities kept issuing certificates for weak keys long after the announcement, and in the period before
the survey fewer than 10% of changed certificates were revoked [@yilek-debian-keys-2009].

The tail lasted years. In August 2010 the EFF SSL Observatory found about 28,000 certificates (500 signed
by browser-trusted CAs) still using Debian weak keys; in the 2011 to 2012 scans of Heninger et al., 4,147
TLS hosts (0.03%) served Debian weak-key certificates, 11 of the browser-trusted ones signed after the
2008 announcement, and 0.34% of RSA and DSA SSH hosts still served Debian weak keys
[@heninger-mining-ps-qs-2012].

### Shared and factorable keys in network devices (2012, re-measured 2016)

Heninger, Durumeric, Wustrow and Halderman scanned 12.8 million TLS hosts and 10.2 million SSH hosts
(scans from October 2011 and February 2012). They obtained RSA private keys for 0.50% of TLS hosts (64,081
hosts serving 23,576 certificates) and 0.03% of SSH hosts, and DSA private keys for 1.03% of SSH hosts; at
least 5.57% of TLS hosts and 9.60% of SSH hosts used keys repeated in an apparently vulnerable manner
[@heninger-mining-ps-qs-2012]. Almost all were headless or embedded devices (routers, server management
cards, firewalls); devices from 41 manufacturers accounted for 99% of the hosts with factorable keys, and
the team identified vulnerable devices from 54 manufacturers in total [@heninger-mining-ps-qs-2012].

The 2016 follow-up by Hastings, Fried and Heninger aggregated internet-wide TLS scans from 2010 to 2016
(81.2 million RSA moduli). Of the vendors notified in March to June 2012, 5 responded publicly, 11
privately, 3 with an auto-responder and 18 not at all; only 16 of 42 vendors had discoverable security
contacts [@hastings-weak-keys-ietf98-2017]. The headline conclusion: "Patching rate is low: Decreasing
vulnerability due to device churn." For Cisco small-business devices the vulnerable population rose for
several years after notification, and about 30,000 Juniper-fingerprinted hosts (9,000 of them vulnerable)
dropped off the internet after Heartbleed rather than being patched
[@hastings-weak-keys-ietf98-2017]. For a model this means vendor notification alone produced close to no
end-user re-keying; the exposed population fell only as devices were retired.

### Taiwan Citizen Digital Certificate smart cards (2013)

Bernstein et al. factored 184 distinct RSA keys out of more than two million 1024-bit keys in Taiwan's
national Citizen Digital Certificate database (3,192,962 distinct moduli; more than 3.5 million
certificates issued since 2003) [@bernstein-taiwan-coppersmith-2013]. The cause was a hardware RNG
failure on a certified smart-card chip with health tests disabled; the issuing authority (MOICA)
estimated about 10,000 cards were issued without those tests. After disclosure MOICA and Chunghwa Telecom
revoked the compromised certificates, asked cardholders to replace cards, and began contacting 408
registration offices to trace and replace all cards from the batch [@bernstein-taiwan-coppersmith-2013].

### Android SecureRandom and Bitcoin wallets (2013)

On 2013-08-11 Bitcoin.org warned that weaknesses in Android's random number generation "render all
Android wallets generated to date vulnerable to theft"; remediation required updated apps and key
rotation, that is, moving all funds to newly generated addresses [@bitcoin-org-android-alert-2013].
Google confirmed that applications using the Java Cryptography Architecture for key generation, signing
or random numbers might not receive cryptographically strong values, shipped platform patches, and told
developers to evaluate regenerating keys [@google-android-securerandom-2013]. The size of the thefts that
followed could not be verified from an opened source (see Gaps).

### Dual_EC_DRBG and Juniper ScreenOS

Deployment extent: OpenSSL-FIPS v2 and Microsoft SChannel included Dual EC, and RSA's BSAFE libraries used
it by default [@checkoway-dual-ec-tls-2014]. Reuters reported that RSA received $10 million in a deal that
made Dual EC the default random number generator in BSAFE, more than a third of the relevant division's
revenue for the previous year [@menn-reuters-rsa-nsa-2013]. In Juniper ScreenOS, Dual EC was introduced in a
2008 release; unauthorized code changed its Q constant in ScreenOS 6.2.0r15 through 6.2.0r18 and 6.3.0r12
through 6.3.0r20; Juniper disclosed on 2015-12-17 and the PRNG remained exploitable by whoever chose Q
until a patch in April 2016 [@checkoway-juniper-dual-ec-2016]. No opened source counts deployed ScreenOS
devices (see Gaps).

### Cryptocurrency key generators: Profanity, Trust Wallet, Milk Sad

- Profanity (Ethereum vanity addresses): 1inch reported in September 2022 that the tool seeded 256-bit
  private keys from a 32-bit value and estimated "tens of millions of dollars in cryptocurrency could be
  stolen, if not hundreds of millions" [@oneinch-profanity-2022]. The size of the Wintermute loss could not
  be verified from an opened source.
- Trust Wallet browser extension: released 2022-11-14, reported by Ledger Donjon on 2022-11-17 with about
  $30 million at risk, disclosed publicly on 2023-04-22 after months of waiting for users to migrate funds
  [@ledger-donjon-trust-wallet-2023]. Trust Wallet's post-mortem, as quoted by the Milk Sad team, put total
  losses at about $170,000 and noted attacks going back to December 2022; Trust Wallet reimbursed users and
  paid a $100,000 bounty [@milksad-disclosure-2023].
- Milk Sad (Libbitcoin Explorer 3.x, CVE-2023-39910): the main theft happened on 2023-07-12; the
  researchers found over 2,600 actively used Bitcoin wallets derived from the weak generator and estimated
  over $900,000 in assets moved [@milksad-disclosure-2023].

The pattern is that a weak key generator cannot be patched in place: the only remediation is for each
holder to generate a new key and move funds, so exposure persists until every holder acts.

### ROCA (Infineon RSALib, 2017)

The flawed RSA key generation was in a library used in FIPS 140-2 and CC EAL 5+ certified chips for
identity cards, passports, TPMs, PGP and authentication tokens, and dates back to at least 2012
[@nemec-roca-2017]. The researchers' confirmed count was about 760,000 vulnerable keys, "but possibly up to
two to three magnitudes more" [@crocs-roca-2017]; Estonia's information system authority later described
"ROCA's global impact of at least 1 billion affected chips" [@ria-roca-lessons-2018]. These are two
different units (keys found vs chips estimated) and are recorded separately.

Domain findings from the paper: 2,892 fingerprinted PGP keys, most traced to the YubiKey 4; 447 fingerprinted
GitHub SSH keys among 4.7 million keys of almost 25 million users; about 24% of a sample of 41 laptop models
had TPMs producing vulnerable keys, with all chips in devices introduced in 2013 or later vulnerable; more
than half of sampled Estonian citizen eIDs and all e-resident keys vulnerable; Slovak documents also
affected; only a negligible number of TLS keys [@nemec-roca-2017]. For TPMs the UK NCSC pointed owners to
OEM firmware updates, and where none existed, to software replacements for the affected keys
[@ncsc-roca-guidance-2017]: remediation ran through every device maker separately. In Spain, the national police
deactivated the certificates on affected DNIe cards; a Basque certification provider revoked 30,000
certificates, and one of the researchers estimated 5 to 10 million affected Spanish cards and certificates
[@register-spain-dnie-roca-2017].

Estonia is the best documented re-keying campaign. About 760,000 ID cards issued between October 2014 and
25 October 2017 were affected [@ria-estonia-renewed-2018]. The certificates were suspended at midnight on
2017-11-03, when about 40,000 cards had been updated [@postimees-id-suspend-2017]. By 2017-12-08, 327,000
users had updated, "almost half of all the affected ID-cards" [@ria-estonia-id-crisis-2017]. When the
update window closed (31 March 2018), 494,000 cards had been renewed and the certificates of almost
300,000 cards were revoked on 1 April 2018; only about 30,000 of the unrenewed cards had been used
electronically at least once [@ria-estonia-renewed-2018]. RIA's own figures disagree slightly on the base
(760,000 cards in the April 2018 release, "around 800 000" in December 2017)
[@ria-estonia-id-crisis-2017; @ria-estonia-renewed-2018].

### EUCLEAK (Infineon ECDSA, 2024)

NinjaLab reported a side-channel vulnerability in Infineon's cryptographic library that "went unnoticed for
14 years and about 80 highest-level Common Criteria certification evaluations"; all YubiKey 5 Series
devices with firmware below 5.7 and, as far as the researchers knew, all Infineon security
microcontrollers running that library, including all existing Infineon TPMs, were affected
[@ninjalab-eucleak-2024]. Yubico rated the issue moderate (exploitation needs physical possession and
specialized equipment), fixed it in firmware 5.7 released 2024-05-21, and published its advisory on
2024-09-03 [@yubico-ysa-2024-03]. Because Yubico does not allow firmware updates on its keys, every device
shipped before 5.7 stays vulnerable for its lifetime; Yubico announced no replacement program
[@yubico-ysa-2024-03]. No opened source gives a count of affected YubiKeys or Infineon chips.

## 2. Implementation-class failures in dominant libraries

### Heartbleed (OpenSSL, 2014)

Durumeric et al. estimated that 24 to 55% of HTTPS servers in the Alexa Top 1 Million were initially
vulnerable, including at least 44 of the Alexa Top 100 [@durumeric-heartbleed-2014]. The patch curve:

- Within 24 hours all but 5 of the Alexa Top 100 were patched; within 48 hours all vulnerable Top 500
  hosts were patched [@durumeric-heartbleed-2014].
- Two days after disclosure (2014-04-09) 11.5% of Alexa Top 1 Million HTTPS sites and 5.9% to 6.0% of all
  IPv4 HTTPS hosts were vulnerable [@durumeric-heartbleed-2014].
- Patching plateaued after about two weeks; by 2014-06-04 3.1% of Alexa sites and 1.9% of all HTTPS hosts
  remained vulnerable [@durumeric-heartbleed-2014].
- Vulnerable hosts clustered: over 50% were in 10 autonomous systems holding only 8.6% of HTTPS hosts, and
  single providers patching produced step drops (4.6% to 2.6% of IPv4 HTTPS hosts between 2014-04-22 and
  2014-04-23) [@durumeric-heartbleed-2014].
- Notification of 150,000 hosts raised patching by about 47% (39.5% vs 26.8% of contacts patched after
  eight days) [@durumeric-heartbleed-2014].

Re-keying lagged patching badly. Of Alexa sites vulnerable on April 9, only 10.1% replaced certificates
within a month, against 73% that patched; of those that replaced, only 19% revoked the old certificate and
14% reused the same private key. Across all Alexa HTTPS sites, 23% replaced and 4% revoked certificates
between April 9 and April 30 [@durumeric-heartbleed-2014]. Revocation still surged: GlobalSign revoked
56,353 certificates in two days, GoDaddy 243,823 over three months, and CloudFlare estimated mass
revocation would cost about $400,000 per month in CRL bandwidth [@durumeric-heartbleed-2014].

The long tail: SSL Pulse found 0.83% of trusted popular sites vulnerable in May 2014, 0.28% in May 2015,
0.10% in January 2017, 0.036% in January 2020 and 14 sites (0.010%) in June 2025
[@ssllabs-ssl-pulse-dataset]. Shodan counted about 200,000 Heartbleed-vulnerable services in January 2017,
2 years and 9 months after disclosure [@register-heartbleed-2017]. CISA added CVE-2014-0160 to its Known
Exploited Vulnerabilities catalog only on 2022-05-04 [@nvd-api-cve-records].

### Other library flaws (scale notes)

- goto fail (Apple SecureTransport, CVE-2014-1266): affected iOS 6.x and 7.x before 7.0.6 and OS X 10.9
  before 10.9.2; fixed in iOS 7.0.6, iOS 6.1.6 and OS X 10.9.2 [@langley-apple-gotofail-2014;
  @nvd-api-cve-records].
- GnuTLS CVE-2014-0092: a certificate verification bypass affecting "all gnutls versions"; anyone using
  certificate authentication in any GnuTLS version was affected [@gnutls-security-advisories].
- CurveBall (CVE-2020-0601, Windows CryptoAPI ECC certificate validation): CISA Emergency Directive 20-02
  (2020-01-14) required federal agencies to patch all affected endpoints within 10 business days (by
  2020-01-29) [@cisa-ed-20-02-2020]; CISA later listed it as known exploited (2021-11-03)
  [@nvd-api-cve-records].
- Psychic Signatures (CVE-2022-21449, Java ECDSA): any Java 15 to 18 before the April 2022 Critical Patch
  Update accepted forged ECDSA signatures; the bug came from a rewrite introduced in Java 15
  [@madden-psychic-signatures-2022]. Exposure was narrowed by adoption: in early 2022 more than 48% of
  monitored production applications ran Java 11 and 46.45% Java 8, and only 2.7% ran any non-LTS release
  [@newrelic-java-ecosystem-2022].
- NSS BigSig (CVE-2021-43527): fixed in NSS 3.73.0; the vulnerable code was checked in in 2003 and became
  exploitable after refactoring in June 2012, despite years of fuzzing and static analysis
  [@project-zero-bigsig-2021; @nvd-api-cve-records].

### Terrapin (SSH, 2023)

An October 2023 IPv4 scan covered 15.164 million SSH servers; 71.6% supported at least one affected
encryption mode and 63.2% preferred one [@baumer-terrapin-2024]. The project site gives a different
headline figure, "at least 77%" [@terrapin-site-2023]. The researchers disclosed to 33 vendors in October
and November 2023, published on 2023-12-18, and by February 2024 28 vendors had shipped the countermeasure;
a scan on 2024-01-05 showed more than 3.4 million servers patched [@baumer-terrapin-2024]. Derived: 3.4
million is about 22% of the 15.164 million servers in the October scan, roughly 18 days after disclosure
(different scans, so approximate). Because the fix needs both client and server to be patched, a patched
server talking to an unpatched client is still vulnerable [@terrapin-site-2023].

### xz-utils backdoor (2024)

Malicious code was in the upstream release tarballs of xz 5.6.0 and 5.6.1 [@openwall-xz-backdoor-2024;
@cisa-xz-alert-2024]. It was caught before reaching stable enterprise releases: "xz 5.6.0 and 5.6.1 have
not yet widely been integrated by linux distributions, and where they have, mostly in pre-release
versions" [@openwall-xz-backdoor-2024]. Exposure windows by distribution: openSUSE Tumbleweed and MicroOS
shipped it from March 7 to March 28, 2024, while SUSE Linux Enterprise and Leap did not
[@opensuse-xz-2024]; Kali from March 26 to March 29 [@kali-xz-2024]; Arch Linux installation media,
virtual machine images and container images built between 2024-02-24 and 2024-03-28 [@archlinux-xz-2024];
Fedora 40 beta and Fedora Rawhide received affected versions [@redhat-xz-fedora-2024]. CISA advised
downgrading to an uncompromised version such as 5.4.6 [@cisa-xz-alert-2024].

### Zerologon (CVE-2020-1472, 2020)

The flaw in the Netlogon protocol's custom use of AES-CFB8 let an unauthenticated attacker on the network
take over a Windows domain controller; Microsoft's August 2020 patch on all domain controllers was
sufficient, with enforcement tightened in February 2021 [@secura-zerologon-2020]. CISA's Emergency
Directive 20-04 (2020-09-18) gave federal agencies until 2020-09-21 to patch every domain controller or
remove it from the network, citing that the flaw remained unpatched more than 30 days after the update
[@cisa-ed-20-04-2020]. No opened source publishes a Zerologon patch curve (see Gaps).

### Market share of cryptographic libraries

No opened source gives a market or dependency share for OpenSSL, BoringSSL, SChannel, NSS, Java or Go
crypto, or libsodium. The nearest proxy is Heartbleed: at least 72.7% of a 2014 SSL Pulse sample that
supported TLS 1.1 or 1.2 ran known-vulnerable (OpenSSL-based) web servers [@durumeric-heartbleed-2014].

## 3. Protocol and primitive deprecation curves

- FREAK (RSA export, March 2015): at announcement 36.7% of HTTPS servers with browser-trusted certificates,
  9.6% of Alexa Top 1 Million HTTPS servers and 26.3% of all HTTPS servers accepted export RSA; a week
  later the tracker showed 6.5%, 8.5% and 11.8% [@freakattack-tracking-2015]. SSL Pulse: 11.8% of trusted
  sites in May 2015, 5.4% in July 2016, 2.8% in January 2018, 0.055% in June 2025
  [@ssllabs-ssl-pulse-dataset].
- Logjam (DHE export, May 2015): 8.4% of Top 1 Million domains and 3.4% of browser-trusted HTTPS servers
  supported export Diffie-Hellman at disclosure [@adrian-logjam-2015; @weakdh-site-2015]; assuming the
  single most common 1024-bit prime used by web servers were broken, connections to 18% of Top 1 Million
  HTTPS domains would be exposed, and a second prime would expose 66% of VPN servers and 26% of SSH servers,
  a measure of how concentrated parameter reuse makes an assumed break [@weakdh-site-2015]. SSL
  Pulse: 6.3% in July 2015, 3.4% in July 2016, 1.8% in January 2018, 0.027% in June 2025
  [@ssllabs-ssl-pulse-dataset].
- DROWN (SSLv2, March 2016): 33% of all HTTPS servers (11.5 million) and 22% of those with browser-trusted
  certificates were vulnerable, mostly through key reuse with SSLv2-enabled services; 17% of 36
  million HTTPS servers still supported SSLv2 [@aviram-drown-2016; @drownattack-site]. SSL Labs estimated
  1.2% vulnerable in 2019 [@drownattack-site]. SSL Pulse: 7.8% in July 2016, 2.9% in January 2018, 0.90% in
  January 2020, 0.18% in May 2022 [@ssllabs-ssl-pulse-dataset].
- SSLv3 / POODLE (October 2014): SSL Pulse support fell from 97.9% (October 2014) to 60.6% (November 2014),
  50.4% (January 2015), 29.0% (January 2016), 9.7% (September 2018), 6.2% (January 2020) and 1.0% (June
  2025) [@ssllabs-ssl-pulse-dataset]. Google cited 65% of sites having disabled SSLv3 by September 2015
  [@google-disabling-sslv3-rc4-2015]. RFC 7568 (June 2015) requires that SSLv3 not be used [@rfc7568].
- RC4: RFC 7465 (February 2015) prohibits RC4 suites [@rfc7465]. Firefox usage fell from about 27% of TLS
  transactions at the end of 2014 to 0.08% by September 2015, and Firefox 44 (January 2016) stopped
  offering it by default even in TLS fallback [@mozilla-deprecating-rc4-2015]. Server support lagged far behind client use: SSL
  Pulse RC4 support was 56.3% (October 2013), 51.2% (February 2015), 37.1% (January 2016), 25.5% (February
  2017), 10.8% (January 2020), 5.1% (June 2022), 2.1% (June 2025) [@ssllabs-ssl-pulse-dataset].
- SHA-1 certificates: Chrome announced a gradual sunset on 2014-09-05 [@google-sunsetting-sha1-2014]; CAs
  were to stop issuing SHA-1 SSL certificates by 2016-01-01 (WoSign was caught backdating to evade this)
  [@mozilla-wosign-startcom-2016]; Firefox telemetry saw SHA-1 use fall from 3.5% to 0.8% between May and
  October 2016 [@mozilla-phasing-out-sha1-2016]; Chrome 56 (January 2017) removed support
  [@google-sha1-chrome-2016]. SSL Pulse share of trusted sites with SHA-1 RSA signatures: 98.8% (January
  2014), 85.2% (September 2014), 44.8% (May 2015), 13.2% (January 2016), 7.5% (May 2016), 1.5% (January
  2017), none after [@ssllabs-ssl-pulse-dataset].
- TLS 1.0 and 1.1: in October 2018 only 0.5% of Chrome HTTPS connections used them, and Chrome and Firefox
  announced removal for early 2020 [@google-modernizing-transport-2018; @mozilla-removing-old-tls-2018];
  RFC 8996 formally deprecated both in March 2021 [@rfc8996]. Servers kept them enabled: SSL Pulse TLS 1.0
  support was 99.7% (January 2015), 73.0% (October 2018), 62.9% (January 2020), 46.9% (April 2021), 36.5%
  (June 2022), 23.5% (June 2025) [@ssllabs-ssl-pulse-dataset].
- 3DES (Sweet32, 2016): 3DES was supported by about 86 to 87% of HTTPS servers and used in roughly 1 to 2%
  of browser connections; 1.2% of servers would pick 3DES with a modern browser [@bhargavan-sweet32-2016].

## 4. PKI, root CA and key-custody compromises

- DigiNotar (2011): first breached on 2011-06-17, first rogue certificate on 2011-07-10, detected
  2011-07-19; a non-exhaustive 531 rogue certificates were identified; OCSP logs for the rogue
  *.google.com certificate showed 298,140 unique IP addresses, almost all in Iran, "a very rough
  approximation" of about 300,000 users; all DigiNotar CAs were removed from trust lists, all qualified and
  PKIoverheid certificates were revoked, the Dutch state took operational control on 2011-09-03 and the
  company was declared bankrupt on 2011-09-20 [@foxit-black-tulip-update-2012]. PKIoverheid certificates
  had been used for citizen authentication, vehicle registration and real-estate registration
  [@foxit-black-tulip-update-2012]; the Dutch government first asked Mozilla to keep them trusted, then
  rescinded that assessment [@mozilla-diginotar-2011].
- Comodo (March 2011): a compromised registration authority account issued 9 certificates across 7
  domains, all revoked on discovery [@comodo-incident-report-2011].
- TURKTRUST (January 2013): two mis-issued intermediate certificates, at least one used for
  man-in-the-middle traffic management [@mozilla-turktrust-2013].
- CNNIC / MCS (March 2015): an intermediate held by MCS Holdings was installed in a man-in-the-middle proxy
  [@google-cnnic-2015]; Mozilla stopped trusting CNNIC certificates with notBefore on or after 2015-04-01
  [@mozilla-cnnic-2015].
- WoSign / StartCom (2016): backdated SHA-1 certificates and undisclosed acquisition of StartCom; Mozilla
  and Chrome 56 distrusted certificates issued after 2016-10-21 [@mozilla-wosign-startcom-2016;
  @google-wosign-startcom-2016].
- Symantec (2017 to 2018): at least 30,000 certificates were reported misissued [@tetelman-symantec-scan-2018].
  Chrome 66 (2018-04-17) distrusted certificates issued before 2016-06-01; Chrome 70 (October 2018)
  distrusted the rest of the old infrastructure, which moved to DigiCert by 2017-12-01
  [@google-symantec-distrust-2017]. A February 2018 scan of about 1.98 million hostnames found 11,510
  hosts that would break under Chrome 66 and 91,627 under Chrome 70 [@tetelman-symantec-scan-2018]. Mozilla
  saw roughly 1% of the top one million sites still on certificates Firefox 60 would distrust in March
  2018, and "well over 1%" still on certificates to be distrusted in October 2018, which led it to delay
  full distrust from Firefox 63 to Firefox 64 [@mozilla-symantec-distrust-2018; @mozilla-symantec-delay-2018].
- Let's Encrypt CAA bug (2020): 3,048,289 certificates (about 2.6% of active certificates) were affected;
  1,706,505 were confirmed replaced and revoked before the 2020-03-05 03:00 UTC deadline, more than 1.7
  million having been replaced in under 48 hours; more than 1 million were not replaced, and Let's Encrypt
  chose not to revoke them by the deadline [@letsencrypt-caa-revoking-2020; @letsencrypt-caa-bug-2020].
  Derived: about 56% of affected certificates were replaced within about five days of the bug's discovery.
- Entrust (2024): Chrome announced on 2024-06-27 that certificates chaining to Entrust roots with an
  earliest SCT after 2024-11-11 would no longer be trusted, citing six years of compliance failures;
  blocking began around 2024-11-12 [@google-entrust-distrust-2024].
- Microsoft Storm-0558 (2023): a Microsoft consumer signing key created in 2016, due to be retired in March
  2021 but kept in service, was used to forge tokens for Exchange Online mailboxes of 22 organizations and
  503 related personal accounts; about 60,000 State Department emails were downloaded; Microsoft had
  stopped manual key rotation in 2021 and could not show the Board how the key was obtained
  [@csrb-storm-0558-2024].
- RSA SecurID (2011): after attackers used stolen SecurID data against Lockheed Martin, RSA offered to
  replace tokens for nearly all customers [@wired-rsa-securid-2011]; Ars Technica reported this covered
  virtually all of the 40 million tokens in use [@ars-rsa-securid-2011]. The replacement cost could not be
  verified from an opened source.
- Gemalto SIM keys (2015 report): Gemalto made about 2 billion SIM cards a year for some 450 wireless
  providers; The Intercept reported GCHQ and NSA operations to obtain SIM encryption keys
  [@intercept-gemalto-2015]. Gemalto's own findings could not be opened (see Gaps).
- Microsoft Secure Boot 2011 certificates (live re-keying): the Microsoft Corporation KEK CA 2011 expires on
  2026-06-24, the Microsoft UEFI CA 2011 on 2026-06-27, and the Windows Production PCA 2011 on 2026-10-19;
  devices without the 2023 replacements keep booting but can no longer receive new boot-level security
  protections, and some need OEM firmware updates [@microsoft-secure-boot-expiry-2026]. No opened source
  reports the share of devices already updated.
- PKfail (2024): a platform key leaked on GitHub in December 2022 was found on 215 devices; in total nearly
  500 device models used test platform keys marked "DO NOT TRUST" or "DO NOT SHIP"
  [@ars-pkfail-2024; @certcc-pkfail-2024].

## 5. Remediation statistics (calibration summary)

Documented points first; "derived" rows are this corpus's arithmetic on the quoted figures.

| Case | Exposed at start | Time to about 50% fixed | Time to about 90% fixed | Residual |
| --- | --- | --- | --- | --- |
| Debian PRNG, SSL servers [@yilek-debian-keys-2009] | 751 of ~50,000 hosts (1.5%) | not reached quickly; flat curve | not reached in 6 months | 30% of hosts still vulnerable at ~6 months; 0.03% of all TLS hosts in 2012 [@heninger-mining-ps-qs-2012] |
| Heartbleed, Alexa Top 1M [@durumeric-heartbleed-2014] | 24 to 55% | under 2 days (11.5% at day 2; derived) | about 2 months (3.1% at day 58; derived 87 to 94%) | 0.28% of SSL Pulse sites after 1 year; 0.010% after 11 years [@ssllabs-ssl-pulse-dataset] |
| Heartbleed certificate replacement [@durumeric-heartbleed-2014] | vulnerable Alexa sites | not reached | not reached | 10.1% replaced in a month; 19% of those revoked |
| FREAK, browser-trusted [@freakattack-tracking-2015] | 36.7% | under 1 week (6.5%; derived 82% fixed) | slow tail | 0.055% of SSL Pulse sites in 2025 |
| SSLv3 after POODLE [@ssllabs-ssl-pulse-dataset] | 97.9% | about 3 months (50.4%) | about 47 months (9.7%) | 1.0% after 10.7 years |
| SHA-1 certificates after Chrome plan [@ssllabs-ssl-pulse-dataset] | 85.2% | about 8 months (44.8%) | about 20 months (7.5%) | about 1.5% at enforcement |
| RC4 after RFC 7465 [@ssllabs-ssl-pulse-dataset] | 51.2% | about 24 months (25.5%) | about 7.3 years (5.1%) | 2.1% after 10.3 years |
| TLS 1.0 after removal announcements [@ssllabs-ssl-pulse-dataset] | 73.0% | about 44 months (36.5%) | not reached | 23.5% after 6.6 years |
| DROWN [@aviram-drown-2016; @ssllabs-ssl-pulse-dataset] | 33% of all HTTPS (22% trusted) | SSL Pulse tail halves roughly yearly (7.8% to 2.9% in 18 months) | | 0.18% (2022) |
| Let's Encrypt CAA [@letsencrypt-caa-revoking-2020] | 3,048,289 certs | about 5 days (56%; derived) | not reached | over 1 million not replaced, left unrevoked |
| ROCA, Estonia [@ria-estonia-id-crisis-2017; @ria-estonia-renewed-2018] | 760,000 cards | about 5 weeks (327,000, "almost half") | not reached | 494,000 renewed at 5 months; ~300,000 revoked |
| Terrapin [@baumer-terrapin-2024] | 71.6% of 15.164M SSH servers | | | 3.4M patched at ~18 days (~22% of servers; derived) |
| Weak RSA keys in devices [@hastings-weak-keys-ietf98-2017] | 0.5% of HTTPS hosts (2012) | no patch-driven decline | | decline only via device churn |

Patterns that recur across cases:

1. Patching a server is fast at the head and very slow at the tail. A small number of large operators fix
   most exposure within days (Heartbleed Top 100 within 24 hours, provider step drops), then the curve
   flattens after about two weeks [@durumeric-heartbleed-2014].
2. Re-keying is far slower than patching. Heartbleed certificate replacement ran at about one seventh of
   the patch rate in the first month, and some replacements kept the compromised key
   [@durumeric-heartbleed-2014]; Debian weak keys were still being certified years later
   [@heninger-mining-ps-qs-2012].
3. Deprecations driven by clients complete only when clients enforce. SHA-1 certificates reached about 1.5%
   by the Chrome 56 cut-off; RC4 and TLS 1.0 server support, which clients simply stopped using rather than
   punishing, persisted for years [@ssllabs-ssl-pulse-dataset].
4. Hardware and embedded keys that cannot be updated decline only with device turnover (weak-key devices,
   pre-5.7 YubiKeys, unrenewed Estonian cards) [@hastings-weak-keys-ietf98-2017; @yubico-ysa-2024-03;
   @ria-estonia-renewed-2018].
5. Hard deadlines force a split: in both the Let's Encrypt CAA case and Estonia, about half to two thirds
   of affected credentials were replaced by the deadline and the rest were either revoked (Estonia) or
   left in place (Let's Encrypt) [@letsencrypt-caa-bug-2020; @ria-estonia-renewed-2018].

## 6. Where sources disagree

- Heartbleed initial exposure: Durumeric et al. bound it at 24 to 55% of Alexa Top 1 Million HTTPS sites
  and note that Codenomicon had speculated 66% [@durumeric-heartbleed-2014]. Netcraft's widely cited 17.5%
  could not be opened.
- ROCA scale: about 760,000 confirmed keys [@crocs-roca-2017] vs at least 1 billion affected chips
  [@ria-roca-lessons-2018]; different units.
- Estonian affected cards: about 760,000 [@ria-estonia-renewed-2018; @postimees-id-suspend-2017] vs around
  800,000 [@ria-estonia-id-crisis-2017; @ria-roca-lessons-2018].
- Terrapin share: 71.6% (paper) vs at least 77% (project site) [@baumer-terrapin-2024; @terrapin-site-2023].
- Psychic Signatures affected versions: Oracle's first advisory listed Java 7, 8 and 11 as well; Oracle
  then told the researcher only 15 to 18 were affected [@madden-psychic-signatures-2022].

## Gaps and open questions

- Netcraft's 2014 Heartbleed figure (17.5% of SSL sites) and its revocation tracking: archive pages
  redirect and could not be opened.
- No opened source counts Juniper ScreenOS devices in the field, YubiKey 5 units below firmware 5.7, or
  Infineon chips affected by EUCLEAK.
- Android SecureRandom Bitcoin theft amounts (2013) and the Wintermute / Profanity loss (2022) could not be
  verified from an opened source.
- Zerologon patch curve (share of domain controllers patched over time) not found in an opened source;
  only CISA's deadlines.
- Market or dependency share of TLS and crypto libraries (OpenSSL, BoringSSL, SChannel, NSS, Java, Go,
  libsodium) not found.
- RSA SecurID replacement cost (often cited as $66 million) could not be opened: SEC EDGAR refused automated
  access.
- Gemalto's own 2015 investigation findings, Ledger Donjon's 2019 HSM research, and any payment HSM vendor
  concentration data could not be opened.
- Microsoft has not published, in an opened source, what share of Windows devices had received the 2023
  Secure Boot certificates before the June 2026 expiries.
- Shadowserver or other longitudinal Terrapin re-scans after January 2024 were not found.
- SSL Pulse stopped publishing monthly data after November 2024 except two May and June 2025 snapshots, and
  its DROWN field reads 0 from June 2022 onward, which looks like a retired test rather than zero exposure.
  Its SHA-1 count drops to 0 from February 2017, plausibly because SHA-1 sites stopped counting as trusted.
- Durumeric et al. was opened as a PDF from the author's site; the Hastings et al. 2016 paper itself
  could not be opened, so its findings here come from the authors' IETF 98 slides.
