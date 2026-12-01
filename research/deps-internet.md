# Internet and enterprise dependencies

What the internet and enterprise layer is built on, primitive by primitive: which algorithms each
protocol or system uses and in what role, how widely each algorithm is deployed, how long keys and
certificates live, how far post-quantum migration has gone, and how long past replacements took.
Measurements are dated; all were read on 2026-12-01.

Roles used throughout: **key establishment** (KEX), **signature/authentication**, **bulk
encryption**, **hashing/integrity**, **randomness**, and **trust anchor** (a long-lived key that
everything else chains to).

## Key numbers

- **Post-quantum TLS traffic.** Hybrid ML-KEM protected 52% of human web traffic to Cloudflare by
  2 December 2025 [@cloudflare-radar-yir-2025] and over 65% by April 2026 [@cloudflare-pq-roadmap-2026].
  Client support went from under 3% at the start of 2024 to over 60% in February 2026, but only
  about 10% of origins could use it [@cloudflare-radar-origin-pq-2026].
- **Top sites.** On 13 June 2026, 358,115 of 819,002 responding top-1M sites (0.44) negotiated
  X25519MLKEM768, 231,406 (0.28) classical X25519 and 38,453 (0.047) P-256 [@helme-top1m-2026].
  F5 Labs found 54% of the top 1M supporting PQ key exchange [@f5-labs-pqc-web-2026].
- **Origins at the IP level.** Only 0.091 of HTTPS origins and 0.0739 of LDAPS servers support PQC,
  and under 0.01 for every other TLS-based protocol tested [@haque-pqc-tls-2026].
- **Web PKI authentication is entirely classical.** ECDSA leaf keys (340,498 sites, 0.53) overtook
  RSA (306,042, 0.47) on the top 1M [@helme-top1m-2026], while more than 65% of all CT-logged
  certificates are still RSA [@cloudflare-ct-insights-2025]. Chrome has no immediate plan to admit
  post-quantum X.509 certificates [@google-quantum-safe-https-2026].
- **One CA dominates.** Let's Encrypt issues more than 66% of certificates
  [@cloudflare-ct-insights-2025] and serves 64.7% of websites [@w3techs-ssl-ca-2026].
- **Certificate lifetimes are collapsing.** 398 days became 200 days on 15 March 2026, becoming
  100 days in 2027 and 47 days in 2029 [@digicert-47-days-2025; @cabforum-sc081v3-2025].
- **SSH.** 45.2% of 1.52 million SSH hosts support PQ key exchange [@haque-pqc-ssh-2026], four
  years after OpenSSH made it the default [@openssh-pq-page].
- **DNSSEC.** 40.35% of users validate (plus 9.17% partial) [@apnic-dnssec-validation-2026]. KSKs
  are 0.57 ECDSA P-256 and 0.39 RSA/SHA-256; 0.90 of RSA zone-signing keys are 1024-bit
  [@dnssec-tools-stats-2026]. The root trust anchor is RSA [@iana-root-anchors].
- **Email.** Almost half of DKIM keys on top domains were 1024 bits or less in mid-2024
  [@heise-dkim-2025]; MTA-STS is on 0.7% of the top 1M [@uriports-mta-sts-2026].
- **Secure Boot.** Microsoft's three 2011 Secure Boot CAs reached their expiry dates on 24 June,
  27 June and 19 October 2026 [@microsoft-secure-boot-2026].

## TLS and the Web PKI

### Primitive roles

| Role | Primitive in use | Evidence |
| --- | --- | --- |
| Key establishment | X25519MLKEM768 hybrid, X25519, ECDH P-256 | [@helme-top1m-2026] |
| Server authentication | ECDSA and RSA leaf keys, chained to RSA or ECDSA roots | [@helme-top1m-2026; @cloudflare-ct-insights-2025] |
| Trust anchor | Root stores of Apple, Microsoft, Mozilla NSS (and derivatives), Chrome | [@ma-tracing-roots-2021; @mozilla-root-ca-lifecycles] |
| Integrity of issuance | Certificate Transparency SCTs (at least two, from distinct operators for Chrome) | [@chrome-ct-policy; @apple-ct-policy] |
| Revocation | CRLs; Let's Encrypt turned OCSP off on 6 August 2025 | [@letsencrypt-ocsp-eol-2025] |

### Key exchange and post-quantum status

Hybrid post-quantum key agreement is now the default in the main clients: Chrome 131+, Firefox
132+ on desktop and 145+ on Android, Safari 26+ (system-wide in iOS 26 and macOS Tahoe 26), and in
OpenSSL 3.5.0+, Go 1.24+ and Java 27+ [@cloudflare-pqc-client-support]. Chrome moved from the Kyber
codepoint (0x6399) to ML-KEM (0x11EC) in Chrome 131, having already enabled the Kyber hybrid for
100% of desktop clients [@google-kyber-to-mlkem-2024].

The client side is largely done; the server side is not. Measures by population:

| Population | PQ share | As of | Source |
| --- | --- | --- | --- |
| Human HTTPS requests to Cloudflare | 0.52 | 2025-12-02 | [@cloudflare-radar-yir-2025] |
| Human traffic to Cloudflare | over 0.65 | 2026-04 | [@cloudflare-pq-roadmap-2026] |
| Clients supporting PQ (Cloudflare) | over 0.60 (under 0.03 at start of 2024) | 2026-02 | [@cloudflare-radar-origin-pq-2026] |
| Top-1M sites supporting PQ | 0.54 | 2026 | [@f5-labs-pqc-web-2026] |
| Top-1M sites negotiating X25519MLKEM768 | 0.44 (358,115 of 819,002) | 2026-06-13 | [@helme-top1m-2026] |
| Origins behind Cloudflare able to prefer PQ | about 0.10 | 2026-02 | [@cloudflare-radar-origin-pq-2026] |
| Origins in Cloudflare's automatic KEX scan preferring PQ | about 0.33 (0.64 prefer X25519) | 2026-09 | [@cloudflare-origin-auto-kex-2026] |
| HTTPS origin servers (IP-level) | 0.091 | 2026 | [@haque-pqc-tls-2026] |
| LDAPS servers | 0.0739 | 2026 | [@haque-pqc-tls-2026] |
| Other TLS protocols (mail, RDP and others) | below 0.01 | 2026 | [@haque-pqc-tls-2026] |

