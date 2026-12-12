# Source and licence

van Dongen, B.F. (2019). *BPI Challenge 2019*. 4TU.Centre for Research Data. [doi:10.4121/uuid:d06aff4b-79f0-45e6-8ec8-e19730c248f1](https://doi.org/10.4121/uuid:d06aff4b-79f0-45e6-8ec8-e19730c248f1).

The [dataset record](https://api.figshare.com/v2/articles/12715853) identifies the [CC BY 4.0 licence](https://creativecommons.org/licenses/by/4.0/). See the [metadata snapshot](../data/provenance/source_metadata.json) from 9 December 2026.

The analysis uses the [official challenge CSV](https://icpmconference.org/2019/icpm-2019/contests-challenges/bpi-challenge-2019/) derived from the original XES log. The project filters events, derives item histories and calculates durations, summaries and scenarios. Retain the attribution and modification notice when redistributing derived data. The publisher does not endorse this independent analysis.

## Download and verify

Run from the repository root with Node.js 22+ and `curl`. The downloader verifies the archive and extracted CSV in `data/raw/`.

```sh
npm run data:download
node scripts/download-data.mjs --verify-only
node --max-old-space-size=4096 data/provenance/inspect-source.mjs
```

| File | Exact bytes | SHA-256 |
|---|---:|---|
| `BPIChallenge2019CSV.zip` | 36,720,297 | `372b5a15c30f4a21b370db25b1912cc60ad1104d4198cfd34f8aecb2f4c2425a` |
| `BPI_Challenge_2019.csv` | 527,457,189 | `7d592fb425690d13011d1b874fe2af63f61a66acfc368ecf87b4ed266e6cdb00` |

The 22-column CSV uses Windows-1252, quoted fields and CRLF line endings. Its first header, `eventID `, has a trailing space. Keep identifiers as text. Timestamps use `dd-MM-yyyy HH:mm:ss.SSS` without a time zone.

## Population

The [source profile](../data/provenance/source_profile.json) records 1,595,923 events, 251,734 purchase-order items and 76,349 documents. It found 42 activities and no malformed rows, duplicate event IDs or invalid timestamps.

| Source category | Cases | Events |
|---|---:|---:|
| 3-way match, invoice before GR | 221,010 | 1,234,708 |
| 3-way match, invoice after GR | 15,182 | 319,233 |
| 2-way match | 1,044 | 5,898 |
| Consignment | 14,498 | 36,084 |

The detailed analysis covers three-way matching with invoices after goods receipt (GR).

## Interpretation

- The publisher describes a 2018 cohort. Creation timestamps place 251,352 items in 2018 and 382 in 2019.
- Across the full log, 95 events on 80 items predate 2017. The selected category includes 23 such events on 18 items. The [eligibility rules](ba/MEASUREMENT_CONTRACT.md) exclude the entire history from duration calculations if any event falls outside 2018–2019.
- Spend area, sub-spend area and spend classification each have 16,294 missing event values. The analysis groups missing spend areas explicitly.
- The log omits the full approval workflow. Item histories cannot uniquely pair multiple invoices and receipts or prove that an invoice went unpaid.
- Identifiers and monetary values are anonymised. The analysis reports counts and recorded elapsed time. It cannot measure actual spend, labour or causal effects.
