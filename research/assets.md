# Digital assets: cryptocurrencies, custody and their cryptographic exposure

Topic stem: `assets`. Facts: `research/facts/assets.json` (ids `a-`). Sources: `research/sources/assets.json`. Status as of 1 December 2026.

This corpus covers what is exposed in Bitcoin, Ethereum and other chains if their signature or hash cryptography fails. It also covers what each community has proposed or shipped in response, the history of real key and custody failures, and how earlier critical flaws were disclosed. It records outcomes and headline numbers only, never how any attack works. Market values are CoinGecko snapshots taken on 1 December 2026, in 2026 US dollars [@coingecko-markets-2026-12-01].

## 1. The five scenarios and what each touches

| Scenario | Assumed capability | What it reaches first |
| --- | --- | --- |
| A. Quantum key recovery | A CRQC derives private keys from public keys: slowly on slow-clock machines (neutral atom, ion trap), which are not expected to catch transactions in flight; in minutes on fast-clock ones (superconducting, silicon, photonic) [@babbush-ecc-cryptocurrency-whitepaper-2026] | Coins whose public key is already on-chain (at rest); with a fast machine, also coins whose key appears only when spent (on spend) |
| B. Classical break of secp256k1 ECDSA/Schnorr or Ed25519 | Anyone with the method recovers keys from public keys | Same exposure map as A at rest, on whichever curve is broken |
| C. SHA-256 weakness | Collisions or preimages become feasible | Script commitments, transaction and block identifiers, proof of work, address hashes, depending on which property fails |
| D. Weak or backdoored randomness | Keys or nonces from a flawed generator are predictable | Every wallet built with the affected software or device |
| E. Dominant wallet library, HSM or MPC failure | One implementation or signing pipeline is compromised | Every institution or user relying on it, whatever the underlying curve |

Bitcoin was 57.8% of a total crypto market capitalisation of about US$2.11 trillion on 1 December 2026: US$1,219.5 billion for BTC, US$206.4 billion for ETH, US$173.2 billion for USDT, US$68.9 billion for USDC, US$60.8 billion for XRP, US$43.6 billion for SOL, US$5.66 billion for ADA, US$0.73 billion for ALGO and US$0.083 billion for QRL [@coingecko-markets-2026-12-01].

## 2. Bitcoin exposure by output type

### 2.1 Which outputs are exposed, and when

Three Bitcoin script types put the public key in the output itself, so the coins are exposed from the moment they are received: P2PK (pay to public key), P2MS (bare multisig) and P2TR (Taproot, whose key path is an exposed key) [@chaincode-milton-shikhelman-2025]. P2PKH, P2SH, P2WPKH and P2WSH hide the key behind a hash while coins are at rest [@glassnode-quantum-exposed-supply-2026]. They lose that protection once an address has spent and still holds coins (address reuse), because the earlier spend published the key [@chaincode-milton-shikhelman-2025]. Two more routes expose keys: spends on forks such as Bitcoin Cash or Bitcoin Gold [@chaincode-milton-shikhelman-2025], and extended public keys (xpubs) and wallet descriptors shared off-chain [@bip360-p2mr].

Every script type reveals its key when spent. The on-spend window lasts while the transaction is unconfirmed or only recently mined [@chaincode-milton-shikhelman-2025]. Bitcoin targets one block about every 10 minutes [@chaincode-milton-shikhelman-2025]. Google's March 2026 paper gives settlement windows of about 400 milliseconds for Solana, about 12 seconds for Ethereum and about 10 minutes on average for Bitcoin [@babbush-ecc-cryptocurrency-whitepaper-2026].

BIP-360 says P2MR also protects against "future cryptanalytic approaches that may compromise the elliptic curve cryptography (ECC) used by Bitcoin" [@bip360-p2mr]. The at-rest exposure map below therefore applies to scenario B as much as to scenario A.

### 2.2 How many BTC: the estimates, dated

| As of | Source | Exposed BTC | What is counted |
| --- | --- | --- | --- |
| about 2020 (page dated 2024-10-26) | Deloitte | over 4 million (about 25%) | P2PK plus reused P2PKH only [@deloitte-quantum-bitcoin-blockchain] |
| mid-January 2025 | Project Eleven, via Chaincode | about 6.26 million | addresses with exposed public keys [@chaincode-milton-shikhelman-2025] |
| May 2025 | Chaincode Labs survey of estimates | 4 million to 10 million (25% to 50%) | range across published work [@chaincode-milton-shikhelman-2025] |
| block 900,000 (2025-06-06) | Presidio Bitcoin | about 6.5 million (about one third) | of which about 4.5 million from address reuse [@presidio-bitcoin-quantum-readiness-2026] |
| block 900,000 | Project Eleven Risq List | 6,359,206.73 | script type plus reuse [@projecteleven-risq-list-metrics-2026] |
| 2025-10-31 | Human Rights Foundation | 1.72 million dormant plus 4.49 million movable | [@hrf-quantum-threat-bitcoin-2025] |
| 2025-12-01 (block 925,992) | Project Eleven Risq List | 6,753,953.79 | [@projecteleven-risq-list-metrics-2026] |
| 2026-02 | CoinShares (Christopher Bendiksen) | about 1.6 million in P2PK; only about 10,200 large enough to move markets | [@theblock-coinshares-quantum-2026] |
| 2026-03-01 | BIP-361 authors | over 34% of all bitcoin | public key revealed on-chain [@bip-0361-pq-migration-sunset] |
| March 2026 | Google Quantum AI and coauthors | about 6.9 million | all protocols [@babbush-ecc-cryptocurrency-whitepaper-2026] |
| May 2026 | Project Eleven report | about 6.9 million (over US$560 billion) | [@theblock-projecteleven-qday-2026] |
| 2026-05-20 | Glassnode | 6.04 million (30.2%) | 1.92 million structural, 4.12 million operational [@glassnode-quantum-exposed-supply-2026] |
| 2026-11-30 (block 978,177) | Project Eleven Risq List | 7,222,274.85 | 5,290,032.47 from reuse [@projecteleven-risq-list-metrics-2026] |