X25519 sits under nearly everything: it is the classical half of X25519MLKEM768 and the second most
common group alone, so about 0.72 of responding top-1M sites negotiate a group that contains it
(derived from [@helme-top1m-2026]). PQ connections from Cloudflare to origins grew from about 25 to
45 billion per day [@cloudflare-origin-auto-kex-2026].

TLS 1.3 is now standard on popular sites: 576,464 top-1M sites negotiated it in June 2026, against
70,395 on TLS 1.2 (378,162 and 180,121 in 2022) [@helme-top1m-2026]. F5 Labs found 88,928 sites
(10.51% of responders) with no TLS 1.3 at all [@f5-labs-pqc-web-2026].

### Authentication and certificates

Server authentication has no post-quantum deployment. On the top 1M, ECDSA leaf keys rose from
165,438 to 340,498 sites between 2022 and 2026 while RSA fell from 392,191 to 306,042; 263,394 of
the RSA keys (0.86) are 2048-bit [@helme-top1m-2026]. Across everything logged in CT, which is
dominated by bulk issuance, more than 65% of certificates use RSA [@cloudflare-ct-insights-2025].

Chrome "has no immediate plan to add traditional X.509 certificates containing post-quantum
cryptography" to its root store. It is building Merkle Tree Certificates and a separate Chrome
Quantum-resistant Root Store, with Phase 3 dated Q3 2027 [@google-quantum-safe-https-2026;
@chrome-root-program-site]. Cloudflare targets PQ authentication for visitors via MTCs from mid-2027,
ML-DSA to origins from mid-2026, and full PQ security including authentication by 2029
[@cloudflare-pq-roadmap-2026].

### Lifetimes, issuance and revocation

| Item | Lifetime or interval | Source |
| --- | --- | --- |
| Max TLS certificate lifetime | 398 days, then 200 days from 2026-03-15, 100 days from 2027-03-15, 47 days from 2029-03-15 | [@digicert-47-days-2025; @cabforum-sc081v3-2025] |
| Domain validation reuse | 398 days falling to 10 days by 2029-03-15 | [@digicert-47-days-2025; @cabforum-sc081v3-2025] |
| Let's Encrypt default certificate | 90 days; 64 days from 2027-02-10; 45 days from 2028-02-16 (opt-in 45-day profile scheduled from 2026-05-13) | [@letsencrypt-90-to-45-2025] |
| Let's Encrypt authorization reuse | 30 days, falling to 7 hours by 2028 | [@letsencrypt-90-to-45-2025] |
| CT-logged certificates with 47 to 100 day durations | 0.92 | [@cloudflare-ct-insights-2025] |
| 90-day certificates served by top-1M sites | 508,049 | [@helme-top1m-2026] |
| Root CA key (Mozilla) | websites trust removed at 15 years of key age; about 10 years of use after 2 to 3 years to get included | [@mozilla-root-ca-lifecycles] |

Short lifetimes matter for a signature-algorithm break in two directions. They shorten how long a
forged or compromised certificate stays valid, and they mean the issuance machinery already
re-issues at scale: Let's Encrypt frequently issued ten million certificates per day in late 2025,
against one million per day in September 2018 [@letsencrypt-10-years-2025], and served 762 million
websites at the end of 2025, up from 492 million [@letsencrypt-eoy-2025].

Revocation is moving away from online checks. Let's Encrypt handled about 340 billion OCSP requests
per month at peak and turned OCSP off on 6 August 2025, publishing revocation only via CRLs
[@letsencrypt-ocsp-eol-2025].

### Concentration of trust

Nearly all user agents derive their roots from Apple, Microsoft or NSS. NSS derivatives fell behind
NSS by almost two years in some cases, and Microsoft removed 1024-bit RSA and MD5 roots two years
after Apple and NSS did, with Java later still [@ma-tracing-roots-2021]. On the issuance side,
Let's Encrypt issues more than 66% of logged certificates [@cloudflare-ct-insights-2025], is used by
64.7% of websites [@w3techs-ssl-ca-2026], and serves 302,116 of the top-1M responders (0.37)
[@helme-top1m-2026]. Sectigo-operated CT logs held the most certificates, 2.8 billion over three
months [@cloudflare-ct-insights-2025].

## SSH

| Role | Primitive | Evidence |
| --- | --- | --- |
| Key establishment | mlkem768x25519 (OpenSSH 10.0 default), sntrup761x25519 (9.0 default), curve25519, ECDH, finite-field DH | [@openssh-release-notes; @yurichev-ssh-survey-2024] |
| Host authentication | RSA (rsa-sha2-256/512, legacy ssh-rsa with SHA-1), Ed25519, ECDSA P-256 | [@yurichev-ssh-survey-2024] |
| User authentication | RSA moving to EdDSA | [@baumer-ssh-client-sigs-2025] |
| Post-quantum signatures | ssh-mldsa44-ed25519 enabled in OpenSSH 10.6 (2026-10-06) | [@openssh-release-notes] |

OpenSSH has used a hybrid post-quantum key exchange by default since 9.0 (April 2022)
[@openssh-pq-page], switched the default to mlkem768x25519-sha256 in 10.0 (April 2025), began
warning when a connection negotiates a non-PQ key agreement in 10.1 (October 2025), and enabled the
hybrid ML-DSA-44 plus Ed25519 signature in 10.6 [@openssh-release-notes]. The project cites 5 to 20
years until a cryptographically relevant quantum computer, with many expecting the mid-2030s
[@openssh-pq-page].

