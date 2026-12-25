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

- **Cold day temperatures:** the 99% column of [MCS's table](https://heatloadcalculator.mcscertified.com/docs/reference-sources/design-conditions), from CIBSE Guide A. It has 14 places. `tools/cities.py` covers the other cities and towns of about 200,000 people or more by MCS's method: the nearest station, less 0.6°C for each whole 100 m above it. Where two are about as near, it takes the colder. Aberdeen's nearest is Edinburgh, 156 km away, so it's the least certain.
- **Likely range:** walls 20% either way, draughts 40%. A judgement, not a statistical range.
- **Warm-up:** 12 Wh per m² of floor per degree. A rough allowance.
- **Radiators:** output changes with (water minus room)^1.3, against the usual 50°C rating.
- **Prices:** average direct debit price cap, January to March 2027.
- **Stone walls:** RdSAP's sums, 3.0 (sandstone, limestone) or 3.3 (granite, whinstone) minus 0.002 for each mm, at its usual 500 mm. Thicker walls can use the known U-value box. Cob is from table S6.

## Built: cooling

The worst half hour of a cloudless 21 July.

| Part | Sum | Source |
|---|---|---|
| Sunshine | Clear-sky direct, sky and ground-reflected light, by hour, latitude and direction | [ASHRAE clear-sky model](https://bigladdersoftware.com/epx/docs/8-3/engineering-reference/climate-calculations.html), July values. Tends to read high |
| Through windows | area × 0.7 for the frame × 0.9 × the glazing's share let in × shading | RdSAP 10 table 24; [SAP table P3](https://files.bregroup.com/bre-co-uk-file-library-copy/filelibrary/SAP/2016/CONSP-14---Appendix-P---V1_0.pdf) for shading. High-performance triple is typical |
| Walls and roof | area × U × difference, with the outside warmed by the sun | Absorbs 0.6 on walls and 0.8 on flat roofs, 0.4 for lofts: rough |
| Fresh air | As for heating, plus drying it from 10 g/kg to half humidity | Typical |
| People | 115 W each | CIBSE Guide A, seated |
| One-hose portables | 450 m³ an hour of extra outside air | [US Department of Energy tests](https://www.energy.gov/sites/prod/files/2014/05/f15/pac_tp_noda.pdf), 254 to 286 cubic feet a minute |

- Sunshine is averaged over three hours, for the heat that walls and furniture soak up. Rough.
- Outside air swings by 10°C, hottest about 3pm on the clock. Rough.
- **Likely range:** sun 30% less to 20% more, walls 20%, draughts 40%. A judgement.
- Electricity used: a unit for every 3.5 of cooling (split) or 2.5 (portable). Typical.
- Each outside wall has its own windows and direction. The glazing and shading are the same throughout a room. Heated spaces next door count as cool as the room.

## Built: a year's heating

[SAP 2012](https://files.bregroup.com/SAP/SAP-2012_9-92.pdf)'s monthly method, for one room: tables U1, U3, U5 and U6 for the weather, 9a for how much free heat is useful, 9b for cooling while the heating is off, and 9c for the total.

- Heating is off for two equal spells a day, adding up to 24 less the hours heated. SAP uses 7 and 8 hours on weekdays.
- Medium weight (250 kJ/K for each m² of floor) and average shading (0.77) throughout.
- Free heat indoors is 5 W for each m² of floor, not the people and appliances set for cooling, which are for a busy moment. Typical.
- `place` is the last city picked. It stays when the cold-day temperature is changed by hand. Without one, UK average weather is used.
- The price is today's, for the whole year. Standing charges are left out.
- It leaves out SAP's adjustments for heating controls and wind.

## Built: several rooms

Rooms are saved in the browser and added up. Cooling totals say "up to", as rooms peak at different times.

## Decisions

- UK homes first.
- **Room types** set the temperature in MCS's design table (from CIBSE), which is higher for some rooms in homes built since 2007. If the age changes, the temperature follows, unless it was changed by hand. Types don't change the draughts: published figures run from 0.5 to 3 air changes an hour for a bathroom.
- **Draughts** are nothing in a room with no outside wall, roof or ground floor, as MCS does. An open chimney still counts.
- **Radiator sizes** are 600 mm high, from [Stelrad's EN 442 figures](https://www.stelrad.com/wp-content/uploads/2022/04/28968_Stelrad-HS_ClassicCompact_Web-1.pdf): 923 W a metre single (n 1.29), 1,732 W double (n 1.33), rounded up to a length that's sold.
- **Air conditioner sizes** are the common ones, a typical list. The page warns against going far bigger.
- Looked at in other calculators and left out: L-shaped rooms, a copied summary, two-hose portables, shop links, email, step-by-step screens, and flat extras for north-facing rooms or kitchens.
- The energy certificate is pasted in. Nothing to host, and nothing leaves the browser.

- **Building ages** are council tax counts for the small area (LSOA) around a postcode, in England and Wales. They're split into a file for each postcode district, so the full postcode never leaves the page. The page offers up to three periods with their shares, rather than choosing. Picking one sets the wall type to typical for that age.
- The Valuation Office's periods and RdSAP's age bands don't line up exactly: `PERIODS` in `js/age.js` has the best fit for each.
- `tools/ages.py` is run by hand once a year, when new figures come out.
- The data now in `data/ages/` is from the council tax figures for 31 March 2026 and the ONS postcode lookup for May 2026. Counts under five are hidden in the source and treated as none. Homes built since 2009 are counted year by year, so about 4% of them are missed.

## Built: moving to another device

Everything entered goes into a JSON file, saved from and opened at the bottom of the page. Opening one replaces the settings, and adds its rooms to those already there. A room with the same name is replaced.

## Next

Nothing is under way. Ideas, roughly in order of use:

1. **Certificate lookup by postcode or address.** The [official service](https://get-energy-performance-data.communities.gov.uk) covers England and Wales. It needs a secret token, which a GitHub page can't hide, so this means a small server. Address data may be used only for energy performance purposes: read the terms first. Certificates give descriptions, not U-values. Scotland has [its own register](https://www.scottishepcregister.org.uk/).