**Where the sources agree.** Mainstream measurements from 2025 to 2026 cluster between 6.0 and 7.2 million BTC, roughly 30% to 36% of supply. Those that break out P2PK put it between 1.6 and 1.72 million BTC, and those that split the total attribute the larger part to address reuse.

**Where they disagree, and why.**

- *Same block, different counts.* At block 900,000 Presidio estimates about 6.5 million BTC, while Project Eleven's Risq List gives 6,359,206.73 BTC [@presidio-bitcoin-quantum-readiness-2026; @projecteleven-risq-list-metrics-2026].
- *Reuse heuristics.* Glassnode's operational exposure (4.12 million BTC in May 2026) is lower than Project Eleven's reuse figure (5.29 million BTC in November 2026). The two use different heuristics and are six months apart [@glassnode-quantum-exposed-supply-2026; @projecteleven-risq-list-metrics-2026].
- *The exposed stock is growing.* Project Eleven's own series rises from 6.36 million (block 900,000) to 6.75 million (December 2025) to 7.22 million BTC (November 2026) [@projecteleven-risq-list-metrics-2026].
- *Narrow definitions.* CoinShares argues that only about 10,200 BTC sit in P2PK addresses large enough to cause "appreciable market disruption". It counts more than 32,000 P2PK UTXOs averaging about 50 BTC each [@theblock-coinshares-quantum-2026].
- *Outliers.* Deloitte's older P2PK figure of about 2 million BTC [@deloitte-quantum-bitcoin-blockchain] is higher than every later measurement.

**By script type.**

| Script type | Chaincode, May 2025 | Risq List, 2026-11-30 | Others |
| --- | --- | --- | --- |
| P2PK | about 1,720,747 BTC (8.68% of value, 0.025% of UTXOs) | 1,714,926.98 BTC | Google: a little over 1.7 million, nearly 9%. HRF: 1.72 million. Presidio: 1.72 million across almost 36,000 addresses. CoinShares: about 1.6 million |
| P2TR | about 146,715 BTC (0.74% of value, 32.5% of UTXOs) | 216,905.87 BTC | Google: P2TR moved about 16.8 million BTC in 2025, 21.68% of transactions |
| P2MS | about 57 BTC (1.037% of UTXOs) | 409.53 BTC | |

Sources: [@chaincode-milton-shikhelman-2025; @projecteleven-risq-list-metrics-2026; @babbush-ecc-cryptocurrency-whitepaper-2026; @hrf-quantum-threat-bitcoin-2025; @presidio-bitcoin-quantum-readiness-2026; @theblock-coinshares-quantum-2026].

The three Risq List script-type figures sum to about 1.93 million BTC, close to Glassnode's 1.92 million BTC of structural exposure. The P2MS figures differ by an order of magnitude, which points to different classification of bare multisig.

**Who holds exposed coins.** Glassnode attributes 1.63 million BTC (8.1% of supply) of exposed balances to exchanges in its summary, and 1.66 million BTC (8.3%) later in the same article [@glassnode-quantum-exposed-supply-2026]. Both figures are recorded. The share of exchange-held BTC that is operationally safe fell from about 55% in 2018 to about 45% in 2026. Entity-level exposure varies widely:

- Coinbase: about 5% of its labeled balance is exposed.
- Binance: 85%. Bitfinex: 100%.
- Fidelity and CashApp: near 2%. Grayscale: about 50%. Robinhood and WisdomTree: 100%.
- US, UK and El Salvador government holdings: 0%.

These figures describe wallet practice, which the holders can change without any protocol upgrade [@glassnode-quantum-exposed-supply-2026; @presidio-bitcoin-quantum-readiness-2026].

**Dormant and Satoshi-era coins.** These coins cannot migrate themselves and are at the centre of the policy fight (section 3.4).