Deployment lags the defaults. In 2026, 45.2% of 1.52 million hosts on port 22 supported PQ key
exchange and 54.8% were classical-only; 39.9% of 27,012 organizations had PQ on at least one host
[@haque-pqc-ssh-2026]. A spring 2024 survey of about 65,000 random hosts found OpenSSH 7.4 as the
most common banner (16,467 hosts), sntrup761x25519 offered by 11,834 (about 0.18), and the 1024-bit
diffie-hellman-group1-sha1 still offered by 15,732 (about 0.24) [@yurichev-ssh-survey-2024]. Host
key algorithms offered in that survey: rsa-sha2-256 on about 0.98 of hosts, Ed25519 0.94, ECDSA
P-256 0.93, ssh-rsa (SHA-1) 0.81 and ssh-dss 0.03 (shares derived from counts over about 65,000)
[@yurichev-ssh-survey-2024]. These are offers, not negotiated choices.

The exposed population is large: over 14 million potentially vulnerable OpenSSH instances were
internet-facing in July 2024 [@qualys-regresshion-2024]. SSH user keys show their own weak tail: in
January 2025 a study found 98 broken short keys and 139 keys from weak randomness
[@baumer-ssh-client-sigs-2025].

## VPN and IPsec

| System | Key establishment | Authentication | Bulk / hash | PQ status | Source |
| --- | --- | --- | --- | --- | --- |
| IKEv2 / IPsec | (EC)DH plus up to seven additional key exchanges | certificates or PSK (algorithm shares unmeasured) | unmeasured | ML-KEM for IKEv2 in the RFC Editor queue (July 2026) | [@rfc9370; @ietf-ikev2-mlkem-draft] |
| WireGuard | Curve25519 ECDH, optional PSK | static Curve25519 keys | ChaCha20-Poly1305, BLAKE2s | PSK can be negotiated with KEMs (Mullvad default cme-mlkem) | [@wireguard-protocol; @mullvad-quantum-resistant-tunnels] |
| ExpressVPN Lightway | ML-KEM added to key establishment | unmeasured | unmeasured | ML-KEM in Lightway and its WireGuard; default "Automatic" is "usually (but not always) Lightway" | [@expressvpn-quantum-vpn] |

WireGuard's primitives are fixed by the protocol [@wireguard-protocol], so a Curve25519 break
reaches every tunnel that does not mix in a pre-shared key. The PSK is the hook commercial VPNs use
for post-quantum protection [@mullvad-quantum-resistant-tunnels].

Enterprise VPN appliances show how slowly re-keying and patching happen even under orders. CISA
told federal agencies to disconnect all Ivanti Connect Secure and Policy Secure appliances by
11:59 PM on 2 February 2024 and to revoke and reissue connected certificates, keys and passwords
[@cisa-ed-24-01-sd1-2024]. In April 2025 more than 5,113 unpatched Ivanti instances were still
reachable although fixes had existed since February, and Pulse Connect Secure 9.1x had been out of
support since 31 December 2024 [@securityweek-ivanti-2025]. These were not cryptographic breaks,
but they measure the response machinery a cryptographic break would rely on.

## Code signing, updates and platform roots

| System | Signature | Key or certificate lifetime | PQ status | Source |
| --- | --- | --- | --- | --- |
| UEFI Secure Boot (Microsoft CAs) | algorithm not captured | 2011 CAs expire 2026-06-24 (KEK), 2026-06-27 (UEFI CA), 2026-10-19 (Windows Production PCA) | replacements are 2023 CAs | [@microsoft-secure-boot-2026] |
| Publicly trusted code signing | RSA at least 3072 bits when RSA; key in hardware since 2023-06-01 | at most 460 days for certificates issued from 2026-03-01 | none | [@cabforum-code-signing-br] |
| Android APK | RSA 1024 to 16384 bits; ECDSA P-256, P-384, P-521 | signing key valid at least 25 years; Play requires validity past 2033-10-22 | none found | [@android-apk-v2; @android-app-signing] |
| Debian apt archive | RSA-4096 OpenPGP | 10 years (2025-03-30 to 2035-03-28) | none | [@debian-archive-signing-keys] |
| Firefox updates (MAR) | RSA-PKCS1-SHA384, 4096-bit | unmeasured | none | [@mozilla-mar-format] |
| Chrome extensions (CRX3) | RSA-PSS and ECDSA P-256 | unmeasured | none | [@chromium-crx3-proto] |
| Sigstore (Fulcio) | X.509 certificates tied to an OIDC email identity | 10 minutes | not captured | [@sigstore-fulcio-overview] |
| TUF | ed25519, ecdsa-sha2-nistp256 among named schemes | role-dependent | not captured | [@tuf-spec] |
| Apple iOS and iPadOS | all executable code signed with an Apple-issued certificate | unmeasured | not captured | [@apple-code-signing] |
| TPM | endorsement key is an RSA key pair | device lifetime | none | [@microsoft-tpm-fundamentals] |

**The Secure Boot 2011 CA expiry** is the live example of re-keying a platform root of trust across
the PCs that trust Microsoft's Secure Boot CAs. Microsoft Corporation KEK CA 2011 expired on 24 June 2026
(replaced by KEK 2K CA 2023), Microsoft UEFI CA 2011 on 27 June 2026 (replaced by UEFI CA 2023), and
Microsoft Windows Production PCA 2011 on 19 October 2026 (replaced by Windows UEFI CA 2023 in the DB) [@microsoft-secure-boot-2026]. Devices that never receive the new
certificates keep booting but "will no longer be able to receive new security protections for the
early boot process" [@microsoft-secure-boot-2026]. How many devices have been updated was not found.

