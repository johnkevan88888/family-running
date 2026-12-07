# Decision Log

## Celebrity leagues use the championship standards and separate participants — 4 December 2026

The canonical Excel workbook has independent Celebrity Participants and
Celebrity Races tables, joined by celebrity IDs. The grading rules use the
same lookup tables and age-on-race-day calculation as championship races.
The celebrity export owns its own best-result selection and rankings.

The website displays one shared league in both existing site modes.
The workbook exports overall and per-distance standings, keyed in the
bundle manifest. The existing 72-file capability stays available during
review. When the shared celebrity file is promoted as part of the complete
74-file bundle, the guided updater requests the extended contract. The
export supplies the standard league columns, including the time class and
age-graded category. The time class records whether a result is backed by
official timing or a published source. Dates of birth, grading factors and
editorial notes remain private.

The athlete comparison reads the active site mode's existing All-Time
leaderboard exports and a workbook-exported insertion position based on the
published age grades. A visitor-selected result is highlighted and unranked.
Changing distance switches both the workbook-exported result and its position.

## The suite can run checks in parallel, and `--jobs=1` is the revert — 9 November 2026

Per-check timings taken from a CI log show one check, `Gallery D1
expression-depth parity tests`, is 289 s of the 809 s suite in CI and 427 s
locally. No amount of concurrency beats that, so the ceiling is about 2.8x and
there is nothing to gain beyond three or four workers. Reworking that check,
not more workers, is the next lever.

`scripts/run-all-tests.mjs` runs three phases: the gates, then the artifact
build, then everything else concurrently. `scripts/check-lanes.mjs` holds the
exceptions and the reasons, and `tests/check-lanes.mjs` derives both resource
groups from the test sources so a declaration cannot drift from reality. The
browser group is capped below the run width because the progression chart's
resize wait is load-sensitive; the data-update group is a mutex because those
checks use fixed paths under `test-artifacts/` instead of directories of their
own, and the real fix is for them to stop doing that.

`--jobs=1` is not the parallel runner with one worker. It is the loop this file
has always had, in registration order with output passed straight through, so
one flag restores months of known behaviour without touching code. Output is
buffered per check only on the parallel path, because interleaved stdio from
several checks is unreadable, and failures are re-printed together at the end
in registration order so none scrolls away behind later passing blocks.
Nothing is ever retried: a check runs exactly once, and a failure stops new
checks from starting while the running ones finish.

## A pending protected archive run names its stage, in log output only — 8 November 2026

A protected archive run that reaches no result returns
`{ok:false,state:'pending',publicationEnabled:false}`. Fifty-five returns
shared that one object and said nothing more, so a stalled job could not be
told apart from a stale main, a missing host proof or a refused configuration
without reading the source. Each return now names a stage through the existing
`reportArchiveDiagnostic` observer, which the runners write to stderr.

The reason is a fixed string from one exported list, `pendingReasons`, for a
specific reason: the protected runner holds Cloudflare Access credentials and
runs in a public repository, so everything it writes to stderr is published in
the Actions log. A reason is never an error message, URL, origin, storage key,
SHA, job/attempt/asset ID or athlete ID. Validation substitutes rather than
trusts: an unlisted reason is reported as `unclassified`, so a mistake costs
one word of diagnosis instead of leaking. Each reason is also constrained to
lowercase letters and hyphens, which makes every one of those shapes
impossible rather than merely absent.

The reason reaches log output only. The result object is unchanged
byte-for-byte, because callers, D1, the Worker contracts and stored job state
all assert on that shape. The three duplicate definitions of it are now one.

## A suspended run is INVALID, not a failure — 7 November 2026

Two full-suite runs failed and were investigated as code flakes before the
System log showed the machine had entered Modern Standby mid-run. Both
surfaced through waits that had expired, so they presented as content faults.
Every expiring wait now reports the duration, the condition and the last
observed value. `scripts/run-all-tests.mjs` samples both clocks on an interval
and exits 75 with an `INVALID:` line when either is more than 30 s late,
assessed after a check fails as well as after one passes, because the failing
path is the one that produced both misdiagnoses; neither clock is trusted
alone, since whether the monotonic clock accrues across standby is platform
behaviour. The updater runs everything through `spawnSync`, so no timer can
fire: it queries the System log per phase boundary instead. It stops at the
workbook export and staged validation only. Every later boundary warns and
continues, because each is already followed by its own re-check -- the suite's
own exit 75, the pre-merge re-read of pull-request identity with
`--match-head-commit`, live production verification -- so a machine asleep
while CI runs must not cost a fresh export, and a suspension must never
abandon a completed merge unverified. An unreadable log always warns: a
diagnostic that is unavailable must not refuse a refresh.

## Browser checks use the pinned Chromium; artifact probes use a copy — 6 November 2026

Playwright's pinned Chromium is the default for every browser check and is
mandatory under `CI`. Until this change CI ran the runner's Google Chrome
156.0.8078.79: GitHub's `ubuntu-latest` image pre-sets `CHROME_BIN`, which was
consulted before the `CI` branch, so the workflow downloaded a pinned Chromium
it never launched. `CHROME_BIN` is now ignored entirely — it is set by
third-party images, not deliberately here. The only ways off the pinned build
are `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` and, locally,
`FAMILY_RUNNING_USE_INSTALLED_BROWSER=1`; under `CI` anything else fails
closed. `img.decode()` was also the wrong assertion — it is a rasterisation
request that Chromium 149 refuses for a vector source at `deviceScaleFactor: 2`
— so the checks wait on `complete`/`naturalWidth`. Artifact-safety probes
mutate a throwaway copy of the build inputs rather than the live tree.

## Node 24 and whitelisted Hall of Fame card types — 6 November 2026

Node 24.x is required. `scripts/node-engine.mjs` is the single declaration; the
test runner and updater enforce it, and `tests/node-engine.mjs` checks that
`package.json`, `.nvmrc`, both workflows and `netlify.toml` agree with it. The
suite uses `await using`, which Node 22 cannot parse and which failed ten
minutes in. The updater checks separately because `update-website-data.cmd`
bypasses pnpm. An exported value reaching an attribute is matched against a
known set, not escaped: `CardType` reached a `class` attribute, where escaping
would still admit an invented class. Element text is still escaped.

## Five-mile results use the Overall-only model - 28 October 2026

John explicitly chose results and Overall only for `5 Mile`, following the
existing one-mile model. Do not add dedicated five-mile championship tables,
crowns, absolute records or calculator options. The export remains 72 files
with the existing headers, age-grade formula signature and schema fingerprint.
The workbook capability ID adds `official-news-distances=7`, rejecting an older
exporter that could otherwise omit five-mile News with the same CSV schema.

Excel/VBA owns source normalization, News milestones, Overall replay and crown
selection. Correct `5 MIle` through the combined lookup queries and result
label without changing any numeric standards or factors. News permits the
canonical `5 Mile` label and requires all eleven fields in each unavailable
Distance context to be blank. Its Overall contexts retain the full contract.
The browser only displays exported facts and includes the distance in filters.

## Gallery race choices use each runner's longest Official result — 25 October 2026

John requested that the uploader exclude Unofficial times and shorter splits,
including officially timed splits. The generated catalogue filters on exported
`TimeClass` first, then keeps the longest distance per athlete, exact event and
date. It applies in Family and Everyone; a different athlete's standalone 5 km
remains selectable even when someone else completed the half marathon. The
public result-bearing roster remains complete for other people pictured.

This is editorial selection using exported facts; it changes no workbook data,
championship calculation, public result detail or published photo association.
Supported distance labels are compared by physical length, never alphabetical
order; unknown Official labels fail generation. The source-revision namespace
changes with the policy so saved indices and consent cannot be reinterpreted
against a reordered catalogue. Existing history, originals and publication gates
remain intact. The private services use the rebuilt catalogue; release and
activation require the existing separate approvals.

## Run routine data updates in a dedicated Git worktree — 25 October 2026

John requested that irrelevant Git changes stop blocking the data updater.
Fresh updates now use a dedicated, reusable worktree from fetched main. The
normal checkout's branch, files and index are not switched, stashed, reset or
included. This separates unfinished work from the exact source and complete
CSV bundle the updater validates. Cleanliness and data-only restrictions remain
strict inside the updater workspace.

The workbook's fixed staging parent remains under the primary checkout. A
shared physical-path and reciprocal Git-registration gate verifies the isolated
workspace before Node validation or the PowerShell exporter uses that location.
Existing saved updates keep their original execution path. PROMOTE, PUBLISH,
fresh review, MERGE, exact-head checks and production verification retain their
existing meaning. Isolated cleanup detaches only its own folder and does not
advance local main. The managed folder and its generated test evidence remain
available for reuse; recorded export/promotion/state artifacts retain their
existing verification-dependent cleanup rules.

## Current-code batch publication keeps the original held run — 23 October 2026

An old Actions rerun executes its original checkout. After an anchored review
refresh, publication may therefore require a separate current-main continuation.
The manual `gallery-batch-publication.yml` uses the existing owner-protected
`gallery-processing` environment and publication/purge concurrency. Inputs are
only the existing job ID and `prepare`/`observe`; the authenticated stored job,
not an input, supplies the original claim/run identity. No claim is reset,
transferred or reacquired. The execution run is separately identified in its
bounded receipt. This is a runner/workflow change, not a Worker or schema change.

Preparation requires the exact owner publication grant, current per-photo
consent/visibility/catalogue/tags/framing and actual derivative-byte checks,
original anchored review history, exact candidate and pinned main/head. It stops
for the separately authorized owner merge. Observation positively verifies that
owner merge and all per-photo checks again, then uses the existing publication,
member-origin and completion ledger operations under the original held run.
Lost responses are resolved through exact durable reads, not blind retries.

After the existing denied same-SHA main-update probe, GitHub access is GET-only;
the App token requests read-only PR permission. Neither phase can process media,
read originals, write consent, close reviews, delete derivatives, purge, merge,
deploy or change credentials/settings. Failure leaves photos/history and the
held claim intact for explicitly authorized recovery. This continuation does
not replace ordinary withdrawal/revocation recovery or infer host absence from
R2 absence. Errors expose allowlisted stages/positions only, not private values.

John approved local testing and repository release with unchanged public output,
then final preparation/publication of #155. That authority does not extend to
new consent, reprocessing, Worker deployment, migration or purge.

## Anchored batch refresh treats PR base metadata as a checked snapshot — 23 October 2026

The approved local correction covers GitHub returning an older PR `base.sha`
after the actual main ref has advanced. An anchored review may accept that field
only after proving `original receipt base -> reported base -> pinned main`
ancestry. Both the list and detail responses must independently pass this proof
and every existing PR identity/ownership check. Missing, malformed, unrelated,
pre-anchor or future snapshots fail closed; neither the field nor the stored
receipt is rewritten. Creation and unanchored replay retain exact-base equality.

The real main ref, bounded original/refresh history, exact one-file tree,
unchanged manifest, current per-photo checks and non-forced branch update remain
the authority. The same bounded snapshot proof applies to subsequent anchored
reads so a successful refresh cannot be falsely invalidated by still-lagging
metadata. Terminal merge, withdrawal and host-absence contracts are unchanged.

Refresh errors report only allowlisted stages, optional bounded photo positions
and existing sanitized transport categories/statuses. No raw errors, responses,
IDs, URLs, tags, consent, hashes or credentials are printed as diagnostics. A
reporting failure cannot change the original result or cause a retry. Local
preparation does not authorize release or another protected refresh of #155.

## Batch review refresh preserves an immutable original anchor — 23 October 2026

John approved local preparation/testing after PR #155 repeatedly received a
stale GitHub test-merge checkout. An ordinary rebase, empty commit or arbitrary
merge must not bypass the batch client's exact review proof. A separate protected
refresh may instead append a bounded, verified two-parent commit: the previous
review tip and newer main. Relative to newer main, its entire tree must differ
only in the exact, byte-unchanged candidate manifest. Main must move forward;
existing photos, ordering, cross-area uniqueness and suppression remain checked.
A newer main alone leaves a healthy review pending for explicit refresh; it does
not become permission to cancel the review or delete its derivatives.

The original head/base, shared manifest and D1 receipts remain immutable. Later
review, owner-publication observation and individual removal validate the exact
refresh chain back to that original anchor, then return the original receipt
identity. Historical proof is never renewed consent. Every member's current
protected eligibility and actual derivative bytes are re-read before and after
the sole non-forced candidate-branch update. A failed final check can close only
the positively identified unmerged review; closure is not storage or host absence.

The separate main-only, owner-protected workflow accepts one existing opaque job
ID and shares publication/purge concurrency. It reads the held job without
claiming/transferring it, changing consent, accessing originals or processing
media. It cannot merge, publish, purge or deploy. No Worker or database change is
required. Release and actual refresh remain separately approved operations;
this decision does not authorize changing PR #155 in the local preparation pass.

## Family originals are saved before tagging — 22 October 2026

The owner requested private saving as soon as photos are added, followed by
tagging, and allowed abandoning the current draft in favour of a fresh batch.
Implement locally first; release and activation remain separate approvals.
The source must remain outside Git and the public artifact, under the existing
owner-only Family storage boundary. Save-first is not a completed tagged intake
or public-use grant: it makes no claims about unidentified people or their ages.

Additive migration `0034` separates the immutable file/writer receipt from editable draft
tags. A preallocated server-owned original identity is adopted by the normal
checked intake, retaining exactly one R2 object and every existing consent,
minors, result, exclusion and framing requirement. The previous local-preview-only
decision is superseded narrowly for these saved files: an authenticated owner
may reopen their original via same-origin CSRF-protected POST, with no-store
binary responses and fingerprint validation. No reusable original URL or new
preview derivatives exist. Terminal deletion blocks this read too.

Pre-tag cancellation closes the sole registered writer before deleting its
exact original. Once a tagged asset exists, only existing archive deletion and
coordinated purge may operate; the new evidence cascades through that exact purge.
Abandoning a batch is not permission to delete previously retained originals or
published photos. No live cleanup or publication accompanies implementation.

## Photo participation is per runner within one exact event and date — 22 October 2026

The Family uploader groups exported races by exact event name and race date,
then offers only that event's result-bearing athletes as runners. Distance is
selected independently for each pictured runner, with an explicit choice if an
athlete has multiple distances. Other people pictured remain separate complete
private tags without an inferred performance. No fuzzy event matching or result
calculation moves out of Excel/VBA.

The additive public `raceResults` field carries only public athlete/distance
associations. Protected new attempts freeze those associations in nullable
`race_results_json`; old attempts retain NULL and their unchanged single-distance
contract. Server-derived associations are rechecked at review/publication, and
the website looks up exact exported values. The scalar race distance remains an
exported anchor for compatibility, never a substitute for each new runner's
distance. Missing/ambiguous results remain unavailable. Consent, tagging,
suppression, independent host verification and withdrawal/purge rules do not change.

## Trusted Family uploads use standing permission and independent saved photo cards — 21 October 2026

- **Status:** Implementation complete on `codex/gallery-family-uploader` and
  approved for repository release; remote activation remains separate. Evidence
  uses generated photos and simulated external services only.
- **Decision:** The Family owner confirms one standing policy for private
  retention and website use. A separate optional guardian confirmation covers
  photos the owner explicitly marks as containing children. Each new review
  still records an independent, fresh consent snapshot with its exact policy
  version, tags, source, framing and existing deadline. No existing consent is
  rewritten or backfilled. A policy change invalidates older standing snapshots;
  re-enabling permission cannot silently revive an old review.
- **Exceptions:** Existing hidden people, pending exclusions, photo-level
  withdrawals and terminal deletion override standing permission. A photo-level
  exception closes all its generations. Allowing a fresh review does not reopen
  them or reuse retired URLs. Cleanup and independent public-host verification
  remain necessary before claiming public removal; originals are not purged.
- **Usability:** The owner selects existing Family athletes by stable ID, with
  saved private people available separately. Every selected image has its own
  durable photo identity, regardless of matching tags or file format. Saved
  drafts use versioned writes and exact retry keys. One checked batch uses the
  existing combined-review pipeline; the page has no publication action.
- **Preview boundary:** This slice keeps previews on the owner's device. Reopen
  saved metadata without downloading an original; reselect the matching local
  file to adjust its framing. Already-checked retained photos can enter review
  without reselecting files. A new private-preview storage lifecycle is deferred.