- Chaincode cites 600,000 to 1.1 million BTC of Satoshi-era holdings [@chaincode-milton-shikhelman-2025].
- Sergio Demian Lerner's Patoshi analysis says one early miner, presumed to be Satoshi, mined "close to 1.1M coins", and that 99.9% of Patoshi blocks are unspent [@lerner-patoshi-2019].
- Gregory Maxwell, quoted in the same post, disputed the single-miner reading and put the coins in question "more like 200k" [@lerner-patoshi-2019].
- HRF places Satoshi's estimated 1.1 million BTC in P2PK outputs [@hrf-quantum-threat-bitcoin-2025].
- Google says dormant quantum-vulnerable bitcoin across all script types may reach 2.3 million BTC [@babbush-ecc-cryptocurrency-whitepaper-2026].
- Chaincode cites a 2017 estimate of 2 to 3 million lost BTC, not all of them exposed [@chaincode-milton-shikhelman-2025].
- The Ethereum Foundation contrasts roughly 5% of Bitcoin's supply in early formats believed abandoned with about 0.1% for Ethereum [@ef-pq-ethereum-org-2026].

**Supply and UTXO set.**

- The 20 millionth bitcoin was mined at block 939,999 on 2026-03-09. At that point more than 95.2% of the 21 million cap had been issued, and the remaining 1 million BTC will take about 114 years to issue [@theblock-20m-bitcoin-2026].
- CoinGecko reports 20,119,840 BTC in circulation on 2026-12-01 [@coingecko-markets-2026-12-01].
- Chaincode put the UTXO set at about 190 million in May 2025 [@chaincode-milton-shikhelman-2025]. Presidio cites a 2025-05-18 report of 173.19 million UTXOs, in which 97.75% of value sat in 5,267,653 UTXOs [@presidio-bitcoin-quantum-readiness-2026].

### 2.3 Slow and fast machines (scenario A variants)

Google Quantum AI and coauthors estimate that secp256k1 key recovery could run "in minutes using fewer than half a million physical qubits" on superconducting hardware with a 0.1% physical error rate. That is around 9 minutes per key [@babbush-ecc-cryptocurrency-whitepaper-2026]. They describe two planning scenarios:

- **Scenario 1.** Fast-clock platforms (superconducting, silicon, photonic) make on-spend and at-rest attacks viable at about the same time.
- **Scenario 2.** Slow-clock platforms (neutral atom, ion trap) advance faster, so at-rest attacks arrive meaningfully sooner than on-spend attacks.

Under idealised assumptions, a primed fast-clock machine would succeed against a Bitcoin spend slightly less than 41% of the time, and against Litecoin (2.5-minute blocks) less than 3% of the time [@babbush-ecc-cryptocurrency-whitepaper-2026]. BIP-360's authors likewise judge early CRQCs unlikely to be fast enough for short-exposure attacks, which makes long-exposure preparation more urgent [@bip360-p2mr].

**Disagreement on machine size.** CoinShares (February 2026) says reversing one key within a day needs 13 million physical qubits [@theblock-coinshares-quantum-2026]. Google's estimate a month later is under 500,000 [@babbush-ecc-cryptocurrency-whitepaper-2026].

**Timing views.**

- Aggarwal et al. (2017), on their most optimistic projection, put a sub-10-minute break as early as 2027 [@aggarwal-quantum-attacks-bitcoin-2017].
- Chaincode reports that a third of surveyed experts gave at least 50% odds of a Bitcoin-capable CRQC between 2030 and 2035 [@chaincode-milton-shikhelman-2025].
- The EF Post-Quantum team says most engineering roadmaps place cryptographic relevance in the early-to-mid 2030s [@ef-pq-ethereum-org-2026].
- Project Eleven (May 2026) says Q-Day could come as early as 2030 [@theblock-projecteleven-qday-2026].

The largest public demonstration remains small. Project Eleven's 1 BTC Q-Day Prize went in April 2026 for breaking a 15-bit elliptic curve key, against Bitcoin's 256-bit keys [@coindesk-qday-prize-2026].

## 3. Bitcoin response options and their status (as of 2026-12-01)

As of April 2026 there was no agreed specification and no deployment timeline. The ecosystem "remains firmly in the first phase" of research and drafting [@presidio-bitcoin-quantum-readiness-2026]. Nothing below has been activated on Bitcoin mainnet.

### 3.1 Output type: BIP-360, Pay-to-Merkle-Root (P2MR)

BIP-360 proposes a soft-fork output that works like P2TR with the key-path spend removed, so no public key sits on-chain at rest [@bip360-p2mr]. It adds no post-quantum signature itself; it names ML-DSA and SLH-DSA as candidates that need scrutiny. It provides 128-bit collision and 256-bit preimage resistance [@bip360-p2mr].

Its history, from its changelog and the repository [@bip360-p2mr; @bitcoin-bips-commit-history-2026; @delving-major-bip360-update-2025]:

- BIP number assigned on 2024-12-18 under the name P2QRH.
- SQIsign dropped on 2025-01-20 over performance.
- Redesigned on 2025-07-07 as "a P2TR with the vulnerable key path spend removed".
- Moved to witness version 2 on 2025-07-20.
- Rewritten and renamed P2TSH (changelog dated 2025-09-17; announced on Delving Bitcoin on 2025-12-19).
- Renamed Pay-to-Merkle-Root on 2026-02-10.
- Merged into bitcoin/bips as a Draft on 2026-02-11.
- Depth-zero script trees made anyone-can-spend on 2026-06-18.
- Version 0.12.1 on 2026-07-24.