Update-signing keys are long-lived by design. Android asks for signing keys valid at least 25 years,
and without Play App Signing a lost key ends the ability to update the app [@android-app-signing].
Key rotation exists from APK Signature Scheme v3 but is not recommended for Android 12 and earlier
[@android-apk-v3], and apps are told to sign with every scheme, v1 then v2 then v3
[@android-apk-signing-overview], so the oldest scheme's algorithms stay in the chain. Debian's archive keys are RSA-4096 with ten-year expiry
[@debian-archive-signing-keys]. Firefox 10 to 56 accepted only RSA-PKCS1-SHA1 update signatures
[@mozilla-mar-format]. The TPM endorsement key, which a trusted application needs before it can use the
TPM, is described by Microsoft as an RSA key pair [@microsoft-tpm-fundamentals].

## DNSSEC

| Role | Primitive | Share | Source |
| --- | --- | --- | --- |
| Trust anchor (root KSK) | RSA/SHA-256 (algorithm 8), all three root KSKs | 1.0 | [@iana-root-anchors] |
| KSK signatures | ECDSA P-256 (alg 13) / RSA-SHA256 (alg 8) / Ed25519 (alg 15) / others | 0.574 / 0.393 / 0.019 / 0.014 | [@dnssec-tools-stats-2026] |
| ZSK signatures (RSA zones) | RSA-1024 / RSA-2048 | 0.896 / 0.097 | [@dnssec-tools-stats-2026] |
| Validation | resolvers that validate | 0.4035 of users (0.0917 partial) | [@apnic-dnssec-validation-2026] |

Shares are derived from the survey counts: KSKs total 29,681,416 across the listed algorithms, of
which 17,028,489 are algorithm 13, 11,655,112 algorithm 8 and 573,685 algorithm 15; all RSA
algorithms together are 0.401 and all ECDSA 0.579 [@dnssec-tools-stats-2026]. The survey counts
29,994,995 domains with DS records and 4,627,889 DANE domains as of 1 December 2026
[@dnssec-tools-stats-2026]. No post-quantum DNSSEC algorithm appears.

Validation is uneven: 40.35% of users worldwide sit behind validating resolvers and 9.17% behind
partial ones, but only 28.35% in Northern America and 2.16% in Eastern Asia
[@apnic-dnssec-validation-2026].

**Root KSK lifetimes and rollovers.** KSK-2010 was a trust anchor from 15 July 2010 to 11 January
2019, about 8.5 years [@iana-root-anchors]. The first rollover, set for 11 October 2017, was
postponed because "a significant number of resolvers" were not ready and one widely used resolver
program was not updating the key automatically; ICANN estimated one in four internet users, 750
million people, could be affected [@icann-ksk-postponed-2017]. It went ahead on 11 October 2018
[@icann-ksk-2018-page]. KSK-2024 (key tag 38696, still algorithm 8) became a trust anchor on
18 July 2024 [@iana-root-anchors] and began signing on 11 October 2026 with no widespread
disruption [@icann-ksk-rollover-page-2026]; revocation of KSK-2017 is scheduled for January 2027
[@icann-ksk-completed-2026]. All three root KSKs use algorithm 8 [@iana-root-anchors], so the root
has rolled keys but never changed algorithm, which a break of RSA would require.

## Email

| Role | Primitive | Share | Source |
| --- | --- | --- | --- |
| Message signing (DKIM) | RSA, mostly 1024 or 2048 bits; Ed25519-SHA256 defined since 2018 | about 0.5 at or below 1024 bits; 0.0036 below 1024 | [@heise-dkim-2025; @sidn-dkim-2025; @rfc8463] |
| Transport (SMTP) | STARTTLS; certificate enforcement via MTA-STS | MTA-STS on 0.007 of top 1M, 0.54 of those enforcing | [@rfc8461; @uriports-mta-sts-2026] |
| Mail protocols over TLS | PQ key exchange | below 0.01 | [@haque-pqc-tls-2026] |

RFC 8301 (January 2018) set the DKIM floor at 1024-bit RSA with 2048 recommended, noting that "While
1024-bit signatures are common, stronger signatures are not" and that much longer keys do not fit in
one 256-octet DNS string [@rfc8301]. In mid-2024, about 475,000 of the top one million domains had a
DKIM record and almost half of the keys were 1024 bits or less [@heise-dkim-2025]; 1,726 of 476,617
records were shorter than 1024 bits [@sidn-dkim-2025], twelve years after CERT/CC told signers to
replace keys under 1024 bits [@cert-vu-268267-2012]. MTA-STS grew from 0.3% to 0.7% of the top 1M
between the 2024 and 2026 snapshots [@uriports-mta-sts-2026], so very few domains publish a policy
telling senders to refuse delivery without TLS and a trusted certificate [@rfc8461]. DANE, the
DNSSEC-based alternative, covers 4,627,889 domains in the DNSSEC-Tools survey
[@dnssec-tools-stats-2026].

S/MIME and OpenPGP shares were not measured here.

## Messaging

| System | Key establishment | Authentication | Bulk | PQ status | Source |
| --- | --- | --- | --- | --- | --- |
| Signal | X25519 plus Kyber (PQXDH); SPQR ratchet added | not captured | unmeasured | PQ key establishment 2023, Triple Ratchet rollout from October 2025 | [@signal-pqxdh-2023; @signal-spqr-2025] |
| iMessage (PQ3) | Kyber plus P-256 ECDH, periodic PQ rekeying | not captured | unmeasured | from iOS 17.4 (2024) | [@apple-imessage-pq3-2024] |
| WhatsApp | Signal Protocol; Noise Pipes with Curve25519, AES-GCM, SHA256 for transport | Signal Protocol identity key pairs | AES-GCM (transport) | none in whitepaper v10 (October 2026) | [@whatsapp-encryption-overview-2026] |
| Telegram (MTProto 2.0) | 2048-bit finite-field DH under an RSA-2048 server key | RSA-2048 | AES-256-IGE | none found | [@telegram-mtproto-auth-key; @telegram-mtproto-description] |
| MLS (RFC 9420) | X25519 (mandatory suite) | Ed25519 | AES-128-GCM, SHA-256 | none in mandatory suite | [@rfc9420] |
| Matrix (Olm) | Curve25519 | Curve25519 identity keys | AES-256-CBC, HMAC-SHA-256 | none found | [@matrix-olm-spec] |

