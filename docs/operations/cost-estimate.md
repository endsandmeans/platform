# Storage and monthly hosting estimate

**Planning range** — USD **33.80–129.89 per month** for one self-managed PostgreSQL and web VM, VM backups and private object storage under the assumptions below. This prices a complete cycle of the two supported FEC committee files and one year of IRS Form 990-series electronic returns. It does not establish serving capacity. All four unprojected routes exceeded their budgets on the million-transfer fixture. The following prices exclude the experimental indexed copies, which added 2.39 GiB on a fresh million-transfer fixture. Approve the data scope and resolve the [measured reader bottleneck](volume-test.md) before a larger import.

Measured 2026-12-04. Sizes below use bytes or binary GiB (1,073,741,824 bytes). Prices are USD before tax. No hosting account, domain or paid service was created.

## Publisher inputs

| Complete source population | Count and basis | Original archive or download | Expanded |
| --- | ---: | ---: | ---: |
| FEC 2017–2018 committee master | 19,022 physical data lines | 809,262 bytes | 2,256,629 bytes |
| FEC 2017–2018 transactions from one committee to another | 1,015,198 physical data lines | 35,253,493 bytes | 187,923,466 bytes |
| IRS 2024 submission index | 728,719 logical CSV records excluding the header | 91,056,866 bytes | Same CSV |
| IRS 2024 XML release, all 12 monthly ZIPs | 728,719 XML members, zero other non-directory files | 4,390,910,270 bytes | 24,040,940,815 XML bytes |