Authors: Hunter Beast, Ethan Heilman and Isabel Foxen Duke.

**Developer statements.**

- Pieter Wuille commented on naming only, "Neither is intended as an argument either for or against adoption of the BIP itself". He judged P2MR the more accurate name [@delving-major-bip360-update-2025].
- A Delving critic argued that the proposal "only 'fixes' a potential weakness in taproot", since P2WSH already avoids long exposure [@delving-major-bip360-update-2025].
- The BIP's own text says protection against mempool-window attacks "may require the introduction of post-quantum signatures" [@bip360-p2mr].

### 3.2 Migration and sunset: BIP-361 (Lopp et al.)

Jameson Lopp posted a phased plan to the bitcoindev list on 2025-07-12 [@lopp-pq-migration-proposal-bdml-2025]:

- Phase A: no sends to vulnerable addresses, 3 years after BIP-360 implementation.
- Phase B: ECDSA/Schnorr spends rejected, 2 years after Phase A.
- Phase C: zero-knowledge seed-phrase recovery, timing "TBD pending research, demand, and consensus".

It became BIP-361, "Post Quantum Migration and Legacy Signature Sunset", assigned on 2026-02-11 and merged as a Draft on 2026-04-14 [@bitcoin-bips-commit-history-2026]. Authors: Lopp, Christian Papathanasiou, Ian Smith, Joe Ross, Steve Vaile and Pierre-Luc Dallaire-Demers. It "Requires: TBD Post Quantum Signature BIP" [@bip-0361-pq-migration-sunset].

The current text has two phases:

- **Phase A**, 160,000 blocks (about 3 years) after activation: sends from legacy scripts are allowed only to post-quantum scripts.
- **Phase B**, 2 years after Phase A, with a flag day about five years after activation: ECDSA/Schnorr spends must pass a quantum-safe rescue protocol [@bip-0361-pq-migration-sunset].

The authors back Hourglass for P2PK, because no rescue protocol is believed possible for P2PK outputs [@bip-0361-pq-migration-sunset].

### 3.3 Rate limits, deadlines and commit/reveal

- **Hourglass v1** (Hunter Beast and Michael Casey, 2025-04-29) limits P2PK spends to one per block. Without a limit, over 6,000 P2PK transactions could fit in a block [@beast-casey-hourglass-v1-2025].
- **Hourglass v2** (2026-02-10) also caps P2PK outputs at 1 BTC per block, about 144 BTC per day, against 450 BTC per day of new issuance. Moving all P2PK coins would take more than 32 years [@beast-casey-hourglass-v2-2026].
- **QRAMP** (Agustin Cruz, 2025-02-11) proposed a mandatory migration period after which legacy ECDSA funds become unspendable [@cruz-qramp-bdml-2025]. A respondent said it "would cause serious financial damage to anyone holding legacy funds" [@cruz-qramp-bdml-2025]. Hunter Beast replied, "I don't see why old coins should be confiscated", and suggested letting quantum-capable parties free up old coins [@beast-qramp-reply-bdml-2025].
- **Commit-delay-reveal** schemes date from 2018 (Ruffing; Back, referencing Johnson Lau) and need a soft fork [@chaincode-milton-shikhelman-2025]. Tadge Dryja's May 2025 variant would let owners of hash-type outputs with still-unknown keys spend safely after a CRQC appears. It does not help coins whose keys are already exposed. Its motivation is to "not deal with this issue until *after* the QC shows up" [@dryja-pq-commit-reveal-bdml-2025]. BIP-360 cites Dryja's related "Lifeboat" proposal [@bip360-p2mr].
- **Soft freeze with seed recovery.** BitMEX research, summarised by Presidio, disables legacy spends but lets owners recover coins by proving knowledge of their wallet seed phrase in zero knowledge [@presidio-bitcoin-quantum-readiness-2026]. This cannot reach coins that predate seed phrases, which is why BIP-361 treats P2PK separately [@bip-0361-pq-migration-sunset].

### 3.4 Freeze, burn, throttle or let them be taken

The policy fight is about coins that will never move on their own. On one side:

- Jameson Lopp argued in March 2025 for burning coins in vulnerable addresses [@lopp-against-quantum-recovery-2025].
- BIP-361 calls quantum recovery of lost coins "a theft from everyone" [@bip-0361-pq-migration-sunset].
- Chaincode notes that a coordinated burn "would provide a degree of certainty around timelines and may limit market volatility", while gradual theft could cause sustained volatility [@chaincode-milton-shikhelman-2025].

On the other side:

- Chaincode records the view that "not freezing user funds is one of Bitcoin's inviolable properties" [@chaincode-milton-shikhelman-2025].
- CoinShares says burning would violate the property rights of owners who may simply be inactive [@theblock-coinshares-quantum-2026].

Two further positions:

- Google's authors suggest public policy could legalise regulated "digital salvage" while recommending that the community burn salvageable coins [@babbush-ecc-cryptocurrency-whitepaper-2026].
- Presidio calls this "the clearest plausible fault line for a contentious fork" [@presidio-bitcoin-quantum-readiness-2026].

Sentiment is moving. At the 2025 Presidio Bitcoin Quantum Summit, support for burning fell from 45% to 38%, support for doing nothing rose from 22% to 29%, and Hourglass held at 33% [@hrf-quantum-threat-bitcoin-2025]. Quantum topics rose from about 5% of bitcoindev list messages in 2024 to about 50% in early 2026 [@presidio-bitcoin-quantum-readiness-2026].

### 3.5 Signatures, block space and migration time

| Scheme | Signature | Public key | Source |
| --- | --- | --- | --- |
| Schnorr (today) | 64 bytes | 32 bytes | [@chaincode-milton-shikhelman-2025] |
| FALCON-512 | 666 bytes (about 10x) | 897 bytes | [@chaincode-milton-shikhelman-2025] |
| CRYSTALS-Dilithium 44 (ML-DSA family) | 2,420 bytes (about 38x) | 1,312 bytes | [@chaincode-milton-shikhelman-2025] |
| SPHINCS+ 128s (SLH-DSA family) | 7,856 bytes (about 122x) | 32 bytes | [@chaincode-milton-shikhelman-2025] |

Presidio judges the SPHINCS+ variants SHRINCS and SHRIMPS, used in combination, the most likely first choice. Blockstream Research deployed a SHRINCS verifier on the Liquid sidechain in March 2026 [@presidio-bitcoin-quantum-readiness-2026]. Larger signatures may bring a block size increase proposal [@presidio-bitcoin-quantum-readiness-2026].

**How long migration takes depends on what is counted.**

- *By UTXO count.* Moving every UTXO takes about 76 days (one 2024 study) or 142 days (Lopp) using all block space, and 305 to 568 days at 25% [@chaincode-milton-shikhelman-2025].
- *By value.* Presidio estimates about 1.1 days for 90% of value and about 6.2 days for 98% using all block space, because value is concentrated in few UTXOs [@presidio-bitcoin-quantum-readiness-2026].

**Roadmaps.**

- Chaincode proposes contingency measures within about 2 years in parallel with a full path of about 7 years. Its best case is 5 years and its worst case 15 [@chaincode-milton-shikhelman-2025].
- Chaincode's CRQC Response Playbook, as summarised by Presidio, first prohibits new vulnerable outputs (about month one) and activates post-quantum signatures around month 6 to 7 if not done already [@presidio-bitcoin-quantum-readiness-2026].

### 3.6 Activation precedents

Soft forks have taken years, not months.

- **P2SH (BIP-16).** Assigned on 2012-01-03; rules applied from 2012-04-01 [@bip-0016-p2sh].
- **SegWit (BIP-141).** Assigned on 2015-12-21; BIP9 signalling opened on 2016-11-15 [@bip-0141-segwit]. It activated in August 2017, and 90% of transactions consistently used it only about 6 years later. That is about 8.5 years from conception to broad adoption [@chaincode-milton-shikhelman-2025].
- **Taproot (BIP-341).** Assigned on 2020-01-19; activated at block 709,632 in November 2021 [@bip-0341-taproot]. About 7.5 years passed from conception (early 2014), and Taproot spends were 30% to 40% of transactions in mid-2025 [@chaincode-milton-shikhelman-2025].

Emergency fixes have been fast. The 2018 inflation bug was resolved within days [@chaincode-milton-shikhelman-2025], and Bitcoin has coordinated rapid fixes in 2010, 2013 and 2018 [@presidio-bitcoin-quantum-readiness-2026].

### 3.7 Institutional signals

BlackRock's iShares Bitcoin Trust (IBIT) prospectus amendment of 2025-05-09 warns that quantum computing could make Bitcoin's cryptography ineffective [@ishares-ibit-posam-2025]. Its 10-Q of 2026-11-06 adds two points [@ishares-ibit-10q-q3-2026]:

- Exposed-key coins held by others could be taken "even if the Trust's own bitcoin were not compromised".
- The US Treasury announced a Quantum-Readiness Task Force on 2026-08-24.

Only the filing's mention of the Treasury announcement was opened, not the announcement itself.

## 4. Ethereum and other chains

### 4.1 Ethereum

An Ethereum externally owned account (EOA) reveals its public key with its first signed transaction. Vitalik Buterin noted in 2024 that "most users would be vulnerable" [@buterin-quantum-emergency-2024; @babbush-ecc-cryptocurrency-whitepaper-2026]. Google's estimates for a fast-clock CRQC:

- The 1,000 richest accounts (about 20.5 million ETH) could be broken in under nine days.
- At least 70 of the top 500 contracts, holding about 2.5 million ETH, are exposed through admin keys, and all 70 could be broken in under 15 hours.
- About US$200 billion of stablecoins and tokenised real-world assets sit behind exposed admin keys.