WhatsApp is the largest single exposure: more than 3 billion monthly users in 2025
[@techcrunch-whatsapp-3b-2025], with a whitepaper dated 30 October 2026 that still describes a
classical Curve25519 design [@whatsapp-encryption-overview-2026]. Cloudflare Radar monitors
key-transparency logs for WhatsApp and Facebook Messenger transport [@cloudflare-radar-origin-pq-2026].
Signal and Apple added post-quantum key establishment against harvest-now-decrypt-later
[@signal-pqxdh-2023; @apple-imessage-pq3-2024]; PQ authentication was not found in either.

## Identity and authentication

| System | Primitive | Role | PQ status | Source |
| --- | --- | --- | --- | --- |
| OpenID Connect ID tokens | RS256 (RSA PKCS#1 v1.5, SHA-256) is mandatory and default | signature | none | [@oidc-core; @oidc-discovery] |
| WebAuthn / passkeys | EdDSA, ES256, RS256 recommended; ES256 then RS256 if the RP lists none | signature | none in recommended set | [@w3c-webauthn-l3] |
| Kerberos (Active Directory) | RC4 being retired from DC defaults by mid-2026; AES-SHA1 since Server 2008 | bulk / key derivation | symmetric | [@microsoft-beyond-rc4-2025] |
| US federal PIV cards | RSA 2048 or 3072 (3072 after 2030), RSA key transport | signature, key management | deferred to a future revision | [@nist-sp-800-78-5] |
| Windows AD CS | PQC targeted for early 2026 | certificate issuance | announced | [@microsoft-pqc-ga-2025] |

Passkeys are now a mass deployment. FIDO estimated 7 billion in use in October 2026
[@fido-7-billion-2026]; in May 2025, 48% of the top 100 websites supported them and 69% of surveyed
consumers had enabled one [@fido-world-passkey-day-2025]. The algorithm mix of those keys is not
published; the WebAuthn default is ES256 (ECDSA P-256) [@w3c-webauthn-l3]. OIDC requires every
provider to support RS256 [@oidc-core; @oidc-discovery], so every conforming identity provider can
sign tokens with RSA. Kerberos encryption types are symmetric; retiring RC4 from domain controller
defaults took about 18 years from AES availability [@microsoft-beyond-rc4-2025].

## Cloud KMS, operating systems and disk encryption

| System | Bulk / wrapping | Asymmetric options | PQ status | HSM | Source |
| --- | --- | --- | --- | --- | --- |
| AWS KMS | AES-256-GCM, envelope encryption; CTR_DRBG with AES-256 for randomness | ECC P-256/384/521, secp256k1, Ed25519 | ML-DSA-44/65/87, ML-KEM-512/768/1024 | FIPS 140-3 Level 3 | [@aws-kms-cryptography] |
| Google Cloud KMS | AES ("generally considered quantum-safe") | RSA and EC signing, flagged as quantum-susceptible | X-Wing hybrid KEM | not captured | [@gcp-kms-algorithms] |
| Azure Key Vault | 256-bit AES keys, described as quantum-resistant | RSA and EC only | none listed | FIPS 140-3 Level 3 (HSM Platform 2) | [@azure-key-vault-keys] |
| Windows (CNG, .NET 10) | n/a | classical plus PQC algorithms | GA November 2025 | n/a | [@microsoft-pqc-ga-2025] |
| Windows Schannel TLS | n/a | hybrid ML-KEM from KB5089573 | off by default | n/a | [@microsoft-windows-tls-pq-faq-2026] |
| BitLocker | XTS-AES 128 by default | TPM-held keys | symmetric | TPM | [@microsoft-bitlocker-configure; @microsoft-tpm-fundamentals] |
| LUKS | aes-xts-plain64 (default since cryptsetup 1.6.0) | n/a | symmetric | n/a | [@cryptsetup-faq] |
| FileVault | AES-XTS | n/a | symmetric | n/a | [@apple-filevault] |

The cloud data path is symmetric: AWS KMS encrypts with AES-256-GCM inside FIPS 140-3 Level 3 HSMs
and uses envelope encryption [@aws-kms-cryptography]. Asymmetric exposure enters at the edges, such
as the elliptic-curve customer keys AWS KMS also offers [@aws-kms-cryptography] and the RSA and EC
signing keys Google flags as quantum-susceptible [@gcp-kms-algorithms]. Windows shipped ML-KEM
and ML-DSA in November 2025 [@microsoft-pqc-ga-2025], but hybrid TLS in Schannel is "No not by
default; you must enable it" [@microsoft-windows-tls-pq-faq-2026].

## Wi-Fi and Bluetooth LE

WPA3 is mandatory for Wi-Fi CERTIFIED devices, and WPA3-Personal adds protection against password
guessing [@wifi-alliance-security]. The curves used by its SAE handshake were not verified from an
opened source. Bluetooth LE Secure Connections pairs with P-256 elliptic-curve key agreement and
AES-CMAC and encrypts with AES-CCM [@nist-sp-800-121r2-upd1]. No post-quantum mode was found for
either in the opened sources, and neither has measured deployment shares here.

## Replacement-time precedents

| Transition | Start | Milestone | Elapsed | Residual | Source |
| --- | --- | --- | --- | --- | --- |
| SHA-1 out of federal signatures | NIST policy, March 2006 | deprecated 2011, disallowed for signatures end of 2013 | 5 to 8 years | still widely used in 2017 | [@nist-hash-policy; @nist-hash-functions; @stevens-shattered-eprint-2017] |
| SHA-1 out of Web PKI | Chrome phase-out announced 2014 | Chrome 56 rejects SHA-1 certificates, end of January 2017 | about 3 years from announcement, about 11 from the 2006 policy | | [@google-shattered-2017; @chrome-sha1-2016] |
| SHA-1 everywhere | 2006 policy | phase-out deadline 2030-12-31 | about 25 years (planned) | | [@nist-sha1-retire-2022] |
| ssh-rsa (RSA/SHA-1) in OpenSSH | 8.2 notice, 2020-02-14 | default-off in 8.8, 2021-09-26 | 19 months | still offered by about 0.81 of hosts in 2024 | [@openssh-release-notes; @yurichev-ssh-survey-2024] |
| DSA in OpenSSH | default-off, 2015 | removed in 10.0, April 2025 | 10 years | ssh-dss offered by about 0.03 of hosts in 2024 | [@openssh-release-notes; @yurichev-ssh-survey-2024] |
| TLS 1.0 and 1.1 | TLS 1.2 recommended, 2008 | RFC 8996, March 2021 | 13 years | 106 top-1M sites on TLS 1.0 in 2026 | [@rfc8996; @helme-top1m-2026] |
| RC4 in TLS | | prohibited by RFC 7465, February 2015 | | | [@rfc7465] |
| RC4 in Kerberos | AES-SHA1 available, Windows Server 2008 | DC defaults change by mid-2026 | about 18 years | | [@microsoft-beyond-rc4-2025] |
| 1024-bit and MD5 roots | Apple and NSS purge, 2015 and 2016 | Microsoft 2 years later, Java later | 2+ years between root programs | NSS derivatives lag up to about 2 years | [@ma-tracing-roots-2021] |
| DNSSEC root KSK, first rollover | KSK-2017 published 2017-07-11 | rolled 2018-10-11 (planned 2017-10-11) | 1 year of delay | | [@icann-ksk-2018-page; @icann-ksk-postponed-2017] |
| DNSSEC root KSK, second rollover | KSK-2024 anchor from 2024-07-18 | signing from 2026-10-11 | about 27 months | KSK-2017 revoked January 2027 | [@iana-root-anchors; @icann-ksk-rollover-page-2026; @icann-ksk-completed-2026] |
| Weak DKIM keys | CERT/CC warning, 2012-10-24 | | | 1,726 sub-1024-bit keys in 2024 (12 years) | [@cert-vu-268267-2012; @sidn-dkim-2025] |
| Secure Boot 2011 CAs | named 2011 | expire June to October 2026 | about 15 years | update coverage unmeasured | [@microsoft-secure-boot-2026] |
| Let's Encrypt OCSP | shutdown announced December 2024 | off 2025-08-06 | about 8 months | | [@letsencrypt-ocsp-eol-2025] |
| PQ key exchange in OpenSSH | default from April 2022 | 0.452 of hosts support it in 2026 | 4 years | 0.548 classical-only | [@openssh-pq-page; @haque-pqc-ssh-2026] |
| PQ key exchange on the web | client support under 0.03, start of 2024 | over 0.60 of clients February 2026; over 0.65 of human traffic April 2026 | about 2 years | origins at 0.091 to 0.10 | [@cloudflare-radar-origin-pq-2026; @cloudflare-pq-roadmap-2026; @haque-pqc-tls-2026] |
| Ivanti VPN patching | fixes available, February 2025 | | 2 months | more than 5,113 unpatched on 2025-04-06 | [@securityweek-ivanti-2025] |

Three patterns recur. Defaults move in one or two release cycles, but the deployed base trails by
years (ssh-rsa, DSA, TLS 1.0, OpenSSH PQ). Trust anchors move slowest: root keys live 8.5 to 15
years and a root rollover was itself delayed a year. Centralised operators (Cloudflare, Let's
Encrypt, browser vendors) move a large share of traffic quickly, while the long tail of origins,
appliances and embedded keys does not.

## Disagreements

- **RSA vs ECDSA in the Web PKI.** More than 65% of CT-logged certificates use RSA (September 2025)
  [@cloudflare-ct-insights-2025], while ECDSA leads RSA 0.53 to 0.47 among top-1M leaf keys (June
  2026) [@helme-top1m-2026]. The first counts all issuance, the second what popular sites serve.
- **How post-quantum the web is.** Traffic-weighted: 0.52 to over 0.65 [@cloudflare-radar-yir-2025;
  @cloudflare-pq-roadmap-2026]. Top-site support: 0.54 [@f5-labs-pqc-web-2026] or 0.44 negotiated
  [@helme-top1m-2026]. Origins: about 0.10 [@cloudflare-radar-origin-pq-2026], 0.33 in a scanned
  Cloudflare cohort [@cloudflare-origin-auto-kex-2026], 0.091 at the IP level [@haque-pqc-tls-2026].
  The gap is consistent with traffic concentrating on a few PQ-capable front ends while the long
  tail of servers lags.
- **Let's Encrypt share.** 0.66 of issued certificates [@cloudflare-ct-insights-2025], 0.647 of
  websites [@w3techs-ssl-ca-2026], 0.37 of top-1M responders [@helme-top1m-2026].
- **Weak DKIM keys.** "Almost half" at or below 1024 bits [@heise-dkim-2025] vs 0.0036 strictly
  below 1024 bits [@sidn-dkim-2025]. Both appear to describe the same mid-2024 top-1M scan (about
  475,000 domains vs 476,617 records); they measure different thresholds, and together imply most
  weak keys sit at exactly 1024 bits.
- **SSH PQ share.** About 0.18 of about 65,000 random hosts offered sntrup761 in spring 2024
  [@yurichev-ssh-survey-2024] vs 0.452 of 1.52 million port-22 hosts in 2026
  [@haque-pqc-ssh-2026]. Different years, samples and methods.

## Gaps and open questions

- Cloudflare Radar's TLS 1.3 traffic share for 2025 and 2026: the Radar pages are rendered by
  JavaScript and were not readable.
- Current root counts and algorithm mixes for the Mozilla, Apple, Microsoft and Chrome root stores.
- The share of Windows devices that have received the 2023 Secure Boot certificates, and the
  signature algorithm of the 2011 and 2023 CAs.
- TPM endorsement key algorithm mix (RSA vs ECC) and device counts; the TCG EK profile URL returned
  404.
- WPA3 SAE group and curve details from a primary source; WPA3 deployment share.
- Algorithm shares of deployed passkeys, and RS256 prevalence among OIDC and JWT issuers.
- IKEv2 and commercial VPN post-quantum deployment shares; whether NordVPN and Mullvad enable PQ by
  default on every platform.
- The share of all registered domains that are DNSSEC-signed (the survey gives counts, not a
  denominator).
- S/MIME and OpenPGP algorithm shares; DKIM Ed25519 adoption.
- Signal and iMessage user counts; Matrix post-quantum plans.
- Chrome browser and Apple OS update-signing algorithms.
- AD CS post-quantum status after its early-2026 target.
- The 2005 SHA-1 attack date: the opened sources cite "the Wang et al. attack" and "eleven years"
  but not a primary date.
- Haque et al. (2026) abstracts do not give scan dates.

## Edges for the dependency graph

| Dependent | Dependency | Role | Share or weight | Source |
| --- | --- | --- | --- | --- |
| TLS key exchange (top-1M sites) | X25519MLKEM768 (ML-KEM-768 + X25519) | key establishment | 0.44 of responding sites | [@helme-top1m-2026] |
| TLS key exchange (top-1M sites) | X25519 alone | key establishment | 0.28 of responding sites | [@helme-top1m-2026] |
| TLS key exchange (top-1M sites) | ECDH P-256 | key establishment | 0.047 of responding sites | [@helme-top1m-2026] |
| TLS key exchange (human traffic) | ML-KEM-768 hybrid | key establishment | 0.52 (2025-12) to over 0.65 (2026-04) of Cloudflare human traffic | [@cloudflare-radar-yir-2025; @cloudflare-pq-roadmap-2026] |
| TLS key exchange (origin servers) | ML-KEM hybrid | key establishment | 0.091 of HTTPS origins; about 0.10 of Cloudflare origins | [@haque-pqc-tls-2026; @cloudflare-radar-origin-pq-2026] |
| TLS (other protocols: mail, RDP and others) | ML-KEM hybrid | key establishment | below 0.01 | [@haque-pqc-tls-2026] |
| TLS server authentication | ECDSA | signature | 0.53 of top-1M leaf keys | [@helme-top1m-2026] |
| TLS server authentication | RSA | signature | 0.47 of top-1M leaf keys; over 0.65 of CT-logged certificates | [@helme-top1m-2026; @cloudflare-ct-insights-2025] |
| TLS server authentication | RSA-2048 | signature | 0.41 of top-1M leaf keys | [@helme-top1m-2026] |
| Web PKI | Let's Encrypt (ISRG) | trust anchor | 0.66 of issuance; 0.647 of websites | [@cloudflare-ct-insights-2025; @w3techs-ssl-ca-2026] |
| Web PKI user agents | Apple, Microsoft, NSS root programs | trust anchor | nearly all user agents | [@ma-tracing-roots-2021] |
| Web PKI | Certificate Transparency logs | hashing/integrity | 2 SCTs required per certificate (Chrome, Apple) | [@chrome-ct-policy; @apple-ct-policy] |
| SSH key exchange | PQ hybrid (mlkem768x25519, sntrup761x25519) | key establishment | 0.452 of hosts | [@haque-pqc-ssh-2026] |
| SSH key exchange | diffie-hellman-group1-sha1 (1024-bit FFDH) | key establishment | offered by about 0.24 of hosts (2024) | [@yurichev-ssh-survey-2024] |
| SSH host authentication | RSA (rsa-sha2-256) | signature | offered by about 0.98 of hosts (2024) | [@yurichev-ssh-survey-2024] |
| SSH host authentication | Ed25519 | signature | offered by about 0.94 of hosts (2024) | [@yurichev-ssh-survey-2024] |
| SSH host authentication | ECDSA P-256 | signature | offered by about 0.93 of hosts (2024) | [@yurichev-ssh-survey-2024] |
| SSH host authentication | ssh-rsa (SHA-1) | hashing/integrity | offered by about 0.81 of hosts (2024) | [@yurichev-ssh-survey-2024] |
| SSH user authentication | RSA, EdDSA | signature | unmeasured (trend RSA to EdDSA) | [@baumer-ssh-client-sigs-2025] |
| IKEv2 / IPsec | (EC)DH plus additional key exchanges | key establishment | unmeasured | [@rfc9370] |
| IKEv2 / IPsec | ML-KEM | key establishment | unmeasured (RFC Editor queue) | [@ietf-ikev2-mlkem-draft] |
| WireGuard | Curve25519 | key establishment | 1.0 of WireGuard tunnels (fixed by protocol) | [@wireguard-protocol] |
| WireGuard | ChaCha20-Poly1305 | bulk encryption | 1.0 of WireGuard tunnels | [@wireguard-protocol] |
| WireGuard | BLAKE2s | hashing/integrity | 1.0 of WireGuard tunnels | [@wireguard-protocol] |
| Mullvad WireGuard | KEM-negotiated PSK, default method cme-mlkem | key establishment | unmeasured | [@mullvad-quantum-resistant-tunnels] |
| ExpressVPN Lightway | ML-KEM | key establishment | unmeasured | [@expressvpn-quantum-vpn] |
| UEFI Secure Boot (Windows PCs) | Microsoft 2011 and 2023 CAs | trust anchor | unmeasured | [@microsoft-secure-boot-2026] |
| Publicly trusted code signing | RSA at least 3072 bits | signature | unmeasured | [@cabforum-code-signing-br] |
| Android apps | RSA, ECDSA (APK v2/v3) | signature | unmeasured | [@android-apk-v2] |
| Debian apt | RSA-4096 OpenPGP | signature | 1.0 of archive signing keys (Debian 12 and 13) | [@debian-archive-signing-keys] |
| Firefox updates | RSA-4096 with SHA-384 | signature | unmeasured | [@mozilla-mar-format] |
| Chrome extensions | RSA-PSS, ECDSA P-256 | signature | unmeasured | [@chromium-crx3-proto] |
| Sigstore | OIDC identity (Fulcio) | trust anchor | unmeasured | [@sigstore-fulcio-overview] |
| TUF | Ed25519, ECDSA P-256 | signature | unmeasured | [@tuf-spec] |
| iOS and iPadOS executables | Apple code signing certificates | signature | 1.0 of executable code | [@apple-code-signing] |
| TPM attestation | RSA endorsement key | trust anchor | unmeasured | [@microsoft-tpm-fundamentals] |
| DNSSEC KSKs | ECDSA P-256 (alg 13) | signature | 0.574 of KSKs | [@dnssec-tools-stats-2026] |
| DNSSEC KSKs | RSA/SHA-256 (alg 8) | signature | 0.393 of KSKs | [@dnssec-tools-stats-2026] |
| DNSSEC KSKs | Ed25519 (alg 15) | signature | 0.019 of KSKs | [@dnssec-tools-stats-2026] |
| DNSSEC ZSKs (RSA zones) | RSA-1024 | signature | 0.896 of RSA ZSKs | [@dnssec-tools-stats-2026] |
| DNSSEC (all validation) | root KSK, RSA/SHA-256 | trust anchor | 1.0 | [@iana-root-anchors] |
| Internet users | DNSSEC-validating resolvers | trust anchor | 0.4035 of users (0.0917 partial) | [@apnic-dnssec-validation-2026] |
| DANE | DNSSEC | trust anchor | 4,627,889 domains | [@dnssec-tools-stats-2026] |
| DKIM | RSA at or below 1024 bits | signature | about 0.5 of keys (upper bound) | [@heise-dkim-2025] |
| DKIM | RSA below 1024 bits | signature | 0.0036 of records | [@sidn-dkim-2025] |
| DKIM | Ed25519 | signature | unmeasured | [@rfc8463] |
| MTA-STS | Web PKI certificates | trust anchor | 0.007 of top-1M domains | [@uriports-mta-sts-2026] |
| Signal | X25519 + Kyber (PQXDH), SPQR | key establishment | unmeasured | [@signal-pqxdh-2023; @signal-spqr-2025] |
| iMessage | Kyber + P-256 ECDH (PQ3) | key establishment | unmeasured | [@apple-imessage-pq3-2024] |
| WhatsApp | Curve25519 (Signal Protocol, Noise Pipes) | key establishment | 1.0 of more than 3 billion monthly users | [@whatsapp-encryption-overview-2026; @techcrunch-whatsapp-3b-2025] |
| Telegram | RSA-2048, 2048-bit DH | key establishment | unmeasured | [@telegram-mtproto-auth-key] |
| Telegram | AES-256-IGE | bulk encryption | unmeasured | [@telegram-mtproto-description] |
| MLS | X25519, Ed25519, AES-128-GCM (mandatory suite) | key establishment, signature, bulk encryption | unmeasured | [@rfc9420] |
| Matrix Olm | Curve25519, AES-256-CBC, HMAC-SHA-256 | key establishment, bulk encryption | unmeasured | [@matrix-olm-spec] |
| OpenID Connect | RS256 | signature | unmeasured (mandatory to support) | [@oidc-core; @oidc-discovery] |
| WebAuthn / passkeys | ES256 (ECDSA P-256) | signature | unmeasured (client default) | [@w3c-webauthn-l3] |
| Kerberos (Active Directory) | AES-SHA1 (RC4 retiring) | bulk encryption | unmeasured | [@microsoft-beyond-rc4-2025] |
| US federal PIV | RSA 2048 or 3072 | signature, key establishment | unmeasured | [@nist-sp-800-78-5] |
| AWS KMS | AES-256-GCM | bulk encryption | 1.0 of symmetric operations | [@aws-kms-cryptography] |
| AWS KMS | CTR_DRBG (AES-256) | randomness | unmeasured | [@aws-kms-cryptography] |
| AWS KMS | FIPS 140-3 Level 3 HSMs | trust anchor | 1.0 of KMS keys | [@aws-kms-cryptography] |
| Google Cloud KMS | X-Wing (ML-KEM-768 + X25519) | key establishment | unmeasured | [@gcp-kms-algorithms] |
| Azure Key Vault (asymmetric) | RSA, EC | signature | 1.0 of asymmetric key types | [@azure-key-vault-keys] |
| Windows Schannel TLS | ML-KEM hybrid | key establishment | unmeasured (off by default) | [@microsoft-windows-tls-pq-faq-2026] |
| BitLocker | XTS-AES 128 | bulk encryption | unmeasured (default) | [@microsoft-bitlocker-configure] |
| BitLocker | TPM | trust anchor | unmeasured | [@microsoft-tpm-fundamentals] |
| LUKS | AES-XTS | bulk encryption | unmeasured (default) | [@cryptsetup-faq] |
| FileVault | AES-XTS | bulk encryption | unmeasured | [@apple-filevault] |
| Wi-Fi CERTIFIED devices | WPA3 | key establishment | 1.0 of Wi-Fi CERTIFIED devices (mandatory) | [@wifi-alliance-security] |
| Bluetooth LE Secure Connections | P-256 ECDH | key establishment | unmeasured | [@nist-sp-800-121r2-upd1] |
| Bluetooth LE Secure Connections | AES-CCM | bulk encryption | unmeasured | [@nist-sp-800-121r2-upd1] |