- **Dispatch boundary:** An optional, separately configured admin credential can
  start only the fixed existing workflow from this server path. Durable admission
  fences uncertain acknowledgements and retries reuse the existing job. No
  credential, protected-environment approval or merge authority is added by a
  repository release. Missing configuration is shown honestly as owner action
  required, not as a running or successful review.
- **Scope:** Family owner use only. Everyone, contributor accounts, commercial
  moderation, real-media work, live purge and publication are unchanged. Forward
  migration 0032 and service activation remain separate from this local evidence.

## Batch publication keeps individual permission and explicit shared history — 21 October 2026

- **Status:** Local continuation of PR #145; not released or remotely activated.
- **Decision:** Publication preparation is an append-only verified owner grant
  on the exact recorded batch review and SAME non-expiring job/run. It creates
  no new claim, consent deadline, workflow input or merge capability. All-member
  current consent/catalogue/exclusion/framing/actual-byte checks precede readiness
  and successful owner-merge observation.
- **History versus authority:** Each member has an explicit immutable batch
  origin, not a fabricated strict-one-photo addition receipt. Positive historical
  merge evidence can be stored after revocation for removal without conferring
  publication authority. New publication alone requires the strict owner-merge
  reader plus fresh unchanged current members/suppression/stable main. The legacy
  historical wire state name is not owner attribution or current permission.
- **Removal:** A later ordinary member removal uses the shared origin but
  proposes an unchanged strict one-item subtraction, preserving siblings. Merge
  races and main outages cannot authorize deleting unclosed possibly-live copies.
  Completed cleanup, retained originals/tags and retirement protections survive.
- **Purge tradeoff:** Raw shared review JSON cannot be retained while reporting a
  member metadata-purged. The smallest supported purge coordinates ALL connected
  terminal assets, each with its own exact owner purge confirmation and current
  proof, under one existing leader claim and atomic transaction. No sibling is
  implicitly approved; a failure rolls back all deletion and only hash-only
  retirement/replay survives successful purge. Hiding remains independent.
- **Boundary:** Forward0031 does not edit0030 or relax single-photo contracts.
  Owner/finalizer ledger imports remain separated from promotion capabilities.
  Local tests do not authorize repository release, remote migration/deployment,
  workflow dispatch, real media, purge, merge or publication.

## A photo batch selects independent consent; it does not combine it — 20 October 2026

- **Status:** Implemented/tested locally for review only; not released or activated.
- **Decision:** A verified owner may freeze an ordered selection of 1–20 distinct
  saved attempts/assets in one inherited area. Original, complete private tags,
  consent, framing, generation, retention clocks and byte evidence stay per photo.
  A separate immutable batch candidate appends the server-derived items at one
  pinned main; it never concatenates or repoints existing single-photo reviews.
- **Safety:** Every member is rechecked by the existing per-photo authority and
  actual-byte path, and SQL checks current eligibility again at intent, PR-write
  admission and review recording. The separate bounded batch GitHub client
  proves one complete manifest change. The single-photo exact-one-addition guard
  remains unchanged. Display/thumbnail bytes may legitimately match for small
  originals; exact generation/role URLs and independent receipts remain required.
- **Coordination:** The existing non-expiring global claim remains held at an
  unmerged batch. Unknown writes cannot become no-PR evidence. Recovery uses the
  same run, settles the shared review, and proves every member's current storage,
  public-host and same-main absence before completion. Missing main is not
  authority to clean an unclosed possibly owner-published generation.
- **Capability boundary:** Promotion-only code is isolated from the owner and
  finalizer ledger/bundles. No new secrets, bindings, settings or workflow inputs
  are introduced. Batch publication and member metadata purge are deliberately
  unavailable in this slice; a one-photo operation cannot bypass ownership.
- **Consequences:** This completes only the queue-to-unmerged-review bridge.
  Before routine batch publication, implement/test all-member publication and
  subsequent individual withdrawal/purge coordination. A repository release,
  remote migration/service activation, rehearsal, merge and publication remain
  distinct approval boundaries. Local tests and an unmerged PR prove none of them.

## Photo-only PRs select regression scope, never publication authority — 20 October 2026

Keep the required Test static site job and standard preview/publication pathway.
An exact Git-diff classifier may select focused checks only for one canonical,
existing area manifest with 1–20 appended new public photos, preserving all old
items/order and all other bytes. Every fixed-origin v2 generation must be fresh:
no within-batch, old or opposite-area identity/URL/generation reuse. Unknown/mixed/invalid or stale
Git evidence falls back to full checks; code and gate changes cannot self-qualify.
No path-filtered workflow, opt-in label/title, skipped required job, secrets,
permission expansion or new merge capability is introduced.

The focused suite retains static safety, both-mode data/Gallery validation,
suppression, result display, framing, candidate/consent/media contracts, artifact
boundaries and responsive browser review. Unchanged services/database/workbook
regressions need not rerun for that narrow data addition. Protected processing,
metadata stripping, fresh consent/exclusion, publication coordination, withdrawal
and host-absence/purge contracts remain separate and unchanged. Public CI never
claims access to private consent evidence. Replacements/removals and broader
editorial changes deliberately retain full CI in this first small slice.

Local tests do not activate the fast lane. Its standard repository release,
required checks, preview and explicit merge approval remain a separate gate.
Batch eligibility does not implement a protected batch producer: that later
coordinator needs individual immutable consent/review bindings and group recovery.
The existing one-photo protected path must not be bypassed to fabricate a batch.

## Upload detection suggests framing; only a confirmed fresh review can carry it — 20 October 2026

John approved automatic browser face detection, manual protected-uploader
adjustment, private saving and fresh-photo review integration locally. Reuse the
shared framing geometry, but do not require a separate local-editor release for
every new upload. Keep the existing root numeric file as a legacy presentation
override; new reviewed photo items may carry optional strict `podiumFraming`.
This deliberately extends the earlier presentation-only decision for NEW reviews
without rewriting any existing photo, consent, review or retirement evidence.

Run the pinned small Pico detector in a bounded same-origin browser Web Worker,
not a remote inference service. Preserve MIT notices and exact upstream hashes.
Temporary suggested face boxes are not identities or complete-person tags.
The owner maps suggestions to existing private tags and confirms numeric framing.
No detection, embedding, landmark, camera permission or inferred identity is saved.

Protected revisions bind owner/area, exact retained source hash, canonical EXIF
orientation and complete tag version under SQL compare-and-swap. Fresh consent
freezes a separate immutable snapshot. Independently decoded oriented dimensions
must match before derivative uploads. Project only exact already-approved public
athlete frames after normal whole-group visibility, suppression and consent gates.
The optional field is part of the same one-file candidate and canonical review
hash. No new GitHub capability, old-review edit, automatic merge or publication
is added. Later framing edits affect later attempts only. Private frames follow
the existing guarded metadata-purge path; Hide retains them with tags/originals.

Source, runtime, UI, SQL/race and both-mode browser tests use fictional identities
and generated media, including an entirely AI-generated positive face fixture.
All detector/uploader/fixture assets stay outside the public Pages artifact.
Repository release, remote migration, affected-service deployment and synthetic
rehearsal are separately approved later; no real-photo processing is included.
See `docs/gallery-upload-face-framing.md`.

## Podium crops are generation-bound presentation, not consent — 19 October 2026

Keep per-photo/person position and zoom separate from the immutable reviewed
Gallery item. A strict root presentation JSON stores only numeric settings under
an opaque digest of the exact public item ID, public athlete tag and both public
derivative URLs. It contains no explicit identities, URLs, private tags or bytes.
The digest is reproducible from public inputs, not a claim of anonymity.

Resolve valid Gallery metadata and whole-item suppression first. Settings cannot
introduce media, change photo selection, grant eligibility or revive a removed
item. New/restored URLs require new framing. Orphan digests stay inert so existing
one-file manifest publication/withdrawal and saved review/consent evidence do not
need migration or rewriting. Unframed/invalid/late settings use the whole photo;
they never guess a face. Video and ranking behavior stay unchanged.

Use the same geometry in a loopback-only local editor and the public podium.
Only the shared runtime script and validated numeric JSON are published; the
editor stays outside the artifact. Publication remains a normal separately
approved site release, with no Worker/database/image-processing change.

## Refresh an unchanged published data bundle, then require fresh review — 20 October 2026

The PR #139 interruption showed that a main advance can safely be recoverable
without weakening the merge gate. A published routine data branch may integrate
a disjoint forward main change only when the original CSVs and deterministic
catalogue remain exact, the full release classifier accepts the result, and
complete local tests/screenshots and fresh GitHub checks pass. Main changes to
data, export/dependency/tool contracts or overlapping files are refused.
The merge is previewed before touching the working tree; local edits are never
discarded, and refresh pushes are never forced.

Recovery uses an atomically written `refreshing` journal, pinned Git parents
and tree, and a persistent fresh-review marker. A crashed local merge or lost
push reply is adopted only when exact evidence establishes its outcome. The
original reviewed head remains authoritative until testing and remote readback
succeed. Every refresh stops at a new review checkpoint, including invocations
that already carried MERGE approval. MERGE still authorizes only the presently
reviewed commit and retains the independent policy, check and live-proof gates.
Refreshing grants no workbook, PR-merge, deployment or cleanup capability.
## Indirect owner replacement preserves the original addition review — 14 October 2026

GitHub can mark an unchanged addition PR indirectly merged at a later owner
replacement commit, whose manifest omits the old photo. Do not change the saved
candidate, consent, tags, review head or original manifest hash to match that commit.

The local terminal client keeps the existing exact-document path. A differing
ADDITION merge is accepted only when the original branch/base/one-file proof
still passes, the reviewed head is an ancestor of the reported merge, the exact
approved item survives, and the merged manifest is an ordered subset of the
original reviewed items. No added/edited item, reordered survivor or cross-area
reuse of that photo's ID/URLs is accepted. The actual merge must still belong to
stable current main, and the reviewed branch must remain unchanged. Evidence
keeps the original candidate hash/head and records the actual merge/main separately.

REMOVAL reviews still require the entire exact reviewed manifest. This exception
settles historical review identity only; it proves neither public-host absence,
manifest removal, fresh consent, purge eligibility nor permission to publish.
Existing storage, witness/epoch, suppression/exclusion, retained-original and
publication/purge coordination checks remain independent and unchanged.
This correction is local-only; release and any live retry need separate approval.

## Archive review recovery and owner job coordination — 11 October 2026

Local `0027` distinguishes review intents from one-way PR POST admission. Checked
no-PR observations can settle only closed requests without admitted POSTs/recorded
PRs. A timeout after admission is uncertainty, not absence; exact closed/owner-
merged PR evidence is required. Upgrade conservatively fences historical intents
without rewriting consent or reviews. All removal reviews need their own terminal
ledger, independently of byte cleanup, current host proof and current-main absence.

Local `0028` chooses operations through owner/session/CSRF/inherited-area private
jobs, not arbitrary workflow inputs. Split service identities and the existing two
protected environments keep credentials separate. Manual main-only workflows take
one opaque job ID and cannot dispatch, merge, deploy or create resources.

A non-expiring global D1 claim and shared Actions concurrency serialize supported
jobs. Publication preparation holds its claim across the separate owner merge,
until checked observation or terminal cancellation. Purge has a separate owner-
confirmed proof/key and cannot overlap it. Failure recovers in the SAME Actions
run, not through expiry or cancellation. Atomic purge consumes private jobs/claims
and keeps hash-only immutable replay evidence; people/unrelated archives survive.

GitHub/D1 still have no shared transaction. The owner must use this publication
path; code cannot restrict arbitrary owner merges outside it. Existing App/main
restrictions and owner environments need separately approved live verification.
This local design grants no live media, purge, deployment or publication authority.

## Terminal archive metadata purge is atomic and separate from Hide — 10 October 2026

John explicitly approved this local-only slice after the earlier broader approval
was insufficient to replace no-delete guards. `0026` grants deletion only inside
one bound INSERT after exact terminal owner request/original absence and all
attempts' current storage, fixed-host, main and addition-review proofs. It retires
opaque identities/keys and deletes only owned operational rows atomically. The
grant consumes itself; interruption cannot leave partial deletion or retirement.
Only hash-only immutable audit/retirement and server time survive. Shared private
people/preferences, unrelated assets and legacy retention remain unchanged.
Hide retains metadata; original deletion is not metadata purge. Every reservation,
including one never admitted to processing, must be reconciled. No public-host
proof is fabricated from an empty storage inventory.

The internal DB-only service has no byte/network capability. Its fixed-client
wrapper rereads both current-main manifests and refuses intervening changes,
but GitHub and D1 cannot share a transaction. A future protected owner/CSRF path
must serialize publication/purge; there is no live purge route or workflow now.
Unresolved pre-review addition intents and all recorded removal intents/reviews fail
closed until positive terminal reconciliation is implemented. Local tests do not
authorize release, remote migration, deployment or live purge.

## Archive services consume exact owner-approved scopes — 10 October 2026

Use a request-local, non-serializable authority after verified Worker Access,
bound to the existing owner, inherited area, exact attempt and fixed service
purpose. Never fabricate a browser owner. Origin, delivery version and current
epoch/witness checks remain mandatory on every archive service operation.
Processing has originals/staging; promotion has staging/approved; the verifier
has DB only. The finalizer is independently bundled and has originals/DB only;
it consumes an existing owner deletion request, never creates consent or a request.
No service environment may contain all the buckets. Legacy v1 routes retain
their checks; only well-formed new non-binding scalars are removed before their
unchanged exact-environment validation. Archive routes never use that helper.

Two immutable tier-absence checkpoints certify exact closed-generation cleanup
by their separate storage services. They are not host proof. The verifier still
performs the fixed-origin, current-version witness protocol and every historical
target observation; a manifest receipt requires current host and terminal-review
proof. Prepared-review recovery avoids source replay. Current main is read through
the existing narrow GitHub client before restoration: historical DB receipts do
not permit retired IDs/URLs to reappear. Hide stops at an unmerged exact one-file
removal review if main still references the item. Allow plus fresh complete-person
consent creates a new generation and stops at an unmerged addition review.

Containment requirement fragments cover private-archive/v1/, derivative-staging/v2/
and media/v2/ with exact 24-hour multipart abort rules. They neither replace bucket
policies nor delete objects, and never count as synchronous cleanup or host proof.
Actual remote policies must be read and verified at a separate activation gate.

At that earlier checkpoint metadata purge remained disabled. Safety review rejected introducing an irreversible
purge migration/service under the broader retention/containment approval. No 0026
migration or retention-purge service was created, and existing no-delete guards
remained. The later explicit local-only approval is recorded in the decision above.
Hide must never qualify; terminal consent
withdrawal keeps immediate byte deletion and minimum-audit priority. Legacy
30-day retention rules and v1 permanent retirement remain unchanged.

## Owner intake and public removal review have separate authority — 10 October 2026

Private original intake uses the existing verified browser owner, inherited area,
signed session, same-origin and CSRF boundary. Private-retention consent and fresh
public-use consent are separate explicit forms and records; neither Allow nor an
original byte-match receipt grants publication. Bounded body reading precedes the
existing quarantine service, with ownership checked before bytes. No filenames,
private person IDs, object keys or arbitrary destinations become public inputs.

An exact-removal review is a separate narrow GitHub-client capability, not a flag
that relaxes the addition contract. It must remove precisely the historical public
item from one inherited manifest, preserve all other content and reject collateral
URL use. Immutable intent/review evidence survives uncertain replies. A review is
not a merge or completed removal; current fixed-main and independent public-host
proof remain mandatory. Originals and complete private tags survive reversible
hiding; archive metadata purge remains unfinished rather than silently permanent.

These owner controls and removal adapter are local only. The proposed service
authority adapter was rejected and not applied because its conditional media
origin/version checks could weaken the existing boundary. No alternative service
authority architecture is accepted by this entry: mandatory configured checks,
separate bucket capabilities and explicit local design approval remain required.

## Archive generations close before cleanup and restoration never reopens them — 10 October 2026

