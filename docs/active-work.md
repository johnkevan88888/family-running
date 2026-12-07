# Active Work

## Celebrity League local implementation — 4 December 2026

The private working XLSM now has separate Celebrity Participants and Celebrity
Races tables. The original workbook and an atomic rollback copy were verified
against the pre-install fingerprint. The installed workbook matches the
candidate that produced the reviewed export. The existing combined lookup
model, connections, participant inputs and fixed race values match the backup.

The import created 160 profiles and 183 race rows. Repeating the import added
zero rows. Excel graded 178 Ready results. Five remain in Review for an
unverified time, date of birth, race distance or identity. The shared export
has 323 standings, including 155 overall and five distance views. A separate
audit checked the age at each race, score arithmetic, best-result selection,
ranks, race details and finish-time precision against the workbook.

The current capability and the extended 73-file bundle were verified. Excel
automation reported a COM error after writing each final manifest. Both
manifest-complete bundles passed independent CSV validation, and all 71
pre-existing data CSVs matched after removing only bundle and update markers.
Repository, vendor, CSV, Gallery, export and preview safety regressions passed.
Browser smoke and the real-data celebrity distance tests passed on desktop and
mobile in both site modes.

The populated review artifact is in
`test-artifacts/celebrity-league-preview` in the league worktree. Tracked data
promotion and publication are pending the normal approval. See
[the league contract](celebrity-league.md) for the first bundle review.

The standard league column update is now in the private working workbook and
the populated local preview. The table uses all eight standard columns,
followed by the result link. The result link opens the verified timing record
where available and the published source for other results. The standing
export carries the workbook's race year, time class, sex/age/distance code and
age-graded category.

The revised 73-file export passed staged bundle and CSV validation. All 323
standings kept the same ranks, times and scores, and the 71 other data files
matched after normalizing only export markers. Six standings link to three
verified official race records. Desktop and mobile checks covered both site
modes and every populated distance filter. The working workbook and rollback
copy match their independently verified fingerprints.

The Nationality filter also passed in both site modes on desktop and mobile.
Tests combined it with Distance, checked both nationalities for a dual-national
entrant, kept the exported rank visible, and verified the empty state. The
populated local preview returned seven British and four Australian 10 km
standings in each site mode.

Compare an athlete now displays the selected mode's All-Time result in a
gold row at the position exported by Excel. Find comparison row jumps to
that result. The 74-file staged bundle passed validation, and an independent
audit checked all 142 positions against the published grades and compared
the 72 previous data CSVs after normalizing export markers. The validated
workbook and rollback copy are installed. The desktop and mobile tests
covered placement after ties, nationality filtering, missing and stale
distance results, and clearing the selection. The live local preview
displayed the example comparison fourth overall and second at 5 km in
both modes. The CSV validator rejected an intentionally incorrect position.
Repository safety, vendor, CSV, Gallery, staged export, data updater, preview
artifact and full browser smoke checks passed.

## Combined Celebrity League and initials release candidate — 5 December 2026

The release branch starts from current main, including the Gallery photo
retirement in PR #177. It uses the complete reviewed 74-file Excel bundle.
All promoted CSVs match that bundle byte for byte. The review confirmed that
nine existing profiles switch to initials and receive new public profile IDs.
The race results and age grades match the previous public data. This candidate
uses the standard pull request and both-mode Deploy Preview review path.
The release rebuilds the Gallery catalogue from the approved public data.
The Celebrity League browser check also runs on the published artifact for
future data refreshes. The affected News and Gallery framing fixtures resolve
the current public IDs from the export.

On 7 December, the PR #178 conflict was resolved with the fictional News
fixtures introduced by PR #179. Export regression tests, both-mode
Celebrity League browser checks, and repository and Gallery validation
passed on the combined tree. Its public site and all 74 CSVs match the
approved preview byte for byte.

## Open: browser calculation the Excel-only rule forbids — 10 November 2026

`athlete.js` chooses personal bests and `leaderboard.js`/`athlete.js` compute
12-month windows and activity rankings in the browser; no automated check
enforces the Excel-only calculation rule.

Located while designing the change-tier mutation proof, confirmed in the
current code: `athlete.js:326` and `athlete.js:339` sort results to select a
best, `athlete.js:823` and `leaderboard.js:328` derive a twelve-month window
from the export timestamp, and `leaderboard.js:364` ranks athletes by activity
over that window. Every grep for an enforcing check found only incidental
matches -- page filenames, and the one sanctioned division in
`age-grade-contract.js`.

So the rule in `AGENTS.md` rests on review alone. It is recorded here rather
than seeded as a proof fault, because a fault nothing detects measures the
suite's coverage and not the tier's correctness. John tracks it as F-15 in his
external audit; that series is not in this repository, and only `F-03` appears
anywhere in these notes, so the number is recorded here for reference rather
than as a local identifier.

## Open: exported values reaching markup are not proved escaped — 10 November 2026

`AGENTS.md` requires every exported CSV value that reaches a page as markup to
be escaped, headings and table headers included. Nothing enforces it.

Found by the change-tier mutation proof. Removing one `escapeHTML` call from
`leaderboard.js` and running **all 115 checks** produced no failure. The fault
routed to the full suite, so this is not a gap in a narrowed tier: it is a gap
in the suite.

`tests/browser-smoke.mjs` does assert escaping in places, but not for the value
the proof unescaped, so the guarantee holds by review rather than by check. The
second such gap recorded today, alongside the browser-calculation one above.

Fixing it means asserting the escape at the point exported values become markup,
not adding another page-level spot check. Not attempted here.

## Change-tier classifier in shadow mode — 10 November 2026

Regression scope is now classified from the diff, and a second advisory CI job
reports what a narrowed run would have been. It gates nothing: `Test static
site` still runs all 115 checks on every Pull Request and remains the required
check.

### Only the data tier ships

Three tiers were designed, declared and costed. The read audit then found two of
them unsafe, and they were withdrawn rather than shadowed:

| Tier | Verdict |
| --- | --- |
| data | 20 checks, no holes, every member mutation-tested. **Ships.** |
| gallery-editorial | 9 holes: nine checks outside it read `gallery-data/*.json`. Withdrawn. |
| runtime | **55 holes.** The private media pipeline imports `gallery-contract.js`, `gallery-media-policy.js`, `gallery-upload-contract.js` and `gallery-podium-framing.js`, all root runtime files, so a change to any of them can change the verdict of dozens of checks a 25-check runtime tier would skip. Withdrawn. |
| gallery-admin | 109 checks against the suite's 115: a saving of nothing. Withdrawn. |

`gallery-data/**`, the root runtime files, `assets/`, `vendor/` and
`gallery-admin/**` therefore fall to `full`. Shadowing a tier the audit already
calls wrong would gather agreement evidence about the wrong thing.

### The audit moved three checks into the data tier

This answers the question directly: do the validator and updater self-tests
belong in the scripts tier?

Their traced reads said to look closer -- `tests/export-bundle-validation.mjs`
reads 74 real exported files and `tests/staged-export-workflow.mjs` 74 -- and a
mutation test settled it. Dropping one row from one leaderboard CSV:

| Check | Verdict changed? |
| --- | --- |
| `tests/export-bundle-validation.mjs` | **yes** - moved to the data tier |
| `tests/staged-export-workflow.mjs` | **yes** - moved to the data tier |
| `tests/verify-production-data.mjs` | **yes** - moved to the data tier |
| `tests/gallery-photo-review-bridge.mjs` | no |
| `tests/simple-data-update.mjs` | no |
| `tests/gallery-admin-catalog.mjs` | no |
| `tests/gallery-family-uploader-browser.mjs` | no |

So the first draft was wrong about three of them: a check whose answer a refresh
can change belongs to the refresh, whatever it is nominally testing. The four
that read exported data without depending on it are declared in
`dataSurfaceExceptions` with that evidence, rather than loosening the audit --
a NEW check that reads `data/` still fails until somebody reviews it into one
column or the other.

`tests/staged-export-workflow.mjs` is worth a note: it passed the first mutation
tried (one file's ExportBundleID) and failed the next two (a dropped row, a
removed manifest row). One mutation is not a membership test.

### What the tiers cost, measured

Every check was timed on its own -- 115 checks, 2226 s (37.1 min) sequentially
-- so the table is costed rather than guessed:

| Tier | Checks | Solo cost | Saving |
| --- | --- | --- | --- |
| data | 20 | 559 s (9.3 min) | 75% |
| full | 115 | 2226 s (37.1 min) | - |

The data tier grew from 400 s to 559 s when the audit moved three checks into
it, `tests/export-bundle-validation.mjs` at 154 s being almost all of that. A
75% saving on the routine case, honestly measured, is worth more than the 82%
the first draft claimed while missing three checks that a refresh can break.

The data tier's saving is almost entirely one exclusion:
`tests/gallery-d1-expression-depth.mjs` at **621.8 s**, Cloudflare D1
expression-depth parity, which a promoted CSV bundle cannot affect. A routine
refresh has been running it every time.

**There is no gallery-admin tier.** One was designed on an estimate of ~17
minutes. Measured, it was 2225 s against the suite's 2226 s -- a saving of
nothing, because the private media pipeline *is* most of the suite and the only
checks a `gallery-admin/**` change cannot affect are five that run in under a
second between them. It was dropped on that measurement; those paths fall to
`full` like anything else unrecognised. A tier that names a saving it does not
deliver is worse than no tier.

### Why the data tier is a bundle predicate, not a union over paths

The first design classified each changed path and took the union. Every real
refresh carries `gallery-admin/generated/catalog-snapshot.js`, so under that
rule all three of the last refreshes would have been read as gallery-admin
changes and run the private pipeline -- the exact cost the tier exists to
avoid.

The data tier is therefore `isLightweightDataRefresh`, exported from
`scripts/validate-pr-release-path.mjs` and shared with the release-path gate so
the two cannot disagree about what a refresh is: the complete 72-CSV bundle,
the routine derived artifacts, optionally the handoff note, no new CSV and no
changed header. A partial bundle is not a cheaper refresh, it is a broken one,
and classifies as `full` with reason `incomplete-bundle`.

The predicate is shared but the title gate is not: `assessReleasePath` returns
`full-preview` for any title without `[skip netlify]`, and a refresh is a
refresh whatever the title says, so the tier is decided from the diff alone.

### The declared table is the source of truth

`scripts/change-tiers.mjs` holds it, and the classifier consults no generated
data at runtime. The membership rule is the only one: a check belongs to a tier
when that tier's paths can change its verdict. That puts the validator and
updater self-tests -- `export-bundle-validation` (154 s),
`staged-export-workflow`, `pages-deployment-verification`, the data-update
tests (269 s and 107 s) -- in the scripts tier, because each exercises its
subject against fixtures it builds itself and new CSVs cannot change its
answer.

The floor is three checks, not ten: repository safety, the Node engine and the
browser runtime contract, about half a second together. The suite's own
contracts -- the lane table, the suspension watch, the parallel runner, the
release paths -- only a change to `scripts/` or `tests/` can break, so by the
same rule they belong to the scripts tier. Keeping them as a safety margin
would have cost 58 s on every tier.

### The trace record

`tests/fixtures/check-read-surfaces.json` keeps only the paths a tier can be
declared over: exported data, editorial metadata, brand assets, vendored
libraries and the published root files. A full trace is 6324 paths and 371 KB,
four fifths of it module resolution -- every check "reads" the `scripts/` and
`tests/` files it imports, and no tier is declared over those because any change
there runs everything anyway. Filtered, it is 1298 paths and 62 KB with nothing
the audit uses removed.

Two notes on producing it. The trace is only trustworthy for a check that ran to
completion, so the tracer reports any check that failed while traced; four did
on the first run, and three were contamination from concurrent work of mine
rather than anything about the checks. The fourth,
`tests/gallery-photo-review-browser.mjs`, failed because the artifact had been
rebuilt from mutated data and so carried a bundle ID the repository no longer
had -- `Stale result export.` was the check being right.

### The read trace audits the table; it does not generate it

`scripts/trace-check-reads.mjs` runs every check once under an `fs` hook and
records which repository files it opened, into
`tests/fixtures/check-read-surfaces.json`. `tests/change-tier.mjs` then fails
when a check reads a tier's files and is not in that tier.

One direction only, deliberately. A check inside a tier that never opened one
of its files is not a fault -- it can be responsible for a path it does not
read, by asserting the file is absent or by asserting on output built from it.
Tracing sees reads, never responsibility.

An earlier attempt to derive the table statically, by scanning each check's
transitive module closure for path mentions, said a `data/**` change needed 39
of 114 checks -- including `gallery-batch-review-refresh` and
`gallery-withdrawal-finalizer-service`. It matches the word `data` or a CSV
name anywhere in any imported module. That approach was abandoned, and the
lesson is why the trace measures rather than infers.

### Checks run with their registered arguments

Found while wiring the tier runner, and it would have been a quiet disaster.
The suite registers three checks with a flag --
`['scripts/sync-vendor.mjs', '--check']`,
`['scripts/sync-private-face-detector.mjs', '--check']` and
`['scripts/build-gallery-admin-catalog.mjs', '--check']`. Without `--check`
those scripts REGENERATE what they are supposed to be verifying. A runner that
spawned the bare script path would have turned three checks into three silent
rewrites of the working tree, passing every time.

`readRegisteredCheckCommands` now reads the arguments along with the path, and
the tier runner, the proof runner and the read tracer all use them.
`tests/change-tier.mjs` asserts that any of those three appearing in a tier is
registered with `--check`. No damage was done: both files were already current,
so write mode happened to be a no-op.

### How a data fault is judged

The proof applies each data fault on top of a complete synthetic refresh -- one
new consistent ExportBundleID across all 72 public CSVs, the manifest among
them, plus the regenerated catalogue -- because that is how a data change really
arrives.

The manifest being one of the 72 rather than an extra caused the first proof run
to fail outright: the builder rewrote the whole list and then rewrote the
manifest again, looking for an identifier it had just replaced. The base failed
to build, every data fault was skipped, and the run reported `base-invalid`
seven times rather than quietly passing -- which is what the control exists
for. A
single mutated CSV is `incomplete-bundle` and classifies as `full`, so judging
the data tier against a one-file diff would prove nothing about the data tier.

The base runs first with no fault in it, and must both classify as the data
tier and pass it. A fault "caught" by a tier that already fails on clean data
has been caught by nothing.

The classifier stays in the loop: each fault's tier comes from the diff it
produces, exactly as on a real Pull Request. Where a data fault does not present
as a complete refresh -- adding a new CSV is not a refresh -- it routes to the
full suite and that is reported rather than overridden.

The runner mutates the working tree in place and restores it precisely,
refusing any path that already has uncommitted changes. An interrupted run
cannot restore: a killed run during development left `data/athlete_results.csv`
modified, which `git checkout --` undid. Nothing is ever committed by it.

### Agreement tracking

The advisory job emits one fixed-shape line per Pull Request --
`CHANGE_TIER_SUMMARY pr= head= tier= reason= result= data_refresh= checks=
seconds=` -- carrying no paths and no diff content, because the Actions log for
a public repository is public. It emits on every run, including those that
narrow nothing, since those still count towards the criterion.

`scripts/collect-tier-agreement.mjs` reads the Actions history and reports the
count of agreeing runs, the number of real refreshes classified as the data
tier, and any disagreement. It is read-only: it lists runs and reads logs, and
writes, merges and triggers nothing. The disagreement that matters is a tier
passing where the required suite failed -- that is the tier table being wrong,
and it is the whole reason for shadow mode.

### The nine-fault proof, run

Control first: a clean synthetic refresh classifies as the data tier and passes
all 20 of its checks. Without that, a fault "caught" by a tier that already
fails on clean data would have been caught by nothing.

| # | Fault | Routed to | Outcome |
| --- | --- | --- | --- |
| 1 | a dropped CSV row | data (20) | caught by `validate-csv` |
| 2 | a mismatched ExportBundleID | data (20) | caught by `validate-csv` |
| 3 | a file missing from the manifest | data (20) | caught by `validate-csv` |
| 4 | Family data in Everyone | data (20) | caught by `validate-csv` |
| 5 | a News time precision the contract forbids | data (20) | caught by `validate-csv` |
| 6 | a calculator conformance mismatch | data (20) | caught by `validate-csv` |
| 7 | an unescaped value in markup | full (115) | **undetected by any check** |
| 8 | suppression broken in `gallery-contract.js` | full (115) | caught by `tests/gallery-contract.mjs` |
| 10 | suppression result discarded in `gallery.js` | full (115) | caught by `tests/gallery-framing-uploader-integration.mjs` |
| 9 | a stray file in the artifact | full, `incomplete-bundle` | caught by `validate-csv` |

Eight of nine caught, and ten of ten once fault 8 was re-seeded as a runtime
defect. No tier ever passed where the full suite failed, which is the result
that would have condemned the table. 52m 32s for the nine, 103 s for the
re-seeded pair, and the working tree restored clean after each.

Fault 9 routes to the full suite rather than the data tier, because a new CSV is
not a refresh -- reported rather than overridden.

### Fault 8 re-seeded as a runtime defect

The first version of fault 8 added a suppressed athlete's tag to a public
manifest, and `build-gallery-admin-catalog --check` caught it -- because
suppressing a tagged athlete makes the catalogue stale, not because anything had
noticed a photo being shown. That is an accident, not a guarantee, so it was
re-seeded as a runtime defect with the catalogue kept current.

There is no separate podium suppression to break. Suppression is applied once,
at `gallery.js:64`, and the championship podium decoration and the Race moments
panels both read the filtered list. That is the right architecture, and it means
a single defect at that line exposes every surface at once. So the two sites
where a defect could realistically be introduced were seeded instead:

| Site | Defect | Caught by |
| --- | --- | --- |
| `gallery-contract.js` | the filter returns everything it was given | `tests/gallery-contract.mjs` |
| `gallery.js` | the filter runs and its result is discarded | `tests/gallery-framing-uploader-integration.mjs` |

**Both are caught, so there is no third coverage gap.** The second is worth
recording because the check that caught it is not an obvious guard and might
have been catching it incidentally: breaking `gallery.js` the same way with the
suppression list left EMPTY passes. It therefore fails on the suppressed photo
appearing, which is the guarantee, not on the edit.

Fault 7 is a suite coverage gap, recorded separately above.

### Three bugs the proof found in itself

Each would have produced a flattering result:

1. The base failed to build, because `listDataCsvFiles` returns 72 public CSVs
   *of which the manifest is one*, and the builder rewrote it twice. Every data
   fault reported `base-invalid` rather than passing against a base that was
   never valid.
2. Fault 2 looked for the committed bundle identifier that the base had just
   replaced, so it could not be seeded at all.
3. `readCsvMetadata(head, head, ...)` compares the head commit against itself
   and so reported a file the run had just CREATED as present at both ends with
   an unchanged header. The classifier was told a brand-new CSV belonged to a
   complete refresh and agreed; fault 9 routed to the data tier on a fiction. A
   harness that feeds the classifier false metadata can only flatter it.

### Shadow-mode exit criterion

20 Pull Requests where the tier's outcome and the required job's agree,
including at least three real data refreshes classified as the data tier, plus
the nine-fault proof green. Nothing is promoted before that.


## Browser checks render the published artifact — 10 November 2026

Every check that serves the real site now serves `test-artifacts/preview-site`
instead of the repository root, so CI renders what GitHub Pages deploys.

The gap this closes: the repository is a superset of the site. A runtime file
absent from `publishedSiteEntries` still exists in the working tree, so a check
served from the root loaded it and passed while production answered 404 for the
same request. `tests/preview-artifact-safety.mjs` already compared two
hardcoded runtime lists against the allowlist, but nothing proved the published
set complete for a page nobody had thought to list — and rendering the site was
the one check that could have.

`scripts/check-lanes.mjs` is the single place that decides it:
`publishedSiteScripts` names the five site-serving browser checks and
`environmentFor` hands each one `SITE_ROOT`. Both the full suite and
`scripts/run-gallery-photo-checks.mjs` take it from there, so a check cannot be
served the artifact in one and the repository in the other.

`tests/published-site-browser-root.mjs` (new, 35 s) proves the chain rather
than asserting about it. It copies the built artifact, withholds `gallery.js`,
and requires `tests/gallery-thumbnail-layout.mjs` — a real registered browser
check — to fail against the incomplete copy and pass against the complete one.
Both directions, because a proof that it fails is worthless without the control
showing it passes.

Two ordering faults were found and fixed in the writing, not after:

- Four site-serving checks were registered **above** the artifact build in
  `scripts/run-all-tests.mjs`. At `--jobs=1` the runner follows registration
  order, so they would have rendered the previous run's artifact. Moved below
  the build; `tests/check-lanes.mjs` now asserts the ordering, and a control
  that moves one back fails with
  `tests/gallery-thumbnail-layout.mjs renders the published artifact, so it
  must be registered after the build`.
- `scripts/run-gallery-photo-checks.mjs` had the same fault: three of them ran
  before its own build. Reordered and asserted.

### A missing artifact has to say so, not just fail

`scripts/serve-site.mjs` refuses a root that is not a directory, so a server
cannot answer 404 to everything and have a check report an empty page.

That was not enough on its own, and the gap was found by asking the question
rather than assuming: with the artifact deleted, all four site-serving checks in
the photo-only group failed and none served a 404, but only two said anything
useful. `tests/gallery-photo-details.mjs` and
`tests/gallery-photo-review-browser.mjs` read a site file -- `utils.js`,
`gallery-data/hidden-athlete-ids.json` -- BEFORE standing up a server, so they
aborted on a bare `ENOENT` for whichever file came first and never reached the
refusal.

The root is now resolved through one guard, `resolveSiteRoot(fallbackRoot)` in
`scripts/serve-site.mjs`, which checks it where it is resolved rather than at
the first read. All five site-serving checks call it, none reads
`process.env.SITE_ROOT` directly, and
`tests/published-site-browser-root.mjs` asserts both and requires every one of
them to emit the message with the artifact absent. After the fix all four give
the identical line, exit 1, zero 404s:

```
Cannot serve <path>: it is not a directory. A site root pointing at the
published artifact needs "node scripts/build-preview-artifact.mjs" to have
run first.
```

### Why the photo-only path needed checking separately

The two CI steps are mutually exclusive: `pnpm test` runs when the scope is not
`photo-only`, and `scripts/run-gallery-photo-checks.mjs` runs when it is. So on
a photo-only Pull Request the full suite never runs, and that group executes
the site-serving checks on its own.

Its ordering was wrong before this change, the same fault as the suite's:
thumbnails, photo details and framing-browser at positions 11, 12 and 14 with
the build at 16. Reordered, and asserted against the real `photoReviewChecks`
list.

The new invariants cannot regress on that path, which is why the contract check
was not added to it. `scripts/classify-gallery-photo-review.mjs` admits
photo-only only for exactly one *modified* gallery manifest, so such a Pull
Request cannot touch the runner, the lanes or a test; any code change forces the
full suite, which carries both.

The derivations in `tests/check-lanes.mjs` and the new check exclude
themselves from their own scans. A file that names what it is looking for finds
itself first: that trap bit four times here, after biting the launcher
derivation the same way in Stage 3. The exclusions say so where they are.

Also widened, deliberately: expectations a check reads from a site file — the
data CSVs, the brand image, the gallery manifests, the framing document — are
read from the served root as well, so an assertion compares the served page
against the served data rather than against the repository's copy of it.

### Validation

- Full suite on the final code: **114 checks, exit 0, 34m 57s**, zero
  `INVALID` lines, pinned Chromium 149.0.7827.55. The new contract check and the
  four moved checks all ran in their new position, against the artifact the
  suite had just built. Slower than the 25m 6s run on the same machine an hour
  earlier; the contract check accounts for about 37 s of that and the rest is
  unexplained variance, as a 42m run on 8 November was.
- Focused photo-only path: **all 17 groups, exit 0, 344 s**, with the build at
  group 13 and every site-serving check after it.
- The five site-serving checks run individually against the artifact:
  `browser-smoke` pass, `gallery-thumbnail-layout` 4 s,
  `gallery-photo-details` 14 s, `gallery-photo-review-browser` 21 s,
  `gallery-podium-framing-browser` 120 s.
- Negative controls: withholding `gallery.js` fails the carrier (exit 1);
  moving a site-serving check above the build fails `tests/check-lanes.mjs`;
  a missing document root is refused by name.

Not done here: the standalone `pnpm run test:browser` script still defaults to
the repository root, which is the convenient default while editing a page.
`docs/testing-and-release-protocol.md` records the two-line form that
reproduces CI.


## Open: a browser-smoke evaluate races a navigation — 9 November 2026

One headed run in five fails with:

```
everyone/desktop: locator.evaluate: Execution context was destroyed, most
likely because of a navigation
```

Seen in run 4 of five headed `tests/browser-smoke.mjs` runs on 9 November,
aborting that run; the other four completed cleanly and the headless run
passed. Not introduced by the threshold change: the original code used
`locator.evaluate` at the same point, one call returning a number where it now
returns an object, so the exposure is unchanged. Which navigation raced it is
unidentified, because the message names neither the page nor the step.

To fix by wrapping that call so its failure names the page and the step it was
measuring. Not by retrying it: a retry would hide which step raced and how
often, and nothing in this suite retries.

## Chart resize failure: attribution corrected — 9 November 2026

The Modern Standby finding covered two full-suite failures. They are not
equally settled, and the earlier handoff note above conflated them.

Suite #2 ran 6 November 14:35:13 to 15:52, with the System log recording a
standby entry (506) at 14:52:14 and the exit (507) at 15:52:15. It failed
`gallery-batch-review-refresh`, about 17 minutes in, which is where the
standby entry falls. That attribution stands: 20 isolated runs on an awake
machine never reproduced it.

Suite #3 ran 7 November 08:12:17 to 08:55:50, entirely inside a standby
window. It failed the progression chart's resize check.

The chart failure is **not established as solely caused by Modern Standby**.
Standby remains a plausible trigger for suite #3, but the same check has since
failed twice on an awake machine with no `INVALID` line:

- 8 November 12:02:28 to 12:45:04, sequential, against the then 5,000 ms
  budget. That run took 42m 36s. The next full run on the same machine the
  same hour, 12:58:10 to 13:27:56, took 29m 46s, and other awake runs fall
  between 29m 46s and 37m 09s. So the machine was slow for a reason nobody has
  identified, despite a keep-awake hold being held throughout and the
  suspension watch reporting no gap. Slow is not suspended, and neither is
  explained.
- 9 November, `FAMILY_RUNNING_TEST_JOBS=4`, against the current 30,000 ms
  budget.

So at least one other trigger exists. The two are not equivalent evidence: a
5-second budget expiring is consistent with a slow machine, while 30 seconds
is not, and in both the canvas sat exactly one viewport step behind a
container that had already reflowed correctly. Neither CPU saturation (six
busy cores of twelve, chart check alone) nor a second concurrent Chromium
reproduces it.

`tests/browser-smoke.mjs` now records, on a timeout only, the
`requestAnimationFrame` ticks observed during the wait, the
`ResizeObserver` and `Chart.resize` callback counts, visibility and focus, the
whole container-to-backing-store size chain, and a screenshot, so the next
occurrence explains itself. The parallel default stays 1 until it does.

## Stage 3, the parallel runner — local implementation, 9 November 2026

Branch `codex/stage-3-parallel-runner` from `ecec3d7`. 113 checks now, with
`tests/check-lanes.mjs` and `tests/parallel-runner.mjs` added. Default
concurrency stays 1, so every existing caller is unaffected until the defaults
are flipped in a follow-up. `.github/workflows/pr-checks.yml` gained an
optional `jobs` dispatch input, empty on every pull request, so a one-off CI
run at `--jobs=3` can be measured without changing what pull requests do.

## Chart resize settle window — 9 November 2026

Branch `codex/chart-resize-settle` from `a00a145`. A full-suite run failed the
progression chart's resize check twice while the container had already
reflowed correctly and only Chart.js's `ResizeObserver` callback was late; the
same check passed alone in 3m 39s. The two chart waits now share one
`chartSettleTimeoutMs` of 30 s, and the stability check waits for the fitted
size to hold for 250 ms continuously instead of sampling once. Both poll, so a
healthy run is unchanged in duration.

## Stage 3 preconditions, PR B — local implementation, 8 November 2026

Branch `codex/stage-3-prep-gallery` from `d99bf48`. All 55 `pending()` returns
in `protected-archive-batch.mjs`, `protected-archive-job.mjs` and
`protected-archive-lifecycle.mjs` now give one of twenty reasons from the
exported `pendingReasons` list, through the existing diagnostic observer. An
unlisted reason is reported as `unclassified`; the Actions log is public and
the runner holds Cloudflare credentials. The returned object is unchanged, and
nothing touches a migration, SQL, a Worker contract or `gallery-admin/`.

`protected-archive-purge.mjs` keeps its three unnamed returns: it is an
internal library with no observer parameter and no log sink, so naming them
would mean threading an observer through the owner route. Its three stages are
already in the enum, so it can follow without new names.

## Stage 3 preconditions, PR A — local implementation, 7–8 November 2026

Branch `codex/stage-3-prep-harness` from `bd16270`. The six browser-smoke
timeout sites now report `timed out after N ms waiting for <condition>; last
observed <value>`. `waitForNetworkToSettle` warns rather than fails, because it
has 31 call sites and `networkidle` legitimately does not settle on a busy
machine. The `decode()` call was removed rather than given a message: it had no
timeout and its rejection carried no information.

`scripts/suspension-watch.mjs` samples both clocks and exits 75 with an
`INVALID:` line when either is over 30 s late, assessed after a failing check
as well as a passing one. `scripts/suspension-boundary.mjs` queries the System
log per updater phase boundary; only the workbook export and staged validation
stops, and the later boundaries warn. Both are pure-function tested, and the
runner's failure path is driven end to end through its `--self-test` seam.

All 111 checks pass in 31m 38s on an awake machine, pinned Chromium throughout,
no `INVALID` line. A forced 250 ms timeout was used to verify the message
format. Next: PR B (`pending(reason)`) follows after A merges, and the
parallel runner waits for separate approval.

## Pipeline Stage 2B — local implementation, 6 November 2026

Branch `codex/pipeline-stage-2b` from `aec25ff`. Browser checks run Playwright's
pinned Chromium everywhere and report the binary and version; `launchChromium`
is the only launch point, guarded by `tests/browser-runtime.mjs`.
Artifact-safety probes mutate a throwaway copy of the build inputs, and the
test asserts the live tree was never written to.

The `EncodingError` was not the SVG fixture, which already carried explicit
dimensions. `img.decode()` is a rasterisation request Chromium 149 refuses for
a vector source at `deviceScaleFactor: 2`; the checks need only a loaded image,
so they wait on `complete`/`naturalWidth`.

All 109 checks pass in 33m 18s on Node 24.18.0, with Chromium 149.0.7827.55
throughout. Next: approval to push and open its own Pull Request; Stage 3 also
needs this clean pinned-Chromium run reproduced in CI.

## Pipeline Stage 1 — committed, awaiting approval to push, 6 November 2026

Branch `codex/pipeline-stage-1` in a fresh clone of `origin/main` at `7f2f631`;
local `main` was behind with uncommitted merged work and was left untouched.
Node 24.x is declared and enforced, and `leaderboard.js` whitelists `CardType`.

All 108 checks pass in 33m 44s on Node 24.18.0, with both-mode desktop and
mobile captures. The suite passes on installed Chrome and fails under `CI=1`,
where `tests/gallery-podium-framing-browser.mjs` cannot decode its SVG fixture;
that is a browser-binary fault, not this change.

Next: approval to push and open a standard-preview Pull Request. Stage 2B
follows as its own PR and must produce a clean pinned-Chromium run locally and
in CI before Stage 3. Carried risk F-03: exported data stays in the public
repository, unaddressed, and needs its own decision.

## Five-mile Gallery catalogue test correction - 5 November 2026

John's desktop release run reached `tests/gallery-admin-catalog.mjs` after the
generated catalogue check passed, then stopped before any push or Pull Request.
Its independent distance-order oracle omitted canonical `5 Mile`, so the newly
promoted Official result failed the vocabulary assertion. The catalogue
generator already compares mile/km distances correctly; this was a test
omission, not a source-workbook or public-data failure.

The corrected oracle orders `5 km`, `5 Mile`, `10 km`. New synthetic fixtures
cover selection of five miles over five kilometres, ten kilometres over five
miles, a longer Unofficial result being ignored and a different runner keeping
their own five-kilometre result at the same event. Both modes are checked. The
previous failure was reproduced and the corrected catalogue test passes.

Repository safety, vendor, both-mode CSV/News/Gallery, age-grade/Gallery
contracts, all 10 artifact-safety groups and the 117-file artifact build also
pass. The agent full-suite/browser attempts still encounter the session's
localhost navigation denial, so they are not full acceptance evidence. Preserve
the completed-prefix desktop log and rerun the full suite on the corrected
exact head; a completed prefix cannot stand in for a passing complete suite.

Only this test and handoff documentation change on top of the existing approved
feature commit. Public runtime, all 72 CSVs, the private catalogue, workbook and
staged bundle remain unchanged. The stopped release plan/state and helpers were
backed up under the ignored `five-mile-release-recovery-20261105` directory.
The refreshed plan pins the corrected feature commit, its tree and exact
85-file allowlist; no old suite or preview approval is reused. Required full
suite, exact-head CI, responsive captures, both-mode preview review, owner merge
policy and Pages/live verification remain mandatory before publication.

Continue using the same recovered `run-five-mile-release.cmd`. The full desktop
suite must pass before it can push. The original approval remains restricted
to this five-mile release and its reviewed complete bundle. No workbook access,
new export, data promotion or remote publication is part of this correction.

## Overall-only five-mile release - approved, promoted and awaiting PR checks, 29 October 2026

John explicitly approved the private workbook backup/inspection/correction,
then approved complete-bundle promotion, pushing/opening PRs and merging/
publishing after required checks. Five miles follows 1 Mile: results, Overall
and Official Results News only. No dedicated five-mile standings, crown groups,
records or calculator options are approved. Excel/VBA owns all calculations.
The 72 public CSV paths, headers and age-grade formula contract are unchanged;
the workbook capability adds `official-news-distances=7`.

The stable canonical private workbook was installed at 16:57 UTC on 29 October.
It and the reviewed candidate have verified SHA-256
`1B4041DC53C74C64E244C61159EE0C07DF0A1F542E0AF525BD25E51A3658B7BE`.
Its dated private backup is
`CODEX WORKING COPY BEFORE FIVE MILE 20261029-165728-372-a438bbb1.xlsm`,
verified against saved predecessor SHA-256
`9B1489B7B82F51BC03C9703182D1CCCD36C4A5EF52B40659AC7EA5CF7F3B13D0`.
Original backups, preserved unsaved snapshots and exact source/VBA/query audits
remain outside Git under the private task directory
`C:\Users\johnk\AppData\Local\Temp\family-running-five-mile-20261028`.
The saved corrected source passed all 4268 lookup-row and 232 result/input
controls. Source times are exact; age grades agree within 1e-12. Both combined
lookup Data Model sources and worksheet views survived the real native refresh.
The temporary migration helper was removed before saving. The source installer
passed 8 atomic-install and 11 predecessor-comparison checks. No private workbook
or VBA has entered Git, Library or the public artifact.

The complete authoritative bundle is `20261029T131547979Z-11126180`, retained at
`test-artifacts/workbook-export-staging/five-mile-native-20261029-131547-875-d6148746`.
Workbook terminal-state validation, complete repository validation and review of
its reconciliation passed. The two added Official results are Darryl Watton:
11 October 2009 Marathon, 02:59:34, 68.1%; and 30 March 2011 5 Mile,
00:30:38, 71.7%. The existing 230 public results are unchanged and none removed.
Only the distance label was corrected; the source event spelling was preserved.

Family standings/history remain unchanged and its News stays at 51 rows.
Everyone News grows from 91 to 93 rows. Its five-mile entry has all 22 Distance
context fields blank and exported Overall contexts populated. The marathon
makes Darryl the Everyone men's absolute record holder and All-Time Official
champion, adds 56 comparison targets, updates 29 Marathon/All Time crown-standard
rows and revises the historical crown/News snapshots. SourceRow references
shift after insertion. Dedicated distance matrices remain unchanged.

The complete bundle is promoted in the isolated `codex/five-mile-support`
workspace only. Previous data is retained there under
`test-artifacts/workbook-export-promotion/20261029170309574/previous-data`.
The derived private Gallery catalogue was regenerated: Everyone gains exactly
the two new Official race choices and Family remains unchanged. Normal main,
the earlier stopped updater state and unrelated local edits are preserved.

The 107-group owner-run suite passed before promotion on 29 October at 13:58 UTC,
including both-mode browser smoke and responsive captures of the five-mile
filter/Overall-only cases. Those captures use baseline data and synthetic News
fixtures. On promoted data, repository/vendor/CSV/Gallery/age-grade validation,
168 export regressions, catalogue verification, staged-workflow regressions,
10 artifact-safety cases and the 117-file publication build passed locally.
The promoted full local run stops at the first browser test because this agent
session denies localhost browser access. The updater regression also reaches a
blocked MSYS Git subprocess. These are recorded environment limitations; require
the complete CI suite and fresh responsive screenshots on the exact PR head.
Evidence is under `test-artifacts/five-mile-preparation-20261028`, including the
source-install verification, staged data reviews and promoted-check logs.

Next: open one ordinary standard-path PR containing the five-mile support and
complete reviewed data. Runtime and validator/capability changes require a
successful Netlify preview. Review the exact diff and both-mode responsive
captures, require full CI and preview success, then merge under John's explicit
approval and verify the exact Pages deployment and live bundle. Do not re-export,
weaken a gate, or touch private services or the older updater recovery state.

## Updater/Gallery correction release — approved, 25 October 2026

John explicitly approved pushing, opening the PR, merging and cleaning up the
completed correction. Proceed through the standard Netlify preview, required
GitHub checks and exact-head review before merging. Verify the Pages run for
the merge and unchanged public output before removing this feature branch.
Preserve the stopped `data/refresh-20261025-162601` export/state, its staging
and promotion evidence, and the separate domain-transfer-notes stash. Cleanup
is limited to this correction's worktree/branch, with ignored validation
evidence copied to the primary `test-artifacts/data-updater-release-20261025`.
The private-service activation and recovery/publication of the separate stopped
data refresh remain distinct work; this release does not open Excel or publish
that pending bundle. The implementation evidence below remains applicable.

## Isolated updater and Official Gallery race choices — local implementation, 25 October 2026

John requested that unrelated Git edits no longer block the routine updater.
Work is isolated on `codex/data-updater-isolation` in the managed
`data-updater-isolation` worktree, rebased from `54a0ac1` onto main `67297b3`
after John's completed data PR #160. The only overlap was the generated
catalogue, regenerated from main's complete bundle. The current second data
refresh in the primary checkout is not being changed, resumed or exported.

New launches use a dedicated clean worktree; pending files and the caller's
index/branch remain in place. Existing saved updates resume in their original
folder. The fixed workbook staging location is retained through a verified
physical-path/Git-registration context shared by Node and PowerShell. Data-only,
approval, review and live-verification checks remain intact. Final isolated
cleanup leaves normal main and unrelated edits alone. No workbook, live data,
remote branch, PR, merge, setting or deployment has been changed.

The second reported stop was separate: the Family uploader browser test picked
the first John result at Niagara Falls, now an intermediate Unofficial split,
then omitted the required distance choice. The original failure was reproduced
using synthetic photos and a copied public-derived catalogue. John clarified
the product rule: only Official results, keeping each runner's longest Official
distance for the exact event/date. Both private catalogues now apply that rule,
retain the full pictured-person roster and use a new revision namespace to
reject stale saved indices. No public results or published photo associations
are rewritten. The private Family help text explains the rule.

The final combined change at code commit `85e750f` on main `67297b3` passed the
complete **107-group suite**, exit 0, on 25 October at 17:11 UTC. This includes
repository safety (456 tracked files), vendor/CSV/News/Gallery validation,
actual local D1 integration, artifact safety/build, both-mode browser smoke and
responsive captures. All **24** isolation, **48** automatic refresh and **46**
merge-policy cases pass. The earlier isolation-only full run also passed on
`54a0ac1`. Focused catalogue tests pass, covering official splits, independent people/dates/events, mile/km
ordering, unofficial-only people, duplicates and unknown-distance refusal.
The corrected desktop/mobile uploader journey also passes against an ignored
source fixture containing the exact stopped 72-file bundle
`20261025T162608003Z-6077E17F`; all files remain byte-identical to the primary
checkout. Its Niagara choice is exactly John's `H. Mar`. Captures were inspected.
The saved real phase remains `promoted` on `data/refresh-20261025-162601`.

The rebuilt public artifact has exactly the same 117 paths and bytes as main
`67297b3`, including all 72 CSVs, CNAME and Gallery manifests. Evidence is under
`test-artifacts/updater-official-artifact-comparison.json`,
`updater-official-longest-full-suite.log`, and
`data-refresh-browser-repro-20261025/official-longest-proof.json` plus its
before/after browser logs. Fresh Family/Everyone desktop/mobile championship
captures were inspected, as were the corrected private-uploader captures.
External media is blocked in the public smoke fixtures; this is local layout
evidence, not live media-delivery proof.
Release requires the standard preview path and John's explicit push/PR/merge
approval; activation of the private services is separate. The existing stopped
data branch still has old code: reconcile it with the released correction and
revalidate its preserved complete bundle before resuming. Do not re-export,
discard its state, or add code changes to a data-only publication.

The earlier domain-transfer notes remain recoverable in stash
`66294a84aec4405123495a615fb88bfa4785eb49`
(`data-updater-recovery-20261025-domain-transfer-notes`) and the primary
`test-artifacts/data-update-recovery-20261025` backups. Reconcile those notes
after the legacy update is completed; do not drop the stash or overwrite this
handoff. No push, PR, merge, service activation or workbook access occurred here.

## Current-code batch publication continuation — approved work in progress, 23 October 2026

John approved building/testing and releasing the runner-only correction through
PR/checks/preview/merge with unchanged public output, then final safety checks
and publication of #155. Originals/history must remain intact. No Worker
deployment, migration or purge is authorized. This supersedes the previous
missing-runner approval gate, not any per-photo safety check.

Work is isolated on `codex/gallery-batch-publication-continuation` from current
main `3d287645dde8ffd539338e480a4245667386b00d`. The new manual protected
continuation derives the original held run from authenticated job storage;
`prepare` checks readiness and `observe` records a verified separate owner merge.
No claim transfer, stale checkout replay, original/media operation, cleanup,
consent writing or GitHub merge capability is added. Existing protected service
checks and anchored GitHub readers remain authoritative. Validation and release
evidence will be recorded here before handoff; no local result is live proof.

The focused continuation tests pass all **66 synthetic cases**, and the complete
**106-group suite passed** with exit 0 and unchanged tracked non-documentation
source fingerprints. The fixtures use generated
pixels, actual local SQLite guards and protected HTTP adapters, and fake GitHub
only. Both modes, original/refreshed reviews, unchanged original claims/data,
late eligibility failures, owner-only merge observation, lost replies and exact
durable completion are covered. No real media is a test fixture.

Raw-Git builds of current main and implementation commit `65dca8b` have exactly
the same **117 public files**, including all 72 CSVs, CNAME, suppression and
**Family 2 / Everyone 0**. An independent anonymous GET of all 117 production
files matches current main byte-for-byte; eight both-mode desktop/mobile
Gallery/championship checks passed and four Gallery captures were inspected.
External media/analytics were blocked in those automated captures: they prove
static layout, not media delivery or current private eligibility.

The owner session is restored. Read-only saved-batch inspection confirms the
original two-photo job and #155 review remain recorded, with its publication
checkbox still unticked. The 22:34:42 UTC GET-only checkpoint confirms #155's
head `a96ba33277547ccdb80e3efcf0e8955526a08d52`, exact description and one-file
manifest are unchanged; it remains open/unmerged. Ruleset 18119142 still permits
only the owner-role Pull Request exception, and the existing processing
environment remains owner-protected/main-only. No settings changed.

Ignored evidence: `publication-continuation-before-snapshot.json`,
`publication-continuation-current-main-canonical-proof.json`,
`publication-continuation-code-canonical-proof.json`, and
`release-verification-publication-continuation-before/report.json`, all under
`test-artifacts/`. Full-suite evidence is in
`publication-continuation-full-suite.json` and its matching `.log`. This includes
repository/vendor/CSV/Gallery validation, local D1 expression-depth parity,
private-service and recovery guards, artifact safety/build, and both-mode
desktop/mobile smoke tests. Four current championship captures were also
inspected. A fresh fetch confirms main remains `3d287645dde8ffd539338e480a4245667386b00d`;
no synchronization change or additional implementation correction was needed.
No push, PR, deployment,
publication grant, refresh or photo publication has occurred in this correction
yet. The already-approved remaining sequence is the correction release with
unchanged public output, then a protected #155 refresh, fresh checks/preview,
owner grant, current-code prepare, separate exact-head owner merge, normal
Pages/live verification and current-code observation of that merge. Stop on any
failed eligibility check; do not replay processing or replace consent/history.

## PR #155 publication preflight blocked before mutation — 23 October 2026

John approved protected publication preparation, fresh consent/exclusion checks,
merge and normal Pages/live verification, preserving originals/history and
excluding Worker deployment/purge. The preflight found a missing released
current-code continuation; **no publication grant, workflow replay, merge or
other remote write was made**. The preceding refresh/check/preview evidence is
valid, but it does not resolve this final workflow connection.

The held batch's original run is `39966811134`, still completed/successful at
attempt 1 and pinned to `4a9523b9716ad0b05918c538f38b8847969fc562`.
`gallery-archive-job.yml` checks out `${{ github.sha }}` and derives its claim
reference from `${{ github.run_id }}`. Rerunning that old run does not load the
anchored client released later. An offline diagnostic imported its exact Git
client with verified unchanged dependencies and synthetic in-memory transport:
both Family and Everyone reject advanced main with `Batch base main changed.`
after one synthetic GET and zero writes. This is a diagnosed compatibility
failure, not a failed live publication attempt or evidence of revoked consent.

The current runner has the corrected publication logic but no dispatch option
to continue an existing held run with current code. A new ordinary dispatch
supplies a different claim reference, and the service correctly rejects claim
transfer. The deployed workflow inventory contains no separate publication
continuation; the review-refresh workflow is explicitly non-publication and
rejects publication-requested jobs. Do not repurpose it, rewrite receipts,
reset/transfer the claim, restore the old PR tip, rerun stale code, or bypass the
protected publication check. The testing protocol's anchored-refresh section
already states this current-code/same-held-run requirement; the preceding
handoff should have called out its missing runtime connection.

Final GET-only checkpoint at 22:11:59 UTC confirms #155 is open/unmerged with no
auto-merge; head `a96ba33277547ccdb80e3efcf0e8955526a08d52`, title, description,
one-file diff and manifest SHA-256
`64639b06c1ccfaa2c16683db37a273b31e79fca2ef0dc02f8ef74b11fe4cb8a1` are unchanged.
The fresh exact-head photo check `40029933112` remains successful. Main remains
`3d287645dde8ffd539338e480a4245667386b00d`; anonymous live manifests still match
the prior hashes at **Family 2 / Everyone 0**. No source photo, tag, framing,
consent, original or history was changed. The owner page's read-only “Refresh
saved batches” returned `Failed to fetch`; no private eligibility was inferred
from that UI failure and no publication control was clicked.

Ignored diagnostic evidence: `test-artifacts/pr155-publication-runner-diagnosis.json`
and `pr155-publication-blocked-checkpoint.json`. Only local handoff/diagnostic
files changed; no implementation was altered. Next approval needed: build/test
and release the narrowly scoped protected current-code continuation through a
standard PR/checks/preview/merge, with unchanged public output, then resume the
already-requested #155 preparation/publication. Preserve the exact held job,
original run identity, per-photo evidence and shared claim throughout. No Worker
deployment, migration, re-upload, new consent or purge is implied. Stop if any
fresh eligibility check fails; do not replace evidence automatically.

## PR #155 protected refresh passed; review remains unmerged — 23 October 2026

John approved one protected refresh, fresh checks and preview only. The single
new run [`40029773771`](https://github.com/johnkevan88888/family-running/actions/runs/40029773771)
succeeded on released main `3d287645dde8ffd539338e480a4245667386b00d`,
attempt 1, using the existing owner-approved `gallery-processing` environment
and held job `job_dbf12644-dad4-4f89-9409-eca6ba7eafcd`. No credential,
environment or GitHub setting changed. No original processing claim was replayed.

[`PR #155`](https://github.com/johnkevan88888/family-running/pull/155) now has
head `a96ba33277547ccdb80e3efcf0e8955526a08d52`. Its two parents are the
unchanged original review head `469bad70fd1288e92efe05829c566decc01f9468`
and that current main. The original review history, title and description are
preserved. It still changes only `gallery-data/family.json`, whose SHA-256 is
unchanged: `64639b06c1ccfaa2c16683db37a273b31e79fca2ef0dc02f8ef74b11fe4cb8a1`.
The protected run rechecked the saved per-photo consent, exclusion, framing and
derivative evidence without regenerating photos or replacing evidence. Its
receipt reports `unmerged-review-refreshed`, `replayed:false` and
`publicationEnabled:false`. This establishes live refresh success, not future
publication eligibility or an independent audit of every private storage row.

Fresh required CI [`40029933112`](https://github.com/johnkevan88888/family-running/actions/runs/40029933112)
tested the exact refreshed head merged with current main. All **17 photo-only
groups passed in 178.5 seconds**; the whole required check took **3m50s**. It
selected `photo-only (bounded-new-public-photos-only)`, not the full code route.
Preview-link maintenance and Netlify deployment `6adbd744a4e00c727e41d991`
also passed; the two informational Netlify checks are neutral, not failures.

The [fresh Family preview](https://deploy-preview-155--thunderous-moxie-c5aac5.netlify.app/gallery.html?site=family)
contains four photos: the existing two plus the unchanged two-photo batch.
Everyone remains empty. The raw-Git candidate build has 117 files, with only
the unchanged candidate Family manifest differing from main. All 106 non-HTML
preview bodies match that build byte-for-byte. All ten HTML pages pass strict
DOM equivalence after only the exact deployment-bound Netlify toolbar and
known same-origin anchor-path normalization. The empty Pages-only `.nojekyll`
is the sole permitted preview omission. Eight both-mode desktop/mobile
Gallery/championship checks passed; four Gallery responsive captures were
visually inspected. Those automated captures block external media and analytics.
Separately, the fresh in-app Family preview visibly loaded both new photographs,
including the group photo with per-runner distances/results. No photo was
uploaded, edited or reprocessed. The fresh preview was left open for John.

Final GET-only reconciliation at 21:59 UTC confirms #155 is **open, unmerged,
with no auto-merge**, current main is unchanged, and the anonymous live Gallery
manifests remain byte-identical at **Family 2 / Everyone 0**. No Worker deployment,
migration, purge, photo publication or new consent occurred.

Ignored evidence: `test-artifacts/pr155-stale-base-refresh-before.json`,
`pr155-stale-base-refresh-dispatch.json`, `pr155-stale-base-refresh-approval.json`,
`pr155-stale-base-refresh-run-proof.json`, `pr155-stale-base-refreshed-ci.log`,
`pr155-stale-base-refreshed-canonical-proof.json`,
`batch-publication-preview-pr155-stale-base-refreshed/report.json`,
`pr155-stale-base-refresh-final.json` and `pr155-stale-base-refresh-final-proof.json`.
This handoff is local only; no documentation push was made.

No blocker remains for this approved review-refresh gate. **Next separate
approval:** protected publication preparation and fresh per-photo consent and
exclusion checks for #155, then exact-head merge, normal Pages deployment and
live verification if John accepts the preview. Do not merge under the current
approval. If eligibility has expired or changed, stop rather than replaying
processing, resetting the held job or replacing consent/history automatically.

## Stale-base correction released as PR #158 — 23 October 2026

The approved nine-file correction was pushed as
`38a2900efed521f52ae98dfb4a42209b909f05ed` and released through standard
[`PR #158`](https://github.com/johnkevan88888/family-running/pull/158).
It merged at 21:44:51 UTC as
`3d287645dde8ffd539338e480a4245667386b00d`, using the existing owner-only
Pull Request route after every required check passed. No GitHub rule, setting,
environment or credential was changed. The configured owner-only PR exception
was used; no failed check was bypassed.
The merge has exactly the checked main and correction parents, and its tree
matches the reviewed correction tree.

Validation: the completed 105-group local suite and 19-group release retest
remain source-hash bound. Fresh required CI
[`40026862445`](https://github.com/johnkevan88888/family-running/actions/runs/40026862445)
selected the full code route and passed all **105 groups**, including all
**143 synthetic refresh cases**. Netlify deployment
`6adbd12d06fd6045caf4ebd2` passed. Both site modes were reviewed on desktop
and mobile: eight automated Gallery/championship checks and eight inspected
screenshots. All 106 non-HTML preview bodies were byte-identical; the ten HTML
pages passed strict DOM equivalence after only the existing exact Netlify
toolbar/known same-origin anchor-path normalization. The Pages-only empty
`.nojekyll` is the sole permitted preview omission. Real media and analytics
were blocked; these captures prove layout, not real-photo delivery.

The normal push-triggered Pages run
[`40029000499`](https://github.com/johnkevan88888/family-running/actions/runs/40029000499)
passed for the exact merge. Its actual `github-pages` artifact `12534395524`
was downloaded and inspected in memory without path extraction. Fresh
raw-Git baseline, candidate and merge builds, all **117 artifact files**, and
all **117 anonymous live response bodies** match byte-for-byte, including
72 CSVs, CNAME, suppression and **Family 2 / Everyone 0**. Eight post-release
desktop/mobile checks passed across both modes. Production bytes were not
normalized. This establishes the static repository/Pages release only.

GET-only reconciliation at 21:46:34 UTC confirms **PR #155 remains untouched,
open and unmerged**, with no auto-merge. Its original head remains
`469bad70fd1288e92efe05829c566decc01f9468`; title, description and sole
`gallery-data/family.json` candidate are unchanged. Manifest SHA-256 remains
`64639b06c1ccfaa2c16683db37a273b31e79fca2ef0dc02f8ef74b11fe4cb8a1`.
No live private job, photo, consent, tag, framing or history was mutated. No Worker
deployment, migration, protected refresh, live media processing, purge or photo
publication occurred.

Ignored evidence: `test-artifacts/stale-base-premerge-proof.json`,
`stale-base-required-ci.log`, `stale-base-preview-review.json`,
`batch-publication-preview-stale-base-158/report.json`,
`stale-base-merged-canonical-proof.json`, `stale-base-pages-download.json`,
`stale-base-pages-archive-proof.json`,
`release-verification-stale-base-after-release/report.json`,
`stale-base-release-after-snapshot.json` and
`stale-base-final-release-proof.json`. This completed handoff is local only
after the merge; no follow-up documentation push was made.

No release blocker remains. **Next separate approval:** one protected refresh
of the existing #155 review from the released correction, followed by fresh
checks and preview, stopping with #155 unmerged. Preserve its original held
job, photos, manifest, consent, tags, framing and history; do not replay the
original claim, reset the batch or re-upload photos. This release does not
establish live refresh success or current private eligibility. If the fresh
checks reject expired/changed eligibility, stop and report it rather than
weakening checks or automatically creating replacement evidence.

## Stale-base correction — approved release checks passed, 23 October 2026

John approved synchronization/retest, a separate standard correction PR,
required checks and both-mode preview review, then merge. Normal Pages is
conditional on unchanged public output and Family 2 / Everyone 0. PR #155 must
remain untouched and unmerged; no Worker deployment, live refresh or photo
publication is included.

Fresh fetch confirms current main remains
`e36498fd1ba70662ae993ab940d790023f0c37de`, the exact completed 105-group
local-suite baseline, so no rebase was needed. The further **19-group release
retest passed**, with all nine working-file hashes unchanged throughout and
all six implementation/test hashes matching that full suite. It includes the
143 refresh cases, existing batch/client/handoff/publication/purge safety
integrations, repository/vendor/CSV/Gallery validation, artifact safety and
both-mode browser checks. Only this release handoff was added afterward.

A fresh raw-Git current-main build and anonymous live-site reads prove all
**117 public files** byte-identical, including 72 CSVs, CNAME, suppression and
**Family 2 / Everyone 0**. Eight desktop/mobile Gallery/championship checks
passed for both modes with all external media blocked. The GET-only #155
checkpoint at 21:20:11 UTC confirms its original head
`469bad70fd1288e92efe05829c566decc01f9468`, description and one-file manifest
unchanged; it is open/unmerged with no auto-merge. This is repository/static
evidence, not fresh private eligibility or a live refresh.

Ignored evidence: `test-artifacts/stale-base-release-retest.json`,
`stale-base-current-main-canonical-proof.json`,
`release-verification-stale-base-before-release/report.json`, and
`stale-base-release-before-snapshot.json`. The exact nine-file scope remains
listed below. Next within the approved gate: commit/push that correction,
required CI, successful standard preview review, exact-head merge and normal
Pages artifact/live verification. Keep #155 and its held job/photos/evidence
unchanged; any protected refresh is still separately approved.

## Batch refresh stale-base correction — locally complete, 23 October 2026

John approved only a local fix and tests for stale-base handling and clearer
failure reporting. Work is isolated on `codex/gallery-batch-refresh-stale-base`
at released main `e36498fd1ba70662ae993ab940d790023f0c37de`; the parent's
unrelated changes and the existing handoffs below are preserved. No fetch,
GitHub/Cloudflare resource call, PR change, live refresh or media access is part
of this preparation. PR #155's last remote checkpoint remains the historical
record below, not a newly verified live result.

The original client first failed against a synthetic reproduction of the
observed stale PR-base response. The correction accepts an older base field only
for a review with an independently verified original receipt/history and only
after proving `original base -> reported base -> pinned actual main` ancestry.
Both PR endpoints are checked independently. Creation and unanchored replay keep
exact-base equality. Main/ref races, exact ownership, immutable candidate bytes,
one-file tree, current consent/exclusion/framing/derivative checks, bounded
history and non-forced updates retain their existing protections. Subsequent
anchored reads apply the same proof; no stored receipt or PR metadata is repaired.

Failure reporting now identifies allowlisted refresh stages and, when known,
the affected photo's position. Existing sanitized transport categories are
forwarded, but raw errors, responses, IDs, URLs, tags, consent and credentials
cannot enter these diagnostics. An observer failure cannot change the outcome;
an uncertain branch-update reply is observed, not blindly retried. No processing,
cleanup, publication or additional service capability was added.

Validation: all **143 focused synthetic refresh cases pass**, including
stale snapshots, unsafe ancestry/ownership rejection, lost replies, immutable
protected records, subsequent publication/removal simulations, and fake-HTTP
execution of the real runner's failure paths. The **complete 105-group code
suite passed**, with all six implementation/test file hashes unchanged before
and after execution. This includes the existing 169-case batch GitHub client,
138-case photo-only review classifier, consent/withdrawal/removal integrations,
repository/vendor/CSV/Gallery validation, artifact containment and both-mode
browser smoke tests. Local D1 checks used isolated temporary Wrangler storage,
not Cloudflare. Fresh championship and Gallery desktop/mobile screenshots for
both modes were visually reviewed. Gallery screenshots block all off-origin
media and prove layout/fields, not real-photo pixels or live delivery; independent
synthetic framing pixel tests also passed.

A contained raw-Git build plus exactly the nine scoped working-tree files
matches all **117 public files** from released main byte-for-byte, including all
72 CSVs, CNAME, suppression and **Family 2 / Everyone 0**. Evidence is ignored:
`test-artifacts/stale-base-red-test.log`, `stale-base-final-focused.log`,
`stale-base-full-suite.log`, `stale-base-full-suite.json` and
`stale-base-final-canonical-proof.json`. The final artifact comparison includes
this completed documentation; the earlier pending proof is also retained.

Exact tracked scope: `scripts/gallery-media/archive-diagnostics.mjs`,
`scripts/gallery-media/batch-review-refresh.mjs`,
`scripts/gallery-media/github-batch-review-client.mjs`,
`scripts/run-gallery-batch-review-refresh.mjs`,
`tests/gallery-batch-review-refresh.mjs`,
`tests/helpers/private-gallery-lifecycle-fixtures.mjs`, and these three docs:
`docs/active-work.md`, `docs/decision-log.md`, `docs/testing-and-release-protocol.md`.
No runtime website/data/manifest, Worker, migration, workflow or dependency changed.

No local blocker remains for this correction. Next gate: approve synchronization/
retest and a separate
correction PR/checks/preview/merge, with unchanged public output and Family 2 /
Everyone 0. One protected refresh of #155 remains a later, separate approval;
local tests do not prove it. Preserve the existing job, photos, manifest, consent,
tags, framing and history. Do not replay the original claim, reset the batch or
ask John to re-upload the photos. No deployment, migration, purge or publication
is required or authorized by this local correction.

## PR #155 protected refresh — stopped unchanged, 23 October 2026

John approved one protected refresh, then fresh checks/preview, stopping with
#155 unmerged. Exactly one manual run was dispatched:
[`40015778580`](https://github.com/johnkevan88888/family-running/actions/runs/40015778580),
attempt 1, pinned to current main `e36498fd1ba70662ae993ab940d790023f0c37de`
and original held job `job_dbf12644-dad4-4f89-9409-eca6ba7eafcd`. Existing
`gallery-processing` owner review was approved for that run; no environment,
credential, branch policy or GitHub setting changed. The run failed in the
refresh step at 20:00:58 UTC. Its log contains only the generic fail-closed
message, so the exact live failure stage is not available. No retry was made.

GET-only reconciliation at 20:02:36 UTC confirms #155 is still open/unmerged,
without auto-merge, on its unchanged original head
`469bad70fd1288e92efe05829c566decc01f9468`. Title, description and the sole
`gallery-data/family.json` candidate remain byte-identical; manifest SHA-256 is
`64639b06c1ccfaa2c16683db37a273b31e79fca2ef0dc02f8ef74b11fe4cb8a1`.
Main and live manifest bytes remain unchanged: Family 2 / Everyone 0. Candidate
Family 4 / Everyone 0 is still review-only. No fresh synchronize event/checks or
refreshed preview were established, and the older preview is not fresh evidence.

A bounded GET-only diagnostic reproduced a definite client blocker using the
actual GitHub responses: both PR endpoints report base SHA `532f64a...`, while
the main ref is `e36498fd...`. `refreshStoredGalleryBatchReview` passes new main
to `checkedPull` before updating the review; that strict metadata equality
rejects the unchanged PR with `Changed, stale or unowned batch review.` The
diagnostic made seven GETs through the released client, no writes and no
protected/media calls. It used a public-history reconstruction, not an actual
protected receipt or eligibility approval. This proves the reproducible GitHub
metadata blocker, but the generic run log cannot exclude an earlier protected
failure. The synthetic fixture's `advanceMain` automatically updates every
PR's base field, so the current tests do not represent this observed response.

Ignored evidence: `pr155-protected-refresh-before.json`,
`pr155-protected-refresh-failed.json`, and
`pr155-refresh-read-only-diagnosis.json` under `test-artifacts/`. No production
source was edited; only this local handoff and ignored diagnostics were added.
No Worker deployment, migration, original read/re-upload, media processing,
consent/tag/framing write, cleanup, purge, merge or publication was performed.
The original claim was not transferred or replayed.

Next gate: approve a local-only correction/test for this exact stale-base
response, preserving independent main-ref/ancestry, ownership, immutable manifest
and all per-photo safety checks, with privacy-safe failure-stage reporting.
Release and another protected refresh remain separately gated. Do not reset the
batch, renew consent or ask the user to upload/tag/frame these photos again.

## Batch refresh correction — released and production verified, 23 October 2026

The approved correction was released through PR
[#157](https://github.com/johnkevan88888/family-running/pull/157), preserving the
13-file scope listed below. Exact reviewed head is
`283c095cbd721d6dd1e7c273c99807e3d50f0536`. Required run `40008143517` passed all
105 full-suite groups, in addition to the 17-group stable-source local release
retest. Successful Netlify deployment `6adbaf1e0d6ba0fbc3dd3aaf` passed eight
both-mode Gallery/championship desktop/mobile browser cases, and responsive
screenshots were visually reviewed. The exact appended Netlify toolbar was
accounted for only in ignored preview evidence; no shipped source or assertion
was weakened. Production proof below uses raw bytes without transformations.

Final pre-merge checks verified the unchanged base, exact head and 13-file diff,
all required checks, successful standard preview, resolved review threads and
the existing owner-only PR restriction. The owner-only PR merge completed at
19:19:46 UTC; no GitHub settings changed or failed checks were bypassed. Main is
`e36498fd1ba70662ae993ab940d790023f0c37de`, with exactly the reviewed head's tree.

Normal push-triggered Pages run `40010545611` succeeded for that exact merge.
Downloaded `github-pages` artifact `12526057047` and all 117 live public file
responses match pre-release main byte-for-byte, including all 72 CSVs, CNAME,
suppression and Family 2 / Everyone 0. Eight post-release captured-live browser
checks passed. External media and analytics were blocked; this confirms the
unchanged static release, not fresh photo-pixel, consent or host-removal proof.

Final GET-only PR #155 reconciliation at 19:21:45 UTC confirms it is still open,
unmerged, targeting main, with no auto-merge. Head remains
`469bad70fd1288e92efe05829c566decc01f9468`; exact title/description and its sole
candidate manifest are unchanged. Manifest SHA-256 remains
`64639b06c1ccfaa2c16683db37a273b31e79fca2ef0dc02f8ef74b11fe4cb8a1`.
The newly released refresh workflow has zero runs. Existing environment review,
main-only branch policy and required secret names were read only; values were
not read and credentials/settings were not changed. No Worker deployment,
migration, live refresh, original access, processing, purge or photo publication
occurred. The parent's unrelated dirty work remains untouched.

Ignored consolidated proof is
`test-artifacts/batch-refresh-final-release-proof.json`, completed successfully
at 19:21:56 UTC. It binds the local retest, required CI, original/candidate/merged
artifacts, actual Pages archive, live verification and before/after #155 hashes.
Supporting preview review is in `test-artifacts/batch-refresh-preview-review.md`.
This completion handoff is local only and is not an extra post-merge release.

No blocker remains for the approved correction release. The next separate gate
is one protected refresh of #155 with current per-photo safety checks, then fresh
candidate CI and preview, stopping unmerged. That would advance only its review
tip while retaining the original anchor and exact photo manifest; it has not
been performed here. Historical Actions reruns still pin old code, so later
lifecycle continuation must deliberately use released code with the original
held job/run, without transferring the claim or replaying completed work.

## Batch refresh correction — release approved and retested, 23 October 2026

John approved synchronizing/retesting and releasing this correction through its
own standard PR, required checks, both-mode preview and merge. Normal Pages is
allowed only with unchanged public output and Family 2 / Everyone 0. PR #155
must stay untouched and unmerged. No Worker deployment, migration, live refresh,
real-media processing, purge or photo publication is included.

Fresh fetch confirms main is still `532f64a6905ef57371ad8ff8d51369bb8065b6c8`;
the correction already has that exact baseline, so no history rewrite was needed.
All 13 deliverable source hashes match the completed local preparation. Seventeen
release retest groups then passed with those hashes stable: repository/vendor/
CSV/Gallery checks, all seven affected groups, existing single-photo review and
invalidation checks, artifact containment/build and both-mode browser smoke.
This supplements the recorded complete 105-group local suite; fresh required
GitHub CI must still run the full suite on the correction PR before merge.

The raw current-main artifact and fresh anonymous production readback match all
117 public files exactly, including all 72 CSVs, suppression, CNAME and Family 2 /
Everyone 0. Eight captured-live Gallery/championship desktop/mobile checks pass;
external media and analytics are blocked, so this is static-site proof only.
An older ignored helper initially compared against pre-multi-distance main and
correctly rejected those historical runtime differences; the new helper pins
current main's verified receipt instead. No public source was changed to pass.

GET-only PR #155 readback at 18:52:48 UTC confirms the original open/unmerged
head `469bad70fd1288e92efe05829c566decc01f9468`, main target, no auto-merge,
exact title/body, and its sole unchanged candidate manifest. Its original consent,
photos, tags, framing and history are not accessed or changed by this release.
Ignored evidence: `batch-refresh-release-retest.json`,
`batch-refresh-release-before-snapshot.json`,
`batch-refresh-current-main-canonical-proof.json`, and
`release-verification-batch-refresh-before/report.json` under `test-artifacts/`.
The remaining release gates are the exact committed candidate artifact, required
checks, successful standard preview and final pre-merge verification. Actual
protected refresh of #155 stays a separate approval after this release.

## Batch review refresh — prepared and tested locally, 23 October 2026

John approved preparing/testing only, preserving photos, the exact manifest,
consent, tags, framing and history. Work is isolated on local branch
`codex/gallery-batch-review-refresh`, based on released main
`532f64a6905ef57371ad8ff8d51369bb8065b6c8`, in the existing nested
`test-artifacts/gallery-podium-framing` worktree. Earlier diagnostic handoffs
below are retained. No remote state has been read or changed by this pass;
PR #155's last confirmed open/unmerged head remains the historical checkpoint
`469bad70fd1288e92efe05829c566decc01f9468`, not a new live observation.

The batch GitHub client now has an explicit anchored refresh capability, separate
from ordinary creation/replay. It verifies the immutable original receipt and up
to 16 exact forward-main refresh commits, preserves every candidate byte, and
permits only a non-forced update of that operation's own branch. Existing review,
publication and removal paths understand the verified newer tip but continue
returning the original head/base receipts; D1 history is not rewritten. Single-
photo contracts and the photo-only CI classifier are unchanged.

A separate protected refresh runner/workflow reads the existing held batch job
and each member's protected candidate before and after update. It does not claim,
transfer or complete the original job, read originals, process/upload media or
write protected records. Current consent/tags/framing/catalogue/exclusion and
actual derivative-byte checks remain service-enforced. The workflow uses the
existing owner-protected environment, exact main checkout, pinned actions,
negative main-write probe and shared publication/purge concurrency. No migration,
Worker bundle, binding, Access setting or credential change is required.

Validation completed locally: the complete 105-group suite passed, including
repository/vendor/CSV/Gallery checks, actual pinned local D1 compatibility,
artifact safety/build and both-mode browser smoke tests. The final stale-main
pending guard was additionally tested in all seven affected groups with source
hashes unchanged throughout that retest. Those groups include 68 synthetic
refresh cases, the original 169-case batch GitHub suite, protected batch and
ordinary owner workflows, 102 publication-storage cases, 52 coordinated-purge
cases and 138 real-disposable-Git review-routing cases. The classifier itself
is unchanged. A healthy stale review remains open/pending instead of becoming
automatic cancellation or cleanup authority.

Synthetic service/SQLite tests prove exact original receipts and whole-database
preservation during refresh, zero original reads/storage writes, both areas,
lost/denied/uncertain updates, late byte/permission failure and later publication
and independent removal using original receipts. Retained originals, tags,
framing and consent remain intact; storage deletion still cannot stand in for
public-host absence. No real photo is a fixture.

The canonical raw-Git-plus-local-overlay artifact matches the pinned released
main byte-for-byte: all 117 files, all 72 CSVs, CNAME, suppression and Family 2 /
Everyone 0. Both-mode desktop/mobile Gallery and synthetic podium screenshots
were visually reviewed. Browser tests block external media; blank live-image
slots are deliberate and are not photo-pixel or delivery proof. `git diff
--check` and all four changed/new runner module syntax checks pass.

Ignored evidence: `test-artifacts/batch-review-refresh-full-tests.log`,
`test-artifacts/batch-review-refresh-final-focused.json` with seven per-group
logs and stable source hashes, `test-artifacts/batch-review-refresh-artifact-proof.json`,
and the consolidated `test-artifacts/batch-review-refresh-validation.json`.
No remaining local blocker was found for this scoped refresh; live refresh,
fresh remote candidate checks and preview are still unproven.

Exact deliverable file list (generated evidence remains ignored):

- `.github/workflows/gallery-batch-review-refresh.yml`
- `scripts/run-gallery-batch-review-refresh.mjs`
- `scripts/gallery-media/batch-review-refresh.mjs`
- `scripts/gallery-media/github-batch-review-client.mjs`
- `scripts/gallery-media/protected-archive-batch.mjs`
- `scripts/run-all-tests.mjs`
- `tests/gallery-batch-review-refresh.mjs`
- `tests/gallery-batch-github-review.mjs`
- `tests/gallery-photo-review-path.mjs`
- `tests/helpers/private-gallery-lifecycle-fixtures.mjs`
- `docs/decision-log.md`
- `docs/testing-and-release-protocol.md`
- `docs/active-work.md` (including preserved earlier diagnostic handoffs)

Next gates remain explicit: synchronize/retest and release the correction via
PR/checks/preview/merge, then separately approve one protected refresh and fresh
checks/preview for #155, stopping unmerged. Historical Actions reruns still pin
old code: any later lifecycle continuation must deliberately use the released
anchored client with the original held claim/run. This pass does not perform or
prove live refresh, processing, withdrawal, publication or deployment. No push,
PR change, real-media read, purge, merge or publication occurred.

## PR #155 comparison-target refresh — completed; stale checkout persists, 23 October 2026

John approved temporarily targeting the existing merged test-fix branch, returning
to `main`, and running fresh checks without changing the photo commit or merging
the PR. The bounded operation issued only two comparison-target PATCH requests:
`codex/gallery-review-distance-check` at 17:31:15 UTC, then `main` at 17:31:27 UTC.
The fix branch remains at `6527a05cde1f2ade5c95bef975ff38adc0f5e3f9`, with the same
tree as current main `532f64a6905ef57371ad8ff8d51369bb8065b6c8`. The temporary
target did not yield a newly generated test merge during the bounded readback.
No branch ref, title, description, candidate file or repository setting changed.

The return to main triggered genuinely new pull-request run `39995772194`
(attempt 1, created 17:31:29 UTC), but both its browser-visible checkout log and
downloaded completed log prove it again checked out
`ca209f40f5e750c155f1284719acfef3b344cf2c`. That merge still has parents old main
`4a9523b9716ad0b05918c538f38b8847969fc562` and unchanged photo head
`469bad70fd1288e92efe05829c566decc01f9468`. The released shared assertion helper
is absent from that tree and present on current main. The classifier correctly
selected the full fallback with `stale-base-or-unmatched-checkout`; no assertion
was weakened. The stale run was cancelled after its checkout was established,
and cancellation is confirmed complete. This is not successful corrected CI.
Do not repeat description edits, comparison-target cycling or an old-run retry.

Final read-only reconciliation at 17:38:00 UTC confirms PR #155 is open,
unmerged, back on main, and has no auto-merge. Its exact title/body, photo head
and sole changed file remain intact. Candidate Family manifest SHA-256 remains
`64639b06c1ccfaa2c16683db37a273b31e79fca2ef0dc02f8ef74b11fe4cb8a1` (four items,
including two pending additions); the description SHA-256 remains
`c8cf50326c6a23893496641e467f342b577463e14d389719d5dc69c7aa75a56a`.
Both live manifests still byte-match the released artifact: Family 2 / Everyone 0.
Ignored evidence is in `test-artifacts/pr155-base-refresh-report.json`,
`test-artifacts/pr155-base-refresh-final-evidence.json` and
`test-artifacts/pr155-base-refresh-stale-run.log`; the last log's SHA-256 is
`6495fe579bba58010446ec5a00b92433c1a8cdbc97719611fae3c3a1fad6f624`.

Read-only source inspection identifies the safe-recovery gap: the existing
single-photo client supports an anchored, non-forced review refresh with fresh
eligibility checks, but `github-batch-review-client.mjs` requires the original
one-parent commit and exposes no refresh operation. An ordinary rebase/merge or
empty commit would invalidate that proof. The proposed next gate is local-only
preparation and testing of equivalent batch-review refresh support, preserving
the immutable original receipt, exact photo manifest and per-photo consent,
tags, framing and history. Any later live refresh would advance the branch tip
while retaining the original commit as evidence, so it needs separate explicit
approval; it is not included in this unchanged-commit approval. No such code or
live refresh has been made. No photo processing, re-upload, migration, Worker
deployment, purge, merge or publication occurred. Only this local handoff and
ignored diagnostic evidence were added.

## PR #155 description refresh — completed; stale test checkout confirmed, 23 October 2026

John approved adding one temporary check-refresh note, immediately restoring the
exact original description, and running fresh checks while keeping the photo
commit unchanged and PR #155 unmerged. The two description-only PATCH requests
were issued at 17:03:00 and 17:03:01 UTC. Readback confirms exact title/body
restoration, body SHA-256
`c8cf50326c6a23893496641e467f342b577463e14d389719d5dc69c7aa75a56a`, unchanged head
`469bad70fd1288e92efe05829c566decc01f9468`, unchanged one-file manifest SHA-256
`64639b06c1ccfaa2c16683db37a273b31e79fca2ef0dc02f8ef74b11fe4cb8a1`, open state
and no auto-merge. The exact pre-edit description is saved in ignored local
evidence for recovery; no further description edit is indicated.

This did create fresh pull-request run `39991863650`; concurrency cancelled the
duplicate `39991863318`. However, the live checkout log and subsequently saved
downloaded log prove that the new run checked out stale test merge
`ca209f40f5e750c155f1284719acfef3b344cf2c`, whose parents are old main
`4a9523b9716ad0b05918c538f38b8847969fc562` and the unchanged photo head. Its tree
does not contain the released shared assertion helper, while current main
`532f64a6905ef57371ad8ff8d51369bb8065b6c8` does. The full-suite fallback correctly
reported `stale-base-or-unmatched-checkout`. This is not fresh corrected-test
evidence. The run was cancelled after that stale checkout was established;
cancellation completed at 17:08:29 UTC. Do not repeat the note or an old-run retry.

REST, Git refs and GraphQL all agree on the stale test merge despite the PR's
recorded base now naming current main. No inline review comments/threads exist.
The existing, already-merged fix branch `codex/gallery-review-distance-check`
still points to `6527a05cde1f2ade5c95bef975ff38adc0f5e3f9`. The next separately
approved GitHub-only recovery can temporarily target that branch and return the
PR to `main`, then require a regenerated test merge containing current main and
the exact unchanged photo head before accepting fresh checks. That comparison
change is NOT included in the description-only approval and has not been made.
Do not update/rebase the photo branch, close/reopen the review, alter settings,
skip checks, or merge/publish to work around the stale test checkout.

Final read-only evidence at 17:11:39 UTC confirms the PR's description, title,
head and candidate bytes are intact; current main is unchanged; and both live
manifests still match the released byte hashes, Family 2 / Everyone 0. No code
push, new PR, Worker deployment, migration, real-media processing, re-upload,
purge or publication occurred. Only this local handoff was updated; evidence
scripts/logs/receipts remain ignored. Successful corrected remote checks remain
unproven, notwithstanding the separately recorded passing local candidate check.

## Multi-distance test correction — released; candidate CI refresh pending, 23 October 2026

The approved test-only correction was released through PR
[#156](https://github.com/johnkevan88888/family-running/pull/156). Required run
`39986989852` passed all 104 full-suite groups in one clean CI run; the ordinary
Netlify preview passed both modes at desktop/mobile sizes and was visually
reviewed. The exact-head owner-only PR merge used the existing protections after
fresh required-check, review-thread, base-ancestry and policy checks. No GitHub
settings were changed and no failed check was bypassed. Merge/main is
`532f64a6905ef57371ad8ff8d51369bb8065b6c8`; its tree matches reviewed head
`6527a05cde1f2ade5c95bef975ff38adc0f5e3f9` exactly.

Normal Pages run `39989496373` succeeded for that merge. The actual downloaded
Pages archive and all 117 live public file responses match the pre-release raw-Git
artifact byte-for-byte, including the 72 CSVs, suppression and CNAME. Eight live
Gallery/championship browser checks passed across both modes and responsive
sizes. Public manifests remain Family 2 / Everyone 0. These browser checks block
external media and analytics; they do not claim fresh photo-pixel or consent proof.

PR #155 remains open/unmerged, with no auto-merge, at the unchanged protected head
`469bad70fd1288e92efe05829c566decc01f9468`. Its one-file manifest, exact title and
description are unchanged. A fresh offline check of that exact manifest against
the released public files passed in 27.9 seconds: both modes/sizes, Gallery/viewer,
each runner's exported details, both championship URLs, Overview and every tagged
athlete. The candidate still has Family 4 / Everyone 0; none of its two additions
was published. All off-origin requests were blocked.

Fresh remote checks are **not yet established**. An exact-text no-op request did
not emit a new GitHub event. Reaffirming the existing `main` target refreshed only
GitHub's recorded base from `4a9523b9716ad0b05918c538f38b8847969fc562` to the new
main, without changing the branch, head, title, description or candidate bytes,
but also did not start a new run. The only candidate run remains the original
failed `39967122498`; an old-run rerun must not be presented as proof that it used
the newly released tests. No photo branch update or protected processing replay
was attempted.

Next explicit approval: a temporary check-refresh note in PR #155's description,
followed immediately by restoring its exact original description, then verification
of a genuinely fresh GitHub run using the released tests and unchanged candidate.
Keep #155 unmerged. This is a review-event trigger only, not permission to change
the photo commit, relax checks, process media, deploy a Worker or publish photos.
This final handoff is local only; it was not appended to the already merged PR.
No Worker deployment, migration, re-upload, media processing, purge or photo
publication occurred during this release.

## Multi-distance browser-check release — approved, 23 October 2026

John approved synchronization/retest and the standard PR/checks/preview/merge
release for the test-only correction below, conditional on unchanged public
output, followed by fresh checks for PR #155 while keeping it unmerged. No
Worker deployment, migration, re-upload, protected processing/publication job or
photo publication is authorized. Current remote main remains
`4a9523b9716ad0b05918c538f38b8847969fc562`; the isolated branch was already
up to date and all three test-source hashes are unchanged from local validation.
Fresh synchronized validation passed all 17 focused groups (286.0 seconds) and
the unchanged complete browser-smoke group for both modes and responsive sizes.
The three test-source hashes still match the earlier frozen full-suite evidence.
The correction uses the full-code CI route, not the photo-only exception. The
earlier intermittent chart-resize failure remains recorded below; no assertion
or timeout is relaxed. Current main's fresh raw-Git artifact also matches all
117 baseline files, including 72 CSVs, CNAME and Family 2 / Everyone 0.

PR #155 remains open at `469bad70fd1288e92efe05829c566decc01f9468`, with exactly
one changed Family manifest and no auto-merge. Its exact title/body/head are part
of the protected review identity and must not be rewritten to refresh checks.

## Multi-distance photo review browser assertion — local-only, 23 October 2026

John approved a local-only correction to the browser check, preserving his photos
and unmerged PR #155. The isolated branch is `codex/gallery-review-distance-check`,
based on the locally recorded main `4a9523b9716ad0b05918c538f38b8847969fc562`.
No push, remote PR/workflow change, deployment, migration, merge or publication
is part of this pass. Public runtime code, manifests and exported data are unchanged.

The candidate browser check and existing synthetic photo-details suite now share
a test-only assertion helper. Legacy photos retain the shared distance/date label;
photos with `raceResults` require date-only metadata plus each runner's exact
distance, time, AG and race-day age. Other pictured people must remain explicitly
unassigned. Exact field labels/order and per-person binding are also checked.
All existing media URL, suppression, mode, layout, viewport, viewer focus,
podium selection and resource-failure assertions remain in place.

The old assertion was reproduced against generated fixtures before correction:
`22 August 2026` versus `5 km · 22 August 2026`. No real photo was read or used.
Coverage includes both modes/sizes, cards/viewers, a single runner, same/mixed
distances, Half Marathon display, absent/ambiguous performances and supporter-only
photos. Deliberately altered headers, names, distances/labels, time precision,
AG, age, extra/missing fields, assigned supporter results and cross-person moves
must still fail. Browser fixtures block all off-origin network requests.

Validation: `node scripts/run-gallery-photo-checks.mjs` passed all 17 focused
photo-review groups on frozen source (282.4 seconds). Eight synthetic layout
scenarios cover both modes, desktop/mobile
and cards/viewers; 104 deliberately altered-field probes are rejected. The four
mixed-distance screenshots were visually reviewed. The exact PR #155 manifest at
head `469bad70fd1288e92efe05829c566decc01f9468` also passed the corrected browser
check in an ignored local artifact (30.3 seconds), including all tagged athlete
pages. Its raw SHA-256 is
`64639b06c1ccfaa2c16683db37a273b31e79fca2ef0dc02f8ef74b11fe4cb8a1`.
Off-origin requests were blocked: this proves layout and exported metadata, not
real-photo pixels, media delivery, or a new live consent/publication check.

`node scripts/run-all-tests.mjs` passed its first 103 groups, including local D1 parity,
consent, metadata stripping, suppression/exclusion, cleanup/public-host simulation,
review boundaries, export validation and artifact safety. The last general browser
smoke group reported five Everyone/desktop progression-chart resize assertions at
768px and 1920px. This unrelated chart code and its test are unchanged. One exact
standalone rerun (`node tests/browser-smoke.mjs`) then passed, without relaxed
assertions or time limits. All 104 groups therefore have passing evidence on the
same frozen source, but the initial full-suite run was not a clean pass; retain
this intermittent chart-resize failure in the release handoff.

All 117 public output files are byte-identical to the pre-change build, including
all 72 CSVs, suppression and CNAME. The local artifact remains Family 2 / Everyone 0.
`git diff --check` passed. Changes are limited to the candidate browser test,
synthetic detail regressions, their new test-only helper and this handoff; no
public source, manifest, export, Worker, workflow or dependency was changed.
Release and fresh remote checks for the existing candidate remain separate
approval gates; the local correction must not be described as a repaired or
published PR #155. No upload or protected batch replay is needed for this test fix.
Next explicit gate: synchronize/retest and release this test-only correction,
then obtain fresh checks for PR #155 while leaving that photo PR unmerged. No
Worker deployment, migration or re-upload is needed for this correction. No
push, remote mutation, deployment, merge or publication occurred in this pass.

## Owner-submitted two-photo batch — unmerged review, 23 October 2026

After separately saving guardian permission and photo 2's checked framing, John
submitted the existing two-photo Family batch and manually started protected
run `39966811134` for `job_dbf12644-dad4-4f89-9409-eca6ba7eafcd`. Read-only
follow-up confirms success at main `4a9523b9716ad0b05918c538f38b8847969fc562`,
with result `unmerged-review` and `publicationEnabled: false`. The owner UI
records that exact run and PR [#155](https://github.com/johnkevan88888/family-running/pull/155)
as `review recorded; protected claim retained`. Publication preparation has not
been requested. The earlier deployment snapshot below predates these owner saves.

PR #155 is open/unmerged at `469bad70fd1288e92efe05829c566decc01f9468`. It only
appends two items to `gallery-data/family.json`, preserving both existing items:
Carolyn's Northern Counties Womens Relay photo and the four-runner Worcester
photo, including their individual distances and saved framing. Netlify preview
succeeded, and actual preview photos and exported details render. Fresh live
manifest reads still show Family 2 / Everyone 0, with neither new item present.

The photo-only scope was selected correctly, but required run `39967122498`
failed its final actual-candidate browser group. Its preceding 16 groups passed,
including consent, suppression, metadata, candidate, framing and artifact checks.
`tests/gallery-photo-review-browser.mjs:97` still requires the legacy shared
distance/date label (`5 km · 28 March 2026`); the documented `raceResults` layout
correctly shows the date there and each runner's distance underneath. The same
test also omits per-runner distance rows from its expected detail list. This is
an outdated test expectation, not a reason to replay the upload or batch job.

Next approval: prepare/test the smallest local browser-test correction covering
legacy and per-runner details without weakening safety assertions. Release and
fresh candidate checks remain separate; PR #155 must stay unmerged. No code,
remote settings, workflow retry, media write/removal, deployment, merge or live
publication was performed during this verification. This handoff is local only.

## Guardian confirmation release — released and activated, 23 October 2026

John approved synchronization/retest, the standard PR/checks/preview/merge
route with unchanged public output, then deployment of only the admin Worker
and verification. The live saved batch, originals, tags, framing and permission
are to remain unchanged. No migration, other Worker deployment, review
submission, media processing, purge or photo publication is included.

The isolated branch was synchronized with main
`056f7c432e0ed40d1f3c94797e587f3b4c987c74` without changing the tested source.
Fresh focused repository, vendor, CSV, Gallery, catalogue, artifact, 79 save-first,
85 uploader, 129 protected-route and desktop/mobile guardian checks passed.
The prior source-frozen 104-group local evidence below remains applicable.
PR [#154](https://github.com/johnkevan88888/family-running/pull/154) then passed
all 104 groups in required run `39954394955` and the both-mode preview, and
merged through the existing owner-only PR route at
`4a9523b9716ad0b05918c538f38b8847969fc562`. The exact nine-file reviewed head was
`cb5fa1cdde162135edd3bb3f1ea505f14d2af05f`; no failed checks or GitHub settings
were bypassed or changed. CI's browser-dependency installation took 14m50s;
the successful complete job took 29m54s.

The candidate and merged raw-Git builds, downloaded normal Pages run
`39958370634` / artifact `12502659963`, and all 117 live response bodies are
byte-identical to the baseline. All 72 CSVs, suppression, CNAME and Family 2 /
Everyone 0 are unchanged. Eight Family/Everyone desktop/mobile browser checks
passed and screenshots were visually reviewed. External media and analytics
were blocked in these public browser checks; this is not fresh media-delivery
proof. Netlify's exact current preview-toolbar suffix was separately identified
and excluded only in the ignored preview evidence helper; no shipping source or
broader comparison rule was relaxed.

Only admin was deployed, at version `5bcc9ae4-d65d-4f51-a36e-f6eb47a0d991`.
Its provider-read bundle exactly matches the tested compiled admin SHA-256
`af850449cf8fd1e76576b70d4cfe13b933c1c8d6d0aaa97d49933ee318db696e`.
The compiled desktop/mobile synthetic guardian journey passed before deployment.
Read-only postflight confirms the other five Worker versions/deployments,
bindings, variable fingerprints, compatibility settings, schedules and storage
lifecycle policies are unchanged. All 34 migration records and all 73 Gallery
metadata-table fingerprints match preflight. Saved batch
`59cab3fc-a058-420e-8920-c25b23a484bb` remains version 10, editing, with no job;
there are zero active jobs. No permission, original, tag, framing, intake or
history record was changed. Anonymous admin access is denied with 302 to Access;
the separate authenticated owner tab loads the updated controls. An empty CLI
Access enumeration is not evidence of absent applications or verified policies.

The owner's original tab was left untouched. A separate read-only tab opened the
exact existing batch: photo 1 still shows `Thumbnail views saved`, photo 2 shows
`Saved privately — guardian permission needed`, and the batch is 1 of 2 ready.
The new guardian checkbox remains unchecked; no confirmation, thumbnail/media
read, review submission, workflow, purge or photo publication was performed.
Evidence is ignored `guardian-release-pins.json`,
`guardian-premerge-proof.json`, `guardian-release-merged-pages-archive-proof.json`,
`release-verification-guardian-production/report.json` and
`guardian-activation/{preflight,dry-run,deploy-admin,postflight}.json` under
`test-artifacts/`. Live confirmation screenshots are in `guardian-activation/`.

No release or activation blocker remains. The owner can now explicitly confirm
guardian permission in the new panel, then continue photo 2 from its privately
saved original; re-uploading and resetting the batch are unnecessary. Review
submission and publication remain separate. This post-release handoff update is
local only; no follow-up PR, deployment or additional release was performed.

## Guardian confirmation flow — local correction, 22 October 2026

John confirmed that guardian permission is intended and approved only local
implementation/testing, preserving his saved batch, photos, tags and framing.
The isolated branch is `codex/gallery-guardian-confirmation`; the shared dirty
checkout and live uploader were not changed. The permission panel now reports
guardian coverage and offers an explicit unchecked amendment without stopping
the existing policy. The affected photo explains the missing permission before
adoption; the protected server independently returns that specific refusal.
Exact version/idempotency handling preserves lost-reply retries; a read-only
permission refresh handles stale tabs without resetting the batch or thumbnails.

The amendment appends a new policy version through the existing API. It does not
rewrite original intake, tags, framing or prior reviews and does not submit a
job. Existing pending reviews still require the established recovery path after
policy changes; no lifetime or freshness guard was relaxed. No migration,
shared permission helper or public runtime change is needed.

Focused local synthetic checks pass: 79 save-first checks including the exact
mixed-batch recovery, 85 uploader/service checks, 129 protected route checks,
and both desktop/mobile uploader journeys including actual pinned face
detection, lost confirmation reply, stale-tab refusal and preservation of the
already-checked sibling. The protected HTTP path reports the specific 409 even
without the client-side check. A restricted-shell run of the existing full
processing integration exited with an unsettled helper await; rerunning with
the permitted local image helper passed without any code/test weakening.
The complete 104-group suite then passed from 21:35:06 to 22:08:08 UTC with
all 444 tracked/source files unchanged during the run (exit 0). This includes
the actual pinned local D1 guardian-amendment/replay/history probes, metadata
stripping, consent/exclusion/withdrawal, both-mode smoke tests and responsive
screenshots. Evidence is ignored `test-artifacts/guardian-confirmation-full.log`
and `guardian-confirmation-validation.json`; log SHA-256
`e9b787a1cbb6a2f6e5fc4395d7c0a3ab9d60d84c1990967572f017bd07f490d2`.
Only this handoff note was updated after that source-frozen run.

`guardian-confirmation-proof.json` proves all 117 canonical public files are
byte-identical to released main `056f7c432e0ed40d1f3c94797e587f3b4c987c74`,
including all 72 CSVs, suppression, CNAME and Family 2 / Everyone 0. An initial
archive-based scratch comparison encountered Windows line-ending conversion;
the passing comparison reads raw Git blobs without text normalization. No
public source was altered. Dry-run builds using the unchanged activation
configs prove only admin changes: new admin bundle SHA-256
`af850449cf8fd1e76576b70d4cfe13b933c1c8d6d0aaa97d49933ee318db696e`
(1,071,406 bytes); processing, promotion, verifier and finalizer bundles match
their previous bytes. The same desktop/mobile synthetic browser journey also
passed against that exact compiled admin bundle. Guardian and both-mode public
Gallery screenshots were visually reviewed; external media is blocked in the
public checks, so this is not real-media delivery or live activation evidence.

Exact tracked files in this correction:
- `gallery-admin/src/family-uploader-assets.js`: visible coverage, explicit
  confirmation, actionable errors, exact retry and read-only permission refresh.
- `gallery-admin/src/family-uploader-service.js`: specific permission-conflict
  and missing-guardian refusals, preserving current-version and guardian guards.
- `tests/gallery-family-uploader.mjs`: specific missing-guardian refusal.
- `tests/gallery-family-saved-files.mjs`: mixed-batch recovery with unchanged
  original/provider identity, tags, saved sibling framing and historical intake.
- `tests/gallery-family-uploader-browser.mjs`: responsive confirmation, protected
  server refusal, lost reply, stale-tab withdrawal and unchanged batch evidence.
- `tests/gallery-d1-expression-depth.mjs`: actual local D1 policy/history parity.
- `docs/gallery-family-uploader.md`, `docs/testing-and-release-protocol.md`,
  `docs/active-work.md`: behavior, required tests and this handoff; earlier dirty
  active-work release/diagnostic notes are preserved.

No remote permission write, original read/upload, batch change, processing,
workflow, review submission, push/PR/merge, deployment, purge or publication
was performed. No local blocker remains. Next explicit approval gate is
synchronization/retest and repository PR/checks/merge, with public output
unchanged and Family 2 / Everyone 0; admin-only deployment/read-only activation
verification also needs approval. No migration or credential change is needed.
After activation the owner can confirm the intended guardian coverage and
continue photo 2 from its saved original. Review submission/publication are not
part of this correction or its confirmation action.

## Second-photo thumbnail rejection — read-only diagnosis, 22 October 2026

John reported that Check thumbnails did not work for photo 2 of new real batch
`59cab3fc-a058-420e-8920-c25b23a484bb`. No retry, media fetch/upload, permission
change, batch edit, review submission or publication was performed. Browser
readback showed the generic changed-photo/permission/batch error. A narrowly
scoped SELECT returned `rows_written=0`, `changed_db=false`: draft version 10 is
editing with no job; both originals have successful private-save receipts and
closed writers, with no deletion requested. Photo 1 has one saved framing and
`containsMinors=0`. Photo 2 has four saved person tags, `containsMinors=1`, no
reservation/adoption/frame/review attempt. Current standing permission v1 is
active but `guardians=0`.

This is a confirmed permission-scope rejection before face detection, not a
failed upload or demonstrated detector defect. `requireFamilyPermission` rejects
minor-containing intake without guardian coverage; the admin catch and uploader
409 handler hide that cause behind the generic message. `renderPermission` also
hides the guardian checkbox after any active grant, so there is no clear active-
permission amendment path in this UI. Do not change the under-18 answer, withdraw
the entire policy, re-upload photos or bypass the guard as a workaround. Confirm
John's intended guardian coverage, then separately scope a clear confirmation/
error-path correction preserving this batch and existing permission evidence.
No application code, remote resources or user selections were changed.

## Family save-first uploader — released, activated and synthetic save-first checks passed, 22 October 2026

John explicitly approved the owner-only administrative PR route after fresh
required-check verification. PR [#153](https://github.com/johnkevan88888/family-running/pull/153)
merged at `056f7c432e0ed40d1f3c94797e587f3b4c987c74`, with the exact reviewed
head/tree and no GitHub settings changes or failed-check bypass. Required CI
`39845556959` passed all 104 groups; the standard preview and eight both-mode
desktop/mobile checks passed. Normal Pages run `39849805787`, downloaded
artifact `12457575353`, and all 117 live response bodies match the canonical
merged build byte-for-byte. All 72 CSVs, suppression, CNAME and Family 2 /
Everyone 0 remain unchanged. Responsive screenshots were visually reviewed
with external media/analytics blocked; this is not fresh real-media delivery proof.

Only additive migration `0034_family_saved_files.sql` was applied. Its table and
seven triggers were read back, all 33 earlier migration entries are unchanged,
and all 72 pre-existing application-table fingerprints remain unchanged. The
new table was empty after activation. Only admin was deployed, at version
`30895a33-c1a0-4193-b1bd-84dc0f1d0f5e`; its provider-read bundle matches the
tested SHA-256 `08537c6686869c9341853a80e2c9446e58357f80b7b4de1e1e08ce0ce84e260c`.
The other five Worker versions/deployments, bindings, variable fingerprints,
compatibility settings, schedules and storage lifecycle policies are unchanged.
Anonymous admin access is denied. The CLI Access enumeration returned no visible
apps, which is explicitly not evidence of absent applications or verified policies.

John explicitly approved viewing/navigating this uploader's Cloudflare sign-in
and error pages, with credential entry left to him and no Access-setting change.
The fresh owner tab authenticated and displayed the released save-first wording.
No authentication bypass, cookie extraction or credential/settings change was
used. The earlier sign-in blocker is resolved, not a new release gate.

Live synthetic checks passed on fresh batch
`880dddc7-6455-4fe9-ac63-4cb3bc1bb5d4`, using only the two generated JPEGs in
`test-artifacts/family-uploader-synthetic-20261021/`. Both files were saved
privately with no event, person or minor-status tags; the pre-tag SELECT-only
readback confirmed exact fixture hashes and sizes plus closed upload writers.
The tab was reloaded, that exact batch reopened, and each stored photo loaded
without another file-picker selection. Each was tagged only with its existing
fictional A/B test person, adult status and the catalogue's 6 September Training
event as an other-person photo, without fabricated athlete result assignments.
Automatic detection suggested one face in each. Small manual adjustments were
visually checked in both desktop and mobile thumbnail shapes and saved privately.
The UI reached `2 of 2 photos ready`; Send for review was NOT pressed.

The 73-table reconciliation passed: all pre-existing row fingerprints, including
the existing six-photo user draft and prior cleanup/history, remain unchanged.
Only this fresh test batch's expected rows were added. Both original provider
versions, ETags, byte counts and SHA-256 hashes match their pre-tag saved-file
receipts; each has one confirmed framing revision. No consent/review attempt,
workflow job, dispatch, publication, purge or deletion was added. The two new
private assets are `asset_f6672b21-60d0-4574-abea-676c3e5997d1` and
`asset_f4c678da-b478-472a-b078-997020345c93`; retain them and their evidence.
Final public metadata GETs at 21:15 UTC confirm Family 2 / Everyone 0 and the
suppression list are byte-identical to the activation baseline. No public media
was fetched for that check; database/storage evidence is not public-host absence
proof. No deployment, migration, real-photo processing or publication occurred
during this test. Future real-photo review remains a separate user action. The
uploader was left authenticated at Choose photos with no batch selected; the
synthetic batch is retained but not sitting on an enabled submission button.

The SELECT-only helper initially omitted two normal reservation/adoption tables
and incorrectly expected initial tags in the later-correction revision table.
It was corrected against migrations 0018/0019/0021, then passed with exactly two
new test-asset-bound rows in every allowed asset table and unchanged prior rows.
These were local evidence-helper assertions, not deployed-code changes or live
retries. A transient D1 read authorization failure cleared after read-only account
verification; the identical SELECT-only baseline retry passed with no new login
or permission expansion. No remaining blocker was found for this save-first test.

Evidence includes `save-first-synthetic-{before,ready,saved,framed,public}.json`
and private-save/framing/ready-batch screenshots, ignored under `test-artifacts/save-first-*`,
`test-artifacts/save-first-activation/` and
`test-artifacts/release-verification-save-first-production/`. The previous
blocked handoff is preserved in `save-first-blocked-handoff-preserved.md`.
This post-release note is local and uncommitted; the merged source is unchanged.

## Family save-first uploader — local implementation and validation, 22 October 2026

John requested saving each photo privately immediately when added, before
tagging. He also allowed abandoning the current six-photo draft and starting
fresh. Work is local on `codex/gallery-save-first` from the released PR152 tree;
the shared dirty root and prior handoff note are preserved. No live draft,
original, tags, consent or published photo has been changed or removed.

Additive migration `0034` and the owner-only saved-file bridge separate pre-tag storage from
the unchanged checked archive intake. New cards upload immediately, can reopen
their exact private original without local-file reselection, and adopt the same
server-owned object for normal tagging/framing/review. Interrupted saves have an
explicit retry; untagged cancellation is terminal and closes the writer before
deletion. Existing tagged deletion and coordinated metadata retirement remain
authoritative. No public runtime, manifest, CSV, binding or Access change exists.

All 104 full-suite groups passed with the source frozen throughout the run
(`16:22:24Z`–`16:58:13Z`, 22 October). This includes the actual pinned local D1
migration/trigger checks, both-mode browser smoke tests and responsive screenshots.
Focused evidence includes 51 save-first checks, 129 owner-route boundary checks,
85 Family lifecycle checks, and desktop/mobile save/reopen/tag/frame/review journeys.
All media and storage/GitHub transports in these new tests are synthetic. Desktop
and mobile uploader screenshots were also visually inspected. Final documentation
handoff wording was updated after the passing source-frozen run; code is unchanged.

The canonical public build remains byte-identical to released PR152/main
`68df4cb0b3f00d8fedab36a5252d3a74289d329e`: all 117 files, all 72 CSVs,
suppression and Family 2 / Everyone 0 are unchanged. Five local dry-run bundle
comparisons identify **admin only** as affected. Processing, promotion, public-host
verifier and withdrawal-finalizer bundles are byte-identical to the baseline;
no configuration, binding or Access setting changed. Evidence stays ignored under
`test-artifacts/save-first-validation.json`, `save-first-full.log`,
`save-first-artifact-bundles.json` and `screenshots/`.

Exact changed paths (17, including this handoff and the preserved PR152 note):

- `gallery-admin/migrations/0034_family_saved_files.sql`.
- `gallery-admin/src/admin-worker.js`, `family-saved-file-service.js`,
  `family-uploader-assets.js`, `family-uploader-service.js`,
  `private-gallery-asset-service.js` (all under that same `src/` directory).
- `scripts/run-all-tests.mjs`.
- `tests/gallery-d1-expression-depth.mjs`, `gallery-family-saved-files.mjs`,
  `gallery-family-uploader-boundaries.mjs`, `gallery-family-uploader-browser.mjs`,
  `gallery-family-uploader.mjs` (all under `tests/`), and
  `tests/helpers/family-uploader-fixture.mjs`.
- `docs/active-work.md`, `docs/decision-log.md`,
  `docs/gallery-family-uploader.md`, `docs/testing-and-release-protocol.md`.

No local test blocker remains. John explicitly approved synchronization/retest,
PR/checks/preview/merge with unchanged public output, configuration verification,
additive migration `0034`, admin-only deployment and synthetic
private-save/reopen/tagging/framing checks. Fresh main readback remains
`68df4cb0b3f00d8fedab36a5252d3a74289d329e`; activation is not yet claimed.
Stop before review submission, real-media use, original deletion, purge or
photo publication. No current user draft is modified. The earlier six-photo continuation
instruction below is superseded: John chose a fresh batch after activation;
previously retained originals and history must remain intact.

## Multi-distance Family uploader released and activated — 22 October 2026

PR [#152](https://github.com/johnkevan88888/family-running/pull/152) merged through
the existing owner-only PR route at `68df4cb0b3f00d8fedab36a5252d3a74289d329e`.
The exact-head required run `39801410719` passed the full 103-group suite in
10m58s; the standard Netlify preview and eight both-mode desktop/mobile checks
passed. Normal Pages run `39803382231`, downloaded artifact `12435824050`, and
all 117 live response bodies match the canonical merged build. Only the three
planned public JavaScript files changed; all 72 CSVs, suppression and Family 2 /
Everyone 0 manifests stayed byte-identical. The earlier local resize failure
and successful unchanged rerun remain recorded below.

Additive migration 0033 is applied. All 72 existing application-table metadata
fingerprints match before and after activation, with no active jobs and no
rewritten originals, tags, consent, attempts, saved batches or cleanup history.
Only these reviewed bundles were deployed and read back byte-for-byte:

- Admin: `3226f349-5fe9-4266-90e5-b653a1c3fc50`.
- Processing: `055628ba-3663-4af2-9007-7555e7c170fd`.
- Promotion: `962c8079-671b-4346-83b1-fb4c746f3627`.
- Public-host verifier: `77897c1d-f89f-4321-9aa5-437367c94351`.
- Withdrawal finalizer: `ef946ee8-d1b3-40dc-a2d7-71f7d838bee5`.

Bindings, variables' fingerprints, compatibility settings, schedules, subdomains
and lifecycle policies are unchanged. The media Worker remains at
`ea4a6eb4-3e44-41a2-beaf-746951df4415`. Anonymous denial passed for all five;
fresh owner access and the updated event-filtered picker were verified in a
separate uploader tab. No Access/credential changes or new service-token job ran.
CLI Access enumeration is not authoritative policy evidence.

The fresh tab opened the existing six-photo draft read-only and is left on
Photo 2. Its event offers the four exported runners across 1 Mile, 10 km and
half marathon; the existing two selections remain intact. One photo is retained
with checked framing, while remaining photos need their matching local files
and/or details. The old five-card tab is preserved with its local selections;
do not close or refresh it until John reconciles those with the six saved cards.
No new batch, review request, real-photo processing, purge or publication occurred.

Next: review the six intended photos with John, confirm event/runner/distance and
other-person tags, then continue toward one unmerged combined review PR. Photo
publication remains separately approved. Activation evidence is under ignored
`test-artifacts/event-runners-activation/`, with the canonical/preview/Pages/live
receipts alongside it. The exact 24 released paths are recorded in
`test-artifacts/event-runners-commit.json`. This completion note is a local
post-release handoff update, not an additional pushed change.

## Multi-distance Family photo release in progress — 22 October 2026

John approved local implementation/tests, synchronization, push and feature
release, followed by additive migration 0033 and deployment of only admin,
processing, promotion, public-host verifier and withdrawal finalizer. The saved
real-photo batch must remain unchanged and unpublished; review it together after
the feature is live. No live media processing, review dispatch, purge, credential
change or other service deployment is included.

Implementation is isolated on `codex/gallery-event-runners` from freshly fetched
main `296cddddfc6d4969fd5636dcf26d4cb1c849abbc`. The shared root's unrelated edits
are preserved. Exact event/date grouping offers only result-bearing runners,
independent distances and a separate other-people picker. Explicit per-runner
choices are immutable review evidence; private tags, opt-outs and original
retention stay unchanged. Legacy saved records are not backfilled. Revision-bound
draft saves refuse stale catalogue indices, including older open tabs.

Focused contract, candidate, local synthetic batch and both-mode photo-detail
checks pass. The mixed-distance synthetic review remains fake/unmerged; its
independent host-removal and retained-original/history assertions pass. Expanded
desktop/mobile uploader checks cover event filtering, supporters, ambiguous
distance selection and saved-batch recovery. All 103 local groups have passing
evidence with one qualification: the source-frozen full run passed its first
102 groups, then failed Everyone progression-chart resizing at 1920/2560px.
The unchanged browser-smoke rerun passed; no chart code or test assertion changed.
All 441 source files stayed unchanged across those checks. The initial failed
run is retained, not relabelled as a successful full run. Evidence:
`test-artifacts/event-runners-validation.json`, the full-run log
`event-runners-full-1792679478702.log` (SHA256
`fd7877c51be59f6434fab8de5963ff9b20232b6ea3429bb0e5abb7578e3e3b8d`)
and `event-runners-browser-rerun.json`. Full exact-head GitHub CI remains a
mandatory merge gate. Desktop/mobile uploader, mixed-distance result cards and
both public modes passed visual review.

Fresh main remains `296cddddfc6d4969fd5636dcf26d4cb1c849abbc`. Its canonical
117-file build matches all 117 current live bodies; eight both-mode desktop/mobile
browser checks pass with external media blocked. All 72 CSVs and Family 2 /
Everyone 0 manifest bytes remain unchanged. The three intended public runtime
files change to render per-runner distances. No live photo processing occurred.

Read-only configuration checks match the last verified six-service settings;
only the approved five will deploy. Saved metadata fingerprints cover 72 tables,
including the existing six-photo real draft; active jobs are zero. The open
uploader shows five local cards and a stale-state warning against six saved
photos. It is deliberately not reloaded or edited. Reconcile that saved/local
view with John after release. Access application enumeration returns no usable
policy evidence with the existing CLI token; this is not evidence that Access
is absent. Anonymous denial checks passed and no Access change is planned.

Standard PR/checks/preview, normal Pages verification and approved remote
activation remain pending at this checkpoint. This handoff is the only tracked
file updated after the source-frozen validation.

## Processing handoff reporting repository release preparation — 21 October 2026

John approved synchronization/retest, push, a standard runner-only PR, required
checks and both-mode preview, then merge with unchanged public output and Family
2/Everyone 0. No migration, Worker deployment or live retry is authorized.
This supersedes only the repository-release gate in the local entry below.

Fresh main is `a3b3463f80f7a202b4e2d66a175e39c303aad4f8`. The isolated branch
`codex/gallery-processing-handoff` was fast-forwarded onto that merge commit;
its base source tree is unchanged from the tested `fa609c3` base. The release
remains exactly the 12 files listed below, with no runtime/manifest/Worker or
configuration changes. Fresh main was checked again during the final browser
tests and remained unchanged.

The fresh full 102-group retest PASSED, exit 0 in 1908.144 seconds. All 438
source files and the staged index were unchanged throughout the run. Browser
smoke tests and desktop/mobile screenshots for both modes passed review;
external real media remained blocked. Only this handoff is updated after that
source-frozen run. Evidence: `test-artifacts/handoff-release-validation.json`
and `test-artifacts/handoff-release-full-102.log`, log SHA256
`4415b1e03b2beed1a22242d2c6a021e1e70e2c75fdb95de50037915b1722421e`.

The raw-Git canonical build of current main, its successful normal Pages run
39680953351 / artifact 12383663356, and a fresh read-only production check all
agree on the same 117 public files, including all 72 CSVs, CNAME, suppression
list and Family 2/Everyone 0. Production checks covered all 117 response bodies
and eight Family/Everyone desktop/mobile Gallery/championship browser views.
This verifies static output, not media delivery or a processing retry. Ignored
evidence: `handoff-release-before-canonical-proof.json`,
`handoff-release-before-pages-archive-proof.json` and
`release-verification-handoff-release-before/report.json` under `test-artifacts/`.

Required exact-head checks, successful Netlify preview and both-mode review
remain pre-merge gates. The normal Pages result must match the reviewed
artifact after merge. The original live handoff cause remains unconfirmed;
closed attempts must not be replayed.

## Processing handoff investigation and failure reporting — local-only, 21 October 2026

John approved local investigation, correction, clear failure reporting and tests,
preserving every safety check, original, tag and history. This pass makes no
remote change, deployment or live retry. Work is isolated on
`codex/gallery-processing-handoff` at base
`fa609c3a8aa1f0287b387c9ed9f01ad704910284`; its base tree matches the last
recorded released main `a3b3463f80f7a202b4e2d66a175e39c303aad4f8`. No fresh
fetch is claimed. Unrelated shared-root changes are preserved.

The confirmed defect is lost failure information: the released runner returned
only `pending` after a processing step failed. The corrected runner records a
bounded photo position, processing stage and allowlisted reason; service errors
can additionally report a numeric HTTP status. It never prints raw errors,
response bodies, credentials, URLs, private IDs, hashes, tags or source paths.
Reporting cannot change the result, retry a write, release a claim or skip
cleanup. The CLI caps reports at 32 and warns against replaying closed attempts.
Existing deadlines, fixed origins, response/byte validation, metadata stripping,
framing, current permission/exclusion checks and independent host verification
are unchanged. This is runner-only: no Worker, migration, workflow configuration,
dependency, public runtime or Gallery manifest is changed.

The earlier live handoff failure is NOT reproduced or proven fixed. Both exact
retained synthetic inputs pass local processing and the combined review path,
including an actual local D1 parity run. A separate generated two-photo test
also passes through the actual local processing Worker, D1 and R2: admission,
original download and both derivative uploads return 200 for each photo, with
eight output records, unchanged original receipts and one fake unmerged review.
It uses a test service identity and fake GitHub, not live Access or a real PR.
The local dispatch harness supplies the same Content-Length as the native Node
runner; no production request-body guard was relaxed. These results do not
identify the cause of run 39683348263 or justify a speculative processing change.

Validation PASSED:

- Five focused groups: handoff diagnostics, bounded service timeouts, fresh-photo
  framing, protected batch workflow and the simplified Family uploader.
- The complete 102-group suite, exit 0 in 1329.372 seconds. All 438 source files
  were identical before and after the run, including the two new files.
- Injected failures at all seven photo stages identify the second photo, retain
  originals/tags/consent/framing history, close attempts and clean derivatives
  without purge. Storage cleanup cannot replace independent host verification.
  Deadline, invalid-response, privacy and throwing-observer checks also pass.
- A before/after test reproduces the old silent failure and the new safe stage
  report with identical cleanup outcomes. Single-photo Family and Everyone paths
  also report correctly without changing their fail-closed result.
- The canonical local public artifact remains byte-identical across 117 files
  against the recorded release baseline, including all 72 CSVs, CNAME and the
  suppression list; Family 2/Everyone 0. Desktop/mobile screenshots for both
  public modes and the simplified uploader were reviewed. External real media
  was blocked; this is not live deployment or real-photo delivery evidence.

Ignored evidence under this checkout's `test-artifacts/`:
`handoff-validation.json`, `handoff-full-102.log`,
`local-worker-handoff-proof.json`, `handoff-reporting-comparison.json`,
`handoff-public-output.json`, the local investigation helpers and screenshots.
Full-run log SHA256:
`f327b7eb2306fc0b30b685fc5d49d67a2bd8d8d9d397223252bf5b6bc0a62927`.
Only this handoff and the testing protocol were edited after the source-frozen
run; implementation and test sources remain the validated versions.

Exact release file set:

- `scripts/gallery-media/archive-diagnostics.mjs` (new).
- `scripts/gallery-media/archive-service-client.mjs`.
- `scripts/gallery-media/protected-archive-batch.mjs`.
- `scripts/gallery-media/protected-archive-job.mjs`.
- `scripts/gallery-media/protected-archive-lifecycle.mjs`.
- `scripts/run-gallery-archive-job.mjs`.
- `scripts/run-all-tests.mjs`.
- `tests/gallery-archive-handoff.mjs` (new).
- `tests/helpers/family-uploader-fixture.mjs`.
- `tests/helpers/private-gallery-job-fixture.mjs`.
- `docs/active-work.md`.
- `docs/testing-and-release-protocol.md`.

The shared-root `docs/active-work.md` is updated separately as an operational
handoff, not as another implementation change. No push, PR, merge, migration,
deployment, real-media processing, purge, publication or live retry occurred.

Next explicit gate: synchronize/retest and release this diagnostic runner via
an ordinary PR, required checks and preview, then approved merge with unchanged
public output and Family 2/Everyone 0. No Worker deployment is needed for this
change. A later live synthetic review requires explicit approval and fresh
consent/generations using retained synthetic originals. The previous batch's
closed attempts must not be replayed; completed cleanup/history stay intact.
Routine batch readiness remains unproven until a live rehearsal succeeds.

## Simplified Family uploader — repository release preparation, 21 October 2026

John explicitly approved synchronization/retest, push, an ordinary code PR,
required checks and both-mode preview, then merge. Normal Pages is allowed only
with unchanged public output and Family 2/Everyone 0. This supersedes the
repository-release approval gate in the local implementation entry below;
remote activation remains separate.

Fresh main is still `0f4352d5ffc5bbd372df4291394e88adc41eb567`. The exact
22-file uploader change passed a new source-frozen full run: all 101 groups,
436 source files unchanged, exit 0, 1866.042 seconds. This includes 85 Family
integration checks, 87 route-boundary checks, generated-photo desktop/mobile
journeys, actual pinned local D1 compatibility, artifact safety and both-mode
responsive browser smoke. The desktop/mobile uploader screenshots were reviewed.
Only this handoff and the decision status are updated after that run; no
implementation or test code is changed.

Fresh pre-release evidence binds successful normal Pages run 39637089118 to
that main commit. Its downloaded archive and the 117 live static response
bodies match the canonical raw-Git build exactly, including all 72 CSVs, CNAME
and Family 2/Everyone 0. Eight desktop/mobile public checks passed with all
external media and analytics blocked. This is not real-photo delivery evidence.

Ignored evidence: `test-artifacts/family-uploader-release-validation.json`,
`family-uploader-before-release-{canonical-proof,pages-archive-proof}.json`,
and `release-verification-family-uploader-before/report.json`, all under
`test-artifacts/`. Full-run log SHA256:
`326f7466fc5224127ba143d0e9662a4a10f8f19c03fa50bcc47b3f6ffe69a5fb`.

The PR's required exact-head checks, successful both-mode Netlify preview and
unchanged committed artifact remain pre-merge gates. The resulting normal Pages
artifact and live static site must be verified again after merge. No migration
0032, Worker deployment, credential change, live media workflow, real photo,
purge or photo publication is authorized. The optional dispatcher remains
unconfigured. Repository release alone cannot activate the simplified uploader.

## Simplified Family uploader — local implementation, 21 October 2026

John approved building/testing the Family uploader with direct athlete selection,
standing permission and saved batches, using synthetic photos only. This work
is on local branch `codex/gallery-family-uploader` in the existing isolated
`test-artifacts/gallery-podium-framing` checkout, based on stored origin/main
`0f4352d5ffc5bbd372df4291394e88adc41eb567`. No fresh fetch, push, PR, remote
migration, credential, deployment, real-media processing, live purge, merge or
publication is part of this pass. Unrelated shared-root edits are preserved.

The protected Family-only page provides four steps: choose several photos,
select an event and existing athletes, check automatic/manual thumbnail framing,
then send one ready batch for review. Matching tags never collapse different
photos into one reservation. Saved metadata, original/framing progress and exact
retry keys survive reopening; matching local files are required only to upload
unretained bytes or change framing. No private-original GET or new preview-object
lifecycle is introduced. The Everyone and advanced recovery interfaces remain.

Forward migration 0032 adds owner standing-policy history, overriding photo
exceptions, independent saved photo cards and dispatch receipts. It backfills
no consent, preserves legacy snapshots and retains current exclusion, guardian,
metadata-stripping, review-deadline, retention and public-host-removal contracts.
New reviews get independent current policy/source/tag/framing evidence per photo.
Stopping permission blocks dependent reviews; allowing a photo never reopens an
old generation. New photo-linked metadata follows the existing exact coordinated
retirement boundary, exercised only with generated fixtures.

The optional fixed-workflow dispatcher is implemented but UNCONFIGURED. Unknown
acknowledgements stay fenced; it cannot approve environments, merge or publish.
Without its separately approved credential, the page says owner action is needed
instead of claiming processing started. Local intercepted transport is not live
dispatch evidence. The complete implementation and activation boundary are in
`docs/gallery-family-uploader.md`.

Validation PASSED all 101 full-suite groups, including the final pinned local D1
migration/trigger checks, public artifact safety and both-mode responsive browser
smoke. Final focused reruns passed 85 integration cases, 87 route-boundary cases
and desktop/mobile journeys using three generated face photos, the actual pinned
detector, manual zoom, saved/reopened batches and lost-reply retry. These reruns
also cover the final dispatch-timeout and UI refinements after their initial
full-run groups, including a close/reload warning for unsaved framing. This is
not a source-frozen release receipt. Final source syntax, whitespace and new-file
safety checks passed. No real-media fixture, credential or generated artifact
is included in the change.

Public evidence is local only: the built 117-file artifact validates and every
canonical published file matches stored main 0f4352d. Family remains 2 photos and
Everyone 0. The final comparison checked each artifact file against its canonical
Git blob at that baseline, with the generated empty `.nojekyll` checked separately.
No public runtime, data, manifest or media file changes. Windows checkout line
endings are not asserted to be a fresh Pages-byte comparison; no live deployment
verification was performed. Generated screenshots and the artifact remain ignored:
`test-artifacts/screenshots/family-uploader-{desktop,mobile}.png` and
`test-artifacts/uploader-public-proof/`.

No local implementation blocker remains for this defined Family-owner slice.
The final local source/test summary is
`test-artifacts/family-uploader-local-validation.json`; it is not a remote
activation or live dispatch receipt.

Exactly 22 isolated source/document/test paths are in this local change:

```text
docs/active-work.md
docs/decision-log.md
docs/gallery-family-uploader.md
docs/testing-and-release-protocol.md
gallery-admin/migrations/0032_family_uploader.sql
gallery-admin/src/admin-worker.js
gallery-admin/src/family-permission.js
gallery-admin/src/family-review-dispatch.js
gallery-admin/src/family-uploader-assets.js
gallery-admin/src/family-uploader-service.js
gallery-admin/src/private-archive-service.js
gallery-admin/src/private-gallery-assets.js
gallery-admin/src/private-gallery-attempt-service.js
gallery-admin/src/private-gallery-face-assets.js
gallery-admin/src/private-gallery-owner-service.js
gallery-admin/src/private-gallery-photo-lifecycle.js
scripts/run-all-tests.mjs
tests/gallery-d1-expression-depth.mjs
tests/gallery-family-uploader-boundaries.mjs
tests/gallery-family-uploader-browser.mjs
tests/gallery-family-uploader.mjs
tests/helpers/family-uploader-fixture.mjs
```

The remaining gates are release/activation, not permission to use real photos.
Next explicit approval: synchronize/retest, push the ordinary code PR, complete
required checks and both-mode preview, then merge with public output unchanged
and Family 2/Everyone 0. Migration 0032, affected-service deployments, credentials
and a synthetic live rehearsal require separate explicit scope; real media,
cleanup/purge and publication remain excluded. This local pass does not satisfy
those live gates and does not claim an automatic one-click live review yet.

## Optional public-athlete associations in batch review — 21 October 2026

John approved the runner correction, synchronization/retest, ordinary PR/checks/
merge with public output unchanged, then two generated photos in one unmerged
one-file review PR. No migrations, Worker deployments, real media, purge or
photo publication are included. This branch starts at freshly fetched main
`d22e3d36c55b07705809b7c71097d8a533a08839`; unrelated shared-root work is preserved.

The only executable change removes the batch client's extra nonempty-public-tag
condition. The established manifest contract permits `athleteIds:[]`; complete
private tags and consent are distinct and remain mandatory in protected storage
and admission. The new regression fails on the original code and passes after
the correction (169 GitHub fixture cases). Mixed and entirely unmapped batches
now exercise both areas, exact one-file/replay/origin proofs, strict invalid-tag
rejection and protected end-to-end stripping, framing projection, revocation,
host verification and retained evidence. The conservative CI classifier remains
unchanged. The synthetic rehearsal will therefore use full CI, not prove fast-
lane timing. Full-suite, public-byte and release evidence will be added after
execution; local checks do not establish a successful live batch.

## Approved batch-photo repository release — 21 October 2026

John approved synchronization/retest, push and a standard PR, required checks
and preview, then merge. Normal Pages is allowed only if public output remains
byte-identical and Family2/Everyone0. Remote migrations0030/0031, all Worker
deployments, media workflows/processing and purge remain explicitly excluded.
Fresh fetch confirms origin/main is still
`6eb73d632366474222bb1421a86f7d2a3eccbaab`; no code integration was needed.
Authenticated GitHub account is owner `johnkevan88888`.

The30-path local implementation and existing source-bound98-group/canonical
receipts remain the reviewed starting point. A fresh release retest will freeze
all426 source files, exercise only local generated fixtures/temporary databases,
and record `test-artifacts/batch-publication-release-validation.json` plus
`batch-publication-release-full-98.log`. The implementation PR must use standard
preview/full CI; no photo-only or skip-preview exception applies to this code.
Exact committed artifact, successful preview, required checks and same-head
review state must be verified before merge. Normal Pages artifact and live
static readback follow without fetching external photo bytes. This entry grants
no protected Gallery activation or real-media authority. Final release evidence
will be recorded in the shared handoff; earlier checkpoints are preserved.

## Batch publication, independent removal and shared retirement — local pass, 21 October 2026

John asked to continue the remaining local implementation. Working branch
`codex/gallery-batch-publication-local` starts at PR #145's exact merged main,
`6eb73d632366474222bb1421a86f7d2a3eccbaab`, in the existing isolated checkout.
The repository-only PR #145 release is complete; it did not apply0030 or deploy
Gallery services. Shared-root unrelated edits are preserved. This continuation
authorizes local code/testing only: no push/PR, remote migration, deployment,
workflow dispatch, credentials/settings changes, real media, live removal,
purge, merge or publication.

Forward0031 binds an append-only verified owner publication request to the exact
saved batch review and SAME non-expiring job/run. Every member keeps its original
consent/deadline, tags, framing, generation and byte evidence. Current catalogue,
consent/exclusions and actual derivative bytes are rechecked at readiness and
completion. New publication requires strict exact owner-merged shared history,
unchanged current members/suppression and stable main; readiness never merges.
Historical batch member origins are explicit, not fabricated one-photo reviews.
They allow later ordinary strict one-item removal while siblings stay intact.

Post-merge revocation and uncertain replies retain the claim until checked
removal. Merge/main-outage races cannot authorize deleting unclosed possibly-live
generations. SQL arbitrates publication completion against stale service cleanup;
all automatic privacy closures retain immediate priority. Terminal recovery must
resume completed evidence without replaying earlier processing or cleanup.

Shared raw metadata retirement requires ALL connected assets terminally deleted,
each with its OWN exact owner purge job/current storage-host-same-main proof.
One leader claim coordinates one atomic group retirement and unchanged per-asset
purge guards. Missing/stale/disconnected/foreign evidence refuses or rolls back
all writes. An individual hide still retains its original, tags and history;
one-photo purge cannot implicitly delete sibling metadata. After separate member
removals, refresh earlier members through fresh normal removal/reconciliation
jobs so every manifest receipt refers to the same current main before inspection.

Final full validation PASSED all98 groups in1746.784s (29m07), including pinned
local D1 trigger compilation, strict service bundles, both-area browser smoke and
responsive screenshots. All426 source files stayed byte-identical during that
run. Focused coverage includes102 publication ledger cases,52 coordinated purge
cases,160 batch GitHub cases and136 existing batch storage cases. The expanded
protected HTTP workflow covers publication, independent member removal, current-
main receipt refresh, coordinated purge and recovery using generated photos and
simulated GitHub merges only. Independent review found no remaining concrete
issue in those inspected paths. Final canonical artifact comparison PASSED:
all117 public files,72 CSVs,CNAME and Family2/Everyone0 are byte-identical to
the retained verified PR145 main6eb build. No public input changed. Only this
handoff document was edited after the full source-frozen run, separately bound
by the handoff receipt. No local implementation/validation blocker remains for
the supported coordinated-purge design; no fresh remote or live-media proof is
claimed. Routine batch activation is still excluded and unproved.

Ignored receipts in this isolated checkout:

- `test-artifacts/batch-publication-local-validation.json` and
  `batch-publication-full-98.log`: complete source-bound full run.
- `test-artifacts/batch-publication-handoff-proof.json`: only this final handoff
  document may change after full validation; all code/tests remain unchanged.
- `test-artifacts/batch-publication-canonical-proof.json`: raw-Git main6eb plus
  exact tested overlays, compared with the retained verified PR145 canonical
  receipt. This is local artifact evidence, not a new deployment/live check.
- `test-artifacts/batch-publication-local-complete.json`: final cross-bound local
  source/test/artifact evidence; it is not a release or activation receipt.
- `test-artifacts/screenshots/private-batch-publication-{family,everyone}-{desktop,mobile}.png`
  and existing full-run screenshots: generated-media local UI/browser evidence.

Exactly30 isolated source/document/test paths changed:

```text
docs/active-work.md
docs/decision-log.md
docs/gallery-private-tagging-plan.md
docs/gallery-publishing-workflow.md
docs/testing-and-release-protocol.md
gallery-admin/migrations/0031_private_gallery_batch_publication.sql
gallery-admin/src/admin-worker.js
gallery-admin/src/private-gallery-assets.js
gallery-admin/src/private-gallery-batch-promotion.js
gallery-admin/src/private-gallery-batch-service.js
gallery-admin/src/private-gallery-job-request.js
gallery-admin/src/private-gallery-owner-service.js
gallery-admin/src/private-gallery-promotion-adapter.js
gallery-admin/src/private-gallery-retention-service.js
scripts/gallery-media/archive-service-client.mjs
scripts/gallery-media/github-batch-review-client.mjs
scripts/gallery-media/protected-archive-batch.mjs
scripts/gallery-media/protected-archive-job.mjs
scripts/gallery-media/protected-archive-lifecycle.mjs
scripts/run-all-tests.mjs
scripts/run-gallery-archive-job.mjs
tests/gallery-batch-coordinated-purge.mjs
tests/gallery-batch-github-review.mjs
tests/gallery-batch-owner-browser.mjs
tests/gallery-batch-protected-workflow.mjs
tests/gallery-batch-publication-owner.mjs
tests/gallery-batch-publication-storage.mjs
tests/gallery-d1-expression-depth.mjs
tests/helpers/gallery-batch-github-fixture.mjs
tests/helpers/gallery-batch-publication-fixture.mjs
```

Next explicit approval gate after local success: repository synchronization/
retest, standard PR/checks/preview and merge, with normal Pages only if all117
public files remain byte-identical and Family2/Everyone0. Remote0030/0031/service
activation and a protected synthetic rehearsal remain a SEPARATE approval; no
real-photo batch or publication is included. Historical checkpoints below are
retained and superseded only to the extent stated above.

## Repository-only fast-lane and batch-bridge release — 21 October 2026

John explicitly approved synchronization/retest, push/PR, required checks and
merge, with normal Pages only if public output stays byte-identical and Family
2 / Everyone 0. Migration0030, all Worker deployments, media processing, purge
and batch publication remain excluded. Current remote main was fetched and is
still `82c4ee871a1b6cebea57df22ac3d6de3d1dca819`; no integration was needed.

Fresh full local retest passed all95 groups in1324.77s (22m05), with all421 source
files unchanged during the run. Ignored evidence: `batch-release-validation.json`
and `batch-release-full-95.log`. Independent release audit found no blocker in
the exact-diff CI selector, owner queue, batch safety guards or capability split.
The final both-mode browser smoke and desktop/mobile screenshots passed.

A fresh canonical current-main build, the actual downloaded successful Pages
run39521005376 / artifact12311173590, and117 anonymous live static GETs all
byte-matched the same117 files,72 CSVs,CNAME and Family2/Everyone0. Both-mode
desktop/mobile captured-live rendering passed eight checks. Media/analytics were
blocked; this is not new-media delivery or public-host absence evidence.
Ignored receipts: `batch-release-current-main-canonical-proof.json`,
`batch-before-release-pages-archive-proof.json` and
`release-verification-batch-pre-release/report.json`.

Release uses the standard preview path because CI controls change. The candidate
must get its own exact committed canonical proof, required GitHub checks and
successful both-mode preview review before merge; exact normal Pages artifact
and live readback follow. No protected media workflow is dispatched by this
release. The batch bridge remains review-only and inactive: publication and
shared individual-withdrawal/purge coordination still require implementation.
The historical local-only checkpoints below are preserved, not live proof.

## Protected photo batch queue — local-only review bridge tested, 20 October 2026

John approved building/testing the protected queue-to-one-PR bridge locally,
with no push, deployment or publication. Reused the existing isolated checkout
on `codex/gallery-photo-review-fast-lane`, pinned to main `82c4ee8`. Prior
unreleased fast-lane work and all earlier handoff notes remain intact. No commit,
remote PR, migration, Worker deployment, credential/settings change, real-media
processing, live deletion, purge or publication occurred.

The protected owner page can select/order 1–20 independently saved consent
attempts in its inherited Family/Everyone area. Selection stays in that page;
the confirmed job and ordered membership are immutable in protected D1 storage.
No destination selector, aggregate consent, shared framing or browser-supplied
candidate items were added. The existing opaque-job protected workflow processes
each photo independently, retains the original/tag/consent/framing/generation
evidence, derives each public item through the existing catalogue/permission/
actual-byte checks, and reserves one exact appended manifest from a common main.
The separate batch GitHub client proves the complete one-file change without
loosening the existing single-photo client's exact-one-addition contract.

Migration `0030_private_gallery_batch_reviews.sql` is forward-only and local
only. SQL independently rechecks every member at reservation, single PR-POST
admission and review recording. Claims share existing global serialization and
never expire or transfer to another Actions run. Unknown writes remain pending;
an admitted POST cannot become fabricated no-PR evidence. Revoked/failed batches
close/clean members independently, reconcile the whole shared review, then require
each member's separate current host and same-main absence receipts. R2 absence
is not host absence. Already-completed cleanup/host receipts replay unchanged;
unknown GitHub main permits cleanup only for already-closed generations, not
deletion of an unclosed potentially owner-published photo.

The first full run exposed promotion code in the finalizer bundle. This was
corrected by separating promotion-only helpers into
`private-gallery-batch-promotion.js`; the owner/finalizer ledger imports only
identity and digest helpers. The existing strict bundle boundary test was NOT
weakened. Valid small photos may have identical display/thumbnail hashes while
retaining distinct generation/role URLs and all independent byte receipts.

Validation: eight focused groups passed, including 136 storage cases, 74 GitHub
cases, real owner-router/SQLite browser tests and the real pinned decoder with
synthetic HTTP/storage/GitHub transports. The full **95 groups passed** with
exit0 and final success sentinel in 1311.6s (21m52). All 421 source files were
unchanged across that run. Both areas, desktop/mobile, all individual consent/
framing preservation, late revocation, changed original/catalogue, lost/delayed
POSTs, main outages, out-of-band merge refusal and host-removal recovery passed.
Four private-batch screenshots were generated/reviewed. Public browser media
requests are blocked: no new real-media pixel/delivery or live-host proof.

Additional ignored generated-fixture rehearsals passed: 20 photos produced one
simulated unmerged PR with 80 role/tier byte receipts and unchanged retained
evidence; cancelled batches in BOTH areas returned to a fresh-consent,
new-generation single-photo review while retaining originals. The 13.4s local
capacity result is NOT a prediction of live upload/CI latency. After the full
run, only two neutral owner-history label substitutions and their browser
expectations changed; exact inverse-hash proof plus three focused owner/library
tests passed. These labels say recorded review, not a possibly stale unmerged
status. No permission, processing, database or publication logic changed then.

Ignored receipts (SHA256):

- `batch-local-validation-v3.json`:
  `db82b1fa3a706a0c962093068037b0b6e124c6d5563253cd2e6bfe5017bc23db`.
- `batch-label-validation.json`:
  `72052e5705f58008096d99fe38df8da37f5ef4af00031baaf844392d35ff1f1b`.
- `batch-canonical-proof.json`:
  `42ebbd29148b58c902de8218cce8c32e3ab54ac4897c0b9e119de845a132bdd0`.
- `batch-twenty-rehearsal.json`:
  `55312e22b9c664c786ab8e69082cc4af7bd7bd0f050281f5477b43d67cbf2a7c`.
- `batch-single-recovery-compat.json`:
  `e3fffb3566d31784874030f1cf8f7ed9ae61eb6d8b8ec36f440c4e659078f9e6`.

The canonical proof built a fresh raw-Git-blob candidate plus all 35 unpublished
overlays, without text conversion, network, Git writes or media reads. All 117
public files matched the retained verified main82 receipt byte-for-byte,
including all 72 CSVs, CNAME and Family2/Everyone0 manifests. This is local
artifact equivalence, not a new live verification. Documentation-only handoff
updates follow these checks. Earlier interrupted v1 and failed v2 receipts/logs
are retained; v3 is the final passing functional checkpoint.

Exact batch implementation/test paths (26):

- `gallery-admin/migrations/0030_private_gallery_batch_reviews.sql`.
- `gallery-admin/src/admin-worker.js`, `private-gallery-assets.js`,
  `private-gallery-batch-service.js`, `private-gallery-batch-promotion.js`,
  `private-gallery-job-service.js`, `private-gallery-job-request.js`,
  `private-gallery-owner-service.js`, `private-gallery-promotion-adapter.js`.
- `scripts/gallery-media/archive-service-client.mjs`,
  `github-batch-review-client.mjs`, `protected-archive-batch.mjs`,
  `protected-archive-job.mjs`; `scripts/run-gallery-archive-job.mjs` and the
  already-edited `scripts/run-all-tests.mjs`.
- `tests/gallery-batch-storage.mjs`, `gallery-batch-owner.mjs`,
  `gallery-batch-owner-browser.mjs`, `gallery-batch-github-review.mjs`,
  `gallery-batch-protected-workflow.mjs`, `gallery-d1-expression-depth.mjs`.
- `tests/helpers/gallery-batch-storage-fixture.mjs`,
  `gallery-batch-github-fixture.mjs`, `private-gallery-batch-fixture.mjs`,
  `private-gallery-service-fixture.mjs`, `private-gallery-lifecycle-fixtures.mjs`.

Handoff/architecture updates: this file, `docs/decision-log.md`,
`docs/gallery-private-tagging-plan.md`, `docs/gallery-publishing-workflow.md` and
`docs/testing-and-release-protocol.md`; shared checkout active-work gets a
pointer only. All generated evidence stays ignored. No public runtime, CSV,
manifest, asset, vendor, package/lock, Worker configuration or protected archive
workflow definition changed in the batch pass. Prior fast-lane CI edits remain
separate and unreleased.

Boundary/blockers: this requested slice stops at an UNMERGED PR and deliberately
keeps its global claim. Batch publication preparation/completion, published-batch
removal proposals and shared-member metadata purge are NOT implemented; single-
photo publication cannot bypass that boundary. Original deletion remains its
separate existing approval path, and retention/consent clocks are not reset or
extended. Do not merge a batch candidate or activate routine batch publication
on the strength of these local tests. An all-member publication and subsequent
individual withdrawal/purge coordination path needs separate implementation and
testing first. Next external gate is explicit repository synchronization/retest,
PR/checks/merge approval; any remote0030/service activation/synthetic rehearsal
requires separate explicit approval and must retain the review-only stop.

## Photo-only review fast lane — local-only tested, 20 October 2026

John requested a local-first photo-only CI optimization, retaining every consent
and safety check. Work reused this isolated checkout, fetched current main82c4ee8
and created local branch codex/gallery-photo-review-fast-lane. Existing handoff
edits were preserved. No commit/push/PR, settings change or external mutation.

The existing required Test static site job and standard Netlify preview remain.
Exact committed base/head/test-merge evidence may select17 focused groups only
for one existing inherited-area manifest appending1–20 new photos. All previous
items/order and other files stay unchanged; every new item gets canonical bounded
schema/framing/tag/suppression, fixed-origin v2 pair and fresh-generation checks.
Old/opposite/within-batch identity/URL/generation reuse is excluded. Mixed/code,
schema, suppression, removal/replacement/reorder, stale/missing/dirty or uncertain
evidence uses full CI. There is no opt-in label/title or privileged event/token.
Protected intake, processing/metadata stripping, consent/exclusion, publication,
withdrawal, retirement, host verification and purge implementation are unchanged.

Validation: the17 focused groups passed in199.1s (3m19); the full90 groups passed
with exit0 and final success sentinel in1136.1s (18m56). Both-mode desktop/mobile
Gallery/viewer, exported details, all tagged athlete profiles, championship URLs,
podiums/highlights, mode links and responsive screenshots passed. Four focused
screenshots were reviewed; external media is deliberately blocked, so these are
layout/data and synthetic pixel checks, not fresh real-photo delivery evidence.
Independent review found no reduced-scope bypass. A final test-only commit nonce
fix prevents same-second Git fixture collisions; all135 cases passed again with
frozen Git timestamps. Only that self-contained test changed after the full run;
all production/CI code stayed exact. Final syntax/diff hygiene passed.

The original ignored photo-fast-lane-local-validation.json remains passed:false
ONLY because its extra live-baseline byte comparison saw Windows CRLF checkout
bytes; both test stages and408-source before/after equality passed. Do not erase
or normalize that evidence. A separate fresh build used raw committed Git blobs
plus exactly10 unpublished local overlays. All117 canonical public files matched
the reviewed main82c4ee8 baseline byte-for-byte, including72CSVs, CNAME, framing
and manifests Family2/Everyone0. No normalization/network/archive/Git writes.
Receipt test-artifacts/photo-fast-lane-canonical-proof.json SHA256
08f3fb8070edd34a8199c24cd65e6f48acd931874849ae22599cd9a86a93ceaa.
Handoff-only notes were added after these checks; public/build inputs did not move.

Exact implementation files: .github/workflows/pr-checks.yml;
scripts/classify-gallery-photo-review.mjs; scripts/run-gallery-photo-checks.mjs;
scripts/run-all-tests.mjs; tests/gallery-photo-review-path.mjs;
tests/gallery-photo-review-browser.mjs; docs/testing-and-release-protocol.md;
docs/gallery-publishing-workflow.md; docs/decision-log.md; docs/active-work.md.
The shared checkout's active-work.md gets a handoff only; its unrelated dirty
implementation remains untouched. Generated logs/receipts/snapshots stay ignored.

John clarified that queued photos should form ONE combined PR. The checker is
batch-ready, but the current protected producer still binds one asset/attempt,
candidate and PR. Do not concatenate its immutable reviews or invent aggregate
consent. Next local feature: additive protected batch membership/claim, individual
processing and fresh consent/exclusion rechecks, one immutable combined manifest,
separate bounded-N review proof, all-member publication and correct cancellation/
individual withdrawal recovery. That bridge is NOT implemented or tested here.
Data updates currently retain bundle validation plus full CI; a focused data
route would be separate work. Activation of this CI change needs separately
approved synchronization/retest, standard PR/checks/preview and merge; no Worker
deployment is needed for this CI-only slice. No real-photo processing, migration,
Worker deployment, credential change, purge or publication occurred.

## New Family photo PR #144 — published and verified, 20 October 2026

John explicitly approved merging PR144. Fresh reads pinned head5cc5785 and
main261b3a3, one Family-manifest-only addition, required Test static site success
(CI39495271594), successful Netlify preview and unchanged owner PR-only ruleset.
Four exact-head CI screenshots passed desktop/mobile Family/Everyone layout
review; their external photo pixels are intentionally blocked by browser-smoke,
so actual Netlify/live browser viewing supplies separate photo-delivery evidence.

Requested publication job job_6842dd3c-a4ba-46d5-8f65-a72097e09e14 for the existing
asset/consent, without new attestations or re-upload. Protected run39520897009
attempt1 returned ready-for-separate-owner-merge. Existing owner PR merge lane,
pinned to the reviewed head, created 82c4ee871a1b6cebea57df22ac3d6de3d1dca819 at
20:23:15 America/New_York (00:23:15 UTC on21October). The same publication run
was rerun once after merge; attempt2 returned publication-observed. Removal,
reconciliation and original-deletion stages were skipped. No cleanup replay.

Normal Pages push run39521005376 succeeded for this exact merge; deployment
completed20:23:59 America/New_York. The fixed-target read-only live verifier
rehashed117 canonical public files, overlaid only the reviewed Family bytes,
verified merge ancestry/tree and exact Pages jobs, then byte-compared all117
live static files. Family2/Everyone0; other116 files, all72CSVs, CNAME, Everyone,
suppression, legacy framing and existing Toronto item/order unchanged. Receipt
test-artifacts/new-photo-pr144-production-verification.json SHA256
2ea4fd9334803d6fbb6914d2791bfbf88ff0a0ab9a2e45493b7da323701f6d51.
This receipt does not compare the Pages ZIP/tar or audit private originals/D1.
Separate live browser review confirmed the new full photo and exported details;
saved John framing remains x53/y40/zoom5.85. Existing first-eligible podium photo
was not reordered or replaced. Live viewer screenshot saved under test-artifacts.

Completed the approved publication. No Worker deployment, migration, purge,
credential/Access/settings change, original deletion or further media processing.
Original/tags/history retained through the scoped lifecycle, not a new byte audit.
Both handoffs remain local/uncommitted. Photo-only CI optimization remains future
work requiring separate approval; this release passed the current full suite.

## New Family photo PR #144 — unmerged review, 20 October 2026

John requested one guided new-photo upload, face suggestions/manual adjustment,
private retention and fresh consent, stopping at an unmerged one-file review PR.
The owner chose the JPEG directly. The detector reported no face; the owner
manually checked both crop shapes and saved John framing x53/y40/zoom5.85.
The owner retained the original, saved fresh consent for the 22 August Toronto
parkrun and requested the exact review job. No new consent was inferred by the
agent. Earlier stale synthetic-tab and unchecked-framing stops were not bypassed.

The existing owner-protected processing environment was unchanged. One dispatch
of gallery-archive-job.yml on main261b3a3 created run39495075706; its existing
processing approval was granted for this review only. Prepare succeeded and the
three removal/finalization stages were skipped. The result explicitly reported
unmerged-review/publicationEnabled:false. A normal refreshed owner session and
GET-only saved-asset reopening confirmed this job/run's association with PR144;
no original pixels, permissions or saved framing were changed by that readback.

PR144 is OPEN/unmerged, auto-merge absent, head5cc57858e97d66f735f15f0e6c4a8190714e5c0e
on base261b3a33207780978484ee1bd47efc44ae384254. Its only changed file is
gallery-data/family.json, adding photo-3d38625f-0b23-4e6a-8aee-601fcb7be5e5 and
its exact public John crop. Existing Toronto fields/order, Everyone, suppression
and legacy framing JSON are unchanged. Candidate Family2/Everyone0 is NOT live:
bounded credential-free public GETs still byte-match main's Family1/Everyone0.
The candidate helper passed actual Gallery/framing validators against seven
fresh public inputs, exact parent/diff/URLs and before/after main/head checks.
Its receipt new-photo-candidate-validation-pr144.json has SHA256
d8a9008f35112f2076b6289e2ea86f4074fb1af6018be011e5d1622eed0c6ff1.

Local repository safety (404 files), vendor (5 files), artifact-safety and final
serial both-mode CSV checks passed. An initial parallel CSV check saw the
artifact test's temporary contract probe; after that test completed, the probe
was absent and serial validation passed with no data/Gallery working-tree diff.
Normal Netlify preview succeeded; manual browser review showed the new whole
photo and exported John/race/time/AG/age details, while Everyone remained empty.
Saved uploader previews checked the manual face crop; the existing first eligible
Toronto image remains the championship selection and was not reordered/replaced.

As of20:58:33 UTC, exact-head required CI39495271594 is still in progress; no
full-suite pass or responsive CI artifact review is claimed yet. The previous
equivalent CI job took13m30s: this is whole-site regression time, not upload time.
The protected processing/review run itself completed in about90s including its
approval pause. Current workflow runs the full suite for photo-only PRs; a narrow
photo-candidate fast path would be a separately approved code/workflow change,
not permission to bypass this check. An optional derivative-inspection helper was
prepared but NOT executed; no independent retained-original/metadata byte audit
is claimed beyond the normal successful protected processing checks.

Stopped at the requested unmerged review. No merge, publication, Worker deploy,
migration, purge, credential/Access/settings change, re-upload or old cleanup
replay. Existing photos/originals/tags/history are preserved by the scoped path,
not claimed as a new storage-byte audit. PR144 is attached to this chat and its
Family preview is left open. These notes remain local/uncommitted. Next gate is
completion/review of required CI and separate explicit publication approval;
the photo-only CI optimization is separate and not authorized by this handoff.

## Toronto thumbnail PR #143 — published and verified, 20 October 2026

John explicitly approved the final checks, merge and normal Pages deployment,
with original/tags/history preserved and no Worker deployment or purge. Fresh
GitHub reads confirmed exact reviewed head1081bb2, base8997625, one changed
framing file, successful required Test static site and Netlify preview, mergeable
state and no automatic merge. Framing validation/geometry checks passed again.
Independent local review rechecked the full88 receipt, log/driver hashes,
404-file source inventory and canonical117-file public proof. No source changed.

Used only the existing owner PR-only merge lane in unchanged ruleset18119142
(RepositoryRole5/pull_request, required review count0, Test static site still
required, no App bypass). The normal owner merge created
261b3a33207780978484ee1bd47efc44ae384254 at19:51:02 UTC with parents8997625 and
1081bb2. No direct main push, settings edit, branch deletion or protected media
workflow. Pages push run39486958048 succeeded, both build/deploy jobs green,
deployment complete19:51:50 UTC. No manual deployment or workflow retry.

Read-only artifact verification pinned PR/head/merge/run and before/after main.
Provider ZIP SHA256 matched its published digest; bounded in-memory ZIP/tar
validation found exactly117 approved files, each byte-identical to the reviewed
canonical candidate, including CNAME and empty .nojekyll. Only framing JSON
differs from pre-release main; the other116, all72CSVs and three Gallery files
are unchanged. No archive extraction, private-original read or media upload.

Strict credential-free/no-redirect/no-normalization live GET verification passed
all117 files at https://www.aceofrace.com. The same fixed public bytes rendered
four fresh responsive cases (Family/Everyone,1440x900 desktop and390x844 mobile)
with eight screenshots. All24 table sections per mode retain exported standings,
medals, order and links. The exact existing Toronto generation uses the approved
x49/y13.5/zoom2 crop; face point remains visible with no empty image edges.
Manual screenshot review confirms face/full head at the reviewed sizes. Gallery
cards retain whole-photo contain; Family1/Everyone0 and suppression unchanged.
Only the two unchanged already-public derivatives were rendered, not originals.

A separate normal in-app live browser visit also shows the published face crop;
toronto-framing-published-live-context.png records the real production page.
Original/private tags/consent/history were never read or mutated by this release;
preservation follows the one-file presentation-only boundary, not a new private
byte/inventory audit. No Worker, D1, R2, Access, credential, DNS or purge action.
This does not claim an automatic detector run on the retained real original.

Ignored final receipts: toronto-framing-pages-artifact-verification.json
(SHA25630aefe27c60e2778e9fcfbd8eb9e3ad2232f346ac17fa70518e9e4810697d611),
toronto-framing-production-verification.json
(SHA256fbf8965472d72c5bec39287355c56bdc8db662a0a3bfea1660adeea45f317047)
and toronto-framing-production-screenshots/ under test-artifacts/. Gate complete;
no further release/rehearsal is implied. These handoff notes stay local and
uncommitted, preserving older review notes and unrelated shared-tree work.

## Toronto face-framing review PR #143 — completed, 20 October 2026

John approved a retained-Toronto framing review ending at an unmerged one-file
PR, preserving original, tags, history and current live photo. No deployment,
purge, merge or production publication. The fresh-photo workflow correctly
requires removal of a historic live generation before another generation can
process; neither that service guard nor its independent SQL guard was bypassed.
Used the existing documented manual editor for already-public photos instead.
This is a presentation-settings PR, NOT a fresh manifest candidate or proof of
automatic detection/processing on the retained real original. No private-original
read, re-upload, protected framing save, new consent or job dispatch occurred.

Branch codex/toronto-face-framing-review is based on current main 8997625 and
commit 1081bb2b266f7f463ed2560b126eb3cdfb3bd25f changes only
gallery-podium-framing.json. The exact existing public-generation key keeps x49,
changes y14 to13.5 and zoom1.8 to2. An initial zoom3 proposal clipped hair in the
real wide podium and was rejected before push; its interrupted test run and
earlier evidence are not the final validation. The final crop was visually checked
in actual desktop/mobile layouts, with the full head visible at those sizes.

Final focused framing validator/contract/editor/browser checks passed. The pinned
full suite passed all 88 groups from 18:48:25 to 19:15:07 UTC, exit0/success
sentinel, with identical before/after source inventory, CSV and manifest hashes.
GitHub run 39479370030 also passed all88 and uploaded responsive-screenshots-
39479370030. Standard Netlify preview succeeded for the exact head; both mode
links and unchanged whole-photo Family/empty Everyone Gallery were reviewed.
Eight additional local candidate screenshots cover both modes and device sizes.

Canonical Git-blob artifact comparison proved117 files on main and candidate,
with only numeric framing JSON changed. Other116 files are byte-identical,
including72CSVs, three Gallery files and CNAME. Credential-free read-only live
checks before/after PR creation proved the old production framing and all three
Gallery JSON files still match main; Family1/Everyone0. Original/tags/consent/
history remain untouched, not claimed as independently re-audited private bytes.

PR https://github.com/johnkevan88888/family-running/pull/143 was created as a
draft while independent checks ran, then made ready for owner visual review.
It remains OPEN/unmerged, one file, automatic merge disabled. Next gate is John's
review of the crop and separate explicit merge/normal Pages approval. No Worker
deployment is needed for this presentation-only change. Temporary editor stopped.

Ignored evidence: toronto-framing-final-public-proof.json, toronto-framing-final-
full-checks.json (SHA256 243391d6a954f9f2c64187fbfff80768734f5b2c02be198b9960f401f7572d7b),
toronto-framing-final-browser-review.json, toronto-framing-final-responsive/,
toronto-framing-preview-143-crop.png and toronto-framing-live-{before,after}-pr.json
under test-artifacts/. These local handoff notes remain uncommitted and excluded
from the one-file PR; preserve all earlier notes and unrelated shared work.

## Synthetic PR #142 cleanup — completed, 20 October 2026

John explicitly approved closing #142 and removing only its synthetic derivatives,
with public-host absence checks, retaining original/tags/history. No purge, real
media, deployment, merge or publication. Used only the existing asset-scoped
removal job, not person-wide hiding, original deletion or any purge control.

Reopened asset asset_71d4c60f-555d-41c6-a309-7ea620d61b32 through authenticated
owner metadata reads. It has only attempt_2812b45c-0ed1-44eb-b291-0b20bbf35938 /
generation 830e5da9-a61d-4849-8641-b1fe2f5ac639. Queued exact removal job
job_fcda115f-b5e2-4755-98ff-91dafa635cc4 and dispatched existing protected workflow
39475547193 on unchanged main 8997625e30c5ade195af5d78a56d9dce9fa9f30c.
All four stages succeeded; bounded log reads verified cleanup-ready, host-ready,
removed and hidden-original-retained for this exact job. Processing/finalization
environment approvals used the existing owner protections without setting or
credential changes. No workflow rerun or cleanup replay was needed.

The normal services closed the attempt/writers, removed its exact staging and
approved copies and recorded fixed-host proof before closing the addition review.
PR #142 closed unmerged at 18:35:05 UTC, with original head
f954b97f29a0d1362743bde40b316d69751c3d19 and review history unchanged. No removal
PR was needed because this item was never in either main manifest. Finalization
confirmed hidden-original-retained; it did not call terminal original deletion.

An independent read-only invocation of the existing strict host-verifier function
also passed all ten requests: fixed witness HEAD/GET before and after both exact
synthetic target HEAD/GET checks, then final target HEAD. Witness bytes/contract/
version matched media version ea4a6eb4-3e44-41a2-beaf-746951df4415; target responses
were exact no-store, empty-body 404s, without redirects or credentials. No generic
404 or empty R2 inventory was treated as host proof. Only the synthetic targets
and known 28-byte synthetic witness were requested; no real photo was read.

Fresh owner API metadata still reports the original quarantined, unchanged from
before removal. Complete three-person tags and framing version/tag version 1,
source hash, 1254x1254 dimensions and numeric frames match the saved baseline.
The original review job and new completed removal job remain readable; the one
attempt is closed. Fresh GitHub/public JSON checks prove unchanged main and all
three canonical Gallery files, Family 1 / Everyone 0. This completed the requested
cleanup; future real-photo use remains separately approved.

Verification limit: an initial SELECT-only Wrangler read failed with Cloudflare
7403 before any query/mutation. No login, scope expansion or credentials change
was requested to overcome that diagnostic issue. Existing protected workflow and
owner reads worked after refreshing the owner page. No fresh direct D1/R2 original
inventory or original-byte rehash is claimed. The prepared cleanup D1 SQL/helper
was NOT executed; retained-state evidence is the separate fresh owner readback
and exact successful no-deletion workflow outcome, not a fabricated database audit.

Ignored evidence: framing-synthetic-142-cleanup-final.json (all four exact states),
framing-synthetic-142-host-absence.json, framing-synthetic-142-owner-readback.json
and framing-synthetic-142-closed.png under test-artifacts/. Cross-checks matched
the retained framing digest to the prior D1 baseline. Only local handoff prose
changed in this file and the shared active-work file; no push/release is included.

## Framing activation and synthetic review — completed, 20 October 2026

John approved configuration verification, migration 0029, deployment of only
the five affected existing Gallery services and one synthetic framing review,
stopping at an unmerged one-file PR. Executed from this isolated checkout using
the code identical to merged main 8997625e30c5ade195af5d78a56d9dce9fa9f30c;
no further repository source release was made. Migration 0029 applied once and
readback confirmed both new framing tables, nullable attempt framing version,
the guarded purge snapshot view and preservation of all seven legacy attempts'
NULL framing versions. No legacy consent/framing backfill was performed.

All five services are deployed and their actual executable bytes match the
reviewed current-source dry-run bundles. Current versions:

- Admin: 14f8b99d-5b70-416c-b08f-929616e9f1c7.
- Processing: fa8289ff-a065-423d-bfbf-d42a0a29648f.
- Promotion: a1e99304-66dd-4536-bd20-45400d04c418.
- Withdrawal finalizer: 9afe1a1a-a1d1-42f2-b425-c121ca52c184.
- Public-host verifier: 845e0c2f-52a9-4b07-bb79-b541a10c3aa9.

Media delivery version ea4a6eb4-3e44-41a2-beaf-746951df4415 and delivery epoch 2
are unchanged. Retained binding names/types, plaintext fingerprints, compatibility
dates/flags, subdomains, cron, logging/tails and all three R2 lifecycle policies
were compared before/after. No resources, credentials or Access settings changed.
Existing OAuth cannot read the five Access applications/policies (403), so fresh
policy continuity and unreadable secret-value equality are NOT claimed. Anonymous
GET/HEAD denial passed for all five services. The authenticated owner page works;
GET-only finalizer access probe 39467598067 passed anonymous/invalid 401 and
authenticated 405. Processing/promotion authentication succeeded in the review
workflow below; no authenticated verifier/removal claim follows from this run.

The first admin bundle exposed a real packaging defect before any upload: esbuild
keep_names instrumentation introduced an unavailable __name helper into three
serialized browser scripts. No source, contract or access check was changed.
An admin-only ignored deployment config with keep_names:false fixed the build.
All 34 admin inputs/import edges still match current main; the other services'
build settings were not changed. The original compiled bundle reproduced three
errors; the corrected actual compiled router passed both modes on desktop/mobile,
real synthetic face detection, manual protected saving and 225 negative route
checks. Corrected admin bundle SHA-256 is
fa9ae202eda7a759eec2f2297be29edf4978beffa00f98f1e1265e29a7e55696.
Live readback matches it and the uploader boots without new errors. Keep this
admin build setting for future deployments; making it and compiled-asset regression
durable in repository deployment guidance/tests is a separate repository follow-up,
not another release performed by this gate. Other first-run stops were ignored
helper issues only: relative Wrangler output path, roster-order selector and a
sorted-key expectation. Retained failed receipts are not product failures or
permission to weaken validation.

Used only the generated fictional-runner PNG, SHA-256
35b6566479871ad6e72465699a2f3a6d3b0d4888fcf924333ebb4826bae7b4db,
2,262,136 bytes, natural dimensions 1254 x 1254 (detector input is bounded to 1024).
Its fixture README's earlier no-remote-use statement describes the local-only
implementation phase; this later explicit synthetic approval authorized this one
rehearsal. Created three new unmistakably fictional private people, with no public
athlete mapping. All three possible faces were assigned manually, adjusted and
visually checked in desktop/mobile crop previews, then explicitly saved privately.
Framing did not check public-use consent or complete-tags confirmation.

New asset asset_71d4c60f-555d-41c6-a309-7ea620d61b32; fresh consent attempt
attempt_2812b45c-0ed1-44eb-b291-0b20bbf35938; job
job_560b7029-074d-44f9-8484-15786e066d7f. Protected archive workflow
39468391577 on exact main succeeded; prepare completed and verify/reconcile/original
were skipped. It created https://github.com/johnkevan88888/family-running/pull/142
and stopped at unmerged-review. Read-only D1 verification matched framing revision 1,
source/provider receipt, numeric request hash, immutable attempt snapshot and four
verified staging/approved derivative records. The job completion is recorded, its
active lock is absent, and no publication, removal, original deletion or purge
record exists for this asset. This is processing/review evidence, not a purge or
public-host absence rehearsal; storage absence is never substituted for host proof.

Fresh GitHub reads confirm PR #142 open/unmerged, head
f954b97f29a0d1362743bde40b316d69751c3d19, exactly one file gallery-data/family.json,
one generated commit on main 8997625, existing Toronto entry unchanged and one
added synthetic generation 830e5da9-a61d-4849-8641-b1fe2f5ac639 / item
photo-ecc6879c-d3b2-47d4-9a49-355e91bca5c6. Exact repository Gallery validation
and current catalogue checks passed. Private names/IDs/frames are absent; public
athleteIds is empty and podiumFraming is absent as required for private-only tags.
Thus the live run proves private framing through fresh review and fail-closed
public projection, not a positive live public-athlete framing payload. That latter
projection remains covered by the prior full local/CI suite. Netlify preview build
succeeded; required PR CI run 39468588875 was still in progress at handoff, not
reported green. No candidate preview was rendered, avoiding real-photo reads.

Fresh GETs of only the three public Gallery JSONs match canonical bytes exactly:
Family 1 / Everyone 0. No new site publication, Pages release, real-media use,
purge, original deletion or media-delivery deployment occurred in this gate.
The existing Toronto photo, original, tags and review history were not changed.
No further live action is authorized. Recommended next explicit gate: review the
synthetic result, then approve closing #142 and removing only its synthetic
derivatives with public-host absence verification, retaining original/tags/history.
Any real-photo framing review or publication remains separately approved.

Ignored evidence under test-artifacts/: framing-activation-provider-preflight.json,
framing-activation-provider-postflight.json, framing-activation-provider-postflight-v2.json,
framing-activation-local-bundle-audit.json, framing-activation-admin-serialization-v3-audit.json,
framing-activation-compiled-browser.json, framing-synthetic-candidate-pr142-v3.json,
framing-synthetic-142-d1-verification.json and framing-activation/synthetic-live-preview-a.png.
Stored D1 review head and SHA-256 manifest digest match the fresh GitHub candidate;
the stored digest's required sha256: algorithm prefix was explicitly verified.
Only local handoff prose in this file and the shared checkout's active-work file
was edited; preserve other shared changes. No push/merge of these notes is included.

## Framing repository release — live verified, 20 October 2026

Completed John's explicit repository-release approval through standard PR #141:
https://github.com/johnkevan88888/family-running/pull/141 . Final pushed head
e83ac838593739b5961b466bf3311fdcada51886 contains the synchronized tested code
plus only the three release-status documentation edits described below.
Required Test static site passed in run 39460823398, including the full runner
and responsive smoke. Netlify preview succeeded; both modes at desktop/mobile
passed review, with all eight screenshots visually inspected. The owner-only
PR preflight confirmed unchanged ruleset 18119142, exact current main/head,
successful required App15368 check, complete conversations and no change request.
John's owner account merged at 17:04:05 UTC, merge commit
8997625e30c5ade195af5d78a56d9dce9fa9f30c. No rule or setting was changed.

Normal push-triggered Pages run 39462840908 succeeded. Its github-pages artifact
12283722114 was bounded, parsed in memory without extraction and verified against
all 117 canonical file hashes. ZIP SHA-256
36aeda01e28f00263ed21755c267cf1a8b854a20e741399223486b459b2b704e matches
the provider digest. Fresh no-cache production GETs also matched all 117 files
byte-for-byte, including empty .nojekyll, CNAME, all 72 CSVs and three Gallery
files, with no normalization or preview exception. Four production mode/device
runs and all eight visually inspected screenshots passed. John's existing
Toronto podium image now shows his face; Gallery keeps the whole photo and
exported result details. Rankings and Gallery membership remain unchanged:
Family 1 / Everyone 0.

Ignored final evidence: framing-owner-merge-preflight-pr141-e83ac8385937.json,
framing-release-preview-141-v4-verification.json,
framing-release-pages-artifact-verification.json and
framing-release-production-v4-verification.json under test-artifacts/.
Corresponding preview/production v4 screenshot directories contain eight each.
Preview evidence explicitly accounts only for this deploy's exact 221-byte
Netlify toolbar and four exact anchor rewrites; its Pages-only .nojekyll returns
HEAD 404, not fabricated bytes. Earlier failed v1/v2/v3 verifier receipts remain:
they identified provider transforms and an incorrectly desktop-applied mobile
height assertion in the ignored review helper, not product changes. Production
has zero allowances. The first artifact preflight stopped before download on a
briefly stale in-progress job status; fresh completed/success readback allowed
the explicit successful verification. No safety check was bypassed.

This completes the static repository/UI release only. No migration, Worker
deployment, credentials/settings change, live synthetic workflow, new photo
processing/publication, original access or purge occurred. Rendering already-
public derivatives was limited to the approved UI review; it is not independent
media-byte, withdrawal or host-absence evidence. Automatic protected-uploader
face suggestions remain inactive. Next separate approval: verify configuration,
apply only migration 0029, deploy only the five changed existing services (admin,
processing, promotion, withdrawal-finalizer, public-host-verifier), verify their
access/catalogues and perform one synthetic fresh-framing review, stopping at
an unmerged one-file candidate PR. Media delivery is unchanged. No real media,
purge or further publication is included. This handoff is local prose only and
is not another pushed release; preserve the shared checkout's unrelated edits.

## Framing repository release preparation — 20 October 2026

John asked to continue from the repository-release gate. Synchronize this
isolated branch with current main 140b3fbf5d0762e47e98105f6b30de947fdd6230,
preserving PR #139's newer complete 72-file export/catalogue and PR #140's
updater fix, then retest the combined source through the standard preview path.
John explicitly approved the standard repository PR/checks/merge and normal
Pages release. The synchronized HEAD 74f9bdcba7e8016d28bb740ee741b81e503949f9
passed all 88 groups, exit 0, from 16:19:19 to 16:45:41 UTC on 20 October.
Independent reconciliation confirmed the log/driver hashes, all 88 group
headers, success sentinel and exact before/after inventory of 404 source files,
72 CSVs and three Gallery files. Family 1 / Everyone 0 remains unchanged.

Canonical Git-blob builds of current main and the synchronized head prove the
117-file candidate artifact changes only five existing runtime files and adds
the two podium-framing files, with no removals. All 72 CSVs, three Gallery files
and CNAME are byte-identical between those artifacts. The protected detector,
uploader, model, fixture and migration are not published in that artifact.
Evidence: test-artifacts/framing-release-full-checks.json/.log and
test-artifacts/framing-release-public-proof.json. Only release-status prose in
this file and the two framing product documents changes after this local run;
the final pushed head must pass required CI and both-mode preview review before
merge. Migration 0029, all Worker deployments, live synthetic rehearsal,
real-media processing, purge and new photo publication remain outside this
step. Preserve all earlier local validation evidence below.

## Automatic upload face framing — local implementation complete, 20 October 2026

John approved local browser-side detection, manual protected-uploader controls,
protected numeric saving and fresh-photo review integration. Completed in the
isolated test-artifacts/gallery-podium-framing checkout, branch
codex/championship-photo-framing, HEAD 9777d044dbf3338473a5331647f1392b9d65eb37.
The earlier unreleased manual-framing work is preserved in this combined slice.
No push, PR, remote migration, deployment, real-photo processing, live retry,
credential/settings change or publication was performed.

The pinned self-hosted Pico detector runs in a bounded same-origin browser
worker. It suggests numbered possible faces, not identities. The owner assigns
suggestions to existing complete private tags, adjusts position/zoom, checks
desktop/mobile previews and explicitly confirms a private save. Only numeric
framing is retained, bound to owner/area, exact original hash, oriented source
dimensions, complete tag revision and compare-and-swap version. No face boxes,
recognition profile, original GET route or new Cloudflare resource is added.
Detector failure/missed faces retain manual and whole-photo fallback.

Forward migration 0029 adds immutable private revisions and fresh-attempt
snapshots without backfilling old evidence. Actual processing checks decoded
source hash/orientation/dimensions before any derivative PUT. Eligible public
frames enter optional strict podiumFraming in the same one-file candidate and
its exact review hash. Private/hidden/unmapped identifiers never enter it; normal
whole-group visibility, consent, suppression, metadata stripping, fixed-origin
host verification, retirement and guarded purge checks remain. Hide retains
framing with the original/tags. Later edits cannot rewrite earlier reviews.

Final validation PASSED all 87 groups, exit 0, from 13:51:37 to 14:08:07 UTC on
20 October. This includes actual model detection on three entirely AI-generated
fictional faces, all eight EXIF orientations/mirrors, manual fallback, timeout/
late replies, owner/session/CSRF/body bounds, actual uploader-to-router-to-SQL
saves and fresh consent in both areas/viewport sizes, CAS/source/tag races,
immutable old/new evidence, public projection, guarded local purge rollback,
actual pinned local D1, one-file review, artifact safety and responsive smoke
tests for Family/Everyone. Desktop/mobile synthetic screenshots were visually
checked. Original fixture provenance is in tests/fixtures/face-framing/README.md.

Independent read-only evidence verification confirmed the actual success log,
driver hash, exact before/after paths/hashes for all 402 source files, all 72
CSVs and three Gallery files; Family 1 / Everyone 0 remains unchanged. Existing
tests temporarily create/restore their own probes: this is endpoint equality,
not continuous immutability. All 55 exact Worker compile-input files also match
the tested source. Only this handoff prose changed after the full run.
The 117-file public artifact excludes all detector/uploader/model/fixture files.

Two review findings were fixed and regression-tested before the final run:
existing UUID-shaped private people must not be restricted to newer v4 IDs;
switching people must immediately clear confirmation and disable Save. The first
run was intentionally stopped at 11/87 and retained as non-passing evidence;
it was not silently overwritten or automatically retried.

Ignored evidence, relative to this isolated checkout:

- test-artifacts/automatic-framing-full-checks-final.json and .log — final 87/87.
- test-artifacts/automatic-framing-bundles-final-v2.json — all six existing
  services compile in memory; five have changed inputs, media delivery does not.
- test-artifacts/verify-automatic-framing-evidence.mjs — read-only reconciliation.
- test-artifacts/automatic-framing-interrupted-run.md and original
  automatic-framing-full-checks.json/.log — preserved interrupted run.
- test-artifacts/screenshots/private-face-framing-1440.png and
  private-face-framing-390.png — fictional synthetic uploader previews.

Exact combined changed paths relative to HEAD (57, including prior manual work):

```text
.gitattributes
.gitignore
AGENTS.md
championships.html
docs/active-work.md
docs/decision-log.md
docs/gallery-podium-framing.md
docs/gallery-publishing-workflow.md
docs/gallery-upload-face-framing.md
docs/testing-and-release-protocol.md
gallery-admin/generated/private-face-detector.js
gallery-admin/migrations/0029_private_gallery_framing.sql
gallery-admin/src/admin-worker.js
gallery-admin/src/private-gallery-assets.js
gallery-admin/src/private-gallery-attempt-service.js
gallery-admin/src/private-gallery-face-assets.js
gallery-admin/src/private-gallery-framing-service.js
gallery-admin/src/private-gallery-framing.js
gallery-admin/src/private-gallery-photo-lifecycle.js
gallery-admin/vendor/face-detector/LICENSE
gallery-contract.js
gallery-podium-framing.js
gallery-podium-framing.json
gallery.css
gallery.js
index.html
package.json
scripts/build-preview-artifact.mjs
scripts/gallery-media/archive-service-client.mjs
scripts/gallery-media/photo-framing-source.mjs
scripts/gallery-media/private-photo-lifecycle.mjs
scripts/gallery-media/protected-archive-lifecycle.mjs
scripts/gallery-podium-editor.mjs
scripts/gallery-podium-editor/editor.css
scripts/gallery-podium-editor/editor.js
scripts/gallery-podium-editor/index.html
scripts/published-site-entries.mjs
scripts/run-all-tests.mjs
scripts/sync-private-face-detector.mjs
scripts/validate-gallery-podium-framing.mjs
tests/browser-smoke.mjs
tests/fixtures/face-framing/README.md
tests/fixtures/face-framing/synthetic-runners-ai.png
tests/gallery-contract.mjs
tests/gallery-d1-expression-depth.mjs
tests/gallery-framing-owner-boundaries.mjs
tests/gallery-framing-uploader-integration.mjs
tests/gallery-fresh-photo-framing.mjs
tests/gallery-podium-editor.mjs
tests/gallery-podium-framing-browser.mjs
tests/gallery-podium-framing.mjs
tests/gallery-private-face-browser.mjs
tests/gallery-private-face-vendor.mjs
tests/gallery-private-framing.mjs
tests/helpers/private-gallery-service-fixture.mjs
tests/pr-release-path.mjs
tests/preview-artifact-safety.mjs
```

No local blocker remains. The next explicit gate is synchronization/retest and
normal PR/required checks/preview/owner merge, permitting the intended static
framing UI change but keeping CSVs/manifests and Family 1 / Everyone 0 unchanged.
Activation then separately requires approval for migration 0029 and ONLY the
five affected existing services: admin, processing, promotion,
withdrawal-finalizer and public-host-verifier, preserving bindings/Access.
Media delivery is unchanged and needs no deployment. Follow with an approved
synthetic protected upload-to-review rehearsal stopping at an unmerged one-file
candidate. Local evidence is not live proof. No new real-photo processing,
purge, candidate merge or photo publication is included. Release the compatible
static renderer before any new framed candidate is merged. This supersedes the
older static-only next gate below for the combined automatic-upload feature.
See docs/gallery-upload-face-framing.md for the full contract and workflow.

## Championship face framing — local implementation, 19 October 2026

John requested face-focused championship thumbnails. Work is isolated in
test-artifacts/gallery-podium-framing on codex/championship-photo-framing,
from freshly fetched main 9777d044dbf3338473a5331647f1392b9d65eb37.
The live Toronto Family pilot and both public manifests are untouched (Family 1,
Everyone 0). No push, PR, merge, deployment or live change is authorized here.

The local change adds manual position/zoom per exact approved photo/public
athlete, with a separate numeric opaque-key presentation file so immutable
photo/consent/review evidence and one-file removal stay unchanged. A loopback-only
editor previews and saves coordinates; it cannot upload, process or publish.
John's already-public Toronto display derivative is framed locally with his
face visible. No private original was read or changed.

Focused contract/geometry, editor HTTP/browser, synthetic podium browser,
Gallery whole-photo and artifact/release checks pass. Local visual inspection
confirms compact desktop/mobile podiums with the face visible; the Gallery
whole-photo presentation and video behavior are unchanged. A settings-loading
race and missing legacy championships.html script were found and corrected.
Both URLs and delayed/timeout configurations have regression coverage.
The single full `node scripts/run-all-tests.mjs` run PASSED all 80 groups,
exit 0, at 18:08:38 UTC on 19 October. It includes repository/vendor/CSV/Gallery
validation, local D1 safety checks, artifact safety and both-mode responsive
browser smoke tests. The 117-file public artifact includes only the new framing
runtime and numeric settings; the local editor remains unpublished.
Ignored evidence in the isolated checkout is
test-artifacts/framing-full-checks.json and framing-full-checks.log. The receipt
verifies identical before/after paths and hashes for all 385 source files,
all 72 CSV files, both Gallery manifests and the suppression list. Existing
tests create and restore temporary probes; this is endpoint equality, not a
claim of continuous immutability. Only this handoff prose changed after the run.

The already-public Toronto derivative was visually checked in compact desktop
and mobile podiums; Everyone retains initials and does not borrow Family media.
The eight local-preview PNGs and proof.json are under
test-artifacts/podium-current-photo-dwtF0r/. Independent editor/contract and
visual reviews found no remaining issue. No dependency installation, remote
mutation, private-original read or media processing was performed.

Exact changed paths in this isolated implementation (28):

- Runtime: gallery.js, gallery.css, index.html, championships.html,
  gallery-podium-framing.js, gallery-podium-framing.json.
- Local editor/validation: scripts/gallery-podium-editor.mjs,
  scripts/gallery-podium-editor/index.html,
  scripts/gallery-podium-editor/editor.js,
  scripts/gallery-podium-editor/editor.css,
  scripts/validate-gallery-podium-framing.mjs.
- Build/tooling: .gitignore, package.json,
  scripts/build-preview-artifact.mjs, scripts/published-site-entries.mjs,
  scripts/run-all-tests.mjs.
- Tests: tests/browser-smoke.mjs, tests/pr-release-path.mjs,
  tests/preview-artifact-safety.mjs, tests/gallery-podium-framing.mjs,
  tests/gallery-podium-editor.mjs, tests/gallery-podium-framing-browser.mjs.
- Documentation: AGENTS.md, docs/active-work.md, docs/decision-log.md,
  docs/gallery-publishing-workflow.md, docs/gallery-podium-framing.md,
  docs/testing-and-release-protocol.md.

No local blocker remains. The next explicit gate is synchronization/retest,
normal PR/required checks and Netlify preview, followed by approved owner merge
and normal Pages deployment for this static UI change, preserving Family 1 /
Everyone 0. No Worker deployment, migration, new photo or Gallery workflow is
needed. Baseline PR #138 publication is already complete: do not replay it.
See docs/gallery-podium-framing.md for owner editing and the framing contract.

## Updater recovery for a changing main — 20 October 2026

John requested a permanent updater path for main advancing during a routine
data review, while retaining MERGE approval. Work is isolated on
`codex/updater-main-refresh`, including the prior local PR #139 release note.
John subsequently explicitly approved pushing this branch, opening a standard
Netlify-preview PR and merging after its release gates pass. Private workbook
access and a live recovery experiment remain outside this release.

The new `scripts/data-update-refresh.mjs` previews and journals a disjoint
forward integration, preserves the exact original CSVs/catalogue, runs the full
local suite, validates the original and refreshed release paths, and performs
only a normal push to the same already published PR. Journal recovery verifies
Git parents and tree, tests before push, and exact remote readback. It retains
the original head until testing and publication succeed. A persistent marker
requires fresh GitHub checks and a new review stop, including after failed CI
or a restart with an earlier `--approve-merge` flag. MERGE still uses the
existing independent protection/review/exact-head policy and live verifier.

Main movement is checked before waiting for CI, before/after human review and
after a final-policy failure. Local edits, conflicting/overlapping changes,
rewritten history, moved heads and data, suppression, dependency, export or
updater-contract changes fail closed. Saved-state writes now use a temporary
file and atomic replacement. Existing ordinary saved updates remain supported.

The complete 77-group suite passed, including 44 recovery cases in that run,
both-mode desktop/mobile browser screenshots and every required repository,
vendor, CSV, Gallery, export and artifact check. After the final exact-head
screenshot-evidence guard was added, the complete final focused suite passed
all 45 recovery/approval cases; the existing updater and 46 merge-policy cases
also passed on that final code. A read-only check against the completed PR #139
run verified the real GitHub response and artifact shape, without any remote
mutation. This is not a live automatic-refresh experiment.

All 115 rebuilt public files match the pre-change artifact byte-for-byte.
Family and Everyone desktop/mobile screenshots were reviewed; external media
remained blocked. Final source hashes, whitespace and exact nine-path scope
checks pass. Evidence is ignored in `test-artifacts/updater-main-refresh-*`.
The approved release uses the standard preview/PR route: fresh exact-head CI,
successful Netlify preview and both-mode responsive review, then protected
merge and exact-merge Pages/live verification. Those remote gates are pending.

## PR #139 merged and verified live — 20 October 2026

John explicitly approved merging PR #139 and verifying the data update in
both Family and Everyone. The guarded updater rechecked the exact reviewed
head `52f717ea2c6d144261ef0a27f7857f566fcbe0e5`, current main, protections,
required checks and review state, then merged at
`f6e4d3e257b9d071d5afabc9f68948f8a9e20ece` on 20 October at 13:55:26 UTC.

The exact-merge `Deploy to GitHub Pages` run `39434668479` completed
successfully. The production verifier matched the manifest and all 71 listed
CSVs, 72 files total, byte-for-byte against the reviewed data commit. Bundle
`20261019T141943930Z-5659E17F` is live. Real-browser checks confirmed the
correct site name, update value and rendered standings in both
`https://www.aceofrace.com/?site=family` and
`https://www.aceofrace.com/?site=everyone`, including the expected bundle
in the requested CSVs and no opposite-mode data requests. External media and
analytics were blocked during these data/rendering checks; this is not a new
photo-delivery or Gallery-service verification.

Only after production verification, the updater fast-forwarded local main,
removed the exact completed local/remote data branch, and removed only its
recorded staged export, promotion backup and saved update state. The separate
ignored recovery evidence remains in
`test-artifacts/data-refresh-139-recovery-20261020/`, including the original
record, hashes, local/CI validation, merged-state receipt and release/live log.
No private workbook was opened, changed or exported again.

The 76-group local suite, both-mode desktop/mobile screenshot review and
exact-head GitHub check passed before merge. No further release is required
for this data update. This completion note is recorded on the local-only
`codex/data-139-live-handoff` documentation branch; it is not an additional
deployment or an unrequested follow-up PR.

## Approved refresh of data PR #139 — 20 October 2026

John approved bringing the existing PR up to date with current main, rerunning
the complete checks and responsive screenshots, and pushing the refreshed
branch, with a stop before merge. Production release is not approved.

The saved update on `data/refresh-20261019-141940` stopped in phase `checked`
because its original head `976817b8bdf3b611367a87e1393eb0e7a1d7340d` was based
on `fefbc3651c05710b165c39d2f2786a308aa83792`, while main had advanced to
`9777d044dbf3338473a5331647f1392b9d65eb37` through Gallery PR #138. That change
touches only `gallery-data/family.json` and does not overlap the routine update.
The current main is incorporated without conflict. All 72 original CSVs and
the deterministic private Gallery catalogue are preserved byte-for-byte;
the bundle remains `20261019T141943930Z-5659E17F`. The private workbook has
not been opened, changed, or exported again.

The original saved record and file hashes are retained under ignored
`test-artifacts/data-refresh-139-recovery-20261020/`, alongside validation
evidence. The complete `node scripts/run-all-tests.mjs` passed, including
repository/vendor safety, both-mode CSV and Gallery validation, export and
updater regressions, artifact safety, the 115-file public build, and responsive
browser tests. Family and Everyone desktop/mobile screenshots were reviewed;
external media requests were blocked, so this is layout/data proof, not a new
photo-delivery verification. The original tested data-diff fingerprint also
matches exactly after incorporating main.

Only the complete existing data update and this handoff differ from current
main; the inherited Gallery manifest remains exactly main's Git version. Push
the refreshed branch through the existing lightweight data pathway and require
fresh exact-head GitHub checks. Refresh only the saved reviewed-commit identity
and validation evidence after those checks; retain phase `checked`, the existing
export and promotion backup, and the human MERGE gate. Stop with PR #139 open.
## Approved runner-only release and fresh Toronto review — 16 October 2026

John approved synchronization/retest, a scoped runner-fix PR, required checks and
normal owner merge, with public output unchanged and both manifests empty; then
ONE fresh-consent/new-generation review of the retained Toronto photo, stopping
at an unmerged one-file Family candidate. No Worker deployment, purge, photo
publication, migration, credentials or settings change is authorized.

Fresh owner/main/ruleset readback confirms main
`62051e6b6f0035aa8034fc77c6003196608d95a7`, both empty manifests, and unchanged
ruleset 18119142 with strict app-15368 checks, resolved threads and owner-role
Pull-Request-only update bypass; the Gallery App has no bypass.
Branch `codex/gallery-processing-photo-deadline` is based on that main.
The eight local correction paths were carried forward without content loss;
all older operational notes and ignored proofs remain protected by the
recoverable local snapshot/stash recorded under ignored `test-artifacts/`.
Only this section plus the unchanged main document will be staged for the
active-work handoff, leaving unrelated uncommitted historical notes intact.

The two production paths are `scripts/gallery-media/archive-service-client.mjs`
and `scripts/run-gallery-archive-job.mjs`. The three test paths are
`tests/gallery-archive-service-timeout.mjs`,
`tests/gallery-protected-archive-lifecycle.mjs` and
`tests/helpers/private-gallery-job-fixture.mjs`; documentation is this file,
`docs/gallery-private-tagging-plan.md` and `docs/testing-and-release-protocol.md`.
No public or publishing-control path may change. The unchanged classifier
requires the STANDARD preview pathway for the two runner paths: no skip marker
or allowlist relaxation. The response-budget change remains photo-PUT-only,
bounded at 30 seconds with complete validation/no retries; other normal requests
keep 10 seconds. It is not a confirmed diagnosis of the older live failure.

At 16:39:10 UTC, the synchronized `node scripts/run-all-tests.mjs` passed all
76 groups, exit 0, including local D1 guards and both-mode responsive browser
smoke coverage. The 115 built public files and three saved historical cleanup
proofs are unchanged; both manifests remain empty. A separate canonical-LF
build at 16:30:34 and live readback at 16:33:10 verify all 115 bytes against
exact main, both exported-data modes and four empty-Gallery desktop/mobile views.
Independent source/test review found no additional issue. The 16:29:59 SELECT-only
storage readback and local deep comparison preserve every earlier protected row:
both old attempts are closed, cleanup complete, active claims zero, original,
tags and consent retained, with no original deletion or purge. The transient
earlier read failure was not evidence of expired authentication.

The approved runner PR/release is next; no push/PR/merge or fresh media job has
occurred at this validation checkpoint. Raw logs, private IDs and ignored
proofs stay out of Git and public PR messages.
After code release and exact Pages/live verification, record fresh owner consent
for the SAME retained original, without upload, retagging, reopening old attempts
or replaying completed cleanup. Restore only into a new unmerged one-file PR.
Main/live must remain empty at that stopping point.

## Approved review-reconciliation repository release — 14 October 2026

John's "Ok. Proceed" approves synchronization/retest, a NEW corrective PR,
required checks and owner merge. Normal Pages is authorized ONLY with
byte-identical public output and Family 1 / Everyone 0. No Worker deployment,
migration, credential/settings change, protected Gallery workflow dispatch,
live hiding/removal retry, real-media use, purge or new Gallery publication
is included.

Fresh fetch and owner readback confirmed current main
`383930f80a0eec93dfdcf84acefd6d1e3c93b5a9`. Its tree is identical to the
previously tested local replacement tree. The prepared correction and prior
notes are preserved on `codex/gallery-review-reconciliation`, based on that
exact current main. Ruleset 18119142 remains active with the owner's PR-only
path, merge-only method, strict `Test static site` / integration 15368 check,
resolved-thread requirement and Gallery App excluded from bypass.
An initial unauthenticated CLI response was a restricted-context limitation:
owner authentication passed in the approved context, without login or settings
changes.

The fresh combined `pnpm test` run PASSED all 76 groups at 13:47 UTC, including
the exact local D1 engine, 90 adversarial review refusals, both modes and responsive
browser screenshots. No test, timeout, chart, published file or dependency was
changed to obtain it. The earlier failed chart run remains preserved in the
local preparation record; this new synchronized full run satisfies the release
gate. Exact complete output is ignored in
`test-artifacts/gallery-review-reconciliation-release-full.log`.

At 13:38:54 UTC a fresh read-only baseline check matched all 115 LIVE static
files to the canonical current-main artifact and verified both rendered modes
plus desktop/mobile Gallery views: Family 1 / Everyone 0. External photo and
analytics requests were blocked; no real-photo bytes were fetched or processed.
This is static-site proof, not public-media absence or lifecycle finalization.

Release scope is exactly the nine correction paths listed below. The PR's
active-work addition contains only this approval/handoff and the local correction
record; earlier unrelated uncommitted operational notes remain intact locally
and in the outer handoff, rather than being added to this PR. Generated evidence,
logs, source archives and screenshots remain ignored.

Use the ordinary full-preview route: the unchanged classifier does not classify
the private runner path as eligible for a preview skip. Before owner merge,
require the fresh full local result, exact-head required CI, Netlify preview and
both-mode review, exact nine-file diff, unchanged public artifact and stable
current main/head. Do not use an admin bypass or change protection. After merge,
verify the exact normal Pages run, published artifact and all 115 live files.
No separate Gallery workflow is dispatched by this release.

The next SEPARATE approval is any protected live reconciliation/hiding/removal
operation. Preserve the existing real photo, consent, tags, immutable review
history, completed cleanup and still-current host evidence. Do not replay the
completed publication, manufacture terminal proof, reupload media or infer purge
eligibility. This Node-client correction needs no Worker deployment or migration.


## Local review-reconciliation correction — 14 October 2026

John approved preparing/testing the LOCAL-ONLY compatibility correction. No
remote read/change, push, PR mutation, migration, deployment, live hiding/removal
retry, real-media read/upload, purge or further publication is included or
performed. The published photo and all private evidence remain untouched.
The implementation uses the existing isolated `test-artifacts/gallery-0016-repair`
checkout at local replacement tree `e4f67bf00f87bf9a5bfe3eae553e501d97bb1571`.
Unrelated outer changes and previous operational notes are preserved.

The new generated GitHub fixture reproduces the exact prior failure,
`Merged bytes differ from reviewed manifest.`: GitHub records the final
owner replacement as the original PR's indirect merge, not its unchanged head
or preserved intermediate merge. The correction keeps the existing full-document
path and adds only a bounded ADDITION exception: unchanged original branch/base/
one-file candidate proof; exact approved photo; ordered subset containing only
old-context removals; reviewed-head-to-actual-merge and actual-merge-to-stable-main
ancestry; no cross-area ID/URL reuse; final unchanged branch readback.
Added/edited/reordered items, altered/private fields, missing photo, detached or
uncertain merges and ref races fail closed. REMOVAL reviews still demand the
entire exact reviewed manifest. Original candidate/hash/head/consent/tag evidence
is not rewritten. Terminal review proof is not host or manifest absence.

Focused passing commands:

- `node tests/gallery-review-reconciliation.mjs` (both areas, 90 adversarial refusals);
- `node tests/gallery-github-review-client.mjs` (includes the new group);
- `node tests/gallery-private-owner-workflow.mjs`;
- `node tests/gallery-protected-archive-lifecycle.mjs`;
- `node tests/gallery-private-photo-lifecycle.mjs`;
- `node tests/gallery-private-retention.mjs`.

The owner/session/CSRF and split-purpose HTTP/SQL fixtures now model the actual
indirect replacement, acknowledge publication separately, record its actual
terminal merge with the ORIGINAL review hash/head, propose an unmerged one-file
removal, then reuse completed byte/current-host proof after an explicit
fixture-only owner removal. Exact generated original bytes/provider identity,
intake/original receipts, complete tags, consent and review records survive
reversible removal. Existing uncertainty, fresh-consent restoration, permanent
URL retirement, suppression/exclusion and publication/purge fences are retained.
All processing/storage/host/purge test operations use generated local fixtures,
not the real pilot or a remote provider.

The complete `pnpm test` run executed all 76 groups: the first 75 passed, but
the final browser group stopped on five Family/desktop progression-chart sizing
assertions at 768px/1920px. These public chart/runtime/test files are unchanged.
The identical browser suite then PASSED on an independent rerun, including both
modes and desktop/mobile screenshots, without code/test/timing changes. Every
local group now has passing evidence, but the first combined full run remains
FAILED and is preserved; no combined full-suite pass is claimed. A fresh green
combined suite after synchronization is REQUIRED before release. The browser
failure was not reproduced; its underlying cause is not established here.

At 12:56:52 UTC a FRESH modified-source LF build matched all 115 canonical public
files byte-for-byte. Public source Git blobs and all publication controls are
unchanged: Family 1 / Everyone 0, all 72 CSVs, suppression, runtime, vendor and
CNAME. Cached original public-candidate metadata/hash also match the unchanged
one-photo replacement. This is LOCAL output proof against the previously verified
replacement release `383930f80a0eec93dfdcf84acefd6d1e3c93b5a9`, NOT a new live
read or synchronization with today's remote main.

Exact implementation-checkout files changed for this correction:

- `scripts/gallery-media/github-review-client.mjs`;
- `tests/gallery-review-reconciliation.mjs` (new);
- `tests/gallery-github-review-client.mjs`;
- `tests/gallery-private-owner-workflow.mjs`;
- `tests/helpers/private-gallery-lifecycle-fixtures.mjs`;
- `docs/decision-log.md`;
- `docs/gallery-private-tagging-plan.md`;
- `docs/testing-and-release-protocol.md`;
- `docs/active-work.md`.

Only this handoff is additionally prepended to the outer `docs/active-work.md`.
Generated logs, fictional fixture evidence, fresh canonical source/build and
public-output proof remain ignored under `test-artifacts/gallery-review-reconciliation-*`.
Wrangler 4.126.0 was confirmed with ignored local configuration after its optional
default log-path write was denied; no broader permissions/settings were changed.

Next explicit approval gate: synchronize with current main, retest, release the
correction through a NEW corrective PR, required checks and owner merge. Release
must first satisfy the fresh green combined-suite requirement above. Any normal
Pages deployment must retain byte-identical public output and Family 1 /
Everyone 0. This is a Node review-client change, with NO Worker deployment,
migration or credential/configuration change required or included. A live
reconciliation/hiding/removal operation remains a SEPARATE approval and must
preserve completed cleanup and still-current host evidence. Do not replay the
completed publication run, reupload the photo, rewrite consent or infer purge
eligibility. The live terminal checkpoint remains unchanged until separately
approved application/verification.

## Approved timeout-correction repository release — 13 October 2026

John explicitly approved synchronization/retest, push, PR creation and merge
after required checks. Normal Pages is authorized ONLY with byte-identical
public output and Family 1 / Everyone 0. No Worker deployment, migration,
credential/settings change, protected Gallery workflow dispatch, live retry,
real media, purge or new Gallery publication is included.

Fresh main fetch and readback confirmed
`4b8e6f4530b4def0f4de18380ab36ec1caa10abc`, unchanged from the complete
76-group local pass recorded below. The release branch is
`codex/gallery-promotion-timeout`. Its only implementation changes are the
promotion-only 30-second adapter and protected Actions wiring; the existing
transport checks and all Worker/SQL/media contracts are unchanged.

Fresh release checks cover the timeout regression, both-area protected lifecycle
and owner/workflow recovery, repository/vendor/CSV/Gallery/catalogue validation,
preview artifact safety and canonical public-file comparison. Required GitHub
checks must pass on the exact proposed commit before merge. The standard
PR/Netlify pathway is used: these service-client scripts are not classified by
the existing no-visual skip gate, and that gate is not weakened for this release.

Only the eight timeout implementation/test/documentation paths listed below
are staged. Earlier uncommitted activation/reconciliation operational notes and
unrelated outer work remain local and preserved, not added to this timeout PR.
The working handoff retains them. The source remains photo-only; no previously
closed attempt is reopened and no completed cleanup is replayed.

This release alone cannot prove live restoration. After release verification,
a fresh consent/new-generation synthetic review from the retained original still
requires separate approval and must stop at an unmerged one-file candidate PR.

## Completed local-only promotion-request timeout correction — 13 October 2026

John approved preparing/testing the client correction only: no remote changes,
deployment or live retry. Work is confined to the existing implementation
checkout `test-artifacts/gallery-0016-repair`; unrelated outer edits are preserved.
Its source baseline is locally cached main
`4b8e6f4530b4def0f4de18380ab36ec1caa10abc`. No remote fetch/synchronization,
commit, push, PR mutation, dispatch, merge or publication has occurred.

The protected Actions driver now selects a small purpose-specific adapter around
the UNCHANGED fixed-origin transport. ONLY promotion's `promote` RPC gets its
existing permitted 30,000-ms total option. Other promotion operations and all
processing/verifier/owner-job/finalizer defaults remain 10,000 ms. The transport's
30-second maximum, one header-and-body budget, complete bounded read, origin,
redirect, cache, content-type/UTF-8/JSON validation, input/credential checks and
abort-on-completion/failure are unchanged. There is no automatic retry or
timeout/environment/workflow input. Worker code/bindings, SQL guards, consent,
private tags, catalogue, writer fences, App checks, host proof and publication/
purge serialization are untouched. This client-only correction needs no Worker
deployment or migration.

Focused `gallery-archive-service-timeout`, `gallery-protected-archive-lifecycle`
and `gallery-private-owner-workflow` checks passed. The regression reproduces the
old 11-second reply rejection and corrected acceptance using both simulated clocks
and an actual wall-clock fictional transport (latest measured 10,015-ms rejection
versus 11,015-ms acceptance). It covers acceptance immediately below the 30-second
cap, exact-cap rejection/abort, partial/late complete bodies, every unaffected
10-second operation, wrong origin/redirect/cache/type, invalid UTF-8/JSON,
oversize/error replies and zero automatic retries. Generated-photo fixtures in
both areas prove a late promotion reply leaves the owner claim held, consent and
private original/tags unchanged, and no candidate PR inferred; only normal tier
cleanup plus actual synthetic host/main verification releases the claim. No live
record, photo, credential or endpoint was accessed by these tests.

Validation status: the fresh full 76-group suite PASSED on 13 October (completion
confirmed at 14:38 UTC). It includes repository/vendor/CSV/Gallery/catalogue checks,
actual pinned local D1 through all 28 migrations, preview artifact safety/build
and both-mode desktop/mobile browser checks. Four fresh generated-photo Gallery
desktop/mobile screenshots covering both modes were visually reviewed; protected
owner layouts were also reviewed. External media remained blocked in test browsers.
Git diff whitespace checks and changed-file syntax checks passed. No local blocker
remains for this correction; there is still no live correction/retry evidence.

The first full run and one focused packaging retry hit an unchanged local Wrangler dry-run
process timeout after its success message. A diagnostic-only run and then a
normal UNINSTRUMENTED focused rerun passed without changing source, tool version,
limits or assertions; the fresh full run passed that packaging check and all
remaining groups.
The initial all-fixture simulated clock stalled native Blob/decoder scheduling;
the test clock was narrowed to the promotion RPC and restored before safety
cleanup. No production guard or validation was relaxed.

Canonical public artifact proof at 14:16:21 UTC built exactly 115 files, each
byte-identical to the cached baseline; inventory SHA-256
`e663141813c1398eebd43cfa33074c932df5f550fd6145111edb502922b8304c`.
Family retains its ONE existing pilot; Everyone remains empty. Only proven
CRLF-only differences were normalized inside a new disposable ignored fixture,
never in tracked runtime files. This is local canonical proof, not a fresh remote
main/Pages verification. Existing public runtime/data/manifests, catalogue,
dependencies and workflows have no diff to cached main.

Exact tracked paths changed in the implementation checkout:

- `scripts/gallery-media/archive-service-client.mjs`
- `scripts/run-gallery-archive-job.mjs`
- `tests/gallery-archive-service-timeout.mjs` (new)
- `tests/gallery-protected-archive-lifecycle.mjs`
- `tests/helpers/private-gallery-job-fixture.mjs`
- `scripts/run-all-tests.mjs`
- `docs/testing-and-release-protocol.md`
- `docs/active-work.md`

The outer `docs/active-work.md` mirrors this handoff. Generated regression/public
receipts, diagnostic helpers, canonical fixture and screenshots remain ignored.
No applied migration, Worker, private workbook, real media or manifest was edited.
Evidence: implementation `test-artifacts/gallery-archive-timeout-regression.json`
and `test-artifacts/gallery-timeout-public-identity.json`.

The next separate gate is synchronization/retest and release through a corrective
PR, required checks and explicit merge,
allowing normal Pages ONLY with unchanged public bytes and preserved Family 1 /
Everyone 0 manifests. No Worker deployment is required. A fresh consent/generation
synthetic restoration from the retained original remains separately approved and
must stop at an unmerged one-file candidate; neither closed earlier attempt may
be reopened or completed cleanup replayed.

## Current release — completed private Gallery lifecycle, 11 October 2026

Following the completed local pass and its explicit repository-release handoff,
John instructed continuation through synchronization/retest, PR checks and merge.
This release includes the coherent private-roster/archive lifecycle branch: 83
changed paths, including forward migrations `0017`–`0028` and the two manual
protected archive workflows. It does not activate those workflows or services.

Fresh fetch confirms main remains `6d2fbccb01a6e8edb566e43e526b650d9d2e6fc4`;
the branch already contains it, so no synchronization changes are needed. The
complete 75-group local pass below remains applicable. All 12 focused release
checks passed: repository/vendor/CSV/Gallery/catalogue, owner workflow, retention,
split services, protected lifecycle, GitHub review client, containment and artifact
safety. Canonical artifact identity was reconfirmed at 23:11:47 UTC with the same
115 files and inventory hash recorded below. Because
workflows change, this uses the standard PR/Netlify preview pathway, not a skip
marker. Merge is conditional on required checks, successful preview and unchanged
public output. Normal Pages may republish only the same 115-file public artifact,
including the existing Family pilot (1 item) and empty Everyone manifest (0).

No Worker deployment, remote migration, credentials/settings/resources change,
Gallery workflow dispatch, real-media use, live purge or photo publication is
included. Live containment/access verification and synthetic activation rehearsal
remain the next separate approval boundary. PR/run/merge evidence will be recorded
after the repository release completes; no remote success is claimed here.

## Completed local continuation — recovery/owner-workflow completion, 11 October 2026

John approved one local-only pass to finish both review-recovery cases, protected
owner/workflow connections and publication/purge coordination, then all checks.
Checkout `test-artifacts/gallery-0016-repair`, branch
`codex/gallery-private-roster-storage`, HEAD `cb453c180c8db6cbdcc8f62d3d2df83502cc81c4`.
Baseline and read-only verified remote main: `6d2fbccb01a6e8edb566e43e526b650d9d2e6fc4`.
Earlier dirty work is preserved. No remote change, real media/workbook/roster,
live purge, merge or publication. Face-framing remains separate.

Local `0027` distinguishes an intent from a one-way admission immediately before
the only PR POST. Checked no-PR evidence can settle only an intent with no admitted
POST/recorded review; an admitted uncertain/delayed POST remains pending until
positive exact PR evidence exists. Historical pre-gate intents are conservatively
classified uncertain on upgrade, without changing consent/review/cleanup evidence.
Addition/removal terminal ledgers are separate from current host and main absence.
All removal intents must be reconciled before restoration/finalization/purge.

Local `0028` connects owner/session/CSRF/inherited-area job requests, strict-purpose
Access service controllers and main-only protected Actions entry points. Only a
generated job ID is an input; action/asset/attempt/purge proof come from the private
owner record. The browser does not dispatch GitHub or carry service credentials.
Existing `gallery-processing` / `gallery-finalization` environments stay separate;
credentials never move between jobs. Mandatory origin/version/epoch/witness and
separate bucket capability checks remain. No new binding/resource/configuration.

A non-expiring global D1 claim and shared non-cancelling Actions concurrency
serialize supported archive jobs. Publication preparation cannot merge and holds
its claim until a separate owner merge is observed or revocation is terminally
reconciled. Purge needs a distinct owner-confirmed proof/key and its active claim.
Failure never expires unknown authority: rerun the SAME Actions run. Atomic purge
retires its own job; only immutable hashes survive for no-I/O completion replay.
Shared private people and unrelated archives/jobs survive. Hide never grants purge.

GitHub/D1 still have no shared transaction; this coordinates the supported owner
path, not arbitrary out-of-band owner merges/settings changes. Separately approved
live activation must verify the App restriction, owner-only environments and use
of that publication path. No automatic merge/settings capability is introduced.

Validation complete at 23:03:10 UTC on 11 October 2026. The final complete
`node scripts/run-all-tests.mjs` run passed all **75 groups**, exit **0**,
including actual pinned local D1 migration/trigger compilation and owner-job
INSERT/claim execution, strict HTTP/service boundaries, both inherited areas,
full CSV/Gallery/vendor/repository/artifact checks and both public browser modes.
Durable ignored evidence:
`test-artifacts/local-completion-2026-10-11T22-46-20-691Z.log` and matching `.json`.
The log has exactly 75 group headings and `All checks passed.` Focused owner,
recovery, retention and responsive browser checks, plus the remaining 24-group
focused run, are supplementary evidence, not substitutes for that full receipt.

At 22:53:46 UTC, the disposable canonical public artifact proved all 115 files
byte-identical to main `6d2fbcc`, preserving the existing one Family pilot and
zero Everyone items. Remote main was reconfirmed read-only at 23:00 UTC.
Inventory SHA-256: `e663141813c1398eebd43cfa33074c932df5f550fd6145111edb502922b8304c`.
Receipt: ignored `test-artifacts/local-completion-public-identity.json`.
All four protected-library desktop/mobile screenshots were visually inspected;
public Gallery desktop/mobile layouts were also inspected. Public browser tests
block off-origin media: this proves layout/behaviour, NOT live media delivery.

Initial failures were corrected without weakening production checks: the
synthetic Wrangler adapter now literalizes optional SQL NULLs; D1's long-wildcard
limit is avoided with a literal fixed GitHub prefix and positive digits-only
suffix; the old client export allowlist now names the three gated archive methods.
Missing-admission/replay, malformed run-reference and direct SQL completion
regressions pass. Earlier failed-run logs remain ignored evidence. No further
local implementation blocker is indicated by these tests; live activation and
proof remain separate. `git diff --check` passes; no real media/workbook, remote
mutation, deployment, live purge or publication occurred.

Exact files changed by this continuation (earlier dirty paths preserved):

- `.github/workflows/gallery-archive-job.yml`
- `.github/workflows/gallery-archive-purge.yml`
- `gallery-admin/migrations/0027_private_gallery_review_recovery.sql`
- `gallery-admin/migrations/0028_private_gallery_owner_jobs.sql`
- `gallery-admin/src/admin-worker.js`
- `gallery-admin/src/private-gallery-assets.js`
- `gallery-admin/src/private-gallery-owner-service.js`
- `gallery-admin/src/private-gallery-job-service.js`
- `gallery-admin/src/private-gallery-job-request.js`
- `gallery-admin/src/private-gallery-service-authority.js`
- `gallery-admin/src/private-gallery-service-request.js`
- `gallery-admin/src/private-gallery-promotion-adapter.js`
- `gallery-admin/src/private-gallery-finalizer-adapter.js`
- `gallery-admin/src/private-gallery-photo-lifecycle.js`
- `gallery-admin/src/private-gallery-retention-service.js`
- `scripts/gallery-media/github-review-client.mjs`
- `scripts/gallery-media/archive-service-client.mjs`
- `scripts/gallery-media/private-photo-lifecycle.mjs`
- `scripts/gallery-media/protected-archive-lifecycle.mjs`
- `scripts/gallery-media/protected-archive-job.mjs`
- `scripts/run-gallery-archive-job.mjs`
- `scripts/run-all-tests.mjs`
- `tests/gallery-private-owner-workflow.mjs`
- `tests/gallery-private-retention.mjs`
- `tests/gallery-private-photo-lifecycle.mjs`
- `tests/gallery-private-library-browser.mjs`
- `tests/gallery-d1-expression-depth.mjs`
- `tests/gallery-github-review-client.mjs`
- `tests/helpers/private-gallery-job-fixture.mjs`
- `tests/helpers/private-gallery-lifecycle-fixtures.mjs`
- `tests/helpers/private-gallery-service-fixture.mjs`
- `docs/active-work.md`
- `docs/decision-log.md`
- `docs/gallery-private-tagging-plan.md`
- `docs/testing-and-release-protocol.md`

The outer checkout's `docs/active-work.md` is the additional navigation handoff.
Generated fixtures, types, logs/reports and screenshots stay ignored. Next gate
after successful local validation: synchronization/retest and release through a
PR/required checks. Live migrations/configuration/deployment/containment proof and
one synthetic rehearsal remain separately approved; no live media/purge/publication.

## Previous continuation — approved local terminal metadata purge, 10 October 2026

John explicitly approved local-only terminal archive metadata-purge implementation
and synthetic testing, including replacing the exact no-delete guards. Feature
checkout/branch/HEAD remain `test-artifacts/gallery-0016-repair`,
`codex/gallery-private-roster-storage`, `cb453c180c8db6cbdcc8f62d3d2df83502cc81c4`;
main baseline is `6d2fbccb01a6e8edb566e43e526b650d9d2e6fc4`. Earlier dirty work
is preserved. No push, remote PR/settings/credentials/resources, migration,
deployment, live retry/purge, real-media/workbook use, merge or publication.

Forward-only `0026` requires the exact terminal owner deletion/consent-withdrawal
request, original absence and writer closure, every generation's closed writers,
both current storage-tier receipts, current fixed-host/epoch evidence, exact
current-main absence and terminal addition-review evidence. Hide never qualifies.
An unadmitted reservation also needs reconciliation; an archive with zero attempts
has no public generation, not an inferred host-absence receipt. Both current-main
manifests are checked for historical public IDs/URLs. Missing proof fails closed.

One bound SQL INSERT consumes its own ephemeral grant, deletes only that asset's
operational rows and records immutable hash-only audit/identity/key retirement in
the same transaction. Failure rolls everything back. No reusable grant remains.
Shared people/preferences, unrelated archives and legacy draft retention/purge are
untouched. Retired owner reservations/assets/generations/items/keys are rejected
before new byte work. Completed replay checks owner/area/key/proof and needs no
storage, host or GitHub I/O. Original deletion and metadata purge remain distinct.

The DB-only service and fixed-GitHub read wrapper are INTERNAL libraries, not an
HTTP route, CLI, workflow, credential-discovery path or deployed capability.
Two current-main reads reject intervening changes. They cannot provide an atomic
GitHub/D1 lock: future owner-authenticated/CSRF-protected orchestration must also
serialize publication and purge before live operation is considered safe.

Focused synthetic purge and legacy-finalizer tests pass. Full 74-group validation,
actual pinned D1 migration/trigger compilation and public-artifact proof are in
progress; the first full attempt found an old finalizer fixture missing the new
retirement tables. It now applies every later forward migration without removing
production guards; the focused legacy-finalizer test passes again.

Remaining integration blockers: positive no-review terminal reconciliation for
an addition intent interrupted before GitHub creates a review; terminal ledger/
reconciliation for removal reviews (any saved removal intent/review currently blocks
purge, even after main removal); protected Actions/owner orchestration and the
publication/purge serialization boundary. No fabricated terminal proof is used.
Remote containment verification and activation/rehearsal remain separate gates.
Face-framing remains separate.

Exact paths changed by this purge continuation (prior dirty paths preserved):

- `gallery-admin/migrations/0026_private_gallery_terminal_metadata.sql`
- `gallery-admin/src/private-gallery-retention-service.js`
- `gallery-admin/src/private-gallery-retirement.js`
- `gallery-admin/src/private-gallery-asset-service.js`
- `gallery-admin/src/private-gallery-attempt-service.js`
- `gallery-admin/src/private-gallery-photo-lifecycle.js`
- `scripts/gallery-media/protected-archive-purge.mjs`
- `scripts/run-all-tests.mjs`
- `tests/gallery-private-retention.mjs`
- `tests/gallery-d1-expression-depth.mjs`
- `tests/gallery-withdrawal-finalizer-service.mjs`
- `tests/helpers/private-gallery-service-fixture.mjs`
- `docs/active-work.md`
- `docs/gallery-private-tagging-plan.md`
- `docs/decision-log.md`
- `docs/testing-and-release-protocol.md`

Root `docs/active-work.md` is the additional navigation update. Generated synthetic
media, disposable databases, reports, artifact fixtures and screenshots stay ignored.

## Previous continuation — strict split services, purge disabled at that checkpoint, 10 October 2026

John approved preparation/testing of the stricter local-only service design and
remaining retention/containment safeguards. Face-framing stays separate.
Feature checkout: `test-artifacts/gallery-0016-repair`;
branch `codex/gallery-private-roster-storage`. The original owner-intake/removal
edits were preserved. Remote main advanced during this continuation through PR
#128's full 72-file export plus matching catalogue, and was inspected/fetched
read-only. Non-overlapping local synchronization now includes main
`6d2fbccb01a6e8edb566e43e526b650d9d2e6fc4`; local feature HEAD is
`cb453c180c8db6cbdcc8f62d3d2df83502cc81c4`. New private-service edits remain
uncommitted. No main-branch commit, push, remote PR change, remote migration,
Worker/Pages deployment, credentials/settings/resources, real-photo processing,
private workbook/roster use, live purge or publication occurred.

Exact verified Access service identities consume request-local non-serializable
authorities bound to existing owner-approved attempts. No browser impersonation.
Mandatory configured media origin/version and current epoch/witness checks apply
on every service operation, including cleanup. Fixed-purpose adapters preserve
originals/staging processing, staging/approved promotion, DB-only verification
and independently bundled originals/DB finalization. Unknown/combined bindings
fail closed. Full private tags, roster, fresh consent, catalogue, suppression and
pending exclusions are rechecked before byte/review work.

The protected-transport libraries connect actual pinned metadata stripping,
verified derivative readback, prepared-review recovery, the existing narrow
GitHub client and exact one-file unmerged addition/removal reviews. A lost review
reply cleans both tiers independently; completed original cleanup and still-
current host evidence are reused. Hide preserves archive bytes/all private tags.
Allow requires fresh complete-person consent and a new generation; current main
is checked against old IDs/URLs. A review retry cannot silently unpublish an
owner-merged photo. SQL 0025 adds separate tier absence receipts and rejects
manifest completion before current host/terminal-review evidence. R2 absence is
never host absence.

Archive multipart containment requirement fragments cover all three new prefixes;
the local read-only validator rejects missing/disabled/wrong/late abort rules,
overlapping object-changing rules and unknown shapes. No real bucket policy was
read or changed here. These are requirements, not remote containment evidence.

Safety review blocked the proposed irreversible archive metadata-purge migration
and service: the general safeguards approval did not specifically authorise
replacing existing no-delete guards. That patch was not applied; no proposed 0026
migration or retention-purge service exists. No workaround was used. Original
deletion is not metadata purge; legacy retention and permanent v1 retirement
remain unchanged. The next explicit gate is specifically local-only approval to
design, implement and test terminal archive metadata purge (dry-run, atomic
rollback, exact current host/main proof, minimal hash-only audit and no Hide
eligibility). No remote application, deployment or purge would be included.
After this prerequisite, Actions workflow wiring and a separately approved
activation/rehearsal are still needed; these runners have no CLI, dispatch,
credential discovery, automatic merge or publication. Owner UI consent saving
and Hide controls remain honest about that boundary.

One recovery edge remains deliberately pending: if an addition intent was saved
but GitHub never created a review, removal cannot fabricate opened/closed review
evidence. Wiring positive no-review terminal reconciliation into the archive SQL
guards is still required before the workflow is owner-operable. Existing tests
prove lost replies after a real synthetic review, not completion of that earlier
pre-review interruption. Cleanup may complete independently; metadata completion
must continue to fail closed for this case.

Focused split-service, protected HTTP/GitHub review/removal/restoration,
containment and legacy Worker/configuration checks pass locally. The final full
`node scripts/run-all-tests.mjs` run passed all 73 groups with exit 0 on the
synchronized baseline. This includes repository safety (357 tracked/intent files),
vendor, both-area CSV/Gallery, actual pinned local D1 migration/depth parity,
local storage/cleanup, legacy consent/withdrawal/retention/purge, narrow fake
GitHub review boundaries, updater/export regressions, artifact safety/build and
both-mode desktop/mobile browser checks. Earlier full attempts exposed bundle composition and
an isolated fixture's missing media-policy dependency; fixed-purpose imports,
an unused-constant pure annotation and complete fixture copying resolved those
without dropping any real capability/denial assertions. The finalizer bundle
assertion distinguishes the origin scalar from the approved bucket and additionally
forbids the private-staging alias.

The suite generated 67 ignored screenshots. Representative current private
Family desktop and Everyone mobile layouts and public Family mobile layouts were
visually inspected. Public browser smoke tests deliberately block off-origin
requests: these screenshots prove local rendering/layout, not live media delivery.
No live workflow or GitHub review was exercised; service/review integration uses
generated photos and synthetic authenticated HTTP/GitHub transports only.

Current-main artifact proof passed: all 115 public files byte-identical to
`6d2fbcc`, one existing Family pilot and empty Everyone preserved. Source public
files were first compared against that commit; 105 CRLF-only conversions were
confined to ignored disposable `test-artifacts/tag-public-proof-2uMJCz`.
No tracked public runtime/data/manifest changes beyond the whole main synchronization.
This is local output proof, not live-host proof.

Exact feature paths edited in this stricter-service continuation (31);
earlier dirty owner-intake/removal paths listed below remain preserved:

- `docs/active-work.md`
- `docs/decision-log.md`
- `docs/gallery-private-tagging-plan.md`
- `docs/testing-and-release-protocol.md`
- `gallery-admin/archive-media-lifecycle.required.json`
- `gallery-admin/migrations/0025_private_gallery_split_cleanup.sql`
- `gallery-admin/src/media-delivery-contract.js`
- `gallery-admin/src/private-archive-service.js`
- `gallery-admin/src/private-gallery-finalizer-adapter.js`
- `gallery-admin/src/private-gallery-photo-lifecycle.js`
- `gallery-admin/src/private-gallery-processing-adapter.js`
- `gallery-admin/src/private-gallery-promotion-adapter.js`
- `gallery-admin/src/private-gallery-service-adapter.js`
- `gallery-admin/src/private-gallery-service-authority.js`
- `gallery-admin/src/private-gallery-service-request.js`
- `gallery-admin/src/private-gallery-verifier-adapter.js`
- `gallery-admin/src/processing-worker.js`
- `gallery-admin/src/promotion-worker.js`
- `gallery-admin/src/public-host-verifier-worker.js`
- `gallery-admin/src/withdrawal-finalizer-worker.js`
- `scripts/gallery-media/archive-containment.mjs`
- `scripts/gallery-media/archive-service-client.mjs`
- `scripts/gallery-media/protected-archive-lifecycle.mjs`
- `scripts/run-all-tests.mjs`
- `tests/gallery-archive-containment.mjs`
- `tests/gallery-d1-expression-depth.mjs`
- `tests/gallery-phase-d-processing-configs.mjs`
- `tests/gallery-private-service-adapter.mjs`
- `tests/gallery-protected-archive-lifecycle.mjs`
- `tests/gallery-withdrawal-finalizer-worker.mjs`
- `tests/helpers/private-gallery-service-fixture.mjs`

The root `docs/active-work.md` is the additional navigation edit. The existing
ignored artifact-verifier script was updated to pin current main; generated
types, fixtures, reports, dry-run bundles and screenshots remain out of Git.

## Prior continuation — owner intake and removal review, 10 October 2026

John approved a local-only integration/retest continuation. Face-framing remains
separate. Active checkout is `test-artifacts/gallery-0016-repair`, branch
`codex/gallery-private-roster-storage`. Previous tested work was preserved in local
feature checkpoint `80567fe99d9fb7e00ebeb18872eb0845f3e85b6b`, then this actual
feature branch was synchronized nonconflictingly with current main
`18b01c35a02d0cca40300feea56536d739c224bc` (PR #127 whole data/catalogue refresh).
Local HEAD is `0f3d25b4f444552ea0651cc34732948492f055fc`; this turn's new edits
are uncommitted. Main was not edited or merged into remotely. Root prototype work
is preserved. No push, remote PR mutation, migration/deployment, credentials,
real identities/media/workbook, purge, publication or face-framing is included.

Local protected owner intake/status/original/fresh-consent/terminal-deletion
routes now use the existing verified owner, signed inherited-area session,
same-origin and CSRF boundary before dispatch. Automation cannot use them. A
bounded body reader enforces exact content type, size/length, total deadline and
bounded cancellation. Original filenames, provider identities and storage keys
are not returned or published. The local private-library UI collects separate
private-retention and fresh public-use permission, explicit Yes/No minor answers,
guardian confirmation and server-catalogue race selection. Exact uncertain-reply
retry recovers the saved intake/receipt or consent reservation, not another upload.
Confirmed forms reset. Saving consent does NOT process, review or publish; Hide
on this page still reports preference-only, not completed public removal.

Forward local `0024` records immutable exact-removal review intent/receipts after
closed-generation cleanup and current-epoch host proof. A separate removal client
uses the existing fixed-repository/main/candidate-only GitHub API boundary. It
removes exactly the historical item from one inherited manifest, rejects collateral
and cross-area URL reuse, preserves other items and has no merge capability.
The explicit internal runner can stop at a fake unmerged removal review; cleanup
does not automatically request it. Current-main removal and fresh restoration
remain independently checked. Local generated fixtures test both areas only.

Security review rejected the proposed service-authority adapter because its
service authority path and conditional media-origin/version checks could weaken
fail-closed validation. That patch was NOT applied: the proposed file is absent,
and `private-gallery-photo-lifecycle.js` has no diff from the synchronized HEAD.
Mandatory configured origin/version checks and its browser-owner boundary remain
unchanged. Do not bypass the rejection or impersonate a browser owner. Protected
service/workflow orchestration remains unfinished. Archive metadata retention/
purge and prefix-specific multipart containment also remain incomplete; original
deletion is not metadata purge, and old draft retention/purge is unchanged.

Validation: final owner-intake and both-area desktop/mobile private-browser focused
checks pass, as do lifecycle/removal, existing GitHub-client, syntax and diff checks.
The complete 70-group run passed, exit 0: repository safety (341 tracked/intent
paths), five vendor files, the whole 72-file CSV bundle, both Gallery manifests/
current catalogue, legacy/new processing/review/withdrawal/purge/host proof,
actual local D1/R2, updater, artifact contracts/build and both-mode responsive
public browsers. Actual local D1 applies and compiles `0024`, and actual local
R2/lifecycle checks pass. The final minor-answer/status-label UI changes occurred
after the full run's private-browser group; the final private-browser and owner-
intake focused reruns passed, exit 0, on those exact changes. No other functional
code changed afterward. All 67 screenshots are available; four final private-library
screenshots and representative public/synthetic views were inspected. A temporary browser rerun waited for an obsolete
status label after its text changed; the expectation was corrected and rerun,
without relaxing consent or security assertions.
Final repository safety, syntax and diff checks pass. Read-only remote main
verification after the full run still names `18b01c3`; local HEAD is unchanged.

The ignored current-main artifact verifier passed: all 115 built files are
byte-identical to `18b01c3`, Family's existing one-photo pilot is preserved and
Everyone remains empty. Source public files first matched that same main commit;
105 CRLF-only conversions were confined to the disposable copy
`test-artifacts/tag-public-proof-92OTgr`. No tracked public runtime/data/manifest
edits were made by this integration. Generated artifacts/screenshots stay ignored.
This is local output proof, NOT live-host or complete workflow proof.

Exact feature paths edited in this continuation (16):

- `gallery-admin/migrations/0024_private_gallery_removal_reviews.sql`
- `gallery-admin/src/admin-worker.js`
- `gallery-admin/src/private-gallery-assets.js`
- `gallery-admin/src/private-gallery-owner-service.js`
- `scripts/gallery-media/github-review-client.mjs`
- `scripts/gallery-media/private-photo-lifecycle.mjs`
- `scripts/run-all-tests.mjs`
- `tests/gallery-d1-expression-depth.mjs`
- `tests/gallery-github-review-client.mjs`
- `tests/gallery-private-library-browser.mjs`
- `tests/gallery-private-owner-intake.mjs`
- `tests/gallery-private-photo-lifecycle.mjs`
- `docs/gallery-private-tagging-plan.md`
- `docs/testing-and-release-protocol.md`
- `docs/decision-log.md`
- `docs/active-work.md`

The root `docs/active-work.md` is the sole additional navigation edit (17 source
paths total). The ignored verifier adaptation and generated evidence are excluded.

Next explicit gate is local-only approval of a stricter service authority design:
verified service identity may consume only an exact existing owner-approved attempt,
with mandatory configured fixed origin/version checks and separate processing,
promotion and verification capabilities. Wrong/missing configuration and cross-
attempt use must fail before I/O. Include completion of archive metadata retention/
purge and containment safeguards and focused/full retesting; no remote activation,
push, PR, deployment, real media, merge or publication. This partial slice is NOT
release-ready, and the next gate is not a request to deploy it.

## Earlier checkpoint — internal archive processing/review and hide/restore, 10 October 2026

Historical snapshot below; current branch synchronization and remaining gates are
recorded above. Its older HEAD/baseline and no-commit status are not current.

John approved connecting checked retained-photo reservations to processing and
review, plus local photo hiding/restoration and public-host verification.
Face-framing remains separate. Active checkout is
`test-artifacts/gallery-0016-repair`, branch `codex/gallery-private-roster-storage`,
HEAD `87d11f9`; previous 0021/0022 and root prototype changes are preserved.
No commit, push, PR mutation, remote migration/deployment, credentials, real
identity/workbook/photo use, merge or publication is included or performed.

Local forward `0023` and the internal runner now consume a checked `0022`
reservation using the existing pinned photo processor and GitHub review client.
Exact retained original readback precedes real metadata stripping, verified
staging/approved v2 outputs and a public-ID-only one-file candidate. All mutable
consent/tag/visibility/roster/exclusion and delivery-epoch facts are fenced at
durable writes; independent archive ownership and old draft retention are intact.
Both areas are tested with fictitious people and generated JPEGs only.

Hiding commits the block first, closes affected attempts/writers, removes exact
public copies and proves absence separately through the current fixed media
host's witness/target protocol. Completed evidence survives retry and GitHub
outage. Private original bytes/provider identity and complete tags survive.
Published manifest references remain explicitly pending with a one-file removal
proposal until separately owner-reviewed removal is observed on fixed main.
Allow alone cannot restore: the restoration runner needs fresh explicit consent,
all people eligible, completed prior removal and new opaque URLs; it stops at
an unmerged candidate. Terminal archive deletion remains stronger and cannot
receive a completion receipt while linked public removal is incomplete.

Exact feature paths edited this continuation (14):

- `gallery-admin/migrations/0023_private_gallery_photo_lifecycle.sql`
- `gallery-admin/src/private-gallery-photo-lifecycle.js`
- `gallery-admin/src/public-host-verifier-service.js`
- `scripts/gallery-media/private-photo-lifecycle.mjs`
- `scripts/gallery-media/github-review-client.mjs`
- `scripts/run-all-tests.mjs`
- `tests/gallery-private-photo-lifecycle.mjs`
- `tests/helpers/private-gallery-lifecycle-fixtures.mjs`
- `tests/gallery-d1-expression-depth.mjs`
- `tests/gallery-github-review-client.mjs`
- `docs/gallery-private-tagging-plan.md`
- `docs/testing-and-release-protocol.md`
- `docs/decision-log.md`
- `docs/active-work.md`

Focused generated-photo/SQLite/fake-GitHub and actual local workerd/R2 tests pass,
including recovery, whole-group hiding/restoration, epoch races and hostile public
responses. The first full run exposed a real Wrangler SQL-splitting failure in
0023 despite generic SQLite accepting it. Equivalent `iif` predicates replace
CASE inside the new unapplied trigger only; the pinned splitter is now a regression
test. The actual R2 fixture uses the normal 5-second proof deadline; short
deterministic timeout-fault tests remain. No safety check was waived.
The complete source-checkout rerun passed all 69 groups, exit 0: safety (338
tracked/intent paths), five vendor files, complete 72-file CSV bundle, both Gallery
manifests/current catalogue, old/new processing and metadata stripping, review,
withdrawal/purge/host proof, actual local D1/R2, data updater, artifact build and
both-mode responsive browser tests. All 67 source screenshots refreshed on
10 October; four private-library and representative public/synthetic views were
inspected. External media remains blocked; no real photo was fetched. Final
syntax/diff checks pass. The last runner/test-only hardening rechecks every old
generation against current main before new admission and rereads main after a
manifest-receipt write. Both copies' final focused lifecycle reruns passed, exit
0, including actual competing main movement and retired-URL reappearance; no
schema, Worker, workflow or public runtime changed during that final hardening.

Read-only GitHub main moved during validation: PR #127 merged a complete data
refresh to `18b01c35a02d0cca40300feea56536d739c224bc`. Its only changed paths
are the complete 72-file export and matching generated catalogue. This dirty
checkout still carries baseline `a450f3d`; it has NOT been synchronized or
misrepresented as current main. The ignored canonical-input verifier now first
checks source public files against that baseline, then substitutes the whole
current-main public bundle/catalogue only in a disposable integration fixture.
Public-output and complete-suite evidence for that fixture must remain distinct
from this checkout's checks; neither is a live-host verification or release.
The disposable fixture is `test-artifacts/tag-public-proof-Ey9fv1`; all 115
built public files byte-match main `18b01c3`, preserving Family's one-photo pilot
and empty Everyone. Its final lifecycle runner/test byte-match the source copy.
105 verified CRLF-only conversions were confined to the disposable copy. Its
standalone local Git index (338 files) and junction to existing dependencies
were added solely so safety/vendor checks were real, not a zero-file scan or
missing-dependency result. No dependency or lockfile was changed. The fixture's
complete suite also passed all 69 groups, exit 0, including provider D1/R2,
current catalogue/data and both-mode responsive browsers. Its 67 screenshots
were refreshed and representative views inspected. Final lifecycle focused
reruns in both copies passed after the runner/test-only manifest-race hardening;
other checked source remained unchanged. Final artifact byte verification passed
again after the fixture build, and remote main was reread as `18b01c3` after
both full runs; local HEAD remains `87d11f9`. The ignored verifier adaptation and
generated fixture/reports remain outside Git. Root `docs/active-work.md` is the
sole additional navigation-only edit (15 tracked feature/root paths this turn).

Remaining activation prerequisites: protect and connect service/owner
orchestration and uploader controls without combining processing/promotion
bucket capabilities; add the reviewed manifest-removal adapter; complete archive
metadata retention/purge and prefix-specific multipart containment review.
No protected route/workflow/UI is activated by this runner; legacy verifier,
withdrawal/purge and public contracts remain unchanged. Next work is these local
prerequisites and branch synchronization/retest, not a request to deploy this
internal module. Any release/activation and synthetic remote rehearsal will need
its own explicitly bounded approval afterward.

## Current continuation — internal fresh-consent attempt reservation, 10 October 2026

John approved continuing local private Gallery lifecycle work. Face-framing
remains a separate follow-up. Active checkout is still
`test-artifacts/gallery-0016-repair`, branch `codex/gallery-private-roster-storage`,
local HEAD `87d11f9`; the previous uncommitted 0021 slice is preserved. Read-only
GitHub main lookup still names `a450f3dd30658a69a0b4935d51815a4d15d725f0`.
No push, PR mutation, remote migration/deployment, credentials, real identity/
workbook/photo use, merge or publication is authorized or performed.

Forward local `0022` and an internal attempt service save fresh complete-person
public-use/minor/guardian answers against the independently retained photo,
current complete tags/preferences, roster, catalogue/race and original receipt.
They reserve new opaque attempt/item/generation identifiers without making a
legacy processing draft or transferring original ownership. SQL rechecks all
mutable private facts and pending exclusions. Immutable replay fails when stale,
revoked or older than 24 hours. The module stays unrouted; processing and
publication remain explicitly disabled. Old attestations, original bytes and
provider identity are untouched. This is preparation, NOT full archive-to-review
integration or completed hide/restore.

Exact feature paths edited this continuation (9):

- `gallery-admin/migrations/0022_private_gallery_attempt_reservations.sql`
- `gallery-admin/src/private-gallery-attempt-service.js`
- `tests/gallery-private-attempts.mjs`
- `tests/gallery-d1-expression-depth.mjs`
- `scripts/run-all-tests.mjs`
- `docs/gallery-private-tagging-plan.md`
- `docs/testing-and-release-protocol.md`
- `docs/decision-log.md`
- `docs/active-work.md`

Validation complete: focused generated-photo/SQLite checks, new-module/test/
runner syntax and diff checks pass. Independent pinned local D1 parity and the
complete `node scripts/run-all-tests.mjs` run both passed, exit 0. All 68 groups
passed, including safety (333 tracked/intent-to-add files), five pinned vendor
files, the complete 72-file CSV bundle, both Gallery manifests/current catalogue, metadata stripping, normal
photo intake/review, withdrawal/purge/host proof, actual local D1/R2, data-updater
regressions, artifact safety/build and both-mode responsive browser checks.
All 67 screenshots were refreshed on 10 October; the four private-library
desktop/mobile views and representative public/synthetic podium views were
inspected. Browser fixtures block live external media: no real photo was fetched.

The existing ignored canonical-input verifier rebuilt all 115 public files and
proved them byte-identical to main `a450f3d`, preserving the one-photo Family
pilot and empty Everyone. Its fresh disposable output is
`test-artifacts/tag-public-proof-CTS52g/test-artifacts/preview-site`; 105 verified
CRLF-only conversions occurred only in the disposable fixture, not in tracked
public files. Main was independently reread after the full run and remains
`a450f3d`. This is local artifact proof, not a new live verification.

Intermediate synthetic fixture failures were corrected without weakening guards:
the archive used the wrong streaming-digest adapter name; a pending-exclusion
fixture lacked the existing actor/timestamp fields and complete resolution;
and a cloned Buffer compared as Uint8Array. Race hooks now explicitly require
the competing valid write to complete, preventing a malformed fixture from
masquerading as race rejection. The focused suite was rerun before the complete
passing run; no failure was waived. Root `docs/active-work.md` is the sole
additional navigation-only edit (10 paths this continuation); the root prototype
and previous feature work remain preserved. No local commit or remote write was
made by this continuation.

Remaining implementation: admit and process an archive-source attempt with
current consent/visibility fences, integrate v2 promotion/cleanup/host proof and
review, orchestrate whole-photo hide/restore and manifest convergence, and finish
archive metadata retention/purge. Next external approval remains a separately
bounded release/activation gate only after those local acceptance tests pass;
none is requested merely for this reservation. The published pilot is unchanged.

## Current continuation — audited complete-tag correction, 8 October 2026

John approved continuing local private-tagging/visibility work, with podium
face-framing kept as a separate follow-up. No push, PR, remote migration,
deployment, real identity/workbook/media use, merge or publication is included.
Active checkout remains `test-artifacts/gallery-0016-repair`, branch
`codex/gallery-private-roster-storage`. The existing 15 dirty preparation files
were preserved in local checkpoint `b144b6b`; local merge `87d11f9` incorporates
main `a450f3dd30658a69a0b4935d51815a4d15d725f0`, including the newer complete
CSV bundle, derived catalogue and athlete-chart fixes. The documentation-only
conflict was resolved by retaining both histories. Root prototype work was not
overwritten. These are local commits, not a repository release.

Forward local migration `0021` adds append-only complete tag revisions and
atomic ordered associations. The original reservation/tag set, original intake
attestations, writer, photo receipts and original bytes remain unchanged.
Corrections require exact owner/area, tag-version compare-and-set, current
roster revision, explicit complete-tag/private-retention confirmation and fresh
minor/guardian answers. They cannot run during unfinished/uncertain intake or
after terminal removal. Lost responses recover the same committed revision;
an older revision cannot be replayed as current success. New corrected-tag
intake must explicitly name the current tag version, which SQL rechecks at
admission/writer/original receipt; pre-0021 version-one fingerprints and consent
replay are preserved unchanged. Correcting tags is NOT public-use consent.

Asset reads and read-only public-ID projection now use the complete current
tag revision, with the version included in the eligibility digest. Hidden,
suppressed or unresolved excluded people still block the whole photo. Private
names/IDs remain protected. Owner-only `/api/browser/private-assets/{id}/tags`
GET/POST routes retain Access, inherited area-session, CSRF, origin, bounded
JSON and no-store rules. No tag-edit UI or archive byte-intake route is enabled;
normal public-photo intake and all v1 media/withdrawal/purge contracts remain.

Exact feature files changed this continuation (15):

- `gallery-admin/migrations/0021_private_gallery_tag_revisions.sql`
- `gallery-admin/src/private-gallery-tag-service.js`
- `gallery-admin/src/private-gallery-asset-service.js`
- `gallery-admin/src/private-gallery-visibility-service.js`
- `gallery-admin/src/private-archive-service.js`
- `gallery-admin/src/admin-worker.js`
- `scripts/run-all-tests.mjs`
- `tests/gallery-private-tags.mjs`
- `tests/gallery-private-archive.mjs`
- `tests/gallery-d1-expression-depth.mjs`
- `tests/gallery-withdrawal-finalizer-service.mjs`
- `docs/gallery-private-tagging-plan.md`
- `docs/decision-log.md`
- `docs/testing-and-release-protocol.md`
- `docs/active-work.md`

Validation completed: `node scripts/run-all-tests.mjs` passed all 67 groups,
exit 0, including repository safety (330 tracked/intent-to-add files), pinned
vendor/CSV/Gallery/catalogue validation, metadata stripping, normal public
photo intake/review, existing withdrawal/purge/host proof, updater/export
regressions, preview safety/build, actual local D1/R2 and both public browser
modes. 67 responsive screenshots were refreshed on 8 October; all four private
Family/Everyone desktop/mobile views plus representative public championship
views were inspected. Diff and all changed Worker-module syntax checks pass.

Final focused correction/archive checks rechecked the pre-0021 no-write consent
replay and exact retained synthetic bytes after the full run began. The final
truthful blocked-status read (unfinished intake as well as terminal deletion)
was separately rerun through the correction suite and the exact local D1
runtime suite, both exit 0. The first full run found the finalizer isolation
fixture loaded only through 0019; it now applies 0020/0021 without changing
finalizer guards. Intermediate fixtures used an outdated roster generation
for a competing edit and compared SQLite's null-prototype row to a plain
object; those test setups were corrected, not their safety assertions. The
repeated full run passed. No failure was waived or live action retried.

Ignored verifier `test-artifacts/verify-tag-correction-public-artifact.mjs`
built a disposable canonical-input fixture: all 115 public artifact files
byte-match main `a450f3d`, preserving the one-photo Family pilot and empty
Everyone. 105 CRLF-only conversions were required in that fixture; each was
checked against its main blob and no tracked public file was normalized or
edited. This is local artifact evidence, not a new live verification.
Main was independently reread after testing and still names `a450f3d`.
The root checkout's `docs/active-work.md` is the sole additional navigation-only
edit (16 edited files including that handoff); its prototype remains untouched.

Remaining local implementation before an activation proposal: archive metadata
purge/retention boundaries, archive-to-fresh-attempt and fresh public consent,
SQL visibility/consent fences through processing/promotion/review, generation-v2
promotion/retirement/cleanup/fixed-host proof, and resumable hide/restore with
manifest convergence and an unmerged one-file candidate. No old withdrawn draft
may be reopened; R2 absence is never public-host absence. Face-position/zoom
controls remain a separate photo-and-person follow-up, not extra fields or
release scope in this slice. No release/activation approval is requested yet.

## Current continuation — protected people/preferences, 1 October 2026

John approved continuing local private tagging preparation, then explicitly
approved an additive generation-specific photo URL design locally. No push,
PR, merge, migration application, Worker deployment, real roster/workbook/photo
use or publication is authorized. The single-photo Family pilot is already
published on main `0f36915d8d3e5e6d65b3c4c47c836260fd94389b`; this feature is
additional work, not another launch prerequisite.

Active checkout: `test-artifacts/gallery-0016-repair`, branch
`codex/gallery-private-roster-storage`. Existing 22-file preparation was
preserved in local checkpoint `c6e866d`; local merge `87ceaff` incorporates
current main and retains both documentation histories. The root prototype and
review-refresh checkout were not overwritten. Automatic IDs and review refresh
are now inherited released behavior, not new changes in this feature.

This continuation adds forward-only local migration `0020`, explicit owner
creation of private people (not a workbook import/name join), initially hidden
preferences, append-only versioned Hide/Allow preferences, exact SQL revision
and area guards, and a complete-tag public-ID projection/eligibility read.
Public suppression and unresolved exclusions still win. All pictured private
IDs are retained; a non-public person's name/ID is never copied to public tags.
Changing preferences does not attest public consent, perform public removal,
create a draft or publish anything. Owner routes retain Access, area session,
same-origin, CSRF, bounded JSON and no-store responses. `/private-gallery`
offers these preparation controls without a destination selector; eligibility
is refreshed after changes rather than leaving an old allowed message visible.

The separately approved photo-only `media/v2/<opaque-generation-UUID>/<sha256>/`
format has strict builders/parsers and additive media delivery handling. It
keeps source bytes and metadata stripping independent of address uniqueness.
Existing v1 URLs, witness/binding proof and retirement records are unchanged.
This is NOT promotion/cleanup integration: existing SQL/public-upload contracts
still reject v2 promotion, and no processing/review workflow uses v2 yet.

Focused private visibility, roster, asset, archive and generation-key tests
pass. The new browser test drives the real owner handler and SQLite services
with fictional people, both areas, desktop/mobile, literal text rendering,
complete tags and committed-save/lost-response recovery. Playwright's virtual
transport supplies fetch-metadata only for the exact synthetic same origin;
independent route tests still reject missing/cross-site/CSRF/service access.
Four new screenshots are ignored under `test-artifacts/screenshots/`.

Exact feature-checkout files changed in this continuation (15):

- `docs/active-work.md`
- `docs/decision-log.md`
- `docs/gallery-private-tagging-plan.md`
- `docs/testing-and-release-protocol.md`
- `gallery-admin/migrations/0020_private_gallery_visibility.sql`
- `gallery-admin/src/admin-worker.js`
- `gallery-admin/src/media-worker.js`
- `gallery-admin/src/photo-generation-keys.js`
- `gallery-admin/src/private-gallery-assets.js`
- `gallery-admin/src/private-gallery-visibility-service.js`
- `scripts/run-all-tests.mjs`
- `tests/gallery-photo-generation-keys.mjs`
- `tests/gallery-photo-review-bridge.mjs`
- `tests/gallery-private-library-browser.mjs`
- `tests/gallery-private-visibility.mjs`

The root checkout's `docs/active-work.md` is the sole additional edited file
(navigation/handoff only). The earlier private foundations are preserved in the
local checkpoint, not regenerated or remotely applied in this continuation.

Validation completed: all 66 groups in `node scripts/run-all-tests.mjs`
passed, including safety/vendor/CSV/Gallery, pinned photo stripping, original
processing/review/invalidation/finalization/purge contracts, local D1 migration
parity, updater/bundle/artifact safety and both public browser modes. Final
private-screen bulk preference loading and SQL guard tightening were separately
rechecked through seven focused suites; the whole-roster corruption/global-area
unit checks and safety/diff checks were repeated after the final test additions.
63 ignored screenshots exist, including four new private-library views; desktop
and mobile previews were inspected. `git diff --check` and changed Worker
syntax checks pass.

The fresh 115-file public artifact matches current main byte-for-byte, including
one Family pilot and empty Everyone. Main was independently reread as `0f36915`.
105 published source files needed Windows-only CRLF-to-LF normalization to match
the canonical Linux/main artifact; each normalized file was verified against
its main blob before writing. No substantive public input changed. The initial
CRLF-sensitive workflow-input test was corrected by normalizing test input
newlines, without editing the workflow. An earlier in-progress bundle fixture
read straddled that line-ending normalization; the stable focused bundle test
and repeated full run passed. No failure was waived or live run retried.

Remaining local work before an activation proposal: audited tag corrections
and archive retention/purge boundaries; archive-to-fresh-attempt linkage with
fresh complete-person consent; SQL visibility fences throughout processing,
promotion and review; generation-specific storage/promotion/cleanup/host-proof
integration; and resumable hide/restore orchestration stopping at an unmerged
one-file candidate. Existing private archive byte intake remains internal and
unrouted. Do not activate this preparatory UI or treat a preference as completed
removal. R2 absence alone is never public-host absence.

No release/activation approval is requested for this unfinished implementation.
The eventual explicit gate must identify the tested PR, exact forward
migrations/Workers/lifecycle requirements and a synthetic-only rehearsal.

## Current checkpoint — automatic Gallery item IDs, 25 September 2026

Active checkout remains `test-artifacts/gallery-0016-repair`, branch
`codex/gallery-private-roster-storage`, base
`049e482a8c47ca7c689e0e4fc0878c9ceb917554`. John approved the local uploader
change, not push, PR, merge, deployment, remote migration or real-media use.

The manual Gallery item ID field is removed. The browser creates an opaque
Web Crypto `photo-<UUID>` once per new form and sends it through the unchanged
server ID validator/duplicate guard. No names, dates, filenames or tags are
encoded. Failed/uncertain save replies retain the ID; a confirmed matching
receipt blocks duplicate submission. **Start another photo** explicitly resets
the form, consent answers and local file selection before the next ID is made.
Opening an existing draft preserves its ID and resolves a matching uncertain
save through read-only recovery. IDs are page-memory state only: after reload,
check Saved drafts before creating another copy. No draft/API/schema/manifest
migration or storage-key change was added.

Exact files changed in this continuation (6): `gallery-admin/src/admin-assets.js`,
`tests/gallery-admin-browser.mjs`, `docs/gallery-upload-architecture.md`,
`docs/testing-and-release-protocol.md`, `docs/decision-log.md`, and this file.
The cumulative local branch now has 22 changed files. The parent active-work
file is updated only as a navigation note; older prototype edits are preserved.

Validation: focused Family/Everyone desktop/mobile uploader tests passed,
including secure-generator failure (no request), stable uncertain-retry ID,
distinct next-photo ID, reset consent, duplicate-submit guard and recovery of a
committed draft whose usable response was lost. Module syntax and diff checks
passed. An earlier repeat encountered a Playwright visibility/stability timeout
on the pre-existing exclusion button after an unusually long tool delay; an
unchanged rerun passed. No timeout was increased or assertion weakened.
`node scripts/run-all-tests.mjs` passed all 63 groups, exit 0, including data
updater/export regressions, existing Gallery safety/cleanup contracts, local
D1/R2 tests and both modes' desktop/mobile browser smoke. All 59 screenshots
were refreshed; the four revised Family/Everyone uploader desktop/mobile
layouts were visually reviewed with no new issue. The canonical-input fixture
was refreshed with all 22 branch changes: all 115 public artifact files remain
byte-identical to base `049e482a8c47ca7c689e0e4fc0878c9ceb917554`, and both Gallery
manifests remain empty. Repository safety includes 318 files. These are local
checks, not live verification.

No live uploader change, publication or PR #119 action occurred. Next external
gate remains an explicitly scoped release/deployment approval. This UI change
does not activate the incomplete private-archive/Hide-Allow work below.

## Previous checkpoint — internal private archive quarantine/removal, 25 September 2026

Continue in `test-artifacts/gallery-0016-repair`, branch
`codex/gallery-private-roster-storage`, base
`049e482a8c47ca7c689e0e4fc0878c9ceb917554`. This continuation is local only:
no push, PR, merge, remote migration, deployment, credential change, real roster,
workbook or media use. Photo candidate PR #119 remains untouched.

Forward migration `0019` and an internal service now record explicit private
retention permission separately from public-use consent, check bounded JPEG/PNG
bytes against their declared size/hash/signature, and read back the exact stored
object before recording quarantine. Complete private tags remain attached.
Quarantine is NOT successful decoding, metadata stripping or public approval.
The module is deliberately not imported by any Worker route or workflow; the
existing uploader and normal photo-intake checks are unchanged.

Terminal owner-delete/consent-withdrawal requests block admission first. Cleanup
then closes the one durably registered multipart writer before deleting the
exact original and verifying its absence. A delayed upload cannot reopen that
writer. Failed or uncertain closure/absence remains pending; retries preserve
completed evidence. This is private-original removal only, not public-host
verification, metadata purge or a change to old draft retention/withdrawal.
No archive intake may be activated until the remaining lifecycle is complete.

Changed this continuation (10 files):

- `gallery-admin/migrations/0019_private_archive_intake.sql` (new)
- `gallery-admin/src/private-archive-service.js` (new)
- `tests/gallery-private-archive.mjs` (new)
- `tests/gallery-d1-expression-depth.mjs`
- `tests/gallery-withdrawal-finalizer-service.mjs`
- `scripts/run-all-tests.mjs`
- `docs/gallery-private-tagging-plan.md`
- `docs/decision-log.md`
- `docs/testing-and-release-protocol.md`
- `docs/active-work.md`

The cumulative local branch now has 19 changed files. The parent worktree's
active-work file receives a navigation note only; its older prototype is preserved.

Validation in this continuation:

- Focused archive, private-asset, private-roster storage and existing finalizer
  suites passed. Generated JPEG/PNG bytes and fictional people only were used.
- Failure injection covers both upload/deletion race orders, delayed writer
  registration, lost database responses, stale roster revisions, SQL-owned
  expiry, altered replays, oversized/readback-mismatched bytes, ambiguous aborts,
  append-only SQL fences and deletion retries without repeating writer closure.
- The same quarantine/readback/delete path passed with the pinned local R2
  runtime. A closed upload cannot subsequently complete. Actual local D1 tested
  the service intake statement and compiled the new lifecycle statements within
  its expression-depth limit. These are local proofs, not live Cloudflare proof.
- Repository safety includes 318 tracked/intent-to-add files. New service syntax
  and `git diff --check` passed.
- `node scripts/run-all-tests.mjs`: all 63 groups passed, exit 0, including
  existing metadata/consent/withdrawal/purge contracts, D1 parity, updater/export
  regressions, artifact safety and both areas' desktop/mobile browser smoke.
  All 59 screenshots were refreshed. Eight fresh whole-photo Gallery/admin
  screenshots (Family/Everyone, desktop/mobile) were reviewed with no new
  layout problem. No code correction was needed during the full run.
- A disposable canonical-input source fixture containing all 19 changed files
  built 115 public artifact files, each byte-identical to base main above. Both
  Gallery manifests remain empty; no tracked public file changed.
- Initial local R2 test setup used an older constructor shape; the fixture now
  uses the pinned runtime's documented compatibility adapter. No dependency,
  binding, storage resource or credential was changed.

Remaining local work: connect the archive to decoding/metadata-stripped
processing; implement audited tag correction and archive metadata purge; add
stable private-roster import/owner selector; enforce current consent/visibility
through processing, promotion and review; implement whole-photo hiding with
fixed-host AND manifest convergence, then fresh checked re-inclusion. Original
retention permission must never imply public-use permission. Completed old
withdrawal work must not be replayed; R2 absence is not public-host absence.

The next explicit external gate remains a named release/activation proposal
after those paths are tested, listing the exact PR, migrations, Workers and
synthetic rehearsal. Current permission allows continued local preparation;
no new login, credentials or real photograph is needed now.

## Previous checkpoint — private asset/tag reservations, 25 September 2026

Continue in `test-artifacts/gallery-0016-repair`, branch
`codex/gallery-private-roster-storage`, base
`049e482a8c47ca7c689e0e4fc0878c9ceb917554`. No push, PR, merge, deployment,
remote migration, real-roster/workbook access or real-media use is authorized by
this local continuation. Photo candidate PR #119 was not accessed or changed.

The next local slice now reserves independent private assets and complete
ordered person tags. Forward migration `0018` adds the parent/tag tables,
server-key constraints and atomic SQL admission guards. It has no draft
ownership/cascade link and cannot reuse an old draft-owned object key. The
owner-only POST/GET routes retain the existing Access, area-session, same-origin
and CSRF boundary. Missing, unknown, duplicate, wrong-area or stale private
tags fail closed. Concurrent roster edits abort the whole write. A committed
write with a lost response replays the same reservation without duplication.
Stored tags survive removal of public mappings or area membership; reads never
silently filter them. None of that confers current publication eligibility.

All new records remain `awaiting-original`: no photo bytes are accepted or
verified, no uploader UI is switched, no archive media can enter processing,
promotion or a candidate, and no new consent claim exists. SQL temporarily
blocks reservation/tag edits and deletion until audited revision and
archive-specific consent/deletion cleanup are implemented. That preparatory
fence must not be activated for real intake or mistaken for permanent retention.
Old draft consent withdrawal, 30-day retention, purge and receipts are unchanged.

Changed this continuation (12 files):

- `gallery-admin/migrations/0018_private_gallery_asset_reservations.sql` (new)
- `gallery-admin/src/private-gallery-asset-service.js` (new)
- `gallery-admin/src/private-gallery-roster-service.js`
- `gallery-admin/src/admin-worker.js`
- `tests/gallery-private-assets.mjs` (new)
- `tests/gallery-d1-expression-depth.mjs`
- `tests/gallery-withdrawal-finalizer-service.mjs`
- `scripts/run-all-tests.mjs`
- `docs/active-work.md`
- `docs/decision-log.md`
- `docs/gallery-private-tagging-plan.md`
- `docs/testing-and-release-protocol.md`

Together with the prior slice below, the branch has 16 changed files. The parent
worktree's `docs/active-work.md` is also updated only as a navigation/handoff note;
its older code/prototype changes remain preserved.

Validation in this continuation:

- Focused private-asset, private-roster storage and withdrawal-finalizer suites
  passed. Tests use fictional identities only. Failure injection covers an edit
  between roster read and actual SQL insert, partial tag-trigger failure,
  lost response after commit, altered replay, broken association and direct SQL
  replacement attempts. Both areas' signed owner POST/GET routes are exercised.
- The exact new service statements passed in the pinned local D1 runtime,
  including the write-time revision race; the full suite repeated that proof.
- Existing finalizer tests now include a separate private reservation/tag row
  and synthetic sentinel bytes. Old consent-original deletion and parent purge
  still complete; the independent fixture remains untouched. This proves
  cleanup isolation, NOT validated archive photo intake or reversible hiding.
- Repository safety includes all nine new files (315 total); `git diff --check`
  and all three touched Worker-module syntax checks passed.
- `node scripts/run-all-tests.mjs`: all 62 groups passed, exit 0, including
  media/consent/withdrawal/purge contracts, D1 parity, updater/export regressions,
  artifact safety and both areas' desktop/mobile browser smoke. All 59 screenshot
  files were refreshed; eight fresh Gallery/admin screenshots (Family/Everyone,
  desktop/mobile) were reviewed with no new layout problem.
- The canonical-input disposable source fixture was refreshed with all 16
  changes and rebuilt. All 115 public artifact files exactly match base main
  `049e482a8c47ca7c689e0e4fc0878c9ceb917554`; both Gallery manifests remain empty.
  No tracked public file changed. This is local proof, not live verification.
- Initial focused test setup used the wrong historical migration filename and
  expected 415 rather than the existing JSON-reader's 400 for a wrong content
  type. Those test expectations/fixture references were corrected; no request
  validation was relaxed. The subsequent focused and full runs passed.

Remaining local implementation: archive photo intake with hash/metadata checks,
audited tag correction and stronger consent/deletion lifecycle; roster import
with stable private identities; owner selector integration; SQL-owned visibility
and consent checks throughout processing/promotion/review; whole-photo hiding
with fixed-host AND manifest convergence; fresh checked re-inclusion. Completed
old withdrawal work must not be replayed and R2 absence is not host absence.

Next approval gate is external release/activation only after these missing
paths are tested: name the exact PR, migrations, affected Workers and synthetic
rehearsal before requesting it. The current preparation approval permits further
local work; no additional sign-in, credentials or real photo is needed now.

## Previous checkpoint — protected roster storage/read slice, 25 September 2026

Active local branch: `codex/gallery-private-roster-storage`, based on current
main `049e482a8c47ca7c689e0e4fc0878c9ceb917554`, in the clean isolated checkout
`test-artifacts/gallery-0016-repair`. Preserve the parent worktree's earlier
uncommitted prototype/history. This local work has not been pushed or deployed.

The UI/data release in PR #120 is complete (merge `049e482`, required CI
`36141223846`, Pages `36141983640`). Previous-turn verification found all 115
artifact/live files byte-identical to the merge and both Gallery manifests empty.
The normal updater checkout was fast-forwarded and its workbook preflight passed.
Those are recorded release results, not a new live verification in this turn.
The previous UI/data release notes below are historical, superseded by that merge.
Photo candidate PR #119 remains outside this work and must not be changed/merged.

Implemented locally with fictional people only:

- Forward migration `0017` adds empty private people/revision tables. Stable
  opaque private IDs and nullable public mappings allow non-public people.
  Every edit advances the revision; existing consent, draft, withdrawal, purge,
  retention and object-key contracts are untouched.
- A bounded, single-query protected reader validates the whole roster before
  filtering its inherited area and derives the revision on the server. Missing
  or corrupt data fails closed without partial results or public-data fallback.
- GET-only owner route `/api/browser/private-roster?site=family|everyone` uses
  existing verified owner identity and signed area sessions, no-store headers,
  no automation access, no credential/config changes and no new bindings.
- Contract and SQL/storage/route tests are in the complete runner; the existing
  local D1 runtime suite also exercises the exact new service query.

Files changed in this branch (12): `docs/active-work.md`, `docs/decision-log.md`,
`docs/gallery-private-tagging-plan.md`, `docs/testing-and-release-protocol.md`,
`gallery-admin/migrations/0017_private_gallery_roster.sql`,
`gallery-admin/src/admin-worker.js`, `gallery-admin/src/private-gallery-roster.js`,
`gallery-admin/src/private-gallery-roster-service.js`, `scripts/run-all-tests.mjs`,
`tests/gallery-private-roster.mjs`, `tests/gallery-private-roster-storage.mjs`,
`tests/gallery-d1-expression-depth.mjs`.

Validation completed on 25 September 2026:

- `node scripts/run-all-tests.mjs`: all 61 groups passed, exit 0, including the
  new focused suites, actual local D1 migration/query parity, existing media,
  promotion/withdrawal/privacy gates, updater/export regressions, artifact
  safety, both site modes and desktop/mobile browser smoke. 59 screenshots
  generated; fresh Family/Everyone Gallery desktop/mobile screenshots reviewed.
- Repository safety rerun includes all six new files: 312 files passed.
  `git diff --check` and Worker syntax checks passed.
- Canonical-input build with the 12 local changes overlaid: all 115 artifact
  files byte-identical to main `049e482a8c47ca7c689e0e4fc0878c9ceb917554`;
  both Gallery manifests empty. Raw Windows/source-archive attempts initially
  differed because of checkout line endings. All 114 public inputs were checked
  against raw Git blobs, permitting only verified UTF-8 CRLF/LF differences;
  106 such conversions were removed in the disposable source fixture only.
  Its built artifact then passed the strict byte-for-byte comparison. No
  tracked public source, Git configuration or live output was changed.
- Ignored proof: `test-artifacts/private-roster-canonical-lf/test-artifacts/preview-site`,
  `test-artifacts/normalize-gallery-canonical-fixture.mjs`, and
  `test-artifacts/verify-gallery-ui-release.mjs`. This is local build evidence,
  not a new deployment or live verification. Changes remain uncommitted/local.

Remaining local work: approved-source atomic roster import with stable identity
mapping; independently retained archive/photo/tag ownership; owner selection
and tag-write integration; SQL concurrency/consent/visibility gates across
processing/promotion/review; reversible whole-photo hiding with fixed-host and
manifest convergence; fresh re-inclusion. No roster write/import endpoint or UI
switch exists yet, so today's uploader still uses its current public roster.
The new route is a private reader, not permission to publish or a completed
all-athlete tagging feature. Do not turn an old withdrawn/purged draft into an
archive or treat R2 absence as public-host absence.

Continue the remaining local work under the existing preparation approval.
The next external approval gate must identify the tested release PR, exact
migrations/affected Workers and synthetic rehearsal; no push/PR/merge, remote
migration/deployment, real roster/workbook import, media use or publication is
included here. No extra login, credentials or real photo are needed now.
## Athlete graph width and year-end spacing — 8 October 2026

After the sizing release in PR #125 (merge `71de566`), John confirmed that
scrolling/resizing was fixed and requested full-width use and the current year's
end on the date axis. Laura Foster's live page fills its graph frame, but the
athlete-only 1200px body cap leaves the whole panel at 1200px on both 1920px and
2560px screens. Removing that narrower cap lets athlete pages inherit the shared
2200px maximum, keeping their sections aligned. The stable relative graph frame
and readable responsive height remain in place.

The display-only date axis now ends at 31 December of the current year, or the
latest exported result's year when later, without clipping any result. An explicit
year-end tick stays visible on mobile; interior annual labels are spaced to fit.
No race point, exported age grade or percentage bound is changed or invented.
Browser checks cover large screens, both modes, mobile, historical/single-result
profiles, a December result, a future exported date and January year rollover.
The complete local suite passed, including repository/vendor/CSV/Gallery
validation, artifact safety, the 115-file build and both-mode browser checks.
All four progression captures and Laura's both-mode desktop/mobile/wide-screen
views were inspected. Her seven points and 45–65% scale are preserved; the graph
uses 1824px on a 1920px screen and 2152px on a 2560px screen, returning correctly
after narrowing/widening. The visible right label is `31 Dec 2026`, updating with
the calendar year. Year-rollover and later exported-date fixtures passed.
`git diff --check` passed. Changes are on `codex/athlete-chart-year-end`.
John approved implementation after reviewing the local correction on 8 October;
proceed through the standard visual PR pathway, successful required checks and
both-mode preview review, then verify the exact Pages commit and live graph.
No private workbook was accessed and no CSV changed.

## Athlete progression chart sizing — 7 October 2026

John reported automatic scaling on athlete pages. Local browser reproduction
found a layout defect: after resizing from 1440px to 390px and back, the canvas
remained 314px wide inside a 1152px available area. The old canvas-only
`max-height` and default Chart.js aspect-ratio sizing left the drawing size
dependent on its own layout. A dedicated relative container now owns the width
and a responsive 280–520px height; Chart.js fills that container without enforcing
its default aspect ratio. The existing percentage/date bounds, exported points,
Official/Unofficial styling, tooltip data and both site modes are preserved.
John's follow-up screenshot confirms a compressed graph at the left of a wide
panel, on Laura Foster's page. The percentage axis continues to fit the exported
results; no change to that existing scale behaviour is needed for this defect.

The direct reproduction now returns to 1152px by 520px on desktop and uses
314px by 280px on mobile. Browser smoke coverage checks the narrow/intermediate/
wide resize path in both modes, stable geometry, high-DPI canvas resolution and
unchanged data/axis bounds. It also captures both-mode desktop/mobile progression
screenshots. The full repository suite passed, including both-mode browser
checks and the 115-file artifact build. A screenshot inspection caught an
unfinished canvas animation in one mobile capture; browser coverage now waits
for visible points to settle at the exported coordinates before capturing them.
The amended browser suite passed; all four completed progression captures were
inspected. `git diff --check` and the final repository safety check passed.
Laura's exact page was also checked
on desktop/mobile in both modes, including narrowing and widening without
reloading, with all seven points and the original 45–65% axis preserved.
Changes are on `codex/athlete-chart-sizing`. On 8 October John explicitly
requested publication of the reviewed fix, authorizing its standard PR and
production release after the required checks and both-mode preview review.
Local validation passed before that approval. The release must preserve all
exported data and wait for the exact Pages commit before live resize verification.
No private workbook was accessed.

## Local updater repair and separate PR — 7 October 2026

The routine update on `data/refresh-20261007-185923` stopped at local tests,
with saved phase `promoted` and bundle `20261007T185926282Z-2BFB6180` retained.
The Gallery review-refresh input assertion assumed LF workflow line endings;
Windows CRLF made it report no inputs instead of the required `draft_id`.
The finalizer access-probe workflow assertions had the same problem.
Both focused suites now explicitly exercise LF and CRLF without relaxing
their workflow input or permission boundaries. Only two test files are repaired;
the existing 72 CSV changes and generated admin catalogue belong to the saved
data update and are preserved. No workbook access, saved-state modification,
commit, push, PR, merge or publication was performed during this repair.

Both focused suites and the repository/vendor/CSV/Gallery, export regression,
updater, and artifact checks passed in the full run. The complete
`node scripts/run-all-tests.mjs` finished successfully, including both-mode
desktop/mobile browser checks and responsive screenshots. Representative
desktop/mobile Gallery screenshots were inspected; `git diff --check` passed.
The routine updater deliberately rejects unrelated source/doc
changes, so do not resume it with this repair mixed into its working tree.
Release the test correction separately through the approved code-review path,
then reconcile the saved data branch and resume the complete routine checks.
Do not bypass its file-set gate or manually advance the saved update state.

John approved pushing and opening the correction PR, with a stop before merge.
The isolated branch `codex/windows-updater-test-repair` is based on current main
`0f36915d8d3e5e6d65b3c4c47c836260fd94389b`. The complete local suite also passed
there using the unchanged main data bundle; both-mode responsive screenshots
were generated and representative desktop/mobile views inspected. The exact
three-file test/documentation diff has no public runtime/data changes. Merge
and subsequent data publication require separate approval.

## Current release: Gallery review refresh — 25 September 2026

John first approved local preparation and testing, then explicitly approved
synchronization/retest, a corrective PR, required checks and merge. Normal
Pages is permitted only with unchanged public bytes and both manifests empty.
PR #119 refresh is NOT included and requires separate approval after release.
No Worker deployment, migration, credentials, media processing or publication
is included. The correction is isolated on
`codex/gallery-review-refresh` in `test-artifacts/gallery-review-refresh`, based
on main commit `a8031c07d1b0a232c5a6c501ffd954d4b1e83468`. A fresh fetch and
GitHub readback confirm this is still current main; no synchronization changes
are needed. The existing strict required check and main-update rules remain
active. Record the exact release/check/Pages evidence in the parent handoff
after completion; local test results below are not live refresh evidence.

The original photo, consent, derivative bindings and immutable open-review
receipt are preserved. The new protected refresh entry point independently
rechecks current catalogue eligibility and can append only a non-forced,
one-file synchronization commit with the identical recorded manifest bytes.
Every refresh must remain anchored to the original candidate and forward main
history. Withdrawal verifies this bounded history and retains the original
database identity while hashing the actual closing head. The cross-layer
SQLite/service test accepts that terminal evidence and its lost-response replay
without changing the schema. No Worker change or migration is needed.

Validation: all 59 groups in `node scripts/run-all-tests.mjs` passed, including
repository/vendor/CSV/Gallery contracts, processing/metadata stripping,
consent/exclusion, withdrawal/retention/purge, local D1 compatibility, release
and updater checks, artifact safety and both-mode browser smoke. The final
versions of the four changed focused suites also passed independently after
adding repeated-refresh and cross-layer terminal-proof cases. They cover
unchanged original evidence, current eligibility, invalid histories, a 16-step
refresh limit, lost responses, base/ref races, post-update failure closure and
withdrawal replay. All remote interactions in these tests are synthetic.

All 59 responsive screenshots were generated; the four synthetic Gallery
details views (both modes, desktop/mobile) were inspected. All 115 public build
files byte-match the verified uploader-release checkout baseline; both Gallery
manifests remain empty. No public runtime/data/manifest files changed.
`git diff --check` passed. A new cross-layer test initially used a deliberately
nonconforming token placeholder; replacing it with a valid synthetic App-token
shape made that test pass without relaxing token validation. Existing pinned
dependencies are linked locally; canonical Git text bytes avoid the known
fresh-Windows-checkout line-ending assertion issue.

Exact release file set (13):

- `.github/workflows/gallery-media-review-refresh.yml`
- `scripts/run-gallery-photo-review-refresh.mjs`
- `scripts/gallery-media/candidate-manifest.mjs`
- `scripts/gallery-media/github-review-client.mjs`
- `scripts/gallery-media/photo-review-bridge.mjs`
- `tests/gallery-github-review-client.mjs`
- `tests/gallery-manifest-candidate.mjs`
- `tests/gallery-photo-review-bridge.mjs`
- `tests/gallery-photo-review-service.mjs`
- `docs/active-work.md`
- `docs/decision-log.md`
- `docs/gallery-upload-architecture.md`
- `docs/testing-and-release-protocol.md`

No local test blocker remains. The approved next steps are the full retest and
release through a PR, required checks and merge, allowing normal Pages only if
public bytes remain identical and both manifests stay empty.
Use the existing standard release path; do not infer a no-preview exception.
After that release, separately approve a protected refresh of the existing
pilot review, fresh candidate checks/preview and a stop at unmerged PR #119.
Live eligibility is not proven by these local fixtures. Candidate merge and
photo publication remain separate. The unfinished protected all-athlete archive
work is untouched; whether to defer it for the first-photo pilot remains an
owner decision, not an implicit change to the launch requirement.

## Current release: automatic Gallery item IDs — 25 September 2026

John approved an uploader-only PR, required checks and merge, then deployment
of only the admin Worker with existing bindings and Access settings preserved.
Normal Pages is conditional on byte-identical public output and both Gallery
manifests remaining empty. No private-storage feature, migration, other Worker,
credential change, real media or photo publication is included; PR #119 stays
unmerged. The unfinished private archive work is preserved in its own checkout.

Release branch `codex/gallery-automatic-item-ids` starts from freshly verified
main `049e482a8c47ca7c689e0e4fc0878c9ceb917554`. Only private admin assets,
their browser regressions and four documentation files are included. New IDs
are opaque and stable across uncertain retries; existing IDs are unchanged.
Validation on this isolated release: all 59 full-suite groups passed, including
repository/vendor/CSV/Gallery checks, metadata stripping, consent, suppression,
withdrawal/purge, local D1 parity, uploader regressions and both-mode public
browser smoke. All 59 responsive screenshots were refreshed; the four changed
uploader layouts and representative public layouts were reviewed. The initial
fresh-checkout run exposed a missing dependency link and a CRLF-sensitive
existing workflow assertion; restoring canonical Git bytes and linking the
existing pinned dependencies resolved these without changing tests or contracts.

All 115 built public files byte-match baseline `049e482`, with both Gallery
manifests empty. The exact six-file diff qualifies as `no-visual-change` under
the existing release classifier. Wrangler 4.126.0 admin-only dry run passed;
existing D1/R2 bindings, Worker settings and owner Access policy were inspected.
Anonymous shell/auth GETs both redirected to Access (302); the existing owner
browser session and deployment login remain usable. No credentials changed.

Next approved steps: push/open this PR, require passing GitHub checks, merge,
verify the exact normal Pages artifact/live bytes, deploy only the admin Worker
and perform read-only authenticated/anonymous checks. No live draft write is
part of verification. Deployment completion must be recorded separately from
these local checks; unfinished private archive work remains inactive.

## Current task: Gallery whole-photo thumbnails and exported race details

### Status — UI/data release approved, 25 September 2026

John reconfirmed proceeding with this release separately from the new protected
all-athlete tagging/reversible-visibility feature. PR #120's initial CI run
`36118421953` failed the new suppression test with a late media request crossing
shared-page scenarios. The local test-only correction uses fresh pages and
independent counters, preserving zero-card/media/result-request assertions; its
repeated focused checks passed. Runtime files and exported data are unchanged
by this correction. Required CI must pass on the corrected head before merge.
New private tagging work stays local and does not enter this UI/data release.

John explicitly approved the complete 72-file age-enabled export promotion,
matching schema activation, catalogue regeneration, synchronization/retest,
standard visual-preview PR, required checks and merge with normal Pages.
This approval makes exported race-day ages public. Photo candidate PR #119
remains unmerged; no photo publication, Worker deployment, credential change,
real-media processing or lifecycle operation is included.

The release branch starts at current main `8f0fcfb`. Photo cards and enlarged
viewers show race, distance/date and each tagged athlete's name, exported time,
AG and exact age at race. Whole-photo thumbnails use contain without hover
zoom. Results are joined by exact public athlete ID/event/distance/date after
suppression, with selected-mode roster and bundle checks; ambiguous or missing
values are unavailable. Excel remains the calculation authority. See
`docs/gallery-result-details.md` for the presentation and data contract.

The workbook was backed up before its previously approved additive export
change. The new bundle `20260925T082403338Z-7D903CFF` contains all 72 CSVs and
212 result rows. Reconciliation against current main found only the additive
`AgeAtRace` field as a meaningful data change; all old result fields and row
order are unchanged. All 72 staged files were hash-checked before complete
bundle promotion. The guarded promotion retained the prior bundle under
`test-artifacts/workbook-export-promotion/20260925090415897/previous-data`.

The active schema fingerprint is
`8DB4735B1F2D7BF2F363C5A4F4B33E1955B205E7A3E58DC77D3D776471793806`.
The unchanged updater launcher will again agree with the saved workbook once
this coordinated release reaches main. The generated service catalogue is
updated in the repository only; live Worker alignment remains separately gated.

The full pre-promotion suite passed on final UI code. Post-promotion focused
schema and updater tests passed. The combined release then passed all 59 groups
in `node scripts/run-all-tests.mjs`: 306 tracked paths, both-mode CSV/Gallery,
all lifecycle/recovery tests, updater/release checks, safe 115-file build and
both-mode browser smoke. All 59 responsive screenshots were regenerated; the
four new photo-details mode/device views were visually reviewed. A read-only
Windows PowerShell Excel preflight passed against the active schema (the first
sandbox attempt could not initialize Excel; the approved host-context retry
succeeded without editing or exporting the workbook). Record exact PR/check/
Pages/live evidence in the parent handoff. Both public Gallery manifests remain
empty and unchanged.

## Previous task: protected GET-only finalizer access probe

### Status — repository release and one protected GET-only dispatch approved, 24 September 2026

John approved synchronization/retest, the standard-path PR and required checks,
merge with normal Pages conditional on unchanged public output and both empty
manifests, then one protected GET-only access-probe dispatch. A fresh fetch
confirms `origin/main` still equals the tested PR #116 baseline `a497c72`.
No synchronization changes are needed. Existing GitHub authentication and the
owner-protected environment remain usable; no credential or setting changes
are needed. This supersedes the preparation-only release/dispatch restriction
below, but not the separate version-20 recovery gate. No Worker deployment,
withdrawal/host-proof replay, D1/R2 change, real media, purge or Gallery
publication is included. Record the exact PR, checks, Pages identity and probe
outcome in the parent handoff after execution; do not infer live success from
the local mocked 401/401/405 results.

The fresh release retest passed all 56 groups with 301 tracked paths checked
and all 51 responsive screenshots regenerated. Both-mode desktop/mobile
Gallery images were reviewed. The canonical 114-file artifact comparison
passed again, both manifests remain empty, and a pre-merge read-only live
verification found the same 114 bytesets and expected data bundle in both
rendered modes. Evidence: `test-artifacts/finalizer-access-probe-validation/`
(`release-full-suite.log`, `public-identity.json`). No product-code changes
were needed during release preparation.

### Status — local preparation approved; release and execution excluded, 23 September 2026

John approved preparing the probe only. Work starts from clean merged PR #116
`a497c72f146d9cf988a2a21ebec52ecfdcb5a9f5` in the existing isolated checkout.
The preceding finalizer-only deployment installed version
`b0037a7a-6d51-4474-8ed3-3bea261a5c0d`; deployed bytes and denial probes passed,
but the existing service secret is available only inside the owner-protected
`gallery-finalization` environment. This preparation does not access that secret
or perform a remote probe. The parent handoff retains the deployment evidence.

The new manual, main-only `gallery-finalizer-access-probe.yml` uses that existing
environment, read-only repository permission, SHA-pinned checkout/setup-node,
no persisted checkout credential, no dependency install and only the three
existing finalizer secrets. It accepts no inputs. Its dedicated runner pins the
existing finalizer origin and an all-zero dummy draft ID, issues GET only and
requires anonymous 401, invalid-credential 401, then exact authenticated 405 with
`Allow: POST`, no redirect, no-store and the precise method-not-allowed JSON.
Failure stops immediately: no retries, fallback, verifier or actual-draft call.
Response size/time are bounded and logs contain fixed non-identifying results.

Local tests cover the actual Worker GET route with every D1/R2/service capability
set to fail on use; the expected 405 occurs with zero capability calls. They
also cover unsafe origin/input rejection, redirect and response faults,
timeouts/oversized bodies, workflow scope and redacted CLI success/failure.
No Worker, database, migration, credential, original, manifest or public runtime
code changes.

Validation completed locally on 23 September 2026:

- All 56 groups in `node scripts/run-all-tests.mjs` passed, including repository,
  vendor, both-mode CSV/Gallery, D1 compatibility, preview safety and browser
  checks. The dedicated probe test passed again after replacing a rejected
  draft-input fixture with an entirely fictitious identifier.
- All 51 responsive screenshots were regenerated. Family/Everyone Gallery
  desktop/mobile images were visually reviewed without overflow or regression.
- The candidate's 114 public files are byte-identical to the canonical Git
  blobs at `a497c72f146d9cf988a2a21ebec52ecfdcb5a9f5`; both Gallery manifests
  still contain zero items. This is local build proof, not a live deployment.
- Evidence stays ignored under `test-artifacts/finalizer-access-probe-validation/`
  (`full-suite.log`, `public-identity.json`) and `test-artifacts/screenshots/`.

The exact six-file slice is the new workflow, probe runner and regression test,
plus `scripts/run-all-tests.mjs`, this handoff and the testing/release protocol.
No local blocker remains. Positive live authentication is still unproven:
the probe has not been released or dispatched. A next explicit approval may
cover synchronization/retest, PR/required checks/merge and one protected GET-only
dispatch, with normal Pages conditional on unchanged public output and empty
manifests. No Worker deployment is needed for this probe.

No commit, push, PR, merge, deployment or workflow dispatch is authorized here.
Version-20 withdrawal recovery remains a separate explicit approval. Preserve
completed cleanup and still-current host evidence; never replay them as an
authentication test. Because this adds a workflow, a future release must use
the standard review pathway (not `[skip netlify]`) under the existing gate.

## Current task: local legacy-synthetic withdrawal intake compatibility

### Status — correction release approved; finalizer deployment and retry excluded, 23 September 2026

John approved synchronization/retest, push/PR, required checks and merge, with
normal Pages permitted only for unchanged public output and two empty Gallery
manifests. Fresh `origin/main` remains the tested baseline
`e652fa42f761f93c82378b578845f1e8e811fbc0`; no code synchronization is needed.
The four-file correction is eligible for the existing no-visual-change review
path. The prior full local suite and 51 screenshot results remain applicable;
focused recovery (legacy abandonment, finalizer service, Worker and bridge) and
canonical-public-output checks passed again before release: the same 114 public
files are byte-identical and both manifests remain empty. The full required
GitHub check must pass on the exact PR head.
The release comparison additionally checks every built byte against canonical
Git blobs. Windows archive extraction required explicit `core.autocrlf=false`
and `core.eol=lf`; the corrected canonical inventory hash is recorded below.
The earlier CRLF comparison proved equality between its two local copies only,
not equality to Pages bytes. The canonical check now proves both.
This supersedes only the earlier release gate below. Finalizer deployment,
version-20 retry, all other Cloudflare/D1/R2 or credential changes, purge,
real-media use and Gallery publication remain outside this approval. Do not
replay completed cleanup or still-current host verification.

### Status — local correction tested; release/deployment/retry not authorized, 23 September 2026

John approved preparation and testing only: no deployment or live retry. The
isolated release checkout began clean at PR #115 merge
`e652fa42f761f93c82378b578845f1e8e811fbc0`.
No push, PR, merge, credentials, remote D1/R2 mutation, real media or publication
is included. The parent checkout's earlier operational notes remain preserved.

The prior authorized sequence released #115 and deployed only promotion version
`f229e756-79a5-4505-8ed6-5eca7acd66f4`. Cleanup run `35861734847` completed the
two staged derivatives for `draft_9130f621-e72b-4277-b80f-1e5f793b33f8`.
Finalization run `35861945343` recorded current public-host absence evidence but
stopped before an operation or receipt. Last remote readback: withdrawal-pending
version 20; immutable synthetic marker 1, newer intake marker 0. These are prior
remote observations, not a new remote check or retry in this local turn.

The finalizer now recognizes only the documented pre-0010 synthetic defaults
(`synthetic_only_confirmed = 1`, intake marker 0, null declared digest), for
editorial withdrawal with zero public generations/targets. It additionally reads
the existing exact completed processing-only cleanup view, bound to the draft,
version and upload, and requires exactly one match. Every common context, host,
consent, original hash/format/provider identity and database write guard remains.
The normal intake-marker-1 branch is unchanged. No attestation is relabelled,
no applied migration is edited, and no new migration, endpoint, storage binding
or authority is added. This exception does not enable legacy consent deletion,
athlete-exclusion finalization or post-retention purge; those unsupported legacy
paths remain fail-closed, while existing normal-photo paths remain covered.

The regression seeds a synthetic record before migration 0010 and applies the
real chain through 0016 without changing its attestations afterward. It failed
with the observed 409 before the fix and now completes the real operation and
receipt writes from version 20 to 21 locally. The modern fixture also passes.
Tests cover immutable marker/digest enforcement, refusal of new uncommitted v1
uploads, missing/malformed synthetic evidence, wrong draft/version/upload,
wrong consent/hash/epoch/host version, nonzero or mixed public counts, wrong
withdrawal kinds and missing/ambiguous cleanup evidence. Completed evidence is
byte-for-byte equivalent as database rows before/after finalization; no original
storage call occurs. Deterministic replay succeeds, SQL-owned 30-day retention
is exact, and early purge stops without reserving an operation or touching R2.

The exact new SELECT compiles in the pinned local Wrangler/workerd D1 runtime
alongside both independent operation/receipt INSERT probes. Credentials are
removed for this disposable local test; no remote D1 command is used. Focused
legacy-recovery, finalizer-service, Worker and bridge suites pass.
Validation completed locally:

- `node scripts/run-all-tests.mjs`: all 55 check groups passed, including
  repository/vendor/CSV/Gallery validation, metadata/consent/suppression/review
  contracts, normal-photo withdrawal and purge tests, artifact safety, and both
  site modes' browser tests. Log: `test-artifacts/legacy-intake-validation/full-suite.log`.
- All 51 responsive screenshots were regenerated. The owner mobile upload form,
  Family mobile and Everyone desktop empty Gallery, and populated Gallery
  desktop/mobile fixtures were visually reviewed without a layout regression.
- Canonical artifact comparison against `e652fa42f761f93c82378b578845f1e8e811fbc0`:
  all 114 public files byte-identical; Family and Everyone manifest item counts
  both zero. Inventory SHA-256:
  `5a39471349761f08bccf5b449180910d482884b3f51694ea414bb56fb31a666d`.
  Ignored comparison helper/result: `test-artifacts/legacy-intake-validation/`.
- `git diff --check` passes. No dependency, configuration, workflow, migration,
  published asset, CSV, manifest or suppression change. Exactly four release
  files changed: this handoff, `gallery-admin/src/withdrawal-finalizer-service.js`
  (40 added lines/one replacement), `tests/gallery-pre-candidate-abandonment.mjs`,
  and `tests/gallery-d1-expression-depth.mjs`.

Cloudflare review guidance was applied as an exact, parameter-bound database
evidence check using the existing completed-cleanup view, kept separate from
the larger context query to preserve D1 expression-depth compatibility. No
unrelated platform/configuration changes were introduced. No local blocker
remains; these results are implementation evidence, not live completion.

Next approval after local validation: release this correction through current-main
synchronization/retest, PR, required checks and merge, with normal Pages strictly
conditional on unchanged public bytes and empty manifests. Deployment of only
the corrected withdrawal-finalizer Worker and checkpoint-bound recovery remain
separately gated. Reuse version 20 and its deterministic key after rechecking
current evidence; never replay completed staging cleanup or still-current host
proof. No fresh synthetic rehearsal or real-photo pilot is authorized here.

## Previous task: local processing-only recovery response correction

### Status — corrective release, promotion-only deployment and checkpoint recovery approved, 23 September 2026

John approved the bounded sequence: push/open the corrective PR, pass required
checks and merge; allow normal Pages only with unchanged public bytes and empty
Gallery manifests; deploy only the corrected promotion Worker; then recheck and
resume synthetic `draft_9130f621-e72b-4277-b80f-1e5f793b33f8` from version 20 with
its existing cleanup key and completed evidence preserved. No new credentials,
migrations, other Worker deployments, purge, real media or Gallery publication.
The preceding local-only gate is superseded for those exact steps. Stop on live
checkpoint drift; do not replay the version-19 owner request or older completed
withdrawals. Fresh main remains `c76e3865bb4ae9ae50c1214296def3f484f00dd7`.
The unchanged three-file correction uses the eligible `[skip netlify]` review
path, with required CI and the recorded full local suite, screenshots and exact
114-file artifact comparison. Record actual release/deployment/recovery outcomes
separately; this approval is not evidence that they have completed.

### Status — local correction tested; release and deployment not authorized, 22 September 2026

John approved only the smallest local correction and tests. No remote mutation,
commit, push, PR, merge, deployment, migration, credentials, cleanup retry,
real-media use, purge or publication is included in this turn.

The existing isolated `gallery-0016-repair` worktree was clean before this work;
its HEAD `fda72e4` has exactly the same Git tree as last verified main
`c76e3865bb4ae9ae50c1214296def3f484f00dd7`. No remote synchronization was performed.
The older parent checkout and its accumulated operational handoff are preserved.

The promotion Worker's invalidation response boundary now accepts the existing
`processing-only` service response. It requires exactly the allowed envelope,
recovery and cleanup fields, read status 200, replay true, schema 1.0, the exact
requested draft, matching valid run IDs, safe positive source/next-state versions,
withdrawal-pending status and the existing staging-cleanup key grammar. It returns
only the established response fields and preserves the service-owned cleanup key.
Existing review/abandonment branches, authorization, storage capabilities,
consent/suppression checks, retention, finalization and public-host proof are unchanged.
No generic passthrough, database migration, new endpoint or new capability was added.

The regression failed before the fix (503 instead of 200), then passed. Tests
exercise exact replay, malformed/mixed/extra/private fields, unsafe or mismatched
versions, wrong draft/run/key, and the real service -> Worker -> strict invalidation
bridge. The latter permits only the expected staging-cleanup request with the
unchanged state version/key; storage writes, promotion and GitHub are forbidden.
Focused Worker, invalidation-bridge and legacy-recovery suites pass.

Validation completed locally:

- `node scripts/run-all-tests.mjs`: all 55 check groups passed, including
  repository/vendor/CSV/Gallery validation, D1 expression-depth parity,
  withdrawal/finalization/privacy contracts, artifact safety, owner administration
  and public browser tests in both site modes.
- All 51 desktop/mobile screenshots were regenerated; representative owner,
  Family/Everyone empty Gallery and populated Gallery desktop/mobile screenshots
  were visually inspected without a layout regression.
- Canonical Git-byte artifact comparison against `c76e3865bb4ae9ae50c1214296def3f484f00dd7`:
  all 114 public files byte-identical, both Gallery manifests empty. Inventory
  SHA-256: `daaa4efebde6f8a0ebaee6f3f403471e9cc041fdc21ce0d2048f672b24941b0b`.
- `git diff --check` passes. Ignored evidence is under
  `test-artifacts/processing-only-validation/` (`full-suite.log`,
  `public-identity.json`, and the canonical comparison helper).

Exactly three release files changed: this handoff,
`gallery-admin/src/promotion-worker.js` (35 added lines), and
`tests/gallery-photo-promotion-worker.mjs`. Cloudflare Workers review guidance
was applied as strict response validation, not a generic passthrough.
No local implementation blocker remains. Next approval is synchronization with
current main, retesting if needed, commit/push/PR, required checks and merge;
normal Pages deployment must remain conditional on unchanged public bytes and
empty manifests. Deployment of only the corrected promotion Worker and the
checkpoint-bound retry require explicit authority; neither occurred here.

Retained remote checkpoint from the preceding operational turn (not refreshed
here): Phase D `draft_9130f621-e72b-4277-b80f-1e5f793b33f8` is withdrawal-pending
version 20. Run `35763335967` failed before cleanup reservation/deletion.
`draft_89f37a84-f587-403b-9ccb-de006dadcf9e` remains processing version 4.
Both earlier completed withdrawals and five earlier Phase D cleanup records
must remain untouched. Do not repeat the version-19 owner withdrawal transition.
After separate release/deployment approval, resume the version-20 processing-only
cleanup using its existing deterministic key, then finalize with normal retention.
The fresh Family synthetic rehearsal remains conditional on both recoveries verifying.

## Previous task: unblock exact legacy synthetic Gallery cleanup

### Status — `0016` repository release approved, 22 September 2026

John explicitly approved releasing the tested five-file correction through a
Pull Request and required checks, with merge and normal Pages deployment
conditional on unchanged public output and two empty Gallery manifests.
The current main baseline remains `cf3b4ef3ba8b41ad29938c76f8d65fafc96e6971`.
The diff qualifies for the existing `[skip netlify]` no-visual-change pathway;
the full required check and responsive screenshots still run. Verify the
exact approved head, merge, Pages artifact, and live public files before
reporting release complete. Remote application of `0016`, withdrawal retry,
Worker deployment, purge, real-media use, and Gallery publication remain
outside this approval. The earlier local-validation evidence below still
applies; only this approval/handoff text changed after those tests.

### Status — transition-receipt guard repair prepared locally, 22 September 2026

The isolated branch `codex/gallery-transition-receipt-guard-0016` starts from
current `main` commit `cf3b4ef3ba8b41ad29938c76f8d65fafc96e6971`, including the
newer race-data exports. This task is local preparation and testing only.

The retained 19 September non-production readback records migration `0015`
applied and both finalizer INSERTs compiling without executing them. It also
identified a pre-existing mismatch: the state-version unique index exists,
but `draft_transition_receipts_no_replace_guard` still has migration `0001`'s
idempotency-only predicate. This dated readback is not a fresh remote check.
No evidence of an overwritten receipt was found or is asserted by this task.

New forward migration `0016_transition_receipt_replacement_guard.sql` restores
exactly migration `0006`'s existing guard: reject either a reused request key
or an existing source state version for the same draft before insertion.
It changes only that trigger; applied migrations, the unique index, all other
schema objects, stored rows, Worker code, and public files remain untouched.
In particular, SQLite `INSERT OR REPLACE` must not erase a winning receipt
when recursive delete triggers are disabled.

The focused regression passes against both a populated legacy-rule fixture
and the already-correct schema after migrations `0001`–`0015`. It reproduces
and rolls back the old replacement gap, proves every application row and
non-target schema object survives the repair unchanged, rejects duplicate
request/state-version receipts with ordinary INSERT and REPLACE, preserves
update/delete and committed-state guards, and admits a valid next receipt and
independent Family/Everyone drafts. Schema SQL comparisons normalize checkout
line endings only; stored application-row comparisons remain exact.

Validation completed successfully on Node `24.18.0` with the existing installed
dependencies (no install or lockfile change):

- `node tests/gallery-transition-receipt-migration.mjs` passes both legacy and
  canonical populated-schema cases.
- `node tests/gallery-d1-expression-depth.mjs` passes on pinned Wrangler
  `4.126.0` / local workerd. It applies the entire chain through `0016`, reads
  back the restored two-conflict guard, independently compiles both finalizer
  INSERTs, and proves zero operation/receipt writes from those probes.
- `node scripts/run-all-tests.mjs` passes all 55 check groups, including safety,
  vendor, both-mode CSV/Gallery, privacy/lifecycle, artifact, owner-upload and
  public browser checks. It produced 51 ignored screenshots. Representative
  Family/Everyone desktop/mobile, owner-upload, and populated Gallery views
  were inspected with no layout regression. `git diff --check` also passes.
- Independent canonical-Git builds of the base and the five-file local
  correction match byte-for-byte for all 114 public files. Both Gallery
  manifests contain zero items. The path/hash inventory SHA-256 is
  `daaa4efebde6f8a0ebaee6f3f403471e9cc041fdc21ce0d2048f672b24941b0b`.

Ignored evidence is in this worktree's
`test-artifacts/0016-validation/full-suite.log`, `public-identity.json`, and
`test-artifacts/screenshots/`. This is local implementation/build evidence,
not a live deployment or fresh remote schema verification. The release diff
contains only this handoff, migration `0016`, the focused regression test,
its full-suite registration, and the local D1 guard-readback assertion.

Next approval gate: repository release of this correction, with required
checks and an unchanged public artifact / empty Gallery manifests. Remote
application of `0016` and any withdrawal retry remain separately unapproved.
Do not replay completed cleanup or host verification, purge retained originals,
use real media, or publish Gallery items. No commit, push, Pull Request, merge,
remote D1 operation, deployment, credential change, or workflow dispatch was
performed in this local preparation task.

### Status — operation-depth correction ready for approved repository release, 17 September 2026

Pull Request #108 merged as exact `main` commit
`252150b2547769ee643dc32cb6b27a9e8cf2af78`. Its tree matches reviewed head
`2035669ba003b82c15d9ce1e9a5bd2b5c92970df`, and exact-commit Pages run
`35060980931` completed successfully. No Gallery manifest was changed by that
release.

Under the next explicit approval, forward migration
`0014_pre_candidate_promotion_abandonment.sql` was applied to non-production at
`2026-09-16 06:02:14` UTC. The migration ledger then had no pending entry;
`PRAGMA quick_check` returned `ok` and `PRAGMA foreign_key_check` returned no
row. The processing, promotion/review, and withdrawal-finalizer Workers were
deployed from that exact merge as versions
`0f0aac2e-f179-4dba-b27e-f4a8806767fa`,
`ac15f782-4963-409c-ab1c-8dc80108c3fc`, and
`f95ca92e-8b22-46fe-a47c-d62f7aae23fd`. Binding readback preserved their
separate least-privilege stores and fixed origins. Anonymous exact-host access
still stops at Access with `401` and `no-store`. An initial ignored local
identity placeholder caused one safe rejection before D1; the ignored config
was repaired from existing service-token metadata without exposing or changing
the secret, and the finalizer was redeployed before any successful action.

The synthetic Pull Request #102 lineage is now safely terminal: it is
`withdrawn` at state version 7 with exactly one completed withdrawal operation
and one permanent completion receipt. Its editorial-removal private original
is intentionally retained for the database-owned 30-day period; no purge was
run.

The promoted pre-candidate synthetic followed its distinct approved path. It
now has one abandonment receipt, completed promotion and processing cleanups,
their permanent evidence, no live derivative, no review, and no GitHub branch
or Pull Request. The current fixed-origin absence proof also completed. Its
finalizer then failed before inserting an operation: remote D1 returned
`Expression tree is too large (maximum depth 100)` while compiling the
operation-reservation insert. The draft therefore remains safely
`withdrawal-pending` at version 5 with zero finalization operations and zero
completion receipts. Do not repeat abandonment, cleanup, or host verification.

Read-only isolation proved that only migration `0014`'s combined
`draft_withdrawal_finalization_operations_withdrawal_source_guard` crosses the
provider depth limit. The separate completion-receipt insert now compiles.
Forward migration
`0015_withdrawal_finalization_operation_depth.sql` is prepared locally without
editing any applied migration. It splits the unchanged reservation predicate
into two atomic `BEFORE INSERT` guards: one for current draft, publication,
host, consent, and derivative state, and one requiring exactly one canonical
terminal source. Both still fail closed with the same error.

The pinned Wrangler/workerd parity test now calibrates the provider's depth-100
limit, applies migrations `0001`–`0015`, compiles both the operation-reservation
and completion-receipt inserts with `EXPLAIN`, and proves neither probe inserted
a row. The real migration, finalizer-service, pre-candidate/processing-only,
and photo-review suites all pass. They retain exact cleanup, current host proof,
30-day editorial/athlete original retention, immediate consent deletion,
whole-item exclusion, replay, and mutually exclusive lineage behavior. The
complete `node scripts/run-all-tests.mjs` suite now passes: repository/vendor/
CSV/Gallery validation, every Gallery privacy and lifecycle boundary, the D1
parity and recovery suites, the exact 114-file preview artifact, and responsive
Family/Everyone browser checks. Representative populated Gallery,
championship, and owner-upload desktop/mobile screenshots were visually
reviewed without overflow or layout regression. The first full-suite attempt
stopped only because this ignored worktree lacked its dependency junction; it
passed unchanged after linking to the existing installed dependency tree, with
no install or lockfile change. An independent review found no correctness or
D1-compilation blocker. Its suggested isolated state/source negative cases
were added and pass.

The processing-only obsolete synthetic remains untouched at its earlier staged
boundary. It must later use a genuine signed-in owner editorial withdrawal,
processing cleanup only, zero-generation host proof, and corrected finalization;
it must never receive fabricated promotion or review evidence. The fresh
current-catalogue synthetic rehearsal has not started, no real media has been
used, and both public manifests and the shared suppression list remain
unchanged.

John explicitly approved pushing/opening the existing `0015` correction and
merging after required checks, with normal Pages deployment allowed only if
the public artifact is byte-identical and both Gallery manifests remain empty.
That approval stops before remote migration application or withdrawal retry.

The 17 September release rerun of `node scripts/run-all-tests.mjs` passed in
full, including both independent D1 compile probes, lifecycle safety tests,
the 114-file artifact build, and Family/Everyone desktop/mobile browser checks.
Fresh Gallery screenshots for both modes and the populated mobile fixture
were visually reviewed without overflow or layout regression. Canonical Git
builds of current main `252150b2547769ee643dc32cb6b27a9e8cf2af78` and correction
commit `645ce5d69ab612a2bd5456b415db14fd1cd27da6` have the exact same 114 paths
and bytes, with zero items in each Gallery manifest. The artifact inventory
SHA-256 is `86f1f795a798f9e9cfa3921e51b798b9c040723b31fe00d5a98d10f046594082`.
No public input or publishing control is changed. Required remote PR checks,
preview review, merge, and exact-commit Pages/live verification remain pending
at this pre-push handoff; local test evidence is not deployment evidence.

During release preparation, archiving the earlier task removed its parent
worktree and the nested uncommitted correction. The exact saved patches were
recovered into an isolated worktree on the existing correction branch. All
12 restored files matched the pre-incident source fingerprint byte-for-byte
before commit; no correction was reimplemented or expanded. Dependencies were
reused through an ignored local junction, with no install or lockfile change.

After this repository release, the next separate gate is remote application
of `0015` and read-only compilation of both finalizer inserts with unchanged
row-count proof. A withdrawal retry still needs explicit approval and must
resume the failed reservation checkpoint without repeating completed cleanup
or host verification. The completed original synthetic withdrawal must not be
repeated. Only after both remaining legacy lineages are terminal may a fresh
synthetic rehearsal begin; it must stop at an unmerged one-file inherited-area
Gallery manifest Pull Request for visual approval. No purge, real-media use,
Worker deployment, credentials, or Gallery publication is approved here.

## Current task: repair the routine data merge permission failure

### Status — data release verified; approved tooling release in progress, 15 September 2026

John's PR #105 screenshot shows `Test static site` passing, followed by the
entered `MERGE` approval and GitHub's `base branch policy prohibits the merge`
error. Provider reads confirmed the active update restriction and exact reviewed
head `13acce4e670d4fb32ef37a62aaf795dd80bf88b7`. CSV validation was not the failing
step. John explicitly approved completing that data release and publishing,
reviewing, and merging the permanent repair through the standard preview route.

The repair is isolated on `codex/fix-data-update-merge-policy`. It adds a
read-only merge-policy preflight and conditionally requests the owner's
administrator merge permission for the recognised restriction. All three
approval prompts, complete data validation, exact head identity, and
post-merge production verification remain in place. It rejects unexpected
protections and incomplete check, review, or current-base evidence.

The updater's focused suite and 46 new behavioral merge-policy cases pass.
A read-only live invocation of the new preflight against PR #105 returned
`useAdmin: true` for exact head `13acce4e670d4fb32ef37a62aaf795dd80bf88b7` and
base `1dded1b982b27ff7197f1eec440ba2b5f288ce84`. An independent bounded review
also identified a final-check ambiguity when different workflows reuse the
same check name. The final guard now requires every matching report to succeed;
focused regression cases prove an earlier success cannot hide a pending or
failed report. The reviewer confirmed that correction resolves the finding.
Repository safety includes all 291 candidate paths,
and this new release-tooling module requires the standard full-preview route.
The complete `node scripts/run-all-tests.mjs` suite passed, including both-mode
CSV/Gallery validation, all export and lifecycle regressions, the exact 114-file
preview artifact, and desktop/mobile browser checks. The updater and merge-policy
focused suites were rerun successfully after the final duplicate-check correction.
Family and Everyone championship screenshots were visually reviewed at both
sizes. Whitespace validation passes. The full log remains ignored at
`test-artifacts/updater-repair-validation.log` in the repair worktree.

The approved owner merge completed PR #105 at
`dde51d5f339021bcef292a60dfdd433c6facfe8a`. Exact Pages run `34904715173` succeeded.
The existing updater then proved all 72 live CSVs byte-identical to bundle
`20260914T004905031Z-3EAC6180` and rendered Family and Everyone before cleanup.
It fast-forwarded local `main`, removed only that completed update's local and
remote data branch, and removed its staged export, promotion backup, and saved
state. The repair worktree and other work remained intact. No workbook was
opened or exported again.

The permanent repair is rebased onto this completed data release. Its complete
local suite passed again on that baseline, including all export, policy, artifact,
and both-mode browser checks; the log is
`test-artifacts/updater-repair-rebased-validation.log`. Its standard-preview
Pull Request still requires successful remote checks and review of both preview
modes before the approved merge. No CSV, public runtime, Gallery manifest, or
Cloudflare infrastructure change belongs to the repair.

## Current task: make a populated Gallery pass the launch checks

### Status — local correction fully validated 11 September 2026

Pull Request #101 merged at `75cad4c4561deb3335177890893fa87e00c65cda`.
Protected photo-review run `34590861215` succeeded against that exact commit
and opened synthetic-only Pull Request #102 at
`9eafbf32d653cd1fbdfdc875324bfbfb37119e58`. Its only changed file is
`gallery-data/family.json`; it remains open and unmerged. The Gallery validator
passed, but required run `34590975624` failed because the review-bridge test
assumed the checked-in Family manifest was empty.

The local correction uses a disposable review-bridge fixture and explicitly
checks both first-photo creation and preservation of existing items and order.
Testing the exact candidate in an isolated local checkout also reproduced the
same empty-manifest assumption in the private-intake suite. That suite now
requires both public manifests to remain byte-for-byte unchanged, irrespective
of their starting contents. The browser podium check now compares every
athlete's image or accessible fallback with the selected manifest after
suppression instead of requiring an empty Gallery.

The same candidate browser run reproduced a real mobile layout defect: a
blocked thumbnail with long alternative text stretched the podium to 928px.
`gallery.css` now fixes the existing media frames at their intended desktop
and responsive mobile heights. A browser regression deliberately aborts the
image response and requires the complete accessible alternative text to remain
while the podium stays within the existing 280px limit. Public manifests,
CSVs, the suppression list, service code, and deployment configuration remain
unchanged. The CSS correction is a public runtime change, so this correction
requires the standard preview pathway and explicit Pages release approval;
the former byte-identical-artifact condition does not cover it.

Focused review-bridge and private-intake tests and `git diff --check` pass.
The complete `node scripts/run-all-tests.mjs` suite passes both on the current
`main` baseline plus this correction and on an isolated checkout of the exact
Pull Request #102 head with byte-identical copies of the four changed code/test
files. Both runs include repository/vendor/CSV/Gallery validation, all privacy
and review boundaries, the 114-file preview artifact, and Family/Everyone
desktop/mobile browser checks. The new failed-image regression passes, and
representative populated desktop and failed-image mobile screenshots were
visually reviewed. The two artifacts differ only in the synthetic candidate's
`gallery-data/family.json`; both main-baseline manifests remain empty. Release
classification is `full-preview` with no errors. This is local evidence;
Pull Request #102's remote required check remains failed until a separately
approved correction reaches the relevant checked commit.

The exact synthetic variant behind Pull Request #102 was recorded as editorial
`withdrawal-pending`, state version 6, through the owner control.
The automatic approval review then rejected dispatch of
`gallery-media-invalidation.yml`: the prior continuation did not explicitly
authorize deleting its approved/staging objects and closing Pull Request #102.
The workflow was not dispatched at that point, no cleanup is claimed, and R2
absence is not public-host absence. On 11 September John explicitly approved
pushing/opening the prepared correction, completing its required checks and
standard preview review, merging it with the normal Pages CSS deployment,
then running protected cleanup for only this synthetic variant's approved and
staging objects and closing Pull Request #102 unmerged. Those steps completed
under their later approvals, and the same synthetic lineage subsequently
reached final `withdrawn` state under the separately protected finalizer gate.
No real media, candidate merge, or Gallery publication followed.

## Prior task: complete owner-approved withdrawal and private-data purge

### Status — `0014` applied; corrective `0015` pending 16 September 2026

Pull Request #94 merged the finalizer implementation at exact commit
`bae4071bae81d2d3a70d9552600c9ce5f778a871`. The 11 September activation audit
used `8ad9fc5518b12d52dd85e3e1194ddd4677c40639`, the merge of Pull Request #99.
That baseline also contains Pull Request #97's bounded rehearsal diagnostics
and Pull Request #98's validated data and generated-catalogue refresh.

The 11 September read-only audit recorded below was the pre-activation state.
Under later separate approvals, the protected `gallery-finalization`
environment was created, migration `0013` was applied, and the finalizer Worker
plus exact-host Access boundary passed deployment and non-mutating access
proofs. The first real protected finalizer retry then exposed D1's expression-
depth limit before mutation. Pull Request #108, migration `0014`, the corrected
Worker deployments, and Pull Request #102 finalization later completed. The
separate operation-reservation depth fault and forward-only `0015` response are
recorded at the top of this file.

The merged finalizer implementation includes migration
`0013_withdrawal_finalization.sql`. It adds separate, immutable `withdrawal`
and `purge` operations. A dedicated service-only finalizer Worker accepts only an
opaque draft ID in its route and one deterministic idempotency key in its JSON
body. It has exactly D1 and private-original storage capability; it cannot reach
approved media, private staging, manifests, GitHub, Pages, merge, or deployment
controls.

The protected withdrawal workflow always asks the finalizer first. If the
current delivery epoch still needs a fixed-origin public-host absence receipt,
the finalizer returns only the required state version and an epoch-bound
verifier key. The workflow calls the existing verifier and retries the same
finalizer action. The separately protected purge workflow uses a different
deterministic key and approval. Neither workflow can choose Family/Everyone,
race metadata, athlete tags, consent category, storage keys, retention dates,
or a publication destination.

Consent withdrawal deletes and proves absence of the exact private original
before final withdrawal, then makes purge immediately eligible. Editorial
removal and athlete exclusion retain the private original for exactly 30 days
from the database-owned withdrawal time, after which the separate purge action
deletes and proves absence before removing the operational draft. A durable D1
reservation makes an interrupted R2 deletion safely resumable. Initial
unexplained object absence fails closed; absence after a valid reservation is a
recoverable terminal result. Permanent withdrawal, deletion, and purge
receipts retain hashes and proof facts only, so exact replay still works after
the private parent rows are purged without retaining uploader, race, site,
athlete, object-key, or free-text data.
The migration also removes any legacy raw-ID retention authorization whose
parent was already purged before `0013`; future rows leave inside the same
guarded parent-purge transaction.

Pull Request #94's focused tests passed for the complete migration chain
`0001`–`0013`, the real finalizer service against SQLite and an in-memory R2
substitute, the Worker and inert Wrangler example, and both protected workflow
bridges. Regression checks also passed for review invalidation, public-host
verification, approved-media lifecycle, owner withdrawal/exclusion, admin
capability boundaries, and repository safety. The complete repository suite
passed, including the exact 114-file preview artifact and responsive
Family/Everyone browser checks. A
final independent read-only security review found no remaining blocker; it also
confirmed that public manifests, data, suppression, and runtime files remain
unchanged and that no media file was added.

Activation of `0013`, the narrow Worker, Access boundary, protected environment,
and credentials did not authorize publication. Pull Request #108 and applied
`0014` later enabled the approved evidence-specific cleanup and Pull Request
#102 finalization recorded above. No real-media transfer, manifest edit, or
Gallery publication has occurred. Both public manifests and the shared
suppression file remain governed by their ordinary review contracts. Forward
migration `0015`, the two remaining legacy finalization paths, purge, the fresh
rehearsal, candidate merge, and publication remain separately controlled gates.

## Current task: complete the synthetic photo-review rehearsal

### Status — promotion metadata correction merged; synthetic candidate #102 open 11 September 2026

The owner-approved, synthetic-only rehearsal reached the protected workflow on
exact `main` commit `e76494bc55d29d2e39af2f0690044d5f87e7b617`. GitHub App
permission preflight passed against ruleset `18119142`. The generated JPEG was
accepted through the inherited Family area with server-derived Training,
10 km, and public athlete-tag facts. Its exact source SHA-256 was preserved,
and the processing service created and verified both required WebP outputs.
A read-only D1 readback shows the display output at 1200 by 800 and the
thumbnail at 480 by 320, both with the exact zero-entry ExifTool metadata scan.
No real media was used.

Workflow run `33908268250` then failed closed inside promotion before a
candidate, branch, review receipt, or Pull Request existed. Read-only D1 and R2
checks show an active promotion with both approved-object rows still reserved;
the two private staging objects remain byte-exact to their recorded SHA-256 and
lengths. No approved-media object, public-manifest item, candidate branch, or
candidate Pull Request was created. Both public Gallery manifests remain empty
and `main` remains unchanged.

Pull Request #97 added bounded, allowlisted protected-service diagnostics and
merged at exact commit `76e73e9dbad008639cc383d3e201cadecaf21414` after all
required checks passed. Pages run `33912518038` completed successfully. Its 113
tracked public files are byte-identical to that exact commit; the 114th is the
expected empty build-generated `.nojekyll`, and both Gallery manifests remain
empty.

The retry on exact `main`, workflow run `33912746492`, passed the GitHub App
ruleset boundary and then failed closed with the now-exact
`processing-not-eligible` code. That proves the workflow currently accepts only
a fresh `approved-for-processing` draft and cannot resume the verified staged
run left by the first promotion attempt.

The correction adds that missing resume bridge without accepting another
caller input. The processing service returns the staged run's opaque ID, site,
state version, and two fixed photo roles only after rechecking the complete
server-derived draft/run/revision/consent/suppression/exclusion evidence,
matching both immutable derivative rows, and byte-verifying both private R2
objects. It repeats the complete D1 read after R2 verification to close the
race window. The runner then skips source download, processing, and staging and
retries only the deterministic promotion. Fresh drafts keep the existing path.

Pull Request #98 subsequently refreshed the generated Gallery catalogue to
bundle `20260910T220351920Z-2B71E180` and source revision
`sha256:b3002450c38c808df55f199954da90bdaebbfd51298265592e1aa28f66eae838`.
The processing Worker imports that exact snapshot and fails closed on a draft
from a different catalogue. The 4 September staged draft therefore must not be
claimed as resumable by a Worker built from current `main`. The merged
safeguard remains available for future interrupted runs, but the earlier
synthetic operation now requires a fresh read-only inventory and separately
approved cleanup/withdrawal. A complete rehearsal must use a new synthetic
draft created under the refreshed catalogue.

Before merge, the refreshed-catalogue branch passed focused
processing-service, runner-resume, Worker-boundary, repository-safety, and
diff checks. The complete `pnpm test` also passed, including both-mode CSV and
Gallery validation, processor and metadata-stripping checks, lifecycle and
promotion checks, the exact 114-file preview artifact, and desktop/mobile
browser smoke tests. Pull Request #99 then merged the correction to `main` at
exact commit `8ad9fc5518b12d52dd85e3e1194ddd4677c40639` after its required GitHub
checks passed.

Pull Request #100 merged the 11 September documentation reconciliation to
`main` at exact commit `928269b661b5c58d6ea8a04491bca73bf88cc916` after its
required checks passed. Under later explicit approval, the current processing,
admin, and promotion Worker catalogue was deployed without changing another
Worker or Cloudflare resource.

A fresh Family draft then used a byte-distinct, clearly labelled synthetic
graphic with no real person. Protected workflow run `34587609270` passed the
GitHub App and ruleset preflight, resumed the exact approved draft, and created
and verified both private-staging WebP derivatives. Promotion then failed
closed with `409 staging-object-conflict` before any candidate branch or Pull
Request was created. Its cleanup attempt returned `404 not-found`; it did not
turn missing cleanup state into evidence that R2 or the public host was absent.
Both public Gallery manifests remain empty, and no real media was used.

The failure was caused by a representation mismatch at the promotion boundary.
The processing service had already validated the bytes, hashes, dimensions,
provider version and ETag, exact custom metadata, and the absence of any
defined optional HTTP metadata. Promotion additionally required the metadata
object to contain exactly one enumerable key. Cloudflare's current
`R2HTTPMetadata` shape can enumerate its five standard optional keys with
`undefined` values, so that key-count check rejected the same safe object.

The corrective branch replaces only that brittle key-count condition in the
promotion and approved-media cleanup reads. It accepts the six documented R2
HTTP metadata keys only when `contentType` is the expected `image/webp` and all
five optional values remain undefined. It still rejects wrong content types,
defined cache/language/disposition/encoding/expiry values, unknown keys, extra
custom metadata, altered provider identity, bytes, hashes, or dimensions. The
focused processing-bridge test now presents Cloudflare's full enumerable shape
on every R2 read and passes; it separately proves that a defined cache directive
and an unknown key fail closed before approved-media upload. The promotion
Worker boundary and Wrangler-config tests, repository-safety validation, and
`git diff --check` passed. The complete `pnpm test` suite also passed, including
both-mode CSV and Gallery validation, metadata stripping, promotion, cleanup,
withdrawal and GitHub review boundaries, the exact 114-file preview artifact,
and desktop/mobile browser smoke tests.

The approved promotion correction was merged as Pull Request #101, the
corrected promotion Worker was deployed, and the staged synthetic retry opened
Pull Request #102. See the current launch-check task above for its failed
empty-manifest assumptions, local correction, and pending synthetic cleanup.
Candidate merge, Gallery publication, real media, video, and any other
deployment remain outside scope.

## Completed task: durable photo-review and owner-takedown controls

### Status — merged as Pull Request #89 on 2 September 2026

The material below records the separately completed PR #89, PR #90, PR #92,
PR #93, PR #95, PR #96, and non-production activation history. The current
finalizer status is the section above.

Pull Request #89 merged the reviewed implementation to `main` at exact commit
`9bb7a0e665a4ee83ad3f7f97fc2cf6b1605b050e`. Provider readback on 3 September
confirmed that migrations `0011`–`0012` and the changed admin, processing, and
promotion Workers were activated on 2 September after the earlier status below
was written. No review/invalidation workflow has been dispatched. No real
media, Gallery manifest, candidate Pull Request, or Gallery publication was
created.

The local change adds the missing durable boundary around a photo review Pull
Request. Migration `0011_photo_review_invalidation.sql` records immutable
reservation, open, terminal, and pre-reservation abandonment evidence. The
protected workflow still accepts only one opaque `draft_id`; D1 remains the
source of the inherited Family/Everyone area, race/date/event/distance,
athlete tags, consent, guardian approval, suppression state, storage keys, and
candidate metadata. A candidate stays `candidate-public` while its ordinary
review Pull Request is open. Neither `pr-open` nor `published` becomes a new
reachable application state in this slice.

The reserved-to-open write repeats every mutable candidate, generation,
consent, guardian, suppression, exclusion, publication-intent, revision, and
cleanup check at the SQL write boundary. If withdrawal wins after the service's
fresh read, the review remains reserved, no false `photo-review-opened` audit is
written, and the durable invalidation path remains available.

The recovery order is privacy-first. The service first records an immutable
editorial-removal intent and moves the exact candidate to
`withdrawal-pending`; approved media is then deleted and proved absent before
the runner depends on GitHub. The runner may close and read back only its exact
operation-marked Pull Request. A GitHub outage may therefore leave Pull Request
closure pending, but cannot be used as a reason to keep approved media
reachable. Private staging cleanup remains last. Final `withdrawn` and purge
still require the existing fixed-origin host-absence proof, and consent
withdrawal additionally requires verified private-original deletion. Review
cleanup requests are fixed to the immutable candidate-to-withdrawal result
version; abandonment cleanup uses its immutable result version. Final
`withdrawn` is additionally blocked until both the exact approved-media cleanup
and the receipt-bound private-staging cleanup have completed rows and matching
hash-only tombstones, so a lost response cannot strand staged bytes.

The owner page also gains exact editorial-removal, consent-withdrawal, and
proactive athlete-wide exclusion controls. The athlete control is independent
of the active draft and accepts any current public athlete in the inherited
area, including one with no tagged media yet. Migration
`0012_owner_withdrawal_exclusion_receipts.sql` preserves the original sorted
opaque affected-draft set for exact retries even after drafts are withdrawn or
purged, the public suppression revision changes, or a completed pending row is
removed. D1 stores only public athlete IDs, opaque draft IDs, hashes, and audit
evidence—never names, reasons, or private notes.

The review and invalidation workflows use immutable Action commit pins and the
existing protected `gallery-processing` environment. Worker JSON bodies have
one total bounded read deadline rather than a fresh timeout per stream chunk.
Both new workflows remain undispatched and have no merge, deployment, Pages,
default-branch update, branch deletion, manifest publication, or GitHub
settings capability.

Current provider state must stay separate from this local implementation. A
read-only D1 query confirms migration IDs `11` and `12`, named
`0011_photo_review_invalidation.sql` and
`0012_owner_withdrawal_exclusion_receipts.sql`, were applied at exact remote
time `2026-09-02 17:10:05`. Current Cloudflare deployment readback confirms:

- admin deployment `416ce09e-7860-4626-bfef-8fa4a09411c1`, version
  `d3bf3f92-2b95-421b-8078-2b1b74b1bb81`, serves the owner withdrawal and
  athlete-exclusion controls at 100 percent;
- processing deployment `24a48203-9f2a-4637-98df-19d4dfead640`, version
  `3d264d5f-ae24-4423-926c-8a48a3d250c8`, serves the post-PR-89 eligibility
  implementation at 100 percent; and
- promotion deployment `c699f213-bcd7-4a5e-b9b3-a9cb236a0f36`, version
  `85ada30e-6e80-4839-a843-ac372ac96c52`, serves the reservation, open,
  terminal, abandonment, and invalidation routes at 100 percent.

The retrieved deployed bundles contain the reviewed photo-review route strings.
All three historical upload sessions remain complete; all historical drafts
carry `real_photo_intake_confirmed = 0`, so none can enter the new real-photo
path. The public media Worker, verifier, Access resources, R2 lifecycle rules,
and delivery epoch were not changed during this read-only reconciliation.

The focused completion gate passed after the final race and log-safety
hardening. Focused real-SQLite migration, review service,
promotion Worker, immediate and delayed bridge, GitHub client, owner
withdrawal/exclusion, admin/browser, processing, public-host, and remote-driver
tests all passed. The protected invalidation runner now emits only one fixed
completion status, never draft/review IDs, withdrawal category, consent facts,
athlete facts, branch data, or receipt content. The complete `pnpm test` passed
after that hardening: repository, vendored-library, both-mode CSV/Gallery,
release/export, migration/service, exact 114-file artifact, and responsive
Family/Everyone browser checks all passed. Repository safety and `git diff
--check` passed, with line-ending warnings only. Exact branch diffs for both
public manifests and the shared suppression file are empty. Independent final
reviews found no remaining code, security, public-data, owner-control, or
review-recovery blocker.

Pull Request #90 completed the required full-preview checks and merged the App
permission preflight at exact merge commit
`72d9795dd8eecafa5f3590d96f0b83d1b5e2d633`. Pages run `33683169501` succeeded
for that commit; all 114 public files byte-match their canonical Git blobs and
both Gallery manifests still contain zero items. Ruleset `18119142` was saved
after action-time identity confirmation and read back with one owner-only
Pull-Request bypass, no Gallery App bypass, and the active `update`,
`pull_request`, and required-status-check rules. `main` remained at the exact
merge commit above.

Protected workflow run `33774404669` then exercised a guaranteed-nonexistent
draft. It failed closed before contacting either Gallery service because
GitHub's effective branch-rules API calls the UI's “Restrict updates” rule
`update`, while the merged preflight expected the label `restrict_updates`.
Pull Request #92 corrected that exact API value, passed the required checks,
and merged through the owner-only Pull-Request bypass at exact commit
`eb0c156cad2f675ab57b9d697742674b48510a3f`.

Protected workflow run `33810675318` reached the harmless same-SHA update
probe on that exact commit and GitHub denied the App's update before either
Gallery service was contacted. GitHub represented that denial using its
documented validation response shape rather than either previously observed
top-level policy message. Pull Request #93 added a narrow structured-denial
allowlist, passed the required checks, and merged through the owner-only
Pull-Request bypass at exact commit
`662afc908f0054d05b3549cfe3fd2d1d9fcfe9b6`.

Protected workflow run `33812562806` again proved that GitHub denied the App's
same-SHA update and again stopped before either Gallery service, but the
provider's body still did not match that wording-specific allowlist. Pull
Request #95 replaced that brittle message dependency with exact ruleset and
bypass-list verification, passed the required checks, and merged through the
owner-only Pull-Request bypass at exact commit
`7eab598965a66e717eb4a2839a6cbe0e092e6534`.

Protected workflow run `33814670512` showed that the limited App token can read
the effective `update`, `pull_request`, and required-status-check rules from
ruleset `18119142`, but GitHub withholds the administrative bypass list from
that token. The owner-authenticated release gate has already read back the one
owner-role Pull-Request bypass and no App bypass. The local follow-up therefore
keeps those two proofs separate: the App token must see the three exact
effective rules, receive only a 403/422 denial for the harmless same-SHA
update, and re-read an unchanged `main`; the owner proof supplies the bypass
configuration. Unexpected success, missing or extra effective rules, other
status codes, invalid error bodies, and changed refs still fail closed. The
focused test and `git diff --check` pass; the complete suite is pending before
review. No real media, candidate Pull Request, Gallery publication, video,
DNS, or Cloudflare deployment was created or authorized by any failed-closed
run.

This finalizer branch has not dispatched either finalizer workflow or changed
the separately controlled provider resources.

## Current task: photo-only Gallery go-live implementation bridge

### Status — local implementation finalized 1 September 2026

This isolated branch originally started from exact `origin/main` commit
`a4e9d00380b0b35a478d9988a808d85c2400e5da`, the merge of Pull Request #86.
After Pull Request #87 refreshed the public data and generated private Gallery
catalogue, the branch was safely fast-forwarded with zero overlapping paths to
exact current `origin/main` commit
`1ba7d53c53ab4d9de16ad128218ca887fb1f291a`.
It implements the shortest repository-only photo path that was still missing.
The implementation itself does not mutate remote resources; the separately
approved non-production gates below record the limited Cloudflare state changes
that followed local validation. No public Gallery manifest, merge, or
publication occurred.

The owner page now accepts one real JPEG or PNG photograph and no video. It
hashes the complete file before initiating the upload and sends only extension,
MIME type, byte length, and SHA-256. The original filename is neither sent nor
stored. The page still inherits its exact `?site=family` or `?site=everyone`
area and has no destination selector. Race date, event, distance, and public
athlete IDs still come from the server-built current export catalog; consent,
guardian approval, suppression, pending exclusion, and revision checks remain
fail closed.

Migration `0010_photo_intake_review_bridge.sql` adds the immutable declared
whole-file checksum and explicit real-photo-intake evidence. Existing synthetic
rehearsal rows remain historical and cannot enter the new processing path. The
pinned Sharp/ExifTool processor now has a production photo entry point for JPEG
and opaque PNG bytes. It applies orientation, creates display and thumbnail
WebP derivatives, and scans the finalized output bytes under the existing exact
metadata allowlist. Transparent PNG, other formats, metadata findings, wrong
checksums, wrong dimensions, extra roles, and video all remain rejected.

The processing Worker now exposes one bodyless, service-authenticated
eligibility read. It returns only the opaque draft ID and current state version
after rechecking the complete D1-derived area, race, tag, consent, suppression,
exclusion, upload, checksum, and revision evidence. The promotion Worker now
exposes one bodyless candidate read. It re-runs the existing complete D1 and
approved-R2 proof before returning public-safe candidate data. It does not
accept a site, race, athlete, key, URL, or manifest target from the caller.

The new protected default-branch workflow accepts only `draft_id`. After the
protected `gallery-processing` environment is approved, its local runner bridge
performs the current eligibility read, downloads and independently verifies the
private original, processes and stages the two derivatives, promotes them,
fetches the fresh candidate, generates one inherited-area manifest addition in
memory, and invokes the existing narrow GitHub review client with a short-lived
repository-scoped GitHub App token. It re-reads candidate evidence after PR
creation. If that read fails or consent, suppression, exclusion, revision,
generation, or approved bytes changed, it closes and reads back the exact
operation-marked review PR, retains the deterministic candidate branch for
separately reviewed cleanup, and reports failure. Automatic ref deletion is
deliberately unavailable because GitHub provides no expected-SHA
compare-and-swap for that operation. The client still has no merge,
default-branch update, deployment, Pages, environment, secret, or GitHub-settings
operation. Neither public manifest is edited locally by this bridge.

Focused photo intake, processor, processing, promotion, orchestration,
review-client, admin boundary, and responsive browser checks pass with generated
test bytes only. The complete `pnpm test` also passed during final validation:
repository safety, vendored dependencies, both-mode CSV and Gallery validation,
every focused Gallery service and migration suite, release/export regressions,
the exact 114-file artifact build, and responsive Family and Everyone browser
smoke tests all passed. A subsequent bounded source-length/path hardening change
was followed by the focused photo-review bridge, photo processor, photo-intake,
repository-safety, and diff checks, all passing. Both tracked Gallery manifests
and the shared suppression file remain unchanged; no real media was read or
uploaded.

After the safe fast-forward to exact current `origin/main` above, the complete
`pnpm test` passed again against the refreshed 72-file export bundle: repository
safety checked 258 tracked files, the exact 114-file preview artifact built, and
the responsive Family and Everyone browser smoke tests passed. `git diff
--check` also passed, and the refreshed CSVs, generated catalogue, both public
Gallery manifests, and the shared suppression list have no branch diff.

### Remote lifecycle gate — independently verified 1 September 2026

The remote preflight resolved exactly one approved-media bucket named
`family-running-gallery-approved-dev`. Contrary to the earlier repository
status, its required lifecycle rule was already present, so this run issued no
add, set, remove, or other lifecycle mutation. The Cloudflare lifecycle API
returned exactly two enabled rules: the provider's unchanged default
seven-day multipart-abort rule and one
`gallery-approved-v1-abort-incomplete-1d` rule scoped to exact prefix
`media/v1/`, with only an incomplete-multipart abort after `86400` seconds.
The bucket's dashboard Settings page independently displayed that same rule ID,
prefix, one-day action, and enabled state. A second API read returned the same
two-rule set and exactly one matching approved-prefix rule.

This closes the reviewed lifecycle gate as a verified current-state fact. It is
still delayed orphan-upload containment only: it is not synchronous cleanup,
object deletion, a tombstone, purge permission, or public-host absence proof.
No R2 object, Worker, D1 database, Access resource, GitHub resource, public
manifest, Pull Request, deployment, or publication was changed in this gate.
The focused lifecycle contract, repository-safety validation, diff check, and
complete `pnpm test` all passed after the remote readback and documentation
update; the full run again built the exact 114-file preview artifact and passed
the responsive Family and Everyone browser smoke tests.

### Non-production D1 migration gate — completed 1 September 2026

The exact database `family-running-gallery-dev` was healthy before the gate:
migration history ended at `0009_public_host_verification.sql`, all three
upload sessions were complete, no upload was active, `foreign_key_check`
returned no rows, and `quick_check` returned `ok`. A Time Travel bookmark was
available before the attempted change.

The signed-in D1 dashboard console first applied the two additive columns from
migration `0010`: nullable `declared_sha256 TEXT` with its lower-case SHA-256
check, and required `real_photo_intake_confirmed INTEGER DEFAULT 0` with its
`0`/`1` check. Its one-line parser could not apply SQLite trigger bodies. After
separate approval, Wrangler OAuth was created with only the required user-read
and background scopes plus account-read and D1-write; all unrelated optional
scopes were removed. An ignored temporary SQL file containing only the two
reviewed triggers and standard migration-history insertion passed a local
SQLite guard, immutability, and history proof, completed remotely in one
successful three-query Wrangler operation, and was then removed.

Independent API readback confirms migration ID `10` named
`0010_photo_intake_review_bridge.sql`, both exact columns, both exact triggers
and their guard/abort clauses, three complete and zero active upload sessions,
no foreign-key violations, and `quick_check = ok`. A current Time Travel
bookmark is available. At the close of this D1-only gate, the deployed admin
Worker was still the older version
`7afb4e75-babc-41b9-80ac-3a0d64150be5`; the separately approved deployment
below subsequently replaced it. No Worker, Access, R2 object/rule, GitHub,
media, manifest, Pull Request, deployment, or publication mutation occurred in
the D1 gate itself.

### Non-production admin Worker gate — deployed 1 September 2026

After a successful local dry run, focused admin tests, and repository-safety
validation, Wrangler deployed only `family-running-gallery-admin-dev`. The
current deployment ID is `2a4f2545-3cca-4e75-b7b2-233b25ba3e6d`; exact version
`c411bead-edb5-441b-aa0b-36594ff8a9b8` serves 100% of traffic with deployment
message `Photo-only admin intake after migration 0010`. Independent Cloudflare
API readback confirms compatibility date `2026-08-25`, the hourly
`0 * * * *` cleanup trigger, and exactly these bindings:

- secret text names `ADMIN_ORIGIN`, `OWNER_IDENTITIES`, and `SESSION_SECRET`;
- D1 binding `DB` to exact database ID
  `30e5dd7c-6033-410e-9452-85604d423e58`; and
- R2 binding `PRIVATE_ORIGINALS` to
  `family-running-gallery-originals-dev`.

There is no automation-identity, private-staging, approved-media, public
manifest, GitHub, or other binding. The Access application and owner policy
also remained unchanged at IDs `a7dffe80-2021-4e8f-99e9-08eb01e20ebe` and
`b23b59d1-9548-441c-9b0f-7565a0df3355`. The deploy token was deliberately
limited to user read, background access, account read, Workers Scripts write,
and D1 write.

Both health routes returned `302` to Cloudflare Access without credentials,
proving that anonymous requests still stop before the Worker. The owner then
opened exact `GET /api/browser/health` in a normal Access-authenticated browser
session. Both the supplied screenshot and an independent live-tab readback
showed exact JSON `{"ok":true,"scope":"owner-browser"}` at the protected
Worker URL. The earlier `ERR_BLOCKED_BY_CLIENT` results were therefore local
automation-client failures, not Worker-health failures. This closes the admin
deployment and health gate. At that checkpoint it did not authorize a real-
photo upload while the processing and promotion boundaries below were still
undeployed.

Post-deploy readback reconfirmed migration `0010`, both intake triggers, three
complete and zero active uploads, no foreign-key violations, and
`quick_check = ok`. The private-originals lifecycle still has the enabled exact
`private-originals/v1/` one-day incomplete-multipart abort rule. No processing,
promotion, media, verifier, Access, R2 object/rule, GitHub, manifest, Pull
Request, merge, or publication mutation occurred.

Final local validation passed after this gate: the focused photo-intake admin,
admin-boundary, responsive admin-browser, repository-safety, and diff checks,
followed by the complete `pnpm test`. The full run again passed all Gallery and
release regressions, built the exact 114-file preview artifact, and passed the
responsive Family and Everyone browser smoke tests.

### Non-production processing Worker gate — completed 2 September 2026

The protected GitHub environment `gallery-processing` now exists as exact
environment ID `21053725166`. It requires reviewer `johnkevan88888`, permits
deployments only from exact branch `main`, and initially contained exactly the
three processing connection secrets. The later promotion gate added only the
three equivalent promotion connection secrets described below. Readback found
no environment variables and no deployment associated with this environment,
so no workflow was dispatched.

The processing Access application remains exact ID
`ddd8d815-d4f7-4fe9-8b50-e2f6ab177817` and exact audience
`cb7fffac6eb0754ed55f702948e0c8d475fb67ad47d500bac76bdbdc87ed915d`.
It is hidden from the App Launcher, returns `401` rather than a browser redirect
on failed service authentication, and has one 15-minute Service Auth policy,
`family-running-gallery-processing-service-auth-dev`, exact policy ID
`4a993023-9a6a-44f9-a459-0d80ee6f852e`. That policy has exactly one Include
selector naming the retained processing service token and no Require or Exclude
rule.

Two generated credentials were treated as compromised after their one-time
secret appeared in protected automation output. The first had never been used;
the second had reached only the non-mutating verification route. Both exact
token resources were deleted, neither remains in the Access policy or account
token list, and their values were not written to Git, repository files, D1, or
R2. The final replacement was created without rendering its value, stored
directly in the protected GitHub environment, attached as the policy's only
selector, and copied into the Worker's exact `PROCESSOR_IDENTITIES` secret.
Temporary clipboard and in-memory copies were then cleared. Cloudflare's
current token list contains exactly that one enabled replacement, named
`family-running-gallery-processing-dev-rotated-20260902`, with exact resource
ID `51b5e4b7-6a26-4f3b-8efd-5294be842bf0` and one-year expiry.

Wrangler deployed only `family-running-gallery-processing-dev`. The reviewed
photo-only code deployment created exact version
`4aed8f85-69e1-4737-a29f-2fe5d9736f25`; the final newline-safe identity-secret
update produced current exact version
`f58e0a1f-3ca4-4b66-a81f-9435d9af4f15`, served at 100 percent by exact
deployment `12b739e9-2409-4663-b01d-b716c3650ce2`. Readback confirms
compatibility date `2026-08-28`, no preview version, and exactly these bindings:

- D1 `DB` to `30e5dd7c-6033-410e-9452-85604d423e58`;
- R2 `PRIVATE_ORIGINALS` to `family-running-gallery-originals-dev`;
- R2 `DERIVATIVE_STAGING` to `family-running-gallery-staging-dev`; and
- secret-text names `PROCESSING_ORIGIN` and `PROCESSOR_IDENTITIES`.

There is no approved-media, public-manifest, GitHub, promotion, or owner-session
binding. Anonymous and deliberately wrong-token requests to the exact
eligibility route both returned Access-owned `401`, no redirect, no `Location`,
and `no-store`. The exact replacement token reached the Worker; a deliberately
wrong `POST` returned Worker-owned `405`, `Allow: GET`, no `Location`,
`no-store`, and `{"error":"method-not-allowed"}`. That proves the Access,
identity, origin, route, and exact-binding gates without reading a draft,
querying D1, or touching either R2 bucket. No real media was used.

Post-gate local validation passed the focused processing bridge, processing
rehearsal Worker, Phase D processing configuration, and remote-rehearsal driver
tests. Repository safety passed across 263 tracked files and `git diff --check`
passed with only Windows line-ending notices. The complete `pnpm test` then
passed every Gallery, upload, metadata-stripping, processing, promotion,
fixed-origin, GitHub review-client, release/export, and publication-contract
regression; rebuilt the exact 114-file preview artifact; and passed responsive
desktop/mobile browser smoke checks for both Family and Everyone. Generated
artifacts remain ignored and outside Git.

### Non-production promotion Worker gate — completed 2 September 2026

Wrangler deployed only `family-running-gallery-promotion-dev` at
`https://family-running-gallery-promotion-dev.family-running.workers.dev`.
The reviewed code upload created version
`c83585f9-50d4-47d0-b1df-1859b6847373`; three newline-safe secret updates left
exact current version `44109f3f-53ac-4714-977e-41176656ff40` serving 100 percent
through deployment `8b75b430-d9bf-4f62-8667-a3519033fab1`. Readback confirms
compatibility date `2026-08-29`, no preview, and only these bindings:

- D1 `DB` to `30e5dd7c-6033-410e-9452-85604d423e58`;
- R2 `DERIVATIVE_STAGING` to `family-running-gallery-staging-dev`;
- R2 `APPROVED_MEDIA` to `family-running-gallery-approved-dev`; and
- secret-text names `PROMOTION_ORIGIN`, `APPROVED_MEDIA_ORIGIN`, and
  `PROMOTER_IDENTITIES`.

There is no private-original, manifest, GitHub, owner-session, Pages, or DNS
binding. The promotion Access application is exact ID
`851a36fe-cf8c-4bb8-a663-9827ef2efade`. It is hidden from the App Launcher,
returns `401` rather than redirecting failed service authentication, and has
exactly one attached 15-minute Service Auth policy,
`family-running-gallery-promotion-service-auth-dev`, exact policy ID
`1ca57e85-9bef-40f3-b53d-070ba6c62816`. That policy has exactly one Include
selector, the enabled one-year service token
`family-running-gallery-promotion-dev`, exact resource ID
`550265cb-b3de-4945-9c0d-3bf38c2cca1d`, and no broad identity, Require,
Exclude, or bypass rule.

The one-time credential was captured without rendering either value and stored
directly in the protected environment as
`GALLERY_PROMOTION_ACCESS_CLIENT_ID` and
`GALLERY_PROMOTION_ACCESS_CLIENT_SECRET`; the exact origin was stored as
`GALLERY_PROMOTION_ORIGIN`. The environment therefore now has exactly six
secret names: the three processing names and the three promotion names. The
client identity was also stored only in the Worker's `PROMOTER_IDENTITIES`
secret. Browser and operating-system clipboards and temporary in-memory secret
copies were cleared after verification.

Anonymous and deliberately wrong-token `POST` requests to an impossible but
grammar-valid photo-candidate route both returned Access-owned `401`, no
redirect, no `Location`, and `no-store`. The exact token reached the Worker and
returned Worker-owned `405`, `Allow: GET`, no `Location`, `no-store`, and exact
`{"error":"method-not-allowed"}`. The method gate occurs before any D1 or R2
operation, so this proves the Access, identity, origin, route, and binding
boundary without selecting a draft, reading or writing storage, promoting an
object, or generating a candidate. No real media was used.

### Remaining blockers and next explicit approval gate

- Migration `0010` and the admin, photo-processing, and photo-promotion Workers
  are applied or deployed and independently verified within their separate
  gates. The promotion route has not processed a draft or touched D1/R2.
- The protected `gallery-processing` environment now holds exactly eight secret
  names: the six processing/promotion connection names plus
  `GALLERY_REVIEW_APP_ID` and `GALLERY_REVIEW_APP_PRIVATE_KEY`. GitHub App
  `family-running-gallery-review-jk`, exact App ID `4806546`, is installed as
  exact installation `158539230` on only
  `johnkevan88888/family-running`. Its repository permissions are exactly
  Contents read/write, Pull requests read/write, and mandatory Metadata
  read-only; it has no webhook, event subscription, OAuth, device-flow,
  Actions, administration, environments, secrets, or Pages authority.
- Exactly one GitHub App private key remains, fingerprint
  `SHA256:Zeau8e8dR2fs1VHeMVlhaXdaalQ7hwgJ4kRrL4Og4fg=`. The protected
  environment accepted that key before the downloaded PEM was deleted from
  the owner's supplied OneDrive path. Two earlier remote keys whose downloads
  were unusable were then deleted. No private-key bytes were printed or added
  to the repository.
- Readback of active `main` ruleset `18119142` confirms required Pull Request
  and `Test static site` rules and no bypass actor. This blocks a direct App
  update today, but it does not make an eventual App-authored Pull Request
  merge impossible after checks pass. The current local branch now adds a
  fail-closed preflight before the first processing request. It requires the
  App token to see the exact `restrict_updates`, Pull Request, and status-check
  rules, submits only a same-commit `main` ref probe, accepts only a rules-owned
  denial, and re-reads the unchanged ref. This preflight is not on `main` and
  has not run remotely. The promised installation-token proof therefore remains
  open and must be completed before any photo workflow dispatch.
- Local post-change validation passed the new GitHub permission-boundary suite,
  the photo-only review bridge suite, repository safety across 263 tracked
  files, and the complete `pnpm test` run. The full run again passed all Gallery,
  upload, metadata-stripping, processing, promotion, fixed-origin, GitHub review,
  CSV/export, release, artifact-isolation, and responsive Family/Everyone
  browser checks; the preview artifact remained exactly 114 files. Generated
  screenshots and artifacts remain ignored. `git diff --check` passes with only
  Windows line-ending notices.
- A fresh filesystem check confirms the supplied local PEM path remains absent.
  A later repeat of the protected-secret-name list was unavailable because the
  cached GitHub CLI token had expired and returned `401`; the earlier successful
  eight-name storage/readback remains the credential evidence. The next remote
  GitHub gate therefore needs the signed-in browser or one CLI reauthentication.
- No real-media consent review, upload, promotion, candidate branch, Pull
  Request, preview, merge, or publication has occurred. R2 absence remains
  insufficient to prove public-host absence; the generation-bound fixed-origin
  verifier remains mandatory for withdrawal and purge.
- Video remains intentionally outside this slice.

The GitHub App creation, one-repository installation, protected credential
storage, local-key deletion, and unusable-key cleanup gates are complete. The
next explicit approval gate is one consolidated permission-and-synthetic-review
gate: review and merge this preflight-only repository change; change the `main`
ruleset to `restrict_updates` with only the owner permitted to merge through a
Pull Request and the App excluded from bypass; use the short-lived installation
token to prove the exact rule applies, the same-commit update is denied, and
`main` is unchanged; only then run one fully reconciled synthetic photo through
the existing pipeline to an unmerged one-file manifest-candidate Pull Request.
That gate must still forbid real media, merging the generated candidate, Pages
deployment, and publication.

## Current task: fixed-origin public-host verification for Gallery takedown

### Status — 31 August 2026

Pull Request #84 merged the photo-promotion and approved-storage-cleanup
foundation to `main` at exact commit
`4b6c7be70d77ce389f7ee9a5b103858cd31ff55b`. The Pages artifact and production
site were then verified against that exact commit: all 114 published files,
including the 72 manifest-listed CSVs, byte-matched; Family and Everyone both
rendered; and both public Gallery manifests remained empty. This proves the
static release only. At that checkpoint, migrations `0007` and `0008`, the
promotion service, the approved-media lifecycle rule, and all public-media
operations remained undeployed.

The next safety slice is implemented and fully locally validated in this source
change, based exactly on that verified `main`.
Migration `0009_public_host_verification.sql` and the accompanying code make
public-host absence a separate, stronger fact than approved-R2 absence. They do
not add a destination selector or change the established inherited-area,
race/date/event/distance, public-athlete-ID tagging, consent/guardian,
metadata-stripping, external-media, storage-key, suppression, or whole-item
exclusion contracts.

Each photo promotion now creates one immutable public generation containing
exactly two targets—`photo-display` and `photo-thumbnail`—bound to the fixed
approved origin, candidate state version, object-key hashes, public-URL hashes,
and expected SHA-256 values. Generations survive approved-storage cleanup so
every URL that may ever have been public remains enumerable until an approved
parent-draft purge. A permanently retired approved-key hash cannot be reused by
a later generation or another draft.

The delivery boundary now has append-only media-delivery epochs. An epoch binds
the exact HTTPS media origin, delivery-contract header, deployed media Worker
version, fixed configuration hash, and one synthetic WebP witness. Only an
explicitly registered and activated next epoch can become current. A new
generation, withdrawal cycle, or delivery-epoch activation invalidates older
host-absence evidence.
The compatibility scalar `host_deletion_confirmed` is reset by migration `0009`
and may become true again only in the same transaction that appends a complete
receipt for the current generation set and current epoch.

The non-production read-only media Worker has only `APPROVED_MEDIA`, plus
Cloudflare version metadata. Recognized delivery responses carry the exact
contract and Worker-version headers. A fixed 28-byte synthetic WebP at its
content-addressed witness key is the proof that the public front door reaches
the intended Worker version and approved bucket. Witness responses and all
failure responses are `no-store`; ordinary immutable media retains the existing
short revalidation policy. Missing or malformed delivery proof fails closed.

A fifth, service-only public-host-verifier Worker has D1 and fixed scalar
configuration only—no R2 binding, original, staging, manifest, GitHub, deletion,
or caller-selected host/key route. Its one fixed `POST` route accepts only an
opaque draft ID, expected state version, and idempotency key. The complete
inbound JSON body—not each chunk separately—has one five-second default
deadline, capped at 30 seconds for a test override; a stalled read or stalled
cancellation fails before D1 or public-host fetch. D1, not the caller, derives
the purpose: `withdrawal` only from a current editorial, athlete-exclusion, or
consent-withdrawal intent, and `retention-expiry` only from a rejected or
processing-failed draft with no withdrawal intent and the exact approved
retention tombstone.

Before network checks the verifier reserves every historical approved-key hash.
The permanent reservation lineage is the exact key, promotion, and draft hash.
Its first verification, cycle, idempotency, actor, and time remain immutable
audit facts, while a stronger current intent may invalidate the old receipt and
start a new cycle, and a rotated authorized service identity may recover against
that same lineage. The database still rejects a same-actor fork of one cycle and
reuse of an idempotency key for a different cycle. The verifier then uses
credential-free, no-store/no-cache, redirect-manual `HEAD` and `GET` requests
against only the configured public media origin. An exact witness `HEAD`/`GET`
runs first, then every historical target must return the contract-marked,
current-version, empty-body `404` for `HEAD` and `GET`; the witness is proved
again before a final `HEAD` of every target. A redirect, cached or credentialed
path, generic `404`, wrong binding, wrong witness, changed Worker version,
response body, timeout, or live object cannot become absence evidence.

The final append-only receipt is current only while its D1-derived purpose,
purpose evidence, withdrawal cycle, state version, complete historical
generation/target set, cleanup evidence, fixed origin, and current delivery
epoch still match. A true zero-history draft uses the two witness passes and a
canonical empty set without inventing a URL or reservation; any draft with
historical generations must instead carry exact proof for every retained
target. For a withdrawal-purpose receipt, the legacy
`host_deletion_confirmed` scalar becomes `1` only in the same final transaction.
For a retention-expiry receipt, the successful API still reports
`hostDeletionConfirmed: true` because public-host absence was verified, while
that withdrawal-compatibility scalar deliberately remains `0`; the current
receipt is instead bound to the exact approved retention-tombstone evidence.
Withdrawal and consent withdrawal consume the former. A rejected or
processing-failed retention purge consumes the latter and still requires the
existing private-original deletion and retention-tombstone gates. The permanent
hash-only receipt survives parent-draft purge.

Focused delivery-contract, media-boundary, storage-key, migration, verifier,
combined-bridge, timeout, retention, purge, and security checks pass. The real
SQLite bridge forces the final withdrawal scalar statement to fail, proves the
same transaction rolls back target proof, witness proof, and final receipt while
leaving only the resumable attempt and permanent reservations, then proves the
exact retry commits once. The final post-documentation `pnpm test` passes:
repository safety, vendored dependencies, both-mode CSV and Gallery validation,
every focused Gallery service and migration suite, release/export regressions,
the exact 114-file artifact build, and responsive Family and Everyone browser
smoke tests all pass. Two independent final security reviews report no blocker.
The tracked public manifests and suppression file are unchanged, and no real
media or public candidate has been created.

Pull Request #85 carries this source integration through the standard preview
path because `package.json` is conservatively treated as a publishing-control
file. Its initial no-visual classification was rejected before tests ran, then
corrected without weakening the release gate.

### Non-production D1 migration deployment — 31 August 2026

With separate owner approval for this database step only, forward migrations
`0007_photo_promotion.sql`, `0008_photo_promotion_cleanup.sql`, and
`0009_public_host_verification.sql` were applied in order to the existing
non-production Gallery D1 database from exact merged source commit
`693383ba03380b6e8d846e26fcd79b1cad5059f6`. Before mutation, Wrangler reported
exactly those three files pending after `0001`–`0006`; the database had zero
foreign-key violations and zero legacy true `host_deletion_confirmed` values.
Cloudflare Time Travel recovery bookmarks were captured before and after the
operation without adding them to the repository.

Wrangler reported all three migrations successful and now reports no pending
migrations. Independent remote checks found all 15 expected new tables, six
named indexes, two views, and all 93 distinct migration safety triggers. Every
new promotion, cleanup, delivery-epoch, generation, retirement, proof, and
receipt table remains empty; both receipt views return zero rows; the legacy
host-confirmation scalar remains zero; `PRAGMA foreign_key_check` returns no
rows; and `PRAGMA quick_check` returns `ok`. The database now has 34 tables.
Focused local public-host-migration, full processing-bridge, and promotion-
Worker boundary tests also passed immediately before the remote application.

This approval and deployment changed D1 schema only. It did not deploy or
replace a Worker, upload the synthetic witness, register or activate a delivery
epoch, create Access resources, apply an R2 lifecycle rule, create approved
media, edit a manifest, open a Pull Request, or publish anything. The new
database boundary therefore remains deliberately fail closed: there is no
current delivery epoch and no current public-host-absence receipt.

### Non-production media Worker deployment — 31 August 2026

With separate owner approval for the second rolling gate only, the reviewed
read-only media Worker was deployed from the exact merged Worker source at
`693383ba03380b6e8d846e26fcd79b1cad5059f6` to
`https://family-running-gallery-media-dev.family-running.workers.dev`.
Wrangler's strict deployment check succeeded. The active deployment routes
100% of traffic to exact Worker version
`cf327eb6-6ba6-46e4-a5da-8e3f541afb8e`; the previous exact rollback version
`37180326-c31d-4872-9ab6-2c601abd41ad` remains available.

Before deployment, the ignored local configuration was reconciled to the
reviewed example by adding only `MEDIA_VERSION`. Generated binding types and
the dry-run bundle proved exactly two runtime bindings:
`APPROVED_MEDIA` for the existing approved derivative bucket and
`MEDIA_VERSION` for Cloudflare Worker version metadata. The 9.18 KiB bundle
passed the focused media-delivery contract and promotion-configuration tests;
its local startup profile recorded zero active CPU time. Cloudflare's version
record independently confirms only the `fetch` handler, compatibility date
`2026-08-25`, and those exact two bindings. The deployed script ETag is
`b544ea5adbd555852399065627fed86cc3055d116de6ee437a1e6824c57b4d79`.
Using the reviewed newline-delimited epoch formula over exact origin, contract,
version, witness key, witness digest, byte count, and content type gives fixed
configuration hash
`01dd06bfa9f40cc82b0989bec1d7a30cc92c3462dea4e041cf287b7d4fcace08`.

Credential-free public-front-door `HEAD` and `GET` probes against both a
canonical absent media key and the fixed absent witness key returned empty
`404` responses with `Cache-Control: no-store`, contract
`approved-media-v1`, and the exact new Worker version header. Root and
query-bearing paths returned generic `404` responses without proof headers;
`POST` to a canonical key returned `405`, `Allow: GET, HEAD`, and the same
version-bound proof headers. No redirect or response body appeared.

The complete post-deployment documentation `pnpm test` passes, including
repository safety, both Gallery modes, upload/tagging/consent/exclusion
contracts, media delivery, promotion and public-host verification, exact
artifact isolation, and responsive desktop/mobile browser smoke tests.

This step deployed code and version metadata only. It did not upload the
synthetic witness, register or activate a delivery epoch, create Access
resources, deploy the verifier, apply the approved-media lifecycle rule, deploy
the promotion Worker, create approved media, edit a manifest, open a Pull
Request, or publish a Gallery item, manifest, or static-site change. The next
separately approved rolling gate is the fixed 28-byte witness upload and
independent byte/hash verification.

### Non-production synthetic delivery witness — 31 August 2026

With separate owner approval for the third rolling gate only, exactly one fixed
synthetic object was uploaded to the existing non-production approved-media R2
bucket. Before mutation, the bucket-level counter reported zero objects and zero
bytes, a direct remote read proved the exact key absent, credential-free
`HEAD` and `GET` returned the expected proof-marked empty `404`, the active
deployment still routed 100% to media Worker version
`cf327eb6-6ba6-46e4-a5da-8e3f541afb8e`, and D1 had zero delivery epochs,
activations, current epochs, or public-host-absence receipts.

The witness was generated from the repository's pinned Sharp `0.35.2` and
libvips `8.18.3` contract: a one-pixel transparent lossless WebP of exactly 28
bytes. Its SHA-256 is
`54bdb34ea423475fe0544cacbf32ab4f7e75846b5f25f1296e9bb2d157cd9f77`, and
the only uploaded key is
`media/v1/54bdb34ea423475fe0544cacbf32ab4f7e75846b5f25f1296e9bb2d157cd9f77/display.webp`.
The R2 upload supplied `Content-Type: image/webp` and `Cache-Control: no-store`.

An independent direct R2 download and a separate credential-free public Worker
download were each 28 bytes, matched the source byte-for-byte, and produced the
same SHA-256. Public `HEAD` and `GET` returned `200`, `Content-Type:
image/webp`, `Content-Length: 28`, `Cache-Control: no-store`, contract
`approved-media-v1`, exact Worker version
`cf327eb6-6ba6-46e4-a5da-8e3f541afb8e`, and no redirect. A separate canonical
absent key still returned the proof-marked empty `404` for both methods. The
bucket-level aggregate counter still reported its earlier zero values
immediately after the successful exact-object reads, so that lagging aggregate
was not used as object-presence or absence evidence.

The post-upload D1 check still found zero delivery epochs, activations, current
epochs, and receipts, and the Worker deployment remained unchanged. This gate
did not register or activate an epoch, create Access resources, deploy the
verifier or promotion Worker, apply a lifecycle rule, create a real or approved
Gallery derivative, edit a manifest, open a Pull Request, or publish a Gallery
item, manifest, or static-site change. The next separately approved rolling
gate is registration and activation of the exact matching delivery epoch.

### Non-production delivery epoch 1 — 31 August 2026

With separate owner approval for the fourth rolling gate only, delivery epoch
`media_delivery_epoch_dev_0001` was registered and activated in the existing
non-production Gallery D1 database. A fresh read-only preflight first
reconfirmed that the exact media Worker deployment still routed 100% to version
`cf327eb6-6ba6-46e4-a5da-8e3f541afb8e`; the witness and canonical absent
control still passed credential-free public `HEAD` and `GET` checks; all epoch,
activation, current-epoch, generation, proof, and receipt counts remained zero;
there were no pending migrations or foreign-key violations; and
`PRAGMA quick_check` returned `ok`. A Time Travel recovery bookmark was captured
immediately before the write and kept out of the repository.

The exact epoch values were independently recomputed from the reviewed bridge
formulas. Sequence `1` has epoch hash
`6b26d6226b5f78a4e8da0e478b3708accc6e1163b0a1952ace23110e112a05e3` and
configuration hash
`01dd06bfa9f40cc82b0989bec1d7a30cc92c3462dea4e041cf287b7d4fcace08`.
That configuration binds only the fixed HTTPS media origin, contract
`approved-media-v1`, exact Worker version, fixed content-addressed witness key,
its 28-byte SHA-256, and `image/webp` type. The actor hash derives from the
non-personal operational label `media-delivery-epoch-dev-actor-0001`; no owner
email, account identifier, credential, or private media fact was stored.

The registration, activation, and singleton current-epoch pointer were first
rehearsed against all nine real migrations. They were then sent as one
all-or-nothing D1 SQL-file ingestion. The registration committed at
`2026-08-31T14:17:17.510Z`; activation receipt
`5cf9b591ee484d80f89b995bb74a035cb2bd077dabae5ddf010ba494a34351ef`
committed exactly one millisecond later, with no previous epoch. The current
pointer matches that activation byte-for-byte. Independent primary-database
postflight reads found exactly one epoch, one activation, and one current
pointer; zero public generations, host-absence receipts, or true legacy host-
deletion confirmations; no foreign-key violations; and `quick_check: ok`.
The ingestion's final recovery bookmark matched the separately retrieved
post-write bookmark.

After activation, credential-free public `HEAD` and `GET` checks again returned
the exact no-redirect Worker version and contract. The witness remained a
28-byte `image/webp` whose downloaded bytes matched SHA-256
`54bdb34ea423475fe0544cacbf32ab4f7e75846b5f25f1296e9bb2d157cd9f77`;
the canonical absent control remained a proof-marked empty `404`. This gate
changed only append-only D1 delivery-proof state. It did not create Access
resources, deploy the verifier or promotion Worker, apply a lifecycle rule,
create real or approved Gallery media, edit a manifest, open a Pull Request, or
publish anything. The next separately approved rolling gate is the narrow
verifier Access service identity and policy.

After the status and protocol documents were reconciled, the complete
`pnpm test` suite passed: repository safety checked 255 tracked files; all
Gallery upload, tagging, consent, suppression/exclusion, processing, promotion,
delivery-witness, public-host-verifier, lifecycle, manifest, and administration
contracts passed; the exact 114-file public artifact remained isolated; and
Family and Everyone responsive browser smoke tests passed. The generated local
witness and verification downloads, plus the ignored epoch-rehearsal SQL,
database, and logs, were removed after validation. At that checkpoint, the four
witness/epoch documentation changes remained local and uncommitted; nothing was
pushed or opened as a Pull Request by this gate.

### Non-production verifier Access boundary — 31 August 2026

With separate owner approval for the fifth rolling gate only, one dedicated
Cloudflare Access service identity and one exact-host application/policy pair
were created for the still-undeployed public-host verifier. A complete read-only
preflight first proved that the account had exactly the retained owner and
parked processing applications, zero service tokens, no public-hostname,
wildcard, or account-wide Access application, and no Worker or Access resource
matching the planned verifier name or hostname.

The first generated token was never attached to a policy, but its one-time
secret appeared in browser diagnostic output. Work stopped before application
creation. After fresh explicit approval, that credential was deleted and an
independent Access API list proved both its ID and name absent and the account
back at zero service tokens. A replacement was then generated without rendering
credential-bearing controls or values. At gate completion, its secret existed
only in the protected task-local browser session; it was not written to Git,
D1, Wrangler variables, the filesystem, command history, or task output.

The retained application is named
`family-running-gallery-public-host-verifier-dev - exact host` and protects only
`family-running-gallery-public-host-verifier-dev.family-running.workers.dev` as
one public-hostname destination. It is hidden from the App Launcher, is
configured to return `401` for failed Service Auth, and has a 15-minute
application session. At that provisioning checkpoint, its one policy,
`family-running-gallery-public-host-verifier-service-auth-dev`, is
Service Auth (`non_identity`) at precedence `1` and includes only the exact
replacement service-token resource, with no Require or Exclude rules. Although
Cloudflare's dashboard created that policy as reusable, independent API reads
proved it is attached only to the verifier application. At creation, the
dashboard dialog's shortest displayed token duration was one year (`8760h`), so
the token was temporary by operational intent and scheduled for deletion after
the separately approved rehearsal. The API then reported it enabled. At this
pre-use provisioning checkpoint, a GraphQL Access-login query covering the
interval from its exact creation time through postflight found zero account
events and zero verifier events.

Postflight Access reads found exactly three applications, one service token, and
two reusable policies. The owner application still has only its original owner
policy, while the processing application still has zero policies. The verifier
Worker itself remains absent. An immediate credential-free request observed
Cloudflare's public "nothing here yet" fallback for an undeployed Worker; that
literal response is neither a stable contract nor an Access-enforcement proof.
Immediately after a separately approved verifier deployment, no-credential,
wrong-credential, exact-credential, browser-identity, route, binding, and
audience checks must pass before any D1-mutating rehearsal is authorized.

This gate did not deploy a Worker, invoke the replacement credential, mutate D1
or R2, apply a lifecycle rule, create or promote media, edit a manifest, create
a GitHub resource, open a Pull Request, merge, or publish anything.

After the Access documentation was reconciled, the complete `pnpm test` suite
passed again: repository safety checked 255 tracked files, the exact 114-file
public artifact remained isolated, and responsive Family and Everyone browser
smoke tests passed. The five documentation changes remain local and uncommitted.

### Non-production verifier deployment and Access proof — 31 August 2026

With separate owner approval for the sixth rolling gate only, the fixed
public-host verifier was deployed and its effective Service Auth boundary was
proved without invoking the `POST` route or mutating D1. A read-only preflight
first reconfirmed that the verifier Worker was absent, its exact Access
application/policy/token were intact and unused, the other three Workers were
unchanged, no custom Worker domain or route existed, and D1 still had one active
delivery epoch with zero generations, verification attempts, proofs, receipts,
or true legacy host-deletion confirmations.

The first live deployment command used an isolated Wrangler profile that did
not carry a non-interactive API token. It failed before upload; an immediate
Workers API read confirmed that the verifier was still absent and the account
still had three Workers. The successful retry used the existing authenticated
Wrangler profile with disk logging and telemetry disabled. It deployed version
`6ba9af24-6123-480b-8e6f-980a742348dc`. An independent API read found that the
active deployment referenced only that version and assigned it 100% of traffic.
The deployed settings have compatibility date `2026-08-30`, flag
`global_fetch_strictly_public`, and exactly ten bindings: one D1 binding plus
nine reviewed plain-text verifier/media contract variables. There is no R2,
service, secret, or unexpected binding. The `workers.dev`
hostname is enabled, preview URLs are disabled, and the verifier has zero custom
domains and zero zone routes.

The Access proof used three independent, stateless, cookie-free `GET` requests
to the exact service draft route. No credentials returned `401`; the exact
Client ID with a deliberately wrong secret also returned `401`; and the exact
credential pair passed Access and reached the fixed Worker, which returned its
expected `405` with `Allow: POST`, `Cache-Control: no-store`, JSON content type,
and exactly `{"error":"method-not-allowed"}`. All three responses stayed on
the exact URL with no redirect and no `Location` header. A separate navigation
in the current signed-in browser, without service credentials, stayed on the
exact route and rendered Cloudflare Access's `Forbidden` page with status
`401`, rather than reaching the Worker-owned `405`; a normal browser identity
therefore cannot bypass the service-token policy. The retained service token's
API `last_seen_at` advanced to `2026-08-31T17:17:35Z` during the controlled test
window, consistent with token use. The distinctive Worker-owned `405` is the
positive authentication proof. No replacement credential or Access assertion
value was printed during this deployment/proof gate. No credential, generated
Client ID, application audience, or Access resource identifier was written to
the repository.

The safe `GET` method exits before request-body parsing, the service operation,
or any D1 call. A post-proof primary-database audit found exactly one epoch, one
activation, and one current-epoch pointer; zero generations, targets,
verification attempts, retirement reservations, target proofs, witness proofs,
receipts, or true legacy host-deletion confirmations; zero foreign-key
violations; and `quick_check: ok`. Every query reported zero rows written. A
final Cloudflare API read reconfirmed four Workers, an active deployment that
assigned 100% of traffic to the exact verifier version, preview URLs off, no
custom domains or routes, and the unchanged exact-host Service Auth
application/policy/token relationship.

After the deployment evidence and protocol documents were reconciled, the
focused public-host-verifier suite and complete `pnpm test` suite passed.
Repository safety checked 255 tracked files; the Gallery upload, tagging,
consent, whole-item exclusion/suppression, metadata-stripping, processing,
promotion, delivery, verifier, lifecycle, manifest, and administration
contracts all passed; the exact 114-file public artifact remained isolated; and
responsive Family and Everyone browser smoke tests passed. The exact one-use
deployment directory was then removed after a validated-path check. A redacted
diff scan found no credential, generated Client ID, Access audience/resource
identifier, account/database identifier, or email value. Only these five
documentation files remain modified; nothing is staged or untracked.

This gate did not run a credentialed `POST`, create any D1 rehearsal record,
change R2 or its lifecycle rules, deploy the promotion Worker, create or promote
media, edit a public manifest, create a GitHub resource, open or merge a Pull
Request, deploy the static site, or publish a Gallery item, manifest, or
static-site change. The next separately approved gate is the synthetic
D1-mutating public-front-door, canonical zero-generation editorial-removal
withdrawal, and guarded purge of that withdrawn fixture after its approved
retention-expiry tombstone. The approved-prefix lifecycle rule and the promotion
Worker remain later, separate gates.

### Public-host rehearsal preflight and scope reconciliation — 31 August 2026

A fresh read-only preflight for that rehearsal passed. It reconfirmed the exact
media and verifier deployments, exact-host Service Auth boundary, fixed witness
and canonical absent control, active sequence-`1` delivery epoch, and unchanged
zero-generation D1 baseline. The approved-media bucket still contains only the
fixed witness. No credentialed `POST`, D1 write, R2 mutation, Worker deployment,
or epoch activation occurred during this preflight. A narrow, one-use remote
driver is being implemented and reviewed before the first mutating request.

The first live driver preflight then failed closed before mutation with D1 error
`7500: too many columns in result set`: its single snapshot returned 104
columns. The driver now sends one atomic two-statement D1 batch instead, with
two disjoint 52-column result sets. It requires exactly two successful one-row
results, validates each part against its exact key set, rejects collisions, and
only then validates the exact merged snapshot. The focused driver, migrations,
real verifier-service/SQLite lifecycle, JavaScript syntax, and diff checks pass.
No D1, R2, Worker, Access, epoch, or manifest state was changed while diagnosing
or correcting this read-only provider-limit failure.

The current live deployment is sufficient to prove the Access boundary, the
fixed witness/front door, the canonical zero-generation editorial-removal
withdrawal, and guarded purge of that withdrawn fixture using an approved
retention-expiry tombstone. This remains a withdrawal-purpose verifier receipt;
it is not a remote retention-expiry-purpose proof. Reaching a genuine rejected
or processing-failed retention-purpose fixture safely requires real synthetic
private upload/processing evidence, and must not be fabricated directly in D1.
That retention-purpose path remains locally tested. The rehearsal also cannot
turn the existing redirect, cache, wrong-binding, or historical-target fault tests
into remote evidence: those cases currently use injected local test doubles,
and a zero-generation draft has no historical media target to probe.

Any live fault exercise therefore needs its own reviewed fault/rotation harness
and separate explicit approval to deploy changed media/verifier configuration.
Restoring media code after such a deployment would produce a new deployed media
version, which must be bound by a new sequential delivery epoch before the
verifier can trust it. Epoch activation is an irreversible forward ledger
change even when Worker code is restored; the current schema does not delete or
roll the ledger back to epoch `1`. No epoch rotation is part of the present
zero-generation rehearsal.

### Completed zero-generation public-host withdrawal rehearsal and Access cleanup — 31 August 2026

After separate owner approval, the one-use driver completed the synthetic
zero-generation editorial-withdrawal rehearsal against the unchanged deployed
media and verifier Workers. The original one-time Access secret was no longer
available, so the exact temporary service token was rotated before use; that
immediately invalidated its old secret. The replacement credential was used only
for this rehearsal. It was not written to Git, a configuration file, D1, or R2.
Because the replacement secret was visible once in protected browser-automation
output, the token was treated as spent and deleted during the same approved
cleanup.

The live sequence failed closed at every early boundary. A stale request
returned `409 state-or-generation-drift` without a D1 change. The exact current
request created one withdrawal-purpose, canonical-empty-set public-host receipt,
and an exact retry replayed that same receipt rather than creating another.
Before that receipt, the compatibility scalar, withdrawal, and purge were all
blocked. After it, withdrawal could proceed, but purge remained blocked first
without the permanent tombstone and then without the private-original deletion
proof. Only after those two later facts existed did the guarded purge succeed.
No media object or historical public target was created for this zero-generation
fixture.

The final primary-D1 snapshot contains zero operational rehearsal drafts,
publications, verifications, witness proofs, generations, targets, reservations,
or current receipts. It deliberately retains one permanent hash-only absence
receipt and one permanent hash-only tombstone, with the delivery epoch still at
sequence `1`; fixture identity fields are null. `PRAGMA foreign_key_check`
returned no rows and `PRAGMA quick_check` returned `ok`. Recovery bookmarks were
captured before and after the rehearsal and kept out of Git; their values are not
recorded here.

Independent postflight checks found the media and verifier Worker versions and
bindings unchanged. The approved-media bucket still contains exactly the fixed
28-byte witness at its original key, version, ETag, timestamp, and byte count.
Credential-free witness `HEAD`/`GET` still returned the exact proof-marked `200`,
and the canonical absent control still returned the proof-marked empty `404`.
Both public Gallery manifests remain empty.

The temporary Service Auth policy was then detached from the exact-host verifier
application and saved before the reusable policy and service token were deleted.
Cloudflare dashboard confirmations and independent Access API reads found all
three pre-existing applications still present: the verifier and processing
applications each have zero policies, while the owner application retains its
one unchanged owner policy. The rehearsal policy and token are absent, the
account has no service tokens, and the verifier application is deliberately
parked fail closed for a later separately approved use.

This live proof covers the fixed witness/front door and the canonical
zero-generation withdrawal path only. It does not turn the injected redirect,
wrong-binding, or historical-target tests into live evidence, and it is not a
retention-expiry-purpose proof. The latter still requires a real synthetic
private upload/processing lineage rather than direct D1 fabrication. No Worker
was deployed, no R2 object or lifecycle rule was changed, no promotion service
was enabled, and no manifest, GitHub, Pull Request, merge, Pages, or production
publication state changed during this rehearsal or cleanup.

### Deliberate deployment blockers and handoff

The approved non-production D1 schema step is complete through migration
`0009`, and the modified media Worker is deployed and proved at exact version
`cf327eb6-6ba6-46e4-a5da-8e3f541afb8e`. Its fixed synthetic witness is now
uploaded and independently byte-verified. Matching delivery epoch
`media_delivery_epoch_dev_0001` is registered and active as sequence `1`. The
narrow verifier Access application, replacement service identity, and exact
Service Auth policy were created and read back through the Access API for the
approved rehearsal. The verifier is deployed at exact version
`6ba9af24-6123-480b-8e6f-980a742348dc`; the no/wrong/exact credential matrix was
proved without a D1 write. The synthetic zero-generation withdrawal rehearsal
then passed, and its temporary policy and token were removed. The verifier
application remains installed with zero policies.

Remote work requires separate approval for each mutation and must use a
reviewed rolling order. The completed steps were applying forward
D1 migrations `0007`–`0009`, deploying the exact media Worker with version
metadata, uploading plus byte-verifying only the fixed synthetic witness, and
registering plus activating the exact matching delivery epoch, followed by the
narrow verifier Access boundary, fixed verifier deployment, and non-mutating
Access proof. The current-deployment synthetic fixed-origin witness, canonical
zero-generation editorial-removal withdrawal, and guarded purge of that
withdrawn fixture have also passed, followed by exact Access cleanup.
A genuine retention-expiry verifier-purpose rehearsal remains local until a
synthetic private upload/processing path creates the required terminal evidence;
D1-only fabrication is forbidden. Redirect, cache, wrong-binding, historical-
target, and real epoch-
rotation faults remain locally injected tests until a separate fault/rotation
harness, deployments, and append-only epoch change are reviewed and explicitly
approved. The exact live media Worker version ID must be confirmed before any
future epoch is activated. Failure at any future step remains closed and does not
authorize a scalar, withdrawal, tombstone, purge, promotion, Pull Request, or
publication.
The next separately approved gate is applying and independently verifying the
one-day `media/v1/` incomplete-multipart lifecycle rule. Deploying or granting
Access to the promotion Worker remains a later, separate gate.

The tracked one-day, `media/v1/` incomplete-multipart lifecycle requirement is
only crash containment for an R2 create whose response was permanently lost.
It is not synchronous cleanup evidence and cannot permit a tombstone or purge.
That rule has not been applied or verified remotely. A lost create response
therefore remains in D1 `admitting`, and cleanup continues to fail closed even
after a later provider lifecycle pass.

With the public-host proof independently validated and remotely rehearsed, the
remaining review-path work is a read-only candidate
retrieval/orchestration boundary and a protected
default-branch workflow accepting only one opaque `draft_id`. It must retrieve
a fresh candidate immediately before repository mutation, recheck the service
state after that mutation, and close or block review after a later consent
withdrawal or athlete exclusion. Creating or
installing the repository-scoped GitHub App, creating the protected environment,
or changing `main` rules remains a separate external approval. Before any App
installation, the remote rules must prove an App token is denied both a direct
`main` update and a Pull Request merge; local absence of a merge API is not by
itself a cryptographic permission boundary. The first remote checkpoint remains
one synthetic photo and an unmerged rehearsal Pull Request. Applying the
lifecycle rule, changing or deploying a Worker, creating new Access
credentials/policies, or repeating a remote rehearsal requires fresh explicit
approval. Real family media, video, merge, production
publication, and DNS changes remain out of scope.

## Current task: keep routine data refreshes independent of Gallery changes

### Status — 29 August 2026

A tooling repair is implemented locally on
`codex/data-update-gallery-catalog`, based on current `origin/main` at
`f5a7592502da91b255c0d75c97cbb16578437a98`. A real routine refresh promoted
all 72 validated CSVs successfully but then stopped because the newly tracked
private Gallery catalogue was stale. The workbook export, staged bundle, and
promotion were not at fault: the Gallery catalogue is generated from the export
manifest, shared athlete results, and both age-grade standards files, while the
guided updater still assumed that only the CSV paths could change.

The updater now regenerates that exact catalogue after promotion and before the
full suite. It permits no other Gallery path, includes the generated bytes in
the tested-diff fingerprint, requires the exact 72-CSV-plus-catalogue working
and staged file set, and stages both together. The Pull Request release-path
gate uses the same single generated path, requires it for a lightweight data
refresh, and continues to reject unrelated Gallery, code, schema,
configuration, or workflow changes. The catalogue remains outside the GitHub
Pages artifact and cannot calculate or alter workbook-owned championship data.

Focused updater, release-path, catalogue-generation, repository-safety, and
whitespace checks pass. The complete suite also passes: vendored dependencies,
both-mode CSV and Gallery validation, Gallery media/admin contracts, updater and
release regressions, the 114-file public artifact, and desktop/mobile Chromium
checks for Family and Everyone. Representative Family and Everyone
championship screenshots plus the private Gallery administration desktop and
mobile captures were visually inspected without an apparent layout regression.
The exact repair diff contains 11 tooling, test, policy, and documentation
files; it contains no CSV, public runtime, public Gallery manifest, media, or
generated catalogue change.

After the workbook changed again, the superseded promoted refresh
`data/refresh-20260829-124743` was retired recoverably rather than published.
The prior tracked data was restored byte-for-byte, local `main` is clean, the
saved updater state and exact temporary branch were removed from the active
workflow, and the old promoted data, staged export, promotion artifacts, and
state now remain only under the ignored
`test-artifacts/retired-data-updates/data-refresh-20260829-124743/` quarantine.
No fresh workbook export should start until this tooling repair is integrated;
otherwise it will repeat the same stale-catalogue failure. The repair is now
pushed for standard-path review in Pull Request #81. It has not been merged,
deployed, or published.

### Handoff

This repair changes release tooling and the release-path guard, so it must use
the standard review pathway before a genuinely fresh data refresh starts. Do
not copy the tooling edits into a data branch or weaken the stale-catalogue
test.

## Current task: Netlify skip for changes a static preview cannot show

### Status — 28 August 2026

The no-visual `[skip netlify]` route is ready for review on
`codex/netlify-nonvisual-skip`, based on the latest `origin/main` after Pull
Request #76. The route itself had existed since 10 August, but the Pull Request
template, preview-comment workflow, decision record, and release guide still
described only data-refresh and custom-domain skips. That mismatch caused Pull
Request #75's release-tooling-only change to request an unnecessary Netlify
preview.

The eligibility gate now positively recognizes known non-public areas such as
documentation, tests, local/workbook release tooling, and the separate private
`gallery-admin/` implementation. It rejects every published path, every known
dependency/build/deployment control, local GitHub actions, package-manager
hooks, the release-path guard itself, unknown root configuration, and future
scripts that have not been deliberately classified. Published paths and
publication controls remain tied to the artifact builder's shared
`scripts/published-site-entries.mjs` source of truth. The exact twelve-file Pull
Request #75 diff is a regression case and now classifies as `no-visual-change`.

The bot comment now says only that a skip was requested from the Pull Request
title. It cannot claim eligibility; the required `Pull Request Checks / Test
static site` check must pass and report the accepted pathway. Full tests,
responsive screenshots, exact-diff review, and any private-service evidence
still apply. The narrow custom-domain exception remains explicit for
production-only DNS, HTTPS, and analytics behavior that a Netlify hostname
cannot prove; the unmodified gate excludes the guard and preview-comment
workflow from that exception.

This rule change itself changes workflows and the guard, so it must use the
standard Netlify-preview pathway and separate John review. The Pull Request gate
is a regression and process control rather than an independent adversarial trust
boundary, and it grants no automatic merge authority beyond the existing guided
data-refresh route. No GitHub ruleset setting has been changed in this local
implementation.

Focused release-path tests and `git diff --check` pass. The final `pnpm test`
also passes on the latest Gallery-media baseline: repository safety, vendored
libraries, both-mode CSV and Gallery validation, Gallery administration suites,
all release/data/export regressions, the 114-file artifact build, and desktop
and mobile browser smoke tests for Family and Everyone. Screenshots remain only
under ignored `test-artifacts/`. No public runtime file, CSV, Gallery manifest,
media asset, Cloudflare resource, or live deployment changed. Nothing has been
committed, pushed, opened as a Pull Request, or merged for this task.

## Concurrent task: owner-authenticated Gallery media upload foundation

### Status — 29 August 2026

The storage, authentication, access, processing, and publication decision is
accepted and documented on `codex/gallery-upload-architecture`. Pull Request
#76 merged the Gallery foundation to `main` as
`41ac3ef614030cdd1c4a1efdb6e9a59769315a48`; its Pages deployment and exact
72-file public data bundle were verified separately. On 28 August the owner
explicitly approved the isolated non-production Phase C deployment and two
built-in synthetic media rehearsals. That approval does not include DNS
changes, real media, sanitized or public derivatives, GitHub Apps, Pull
Requests, merges, or production publication. Phase C is now deployed and
verified behind the existing owner-only Worker-level Access boundary. One
synthetic Family photo and one synthetic Everyone video exist only as private
originals and private D1 records. During that Phase C deployment, the public
media Worker, production site, three public Gallery JSON files, DNS, staging
bucket, and approved-derivative bucket did not change. The later Phase D
rehearsal described below deliberately left two synthetic photo derivatives in
private staging; approved storage and all public surfaces were still unchanged
at that rehearsal checkpoint. The later delivery-proof steps recorded above
added only the fixed synthetic witness to approved storage.

The selected first implementation keeps the championship site static and uses
a separate Cloudflare Access-protected Worker for the one owner. Private R2
buckets separate untouched originals, candidate derivatives, and approved
public-preview derivatives; D1 holds private consent, moderation, state, and
audit records; and a separate public Worker can read only approved derivatives.
A protected default-branch GitHub Actions job applies deterministic photo/video
processing and independently verifies metadata removal before a repository-
scoped GitHub App opens a normal manifest Pull Request. Its client contains no
merge operation, and repository rules plus a token rehearsal must separately
prove the App cannot update `main` or merge a Pull Request.

The protected processing-environment approval is the explicit authorization to
make sanitized, unguessable media URLs reachable for the standard Netlify Pull
Request preview. Explicit merge approval remains a separate release gate for
the public manifest. The public Gallery `1.0` schema, site/date/event/distance
selection, public athlete-ID tagging, cross-mode equality, consent boundary,
metadata stripping, global suppression, and host-first takedown contracts do
not change.

The pilot uses Cloudflare-managed `workers.dev` hostnames and deliberately does
not move `aceofrace.com` from its existing DNS. A first-party media hostname is
still preferred, but its DNS migration is a separate future decision. The
complete architecture, threat boundaries, retention rules, validation matrix,
and phased implementation plan are in
[Owner-Authenticated Gallery Upload Architecture](gallery-upload-architecture.md).

Provider-independent Phase A is implemented locally. The unpublished upload
contract binds opaque drafts to exact export, source, item, consent, and
suppression revisions; permits only the accepted state transitions with
compare-and-swap and idempotency evidence; sends only an opaque draft ID to the
future processor; and accepts only processor-bound immutable derivative URLs.
Consent and guardian gates still apply with no athlete tags. Current and pending
hidden IDs block the whole item before processing and publication.

The tagging helper accepts only public athlete IDs and orders selected-race
runners before the remaining public roster. Athlete-wide exclusion is
revision-bound, checks both complete manifests and every shared ID, appends only
the public ID to suppression, removes whole matching items, deduplicates owned
derivative references, and fails closed on external/reused URLs. Individual
rejection and withdrawal cannot emit a public item; consent withdrawal also
requires verified private-original deletion.

The media policy covers supported formats and limits, extension/MIME/signature
agreement, corrupt inputs, derivative dimensions/codecs/streams, exact
SHA-256/length/pinned-scanner evidence, truncation/tool failure, and zero
surviving public metadata or chapters. Synthetic JPEG-like and QuickTime-like
byte fixtures carry hostile GPS, device, source-name, chapter, and secret
sentinels without using family media.

The final `pnpm test` passes: repository safety, vendored libraries, both-mode
CSV and Gallery validation, both new focused suites, all workflow regressions,
the 114-file public artifact, and desktop/mobile browser smoke tests in Family
and Everyone modes. The suppression browser rehearsal now covers the same
shared hidden item in both modes and proves no hidden media request occurs.
Responsive screenshots remain only under ignored `test-artifacts/`. The public
manifests remain empty; no site runtime, public data, or published artifact entry
changed. An independent final security review found no remaining Phase A
blocker.

The Phase B service baseline is also implemented under the unpublished
`gallery-admin/` boundary. The administration Worker reads the platform-
validated identity through `ctx.access`, admits exactly one configured owner,
originally served a minimal no-script shell directly, separates browser and future
automation routes, and requires a signed 30-minute session plus same-origin and
CSRF evidence for its one synthetic D1 write. It exposes no upload, original-
preview, processing, manifest, suppression-edit, GitHub, merge, or publication
route.

The separate delivery Worker binds only the approved-derivative bucket and
accepts `GET` or `HEAD` for the four exact immutable Gallery derivative paths.
It cannot list a bucket or reach D1, originals, or staging. The reviewed D1
migration binds every derivative to the active item, consent, export, source,
and suppression revisions; preserves version, withdrawal, idempotency, and
append-only audit evidence; and records pending whole-item athlete exclusions
by public athlete ID only. Private child data can be purged only after terminal
cleanup evidence and an append-only opaque tombstone survive. The Phase B API
can write only the server-generated exact canary
`synthetic:phase-b-auth-boundary-v1`. Tracked Wrangler examples disable preview
URLs and are deliberately inert until copied to ignored local configuration
with confirmed resource identifiers. At the Phase B checkpoint, the deployed
admin remained D1-only. The tracked Phase C admin example now grants D1 plus
only the private-original bucket and an hourly cleanup schedule; the media
example still grants only the approved-derivative bucket.

At the Phase B checkpoint, Wrangler `4.126.0` compiled both Workers with the
then-intended binding split. The
focused administration suite passes the authentication matrix, single-owner
configuration, browser/service separation, CSRF/session/origin controls,
synthetic-only D1 write, secret-leak checks, delivery methods and byte ranges,
hostile object metadata, object-version consistency, binding isolation, inert
configuration, and in-memory migration guards. Those migration checks cover
initial-state and replacement bypasses, active-consent and derivative revision
binding, pending-exclusion state/tag/derivative blocks, unique private object
ownership, and evidence-gated retention cascades. Caller expected-version
compare-and-swap, its transition receipt, and its audit event must still be
coupled atomically by the later state-changing service; the migration alone
does not claim that caller-level guarantee. The public manifests remain empty
and the Phase A tagging, consent, metadata-stripping, whole-item suppression,
and host-first takedown contracts are unchanged.

Final validation after the conflict-path hardening passed `pnpm test`, including
repository safety, vendored libraries, both-mode CSV and Gallery validation,
all upload/media/admin contract suites, artifact isolation, and Family and
Everyone browser checks at desktop and mobile sizes. Both Workers also compile
with Wrangler `4.126.0` in dry-run mode with the exact D1-only and approved-R2-
only binding inventories. An independent read-only security replay confirmed
that draft, derivative, publication, audit, and retention `INSERT OR REPLACE`
and `UPDATE OR REPLACE` attempts fail without deleting or changing the existing
evidence, and found no remaining local Phase B blocker.

At the Phase B checkpoint, external provisioning was complete within the
approved boundary. Wrangler was authenticated through an ignored local
credential with only user/account read,
Workers write, Worker-scripts write, and D1 write scopes; unrelated Pages, DNS,
AI, email, queue, and other product permissions were not granted. The
`family-running-gallery-dev` D1 database was created in Cloudflare's automatic
ENAM region, the reviewed migration applied successfully, and remote checks
found the expected 11 schema tables, 43 triggers, zero Gallery drafts, and zero
synthetic records.

Zero Trust Free and account MFA were active. R2 Standard was enabled with
separate, then-empty originals, staging, and approved-derivative buckets;
direct R2 development URLs and custom domains were disabled. A $5 account-email
budget alert was active. The D1-only administration Worker and approved-R2-only
media Worker were deployed only on isolated `workers.dev` hostnames. The
administration Worker was protected for all production and preview traffic by
the exact owner policy; the reusable owner policy carried the approved
30-minute session duration even though the application UI retained its one-
hour-or-longer duration control.

At that Phase B checkpoint, remote authentication checks proved that anonymous
access was denied, the owner could reach the private administration shell, and
a temporary exact Service Auth credential could reach only
`/api/service/health`, not a browser route. A wrong credential was denied. The
temporary credential, reusable service policy, application assignment, and
Worker automation allowlist secret were then deleted; the revoked credential
remained denied and the owner route still worked. The media Worker returned
`404` for its root, queries, and nonexistent immutable objects, and returned
`405` for writes. All buckets were private and empty at that checkpoint. Later
Phase C and Phase D rehearsals added only the private originals and private-
staging derivatives recorded below; approved storage and public manifests were
still empty at that checkpoint. The later delivery-proof steps recorded above
added only the fixed synthetic witness to approved storage.

The service-token rehearsal exposed one current Worker-level Access detail:
`ctx.access.getIdentity()` resolves to `undefined` for Service Auth while Access
still supplies its validated audience and injected signed application assertion.
The Worker therefore uses `ctx.access` as the validation boundary, accepts only
the strict documented service-token claim shape, requires its audience to equal
the Access context audience, and repeats the exact Client ID allowlist check.
Malformed, browser, wrong-audience, wrong-identity, and non-service shapes fail
closed. The response-only redacted probes used to establish that contract were
removed before the final deployment.

Final validation after remote cleanup passes the complete `pnpm test` suite:
repository safety, vendored libraries, both-mode CSV and Gallery validation,
upload/media/admin contracts, workflow regressions, the 114-file public artifact,
and desktop/mobile browser smoke tests. The public manifests remain empty.

At the pre-deployment checkpoint, Phase C was implemented and verified locally.
The owner page is served as separate same-origin HTML, CSS, and JavaScript under
the existing Access boundary. It has no file picker and accepts only its
built-in synthetic photo or video fixtures. It has no destination selector.
The exact `?site=family` or `?site=everyone` area from which it is opened is
shown as a fixed label and supplies the only catalog the page may request. Race
runners are shown first, every tag remains a public athlete ID, and each draft
binds exactly that one area plus the export bundle, source revision, suppression
revision, item revision, and consent revision used to validate it. The signed
browser session, server routes, draft queries, and D1 guards all enforce the
same area, so a body field or draft identifier cannot redirect an upload into
the other manifest.

The owner workflow now captures editorial fields, public-use consent, the
minor/guardian decision, and an optional private evidence reference. The
evidence reference remains in access-controlled D1 and is never returned to the
browser or audit log. Draft creation, editing, upload initiation, completion,
and moderation use compare-and-swap versions, immutable idempotency receipts,
and append-only hashed audit evidence. Approval rechecks the current catalog,
consent, checked-in suppression document, and unresolved athlete-wide exclusion
records. The checked-in suppression list is empty today, so exact static-list
suppression remains exercised by the provider-independent contract suite while
the end-to-end Worker suite exercises pending exclusion and non-current athlete
fail-closed paths.

Migration `0002_private_uploads.sql` adds the private multipart session, part,
and mutation-receipt ledgers without exposing provider identifiers. The browser
uploads sequential 5 MiB parts with a client chunk digest. The Worker checks the
part bytes, signature, extension and MIME agreement, then streams the completed
private R2 object through a server-side whole-file SHA-256 before allowing
`private-review`. The multipart ETag is never treated as that checksum.
Protected previews require the signed owner session and use version-bound
`GET`, `HEAD`, and single-range reads. An internal hourly scheduled handler
expires incomplete sessions after 24 hours only after abort and object-absence
evidence; the external R2 lifecycle fallback is deliberately not configured
without a separate deployment approval.

The Phase C synthetic integration suite uses the actual administration router,
migrations `0001` and `0002` in in-memory SQLite, and a deterministic fake
private R2 multipart store. It proves consent and guardian gates, current tag validation,
stale and pending-exclusion blocks, inherited-area isolation, rejection of a
forged destination or cross-area draft ID, two-part interruption/resume,
out-of-order and concurrent writes, checksum/size/signature failures, exact
idempotent retries, protected ranges, moderation transitions, 25-hour cleanup,
private-identifier redaction, empty public manifests, and public-artifact
exclusion.
That rehearsal found and fixed two integration defects: generated site catalogs
were initially read at the wrong object level, and exact upload-initiation
retries were initially checked after the draft version had advanced.

The final `pnpm test` passes, including the fresh catalog check, combined
70-trigger schema boundary suite, Phase C integration suite, responsive
area-locked owner page in Family and Everyone at 1440 x 900 and 390 x 844, the
114-file public artifact, and Family and Everyone desktop/mobile browser smoke
tests. A Wrangler `4.126.0` dry run also
compiles the Phase C admin Worker with exactly `DB` and `PRIVATE_ORIGINALS`—no
staging or approved-public binding. Both public Gallery manifests remain empty.
No private original, real media, derivative, public URL, or manifest item had
been created at that checkpoint. Pull Request #76 then contained code and
documentation only; no DNS change, merge, deployment, or publication had been
performed.
The four refreshed owner-page screenshots were reviewed: each shows only its
fixed Family or Everyone area label and no destination control. Independent
review also found and closed a lower-level rerouting gap: D1 now rejects changing
an existing draft from either valid area to the other, and the integration suite
proves every cross-area upload/part/completion request returns before R2 access.

Pull Request #76's conflict resolution integrated `origin/main` at `ec04684`
into the feature branch. The only textual conflict was this active-work history;
the Gallery upload task remains current, while the completed 72-file export and
exact-bundle verification work from `main` is preserved below as previous work.
The owner catalog was regenerated against export bundle
`20260827T022723137Z-5564E17F` (12 Family athletes and 24 Everyone athletes).
Two independent read-only merge audits found no lost Gallery or workbook-
verification contract. Focused Gallery, catalog, upload, deployment-verifier,
production-data, updater, artifact, and browser checks passed, followed by the
complete `pnpm test`: 203 tracked files passed repository safety and the exact
114-file public artifact passed its isolation and browser tests. Refreshed
Family and Everyone owner and public screenshots were visually reviewed at
desktop and mobile sizes. Wrangler `4.126.0` also compiled the merged admin and
media Workers in dry-run mode with the intended isolated bindings. This
resolved the feature branch checkpoint only; Pull Request #76 had not yet been
merged to `main`, and nothing had then been deployed or published.

The first post-push GitHub Actions replay then exposed a Windows/Linux catalog
determinism defect: Git's LF-normalized CSV and JSON sources were checked out as
CRLF on Windows, and their working-copy line endings had been included in the
catalog revision hashes. The generator now canonicalizes public text newlines
before parsing and hashing, the generated snapshot is explicitly pinned to LF
in `.gitattributes`, and a fixture proves that LF and CRLF inputs produce the
same complete catalog and revision. The canonical snapshot revisions are now
`sha256:76a58d9443532209758f39dba33686fd3090be050a689e8a6b7a85d9a194825f`
for its public sources and
`sha256:d9f63d28d14853b9452c95c4f15b912e4a0385134e699b9be1bf229eab687cda`
for suppression. A final full `pnpm test` passed after that fix, including the
responsive browser screenshots.

The owner then approved the non-production Phase C deployment and rehearsal.
Migration `0002_private_uploads.sql` applied cleanly to D1: the resulting remote
schema has 13 application tables, 70 triggers, no foreign-key violations, and
no pending migration. The ignored admin configuration grants exactly `DB` and
`PRIVATE_ORIGINALS`, with one hourly `0 * * * *` schedule. The deployed Worker
version `dc845e2d-1f60-41ce-bc8d-3ab24ef087ab` has exactly `fetch` and
`scheduled` handlers plus the existing three secrets. The public media Worker
remains on its previous version and still has only the approved-derivative
binding.

The separate provider fallback now preserves Cloudflare's default seven-day
multipart-abort rule and adds a one-day rule only for
`private-originals/phase-c/`. It cannot expire completed objects. The Worker
also enforces `expiresAt` on every part and completion request, so the 24-hour
boundary closes immediately rather than waiting for the hourly cleanup or the
provider's eventual lifecycle pass.

The first live synthetic photo found one real Workers/R2 compatibility defect:
the reviewed implementation passed R2 a transformed and teed request stream,
which the live multipart path rejected before recording a part. The session
remained active and resumable. The repair reads exactly one bounded part of at
most 5 MiB, rejects short, long, hash-mismatched, or signature-mismatched bytes
before R2, then passes a fixed-length `Uint8Array` to `uploadPart`. Regression
tests prove malformed bodies without `Content-Length` never touch R2 and a
correct body still succeeds. The resumed Family upload and a fresh Everyone
video then both completed with independent server checksums.

At the Phase C remote checkpoint, D1 contained exactly two synthetic-only
drafts: one Family photo and one Everyone video, both in `private-review`, each
with its own consent record, one completed upload session, and one part. It then
contained zero pending athlete exclusions, derivatives, publication references,
or Phase B canaries. The
authenticated interface showed runners before other public athlete IDs, no
destination selector, no Family draft in Everyone, and a protected preview for
each completed original. Anonymous requests to both original routes redirect
to Access. Direct `r2.dev` access is disabled and all three buckets have no
custom domain. R2's bucket summary remained at its eventually updated zero
metric during the rehearsal, so both remote objects were independently fetched
through Wrangler with `--remote`; their byte counts and SHA-256 values exactly
matched the completed D1 evidence. The temporary verification copies were
deleted immediately.

At that checkpoint, the staging and approved-derivative buckets were empty.
Live production still serves empty `family.json` and `everyone.json`, an empty
suppression ID list,
and `404` for `/gallery-admin/`. No derivative, public media URL, manifest item,
DNS change, Pull Request, merge, or publication was created. The complete
`pnpm test` suite passed twice around the live compatibility repair, including
repository safety, both Gallery modes, Phase C integration, 70-trigger schema,
artifact isolation, and desktop/mobile browser smoke tests.

The owner has now accepted the v1 storage-key organisation contract before
Phase D. Permanent R2 keys stay server-generated and machine-oriented: private
originals are grouped by immutable site, server UTC upload month, opaque draft,
and opaque upload ID; private processing candidates are grouped by site, draft,
and opaque run; approved derivatives retain their existing content-addressed
`media/v1/{sha256}/{canonical-filename}` paths. Uploader identity, original
filename, race metadata, athlete tags, consent, exclusions, captions, location,
device, and mutable state never enter a key. D1 supplies the owner-facing label
and search fields, and the single area-bound manifest remains the only control
over where approved media appears.

That contract is now implemented locally without enabling real uploads. The new
server-only key module builds and parses exact private, staging, and approved v1
forms; the upload service creates private v1 keys from the signed area, one
server timestamp, the opaque draft/upload IDs, and the normalized allowlisted
extension. Every later private R2 operation rechecks that stored identity and
fails closed before touching an unexpected key. Corrupt cleanup evidence now
marks the scheduled run failed without disclosing or acting on the key.

Forward migration `0003_private_original_v1_keys.sql` rebuilds the upload
session/part pair together and preserves existing Phase C rows and foreign-key
evidence exactly. Its insert guard temporarily accepts the exact old Phase C
UUID form as well as exact site-bound v1 so a running old Worker cannot be
stranded between the D1 migration and Worker deployment; the updated Worker
itself writes v1 only. Focused storage-key tests cover both site areas, all four
derivative roles, privacy exclusions, malformed/traversal inputs, public Worker
agreement, corrupt cleanup evidence, database grammar, and rolling
compatibility. The Phase C integration test applies all three migrations and
proves the exact generated R2 key remains absent from browser bodies and
headers. The populated-schema boundary test proves row-for-row migration
preservation, 12 tables, 70 triggers, six named indexes, clean foreign keys,
and no shadow table.

At the storage-key-only checkpoint, nothing in Cloudflare changed: migration
`0003` was not yet applied, the deployed Worker and two
`private-originals/phase-c/` objects were unchanged, and the one-day lifecycle
fallback still covered only the Phase C prefix. Both public manifests remained
empty. Applying the migration, extending the v1 lifecycle boundary, deploying,
uploading real media, opening a Pull Request, merging, or publishing were all
outside that local step.

The storage-key implementation also corrected stale Phase B-only status wording
and made the staging/approved role-to-filename mapping plus normalized original
extension boundary explicit. The complete `pnpm test` suite passed after the
code, migration, test, and documentation changes, including repository safety,
the new storage-key suite, all Gallery upload/admin/media contracts, the Phase C
integration and responsive owner tests, artifact isolation, and both-mode
desktop/mobile public browser smoke tests. Final repository safety and
whitespace checks were repeated after review corrections and passed.

At the local Phase D implementation checkpoint, the repository was based on the
merged Gallery Phase C and storage-key baseline. A new local branch added the
first synthetic-only photo processor and its private-staging bridge without
changing Cloudflare or the
public site. The standalone processor accepts generated JPEG and opaque PNG
inputs only with canonical site, draft, and processing-run identifiers. Pinned
Sharp/libvips creates deterministic WebP display and thumbnail derivatives with
orientation correction and no upscaling. Pinned ExifTool scans the exact
finalized bytes with user configuration disabled; any unexpected metadata,
warning, truncation, byte substitution, mid-scan change, or cleanup failure
stops the run.

A separate service-only processing Worker was implemented to derive those
identifiers and all editorial/access evidence from D1 rather than trusting
processor input. Its
bindings are limited to D1, private originals, and private derivative staging.
It cannot access approved media, a public manifest, GitHub, or merge/deploy
controls. The caller cannot select the Family/Everyone destination, race,
athlete tags, consent, exclusion state, object keys, or processing-run ID. Start,
original download, two exact photo-role uploads, terminal result, and exact-run
cleanup are the only route families. D1 reserves each output before R2 creates
an empty one-part multipart upload. The exact provider upload ID must be durable
while the one-way write gate remains open before any media part is sent. The
Worker reads the completed object back independently and safely reconciles lost
part, completion, and following D1 responses. Consent, draft/catalog/
suppression revisions, and unresolved athlete exclusions are rechecked before,
during, and after the storage work.

The local race-safe cleanup companion was also implemented. A cleanup request
supplies only the opaque run ID, expected state version, and idempotency key;
D1 derives a pending tagged-athlete exclusion, withdrawal, or terminal
processing-failure reason and every target. Creating the cleanup row closes new
output, part, completion, result, derivative, and replacement-run admission.
Cleanup aborts every persisted multipart handle. If completion already won, it
verifies the exact private bytes and provider evidence before deletion. Every
expected key must return absent and the paginated server-built run prefix must
list empty before one D1 transaction removes operational rows, records the
audit event, and preserves an append-only hash-only tombstone. Even a zero-
output run must complete this evidence path before draft purge.

Focused processor, metadata-policy, storage-key, private-processing bridge,
publication-artifact, and repository-safety tests pass. The bridge end-to-end
test uses the real owner administration router, all six migrations, synthetic
JPEG bytes, the real pinned processor, a deterministic private-R2 substitute,
and the real processing router. It proves exact service authentication,
fixed-area tagging and exclusion gates, version-pinned original download,
multipart-only staging, crash-window replay, mid-run suppression blocking,
canonical result replay, simultaneous staged-versus-failed and conflicting
failure requests, delete-first consent withdrawal when no output exists,
abort-wins and complete-wins cleanup, lost create/part/complete/abort/delete
responses, cleanup before multipart admission or part evidence, malformed and
repeated prefix pagination, final D1 rollback and committed-but-lost responses,
partial/staged/no-output recovery, late-write closure, exact-object and prefix
refusal, hash-only retention, and unchanged public manifests. Direct
staging `put()` deliberately fails the fake. Independent
adversarial processor, bridge-code, and migration-schema reviews passed after
repairs for odd-ratio resize rounding, hostile ExifTool configuration, exact
path/byte binding, immutable returned bytes, cross-platform technical tags,
oversized pre-decoder rejection, cleanup-failure precedence, terminal-result
concurrency, post-read consent/exclusion rechecks, and the exact withdrawal
ordering. Final database hardening also requires every earlier run to have its
exact completed cleanup and three-hash tombstone before replacement; protects
all cleanup, evidence, tombstone, and active/staged-run uniqueness constraints
against `INSERT OR REPLACE` and `UPDATE OR REPLACE`; and still permits a new run
after a genuinely failed run has been cleaned and tombstoned. The final complete
`pnpm test` run passed against the combined code:
221 tracked files passed repository safety, every data/Gallery/admin/processor/
bridge/workflow contract passed, the 114-file public artifact passed isolation,
and both-mode desktop/mobile browser smoke checks and screenshots passed. A
final independent combined audit found no remaining local blocker. Wrangler
`4.126.0` also packaged the separate processing Worker in dry-run mode with
exactly D1, private originals, and private derivative staging. No external
resource was changed.

At the local pre-rehearsal checkpoint, this was not a complete Phase D flow.
Video remains deliberately unavailable
until a pinned immutable FFmpeg/ffprobe runner is selected. At that point there
was no service deployment, approved-media promotion, candidate-manifest
generator, GitHub App, Pull Request, public derivative, or real-media path in
this slice. Successfully
staged photo evidence deliberately leaves the draft in `processing`; cleanup is
a private recovery/takedown operation and does not promote it. Because HTTP
Workers have no hard wall-clock duration, the cleanup design uses provider-side
multipart terminal state rather than a fixed delay. Cloudflare documents the
parallel abort/completion and strongly consistent object-absence pieces, but
does not state the exact terminal race as a formal linearizability guarantee.
Migrations `0004` and `0005` and the processing Worker therefore remained a
hard no-deploy boundary until a separately approved non-production synthetic
race rehearsal could confirm the provider behavior. `candidate-public`
remained blocked absolutely. The public manifests and suppression list remained
unchanged and empty.

The Phase D photo work was merged through Pull Request #79 as commit
`313049ec8c1c8bb0b8225812de12ecfd13de40d3`. Exact GitHub Pages run
`33221319314` succeeded. Its immutable 114-file artifact matched production
byte-for-byte, all 72 public CSVs matched the merge commit, Family and Everyone
rendered from bundle `20260827T022723137Z-5564E17F`, and representative Phase D
private paths returned 404. At that merge checkpoint this was reviewed code
only: migrations `0004` and `0005` and the processing Worker were un-applied and
undeployed, and no media or public manifest was published.

### Phase D non-production rehearsal — 29 August 2026

The owner separately approved the private, synthetic-only Phase D remote
rehearsal. Remote D1 now carries the reviewed migrations through
`0006_transition_receipt_state_version.sql`. Migration `0006` adds one unique
transition receipt per `(draft_id, expected_state_version)`, so two competing
retries cannot both claim the same draft version: the losing receipt conflicts
inside the same transactional batch and rolls its draft and audit changes back.
It also extends the append-only receipt replacement guard to both idempotency-
key and state-version collisions, so a distinct-key `INSERT OR REPLACE` cannot
evict the winner.

The first exact remote retry exposed a D1 integration limit that the local
SQLite substitute had not reproduced. The full evidence graph embedded in one
`UPDATE` exceeded D1's expression-depth limit of 100. The corrected retry still
pre-reads and validates the complete run, cleanup, object, tombstone, consent,
catalog, upload, exclusion, receipt, and audit evidence, but its mutation is a
shallow compare-and-swap. Exact draft and revision facts remain in that
statement, existing D1 triggers recheck the volatile consent, exclusion,
upload, state, and revision gates, and one shallow join retains the immutable
failed-run, completed-cleanup, and tombstone proof. The new unique receipt index
provides the concurrent single-winner guarantee.

The rehearsal then exposed one real R2 multipart behavior. Completion created
the exact object and its response was deliberately lost; a later `abort()` on
the resumed handle resolved even though that completed object was already
visible. A resolved abort is therefore not object-absence proof. Cleanup now
always checks the exact server-owned key after abort or `NoSuchUpload`, verifies
its reserved shape, metadata, bytes, and SHA-256, deletes only that object, and
proves final absence. An already persisted `aborted` multipart fact remains
immutable. When recovery observes the exact object, separate observed-version
and ETag hashes plus deletion and absence timestamps prove removal without
rewriting history. When replay instead finds the object already absent after a
deliberately lost delete response, as remote Scenario D did, the earlier
observed and deletion fields may remain null; final absence, the cleaned cleanup
record, and its tombstone close the same history. The interrupted Scenario D
resumed from its exact D1 and R2 evidence without a reset or manual database
repair.

The complete A–F report passed: six scenarios, five completed cleanups, four
acknowledged derivative puts, five deliberately interrupted responses, and a
final private `staged` result. The scenarios were `failed-no-output`,
`lost-upload-part`, `abort-wins-lost-abort`, `complete-wins-lost-delete`,
`exact-prefix-refusal`, and `final-staged`. Remote D1 finished at draft state
version 19 with six runs: five failed runs, one staged run, five cleaned cleanup
records, five tombstones, two verified private derivatives, zero approved
references, zero publication references, zero publicward drafts, zero pending
athlete exclusions, and zero foreign-key violations. Scenario F's display and
thumbnail derivatives deliberately remain in private staging; they are not
approved or public media.

The fault-enabled rehearsal Worker version was
`3df7ad5e-59b8-4fa1-9186-f42b71a9b546`. After the proof, normal Worker version
`bd830cfc-c18b-465e-8835-7232309b33e4` was restored with exactly D1, private
originals, and private derivative staging. The normal entry point rejected the
rehearsal fault header with `403`, and the exact immutable retry returned
`200` with `replayed: true`. Temporary retry diagnostics were removed before
that deployment.

The public boundary remained unchanged. The repository-canonical LF-byte
SHA-256 values are
`4C6E8E443A53C2172F54AC75E79463C2480878B5C59F0B2B066C330B44664186` for both
`gallery-data/family.json` and `gallery-data/everyone.json`, and
`FA82A4312752DED30ABD97EB2B44C39A4D31FE75E33F127CFA1F2E705C980050` for
`gallery-data/hidden-athlete-ids.json`. No approved-media promotion, public
manifest item, DNS change, GitHub App, Pull Request, merge, or production
publication was created by this rehearsal. A Windows CRLF working copy has
different raw-byte hashes without changing the tracked content. The temporary
Access service token and its dedicated reusable Service Auth policy were then
cleaned up after fresh explicit owner approval. The policy was detached from
the processing Access application and the application was saved before the
unused policy and token
were deleted. Cloudflare dashboard success notices and independent Access API
checks confirmed that the retained processing application still exists with
zero policies, the detached rehearsal policy and temporary token are absent,
and the account has no remaining service tokens. Their live Cloudflare
identifiers remain operational configuration outside Git. A credential-free
request to the processing Worker was redirected to the Cloudflare Access
sign-in host and did not reach the Worker. The exact deleted credential pair
could not be replayed because its one-time client secret was already absent
from the ephemeral session; the record therefore relies on Cloudflare's
authoritative deletion and absence proof rather than claiming that the old
pair itself was replayed. The owner application and
`family-running-gallery-owner-dev` policy were not changed.

Final review also closed the driver's restart baseline: a fresh rehearsal
fixture must now be exactly `approved-for-processing` state version 3, matching
every supported Scenario A and Scenario D recovery checkpoint, and the final
staged evidence must prove draft state version 19. A drifted otherwise-fresh
fixture fails before the first processing request.

Final working-tree validation on 29 August 2026 passed the complete `pnpm test`
suite. Repository safety checked 231 tracked files; the vendored libraries,
both-mode CSV and Gallery data, upload/media/processing/admin boundaries, all
six migrations, Phase D configuration and restart-safe driver contracts,
release regressions, exact 114-file public artifact, and Family/Everyone browser
smoke tests all passed. The refreshed Family and Everyone public Gallery and
fixed-area owner administration screenshots were visually reviewed at desktop
and mobile sizes. They have no horizontal overflow, the public Gallery remains
empty, and the owner page exposes the inherited area label rather than a
destination selector. After final review and documentation corrections,
`pnpm run validate:safety`, `pnpm run test:artifact-safety`, and
`git diff --check` also passed.

The reviewed Phase D commit was then rebased without conflicts onto current
`origin/main` at `f944526`. The complete `pnpm test` suite passed again against
that integrated data and updater baseline. Post-rebase visual QA found that a
few exceptionally tall 3x mobile PNGs repeated their opening pixels after
bitmap row 16,384 even though the live layout assertions passed. Full-page
browser captures now use CSS-pixel scale while retaining 390 x 844 mobile
device emulation, and the owner-page capture resets to the top before saving.
The focused public and owner browser suites and the complete suite passed with
the correction. The regenerated mobile images are 390 pixels wide; the tallest
current capture is 15,576 pixels, below the stitching boundary, and its real
lower-page content was visually reviewed.

After review, the exact ignored Phase D one-use credential runner, private
synthetic evidence copies, downloaded type-package snapshots, diagnostic SQL,
generated Wrangler configurations, and Phase D dry-run bundles were removed.
They are not recoverable from Git, but every generated configuration and bundle
can be reproduced from the retained source scripts. The reviewed preview
artifact and responsive screenshots remain under ignored `test-artifacts/`.

### Handoff

- Phase C's non-production exit gate and the private Phase D photo-processing
  race rehearsal are complete. Preserve the two legacy Phase C originals and
  Scenario F's two verified private-staging derivatives so later approved
  promotion, retention, and takedown work uses the evidenced workflow.
- Normal processing Worker version
  `bd830cfc-c18b-465e-8835-7232309b33e4` is restored with the exact three
  private bindings. Do not redeploy the rehearsal entry point or temporary
  diagnostics.
- The temporary Access service token and its dedicated rehearsal policy are
  deleted and cannot be recovered. The processing Access application remains
  installed with zero policies and is deliberately parked fail closed. Any
  future remote processing rehearsal needs a newly approved service identity
  and policy assignment; do not reuse or imply continued access from the
  deleted credential.
- The next separately approved implementation scope is approved-media
  promotion, candidate-manifest generation, a repository-scoped GitHub App and
  protected environment, and a complete synthetic Pull Request rehearsal. It
  must preserve the fixed Family/Everyone upload area, exported race selector,
  public athlete-ID tagging, consent, metadata stripping, whole-item exclusion,
  suppression, and host-first takedown contracts.
- Video processing remains unavailable until a pinned immutable
  FFmpeg/ffprobe runner and its test contract are selected. Do not use real
  family media until synthetic video, promotion, manifest, rejection, deletion,
  and takedown rehearsals pass.
- The completed private rehearsal does not authorize approved-media promotion,
  public derivatives, manifest edits, DNS changes, GitHub Pull Requests, merge,
  deployment of a public feature, or production publication.

## Previous task: exact-bundle post-MERGE verification and cleanup portability

### Status — 27 August 2026

The first routine update stopped safely during workbook pre-export coverage.
The repository and workbook contract signatures matched, and the staging-path
advice in the PowerShell error was only generic wrapper text. John identified
the actual workbook-owned coverage issue: the new participant did not yet have
the required `ProfileStatus` value of exactly `Active` or `Inactive`. John
corrected that source value; Codex did not inspect or modify the private
workbook.

After the participant status was corrected, fresh staged export
`test-artifacts/workbook-export-staging/run-20260826-222720-476` passed the
72-file staged-bundle validator. John reviewed and approved promotion of its 11
meaningful CSV differences. The resulting data Pull Request #74 merged as
`f8529c981138be81ccfb223146ce38b84f2c62a3`; GitHub Pages run `33035787966`
succeeded, and the production manifest plus both mode-specific `siteinfo.csv`
files were manually confirmed at bundle
`20260827T022723137Z-5564E17F`. Primary `main` is clean and current, and no
saved routine-update state or `data/refresh-*` branch remains.

The failed-preparation cleanup had also exposed a repository bug. The updater
restored `main` correctly but tried to delete the unchanged temporary branch
with `git update-ref --delete`; `update-ref` supports only `-d` for its direct
delete form. The repair on `codex/data-update-cleanup-repair` now uses
`git update-ref -d <ref> <expected-old-oid>`, preserving the existing atomic
compare-and-swap guard. A behavioral regression proves that an unchanged ref is
removed while a ref that moved to another commit is retained.

That same code branch now adds the missing automatic proof requested after
`MERGE`. The updater saves `merged` separately from `production-verified`, waits
for the `Deploy to GitHub Pages` run tied to the exact merge SHA, and retains the
run identity for safe resume. It then reads the expected files from the exact
reviewed data commit, polls the custom domain with cache revalidation, and
requires the manifest plus every one of its 71 listed CSVs to match byte-for-byte.
A real Chromium session finally opens both Family and Everyone, checks the
correct titles and mode labels, requires rendered leaderboard rows, and rejects
cross-mode, failed, stale, or mixed-bundle CSV requests. Cleanup is refused
until all of that passes. A failure keeps the branch, staged export, promotion
backup, and state; `--resume` retries verification and cannot merge again.

Final validation passed on 27 August 2026. The complete `pnpm test` suite passed
repository safety, vendored-library checks, both-mode CSV and Gallery
validation, age-grade and Gallery contracts, analytics and release-path
regressions, the real-Git local and bare-remote compare-and-swap cleanup tests,
exact Pages-run polling, the full 72-file production verifier, export-bundle and
staged-workflow suites, reconciliation, preview-artifact safety, the 114-file
preview build, and both-mode desktop/mobile browser smoke and screenshot
checks. Representative Family and Everyone desktop/mobile championship,
Overview, News, and Gallery screenshots were visually inspected with no layout
or content regression found. A separate read-only production run also matched
all 72 CSVs from exact commit `f8529c9`, rendered both live modes, and confirmed
Pages run `33035787966`; syntax and `git diff --check` passed.

### Handoff

- The production data refresh is complete; do not export or promote it again.
- The cleanup repair and post-merge verifier were merged into `main` through
  Pull Request #75 as commit `ec04684` on 27 August 2026. Do not repeat the
  completed production data refresh while reviewing later code changes.
- The original failed run has no resumable state. Its empty local branch was
  verified against the recorded `main` commit and removed with the fixed
  compare-and-swap command.

## Prior task: canonical workbook and guided data-updater contract repair

### Status — 25 August 2026

The routine updater failed safely after Pull Request #70 merged to `main` because
the repository required the 72-file, 64-column Official Results News contract
while its default `CODEX WORKING COPY.xlsm` still contained the valid pre-News
70-file exporter. The News implementation had been developed in a separate
feature draft and had never been reconciled back into the stable workbook path.
The failed run promoted no data, saved no resumable updater state, made no commit
or push, and left only an empty refresh branch plus its ignored staged output.
The empty branch was verified at the same commit as `origin/main` and removed.

John explicitly authorized private-workbook inspection and repair. Before any
change, the working copy and News draft were copied and SHA-256 verified:

- working-copy backup:
  `C:\GitHub\_private_workbooks\backups\Family Age Grading Table v2.0 CLEAN RESTORE 20260616 CODEX BACKUP BEFORE DATA UPDATE REPAIR WORKING COPY 20260825-084048.xlsm`,
  SHA-256 `3FF022831704B01259B54F75969785F503337031C3C83F73E9A271AA2B8A3A90`;
- News-draft backup:
  `C:\GitHub\_private_workbooks\backups\Family Age Grading Table v2.0 CLEAN RESTORE 20260616 CODEX BACKUP BEFORE DATA UPDATE REPAIR NEWS DRAFT 20260825-084048.xlsm`,
  SHA-256 `B123E27299879A937AA9BD9ED4F3F62A25886438BA3B5DEEEBEDDF75B7AF6ECC`.

The current working copy had 183 race-result rows and 23 participants, versus
171 and 22 in the feature draft. The verified 64-column `OfficialNewsExport`
module and its 20-line automation integration were therefore ported into a copy
of the newer working workbook; the older whole draft was not substituted and no
result data was discarded. A full export from that candidate passed staged CSV
and bundle validation for all 72 public CSVs. The repaired canonical working
copy also exposes a side-effect-free export-contract query coupled to the
repository's path-and-header fingerprint. Its current SHA-256 is
`1D6AAB753E9BD7B0FAB7CC1DC2721EB9A4CD9B6BB8578460C3AFD570A852BCEE`;
the repaired pre-marker copy remains backed up with SHA-256
`220D71CFC5463E6410AE3566DF44F64D7C098D9943EEC916689B35B464E1F129`.

Repository hardening is implemented locally on
`codex/data-update-workbook-repair`. Before creating a data branch, the updater
now opens the selected workbook read-only and requires the tracked contract ID
plus schema fingerprint. A missing or stale marker fails with a targeted
pre-News explanation and creates neither a staged run nor a refresh branch. The
full export repeats the check, and any later pre-state preparation failure
restores the original Git position only while its recorded ref is unchanged,
then compare-and-swap deletes only the exact unchanged temporary branch. The
exact staged file/header/content validators remain authoritative.

Final candidate export
`test-artifacts/workbook-export-staging/run-20260825-085938-959` passed the
72-file validator with 43 Family and 75 Everyone News milestones. Reconciliation
found 18 meaningful public CSV differences arising from the newer workbook data,
including 12 additional shared result rows. Those data changes have not been
promoted or published and still require the updater's normal review and explicit
approvals after this code repair follows the standard Pull Request path.

Final repository validation passed on 25 August 2026. The complete `pnpm test`
suite passed repository safety, vendored-library checks, both-mode CSV and
Gallery validation, age-grade and Gallery contracts, analytics and release-path
regressions, the export-bundle and staged-workflow suites, reconciliation,
preview-artifact safety, the 114-file preview build, and both-mode desktop/mobile
browser smoke and screenshot checks. `git diff --check` also passed apart from
Git's expected LF-to-CRLF working-copy notices.

### Handoff

- Do not replace the canonical workbook with the dated News draft; it lacks the
  newer result and participant rows.
- Do not use `--resume` for the failed 25 August run; no state was saved.
- Do not promote the retained staged export as part of this code repair. Start a
  fresh routine update after the updater repair is reviewed and merged.

## Prior task: workbook-owned News medal positions, displaced holders, and ranked-athlete counts

### Status — 24 August 2026

The ranked-athlete-count follow-up was implemented and promoted locally on
`codex/news-medal-position-labels`, then merged to `main` through Pull Request
#70 on 24 August 2026. This historical section records the pre-merge evidence.
It followed the News baseline from Pull Request #68 and preserved the Gallery
work already on `main`.

The private News draft workbook was backed up before this authorized change.
The untouched backup is
`C:\GitHub\_private_workbooks\backups\Family Age Grading Table v2.0 CLEAN RESTORE 20260616 CODEX BACKUP BEFORE NEWS MEDAL SNAPSHOTS 20260824-124900.xlsm`
with SHA-256
`EC88F72559AF66CC877AAFCCD11A2A496178457EEFFB3EF0D3031276DA5EB0A5`.
The workbook exporter now writes eight additional, workbook-owned snapshot
fields: `MedalBefore` and `MedalAfter` for Current/All-Time and
Distance/Overall. The existing four `MedalEntry` fields remain exclusively
about entering a medal position.

Before the follow-up displaced-holder export change, the draft workbook was
backed up again at
`C:\GitHub\_private_workbooks\backups\Family Age Grading Table v2.0 CLEAN RESTORE 20260616 CODEX BACKUP BEFORE NEWS MEDAL DISPLACEMENT 20260824-142249.xlsm`
with SHA-256
`077EC7E0F375F34F0ADEB2C903FF7B9B986D362CD5C6CA326368C86DA40AC849`.

The prior displaced-holder extension made the exact News schema 60 columns. The
ranked-athlete-count follow-up extends its candidate schema to 64 columns by
adding `CurrentDistanceRankedAthleteCountAfter`,
`CurrentOverallRankedAthleteCountAfter`,
`AllTimeDistanceRankedAthleteCountAfter`, and
`AllTimeOverallRankedAthleteCountAfter` immediately after their corresponding
`RankAfter` fields. Each is the workbook's post-result count of distinct
eligible athletes in that precise ranked table; it is never a raw-result count,
roster count, maximum rank, or browser calculation. It must be positive and at
least the exported after-rank. Dedicated 1 Mile distance contexts remain blank,
while their Overall contexts are populated.

Before the authorized count extension, the updated private News draft workbook
was backed up at
`C:\GitHub\_private_workbooks\backups\Family Age Grading Table v2.0 CLEAN RESTORE 20260616 CODEX BACKUP BEFORE NEWS RANKED ATHLETE COUNTS 20260824-152830.xlsm`
with SHA-256
`C2BDFA9104A1A7DFEAD6A1998331C3335AC9FA808668C3D5FF821CA905CD5562`.

The browser never derives a medal from a rank: it shows an exported transition
such as `Silver → Gold` only when both snapshot fields are valid. A snapshot
transition remains neutral; only an exported `MedalEntry` can create the
established `Medal breakthrough!` callout, card accent, and `New … medal
position` badge. Invalid or partial snapshots render nothing. The page
announces the visual arrow as `to` for assistive technology.

Each Current/All-Time and Distance/Overall context now also has four
workbook-owned displaced-holder fields: an athlete ID, athlete name, prior
medal, and resulting medal. A complete quartet identifies the former holder of
the medal just claimed by the News athlete and can express only
`Gold → Silver`, `Silver → Bronze`, or `Bronze → No medal`. The exporter
leaves the entire quartet blank when no unique actual handoff exists. The
browser displays only a complete valid quartet, links the exported athlete ID
while preserving the selected mode, and does not fetch Gallery suppression data
or infer a holder from rank. Its compact visible phrasing is now simply
`Gold taken from David Graham-Kevan`; it deliberately omits the former holder's
resulting status.

The fresh full 64-column staged export is retained at
`test-artifacts/workbook-export-staging/run-20260824-155838-506` and passed
staged-bundle validation for all 72 public CSVs. Reconciliation found exactly
the intended two meaningful changes—Family and Everyone
`official_result_news.csv`—with every other exported file unchanged. Carolyn
Kevan's 26 August 2017 Family record now exports `#2 to #1 / 5` for All-Time
Distance and `#2 to #1 / 6` for All-Time Overall, attributed compactly as Gold
taken from David Graham-Kevan.

John approved promotion on 24 August 2026. The promotion revalidated the staged
candidate and atomically replaced tracked `data/`; the prior tracked bundle is
retained locally at
`test-artifacts/workbook-export-promotion/20260824204022069/previous-data`.
The complete `pnpm test` suite then passed against the promoted data, including
repository safety, vendored libraries, CSV and Gallery validation, News/export
and staged-workflow regressions, preview-artifact safety and build, plus both
desktop and mobile browser smoke/screenshot checks.

### Handoff

- The complete 64-column bundle has been promoted atomically; do not selectively
  overwrite individual data files.
- Pull Request #70 merged this follow-up on 24 August 2026. Production state is
  recorded separately from this historical implementation handoff.

## Historical record: Official Results News first draft

### Original task title

Official Results News medal-position breakthroughs.

### Historical status

Implemented locally on 23 August 2026 on `codex/news-official-results` in the
isolated worktree
`C:\GitHub\family-running\test-artifacts\worktrees\news-official-results`.
The branch originally diverged from `main` immediately before the Gallery work.
Current `main` at `f4e0305`, including merged Pull Request #69, is now integrated
locally so this branch inherits the complete Gallery production baseline.

The static News page loads only
`data/<selected-site>/official_result_news.csv`, preserves `?site=`, renders the
workbook's exported order, improvements, and before/after Current and All-Time
distance/Overall positions, and performs no PB or ranking calculation. The
repository validator requires the exact 36-column export, both mode-specific
manifest paths, the complete Official leaderboard matrix, source agreement,
milestone chains, rank-field arithmetic, 1 Mile's Overall-only movement, and
genuine source-time precision through milliseconds. Four workbook-owned
`MedalEntry` fields align with the four rank contexts and tell the browser when
a result crossed from unranked or Rank 4+ into Gold, Silver, or Bronze. The
browser does not derive that meaning from the rank numbers.

John approved the next presentation refinement on 23 August 2026: optional
athlete, year, and distance filters plus a latest-first initial batch with a
`Show older` control. The controls operate only on the already loaded selected-
site News rows. The page starts with the 12 newest matches; each filter change
resets the view to the 12 newest matching entries, and `Show older` reveals the
next 12 without changing their exported order. `Reset filters` clears all three
controls and restores the first 12 newest entries. Filter choices, the `Showing
X of Y milestones` summary, and progressive reveal are browser presentation
only: they do not select milestones, compare results, recalculate improvements
or ranks, or require a workbook/data-schema change. The implementation is
complete. The full `pnpm test` suite passes, including long filtered histories,
filter-reset batching, combined no-match, header-only/error, both-mode desktop
and mobile, and overflow coverage. Real-data review confirmed the Everyone
5 km history moves from 12 of 43 to 24 of 43 after one reveal, and the mobile
controls render without overflow or browser warnings/errors.

John approved a second presentation-only refinement on 23 August 2026 to make
each milestone substantially more compact. At desktop widths, each card leads
left to right from Result, through the exported PB improvement or first-result
baseline, to the exported Championship movement, with decorative arrows
guiding the eye between stages and down the feed. Mobile keeps the same content
and reading order in a compact vertical flow. This changes no workbook logic,
CSV schema, milestone selection, calculation, value, or rank. The refinement is
implemented and the full `pnpm test` suite passes. Browser smoke coverage passed
for both modes at 1440 x 900, a 720px intermediate-width probe, and 390 x 844;
responsive screenshots were reviewed with no overflow. Representative
real-data cards remain within the tested 320px desktop and 850px mobile height
ceilings. The visible history is about 55% shorter on desktop and 37% shorter
on mobile than the preceding layout.

John requested a further refinement on 23 August 2026 to make entry into a
medal-winning position stand out. The settled contract adds
`CurrentDistanceMedalEntry`, `CurrentOverallMedalEntry`,
`AllTimeDistanceMedalEntry`, and `AllTimeOverallMedalEntry`, each blank or one
of `Gold`, `Silver`, and `Bronze`. A field is populated only when that context's
workbook-owned before rank is blank or at least 4 and its after rank is 1, 2,
or 3. Movement within the existing medal positions is not a new entry. Each
context is independent, tied competition ranks use their exported rank
directly, and 1 Mile's distance fields remain blank. The local page uses only
those exported values to add an explicit `Medal breakthrough!` callout, a
celebratory card accent, and a labelled medal badge on every affected movement
row; colour and decorative icons are not the only indication.

The 36-column repository validator and focused export-bundle regression
fixtures are implemented. Syntax checks and `pnpm run test:export-bundle`
pass, including Gold, Silver, Bronze, multi-context, tied-rank, within-podium,
missing, wrong, extraneous, unsupported, 1 Mile, and cross-mode cases. The
backed-up News draft workbook produced staged 72-file export
`test-artifacts/workbook-export-staging/run-20260823-195159-167-medal`, which
passed the updated validator. Reconciliation found only the two News CSVs
meaningfully changed; every prior News fact, rank, and delta remained identical.
The bundle was promoted atomically, with the previous tracked data retained at
`test-artifacts/workbook-export-promotion/20260823235713853`, and tracked-data
validation passes. It exports 24 Family cards carrying at least one medal
entry, across 59 contexts, and 34 such Everyone cards across 77 contexts. The
complete `pnpm test` suite now passes. The preview artifact contains 114 files,
and browser smoke coverage passes in both modes at 1440px, the 720px
intermediate probe, and 390px mobile. Responsive screenshots were refreshed and
manually reviewed: the medal callout and per-context badges are readable,
contained within their cards, and introduce no horizontal overflow. Commit
`2b28907` is pushed to Pull Request #68 and all remote checks are green. The
refreshed Deploy Preview at
`https://deploy-preview-68--thunderous-moxie-c5aac5.netlify.app/news.html`
shows `Updated 23 Aug 2026 7:52 PM`. Remote DOM verification found the Family
initial batch contains 5 medal cards and 10 medal badges, while Everyone
contains 2 cards and 4 badges. Both modes have the correct selected-mode title
and links and no horizontal overflow.

The earlier remote preview predated Pull Request #69 and was not review evidence
for the combined site. The merge from `main` resolved four additive
conflict files while retaining both features; Gallery runtime files remain
byte-for-byte inherited from `main`, and the diff against `main` contains News
rather than deletions of Gallery. The first combined browser run exposed the
longer athlete Back to Championships navigation wrapping to a second desktop
row. A narrow athlete-only desktop rule now keeps all eight links on one row and
reduced the measured header from 223.6px to 177.6px.

The private source workbook was copied and hash-verified before inspection. The
unchanged backup is
`C:\GitHub\_private_workbooks\backups\Family Age Grading Table v2.0 CLEAN RESTORE 20260616 CODEX BACKUP BEFORE OFFICIAL NEWS 20260823-163247.xlsm`
with SHA-256
`4B1D11EA6946F0A8A58691B767610CA417D12DE7BAC5F0C9EAD43B368C439AB9`.
All News changes were made in the separate draft
`C:\GitHub\_private_workbooks\Family Age Grading Table v2.0 CLEAN RESTORE 20260616 CODEX OFFICIAL NEWS DRAFT 20260823-164900.xlsm`;
the named working copy was not modified. The draft replay agrees with all 24
final Official leaderboard exports and produced 43 Family milestones and 64
Everyone milestones.

A hardened replacement 72-file workbook export succeeded at
`test-artifacts/workbook-export-staging/run-20260823-173218-385`. Its staged
bundle and CSV validation passed. Reconciliation found every existing CSV
semantically unchanged; the only meaningful differences are the two new News
CSVs and the two new rows in `data/export_manifest.csv`. Exact fixed-decimal
age-grade validation, millisecond time comparison, duplicate public-source
detection, and Family-to-Everyone source agreement are covered by the passing
59-case export-bundle regression suite. Repository safety, vendored-library and
syntax checks, focused frontend rendering, preview-artifact publication, and
both-mode desktop/mobile browser coverage have passed. The four responsive
screenshots were reviewed with no overflow or presentation defect found.

John approved promotion on 23 August 2026. The validated bundle is now the
tracked 72-file `data/` contract. The previous tracked data is retained in the
ignored recovery folder
`test-artifacts/workbook-export-promotion/20260823215439556/previous-data`.
The complete `pnpm test` suite passes against the promoted data: repository,
vendor, CSV, 59 export-bundle regressions, staged workflow, reconciliation,
artifact safety/build, and both-mode browser checks. The final artifact contains
114 files. A separate real-data visual check rendered all 43 Family and 64
Everyone entries with no mobile overflow or browser warning/error. The first
draft, filters, and compact presentation are on Pull Request #68 and passed
their pre-medal preview checks. The medal-position extension is local work
with its refreshed export promoted and its complete local suite and responsive
review passing. After the Gallery integration, the complete `pnpm test` suite
passed repository safety, vendor, CSV, Gallery validation and contract tests,
News regressions, staged-export and reconciliation checks, artifact safety, the
114-file build, and browser smoke coverage for both modes at desktop and mobile.
Refreshed News and Gallery screenshots were reviewed without overflow or layout
regression. Merge commit `65190fe` is pushed to Pull Request #68. GitHub reports
the PR clean and mergeable; the required `Test static site` check and the
combined Netlify Deploy Preview both passed on that commit. Nothing from Pull
Request #68 has been merged, published, or released.

## Prior work: owner-curated photo and video gallery, Phase 1

### Status

Completed locally on 23 August 2026 on
`codex/curated-gallery-phase-1`. The site now has a mode-preserving Gallery
page with photo/video filters, responsive media cards, an accessible native
viewer, deliberate empty and unavailable states, and featured Race moments
panels on the landing, Championships, Overview, and athlete pages. The two
mode-specific manifests are intentionally empty until approved media is ready;
no private family photos or videos were invented, copied into Git, or
published.

Gallery media is owner-curated and hosted outside Git. The repository contains
only mode-specific metadata in `gallery-data/family.json` and
`gallery-data/everyone.json`; the preview artifact contract permits exactly
those two JSON files and rejects a stray media file. Every entry is validated
against the public result data and public athlete roster for its site mode.
The public schema records race date, event, distance, and tagged athlete IDs,
so a future authenticated uploader can first choose a date, then choose one of
the exported event-and-distance races on that date, then tag people from the
relevant site roster. Actual file transfer, authentication, consent capture,
and moderation remain deliberately out of Phase 1 until a storage and access
model is selected; no non-functional upload control is exposed on the public
site. Captions are public manifest fields. Geotags and embedded device metadata
remain private media-repository metadata; public derivatives strip them and the
public manifest has no geotag field.

The shared owner-maintained `gallery-data/hidden-athlete-ids.json` list now
provides a person-tag opt-out. Adding one public athlete ID suppresses every
tagged item from the Gallery, featured Race moments, and athlete profiles in
both modes before the browser creates a media element, so hidden media is not
requested during page rendering. The gallery fails closed if the list is
missing or malformed. The file contains IDs only, never names or request
reasons, and its public-static limitation is documented: complete takedown also
requires removing the file from the external media host.

Every non-vacant Current and All-Time championship table now has a photo podium
made from its first three workbook-exported ranked rows. Overall and every
distance dropdown retain the original Current-then-All-Time order, and each
full table remains directly below its podium with every original column and row
still present. The exported rank supplies matching medals in the card and the
table. Category badges display only their first word while preserving the full
exported value as an accessible label, and time/pace values use one consistent
line break. Mobile keeps all three podium cards in one compact row instead of
stacking them into a long page.

Approved athlete-tagged gallery media decorates the corresponding podium card;
manifest order remains the editorial choice, with a photograph preferred over
a video poster. Suppression is applied first, and a missing, suppressed, or
unavailable image leaves a branded initials fallback without changing the
ranking. Vacant and no-result exports keep their valid tables without inventing
a podium.

Final `pnpm test` passed repository safety, vendored-library checks, CSV
validation for both modes, gallery manifest and race/tag association checks,
gallery contract regressions, the age-grade contract, analytics and release
workflow regressions, export workflow regressions, preview-artifact safety and
build checks, the 109-file preview artifact, and browser smoke tests. Browser
coverage includes Gallery and championship podiums in both modes at 1440 x 900
and 390 x 844, synthetic populated photo and video states, category and
time/pace presentation, matching podium/table medals, opened distance groups,
filtering, escaped hostile captions, viewer focus restoration, featured
moments, athlete associations, global person-tag suppression without
hidden-media requests, invalid-manifest and invalid-suppression fail-closed
behavior, and mode isolation. Empty/fallback and populated desktop/mobile
Championship and Gallery screenshots were reviewed; no horizontal overflow was
found and the mobile podium remained a compact three-column row.

Excel and the private workbook were not inspected or changed. Pull Request #69
merged into `main` as `f4e0305`, and its GitHub Pages deployment succeeded. The
Gallery UI, manifests, suppression contract, featured moments, and championship
podiums are therefore the production baseline inherited by later work. The two
mode-specific manifests remain intentionally empty until approved external
media hosting and real media entries are supplied.

## Prior work: header refinement, Head-to-Head rename, and workbook-locked age-grade calculator

### Task title

Header refinement, Head-to-Head rename, and workbook-locked age-grade calculator.

### Status

Completed locally on 23 August 2026 on `codex/header-layout`. The shared header
places Updated at the top right, groups navigation at the left, aligns Pace at
the far right, and removes the redundant Family/Everyone button. On athlete
pages, Championships becomes the mode-preserving Back to Championships link;
the obsolete championship-type strip is removed and the compact athlete banner
puts Athlete Profile and the athlete name on one line. The desktop header is
176px tall, down from 269px, and the athlete banner is 86px, down from 185px.
Mobile uses two navigation buttons per row, keeps Updated above them, and has no
horizontal overflow.

The former Calculator navigation item and `calculator.html` are now Head to
Head. A distinct Calculator item opens `age-grade-calculator.html`, where an
athlete selects their name and distance and enters one paste-friendly duration.
The field accepts `MM:SS`, `H:MM:SS`, compact digits such as `2430`, and longer
compact times such as `14530` or `14530.5`; the optional decimal is retained as
tenths of a second. It normalizes on blur and updates the percentage as soon as
the duration is valid.

Excel remains the calculation master. The private working workbook was backed
up before modification at
`C:\GitHub\_private_workbooks\backups\Family Age Grading Table v2.0 CLEAN RESTORE 20260616 CODEX BACKUP BEFORE AGE GRADE CALCULATOR 20260823-092353.xlsm`.
The source and backup both had SHA-256
`663D41FDA2DB3EC761E2EDFECC58897F2DB5D2C8C23B69360DCDBCA43B8D9CAE`.
The workbook exporter now verifies the live `RaceResults` formula and display
format, checks calculated results against it, and exports full-precision
age-graded standards plus a formula signature, version, and conformance value.
The browser performs only the final exported-standard/time division and refuses
to enable the calculator if any contract value differs. Final workbook
verification found zero formula errors, all calculator module markers present,
and SHA-256 `4B1D11EA6946F0A8A58691B767610CA417D12DE7BAC5F0C9EAD43B368C439AB9`.

The complete workbook export produced bundle
`20260823T134439531Z-0EFF6180`: 70 public CSV files, including 60 Family and 110
Everyone calculator rows. Staged validation passed before promotion. Human
review confirmed that the only non-calculator reconciliation differences were
row order in `athlete_results.csv` and corresponding internal `SourceRow`
numbers in absolute records; visible result and record values did not change.
John separately approved full-bundle promotion. The prior tracked data remains
recoverable at
`test-artifacts/workbook-export-promotion/20260823141116609/previous-data`.

Final `pnpm test` passed repository safety, vendored libraries, both-mode CSV
validation, the Excel/JavaScript contract tests, analytics, release-path and
workflow regressions, export-bundle and staged-workflow regressions,
personal-best reconciliation, preview-artifact safety, the 102-file public
artifact build, and browser smoke tests. Browser coverage includes both modes at
1440 x 900 and 390 x 844, compact time entry, workbook-exact output, invalid
time guidance, and deliberate formula-signature mismatch fail-closed behavior.
Desktop/mobile Calculator and Head-to-Head screenshots were reviewed. Pull
Request #66 was merged into `main` as `aa16b79` and its feature branch was
removed locally and remotely. The automatic GitHub Pages deployment succeeded,
and the production Calculator returned HTTP 200 in both Family and Everyone
modes.

## Prior work: workbook-owned athlete deactivation

John approved the athlete-deactivation requirements and explicitly authorized
inspection and modification of the named private working copy on 21 August
2026. A timestamped backup was created outside the repository and verified
byte-for-byte before any edit. The working copy now implements the approved
contract in worksheet formulas and VBA; the backup remains unchanged.

`ProfileStatus` is a closed `Active`/`Inactive` list. Result eligibility fails
closed, and inactive athletes are excluded before every public leaderboard,
Hall of Fame, record, history, standard, target, comparison, and athlete-profile
export is selected or ranked. Workbook validation now rejects blank or unknown
statuses, incorrect source wiring, and any inactive athlete ID or name found in
the staged CSV tree. No JavaScript change and no public `ProfileStatus` column
are required.

The full authorized workbook export completed with bundle ID
`20260822T013004265Z-1DF86180`. Repository staged-bundle validation passed all
68 public CSV files. The two existing inactive participants had references in
12 tracked public files and have zero references in the staged bundle. The 13
meaningful file differences are the expected Everyone-mode removals,
re-ranking, dependent standards/targets, and manifest row-count updates; every
Family-mode file is unchanged. Workbook visual review found no layout
regression, and the saved validation sheet reports post-export PASS with zero
issues.

The exact validated bundle has been promoted into tracked `data/` on the local
`codex/athlete-deactivation` review branch. The promotion tool retained the
previous tracked data in an ignored recovery folder. The branch is prepared for
Pull Request review, but nothing has been merged, published, or deployed.
Publication remains a separate review and approval step under the workbook
export workflow.

Final repository verification on 21 August 2026: the complete `pnpm test` suite
passed repository safety, vendored libraries, both-mode CSV validation, export
bundle and staged-workflow regressions, preview-artifact safety, the preview
build, and browser smoke tests. The same browser suite then passed against an
ignored preview populated with the staged export when its expected values were
also sourced from that staged bundle. Family and Everyone desktop/mobile
screenshots were reviewed. A focused browser check confirmed that both inactive
athletes' old profile URLs render `Athlete not found` and preserve the selected
site mode. The complete suite, focused profile check, and screenshot review all
passed again after local data promotion.

Everything approved before this requirements task is delivered and merged. #54
settled the personal-best export contract and #55 delivered the reconciliation
harness, both on 14 August 2026; #57 to #60 followed on 15 and 16 August. All of
it is described below, and production was verified on 16 August 2026.

The Ace of Race visual restyle is the one approved item that never shipped: it
was split off, and its Pull Request has since been closed rather than parked.

## Merged on 14 August 2026

### #54 The personal-best export contract

The four open questions in
[Proposed workbook-owned personal-best export](personal-best-export-proposal.md)
were settled, fixing the contract the workbook can be built against. Settling it
is not approval to build it, and the repository work that document lists stays
unapproved until an export exists.

The tie-break outgrew this export and is now stated once in
[Workbook Tie-Break Rules](tie-break-rules.md), because the same chain governs
`athlete_comparison_targets.csv`, the proposed `data/personal_bests.csv`, and
the workbook's overall-crown comparison. Older wins over more recent, reversing
what the comparison contract previously said; ties are compared on the unrounded
age grade first, which is why `AgeGradeExact` is in the schema. No exported row
changes: there is no tie in the current results for any of it to decide.

### #55 The reconciliation harness

`scripts/reconcile-personal-bests.mjs` compares a draft workbook personal-best
export against what `athlete.html` renders today, so a disagreement is a
decision taken deliberately rather than something an athlete later notices about
their own profile. It exists before the export does, because a trial export can
then be checked the moment it lands instead of waiting on new tooling.

It reads the rendered page rather than recomputing anything. The defect it
serves to close is that one concept has two selectors; a third selector living
in a reconciliation script would repeat the mistake. It drives the real page in
the real browser and reads the Personal Bests cards out of the DOM.

Two modes: `--export <path>` compares and exits non-zero on any difference,
`--emit-current <path>` writes current rendered selections in the proposed
schema. The specimen is a record of present browser behaviour for the workbook
to replicate or knowingly supersede. It is not an export: it carries
`NOT-AN-EXPORT-RENDERED-SPECIMEN` as its `ExportBundleID`, and the script
refuses to write one anywhere inside `data/`.

`loadPlaywright` and `findChromiumExecutable` moved out of
`tests/browser-smoke.mjs` into `scripts/browser-runtime.mjs` so both entry
points launch the same browser. A second copy would have drifted, and a
reconciliation that reads the page has to launch what the test suite launches or
its result means nothing. No behaviour changed; the full suite passes.

### Measured on 13 August 2026

Both from the harness itself, against the current export:

- **Personal bests render identically in Family and Everyone.** All 96
  selections across 19 athletes match in both modes. This was the premise behind
  exporting the file as `shared` rather than per-site, and it had not previously
  been checked. The script re-checks it on every run unless `--site` pins one
  mode.
- **96 rendered selections exist across 19 athletes**, against a theoretical
  maximum of 380 (19 athletes x 5 distances x 2 result classes x 2 benchmark
  types). Most cards are legitimately empty, which is why settled decision 2
  exports no placeholder rows.

## Merged on 15 and 16 August 2026

Four Pull Requests landed after #55 and are recorded here so this section is not
stale by omission.

- **#58 Athlete ID format guard.** `scripts/validate-csv.mjs` now requires every
  `AthleteID` in `data/athlete_results.csv` to be lowercase letters and digits
  separated by single hyphens. The workbook annotates participants with status
  markers, and a marker reaching the ID silently renames the athlete without
  anything downstream noticing: every exported table carries the same renamed
  key, so the reference checks resolve and the bundle validates, while
  `athlete.html?id=...` links published earlier stop matching anyone. The guard
  is applied where the ID is minted rather than at each referencing column, and
  reports once per athlete rather than once per result row.
- **#57, #59, and #60 routine data refreshes**, on 15, 15, and 16 August 2026.
  `data/` now carries `ExportBundleID` `20260816T181341410Z-0452E180` with
  `LastUpdatedUTC` of `2026-08-16T18:13:48Z`.

## Production verified on 16 August 2026

The first recorded production check since #43. It covers everything that
deployed in between, including the #52 mode-aware title, which had never been
confirmed live.

- **Both modes load and are correctly named.** Family renders
  "Family Running Championships"; Everyone renders
  "Age-Graded Running Championships" in the tab, the header, and the subtitle.
  That is #52 working: the tab no longer says Family in Everyone mode. Page
  prefixes survive the substitution, as in
  "Hall of Fame | Age-Graded Running Championships". The athlete page is
  correctly excluded and reads "Carolyn Kevan | Athlete Profile".
- **Mode is preserved everywhere checked.** Every navigation link carries
  `?site=everyone`, the athlete back link resolves to `index.html?site=everyone`,
  and the Records page's athlete links carry `?site=family`.
- **Leaderboards, Hall of Fame, Records, and Calculator all render**, with no
  stuck "Loading" text and no error text on any page checked. Records shows Men
  before Women, which is the P2-01 remediation live: the page keeps exported
  order rather than the old browser-side override.
- **The Calculator separates official from unofficial** into labelled sections
  and shows both badges on one row where a single performance sets both
  standards, as the contract describes.
- **The published-content contract holds.** `AGENTS.md`, `package.json`,
  `docs/tie-break-rules.md`, and `scripts/reconcile-personal-bests.mjs` all
  return 404; `data/athlete_results.csv` and `CNAME` return 200.
  `data/personal_bests.csv` returns 404 because it does not exist yet, which is
  the expected state.

## Leaderboard rank-sequence guard, 21 August 2026

Approved by John on 21 August 2026, ahead of any deactivation work. No merge
state is asserted here deliberately: `git log` carries that, and this file has
gone stale before by claiming one.

`validateRankSequence` in `scripts/validate-csv.mjs` requires each enabled
leaderboard to carry a complete standings sequence. It exists because ranks
are positional: deactivating a participant means recalculating the standings
without them, and a workbook that deletes their rows after ranking instead
leaves a hole, 1, 2, 4, 5.

Nothing else here would have noticed. `Rank` was otherwise only checked as a
number, read once to find the Rank 1 champion for the Hall of Fame
cross-check, and read for places 1 to 3 to derive expected medals. A gap
below third place published silently, and a missing place inside the top
three removed a medal from the championship rather than reassigning it,
because the expected medals are derived from those same rows and agree with
the omission.

Standard competition ranking is accepted, so a genuine tie reads as
1, 2, 2, 4 rather than being reported as a gap. Whether the workbook emits
ties at all is its own business; the guard only requires that whatever it
emits is a sequence. Vacant and "No eligible results" rows are skipped
through the existing helpers, and a malformed `Rank` is left to
`validateNumber` rather than reported twice.

Verified by reverting it: with the call commented out, the new
"rank gap left by removing a ranked row" case fails as
"validator unexpectedly passed", which confirms the guard is what catches a
gap and that nothing else did. Measured before writing it: of the 48
leaderboard files across both sites, 41 carry a contiguous 1 to N sequence
and 7 are the single-row "No eligible results" vacant state. No tie exists
in current data.

## Keeping this file honest

This file has a history of going stale, describing work as in progress after it
had merged. `AGENTS.md` directs agents to read it first, so a stale entry
actively misleads. Keep it describing the settled state, and treat it as
describing *no current work* until someone starts something.

Reconciled against `git log`, `gh pr list --state all`, and
`git ls-remote --heads origin` on 13 August 2026. It had drifted in four ways:
it described the closed #44 as an open draft on a branch that no longer exists,
it listed a `<title>` fix as parked that #52 had already shipped, it omitted
#50, #51, and #52 from what shipped, and it repeated a coverage figure from the
audit that re-measurement does not support. Verify it this way again rather
than trusting it.

## What shipped

Pull Requests #39 to #43 merged on 11 August 2026, all deployed and verified in
production. #39 is the audit remediation described under "Earlier releases"
below. The three items John approved afterwards are listed next; their
bracketed numbers refer to the open-items list as it stood on 11 August 2026,
which has since changed and no longer matches the numbering under "Open items"
further down.

- **#41 Recent Results clock** (then item 4, partially addressed).
  `buildRecentResults` in `athlete.js` measured its twelve month window from
  `new Date()`, so two visitors in different timezones, or the same visitor
  either side of midnight, could see different sets. It now reads
  `LastUpdatedUTC` from the selected site's `siteinfo.csv`, falls back to the
  athlete's own latest exported result, and only then to the visitor's clock,
  mirroring `buildOverviewStats`. No upper bound was added deliberately: hiding
  an athlete's newest result on their own page would be worse than the
  asymmetry.
- **#42 Branding metadata** (then item 5, part one). Description, theme colour,
  Open Graph, Twitter card, and favicon metadata on all seven pages, plus four
  brand images. The only visible effect is the browser-tab icon and working
  link previews; no page content or text changed.
- **#43 Mobile leaderboard cards** (then item 6). Below the 700px breakpoint
  each standings row renders as a card, with the participant name as the
  heading and the rank or medal at the top right. The markup stays one semantic
  table; the layout is a media query reading `data-label` back through
  `content: attr(...)`. Desktop is unchanged.

Three more merged on 13 August 2026:

- **#50 and #51 workflow action bumps.** `actions/deploy-pages` to v5, then the
  remaining workflow actions off Node 20. No site behaviour changed.
- **#52 Mode-aware page title.** Each `<title>` was fixed markup, so an
  Everyone-mode tab read "Family Running Championships" while the header showed
  the exported Everyone name. `site-navigation.js` now replaces the site-name
  portion of the title with the exported `SiteName`, keeping each page's own
  prefix. The athlete page is deliberately excluded: its title names the
  athlete and no site mode, which was already correct.

## Not shipped: the Ace of Race restyle

**Pull Request #44 is closed**, not open, and its branch
`feat/ace-of-race-restyle` no longer exists on origin. John's decision on
11 August 2026 was that the restyle needed more work before it shipped. His
instruction on 13 August 2026 is that if it is redone it must start from
scratch; #44 is reference material, not a base. Redoing it is candidate work
and is **not approved**.

Because the branch is gone, the closed work is recoverable only through
GitHub's Pull Request ref:

```bash
git fetch origin refs/pull/44/head
```

That resolves to `bc14896`, verified on 13 August 2026. It holds the navy
header over the track pattern with gold and coral edges, the Ace of Race mark
and wordmark, a cream page background, the brand palette across headings,
navigation, badges, and cards, and a page-title rename to "Ace of Race".

Of the two corrections #44 carried, one has since shipped by a different route
and one is still only a warning:

1. **Shipped.** `<title>` was mode-blind. #44 would have fixed it by renaming
   the site to "Ace of Race", making the static title mode-neutral. #52 fixed
   it instead by substituting the exported `SiteName`, which keeps the
   workbook's own name visible. Nothing here is outstanding.
2. **Still a hazard.** On `feat/ace-of-race-branding`, `site-navigation.js`
   deletes the code that fills the heading from the exported `SiteName`, and
   `tests/browser-smoke.mjs` removes five identical render gates that assert a
   page rendered *for the requested site mode* rather than merely finishing.
   Main has both today; the heading fill is in `site-navigation.js` from around
   line 166. A restyle built on that branch would regress them, so a redo must
   keep the exported name visible and keep the gates. #44's approach was to
   show it as `#site-name` in the subtitle and collapse the gates into one
   `waitForExportedSiteName` helper.

`feat/ace-of-race-branding` is therefore still not superseded and must not be
deleted. Verified on 13 August 2026: it is the only place
`assets/brand/track-pattern.svg` and `assets/brand/icon-512.png` exist, because
main's `assets/brand/` holds only `ace-of-race-mark.svg`,
`apple-touch-icon.png`, `favicon-32.png`, and `og-image.png`. No Pull Request
was ever opened against that branch, so unlike #44 there is no `refs/pull/*`
copy and deleting it is irreversible. `icon-512.png` is referenced by nothing
and is 512 x 576 rather than square despite its name.

## Decisions taken on 11 August 2026

Both are recorded in `docs/decision-log.md`; neither is outstanding.

1. **The no-third-party-runtime rule is narrowed to site functionality**, with
   the GoatCounter analytics loader as its single named exception. This resolved
   a three-week contradiction between `AGENTS.md` and the accepted 22 July
   analytics decision. No analytics code changed.
2. **The absolute-records matrix is recorded as dated enforcement** of the
   existing workbook-owned decision rather than as a new entry.

Two further choices were made while approving the work above and are recorded
here rather than in the decision log, because they are product preferences
rather than architecture: cards rather than reduced columns or horizontal
scrolling for the mobile standings, because cards keep every exported column
visible; and branding metadata before the visual restyle, because the two carry
very different review risk. The second of those is why the restyle could be
parked without holding anything else up.

## Audit completed on 12 August 2026

Pull Requests #19 to #32 have now been audited. The durable report is
[Audit of Pull Requests #19 to #32](pr-19-32-audit.md). It records the review
method, a Pull Request-by-Pull Request disposition, historical issues already
remediated, and four open P2 findings. No remediation is approved merely by
being documented there.

The personal-best reconciliation found no current visible disagreement: all 70
distinct Family and all 96 distinct Everyone All Time benchmark keys select the
same source performance in JavaScript and the workbook export. The architecture
conflict remains because the selectors are independent, their tie-breaking can
diverge, and the Family pairwise export does not cover every direct profile
route.

**Correction to the audit's coverage figures, 13 August 2026.** The audit says
Family "omits eight result-bearing athletes outside the Family roster" and that
Everyone's one athlete without benchmark rows "has no public result to select".
Both were re-measured against the current export and neither is quite right.
`data/athlete_results.csv` holds 19 distinct athletes, all of them
result-bearing. Family's `athlete_comparison_targets.csv` names 12 of them, all
as challengers, and carries benchmark rows for 11; **seven** are absent
entirely. Everyone names all 19 and carries benchmark rows for 18. The single
athlete with no benchmark rows in either mode is `jess-graham-kevan`, who does
have a public result: one 1 Mile run. 1 Mile is not one of the five distances
either the export or the athlete page supports, which is why no benchmark
exists and why that profile renders five empty personal-best cards today. The
audit's "eight" is seven absent plus that athlete, which are two different
sets. The figure in
[Audit of Pull Requests #19 to #32](pr-19-32-audit.md) has been left as
written, because it is a dated record; this note is the correction.

Validation on 12 August: `git diff --check` passed; every non-browser stage of
`pnpm test` passed before the command wrapper's two-minute limit; and the final
browser suite passed separately for both modes at desktop and mobile sizes,
with responsive screenshots regenerated under ignored `test-artifacts/`.

## Audit findings remediated on 12 August 2026

John approved P2-01, P2-02, and P2-04 for implementation. All three remove a
case where the repository overrode, or claimed authority it did not have over,
something outside its control.

- **P2-01.** `records.js` sorted record groups Women before Men, reversing the
  workbook-owned export order that the validator requires, and its browser test
  reimplemented the same override so the test protected it. The page now keeps
  the order in which groups first appear after the exported `SortOrder` sort,
  and the test derives the expected sequence from the export under test instead
  of restating the matrix. The visible effect is that the Records page now
  renders Men before Women, matching the export.
- **P2-02.** The custom-domain release gate checked only that `CNAME` was
  syntactically a hostname, so any valid hostname could take the
  preview-skipping route and self-approve it. It now requires exactly
  `www.aceofrace.com`, compared case-insensitively so a case variant of the same
  host is still accepted.

- **P2-04.** The guided routine-data updater asked for `PUBLISH` before the Pull
  Request existed, then merged as soon as the required check passed. `PUBLISH`
  therefore could not be approval of the exact committed diff or the responsive
  screenshots, neither of which existed yet, while the release documentation
  said both were reviewed before approval. The updater now stops after the
  check, prints the Pull Request, its `gh pr diff` command, and the run holding
  the screenshot artifact, and requires a separate exact `MERGE`. After that
  confirmation it re-reads GitHub and re-verifies Pull Request identity, that
  the head commit is still the validated one, and that the required check still
  succeeds, so a push during the review pause is refused rather than merged.
  Declining leaves the Pull Request open and the update resumable from the new
  `checked` phase. `--approve-merge` exists for non-interactive use, alongside
  the existing `--approve-promote` and `--approve-publish`.

All three were verified by reverting them: restoring the group override fails
the Records assertions in all four mode/viewport combinations plus the synthetic
edge case, removing the hostname pin fails the release-path tests, and
bypassing the merge confirmation fails the updater's main-flow assertions.

The P2-04 change was documented across the release protocol, the workbook export
workflow, the preview-deployment notes, and a dated correction on the
"Main is PR-gated" decision-log entry, which had described `PUBLISH` as the
merge approval.

P2-03 remains open below. The full record stays in
[Audit of Pull Requests #19 to #32](pr-19-32-audit.md).

## Open items

None of these are approved work. Each needs John's explicit scope before
starting.

1. **The private workbook is not portable.** It holds a hardcoded
   `Private Const STAGING_PARENT`. Moving or re-cloning the repository breaks
   exporting until that constant is edited by hand. Documented in
   `docs/workbook-export-workflow.md`; the fix is a workbook change, not
   repository work.
2. **The repository is public.** `data/athlete_results.csv` carries real names,
   age categories, event names, and dates, and is readable and indexable on
   GitHub regardless of the site's `noindex`. Closing that route needs a private
   repository, which needs a paid GitHub plan for Pages to keep working.
3. **Workbook-owned recency for Recent Results.** #41 removed the visitor-clock
   dependency, but the browser still computes a rolling twelve months rather
   than reading the workbook's own Current/12-Month period membership. The
   complete fix is an Excel/VBA-owned column on `data/athlete_results.csv`.
   Recorded in `docs/roadmap.md`.
4. **The athlete page derives personal bests in JavaScript.** Audit finding
   P2-03. **Blocked on the workbook, not on repository work.**
   `buildPersonalBests` in `athlete.js` selects each distance's fastest time and
   best age grade in the browser, while the Calculator reads workbook-owned
   `athlete_comparison_targets.csv` for the same two benchmarks. Current public
   rows agree on every key, but the agreement is contingent rather than
   enforced.

   The repository cannot close this. The fix needs a workbook-owned export;
   generating that file here would be the second source of truth, pointing the
   page at an export that does not exist would empty a working section, and
   keeping the JavaScript selectors as a fallback is the silent fallback the
   audit warns against. The design, the measured coverage gap, and the exact
   current behaviour the workbook must replicate or supersede are written up in
   [Proposed workbook-owned personal-best export](personal-best-export-proposal.md).

   **The design is now settled; the export is not built.** John decided the four
   open semantics questions on 13 August 2026: the workbook applies the tie-break
   already written in `docs/athlete-comparison-export-contract.md` rather than
   the browser's accidental date-only behaviour, absent results get no
   placeholder rows, a performance that is both benchmarks exports as two rows,
   and `Period` is carried with `All Time` as its only value. Those are recorded
   under "Settled semantics" in the proposal, along with a divergence found the
   same day: the browser skips the **first** criterion of both documented
   tie-break rules and resolves on date alone, so the two paths differ today in
   rule even though no current key exercises it.

   What remains is a workbook change, and it is John's to start. Settling the
   contract is not approval to build it, and the repository work listed in the
   proposal stays unapproved until an export exists.
5. **`og-image.png` is oversized.** 1200 x 630 is correct, but 984 KB is roughly
   five times heavier than it needs to be. It is published unmodified because it
   is John's artwork. Worth recompressing before the site is shared widely.
6. **Estimated dates of birth are not marked.** The private Participants sheet
   holds a `DOBStatus` column and nothing about it reaches the site, so every age
   grade is presented with identical confidence whether or not the date of birth
   behind it is known. Age grade is computed from age, so an estimate propagates
   into the score, the category, the rank, and the medals that follow. Design
   agreed 16 August 2026 and written up in
   [Proposed workbook-owned DOB status export](dob-status-export-proposal.md).
   **Blocked on the workbook**, and one question is still open there: the exact
   `DOBStatus` vocabulary, which validation has to pin to a closed set.
7. **Athlete deactivation is implemented in the private workbook but not yet
   released.**
   The Participants sheet holds a `ProfileStatus` column. John's decision,
   confirmed as an implementation requirement on 21 August 2026, is that
   deactivation removes every mention of a participant from the current site,
   retroactively and going forward, and publishes no new result of theirs.
   [The approved requirements](athlete-deactivation-requirements.md) replace the
   earlier roadmap proposal. The authorized working copy now excludes inactive
   athletes before recalculating every public output and rejects any inactive
   name or ID in a staged bundle. This needs no website code and no public status
   export. Git-history exposure remains accepted; the scope is display, not
   erasure. The validated export is promoted only on the local review branch;
   the current website remains unchanged until a separately approved data
   release.

## Notes worth carrying

- The absolute-records matrix validation is deliberately strict. If the workbook
  ever legitimately gains or drops a supported distance, or exports the sexes in
  a different order, validation fails until `absoluteRecordSexes` and
  `absoluteRecordDistances` in `scripts/validate-csv.mjs` are updated in the
  same change.
- `tests/preview-artifact-safety.mjs` deliberately writes one probe file into
  tracked `data/`, one into `vendor/`, and one into `assets/brand/`, then
  removes them and asserts none survived. If a run is killed mid-test, delete
  any `__artifact-contract-probe__` file before committing.
- `tests/browser-smoke.mjs` keeps its own `parseCsv` helper. It is Node-side
  test scaffolding using the validator's algorithm, and the browser parser test
  compares against it deliberately. It was not replaced with the exported
  `parseCsv` in `scripts/export-bundle-tools.mjs`, which does not trim field
  values.
- The mobile standings cards make the Championships page at 390px roughly twice
  as tall as the old cramped table: about 8,570 CSS pixels against 4,450 for
  Family, and about 11,350 for Everyone. That is inherent to cards and was the
  accepted trade for readability.

## Earlier releases

Pull Requests #33 to #37 merged on 10 August 2026: the original audit
remediation, the switch to publishing a built artifact rather than the
repository root, `noindex` on every page, a data refresh, and the staging-root
correction.

Pull Request #39 merged on 11 August 2026 and remediated five audit findings
with no visible behaviour change: a fail-closed gate on the artifact build's
output directory, complete-matrix validation for `absolute_records.csv`, the
escaped `DisplayDistance`, published-content contracts for `data/` and
`vendor/`, and a shared full-text CSV parser matching the repository validator.
Pull Request #38 was closed rather than merged, superseded by #39.

The Pages source is `build_type: workflow`. The last recorded production
verification was after #43: both modes load, the card layout is live, brand
assets return 200, and `AGENTS.md` returns 404. #50, #51, and #52 have deployed
since and no production check is recorded for them, so the mode-aware title has
not been confirmed live.

## Environment notes

These caused three separate production failures on 10 August and are worth
keeping in mind.

- The canonical clone is `C:\GitHub\family-running`. A stale duplicate exists at
  `C:\Users\johnk\OneDrive\GitHub\family-running` and must not be used.
- The canonical workbook is in `C:\GitHub\_private_workbooks\`. A duplicate
  exists under OneDrive. Running Excel macro automation against a synced folder
  risks the sync client locking files mid-export.
- A workbook copy predating 1 August lacks the `AthleteComparisonExport` module
  and cannot complete an export.