Source for all three: [@babbush-ecc-cryptocurrency-whitepaper-2026]. Ethereum's 12-second slots and private mempools (including TEE-based BuilderNet) make on-spend attacks harder, and early fast-clock CRQCs "are unlikely to be able to launch on-spend attacks against Ethereum" [@babbush-ecc-cryptocurrency-whitepaper-2026].

**Response, as of 2026-12-01.**

- **2024-03-09.** Buterin's emergency plan: hard fork, roll back to before large-scale theft, disable EOA transactions, and let users move to smart-contract wallets by proving knowledge of their seed with a STARK [@buterin-quantum-emergency-2024].
- **July 2025.** Lean Ethereum named hash-based cryptography as the foundation [@ef-lean-ethereum-2025].
- **January 2026.** The EF formed a Post-Quantum Security team. It targets core milestones by about 2029 and is considering EIP-8141 (native account abstraction) for the Hegota upgrade targeted for 2027 [@ethereum-org-future-proofing-2026].
- **November 2026, at Devcon.** Justin Drake put forward December 2028 as the target, with 2029 still the EF's internal deadline [@ef-pqai-0-2026].
- **2026-11-24.** The EF recommended Keccak-256 as the single hash for its hash-based cryptography [@ef-pqai-1-keccak-2026].

The EF's candidate scheme list was Falcon, Dilithium and SPHINCS+ [@ef-pq-ethereum-org-2026], but after a year of evaluation it is "advocating for hash-based cryptography to replace elliptic curves" [@ef-pqai-0-2026]. Account abstraction (ERC-4337 today, EIP-8141 proposed) is the mechanism that lets users change signature schemes on their own schedule [@buterin-quantum-emergency-2024; @babbush-ecc-cryptocurrency-whitepaper-2026].

### 4.2 Stablecoins and bridges

USDT and USDC give mint, burn, freeze and upgrade rights to a few multisig-held accounts. Their public keys are already exposed by past upgrades, "which creates the existential risk of a quantum attacker taking complete control over the smart contract" [@babbush-ecc-cryptocurrency-whitepaper-2026]. USDT and USDC were worth US$173.2 billion and US$68.9 billion on 2026-12-01 [@coingecko-markets-2026-12-01].

A precedent for orderly exit exists. Circle stopped minting USDC on TRON in February 2024 and allowed transfers out until February 2025 [@babbush-ecc-cryptocurrency-whitepaper-2026].

Bridge administrators hold the multisigs that back wrapped assets. Compromising one "allows the attacker to drain the entire liquidity pool", which Google calls a potential "systemic existential threat" [@babbush-ecc-cryptocurrency-whitepaper-2026].

### 4.3 Other chains

| Chain | Signature exposure | Post-quantum status (as of source date) |
| --- | --- | --- |
| Solana (US$43.6 billion) | Ordinary account addresses are Ed25519 public keys, exposed from creation [@solana-pubkey-docs] | Opt-in Winternitz one-time-signature vault program, repository from January 2025 [@blueshift-solana-winternitz-vault-2025] |
| Algorand (US$0.73 billion) | Consensus and built-in transactions use Ed25519 [@babbush-ecc-cryptocurrency-whitepaper-2026] | State Proofs signed with Falcon keys [@algorand-state-proofs-docs]; first PQC-secured transaction in 2025; native key rotation [@babbush-ecc-cryptocurrency-whitepaper-2026] |
| XRP Ledger (US$60.8 billion) | Account model with native key rotation [@babbush-ecc-cryptocurrency-whitepaper-2026] | ML-DSA deployed on the AlphaNet test instance [@babbush-ecc-cryptocurrency-whitepaper-2026] |
| QRL (US$0.083 billion) | Hash-based XMSS since its 2018 launch [@qrl-homepage-2026; @babbush-ecc-cryptocurrency-whitepaper-2026] | Adding ML-DSA [@babbush-ecc-cryptocurrency-whitepaper-2026] |
| Cardano (US$5.66 billion) | Addresses are blake2b-224 hashes of keys [@cardano-addresses-docs]; at-rest exposure mainly hits staking and governance voting keys [@babbush-ecc-cryptocurrency-whitepaper-2026] | No deployment found in opened sources |

Market values are from [@coingecko-markets-2026-12-01]. Google groups account-model chains (Ethereum, Solana, Rootstock, Algorand, TRON, XRP Ledger) as unable to avoid long-term key exposure, "either use public keys directly as account addresses (Solana) or expose them in the first transaction" [@babbush-ecc-cryptocurrency-whitepaper-2026].

Under scenario B, given the facts above, a classical Ed25519 break would expose Solana accounts whose addresses are Ed25519 keys and Algorand's consensus keys at once. A secp256k1 break would leave Ed25519 chains untouched, and the reverse also holds. The opened sources give no estimate of how either break would arrive.

## 5. Hash function weakness (scenario C)

Bitcoin uses SHA-256 in many places [@chaincode-milton-shikhelman-2025; @nakamoto-bitcoin-2008]:

- proof of work (block header hashing);
- transaction IDs;
- the Merkle root of each block's transactions;
- message hashing for signatures;
- checksums;
- with RIPEMD-160, the HASH-160 used in P2PKH and P2SH addresses.

**Quantum.** Grover's algorithm gives only a quadratic speedup, so SHA-256 and RIPEMD-160 are "somewhat weakened, but by no means broken" [@chaincode-milton-shikhelman-2025]. Quantum mining cannot easily be parallelised and must compete with fast ASICs [@chaincode-milton-shikhelman-2025]. Aggarwal et al. found proof of work "relatively resistant" for the following decade [@aggarwal-quantum-attacks-bitcoin-2017]. If quantum mining did dominate, Chaincode names correlated forks and mining centralisation as the risks [@chaincode-milton-shikhelman-2025].

**Collision versus preimage.** The two properties protect different things.

- *Collisions.* BIP-141 lengthened script hashes to 256 bits for P2WSH because 160-bit P2SH offers only about 2^80 collision security, "not infeasible anymore". Collision resistance matters where several parties build a script together [@bip-0141-segwit]. P2MR keeps 128-bit collision and 256-bit preimage resistance [@bip360-p2mr].
- *Classical cryptanalysis.* As of November 2026 the EF summarises SHA-256 cryptanalysis as practical collisions on 35 of 64 rounds and the best collision attack on 38 rounds. Full SHA-256 is unbroken [@ef-pqai-1-keccak-2026].
- *Severity.* A 2016 study of broken primitives in Bitcoin found effects "ranging from minor privacy violations to a complete breakdown of the currency", depending on the primitive and the type of break [@giechaskiel-broken-primitives-2016].

**Ethereum's single point.** Once Ethereum moves to hash-based signatures, "the security of the protocol reduces to the hash function: if it is broken, everything else is broken" [@ef-pqai-1-keccak-2026]. Ethereum is choosing Keccak-256 for that role, not SHA-256.

## 6. Randomness and implementation failures (scenarios D and E)

Real losses so far have come from bad randomness, flawed implementations and compromised signing pipelines, not from broken curves.

| Date | Case | What happened | Consequence |
| --- | --- | --- | --- |
| 2013-08-11 | Android SecureRandom | Weakness in Android's random number generator | All Android-generated wallets to date declared vulnerable; apps shipped key-rotation updates [@bitcoin-org-android-alert-2013] |
| 2019-01 | Biased nonces | Lattice analysis of public signatures | Hundreds of Bitcoin private keys computed [@breitner-heninger-biased-nonce-2019] |
| 2020-01-31 | Trezor One and Model T | Seed extraction with 15 minutes of physical access | Hard to fix without a hardware redesign; BIP39 passphrase recommended [@kraken-trezor-flaw-2020] |
| 2022-09-15 | Profanity | Vanity address tool seeded keys from 32 bits of randomness | Generated addresses recoverable [@oneinch-profanity-2022] |
| 2022-11-17 to 2023-04-22 | Trust Wallet (CVE-2023-31290) | Weak entropy in the browser extension; reported by Ledger Donjon | About US$170,000 lost in two waves; US$100,000 bounty paid [@milksad-disclosure-2023] |
| 2023-03 | Polynonce | Related nonces from weak PRNGs | Signing keys extractable from few signatures [@macchetti-related-nonce-ecdsa-2023] |
| 2023 | Half-half nonces | A custom implementation emptied hundreds of compromised addresses over years | [@rowe-half-half-nonces-2023] |
| 2023-07-12 / 2023-08-08 | Milk Sad (CVE-2023-39910) | Weak entropy in Libbitcoin Explorer 3.x seeds | About 29.65 BTC (over US$850,000, 2023 prices) stolen by one actor, possibly from up to a thousand owners [@milksad-disclosure-2023] |
| 2023-08-09 | BitForge | Flaws in GG18, GG20 and Lindell17 threshold-ECDSA implementations at more than 15 providers | Full private key extractable from MPC wallets if unpatched [@fireblocks-bitforge-2023] |
| 2025-02-21 | Bybit | Tampered Safe{Wallet} signing interface showed signers a different transaction | About US$1.5 billion (FBI); over US$1.4 billion including 401,347 ETH (NCC Group) [@fbi-ic3-bybit-2025; @nccgroup-bybit-analysis-2025] |
| 2026-09-06 | Liquid Network | Software vulnerability in the federated sidechain | About 4,000 BTC withdrawn from reserves, per IBIT's 10-Q only [@ishares-ibit-10q-q3-2026] |

**What the record shows for the scenarios.**

- *Scenario D (randomness).* The same pattern recurs: one widely used generator or library is flawed, every key it produced is exposed, and losses arrive in waves before or soon after disclosure.
- *Scenario E (custody).* The Bybit loss, the largest here, involved no cryptographic break. The FBI and NCC Group both describe it as a compromised signing process: the interface altered what signers saw [@fbi-ic3-bybit-2025; @nccgroup-bybit-analysis-2025].
- *MPC custody.* BitForge shows that a flaw at the protocol pseudocode level spreads to every vendor implementing it [@fireblocks-bitforge-2023].