Connect retained-photo reservations to the existing pinned processor and narrow
review client through an internal archive-specific lifecycle, not manufactured
legacy drafts or a transfer of original ownership. The new ledger checks current
complete tag/visibility versions, consent, exclusions, source receipt and delivery
epoch at durable writes. Mutable permission changes close affected attempts before
cleanup. Immutable output keys/writers/receipts remain available for recovery;
GitHub outages cannot hold up public-byte removal. Originals and private tags
survive reversible hiding, while terminal consent deletion remains stronger.

Storage absence is not public-host absence. New v2 proof uses the existing strict
fixed-origin witness/target protocol, checks the complete historical target set
and current epoch, and leaves v1 withdrawal/purge untouched. Manifest convergence
requires a current fixed-main read and separately reviewed removal. A read-only
acknowledgement may recognize an independently owner-merged candidate, never merge
one. Allow is not consent: restoration requires fresh explicit consent, completed
prior removal and a new generation even when stripped image bytes are identical.
Historical manifest receipts cannot substitute for a current main read: new
attempt admission first reconciles all earlier generations, and main movement
during a removal-receipt write remains pending. Later reappearance of a retired
item/URL blocks restoration without replaying completed cleanup or original I/O.
The internal runner stops at an unmerged one-file review and is not activated by
HTTP, workflow or UI; production processing/promotion capability separation,
protected orchestration and archive metadata retention/purge remain prerequisites.

## Retained-photo review preparation has fresh consent and separate ownership — 10 October 2026

Keep each retained private asset independent of legacy processing drafts and
their terminal retention/purge. Local `0022` reservations attach new complete-
person public-use/minor/guardian consent to the current tag and visibility
versions, source catalogue and quarantined original receipt. They never copy
old consent, reactivate a withdrawn draft, transfer original ownership or treat
private retention as public permission. Server-generated prospective item and
generation UUIDs reserve new identities without admitting a public generation.
Until archive-source processing, v2 promotion/cleanup/host verification and
hide/restore orchestration are complete, the module remains unrouted and cannot
start processing, create a candidate or publish. Expired or stale reservations
remain immutable history, not current authorization. Existing public manifests,
media retirement, metadata stripping and withdrawal/purge contracts are intact.


This log records durable architectural decisions, not proposed features.
Unknown historical details are labelled rather than inferred.

## 2026-10-08 — Tag corrections append evidence instead of rewriting permission

Complete private photo-tag sets are versioned independently of the immutable
initial asset reservation. Each correction appends the previous and new
ordered sets, actor, current roster generation and fresh complete-person
private-retention/guardian attestations; associations are written atomically.
Current reads and eligibility use the latest complete revision and include its
version, preventing a return to the same people from reviving older approval.
Original tags, photo bytes, original intake permission and receipts stay intact.

Unfinished original intake and terminal deletion block correction. New intake
after correction requires an explicit current tag version at the owner/service
boundary and SQL write; legacy version-one intake fingerprints remain unchanged.
Private retention is not public permission: any future publication attempt
still requires fresh complete-person public consent, current visibility and
all existing processing/stripping/review gates. No metadata purge, retention
extension, draft resurrection or automatic publication follows from correction.

## 2026-10-01 — Private visibility is a versioned preference, not publication consent

New protected Gallery people start hidden. Owner preference events are
append-only and compare-and-set at the SQL write, including the current roster
generation and inherited area. Hide/allow cycles invalidate older eligibility
even when the final preference matches an earlier value. Complete private tags
remain independent of public roster membership; projection emits only exact
current mapped public athlete IDs, never private person IDs/names. Public
suppression and unresolved exclusions cannot be overridden by private allow.
The preparatory preference UI must distinguish a preference from completed
public removal or a reviewed publication attempt.

## 2026-10-01 — Restored photos need new opaque addresses without altered image bytes

John approved preparing an additive photo-only address format locally:
`media/v2/<server-generated-v4-UUID>/<verified-sha256>/display.webp` or
`thumbnail.webp`. It carries no private identity, original filename or race.
Both derivatives in one future attempt must share a durable generation ID;
new attempts need a new ID, even for identical stripped bytes. Existing v1
formats and permanent URL retirement remain unchanged. No image watermark,
metadata salt or quality/pixel variation is introduced solely to escape
retirement. Builder/delivery tests are not proof of lifecycle integration:
forward SQL admission, cleanup, host verification and review integration are
required before any v2 promotion. Deployment remains separately approved.

## 2026-09-25 — Review refresh preserves an immutable origin, not a rewritten receipt

For the locally approved photo-review correction, keep the original D1 review,
consent and derivative-generation evidence unchanged. A separate protected
refresh operation may append only a verified two-parent synchronization commit
on that review's existing branch, retaining identical manifest bytes. Prove
each synchronization against forward main history and the original candidate,
not merely an ancestor check or an arbitrary changed head. Withdrawal uses the
same verifier and hashes the observed closing head while retaining the original
open identity. New intake still requires an exact current export bundle; only
existing review refresh separately validates historical byte evidence and
current public eligibility. This avoids a migration, Worker deployment or
reprocessing solely because unrelated website code/data advanced. Local
implementation approval is not authority to release or refresh a live PR.

## 2026-09-25 — Gallery item IDs are automatic, not editorial input

John approved removing the manual Gallery item ID field. New forms generate
an opaque `photo-<UUID>` through Web Crypto, without athlete/race/title/filename
content. Failed saves retain that ID in page memory; confirmed saves block
resubmission until the owner explicitly starts another photo. The new form
clears consent answers. Opening an existing draft never regenerates its ID.
Server validation, duplicate rejection, draft IDs, storage keys and public
manifest contracts are unchanged. This identifier is not authorization.
No database migration or deployment is implied by this local UI change.

## 2026-09-25 — Complete Gallery tags belong in protected storage

John accepted a private all-athlete catalogue and retained photo/tag history,
not a public repository roster. Public-result membership, private tagging and
permission to publish are separate facts. A hidden person blocks the whole
group photo; later opt-in permits fresh checked publication, never automatic
publication or reuse of retired generations. The uploader remains owner-only.

Reversible visibility must be separate from terminal withdrawal/deletion and
existing 30-day retention. No withdrawn/purged draft may be reclassified as an
archive or have completed cleanup replayed. Private identities/tags, originals
and evidence remain outside Git/public artifacts. Real roster/workbook access,
release, remote migration/deployment and publication need their explicit gates.

The first local storage slice adds an empty private catalogue and owner-only
GET route, using the existing D1 binding and signed area session. It deliberately
does not widen the public uploader/tag validator before archive, consent and
publication integration exists. Future imports must preserve opaque person IDs
and be atomic; catalogue revision checks cannot substitute for consent checks.
See `docs/gallery-private-tagging-plan.md` for the remaining work.

The next local slice reserves independent private assets and complete tags in
one revision-checked SQL write. Archive keys use a separate `private-archive/v1/`
namespace and no draft ownership link, so an old draft's terminal purge cannot
claim them. Owner request replay returns the existing reservation only. This
does not accept bytes or confer consent/publication rights: all records stay
`awaiting-original` until a separately tested archive intake, tag-revision and
consent/deletion lifecycle is implemented. Existing draft retention is unchanged.

Internal archive intake now distinguishes private-retention consent from
public-use consent and stops at byte-checked quarantine. It uses one immutable
multipart writer registered before any bytes, rather than unconditional object
PUTs which could arrive after cleanup. Terminal private removal is committed
first, then the exact multipart writer is closed, the original deleted and
absence checked. Retrying cannot create a replacement writer. No public route
is enabled until decoder/processing, tag correction, archive purge and complete
visibility/publication safeguards are integrated. Old draft lifecycle rules are
unchanged; private original removal is not public-host or purge proof.

## 2026-09-25 — Gallery displays workbook-owned exact race-day age

Photo cards and their enlarged viewer display race context and per-tagged-athlete
name, time, AG and exact age at the race. Age category/privacy preferences are
future work, not an age-grade calculation input change. The existing workbook
`Age on Day` value is exported as `AgeAtRace`; no DOB or browser age/AG calculation
is introduced. Matching is by athlete ID plus exact race date/event/distance,
with selected-mode roster and bundle checks. Missing or ambiguous data is
unavailable, not borrowed from another result. Editorial captions/titles stay in
the manifest contract but do not add visible photo copy. See
[the photo-details contract](gallery-result-details.md).

## Finalizer reservation and completion are separate D1 compilation gates

- **Date:** 16 September 2026
- **Status:** Accepted and implemented locally in forward migration `0015`;
  repository review, merge, remote application, and corrective retry are
  pending separate gates.
- **Problem:** Migration `0014` made the permanent completion-receipt insert
  compile at D1's expression-depth limit, but the earlier operation-reservation
  insert has its own trigger expansion. A protected pre-candidate finalization
  proved that second boundary still exceeded depth 100. The provider rejected
  the statement before inserting an operation or receipt, so its completed
  cleanup and public-host evidence remain at a safe retry boundary.
- **Decision:** Applied migrations remain immutable. Forward migration
  `0015_withdrawal_finalization_operation_depth.sql` replaces only the oversized
  withdrawal reservation source guard with two `BEFORE INSERT` guards. The
  state guard requires the exact current draft, publication, current host,
  consent, null-input, and derivative-absence facts. The source guard separately
  requires exactly one row from the canonical terminal-source view using
  `GROUP BY ... HAVING COUNT(*) = 1`. Both run inside the same SQLite statement,
  so either rejection prevents the reservation atomically.
- **Validation consequence:** Provider-parity testing must compile both
  `draft_withdrawal_finalization_operations` and
  `gallery_withdrawal_completion_receipts` inserts after the complete migration
  chain, then prove both table counts are unchanged. Calibrating the pinned
  Wrangler/workerd runtime with a known depth-101 failure remains required;
  generic SQLite success is not sufficient.
- **Limits:** This changes no lineage, consent, retention, deletion, tagging,
  suppression, storage, Access, or publication authority. The cleaned
  pre-candidate operation must retry its same deterministic finalizer request;
  its abandonment, cleanups, and current host proof must not be fabricated or
  repeated merely to work around the compile failure.

## Legacy photo recovery is evidence-specific and D1-depth tested

- **Date:** 16 September 2026
- **Status:** Accepted in Pull Request #108 and applied to non-production.
  One promoted pre-candidate cleanup and its host proof completed; its finalizer
  reservation exposed the separate D1-depth boundary addressed by pending
  forward migration `0015` above. Processing-only recovery and the fresh
  rehearsal remain unstarted.
- **Problem:** Applied migration `0013`'s combined withdrawal-completion guard
  expands past D1's expression-depth limit of 100. The first protected retry
  failed before mutation even though the live database contained the required
  withdrawal, cleanup, public-host, consent, and private-original evidence.
  Two older synthetic photo runs also predate the current catalogue: one has a
  promotion and public generation but no candidate or review; the other has a
  complete staged run but never created promotion, generation, or review facts.
- **Decision:** Never edit applied migration `0013`. Forward migration
  `0014_pre_candidate_promotion_abandonment.sql` replaces its oversized
  operation, completion-receipt, and final-draft guards with small pure-read
  triggers. The existing `AFTER INSERT` trigger remains the only mutating
  consequence, so receipt insertion, draft transition, and operation completion
  still commit or roll back together.
- **Decision:** Recovery follows two mutually exclusive server-derived paths.
  A promoted pre-candidate run may use the existing abandonment receipt only
  when its exact promotion, staged run, two output roles, generation targets,
  revisions, consent, and no-review/no-cleanup lineage agree; it requires both
  approved-media and staging cleanup. A processing-only run requires a real
  owner editorial-withdrawal transition and matching verified-owner audit,
  exact complete upload and staged outputs, no current exclusion or consent
  withdrawal, and no promotion, public generation, review, approved key,
  workflow, branch, Pull Request, or merge evidence; it requires staging
  cleanup only and never fabricates the missing publication lineage.
- **Decision:** All three finalizer consumers—operation reservation, permanent
  withdrawal receipt, and final draft transition—read the same canonical
  terminal-source and complete-cleanup views. Processing-only withdrawal uses
  the existing zero-generation public-host contract. Finalizer context accepts
  generation and target counts only as `0/0` or as two positive values; a mixed
  zero/positive pair fails closed.
- **Validation consequence:** Repository tests must use the pinned local
  Wrangler/workerd D1 runtime, first demonstrate that depth 101 fails at the
  provider's limit, then apply the complete migration chain and compile both
  finalizer insert boundaries with `EXPLAIN`. Generic SQLite success alone is
  not sufficient. The parity probe must also prove that compilation created no
  operation or permanent receipt.
- **Existing contracts preserved:** The caller still supplies no destination,
  race, athlete, cleanup target, promotion, review, generation, or retention
  fact. Inherited Family/Everyone area, server-derived metadata and public
  athlete tags, guardian/consent gates, whole-item suppression and exclusion,
  metadata stripping, external storage, photo-only scope, immediate consent
  deletion, and 30-day editorial/athlete original retention do not change.

## Routine data merges use the checked owner permission when updates are restricted

- **Date:** 14 September 2026
- **Status:** Locally validated 15 September 2026; release pending.
- **Problem:** The normal merge command rejects a validated data Pull Request
  under the active `main` update restriction even after John types `MERGE`.
  PR #105 supplied the exact failure; its static-site check had succeeded.
- **Decision:** Preserve all three approval checkpoints and request `--admin`
  only when a fresh read proves the supported owner-only restriction and no
  additional unrecognised protection. Independently verify current required
  checks and their provider, current base ancestry, mergeability, and review
  completion, then recheck the exact Pull Request identity and base before the
  head-pinned merge. Without the update restriction, use the normal merge path.
- **Limits:** The owner must already have GitHub permission. This changes no
  repository settings. Administrator merging cannot atomically bind policy or
  base reads to the merge, so these are preflight safeguards rather than a
  replacement for server enforcement. Unknown protections require a separate
  implementation review. Pages and live-data verification still precede cleanup.

## Withdrawal completion and private-data purge are separate approved actions

- **Status:** Accepted and merged; migration `0013`, the dedicated Worker, its
  Access boundary, and protected environment were activated under later
  separate approvals. Migration `0014` corrected the completion-receipt depth
  fault and added evidence-specific legacy recovery. A separate operation-
  reservation depth fault is addressed by pending forward migration `0015`;
  purge remains unrun.
- **Date:** 3 September 2026
- **Decision:** Final withdrawal and later private-data purge use one dedicated
  service-only Worker with exactly D1 and private-original R2 bindings. The
  route contains only the opaque draft ID and the body contains only one exact
  deterministic idempotency key. Withdrawal and purge have different keys,
  durable operations, protected workflow approvals, and permanent receipts.
  The caller cannot select the action by sending a field: current D1 state and
  the exact key together determine whether the request is the withdrawal step
  or the later purge step.
- **Decision:** The finalizer is consulted before the public-host verifier. A
  permanent finalizer receipt can therefore answer a replay after operational
  rows have been purged. When current fixed-origin absence evidence is missing,
  the finalizer returns only the required state version and an idempotency key
  bound to the current delivery epoch. The bridge calls the existing verifier,
  accepts only its exact positive proof response, and retries the same
  finalizer request. R2 absence alone never substitutes for public-host proof.
- **Decision:** SQLite owns all authoritative withdrawal, deletion, retention,
  approval, and purge timestamps. Consent withdrawal must reserve, verify, and
  delete the exact version/ETag/SHA-bound private original before the draft can
  become `withdrawn`; its separate purge is immediately eligible. Editorial
  removal and athlete exclusion retain the original until exactly 30 days after
  the database-recorded withdrawal time, then require a separately approved
  purge that deletes and proves absence first.
- **Rationale:** Storage deletion and database updates cannot form one provider
  transaction. A durable deletion reservation, exact object rechecks, bounded
  byte hashing, final `HEAD`, and fully paginated empty-prefix proof make a lost
  HTTP or D1 response safely retryable without treating unexplained pre-action
  absence as success. Database-owned time prevents a caller or Worker clock
  from shortening retention.
