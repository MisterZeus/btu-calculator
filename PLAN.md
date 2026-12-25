# Plan

## Built: heating

Heat needed = what the room loses at a steady temperature, in watts. One watt is 3.412 BTU per hour.

| Part | Sum | Source |
|---|---|---|
| Walls | area × U × temperature difference | [RdSAP 2012 v9.93](https://bregroup.com/documents/d/bre-group/rdsap_2012_9-93), table S6, by age and type |
| Loft | same | Same, table S9 |
| Glazing and doors | same | [RdSAP 10](https://bregroup.com/documents/d/bre-group/rdsap-10-specification-10-06-2025), tables 24 and 26. Triple at 0.8 is a typical value |
| Ground floor | same, with U from the floor's size and outside edge | BS EN ISO 13370, with RdSAP's assumptions |
| Corners and junctions | outside area × 0.15, 0.11 or 0.08, by age | RdSAP |
| Draughts | 0.33 × air changes × volume × temperature difference | Air changes are typical values |
| Open chimney | 80 m³ an hour | SAP 10 |
| Unheated spaces | U 1.7, at half the temperature difference | Typical value |
| Garage floor, insulated flat roof | U 1.2 and 0.35 | Typical values |

- **Cold day temperatures:** the 99% column of [MCS's table](https://heatloadcalculator.mcscertified.com/docs/reference-sources/design-conditions), from CIBSE Guide A.
- **Likely range:** walls 20% either way, draughts 40%. A judgement, not a statistical range.
- **Warm-up:** 12 Wh per m² of floor per degree. A rough allowance.
- **Radiators:** output changes with (water minus room)^1.3, against the usual 50°C rating.
- **Prices:** average direct debit price cap, January to March 2027.
- Stone walls aren't covered yet: they vary with thickness.

## Decisions

- UK homes first. Heating first, cooling later.
- The energy certificate is pasted in. Nothing to host, and nothing leaves the browser.

- **Building ages** are council tax counts for the small area (LSOA) around a postcode, in England and Wales. They're split into a file for each postcode district, so the full postcode never leaves the page. The page offers up to three periods with their shares, rather than choosing. Picking one sets the wall type to typical for that age.
- The Valuation Office's periods and RdSAP's age bands don't line up exactly: `PERIODS` in `js/age.js` has the best fit for each.
- `tools/ages.py` is run by hand once a year, when new figures come out.
- The data now in `data/ages/` is from the council tax figures for 31 March 2026 and the ONS postcode lookup for May 2026. Counts under five are hidden in the source and treated as none. Homes built since 2009 are counted year by year, so about 4% of them are missed.

## Next

1. **Certificate lookup by postcode or address.** The [official service](https://get-energy-performance-data.communities.gov.uk) covers England and Wales. It needs a secret token, which a GitHub page can't hide, so this means a small server. Address data may be used only for energy performance purposes: read the terms first. Certificates give descriptions, not U-values. Scotland has [its own register](https://www.scottishepcregister.org.uk/).
2. **Cooling.** Adds sun through windows (direction and shading), people, appliances and humidity.
3. Stone walls, and several rooms added up.