The FEC’s HTTP headers supplied the archive sizes. ZIP directories supplied expanded sizes. Counts come from the two complete checksum-matching publisher files. A separately stated publisher line total was not verified. The transaction file contains source lines, including revisions and entries outside the platform’s eligible financial population. The 9,367 eligible bulk candidates in the bounded connector’s selection stage and the 29 accepted sample lines cannot stand in for all cycle transactions. Individual contribution files, candidate-specific files and every original filing PDF are outside this committee-to-committee estimate. [Committee master description](https://www.fec.gov/campaign-finance-data/committee-master-file-description/) · [2018 committee archive](https://www.fec.gov/files/bulk-downloads/2018/cm18.zip) · [Transaction description](https://www.fec.gov/campaign-finance-data/any-transaction-one-committee-another-file-description/) · [2018 transaction archive](https://www.fec.gov/files/bulk-downloads/2018/oth18.zip).

The IRS index size matches the publisher’s HTTP header and its retained checksum. Index records were counted with a CSV reader. The 12 archive sizes come from HTTP headers. XML member counts and uncompressed lengths come from the publisher’s ZIP central directories. The estimate retrieved only file-directory metadata using byte ranges and matching ETags, and did not open return contents. The counts agree. Identity-by-identity completeness remains unverified. “2024” is the publisher’s submission release, which can include different tax periods. Paper-only records and Form 990-N are outside this release. [IRS download catalogue, 2024 section](https://www.irs.gov/charities-non-profits/form-990-series-downloads) · [2024 index](https://apps.irs.gov/pub/epostcard/990/xml/2024/index_2024.csv).

These four inputs together occupy **4.208 GiB** in their distributed formats. The sample’s selected item fields used 9,131 bytes for 29 itemized records and 8,750 bytes for 28 filing controls. Allow one item plus one filing control per candidate at those average sizes (627 bytes combined, before compression). Budget **4.21–4.80 GiB** for one combined archive edition when applied to 9,367 candidates or all 1,015,198 transaction lines. Filing reuse can reduce this allowance. This covers retained fields, not complete API responses or filing images. A second archive edition or independent raw copy adds its actual size. Keeping all expanded XML simultaneously would consume another **22.39 GiB** of working disk.

## Measured database costs

| Measurement | Evidence | Unit and interpretation |
| --- | --- | --- |
| Bounded official sample | 89 accepted input records across three runs, 166 source editions, 168 entities, 504 attributes and 593 review records. Summing `pg_column_size(row)` on the official rows of all dataset-scoped core tables gave 441,804 bytes. | **4,964 bytes per accepted input** for the observed row mix. Stored original fields alone were 35,327 bytes, about 213 bytes per source edition. Row payload excludes indexes, database catalogs and page overhead. |
| Current local database | `pg_database_size(current_database())` gave 12,434,455 bytes. Across core tables, `pg_table_size` totaled 1,327,104 bytes and `pg_indexes_size` totaled 1,105,920 bytes. | Index/table ratio **0.8333**. This small instance contains both readers, shared registries and partly filled pages. The physical files cannot be assigned wholly to the official records. |
| Million-transfer generated fixture | One million financial relationships, 20,000 organizations, 120,000 sources. The database occupied 1,213,234,199 bytes. Core tables including TOAST/forks used 799,358,976 bytes and indexes used 403,382,272 bytes. | **799.36 table bytes + 403.38 index bytes per transfer**, including that fixture’s supporting rows. Index/table ratio **0.5046**. The fixture uses the current schema and contains no amendment history. [Current measurement](volume-test.md#current-schema-and-reader). |

## Extrapolation

Model 1,034,220 FEC master and transaction input lines and 728,719 IRS filing index entries. Price storage for all rows without interpreting duplicate lines as additional money. Release archives hold the complete XML. PostgreSQL holds selected fields and evidence. The baseline uses the measured 4,964 bytes per input plus **25%** for row/page overhead, then applies the volume fixture’s 0.5046 index/table ratio. The higher case allows **50%** overhead with the small sample’s 0.8333 index/table ratio. These multipliers are assumptions.

The baseline models one filing-level entry per IRS return. The higher case additionally assumes **49 fictional detail lines per return**, each at the measured volume-fixture table and index cost. This prices 35,707,231 additional relationships. Actual lines per return and future extraction policy are unknown. The FEC projection covers every bulk transaction line in both cases. Concentrated committees, long statements, more source versions, broader reconciliation or person-level collection require new measurement. Neither price assumes approval to import those populations.

| Modeled population | Baseline tables | Baseline indexes | Higher tables | Higher indexes |
| --- | ---: | ---: | ---: | ---: |
| FEC cycle | 5.98 GiB | 3.02 GiB | 7.17 GiB | 5.98 GiB |
| IRS submission year | 4.21 GiB | 2.13 GiB | 31.64 GiB | 17.63 GiB |
| Combined, before rounding the rows | 10.19 GiB | 5.14 GiB | 38.81 GiB | 23.60 GiB |

The modeled live database is **15.33–62.41 GiB** of tables and indexes. For disk planning, allow twice the live footprint plus 24 GiB for the operating system, temporary work and WAL, giving approximately **55–149 GiB**. It excludes expanded copies of all source files and the storage cost of any future maintained publication projection. Each additional ten extracted detail lines per IRS filing adds approximately 8.16 GiB of combined table and index space at the measured fixture rate.

## Self-managed monthly bill

| Component | Baseline | Higher case | Assumption |
| --- | ---: | ---: | --- |
| One Linux VM, local SSD | $24.00 | $96.00 | DigitalOcean Basic regular CPU, 4 GiB RAM/2 vCPUs/80 GiB disk or 16 GiB/8 vCPUs/320 GiB. Run the web process and PostgreSQL on the same VM. [VM pricing](https://www.digitalocean.com/pricing/droplets). |
| VM backups | $4.80 | $28.80 | Weekly at 20% or daily at 30% of the VM price. The model uses the included local disk. [Backup pricing](https://docs.digitalocean.com/products/backups/details/pricing/). |
| Private raw archives and logical database backups | $5.00 | $5.09 | Standard object storage includes 250 GiB. One archive copy plus four database backups, each budgeted at the full live database size, uses 65.53–254.44 GiB. The higher case includes about $0.09 for 4.44 GiB above the allowance at $0.02/GiB-month. [Object storage pricing](https://docs.digitalocean.com/products/spaces/details/pricing/). |
| **Total** | **$33.80** | **$129.89** | One region, one instance, ordinary private storage and the stated retention. |

The range assumes traffic inside the VM allocation and object-store outbound traffic below its included 1,024 GiB per month. Additional object-store egress costs $0.01/GiB. Extra block storage, if needed, costs $0.10/GiB-month. Taxes, labor, domain, mail, high availability, independent off-provider backups, paid monitoring and additional bandwidth are unpriced. Recalculate with the selected region, backup retention and observed traffic before purchase. [Storage and egress](https://docs.digitalocean.com/products/spaces/details/pricing/) · [Block volumes](https://docs.digitalocean.com/products/volumes/details/pricing/).

**Scale decision** — Measure line density, version retention, index bytes and route latency in an authorized representative import before committing to an instance. The two storage scenarios fit their stated disk allocations. The original reader times out at one million generated relationships. If the indexed prototype is adopted, include its measured tables, indexes, backups and temporary rebuild space before pricing an instance. [Prototype measurements](volume-test.md#publication-projection-prototype).