- **Consequences:** Final withdrawal requires exactly one accepted terminal
  lineage and its matching cleanup contract. Review or promoted pre-candidate
  abandonment requires exact approved-media and private-staging cleanup rows
  plus their tombstones. Processing-only owner editorial withdrawal requires
  its exact private-staging cleanup and tombstone and must have no promotion,
  generation, review, approved-media, or GitHub lineage. Every path still
  requires a current delivery-epoch-bound host receipt; a genuine no-generation
  path uses only the canonical `0/0` form. Purge is atomic at the D1 boundary.
  Permanent withdrawal,
  private-deletion, and purge receipts survive parent deletion with hashes and
  proof facts only; they retain no raw draft ID, uploader, site, race, athlete,
  consent note, object key, provider identifier, caption, or other free text.
  The existing inherited-area, owner tagging, whole-item suppression,
  metadata-stripping, external-media, and photo-only contracts do not change.
  Neither finalizer workflow can edit a manifest, suppression file, branch,
  Pull Request, deployment, or `main`.
- **Consequence:** The older live retention-authorization table contains the raw
  opaque draft ID needed before purge. Migration `0013` keeps that row immutable
  while the parent exists, removes any pre-`0013` row whose parent is already
  gone, then removes future rows automatically in the same guarded parent-purge
  transaction. Only the permanent hash-only purge receipt, or the
  existing permanent retention-purpose host receipt for the historical
  rejected/processing-failed branch, can authorize that cleanup.
- **Existing exception preserved:** Migration `0012` deliberately keeps the
  original canonical list of opaque affected draft IDs in an athlete-exclusion
  request receipt so an owner retry returns the same result after draft purge.
  The new hash-only promise applies to finalizer, deletion, purge, host, and
  retired live-retention evidence; it does not rewrite or weaken that earlier
  exact-replay contract.

## Gallery review and owner takedown evidence is durable and privacy-first

- **Status:** Accepted, merged in Pull Request #89, and separately activated in
  non-production; exact provider state was not refreshed in this local turn
- **Date:** 2 September 2026
- **Decision:** A photo review is bound to one immutable D1 reservation before
  GitHub is contacted. The receipt fixes the opaque draft, promotion and
  processing run, candidate generation, inherited-area manifest, manifest hash,
  deterministic branch, and workflow run. Exact later receipts record an open
  Pull Request and its terminal closed-unmerged or no-PR result. A distinct
  immutable abandonment receipt covers failure before reservation. A bodyless
  draft-only service read returns a strict review-or-abandonment union so lost
  responses can be resumed without accepting caller-selected publication facts.
  `candidate-public` remains the review state; `pr-open` and `published` do not
  become reachable in this slice. The reserved-to-open SQL write boundary
  rechecks all mutable eligibility evidence and writes its audit only if the
  exact receipt actually opens.
- **Rationale:** GitHub and HTTP responses are not the authority for consent or
  takedown. A response may be lost after D1 or GitHub commits, and GitHub may be
  unavailable exactly when a candidate becomes ineligible. Durable server-
  derived receipts distinguish safe replay from a new operation and prevent a
  network outage from leaving approved media reachable.
- **Consequences:** Post-reservation failure first records the strongest current
  one-way withdrawal intent and atomically moves the exact candidate to
  `withdrawal-pending`. Consent withdrawal outranks athlete exclusion, which
  outranks editorial removal; a weaker operation cannot downgrade a stronger
  intent. Approved media is deleted and proved absent before exact GitHub Pull
  Request reconciliation, and private staging is cleaned last. If GitHub fails,
  approved media remains removed while closure stays pending. Candidate
  branches are retained because deletion lacks the required expected-SHA
  compare-and-swap. Review cleanup is pinned to the immutable
  candidate-to-withdrawal result version and abandonment cleanup to its immutable
  result version. Final `withdrawn` also requires completed exact approved-media
  and receipt-bound staging cleanup rows plus their hash-only tombstones. It
  still requires fixed-origin public-host absence; consent withdrawal still also
  requires private-original deletion, and purge remains separate.
- **Decision:** Owner controls may initiate exact editorial removal or consent
  withdrawal and may proactively exclude any current public athlete in the
  signed session's inherited area, even before media is tagged with that ID.
  Athlete exclusion affects the whole tagged item on every surface. Its
  immutable receipt records the original suppression revision and canonical
  sorted set of opaque affected draft IDs. Exact replay uses that receipt before
  mutable catalog or lifecycle checks and therefore stays identical after
  suppression revision changes, athlete hiding, pending-row resolution or
  deletion, withdrawal, and draft purge. A surviving contradictory operational
  row fails closed.
- **Consequences:** The owner UI has no destination selector and the service
  continues to derive area, race/date/event/distance, public athlete tags,
  consent/guardian state, storage names, and cleanup targets. Exclusion records
  and responses contain no names, reasons, private notes, or identity details.
  The public suppression document remains public-athlete-ID-only and still
  follows ordinary review. Both protected workflows accept only `draft_id`, use
  immutable Action commit pins, and have no merge, default-branch update, branch
  deletion, deployment, Pages, or settings operation. The invalidation runner's
  log output is one fixed success status and contains no receipt identifiers or
  withdrawal, consent, athlete, or branch data.

## Excel/VBA is the private source of truth

- **Status:** Accepted
- **Date:** June 2026; formally documented by 25 June 2026. The exact original
  decision date is unknown.
- **Decision:** Excel/VBA owns championship data, eligibility, calculations,
  rankings, medals, crowns, standards, and export ordering.
- **Rationale:** One authoritative calculation path prevents the workbook and
  public site from producing different championship outcomes.
- **Consequences:** Private workbooks and backups stay outside Git. Website
  changes that need new calculated values require workbook-owned exports.

## Production is a static GitHub Pages site

- **Status:** Accepted and live
- **Date:** By 5 June 2026; the exact original decision date is unknown.
- **Decision:** Production is served as static HTML, CSS, JavaScript, and CSV
  files through GitHub Pages.
- **Rationale:** The site needs no application server because its publishable
  state is fully exported.
- **Consequences:** Runtime code cannot depend on server-side calculation or
  private workbook access. Netlify is used for Pull Request previews, not
  production.

## Family and Everyone are required site modes

- **Status:** Accepted
- **Date:** 7 June 2026
- **Decision:** `?site=family` and `?site=everyone` are both supported, and the
  selected mode is preserved through athlete navigation.
- **Rationale:** The two audiences use separate site-specific exports while
  sharing one static application.
- **Consequences:** Features, exports, validation, previews, and release checks
  must cover both modes and prevent cross-mode data loading.

## CSV exports are the public website data contract

- **Status:** Accepted
- **Date:** By June 2026; atomic export-bundle enforcement added 29 June 2026.
  The exact original CSV-contract date is unknown.
- **Decision:** The website consumes public CSVs exported by Excel/VBA. A full
  export shares one `ExportBundleID`, and `data/export_manifest.csv` is written
  last as the completion and consistency contract.
- **Rationale:** CSVs provide a reviewable boundary between the private
  calculation system and the public static site.
- **Consequences:** Schema changes must be deliberate and coordinated with VBA,
  validators, tests, and both site folders. Partial, stale, mixed, missing, or
  unlisted export bundles must fail validation.

## The canonical workbook is preflight-coupled to the repository export contract

- **Status:** Accepted and implemented
- **Date:** 25 August 2026
- **Decision:** The stable private `CODEX WORKING COPY.xlsm` path is the single
  workbook used for routine data updates. A feature draft cannot satisfy a newly
  merged repository export contract until its verified exporter changes and the
  canonical workbook's newer data are reconciled into one backed-up working
  copy. The workbook exposes a side-effect-free automation function returning a
  repository-owned contract ID and SHA-256 schema fingerprint; the guided updater
  checks it read-only before creating a refresh branch and the full exporter
  checks it again before writing a staged bundle.
- **Rationale:** Official Results News was implemented in a separate draft while
  the launcher continued selecting a valid pre-News 70-file working copy. After
  the repository moved to 72 files, the split was discovered only by the later
  staged-set validator. The canonical working copy also contained newer result
  and participant rows, so selecting the dated draft would have lost data.
- **Consequences:** `scripts/workbook-export-contract.json` records the readable
  contract ID, 72-file/71-manifest-entry counts, 64-column News requirement, and
  a deterministic fingerprint of every sorted public CSV path plus its exact
  header. Missing or mismatched workbook capability fails before export and
  names the selected workbook. An explicit `--workbook` override must satisfy
  the same contract. The marker is an early compatibility check, not a new data
  authority: workbook post-export checks and repository staged file, header,
  bundle, and content validation remain authoritative. Any future public path or
  header change updates the JSON definition, workbook marker, tests, and
  documentation atomically.

## JavaScript is display-only

- **Status:** Accepted
- **Date:** June 2026; explicitly reinforced on 25 June 2026 when official medal
  ownership moved back to Excel.
- **Decision:** JavaScript loads, validates for safe rendering, links, sorts by
  exported display order, and displays exported values. It does not calculate
  championship outcomes.
- **Rationale:** Browser-side calculation would create a second source of truth.
- **Consequences:** Age grades, rankings, championship status, crowns, target
  times, and medal positions must arrive from Excel/VBA-owned exports.

## Absolute records are workbook-owned raw-time records

- **Status:** Accepted
- **Date:** 18 July 2026; complete-matrix export enforcement added
  11 August 2026
- **Decision:** Absolute records are the fastest official raw times by sex and
  distance, exported separately for Family and Everyone. Excel/VBA owns the
  record selection and exposes the auditable source rows on the private
  `AbsoluteRecords` worksheet.
- **Rationale:** Absolute records are intentionally non-age-graded, but they
  still need the same single-source-of-truth boundary as standings, medals,
  crowns, and age-grade standards.
- **Consequences:** The public Records page renders only
  `data/<site>/absolute_records.csv`. It must not derive records from
  leaderboards or athlete-result CSVs in JavaScript. Record updates require a
  workbook export, staged review, and explicitly approved public-data
  promotion.
- **Complete-matrix enforcement, 11 August 2026.** Validation originally checked
  each row's own fields but nothing about the set, so a dropped, duplicated,
  misfiled, or reordered record would have passed and the Records page would
  simply have shown fewer records than exist. A valid export is now the complete
  fixed matrix: exactly one row for each of Men and Women at Marathon, Half
  Marathon, 10 Mile, 10 km, and 5 km, in that order. `RecordGroup` must be `Men`
  or `Women` and must agree with the row's own `Sex`, because `RecordGroup` is
  the heading the page renders. `RecordTitle` must be unique, `ResultDistance`
  must be the same distance as `Distance`, and `SortOrder` must be numeric,
  unique, and strictly increasing so the exported order is reproducible rather
  than incidental. Vacant records are preserved deliberately: "No eligible
  result" and "Championship Vacant" still occupy their place in the matrix and
  carry no performance to check. This constrains what the workbook may export,
  because it can no longer legitimately ship a partial or reordered set. Unlike
  the withdrawn staging-parent claim, this repository verifies it: the supported
  sexes and distances are `absoluteRecordSexes` and `absoluteRecordDistances` in
  `scripts/validate-csv.mjs`, and adding or removing a supported distance means
  changing those constants in the same change as the export.

## Public site navigation uses static page separation

- **Status:** Accepted
- **Date:** 10 July 2026
- **Decision:** The public site separates the visitor experience into static
  Championships, Hall of Fame, and Overview pages, with athlete profiles
  remaining on `athlete.html`. `index.html` is the Championships landing page,
  `championships.html` remains as a direct-link compatibility page for the full
  standings experience, and `overview.html` contains descriptive public-export
  statistics and recent official results. A shared navigation helper preserves
  the incoming `?site=family` or `?site=everyone` mode across same-site public
  pages and profile links without presenting a Family/Everyone switch UI.
- **Rationale:** Championships, honours, and history should be discoverable as
  normal pages rather than being presented as one long landing page. Static
  pages keep the GitHub Pages architecture simple and reviewable without adding
  a client-side router or framework. Family and Everyone are separate public
  sites, so cross-site movement should happen by entering the corresponding site
  URL rather than by an in-page toggle.
- **Consequences:** Navigation must be tested for both site modes on
  Championships, Hall of Fame, Overview, and athlete pages. JavaScript remains
  display-only: championship standings, honours, crown history, records, and
  profile data continue to come from workbook-exported CSVs. Overview
  statistics may summarize exported public official-result rows for display,
  but must not calculate championship outcomes, rankings, medals, crowns,
  records, age grades, or workbook-owned values.

## Workbook exports are staged before public-data promotion

- **Status:** Accepted
- **Date:** 2 July 2026
- **Decision:** The private workbook writes one complete website-data bundle to
  a fresh ignored staging folder. Repository tooling validates and reconciles
  that bundle before a separate explicitly approved promotion can replace
  tracked `data/`. The approved staging parent is a clearly named value in the
  workbook's existing `Settings!tbSettings` configuration table, not an
  absolute repository path embedded in VBA.
- **Rationale:** A staged manifest-last export proves completeness and internal
  consistency without risking partial, stale, mixed, or selectively copied
  public data.
- **Consequences:** The official broad workbook exporter no longer writes
  directly to tracked `data/`. Failed exports delete their incomplete staging
  folder. Promotion requires a clean tracked data tree, successful validation,
  human review of meaningful differences, and explicit approval. Staging-root
  validation is fail-closed: it accepts only a canonical fresh immediate child
  of the configured parent and rejects the repository root, tracked `data/`,
  its descendants, and relative or ambiguous paths.

## Main is PR-gated, with conditional Netlify previews

- **Status:** Accepted policy; repository automation and an active default-branch
  ruleset are implemented. The ruleset was verified through GitHub's API on
  30 June 2026.
- **Date:** Release protocol established 25 June 2026; automated Netlify preview
  review links added 28-29 June 2026; hosted ruleset verified 30 June 2026;
  lightweight data-refresh pathway added 5 August 2026; custom-domain pathway
  added 9 August 2026; guarded routine-data auto-merge added 9 August 2026;
  no-visual classifier added 10 August 2026; exact-bundle post-merge production
  gate added 27 August 2026; no-visual policy surfaces reconciled 28 August
  2026; deterministic Gallery catalogue added to routine refreshes 29 August
  2026.
- **Decision:** Changes use a feature branch and Pull Request. A diff that can
  alter the published artifact or any file controlling dependency installation,
  artifact construction, or deployment requires automated checks and a
  successful Netlify Deploy Preview for both site modes. A diff with no
  published or publishing-control path, and whose remaining paths are all
  recognized as non-public, may put `[skip netlify]` in its title because the
  static preview cannot display the change; full tests, responsive screenshots,
  exact-diff review, and any service-specific evidence remain required. A
  routine existing-schema public CSV refresh, such as adding new
  race times, may use the marker with exact CSV diff review. A narrowly scoped
  custom-domain configuration may use it because hostname, DNS, redirect, and
  certificate behavior can only be verified on GitHub Pages after merge.
  `main` remains the protected production branch.
- **Rationale:** Reviewable previews and checks reduce the chance that an
  incorrect export or display change reaches GitHub Pages.
- **Consequences:** Do not commit or merge directly to `main`. No merge or
  production release occurs without explicit John approval. The active ruleset
  requires a Pull Request, resolved review threads, and the strict `Test static
  site` check, and blocks deletion and non-fast-forward updates.
  The no-visual route fails closed unless at least one file changed, every path
  is absent from both the published-artifact list and the publishing-control
  set, and every remaining path is positively recognized as non-public. The
  artifact and control definitions are shared with the artifact build; root
  dependency/workspace configuration, checkout attributes, build and
  publication contracts, the release-path guard, and workflows cannot qualify.
  Under the unmodified gate, the validator, its artifact-list source, and every
  workflow are controls and cannot qualify. A Pull Request changing one must use
  the standard preview pathway and separate John review. Because this gate runs
  as Pull Request workflow code, it is a regression and process control rather
  than an independent adversarial trust boundary, and it grants no automatic
  merge authority outside the narrow guided data-refresh route.
  Private administration code may qualify, but still requires its own
  authenticated/environment-specific review when applicable.
  The lightweight route fails closed unless every tracked public CSV is
  refreshed, every changed runtime file is an existing CSV under `data/` with
  an unchanged header, and the exact deterministic private Gallery catalogue is
  regenerated from that bundle. Only that derived catalogue and optional
  `docs/active-work.md` notes may accompany the exports. Every automated test
  and screenshot still runs. The custom-domain route requires the exact approved
  root `CNAME` and accepts only its explicit CNAME, production-only analytics,
  Pull Request template, test, and documentation allowlist. That narrow route
  deliberately covers production DNS/HTTPS and host-only analytics behavior
  that a Netlify hostname cannot prove; the guard and preview-comment workflow
  cannot accompany it. The active ruleset should not list Netlify's
  Deploy Preview status as an unconditional required check because eligible
  skip pathways intentionally do not create it; the full-preview requirement
  for other changes remains a documented process gate.
  Routine data refreshes use a guided local wrapper that automates branch
  creation, full-bundle staging, validation, reconciliation, tests, and Pull
  Request creation while retaining separate typed confirmations for data
  promotion and publication. For this narrow pathway, `PUBLISH` is explicit
  John approval to wait for the required GitHub check, re-verify the PR title,
  base, branch, and exact tested commit, merge through the protected Pull
  Request route, fast-forward local `main`, delete the merged local and remote
  data branch, and remove only the saved artifacts belonging to that update.
  The tested data diff is fingerprinted before approval. Code, schema,
  configuration, export-set, and broader documentation changes cannot use this
  automatic authority.
