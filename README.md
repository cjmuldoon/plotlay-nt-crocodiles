# Where NT rangers catch crocodiles

Every crocodile the Parks and Wildlife Commission of the Northern Territory caught from 2010 to 2025, counted by capture zone and mapped in [Plotlay](https://www.getplotlay.com). **Live version, with the video:** [getplotlay.com/showcase/nt-crocodiles](https://www.getplotlay.com/showcase/nt-crocodiles/)

![The longest crocodile caught, 5.01 m, drawn to scale beside a 4.2 m tinny](visuals/croc_16x9.jpg)

**1 in 4 came from the water beside Darwin: Upper Harbour, 1,218 of 4,680.** April leads there, 158 over the 16 years, and July is lowest, 53. The middle length of the saltwater crocodiles is 2.18 m, and the longest was 5.01 m.

| Upper Harbour, lit by the number caught | Its arms |
|---|---|
| ![Darwin at dusk, the harbour's water lit](visuals/wharf_16x9.jpg) | ![The arms of the harbour running inland](visuals/creeks_16x9.jpg) |

4,680 crocodiles were caught from 2010 to 2025, about 292 a year, and 83% (3,901) of them in four zones round Darwin. Upper Harbour had the most in one year: 153 in 2017. 40% of saltwater crocodiles caught were under 2 m and 97 were 4 m or longer.

[![Open in Plotlay](https://img.shields.io/badge/Open_in-Plotlay-1d4f91)](https://app.plotlay.io/?example=nt-crocodiles&as=client)

| Zone | Captures, 2010 to 2025 | Area, km² | A year per 100 km² |
|---|---:|---:|---:|
| Upper Harbour | 1,218 | 434 | 17.5 |
| Shoal Bay | 1,069 | 313 | 21.4 |
| Darwin Management Zone | 966 | 3,994 | 1.5 |
| Lower Harbour | 648 | 85 | 47.5 |
| Nhulunbuy | 127 | 2,712 | 0.3 |
| Borroloola | 86 | 29,765 | 0 |
| Litchfield | 78 | 1,464 | 0.3 |
| Katherine Zone | 64 | 269 | 1.5 |

A further 360 were caught outside the mapped zones, and 64 have no zone in the records.

![The capture zones round Darwin coloured by captures a year per 100 km²](visuals/hero_16x9.jpg)

## What's here

| File | What |
|---|---|
| [`data/captures.csv`](data/captures.csv) | Every capture record, 1998-01-21 to 2026-11-27: date, species, method, length, sex, region, zone and area (5,687 rows). No coordinates: the source has none, and its words for the spot are left out |
| [`data/zone_year.csv`](data/zone_year.csv) | Captures by zone and year, 2010 to 2025 |
| [`data/zone_month.csv`](data/zone_month.csv) | Captures by month in Upper Harbour, Lower Harbour and Shoal Bay, 2010 to 2025 added up |
| [`data/month.csv`](data/month.csv), [`data/length.csv`](data/length.csv) | Captures by month (and a year on average) and saltwater crocodiles by length |
| [`data/capture_zones.geojson`](data/capture_zones.geojson) | The capture zone polygons, simplified, with the zone names corrected (see below) |
| [`data/numbers.json`](data/numbers.json) | Every number on the page and in the video |
| [`scripts/`](scripts) | `read_zones.py` (the shapefile to GeoJSON, standard library only), `tables.py` (the workbook to the tables, needs openpyxl), `make_project.mjs` (the Plotlay example, run against a Plotlay checkout) |
| [`models/`](models) | The crocodile and the tinny as GLB, drawn by `scripts/croc_models.mjs` to true lengths; their looks are not a particular animal or boat |
| [`visuals/`](visuals) | The 3D pictures, the map picture, three charts, the app and the video |

To rebuild: download the dataset zip from data.nt.gov.au into `raw/`, then `python3 scripts/read_zones.py raw/Wildlife_CrocCaptureZones.zip raw/zones.geojson` (it writes `raw/zones.geojson` and the simplified `raw/zones_simple.geojson`) and `python3 scripts/tables.py .`.

This is Larrakia Country. We pay our respects to Larrakia Elders past and present.

## Read it carefully

- Zones, not traps. The records name the zone, the creek and often the spot in words, but give no coordinates. `data/captures.csv` leaves the spot's words out.
- The shapefile's labels for zone 1 and the "outside" zone are swapped against the capture table: the table's Management Zone creeks (Fogg Dam, Manton Dam, Howard Springs) fall inside the polygon labelled Outside Management Zone. We followed the table; the Territory-wide polygon is left out.
- Coloured per 100 km² because the zones run from 85 km² to 29,765 km². Areas are our own, on the ellipsoid.
- Captures measure trapping effort as much as crocodiles: traps go where people are. This is not a count of crocodiles.
- Removals lower the risk; they never make a waterway safe. [Be Crocwise](https://becrocwise.nt.gov.au/).
