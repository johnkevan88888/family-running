# Celebrity League

The Celebrity League is shared by the Family and Everyone modes. All distances
uses each celebrity’s highest age grade across their eligible races. A distance
filter shows each celebrity’s highest age grade for the selected distance.
The nationality filter can be combined with any distance. A celebrity with
multiple listed nationalities appears under each one. Each result keeps its
workbook rank for the selected distance.

Compare an athlete adds a highlighted, unranked row in age-grade order.
The picker uses the selected site's published All-Time Overall leaderboard.
Changing Distance looks up the athlete's result and position for that
distance. The display uses the exported age grade and time class, which can
be Official or Unofficial. Excel places the row after any equal scores using
the published percentages. The nationality filter applies to celebrity rows.
Find comparison row jumps to the highlighted result.

The private Celebrity Participants and Celebrity Races tables mirror the core
columns of Participants and RaceResults. Celebrity IDs use their own namespace.
The participant table adds nationality, what the person is known for, a birth
source and fame era. Each race has a source, course type, notes and a Ready or
Review status. Review rows are kept privately for follow-up.

Excel uses the same open-class standards and age factors as the championships.
It looks up age and sex by celebrity ID at the time of the race. VBA orders
the unrounded grades within each league and assigns shared ranks for equal
scores. Among equal results for one person, it uses the earlier race and then
the distance and event name for a stable choice. The website shows the
published grades to two decimal places.

The [import script](../scripts/import-celebrity-results.ps1) accepts an editable
private candidate, a verified backup and a CelebrityRaceTimes source workbook.
Repeating an import skips existing results. Contradictory identity or time
fields stop the import for review. Existing reviews and notes stay on the
private sheets.

The extended staged export adds shared celebrity standings and athlete
comparison placements to the complete workbook bundle. The placement file
keys each position by site, league, and public athlete ID. It is created
from the same bundle's published standings after the participant privacy
pass. The manifest is the final write. The table uses the standard
league columns in the same order and adds a result link. Excel supplies the race
year, time class, combined sex, age-on-race-day and distance code, and age-graded
category. The link opens the official result when verified. Other linked results
are marked Sourced and open the published source. Dates of birth, lookup
factors and private source notes stay in the workbook.

The 74-file review uses the extended capability ending in
`:celebrity-league=3` and the existing staged validation and comparison tools
with `--approve-new-files data/celebrity_league.csv,data/celebrity_comparison_placements.csv`.
Promote the full bundle
after the usual approval. Once the celebrity file is tracked, the guided
updater selects the extended contract. Existing tooling can still request the
72-file contract during review.