- **No-visual policy correction, 28 August 2026.** The path-aware
  `no-visual-change` classifier and its tests had existed since 10 August, but
  the Pull Request template, bot comment, decision text, and release overview
  still named only the data-refresh and custom-domain skip cases. Pull Request
  #75 consequently ran a Netlify preview even though its release tooling,
  tests, and documentation could not enter or alter that artifact. The policy
  surfaces now expose the existing pathway consistently. The unmodified guard
  rejects workspace/checkout configuration and changes to the guard itself,
  requiring the standard pathway plus separate John review.
- **Correction, 12 August 2026.** The paragraph above described `PUBLISH` as
  approval to merge. That was accurate but unsound, and audit finding P2-04
  identified why: `PUBLISH` is typed before the Pull Request is created, so it
  could not be approval of the exact committed diff or the responsive
  screenshots, neither of which exists at that point. Meanwhile this protocol
  told John that both are reviewed before approval. The code proved screenshots
  were *generated*, never that anyone looked at them. The guided pathway now
  splits the two: `PUBLISH` authorizes committing, pushing, opening the Pull
  Request, and waiting for its required check; the run then stops, prints the
  Pull Request, its exact diff command, and the run holding the screenshot
  artifact, and requires a separate exact `MERGE` before publishing. `MERGE` is
  the production approval, and after it the updater re-reads GitHub to
  re-verify Pull Request identity, that the head commit is still the validated
  one, and that the required check still succeeds, so a push during the review
  pause is refused rather than merged. Declining leaves the Pull Request open
  and the update resumable. The custom-domain route also now requires the exact
  approved hostname rather than any syntactically valid one, which was audit
  finding P2-02.
- **Post-merge verification, 27 August 2026.** A completed merge and a green
  deployment are necessary but do not prove that the custom domain is serving
  the reviewed data. The guided routine-data updater therefore records
  `merged` and `production-verified` as separate resumable phases. After
  `MERGE`, it waits for the Pages workflow run whose head is the exact merge
  commit, then compares the production manifest and all 71 listed CSV files
  byte-for-byte with the immutable reviewed data commit. It finally opens the
  Family and Everyone production URLs in a real browser and requires their
  correct mode, title, rendered standings, selected-mode requests, and export
  bundle identity. Cache-revalidation headers are used; HTTP 200 alone is not
  evidence. The branch, staged export, promotion backup, and updater state are
  retained on failure, and `--resume` retries only this proof. Cleanup is
  structurally refused until `production-verified`, so a verifier interruption
  cannot cause another merge or destroy its recovery evidence.
- **Derived Gallery catalogue, 29 August 2026.** The private Gallery owner
  interface has a tracked catalogue generated from the public export manifest,
  athlete results, both modes' age-grade standards, and the public suppression
  document. That derived file initially made every promoted data bundle fail
  the complete suite as stale, even though the workbook export itself was
  valid. Routine promotion now regenerates the catalogue before testing,
  fingerprints it with the 72 CSVs, requires it in both working-tree and staged
  file sets, and permits only that exact non-public path through the lightweight
  release gate. The full suite rebuilds and byte-compares it. The catalogue is
  excluded from GitHub Pages, remains downstream of workbook-owned data, and
  grants no permission for unrelated Gallery code or service changes to join a
  routine data refresh.

## Crown history is exported, not reconstructed in the browser

- **Status:** Accepted and released
- **Date:** Defined 27 June 2026; released 28 June 2026 in merge commit
  `a8442b7`.
- **Decision:** Excel/VBA replays authoritative results and exports All-Time
  Official crown-holder changes independently for Family and Everyone.
  JavaScript renders the exported chronology.
- **Rationale:** Correct history depends on workbook-owned eligibility,
  tie-breaks, corrections, and prior-holder state that public snapshots cannot
  reliably reconstruct.
- **Consequences:** Both site folders require `crown_history.csv`. The browser
  must not infer missing history, synthetic vacancies, prior holders, or
  Current/12-Month crown events.

## Official Results News is a workbook-owned historical replay

- **Status:** Accepted and implemented locally; approved 72-file data bundle
  promoted and validated; medal-entry extension complete; not released
- **Date:** 23 August 2026
- **Decision:** Excel/VBA independently reconstructs Family and Everyone
  Official-result milestone history from the presently valid result set. A
  milestone is a first Official result at one of the six contracted distances,
  a strict full-precision age-grade personal best at that athlete/distance, a
  strict Official raw-time personal best at that athlete/distance, or both.
  Genuine source-time precision is preserved through milliseconds for raw
  times and improvements, formatted `HH:MM:SS[.fff]`; the coarser public
  `athlete_results.csv` time must not force News values to whole seconds.
  Same-day replay is ascending result date then authoritative `SourceRow`.
  Current rank snapshots apply expiries before the result and use the
  workbook's strict rolling rule, `result date > D - 365 days` and
  `result date <= D`; All-Time snapshots contain every earlier replayed
  Official result. The browser displays the exported milestone, deltas, and
  before/after ranks without recalculating them. Athlete, year, and distance
  filters and a latest-first `Show older` control may select and progressively
  reveal already exported rows while preserving `SortOrder`; they remain
  presentation behavior and do not create a second replay or ranking path.
  Individual cards may compactly arrange the same exported content as a
  desktop left-to-right Result, PB improvement or baseline, and Championship
  movement flow, then stack those stages in the same order on mobile.
  Connector arrows are decorative and carry no information unavailable from
  the semantic content order. A result entering a medal position is also
  workbook-owned. Four context-aligned fields independently export blank,
  `Gold`, `Silver`, or `Bronze` for Current Distance, Current Overall, All Time
  Distance, and All Time Overall. They populate only for a crossing from
  unranked or Rank 4+ into Rank 1/2/3; movement within an existing medal
  position is not a new entry. Competition rank supplies tie semantics, and
  the browser may celebrate only the exported values rather than inferring a
  medal from before/after ranks.
- **Rationale:** Exact milestone selection and historical positions depend on
  full-precision age grades, source order, site eligibility, the workbook's
  rolling-window rule, and the same ranking logic as the live Official tables.
  Public result rows and current leaderboard snapshots do not carry enough
  information to reproduce those decisions safely. Although the News row
  carries before/after ranks for display, having the browser convert them into
  medals would create a second championship-award rule. Four aligned enums are
  the smallest robust export shape that preserves which of several simultaneous
  contexts changed and which medal each one entered.
- **Consequences:** The first draft adds required site-specific
  `data/family/official_result_news.csv` and
  `data/everyone/official_result_news.csv` exports. The workbook draft produced
  a staged 72-file bundle with authoritative row counts of 43 for Family and 64
  for Everyone. The staged validator passed, and reconciliation against tracked
  data found only the two new News CSVs plus the manifest. After explicit
  approval, that bundle became the tracked 72-file contract and passed the
  complete repository, artifact, browser, and responsive validation suite.
  Corrections, deactivation, or eligibility changes may legitimately rewrite
  older News because this is a replay of current valid history, not an archive
  of previously published pages. Current-window expiries and administrative
  changes do not create standalone entries. The workbook must compare the
  replay's final Current and All-Time state with the same bundle's complete
  Official leaderboards before it may write the manifest. The exact schema,
  blank rules, display behavior, and acceptance plan are in
  [Official Result News Contract](official-news-contract.md). Promotion and
  local validation do not publish the feature; release remains a separate
  explicit approval. Filtering and progressive reveal require no workbook or
  schema change: clearing filters and revealing all batches must reproduce the
  complete selected-mode export in its authoritative order. Compact card flow
  likewise changes no export, calculation, milestone, improvement, or rank;
  it only changes how each already exported row uses the available width. The
  completed responsive validation covered both modes at 1440 x 900, a 720px
  intermediate width, and 390 x 844, with reviewed screenshots and no
  overflow. All tested real-data cards remained within the 320px desktop and
  850px mobile height ceilings, making the visible history about 55% shorter on
  desktop and 37% shorter on mobile than the preceding layout. The medal-entry
  extension expands the News header from 32 to 36 columns without adding
  another public file or changing milestone selection. One result may carry
  several medal entries, Family and Everyone may differ, and 1 Mile remains
  Overall-only. The page uses an explicit `Medal breakthrough!` callout and
  labelled per-context medal badges, so colour is not the only signal and the
  wording does not claim a permanent award. The refreshed staged 72-file export
  passed validation; reconciliation found only the two News CSVs meaningfully
  changed and preserved every prior News fact, rank, and delta. Atomic promotion
  and tracked-data validation pass. The promoted rows contain 24 Family cards
  with 59 medal-entry contexts and 34 Everyone cards with 77. The focused
  synthetic regression suite and complete `pnpm test` suite pass. After current
  `main`, including the Gallery baseline, was integrated locally, the combined
  114-file artifact and both-mode desktop/mobile browser coverage also passed.
  Refreshed News and Gallery screenshots were manually reviewed without
  overflow. Merge commit `65190fe` is pushed to Pull Request #68; GitHub reports
  it clean and mergeable, and both the required static-site check and combined
  Deploy Preview passed. This is not merged or released.

## News medal-position snapshots remain workbook-owned

- **Status:** Accepted product and architecture decision; coordinated schema
  migration required before release
- **Date:** 24 August 2026
- **Decision:** Retain the four threshold-only `MedalEntry` fields and add
  workbook-owned `MedalBefore` and `MedalAfter` fields immediately after each
  one, growing the Official Results News export from 36 to 44 columns. Each
  snapshot is blank, `Gold`, `Silver`, or `Bronze` and records that same
  context's workbook-owned before or after competition-rank medal state. The
  page uses the exported snapshots to label existing-medal transitions such as
  `Silver` to `Gold`; it must not translate ranks into medal labels.
- **Rationale:** `MedalEntry` correctly answers a narrow question—whether this
  result newly crossed into the medal positions—but intentionally stays blank
  for Rank 3 to Rank 2, Rank 2 to Rank 1, and retained medal positions. The
  missing label is therefore missing source data, not a presentation inference
  for JavaScript to repair. Adding separate snapshots preserves the existing
  breakthrough semantics while carrying the information required to render all
  actual medal-position movements safely.
- **Consequences:** The exact header, workbook exporter and post-export checks,
  validator, export-bundle fixtures, browser fixtures, News rendering, and
  responsive review must migrate together. A Rank 2 to Rank 1 row has blank
  `MedalEntry`, `Silver` `MedalBefore`, and `Gold` `MedalAfter`. Entry into a
  medal position retains its existing explicit callout; an upgrade or retained
  position does not become a new entry. The two News files remain the only
  semantically changed public data files and the 72-file bundle shape remains
  unchanged, but a fresh atomic full export and full validation are required.

## News displaced-medal holders remain workbook-owned

- **Status:** Accepted product and architecture decision; coordinated schema
  migration completed locally and awaiting PR review
- **Date:** 24 August 2026
- **Decision:** Extend each Official Results News medal context with four
  workbook-owned fields after `MedalAfter`: the displaced athlete's public ID
  and name, followed by their prior and resulting medal. This grows the exact
  export from 44 to 60 columns. A complete quartet represents one verified
  former holder of the News athlete's newly claimed medal and is allowed only
  for `Gold → Silver`, `Silver → Bronze`, or `Bronze → No medal`; otherwise
  all four fields remain blank.
- **Rationale:** A new or upgraded medal position can displace another
  athlete, but the browser has neither the historic full table nor authority
  to infer who that was. A direct export preserves the current selected-mode
  replay and source tie-break semantics while avoiding a misleading singular
  attribution in absent or ambiguous cases.
- **Consequences:** The workbook verifies the prior holder against its own
  before/after snapshot. Repository validation requires a complete-or-blank,
  public, selected-mode, non-self quartet with the allowed chain; browser code
  only renders and links a complete valid export. Gallery's media-only
  `hidden-athlete-ids.json` is not a News visibility policy and is never
  fetched for this feature. `MedalEntry` remains the sole breakthrough callout
  signal. The full 72-file export remains atomic, and only the two News CSVs
  change semantically.

## News ranked-athlete counts remain workbook-owned

- **Status:** Accepted product and architecture decision; coordinated schema
  migration promoted locally and validated by the complete suite, awaiting PR
  review
- **Date:** 24 August 2026
- **Decision:** Add one workbook-owned post-result count immediately after
  each Official Results News `RankAfter`, growing the exact export from 60 to
  64 columns: `CurrentDistanceRankedAthleteCountAfter`,
  `CurrentOverallRankedAthleteCountAfter`,
  `AllTimeDistanceRankedAthleteCountAfter`, and
  `AllTimeOverallRankedAthleteCountAfter`. Each is the number of distinct
  athletes represented in that exact selected-mode, period, and
  Distance/Overall after-snapshot table with a qualifying Official
  performance; it is positive, includes the News athlete, and is at least
  that athlete's `RankAfter`.
- **Rationale:** A rank alone hides the size of the eligible championship
  field, while the browser has neither the historical table nor authority to
  count it. Reusing the workbook's after snapshot lets News render `#1 / 12`
  accurately, including when Current expiries or tied competition ranks make
  the table size non-obvious.
- **Consequences:** The count is never a raw result count, roster size,
  maximum rank, or browser calculation. It is blank with an unavailable table,
  including each 1 Mile Distance context, while 1 Mile Overall remains
  populated. The page fails closed for a missing, malformed, zero, or
  below-rank count and displays the compact displaced-holder attribution only
  as `Gold taken from Alex`, without a claimed later medal status. The exact
  header, workbook exporter, validator, fixtures, browser rendering, and
  responsive review must change together; a fresh atomic full bundle remains
  required.

## Production usage analytics are aggregate and cookie-free

- **Status:** Accepted; scope of the third-party-runtime prohibition clarified
  11 August 2026
- **Date:** 22 July 2026; exception to the no-third-party-runtime rule recorded
  11 August 2026
- **Decision:** Production pages use the hosted GoatCounter account
  `familyrunning.goatcounter.com` for aggregate visit statistics. The tracker
  loads only on `www.aceofrace.com`, `aceofrace.com`, and the legacy
  `johnkevan88888.github.io/family-running` address; local development, Netlify
  previews, unrelated subdomains, and other GitHub Pages projects are excluded.
  Analytics paths retain the selected Family/Everyone mode and public athlete
  ID where relevant, but discard other query parameters.
- **Rationale:** The site owner needs a simple indication of whether and how the
  public site is used without introducing cookies, persistent browser storage,
  personal visitor profiles, or inflated counts from review traffic.
- **Consequences:** Every tracked page displays a concise GoatCounter
  disclosure. The public endpoint and provider-recommended loader configuration
  belong in source control, but account passwords and API keys never do. Do not
  add a subresource-integrity pin for mutable external loader content: a stale
  pin blocks the script and prevents all visit collection. Client-side blocking
  means statistics are indicative rather than an exact access log.
