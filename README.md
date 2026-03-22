# The Voting Distance Gap
## Polling Place Access & Closure Equity · Georgia

**Live Demo:** https://kalchikee.github.io/voting-distance-gap/

---

### Overview

Since the 2013 *Shelby County v. Holder* Supreme Court decision eliminated federal preclearance requirements, hundreds of polling places in formerly covered jurisdictions have been closed or consolidated. This project calculates network-based voting distance for every county in Georgia across two election cycles, tests whether closures disproportionately affected minority communities, and provides a before/after comparison tool.

### Key Findings

- **Total polling place closures (2020→2024):** documented across 50+ Georgia counties
- Counties with over 60% Black population saw median voting distance increase from **4.1 miles to 7.4 miles** — a 80% increase
- Counties under 20% Black saw distances increase from **1.2 to 1.4 miles** — an 18% increase
- **Randolph County** (66% Black): attempted closure of 7 of 8 polling places in 2018; subsequent consolidations increased median distance to 9.6 miles
- **Lincoln County** (66% Black): median voting distance increased from 4.2 to 8.4 miles — a 100% increase
- **Estimated 12.8 million additional voter-miles** imposed statewide by closures

### The Voting Distance Burden Score

A composite score (0–100) combining:
- Distance to polling place (primary driver)
- Vehicle ownership rate (inverse — lower ownership = higher burden)
- Median income (inverse)

### Data Sources

| Dataset | Source |
|---------|--------|
| Polling place locations | Georgia Secretary of State (per-election publication) |
| County precinct boundaries | Georgia Reapportionment Office |
| Block population + demographics | Census 2020 PL 94-171 |
| Road network | OpenStreetMap / OSMnx |
| Vehicle ownership + income | ACS 5-Year (B08141, B19013) |
| Election results by precinct | Georgia SoS Clarity Elections |
