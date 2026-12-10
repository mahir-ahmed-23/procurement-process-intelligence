# Data source and interpretation

This project uses the **BPI Challenge 2019** public purchasing event log. It is an independent portfolio analysis, not work commissioned by the source company. The records are historical; they do not describe current business performance.

## Attribution and licence

van Dongen, B.F. (2019). *BPI Challenge 2019*. 4TU.Centre for Research Data. [doi:10.4121/uuid:d06aff4b-79f0-45e6-8ec8-e19730c248f1](https://doi.org/10.4121/uuid:d06aff4b-79f0-45e6-8ec8-e19730c248f1).

The canonical repository metadata identifies **Creative Commons Attribution 4.0 International (CC BY 4.0)**. The licence was verified on 9 December 2026 through the [repository's Figshare API record](https://api.figshare.com/v2/articles/12715853). A minimal copy of the relevant metadata is saved in [source_metadata.json](../data/provenance/source_metadata.json). See the [licence terms](https://creativecommons.org/licenses/by/4.0/).

The repository record contains the original XES file. We use the CSV conversion supplied on the [official challenge page](https://icpmconference.org/2019/icpm-2019/contests-challenges/bpi-challenge-2019/), not a third-party GitHub mirror. Project outputs are transformations of that CSV; they are not unchanged original records. Attribution and this modification notice must accompany redistributed data or derived outputs. The original publisher does not endorse this analysis.

## Reproducible acquisition

Run from the project root with Node.js 20 or later and `curl` available:

```sh
node scripts/download-data.mjs
node scripts/download-data.mjs --verify-only
```

The downloader verifies the ZIP before extraction and the CSV after extraction. It uses only Node.js built-ins and `curl`; there are no npm packages. It places files in `data/raw/`. Those large originals are excluded from the portfolio repository and release package.

| File | Exact bytes | SHA-256 |
|---|---:|---|
| `BPIChallenge2019CSV.zip` | 36,720,297 | `372b5a15c30f4a21b370db25b1912cc60ad1104d4198cfd34f8aecb2f4c2425a` |
| `BPI_Challenge_2019.csv` | 527,457,189 | `7d592fb425690d13011d1b874fe2af63f61a66acfc368ecf87b4ed266e6cdb00` |

These hashes were computed on the downloaded official CSV release. They are not the publisher's XES checksum.

## Source-format checks

The CSV has 22 columns, comma delimiters, double-quoted text fields and CRLF line endings. Quoted values can contain commas. The file is not valid UTF-8: it contains Windows-1252 characters, including an en dash encoded as byte `0x96`. Read it with **Windows-1252** encoding and preserve the raw bytes. The original first header is `eventID `, including a trailing space.

Timestamps use `dd-MM-yyyy HH:mm:ss.SSS`. The CSV contains **no timezone offset**. Interpret durations as differences between recorded timestamps; do not present them as timezone-normalised or business-working hours.

An independent Node.js format audit reads the original file without creating the analytical outputs:

```sh
node --max-old-space-size=4096 data/provenance/inspect-source.mjs
```

The complete result is in [source_profile.json](../data/provenance/source_profile.json). Counts match the publisher's description:

| Measure | Verified count |
|---|---:|
| Event records | 1,595,923 |
| Purchase-order-item cases | 251,734 |
| Purchasing documents | 76,349 |
| Distinct activities | 42 |
| Malformed records | 0 |
| Duplicate event IDs | 0 |
| Invalid timestamp formats/calendar dates | 0 |

The publisher describes the collection as a 2018 purchase-order cohort. An independent check of the actual `Create Purchase Order Item` timestamps found 251,352 cases created in 2018 and 382 in 2019. Keep these observed dates in the analysis; do not imply that every creation event falls in 2018.

A **case is a purchase-order item**, not an entire order or one invoice. Case identifiers and item numbers must be treated as text.

## Analysis scope

The initial project focuses on `3-way match, invoice after GR`: **15,182 cases and 319,233 events** before any quality exclusions. This makes the process definition consistent while retaining a substantial real dataset.

| Source category | Cases | Events |
|---|---:|---:|
| 3-way match, invoice before GR | 221,010 | 1,234,708 |
| 3-way match, invoice after GR | 15,182 | 319,233 |
| 2-way match | 1,044 | 5,898 |
| Consignment | 14,498 | 36,084 |

## Data-quality and inference boundaries

- **Historical timestamp anomalies:** 95 events across 80 cases occur before 2017, despite the stated 2018 purchase-order cohort. In the selected category, this affects 23 events across 18 cases. This is a project quality flag, not a publisher-provided error label. Those affected cases need exclusion from duration comparisons or a clearly documented sensitivity treatment. Do not drop one anomalous event and silently treat the remaining case as fully reliable.
- **Missing labels:** spend area, sub-spend area and spend classification each have 16,294 empty event values in the full source. Preserve an explicit missing-label category when those fields are used.
- **Observation limits:** a missing clearing event does not establish that an invoice was never paid. Events can fall outside the recorded window. A clearing event alone does not establish completion of every invoice on a multi-invoice item.
- **Partial receipts and invoices:** repeated receipt or invoice events can be legitimate. They are not automatically duplicate invoices, rework, or compliance failures. Item-level event sequencing does not uniquely match individual invoices to receipts.
- **Approval workflow:** the publisher states that the approval workflow is not included. Isolated approval-related activity labels do not support a complete approval-delay analysis.
- **Values:** monetary values were transformed for anonymisation. Do not report actual euro savings, real spending or a return on investment calculated from those values. The dashboard uses elapsed time and counts.
- **Causality:** event gaps measure recorded elapsed time, not employee effort or proven avoidable waiting. Associations by company, vendor or activity do not establish why a delay happened.
- **Identity:** company, vendor, system and document identifiers are anonymised. No attempt is made to reverse the anonymisation. They are analytical labels, not identified organisations or people.

Recommendations are hypotheses for a controlled improvement pilot. Any what-if result must show its assumptions and must not be described as achieved savings.