- **Clarification, 11 August 2026.** This entry and `AGENTS.md` contradicted
  each other for three weeks. `AGENTS.md` stated flatly that the public site
  must not load runtime code from a third-party CDN, which is what `vendor/`
  exists to guarantee, while this decision requires exactly that for analytics
  and forbids pinning it. The 11 August 2026 audit remediation surfaced the
  contradiction without changing any analytics code, and John resolved it by
  narrowing the prohibition rather than changing the integration. The rule now
  reads: no third-party runtime code for site functionality. The GoatCounter
  loader is the single named exception, because every page renders identically
  if it never loads. Two consequences are accepted knowingly rather than fixed.
  Without an integrity pin, whatever `gc.zgo.at` serves executes with full page
  privileges on the production domain; that is the deliberate trade against a
  stale pin, which is a certain failure rather than an unlikely one. And because
  the loader runs only on production hostnames while the browser smoke tests
  abort every cross-origin request, no automated test exercises it. Neither the
  vendored-library check nor the published-`vendor/` contract says anything
  about that host. Do not add a second exception, and do not extend this one to
  anything a page needs in order to work.

## Age-grade comparisons group exported benchmarks by result class

- **Status:** Accepted and implemented; not yet released
- **Date:** 31 July 2026
- **Decision:** The public Calculator selects a Challenger and The Standard,
  then shows source performances from the workbook-owned comparison export in
  two sections: official results first and unofficial results below. Each
  section independently contains The Standard's exported best age-graded and
  fastest raw-time performance at each available distance and the exported
  time the Challenger must beat to score a higher age grade than each
  performance. The duplicate
  single-athlete race-target builder is omitted because equivalent targets are
  already available on athlete pages. The browser does not interpolate
  percentages or derive pairwise target times.
- **Rationale:** Interactive selection makes workbook-owned standards easier to
  use without creating a second calculation path that can disagree with
  Excel/VBA.
- **Consequences:** Pairwise comparison uses the site-specific workbook-owned
  `athlete_comparison_targets.csv` contract, groups rows by the exported
  `StandardTimeClass`, requires both benchmark types for every available result
  class, and stays unavailable when that file is absent from the current export
  manifest. Family and Everyone Calculator views must load only their own
  comparison exports while continuing to use shared public athlete names.
  Source benchmark performances remain auditable against
  `data/athlete_results.csv`.

## Challenge defaults and period display are browser presentation choices

- **Status:** Accepted and implemented; period-labelled workbook export pending
- **Date:** 8 August 2026
- **Decision:** Challenge the Standard displays Current and All Time standards
  through a single period switch instead of duplicating cards. When the same
  exported source performance is both Best Age Grade and Fastest Time, one row
  retains both badges. The initial athletes are the closest age-grade
  percentage rivalry among the exported top five Current Official Overall
  championship rows, with the lower-ranked athlete challenging the
  higher-ranked athlete.
- **Rationale:** One period at a time keeps the existing official/unofficial and
  distance hierarchy readable. The default matchup makes the page immediately
  relevant while using only already-exported ranking and percentage values.
- **Consequences:** The browser may choose this initial view and merge identical
  display rows, but it still cannot derive age grades or target times. The
  comparison export adds a `Period` dimension owned by Excel/VBA. Legacy rows
  without that field remain readable as All Time during the schema transition.

## GitHub Pages publishes a built artifact, not the repository root

- **Status:** Accepted and implemented
- **Date:** 10 August 2026
- **Decision:** Production is deployed by `.github/workflows/deploy-pages.yml`,
  which builds the runtime artifact and publishes only that. Pages no longer
  serves the repository root. `CNAME` is part of the artifact, so the
  `www.aceofrace.com` custom domain survives the change.
- **Rationale:** Serving the repository root made every tracked non-runtime file
  publicly readable at its path on the live site. `AGENTS.md`,
  `docs/decision-log.md`, `docs/active-work.md`, and `package.json` all returned
  HTTP 200 on the production domain. Those documents describe the private
  workbook, the staging and promotion workflow, and known governance gaps. No
  credential or workbook was ever exposed, but the public surface was wider than
  intended and easy to widen further by accident.
- **Consequences:** The published artifact is the definition of the public site.
  A file that is not in `runtimeEntries` is not on the web, so new runtime files
  must be added there or they will 404 in production. The build fails if
  documentation, scripts, tests, workflow files, or repository configuration
  appear in the artifact, and fails if `CNAME` is missing. Previews and
  production now build through the same script, so preview fidelity improves.
  This does not change what the site itself publishes: exported public CSVs
  under `data/` remain readable by design, because the browser fetches them.

## The public site is excluded from search results

- **Status:** Accepted and implemented
- **Date:** 10 August 2026
- **Decision:** Every public page carries
  `<meta name="robots" content="noindex, follow">`, and `robots.txt` explicitly
  allows crawling. The site stays fully available to anyone with the link but is
  not listed in search results.
- **Rationale:** The site publishes real athletes' names, age categories, event
  names, and dates. John chose for it to be shareable rather than searchable.
  Crawling must stay allowed because a crawler has to fetch a page to read its
  noindex tag; a `Disallow` rule would prevent search engines ever seeing it and
  would leave already-indexed pages listed as bare URLs. Blocking `/data/` would
  be worse still, because every page renders from those exported CSVs, so a
  blocked crawler would index only "Loading..." placeholders.
- **Consequences:** New public pages must carry the tag; browser smoke tests fail
  if one does not. This governs search visibility only. It is not access control:
  the exported CSVs remain fetchable by anyone with the URL, because the browser
  needs them, and the repository is public so the same data is readable on
  GitHub. Making the data genuinely private would require authenticated hosting,
  which GitHub Pages does not provide. The Open Graph tags still work, so shared
  links continue to preview correctly in messaging apps.

## Gallery media is owner-curated and stored outside Git

- **Status:** Accepted and implemented; no media published yet
- **Date:** 23 August 2026
- **Decision:** Phase 1 adds a public, owner-curated Gallery without accepting
  visitor uploads. Family and Everyone each load their own versioned JSON
  manifest from `gallery-data/`. The manifests hold approved editorial metadata
  and absolute HTTPS media URLs; photograph and video files remain in dedicated
  external media storage rather than Git or the GitHub Pages artifact. Gallery
  items may be featured on Championships and Overview or associated with public
  athlete IDs for profile presentation, but they do not affect championship
  data or calculations.
- **Uploader preparation:** The authenticated upload flow is constrained to
  select an exported race rather than accept a free-text event: the uploader
  chooses a race date, then one of the distinct event-and-distance combinations
  in public results for that date and site mode. People tags use public athlete
  IDs; runners in the selected race appear first, with other public athletes in
  that mode still available for spectators and supporters. The stored
  `raceDate`, `raceEvent`, `raceDistance`, and `athleteIds` fields match that
  flow. File transfer, uploader identity, and moderation remain outside public
  Phase 1; the later decision below implements their owner-only private storage
  and access boundary without changing the completed public contract. Captions
  are public; geotags and embedded device metadata remain only in
  access-controlled private media storage. Public derivatives strip them, and
  neither public manifest has a geotag field.
- **Person-tag suppression:** The shared owner-maintained
  `gallery-data/hidden-athlete-ids.json` list suppresses every item tagged with
  a listed public athlete ID across both site modes, including Gallery cards,
  featured moments, and athlete profiles. Suppression is applied before media
  elements are created, and a missing or malformed list makes the gallery fail
  closed. The file holds IDs only—never names, reasons, or request details—and
  may retain an unused ID to protect against a future tagged item. It is public
  metadata because this remains a static public site; a private administration
  record would require authenticated storage outside GitHub Pages.
- **Rationale:** GitHub Pages can render a gallery but cannot receive uploads,
  and committing video or growing photo libraries would permanently inflate Git
  history and the published artifact. Owner curation provides the visual benefit
  while retaining the existing static production and review model.
- **Consequences:** Excel/VBA is not involved in gallery publishing. The selected
  site mode requests only its own manifest. Repository validation rejects unsafe
  URLs, invalid schema, race tuples absent from that mode's public results,
  athlete tags outside that mode's public roster, and inconsistent shared items.
  The artifact contract permits only `family.json`, `everyone.json`, and
  `hidden-athlete-ids.json` under `gallery-data/`, so a photograph, video,
  private original, or scratch file saved there fails the build. Media is
  rendered with native browser image and video elements and no external
  JavaScript. Published media remains public: `noindex` reduces search
  visibility but is not access control. Hiding an item from the site does not
  delete it from the external media host, so a complete takedown removes it
  there as well. Consent review, metadata removal, a private-original boundary,
  and explicit release approval are part of the publishing workflow.

## Owner Gallery uploads use a separate authenticated service and reviewed manifest Pull Requests

- **Status:** Accepted; provider-independent Phase A and non-production Phase B
  infrastructure/authentication are implemented and verified; synthetic-only
  Phase C is deployed and remotely verified; the private Phase D photo-
  processing and staging-cleanup boundary has passed its non-production A–F
  rehearsal. Pull Request #84 merged the photo-only promotion,
  candidate-manifest, and review-client foundation to the repository. The
  non-production D1 database now ends at `0009`; the exact media Worker, fixed
  witness, sequence-`1` delivery epoch, fixed-origin verifier, Service Auth
  proof, and synthetic zero-generation withdrawal/purge rehearsal have passed
  their separately approved gates. The temporary verifier policy and token were
  then deleted, leaving its Access application parked with zero policies. The
  approved-prefix lifecycle rule, remote approved-media promotion, and public
  publication remain disabled.
- **Date:** 25–31 August 2026
- **Decision:** Keep the public championship site static and add no public
  upload page. A separate Cloudflare Worker administration application is
  protected in full by Cloudflare Access for one MFA-enabled owner identity and
  repeats the identity allowlist in application logic. Untouched originals live
  in a private R2 bucket; private draft, consent, moderation, state, and audit
  records live in D1; candidate derivatives stage in a second private R2 bucket;
  and verified derivatives explicitly approved for Pull Request preview move to
  a third bucket exposed only through a separate public read-only media Worker.
- **Storage-key organisation:** On 28 August 2026 the owner accepted permanent,
  server-generated v1 object keys rather than human or editorial filenames.
  Private originals use
  `private-originals/v1/{site}/{upload-year}/{upload-month}/{draft-id}/{upload-id}/original.{extension}`;
  private staging uses
  `derivative-staging/v1/{site}/{draft-id}/{processing-run-id}/{sha256}/{canonical-filename}`;
  and approved derivatives retain the existing exact
  `media/v1/{sha256}/{canonical-filename}` contract. The date segments are the
  server's UTC upload date, not the race date. Keys never contain an uploader
  name or email, original filename, race metadata, athlete identity, caption,
  consent, exclusion, location, device, or mutable state. D1 supplies private
  organisation and any friendly owner download name; the selected area's
  manifest alone determines where approved media appears. Existing synthetic
  `private-originals/phase-c/` objects remain unchanged. Migration
  `0003_private_original_v1_keys.sql` and the server-only key builder are
  implemented and the migration was applied remotely during the approved Phase
  D sequence. It preserves old rows and uses one narrow rolling-deployment
  compatibility branch for the exact Phase C UUID grammar while updated upload
  code creates v1 only. This is required because a D1 migration and Worker
  replacement are separate platform operations; a later migration may remove
  legacy insertion only after every deployed upload Worker is confirmed
  v1-only. Applying the migration does not enable real uploads, which remain
  blocked by the later media and publication gates.
- **Processing and publication:** A protected default-branch GitHub Actions job
  uses pinned photo/video and metadata-inspection tools. It may obtain one
  approved original through a narrowly scoped Access service route, but must
  never retain it as an artifact or disclose its bytes, filename, metadata,
  consent record, or credentials in public logs. It fails closed unless every
  derivative is free of location and device metadata. A repository-scoped
  GitHub App client creates only a candidate branch and normal Pull Request; its
  code contains no merge or default-branch update operation. Because the needed
  GitHub permissions do not alone make those actions cryptographically
  impossible, remote `main` rules must restrict updates to the owner's Pull
  Request path and exclude the App from bypass actors. The permanent
  pre-processing proof uses the short-lived installation token to read that
  exact effective rule, submit only a same-commit `main` ref update, accept only
  a rules-owned denial, and re-read the unchanged ref. The probe cannot change
  branch contents even if unexpectedly accepted, while its actor-specific rule
  denial proves the App cannot directly update or merge into that protected
  ref. Existing Gallery validation, standard
  Netlify preview, responsive review, and explicit merge approval remain the
  only way a manifest reaches GitHub Pages.
- **Approval boundary:** Approval of the protected processing environment is
  the explicit authorization to make the verified unguessable derivative URLs
  reachable for Pull Request preview. Merge approval separately authorizes the
  public manifest to reference them. Rejected Pull Requests leave no production
  manifest change and their unreferenced derivatives are cleaned up. Real media
  is forbidden until synthetic upload, metadata-stripping, failure, deletion,
  and takedown rehearsals pass.
- **DNS:** The first implementation uses Cloudflare-managed `workers.dev`
  hostnames and does not move the existing production DNS. A first-party
  `media.aceofrace.com` hostname remains preferred but requires its own later,
  explicitly approved DNS migration and manifest transition.
- **Approved pilot boundary:** On 25 August 2026, the owner approved the
  `workers.dev` pilot and temporary processing of each private original on an
  ephemeral GitHub-hosted runner. This approval does not authorize provisioning,
  credentials, real-media transfer, public derivatives, Pull Requests, merge,
  deployment, publication, or DNS changes.
- **Phase B authorization and provider gate:** On 26 August 2026, the owner
  separately approved non-production Cloudflare provisioning and `workers.dev`
  deployment with synthetic text records only. That approval excludes DNS,
  real media, GitHub Apps, Pull Requests, merge, and production publication.
  On 27 August the owner accepted the projected usage-based cost and approved
  reuse of an existing Cloudflare account with isolated resource names. The
  OAuth grant was restricted to user/account read plus Workers, Worker-scripts,
  and D1 write; it did not grant Pages, DNS, AI, email, queue, or unrelated
  product access. The empty non-production D1 database and reviewed schema are
  provisioned in Cloudflare's automatic ENAM region. Zero Trust Free and account
  MFA are active, the $5 account-email budget alert is configured, and at that
  Phase B checkpoint the three R2 Standard buckets were empty and had no public
  development URL or custom domain. The D1-only administration Worker and
  approved-R2-only media Worker are deployed on isolated `workers.dev`
  hostnames. The exact owner policy
  protects all administration production and preview traffic; its 30-minute
  reusable-policy duration overrides the longer application-level duration.
- **Phase B remote proof and cleanup:** Anonymous administration access fails
  and the exact owner reaches the private shell. A temporary exact Service Auth
  credential reached only the service health route; it was denied from browser
  routes, and a wrong credential failed at Access. The temporary token, reusable
  service policy, application assignment, and Worker automation allowlist secret
  were deleted immediately after the proof, and the revoked credential remains
  denied. The media Worker rejects its root, queries, nonexistent immutable
  objects, and writes. At that Phase B checkpoint, D1 was empty and all three
  R2 buckets were private and empty. Later approved Phase C and Phase D
  rehearsals added only synthetic private D1 records, private originals, and
  private-staging derivatives; the approved bucket remained empty at those
  rehearsal checkpoints. The later delivery-proof gate added only the fixed
  synthetic witness to that bucket, while public manifests remain empty. No
  real media, public derivative, manifest change, DNS change, GitHub
  App, Pull Request, merge, or production publication was created by Phase B.
- **Local Phase B boundary:** The admin Worker consumes Cloudflare's validated
  `ctx.access` identity, repeats an exact single-owner check, uses a signed
  30-minute browser session with same-origin and CSRF controls for mutations,
  and writes only one exact server-generated synthetic D1 canary with no
  request body. Its HTML is returned by the Worker because a Static Assets route
  does not carry `ctx.access`. Preview URLs are disabled. The Phase B admin
  Worker binds D1 only. The public media Worker has only the approved-derivative
  binding and exact immutable `GET`/`HEAD` routes; ranged reads fail closed
  unless the conditional response matches the prior ETag, object size, and
  exact range. It has no D1, originals, staging, listing, or mutation
  capability. D1 binds derivatives to the active consent plus item, export,
  source, and suppression revisions; blocks pending public-athlete-ID
  exclusions across whole-item tags, derivatives, and publicward states; and
  permits private-record purge only after terminal cleanup evidence and a
  surviving opaque tombstone. Tracked deployment examples contain names plus
  invalid local-replacement markers, never a real account, database, identity,
  URL, token, or secret.