## 7. Dissemination: how a break would become known

**Bitcoin's own critical bug.** CVE-2018-17144 was reported on 2018-09-17 as a denial-of-service bug, and developers found it was also an inflation bug. Bitcoin Core patched it on 2018-09-18 and disclosed only the denial-of-service part, to speed upgrades without revealing the worse flaw. On 2018-09-20 a public forum post revealed the full impact, and Bitcoin Core published full disclosure the same day. By then over half of hashrate had upgraded and no exploitation was known [@bitcoincore-cve-2018-17144-notice-2018].

**Zcash's covert fix.** Zcash's counterfeiting flaw was found on 2018-03-01 and kept secret "even from our own engineers". It was removed by the Sapling upgrade on 2018-10-28, disclosed privately to two affected projects (Horizen and Komodo, together more than two thirds of affected capital), and published on 2019-02-05 [@ecc-zcash-counterfeiting-remediated-2019].

**Standing policy and bounties.**

- Bitcoin Core discloses medium and high severity bugs 2 weeks after the last affected release reaches end of life. Critical bugs "would most likely require an ad-hoc procedure" [@bitcoincore-security-advisories-policy].
- The Ethereum Foundation pays up to US$1,000,000 per protocol bug [@ethereum-bug-bounty-2026].
- Immunefi reports more than US$140 million paid across 650+ protocols and claims 93% of crypto's critical disclosures (vendor figures) [@immunefi-homepage-2026].
- Trust Wallet paid US$100,000 to Ledger Donjon [@milksad-disclosure-2023].
- The Milk Sad team chose publication within days because thefts were ongoing and there was no channel to affected users [@milksad-disclosure-2023].

**For a quantum or curve break.**

- *Withheld method.* Google withheld its secp256k1 circuits and published a zero-knowledge proof of their cost instead, calling this consistent with responsible disclosure. Version 2 (2026-04-15) fixed a software bug that had undermined the proof's soundness [@babbush-ecc-cryptocurrency-whitepaper-2026].
- *Detection.* The authors expect progress to become more opaque near cryptographic relevance, so that early CRQCs "may first be detected on the blockchain rather than announced" [@babbush-ecc-cryptocurrency-whitepaper-2026].
- *Covert theft.* BIP-361 warns of a "covert bleed", with funds drained slowly to avoid alerting chain watchers [@bip-0361-pq-migration-sunset]. Presidio notes that early thefts would be hard to tell apart from legitimate custody operations [@presidio-bitcoin-quantum-readiness-2026].
- *Agreement.* Presidio names agreeing that quantum theft is happening at all as the first hurdle to a response [@presidio-bitcoin-quantum-readiness-2026].

## 8. Gaps and open questions

- **Search budget.** The shared web search budget ran out during this work. No further searching was done, and the gaps below were not chased.
- **Fetched as processed text.** Nine sources were read through a fetch tool that returns processed text rather than the raw page: three The Block articles (CoinShares, Project Eleven, 20 million BTC), CoinDesk (Q-Day Prize), Kraken (Trezor) and four bitcoindev mailing list posts (Lopp, Cruz's QRAMP thread, Beast's reply, Dryja). Their quotes are exact as returned but could not be checked against a saved copy. The CoinShares report and Project Eleven's May 2026 report were not opened as primaries.
- **Project Eleven methodology.** The Risq List figures come from its public metrics API. Its method page and blog were blocked (HTTP 403), so the exact reuse heuristics behind 7,222,274.85 BTC were not read.
- **Not found or not opened.**
  - Randstorm (BitcoinJS-era weak randomness): the Unciphered page returned 404.
  - The 2014 blockchain.info nonce incident: no source found.
  - The Wintermute loss attributed to Profanity: the article returned 404.
  - Polynonce key counts from the Kudelski blog: the page redirected.
  - River and Coin Metrics exposure estimates.
  - BitMEX Research's primary write-ups on freeze and seed recovery.
  - Chaincode's CRQC Response Playbook: known only through Presidio.
  - The full text of Giechaskiel et al.: only the abstract.
  - The US Treasury Quantum-Readiness Task Force announcement: known only through IBIT's 10-Q.
  - A primary source for the Liquid Network exploit of 2026-09-06.
- **Internal inconsistencies kept as data.**
  - Glassnode gives exchange exposure as 1.63 million BTC (8.1%) and as 1.66 million BTC (8.3%) in the same article.
  - Chaincode prints "mid January 2015" for a Project Eleven figure that must be from 2025.
  - The EF says the best SHA-256 collision attack reaches 38 rounds, while one paper it cites is titled for 37 steps.
- **Open questions.**
  - Which signature scheme Bitcoin adopts, and when.
  - Whether BIP-360 or BIP-361 reaches a release client.
  - Whether P2PK coins are burned, throttled or left.
  - How Solana and Cardano spending keys would migrate.
  - Whether stablecoin issuers have published quantum migration plans for admin keys. None was opened here.
  - No opened source estimates the probability or speed of a classical break of secp256k1 or Ed25519 (scenario B).