- **Local Phase C boundary:** The Access-protected owner interface now uses a
  deterministic snapshot of current public exports for cascading date, race,
  distance, and public-athlete-ID selectors. The exact `?site=family` or
  `?site=everyone` entry context is a fixed label, not a destination selector.
  It is signed into a separate area cookie, injected into every draft by the
  server, and enforced on listing, reads, mutation, private-original access,
  and D1 insert/update guards. Each upload therefore belongs only to the area
  from which it was opened; missing, shared, forged-body, and cross-area
  requests fail closed. D1 stores private consent, guardian, optional evidence-
  reference, draft, multipart, receipt, and hashed audit facts. The admin Worker
  binds only D1 and private originals, accepts only built-in synthetic fixtures
  in this phase, uses sequential 5 MiB multipart uploads, reads exactly one
  bounded part into a fixed-length byte array so size, SHA-256, and first-part
  signature are checked before R2, verifies the complete R2 object with an
  independent streaming SHA-256, and exposes the original only to a current
  signed owner session through version-checked
  `GET`, `HEAD`, and range reads. An hourly
  internal cleanup job expires incomplete uploads after 24 hours only with
  confirmed abort/object absence. Part and completion routes independently
  reject a session at its exact expiry time, and a one-day provider lifecycle
  rule is limited to the Worker's `private-originals/phase-c/` prefix while
  preserving Cloudflare's global seven-day fallback. Staging, approved
  derivatives, manifests, GitHub, merge, and publication are unreachable from
  this Worker. The tracked
  Phase C configuration remains tracked without account identifiers; the
  ignored local configuration and synthetic-only non-production deployment now
  carry the reviewed originals binding and hourly schedule.
- **Phase C non-production proof:** On 28 August 2026 the owner separately
  approved migration `0002`, the private-original binding, hourly cleanup, the
  prefix-scoped one-day multipart fallback, deployment, and one built-in
  synthetic fixture in each site mode. At that checkpoint, remote D1 had the
  complete 70-trigger schema and exactly one private-review Family photo plus
  one private-review Everyone video. Their completed private R2 bytes
  independently matched D1's
  byte-count and SHA-256 evidence. The signed owner interface proves fixed-area
  isolation, runner-first public-ID tags, consent capture, checksum completion,
  and protected previews; anonymous original requests stop at Access. Direct
  bucket URLs remain disabled and all buckets have no custom domain. At that
  checkpoint, staging and approved-derivative storage were empty; the live
  public manifests and suppression list remain empty. No real media, public
  URL, DNS
  change, GitHub App, Pull Request, merge, or production publication was
  authorized or created.
- **Phase D photo-processing boundary:** The derivative processor remains a
  private synthetic-only runner module, not a public upload feature. It
  accepts only JPEG and opaque PNG inputs with canonical site, draft, and
  processing-run identifiers. The standalone module validates their storage-key
  grammar but does not authenticate or look up a D1 draft; its future trusted
  integration must derive and verify them. It then uses exact pinned Sharp 0.35.2/libvips
  8.18.3 and ExifTool 13.40 tooling to produce fixed-profile WebP display and
  thumbnail derivatives. It decodes and auto-orients before a no-upscale resize,
  hashes finalized bytes, binds ExifTool inspection to those exact bytes before
  and after the scan, disables user configuration, rejects unexpected metadata
  or warnings, and returns immutable payloads with server-generated key plans.
  Temporary names and paths carry no editorial or identity data, while their
  private contents remain isolated until terminal cleanup; cleanup failure is
  terminal. The policy-to-storage mapping remains explicit: `video-playback`
  maps to storage role `video`. Video processing remains disabled until an
  immutable FFmpeg/ffprobe runner is selected; this slice has no storage,
  service identity, GitHub, manifest, Pull Request, merge, or publication
  capability. Both public manifests remain empty.
- **Phase D private-staging bridge boundary:** A separate processing Worker
  joins the pinned photo processor to private evidence. It
  accepts one exact Access service identity and has exactly three bindings: D1,
  private originals, and derivative staging. That is an application-code
  allowlist capability: after rehearsal cleanup the retained processing Access
  application has zero policies and no active service identity can invoke it.
  It has no browser route,
  approved-media binding, public manifest, GitHub credential, public-host
  deletion, promotion, merge, or publication capability. Its only deletion
  authority is exact, evidence-bound private-staging cleanup. D1—not the caller—derives the
  signed site area, original, upload checksum/version, race/item, consent,
  athlete tags, catalog revisions, suppression revision, and opaque run and
  object keys. A run atomically claims one `approved-for-processing` draft.
  Each photo role is reserved in D1 before a conditional create in private R2,
  then independently read back and verified before it can become stored or
  verified. Exact retries can reconcile the narrow R2-success/D1-failure crash
  window; changed bytes, roles, metadata, or evidence cannot overwrite or take
  over an object. Current consent, draft revisions, the suppression snapshot,
  and unresolved athlete-wide exclusions are rechecked throughout the flow.
  Exact terminal transition keys make simultaneous staged/failure results
  single-winner operations, so a loser cannot create a contradictory draft,
  receipt, or audit state. A no-output consent withdrawal finishes only after
  the exact original upload row is terminally `deleted` with retained object
  evidence; any processing output instead fails closed pending cleanup.
  Migration `0004_private_processing_staging.sql` adds the append-only run and
  output evidence needed for this state machine. It blocks `candidate-public`
  absolutely and makes processing-derived derivative rows immutable. Successful
  completion leaves the draft in `processing` and both objects in private
  staging. Partial output is deliberately retained as private, evidenced state;
  any processing output blocks purge. Because an HTTP Worker has no hard
  wall-clock duration, a fixed delay cannot prove an in-flight R2 write has
  ended. That created the original no-deploy gate until the companion cleanup
  design below closed new writes, handled in-flight requests, verified exact
  object absence, and preserved a hash-only audit commitment without weakening
  immediate consent/exclusion takedown. This slice uses synthetic media only
  and grants no GitHub, public-media, manifest, or site authority.
  Supported multi-row start and failure changes use transactional `D1.batch()`;
  unsupported direct SQL may strand a non-public intermediate state, but the
  schema does not allow that partial state to stage, publish, mutate verified
  derivatives, or create a valid failure receipt. Recovery remains part of the
  required cleanup companion.
- **Phase D race-safe cleanup uses persisted one-part multipart handles:**
  The direct conditional R2 `put()` design was superseded before deployment.
  Each content-addressed derivative output is still reserved in D1 first, but
  the Worker then creates an empty multipart upload and persists its exact
  provider ID while the run's one-way write gate is open. Only a persisted
  handle may receive the single final part and complete. A cleanup request
  atomically closes that gate and snapshots all outputs and handles; D1 derives
  the only accepted reasons from a pending tagged-athlete exclusion,
  withdrawal, or terminal processing failure. Callers cannot select an area,
  race, athlete, role, key, upload ID, or deletion target.
  Cleanup aborts every persisted handle. If abort wins, an already admitted
  invocation cannot later complete. If completion wins, cleanup finds and
  fully verifies the exact private object before deleting it. Exact expected
  keys must return absent and the paginated server-built run prefix must list
  empty before a transactional D1 finalization removes operational derivative,
  handle, and output rows and appends a hash-only tombstone. No-output runs use
  the same closure and evidence path before purge. Retryable provider or D1
  failures preserve the closed intermediate evidence; exact retries converge
  on the same cleanup.
  This keeps the third Worker at exactly D1, private originals, and private
  derivative staging. It does not add approved-media, public-manifest,
  suppression-edit, GitHub, merge, deployment, or publication authority.
  Cleanup does not fabricate private-original or public-host deletion evidence,
  and resolving an athlete exclusion never reopens a closed run. The absolute
  `candidate-public` guard remains.
  The design relies on R2's provider-side multipart state and exact object
  checks instead of a duration lease because HTTP Workers have no hard
  wall-clock limit. The remote rehearsal proved that `abort()` on a resumed
  handle can resolve after completion has already made the exact object visible.
  A successful abort is therefore not absence evidence. Cleanup always checks
  the exact server-owned key after abort or `NoSuchUpload`; any present object
  must match its reserved shape, metadata, bytes, and SHA-256 before exact
  deletion and final absence verification. A historical terminal fact already
  persisted as `aborted` remains immutable. When the exact object is present,
  separate observed-version and ETag hashes plus deletion and absence timestamps
  prove removal. If replay finds the object already absent after a lost delete
  response, those earlier observed and deletion fields may remain null; final
  absence, the cleaned cleanup record, and its tombstone prove recovery.
- **Phase D retries use a shallow D1 compare-and-swap plus one receipt per draft
  version:** The first remote retry's complete evidence graph exceeded D1's
  expression-depth limit of 100 when embedded in one `UPDATE`. The service now
  pre-reads and validates the full graph, then runs a shallow transactional
  compare-and-swap containing the exact draft/revision facts and one immutable
  failed-run, completed-cleanup, and tombstone join. Existing D1 triggers
  recheck volatile consent, exclusion, upload, state, and revision gates.
  Migration `0006_transition_receipt_state_version.sql` adds a unique
  `(draft_id, expected_state_version)` index; a competing same-version retry
  conflicts on its receipt and rolls the entire losing batch back. The migration
  also extends the append-only no-replace guard to both idempotency-key and
  state-version collisions, preventing `INSERT OR REPLACE` from evicting the
  winner under a different key. Exact idempotency replay remains read-only.
- **Phase D non-production remote proof:** On 29 August 2026 the separately
  approved private synthetic A–F rehearsal passed all six scenarios:
  `failed-no-output`, `lost-upload-part`, `abort-wins-lost-abort`,
  `complete-wins-lost-delete`, `exact-prefix-refusal`, and `final-staged`. It
  recorded five completed cleanups, four acknowledged derivative puts, and five
  deliberate response interruptions. The interrupted
  complete-wins case resumed from exact D1 and R2 evidence without a reset or
  manual database repair. D1 finished at draft state version 19 with six runs,
  five failed runs, one staged run, five cleaned cleanup records, five
  tombstones, two verified private derivatives, no approved or publication
  references, no publicward drafts, no pending athlete exclusions, and no
  foreign-key violations. Scenario F's two derivatives deliberately remain in
  private staging; they are not approved or public media.
- **Rehearsal restoration and public boundary:** The fault-enabled rehearsal
  Worker was version `3df7ad5e-59b8-4fa1-9186-f42b71a9b546`. Normal Worker
  version `bd830cfc-c18b-465e-8835-7232309b33e4` was then restored with exactly
  D1, private originals, and private derivative staging. It rejected the
  rehearsal header with `403`; an exact immutable retry returned `200` with
  `replayed: true`; and temporary retry diagnostics were removed. Both public
  manifests retain repository-canonical LF-byte SHA-256
  `4C6E8E443A53C2172F54AC75E79463C2480878B5C59F0B2B066C330B44664186`, while
  the suppression file retains the corresponding LF-byte SHA-256
  `FA82A4312752DED30ABD97EB2B44C39A4D31FE75E33F127CFA1F2E705C980050`.
  Windows CRLF working-copy hashes differ without changing the tracked
  content.
  Remote approved-media promotion, the GitHub App, and the synthetic Pull
  Request rehearsal remain a separately approved future scope. The repository
  photo-only promotion, candidate-manifest, and review-client foundation merged
  by Pull Request #84 is described below. Video processing and real family media
  remain blocked. After fresh explicit
  approval, the dedicated rehearsal Service Auth policy was detached from the
  processing Access application, then that unused policy and its temporary
  service token were deleted. Dashboard and Access API checks confirmed the
  application remains present with zero policies, both deleted IDs are absent,
  and a credential-free origin request is intercepted by Cloudflare Access.
  The application is intentionally retained in that fail-closed state. The
  one-time client secret was already absent from the ephemeral session, so the
  exact old credential pair was not replayed after deletion; authoritative
  Cloudflare absence is the revocation proof. The owner application and owner
  policy were unchanged.
- **Exact static release of the promotion/review foundation:** Pull Request #84
  merged to `main` at
  `4b6c7be70d77ce389f7ee9a5b103858cd31ff55b`. The 114-file GitHub Pages
  artifact and production site were verified byte-for-byte at that exact
  commit, including all 72 manifest-listed CSVs; Family and Everyone rendered,
  and both public Gallery manifests stayed empty. This is exact static-release
  evidence only. It did not apply migrations `0007`–`0009`, deploy either local
  service Worker or the modified media Worker, upload a witness or approved
  derivative, create a delivery epoch or verifier Access identity/policy, or
  authorize media publication.
- **Repository photo promotion and review-only candidate foundation:** Migration
  `0007_photo_promotion.sql` and a fourth service-only Worker bind one
  already staged photo run to exactly two approved objects: display and
  thumbnail. The fixed route carries one opaque draft ID and its JSON body
  supplies only the expected draft version and an idempotency key. D1 derives
  the inherited Family or Everyone area, item, race, public athlete IDs,
  revisions, and approved storage keys; the fixed `APPROVED_MEDIA_ORIGIN`
  supplies the public host. The Worker rechecks consent, guardian approval,
  suppression, and pending exclusions and
  independently verifies exact staging and approved bytes, SHA-256, version,
  ETag, static WebP dimensions, content type, and custom metadata. Each approved
  write first persists a unique hashed admission token in D1, then uses a
  one-part multipart handle whose exact provider ID is durably handed to the
  open promotion or its already-closing cleanup before the media part is sent.
  Candidate replay reads and verifies both approved R2
  objects again, so D1 evidence alone cannot create a public candidate.
- **Approved-storage cleanup is separate from public-host proof:** Migration
  `0008_photo_promotion_cleanup.sql` and the same service boundary add one fixed
  cleanup route. D1 derives cancellation, athlete-exclusion, or withdrawal
  intent and the exact two keys; cleanup closes admission, resolves every known
  multipart handle, verifies a complete-wins object before exact deletion, and
  requires exact-object plus fully paginated prefix absence. Only then may it
  remove operational promotion rows and retain a hash-only, no-foreign-key
  terminal replay receipt. Promotion and cleanup retries remain deterministic
  after draft purge. This is storage evidence only: it never sets the existing
  public-host or private-original deletion fields. Consent withdrawal is a
  one-way highest-priority intent and cannot be downgraded to an athlete or
  editorial reason.
- **Provider lifecycle is containment, never cleanup proof:** A tracked
  requirement describes one prefix-scoped, one-day abort rule for incomplete
  approved-media multipart uploads. It limits an orphan created when the R2
  create response is permanently lost, but it is not synchronous evidence and
  cannot authorize a tombstone or purge. D1 deliberately keeps that admission
  unresolved. The rule still requires separately approved remote application
  and verification.
- **Local manifest and repository-review boundary:** The candidate generator
  reads current public catalogues, suppression, and both manifests, then derives
  exactly one `1.0` photo item and target path from the draft's single signed
  area. It has no destination selector and cannot automatically create a shared
  Family/Everyone item. The GitHub client fixes this repository, the `main`
  parent, an owned branch namespace, and the two allowed manifest paths; creates
  at most one one-file candidate commit and Pull Request; and re-proves the
  parent, bytes, and diff after lost-response recovery. Its code has no merge,
  deploy, Pages, settings, secret, environment, default-branch mutation,
  force-update, `PATCH`, `PUT`, or `DELETE` operation. Remote branch rules and
  an installation-token denial rehearsal remain mandatory before an App is
  installed.
- **Approved visibility is logically, not physically, atomic:** R2 exposes two
  separate photo objects. The promotion service therefore keeps D1 closed until
  both exact objects verify, and manifests reference neither object until the
  later reviewed Pull Request. A head-then-multipart-create sequence is not a
  provider conditional create, so the approved bucket requires one reviewed
  code writer plus D1 unique key ownership. A pre-existing object fails closed;
  it is never adopted or overwritten. Candidate responses re-read both R2
  objects and then re-read current D1 eligibility, while the future protected
  workflow must retrieve a fresh candidate by opaque draft ID immediately
  before repository mutation.
- **Public-host absence is immutable-generation and delivery-epoch evidence:**
  Local migration `0009_public_host_verification.sql` creates one immutable
  public generation for each promotion, with exactly the display and thumbnail
  targets bound to the fixed approved origin, candidate version, key/URL hashes,
  and expected content hashes. The generation survives approved-storage
  cleanup, so every possibly public URL remains enumerable until approved
  parent-draft purge. Append-only delivery epochs bind the exact HTTPS public
  origin, delivery-contract header, deployed media Worker version,
  configuration hash, and one fixed content-addressed 28-byte WebP witness.
  Epoch activation is sequential and append-only. A new generation, withdrawal
  cycle, or activated delivery epoch invalidates older absence evidence.
- **Public-front-door proof is strict and credential-free:** The local modified
  media Worker remains read-only and approved-bucket-only, adds only Cloudflare
  version metadata, marks recognized responses with the exact contract and
  deployed-version headers, and serves witness/failure responses as `no-store`.
  The fifth service-only verifier has D1 and fixed scalars only, with no R2
  binding or caller-selected host/key. It checks only the configured public
  origin using redirect-manual, no-cache/no-store, credential-omitting `HEAD`
  and `GET`. An exact witness check runs first; each historical target then
  needs an empty, contract-marked `404` from the current Worker version for
  `HEAD` and `GET`. The witness is proved again before a final target `HEAD`.
  Redirects, cached or generic `404`s, credential-dependent paths,
  wrong binding or witness, version drift, bodies, timeouts, and live objects
  cannot become absence proof. The verifier route also gives the entire inbound
  JSON stream one five-second default deadline, capped at 30 seconds through the
  test seam, so a slow chunk sequence or stalled cancellation cannot reach D1 or
  the public host.
- **Verification purpose and reservation lineage come from durable D1 facts:**
  The caller cannot choose withdrawal versus retention. D1 derives
  `withdrawal` from a current editorial-removal, athlete-exclusion, or
  consent-withdrawal intent, and derives `retention-expiry` only for a rejected
  or processing-failed draft with no withdrawal intent and an exact approved
  retention tombstone. A key-retirement reservation is permanently owned by its
  key/promotion/draft lineage. Its first verification, cycle, idempotency,
  service-identity, and time hashes remain immutable provenance, while a
  stronger current intent may invalidate the old receipt, start a new cycle,
  and recover through a rotated authorized identity against the same lineage.
  Same-actor cycle forks and cross-cycle idempotency reuse remain forbidden.
- **Retirement and current receipts are permanent safety commitments:** Every
  historical approved-key hash is permanently retired before network checks,
  preventing reuse by another generation or draft. A final append-only receipt
  is current only while its D1-derived purpose and purpose evidence, current
  intent, withdrawal cycle, state version, complete generation/target set,
  approved cleanup, fixed origin, and delivery epoch all still match. A true
  zero-history draft may use a canonical empty receipt only after the same two
  witness passes, without inventing a target or retirement row; any historical
  generation requires exact proof for every target. Migration `0009` resets the
  legacy withdrawal scalar `host_deletion_confirmed`. A withdrawal-purpose
  receipt may set it only in the same final transaction. A retention-expiry
  receipt deliberately leaves it `0`, even though the successful API reports
  `hostDeletionConfirmed: true` to describe the verified public-host fact. That
  retention receipt is current only while it matches the approved tombstone
  evidence. Withdrawal and consent withdrawal consume the former receipt;
  rejected or processing-failed retention purge consumes the latter and still
  requires private-original deletion plus the approved retention tombstone.
  The final hash-only receipt and retired hashes survive parent-draft purge.
- **Final receipt atomicity is tested with real SQLite:** The combined bridge
  forces the last withdrawal scalar update to fail and proves the transaction
  rolls back target proofs, witness proof, and receipt together while preserving
  the resumable verification and permanent reservations. An exact retry then
  commits once. This closes the gap between the isolated service substitute and
  the actual migration triggers used by the repository integration.
- **Zero-generation withdrawal is remotely proved; fault rotation and real-media
  retention remain separate:** The approved synthetic editorial-withdrawal
  rehearsal completed against the fixed public front door. Stale state failed
  without mutation, exact replay was idempotent, and purge remained blocked
  until withdrawal, the approved permanent tombstone, and private-original
  deletion proof existed. Final operational fixture state was zero, while one
  permanent hash-only receipt and one permanent hash-only tombstone survived.
  This is withdrawal-purpose evidence only; a genuine retention-expiry-purpose
  proof still requires real synthetic private-upload and processing lineage and
  may not be fabricated directly in D1. A zero-generation draft has no
  historical target. Injected redirect, bad-cache, wrong-binding, and historical-
  target failures remain local until separately approved fault deployments and a
  forward-only epoch activation. Restoring normal media code would create a new
  deployed version and require another sequential epoch; that append-only ledger
  advance is not a rollback to epoch `1`.
- **Public-host rehearsal is complete; lifecycle and promotion remain gated:**
  Migration `0009`, the exact media Worker, fixed witness, active delivery epoch,
  and fixed verifier each passed their separately approved rolling gate. The
  approved live zero-generation withdrawal and guarded-purge rehearsal then
  passed without changing either Worker deployment or R2 inventory. Final D1
  operational fixture rows were zero, the one permanent receipt and one
  permanent tombstone remained, recovery bookmarks were captured without their
  values, and integrity checks passed. No real or approved Gallery media,
  manifest change, GitHub resource, or publication was created. The next separate
  infrastructure gate is application and verification of the one-day
  `media/v1/` incomplete-multipart lifecycle rule. It remains orphan containment
  and is never cleanup, tombstone, purge, or public-host-absence evidence.
  Promotion Worker deployment/Access and protected candidate retrieval/
  orchestration are later independent gates. These constraints preserve host-
  first withdrawal and athlete-exclusion takedown rather than weakening them for
  publication work.
- **Verifier Access is exact-host, service-only, and parked fail closed after
  use:** The non-production verifier Access application protects only
  `family-running-gallery-public-host-verifier-dev.family-running.workers.dev` as
  one public-hostname destination. Preview URLs are disabled and no custom
  domain or route exists, so that exact hostname is the verifier's only
  configured public HTTP endpoint; any later endpoint requires a new Access
  decision. The application is absent from the App Launcher, is configured to
  return `401` for failed Service Auth, and uses a 15-minute application session.
  During the approved proof it had one reusable Service Auth policy attached
  only there and one exact temporary token. Because the original one-time secret
  was unavailable, that token was rotated, immediately invalidating its old
  secret. The replacement secret appeared once in protected browser-automation
  output and was therefore treated as spent. After the run, the policy was
  detached and the application saved before the reusable policy and token were
  deleted. Independent API reads prove the application remains with zero
  policies, the owner and processing application policy counts are unchanged,
  and the account has no service tokens. No credential value, generated Client
  ID, application AUD, or Access resource UUID is stored in this repository.
- **Service identity compatibility:** During the configured rehearsal,
  Worker-level Service Auth supplied a validated `ctx.access` context and an
  injected signed application assertion, but the runtime resolved
  `ctx.access.getIdentity()` to `undefined` for that non-human caller. The
  Worker falls back only in that exact state, requires
  a strict service-token application claim with an Access issuer, empty subject,
  no email, Client ID form, positive issuance/expiry fields, and a string or
  array audience equal to `ctx.access.aud`, then repeats the exact encrypted
  Client ID allowlist check. Browser identities never use the assertion fallback.
  Missing, malformed, wrong-audience, wrong-identity, and non-service claims fail
  closed. Temporary redacted response-only probes established the production
  shape and were removed before the final deployment.
- **Rationale:** GitHub Pages cannot receive or authenticate uploads, and a
  hidden static page is not an access boundary. Cloudflare provides an isolated
  authenticated ingress and object-store boundary without changing the public
  host. A deterministic processor is retained outside Cloudflare Images/Stream
  because the first release needs one independently testable metadata-removal
  contract for both photos and videos. Pull Requests preserve the existing
  editorial ordering, mode isolation, the defensive duplicate-ID equality
  check, tests, preview, rollback, and explicit release approval.
- **Consequences:** The public `1.0` manifest and suppression schemas do not
  change. Consent, originals, admin identity, object keys, hashes, and private
  notes never become public manifest fields. The administration, processing,
  promotion, and publication boundaries revalidate the exact inherited
  site/date/event/distance/athlete tuple and current suppression list; the owner
  has no destination selector and cannot direct one upload into the other site's
  manifest. Complete takedown remains host-first deletion
  followed by the manifest/suppression correction. Public derivative URLs are
  still public and downloadable; `noindex`, opaque paths, and a private bucket
  do not revoke a copy already downloaded by a visitor.
- **Plan:** See
  [Owner-Authenticated Gallery Upload Architecture](gallery-upload-architecture.md).

## Championship photography is a display layer over exported standings

- **Status:** Accepted and implemented locally
- **Date:** 23 August 2026
- **Decision:** Every non-vacant Current and All-Time championship table may
  display a three-card photo podium immediately before the unchanged table.
  Overall and every distance dropdown use the same order: Current podium,
  Current table, All-Time podium, All-Time table. Podium entries are the first
  three ranked rows in the workbook-exported order, and their medals come from
  each row's exported `Rank`. The browser does not select, score, or reorder a
  champion.
- **Media boundary:** Athlete-tagged items from the already filtered
  mode-specific gallery manifest decorate podium cards. The first approved
  photograph in editorial order is preferred, then a video poster. The shared
  person-tag suppression list is applied before any podium media element is
  created. Missing or suppressed media leaves a branded fallback.
- **Rationale:** Photography can make the championship human and recognisable
  without replacing the detailed lists or creating a second ranking system.
  Keeping the original tables directly below each podium preserves every
  exported field and the audit trail visitors already use.
- **Consequences:** Vacant and no-result tables remain valid and render without
  a fabricated podium. Category badges show only their first word to stay
  compact while retaining the complete exported category as an accessible
  label. Time and pace use a deliberate consistent line break. On mobile, the
  three podium cards remain in one compact row rather than becoming a long
  vertical stack. Tests cover both modes, Overall and a lazily opened distance,
  media suppression, fallbacks, responsive sizing, medals, table-field parity,
  and original Current-before-All-Time ordering.

## Correction: the workbook staging parent is not portable

- **Status:** Correction to an earlier entry; portability is open, not accepted
- **Date:** 10 August 2026
- **Decision:** The entry "Workbook exports are staged before public-data
  promotion" claimed the approved staging parent was "a clearly named value in
  the workbook's existing `Settings!tbSettings` configuration table, not an
  absolute repository path embedded in VBA". That is not true and appears never
  to have been. The workbook holds a hardcoded constant:
  `Private Const STAGING_PARENT As String = "C:\GitHub\family-running\test-artifacts\workbook-export-staging\"`.
  Everything else in that entry stands; only the portability claim is withdrawn.
- **Rationale:** The claim was recorded from repository-side work in commit
  `d737369`, "Make workbook staging root portable", which changed only
  documentation, scripts, tests, and re-exported CSVs. The workbook is private
  and outside Git, so no repository change could implement or verify it, and no
  test asserts it. The documentation and the workbook drifted apart unnoticed
  for a month, and the gap surfaced on 10 August when a data update run from a
  relocated repository failed against a staging parent still pointing at an old
  OneDrive path.
- **Consequences:** Moving or re-cloning the repository breaks exporting until
  the VBA constant is edited by hand. `scripts/run-workbook-staged-export.ps1`
  now prints the workbook path and the staged root it passes, and includes both
  in the failure message, so a mismatch names both sides instead of only the
  expected parent. Making the parent genuinely configurable remains open
  workbook work. More generally, this repository must not record workbook-side
  behaviour as an accepted decision when nothing here can verify it; such claims
  belong in the roadmap as proposals until confirmed against the workbook.

## Athlete profile status gates every public export upstream

- **Status:** Accepted and implemented in the private workbook; public data not
  yet released
- **Date:** 21 August 2026
- **Decision:** `Participants[ProfileStatus]` uses the closed values `Active`
  and `Inactive`. Only athletes resolving exactly to `Active` may enter any
  website-source selection, ranking, record, medal, Hall of Fame, crown,
  standard, target, comparison, or profile-result export. Blank, unknown, or
  unresolved statuses fail the complete export. `ProfileStatus` itself remains
  private and is not added to CSVs or browser code.
- **Rationale:** Filtering after a leaderboard or award is calculated leaves
  rank gaps and stale medals, holders, records, or targets. Filtering only in
  JavaScript also publishes the data it is meant to suppress. Eligibility must
  therefore be applied in the Excel/VBA source of truth before every dependent
  calculation.
- **Consequences:** The workbook validates the status vocabulary and the
  eligibility wiring before export, then scans the staged CSV tree for every
  inactive athlete name and ID before the manifest is finalized. Deactivation
  removes the athlete retroactively from the current complete bundle and may
  legitimately promote or re-rank other athletes. Historical Git commits are
  not rewritten. A data promotion and publication remain separate explicit
  approvals.

## The age-grade calculator is a fail-closed JavaScript slave of Excel

- **Status:** Accepted and implemented in the private workbook and website;
  public data promotion pending
- **Date:** 23 August 2026
- **Decision:** Excel remains the master for age, sex, event standards, age
  factors, and the age-grade formula. The dedicated calculator may perform only
  the final division of a workbook-exported full-precision age-graded standard
  by a visitor-entered duration. The export carries an exact formula signature,
  contract version, and workbook-generated conformance value. The browser and
  repository validators refuse to calculate if any of them differ from the
  supported JavaScript contract.
- **Rationale:** A static site cannot send arbitrary user-entered times back to
  the private workbook. Exporting the already age-adjusted standard preserves
  workbook ownership of all personal and standards lookups while allowing an
  instant local calculation. Formula signatures and conformance vectors turn a
  potentially silent duplicate implementation into an explicit master/slave
  release contract.
- **Consequences:** `age-grade-contract.js` is the sole narrow exception to the
  general ban on JavaScript age-grade calculation. It must not derive age,
  sex, open standards, or age factors, and it cannot calculate rankings,
  categories, targets, or awards. Any workbook logic or display-precision
  change requires a same-release JavaScript and test update; otherwise export
  or page initialization fails closed. Calculator CSVs are site-specific and
  join the normal full-bundle staging, reconciliation, and promotion workflow.

## Browser checks render the published artifact, not the repository

- **Status:** Accepted and implemented
- **Date:** 10 November 2026
- **Decision:** Every check in the suite that serves the real site serves
  `test-artifacts/preview-site` rather than the repository root.
  `scripts/check-lanes.mjs` declares that set in `publishedSiteScripts` and is
  the only place that decides it, so the full suite and the focused photo review
  group cannot disagree. Those checks are registered after the artifact build
  because `--jobs=1` follows registration order, and the focused photo-only
  group orders its own list the same way -- it runs instead of the full suite on
  a photo-only Pull Request, not beside it. A site root is resolved through
  `resolveSiteRoot` in `scripts/serve-site.mjs`, which refuses one that is not a
  directory. Each check still falls back
  to the repository root when `SITE_ROOT` is unset, which keeps a standalone run
  convenient while editing a page.
- **Rationale:** The repository is a superset of the site. A runtime file absent
  from `publishedSiteEntries` still exists in the working tree, so a check served
  from the root loaded it and passed while production answered 404 for the same
  request. The allowlist exists to prevent exactly that mistake, and rendering
  the site was the one check that could not catch it. Partial coverage existed —
  `tests/preview-artifact-safety.mjs` compares two hardcoded runtime lists
  against the allowlist — but nothing proved the published set complete for a
  page nobody had thought to list.
- **Consequences:** `tests/published-site-browser-root.mjs` derives the
  site-serving set from the sources rather than trusting the declaration, so a
  new browser check that serves the repository root fails a check rather than
  passing quietly, and it proves the chain by running a real registered browser
  check against an artifact with one listed entry withheld: it must fail there
  and pass against the complete copy. Four gallery checks moved in the registry
  to sit after the build. Expectations inside a check that are read from a site
  file — the data CSVs, the brand image, the gallery manifests — are read from
  the served root too, so an assertion compares the served page against the
  served data rather than against the repository's copy of it. A browser check
  now depends on the artifact build having run, which it did already: the
  artifact phase was ordered ahead of the browser lane in Stage 3 for this.
  Refusing at the point the root is resolved rather than at the first read
  matters because these checks read site files before they serve anything: two
  of them aborted on a bare `ENOENT` for `utils.js` and
  `gallery-data/hidden-athlete-ids.json` until the guard was shared.
