const {
    celebrityLeagueOverall, celebrityLeaguePath, readCelebrityLeague,
    comparisonPlacementsPath, comparisonSlugs, readComparisonPlacements
} = window.celebrityLeagueContract;

const container = document.querySelector('#celebrity-league');
const status = document.querySelector('#celebrity-league-status');
const results = document.querySelector('#celebrity-league-rows');
const filters = document.querySelector('#celebrity-league-filters');
const distanceFilter = document.querySelector('#celebrity-distance');
const nationalityFilter = document.querySelector('#celebrity-nationality');
const comparisonControl = document.querySelector('#celebrity-comparison-filter');
const comparisonFilter = document.querySelector('#celebrity-comparison');
const comparisonStatus = document.querySelector('#celebrity-comparison-status');
const comparisonJump = document.querySelector('#celebrity-comparison-jump');
const comparisonFields = ['Rank', 'Participant', 'Race Year', 'Time Class', 'SexAgeEvent', 'Time',
    'Age Graded Score', 'Age Graded Category', 'Athlete ID', 'ExportBundleID'];

const columns = [
    ['Rank', row => row.AthleteId ? '—' : renderLeaderboardRank(row.Rank), 'cell-rank'],
    ['Participant', renderParticipant, 'cell-participant'],
    ['Race Year', row => escapeHTML(row.RaceYear)],
    ['Time Class', row => escapeHTML(row.TimeClass)],
    ['SexAgeEvent', row => escapeHTML(row.SexAgeEvent)],
    ['Time', row => window.paceDisplay.renderTimeWithPace(row.FinishTime.replace(/^\d:/, '0$&'), row.Distance)],
    ['Age Graded Score', row => escapeHTML(row.AgeGrade), 'celebrity-grade'],
    ['Age Graded Category', row => renderAgeGradedCategory(row.AgeGradedCategory) ?? escapeHTML(row.AgeGradedCategory)],
    ['Result link', renderResultLink]
];

function renderParticipant(row) {
    const name = row.Participant ?? row.Celebrity;
    const details = row.AthleteId ? '<span class="celebrity-comparison-label">Comparison athlete</span>'
        : escapeHTML(row.KnownFor);
    return `<strong>${escapeHTML(name)}</strong>
        <span class="celebrity-details">${details}</span>
        ${row.Nationality ? `<span class="celebrity-details">${escapeHTML(row.Nationality)}</span>` : ''}`;
}

function renderResultLink(row) {
    if (row.AthleteId) return athleteLink(row.AthleteId, 'Athlete results');

    const label = row.TimeClass === 'Official' ? 'Official result' : 'Published source';
    return `<div>
        <a href="${escapeHTML(row.ResultURL)}" rel="external" aria-label="${label} for ${escapeHTML(row.Celebrity)}">${label}</a>
        <span class="celebrity-details">${escapeHTML(row.Event)}</span>
        <span class="celebrity-details"><time datetime="${escapeHTML(row.RaceDate)}">${escapeHTML(window.dateDisplay.format(row.RaceDate))}</time></span>
        ${row.CourseType ? `<span class="celebrity-details">${escapeHTML(row.CourseType)}</span>` : ''}
    </div>`;
}

function nationalitiesFor(row) {
    return row.Nationality.split('/').map(value => value.trim()).filter(Boolean);
}

function comparisonFor(leagues, distance) {
    const id = comparisonFilter.value;
    comparisonStatus.textContent = '';
    if (!id) return null;

    const name = comparisonFilter.selectedOptions[0].textContent;
    const standings = leagues.get(distance);
    const row = standings?.get(id);
    if (row) return row;

    comparisonStatus.textContent = standings ? `${name} has no result for this distance.`
        : 'Athlete comparison is unavailable for this distance.';
    return null;
}

function renderRow(row) {
    const attributes = row.AthleteId ? ' id="celebrity-comparison-row" class="celebrity-comparison-row" tabindex="-1"'
        : ` data-rank="${escapeHTML(row.Rank)}"`;
    return `<tr${attributes}>${columns.map(([label, content, className = '']) =>
        `<td class="${className}" data-label="${label}">${content(row)}</td>`
    ).join('')}</tr>`;
}

function renderLeague(leagues, comparisonLeagues) {
    const leagueRows = leagues.get(distanceFilter.value);
    const nationality = nationalityFilter.value;
    const matchesNationality = row => !nationality || nationalitiesFor(row).includes(nationality);
    const rows = leagueRows.filter(matchesNationality);
    const comparison = comparisonFor(comparisonLeagues, distanceFilter.value);
    comparisonJump.hidden = !comparison;
    const peopleLabel = rows.length === 1 ? 'celebrity' : 'celebrities';
    status.textContent = rows.length ? `${rows.length} ${peopleLabel} ${nationality ? 'shown' : 'ranked'}`
        : 'No celebrity results match these filters.';
    if (!rows.length && !comparison) {
        results.replaceChildren();
        return;
    }

    const distanceLabel = distanceFilter.selectedOptions[0].textContent;
    const tableLabel = `${distanceLabel} celebrity standings${nationality ? ` (${nationality})` : ''}`;
    const before = comparison ? leagueRows.slice(0, comparison.InsertAfter).filter(matchesNationality).length : 0;
    const displayed = comparison ? [...rows.slice(0, before), comparison, ...rows.slice(before)] : rows;
    results.innerHTML = `
        <table aria-label="${escapeHTML(tableLabel)}">
            <thead><tr>${columns.map(([label]) => `<th scope="col">${label}</th>`).join('')}</tr></thead>
            <tbody>${displayed.map(renderRow).join('')}</tbody>
        </table>`;
}

async function readComparisonLeague(site, distance, manifest, bundleId, placements) {
    const path = `data/${site}/${comparisonSlugs.get(distance)}-alltime-all-${site}.csv`;
    const entries = manifest.filter(row => row.RelativePath === path);
    const entry = entries[0];
    if (entries.length !== 1 || entry.Scope !== site || entry.SchemaVersion !== '1.0' ||
        entry.ExportBundleID !== bundleId || !/^\d+$/.test(entry.DataRowCount)) {
        throw new Error('Invalid comparison manifest entry.');
    }

    const csv = await fetchCSV(path);
    const header = csv[0];
    if (csv.length !== Number(entry.DataRowCount) + 1 || header?.length !== comparisonFields.length ||
        !comparisonFields.every(field => header.includes(field)) || csv.slice(1).some(fields => fields.length !== header.length)) {
        throw new Error('Invalid comparison league schema.');
    }

    const standings = new Map();
    for (const row of csvRowsToObjects(csv)) {
        if (row.ExportBundleID !== bundleId) throw new Error('Stale athlete comparison.');
        const id = row['Athlete ID'];
        if (!id) continue; // Vacant league row.
        if (standings.has(id) || !placements.has(id)) throw new Error('Missing or duplicate athlete comparison.');
        standings.set(id, {
            AthleteId: id,
            InsertAfter: placements.get(id),
            Participant: row.Participant,
            RaceYear: row['Race Year'],
            TimeClass: row['Time Class'],
            SexAgeEvent: row.SexAgeEvent,
            Distance: row.SexAgeEvent.split('|').at(-1),
            FinishTime: row.Time,
            AgeGrade: row['Age Graded Score'],
            AgeGradedCategory: row['Age Graded Category']
        });
    }
    if (standings.size !== placements.size) throw new Error('Unmatched athlete comparison placement.');
    return standings;
}

async function loadComparisonLeagues(manifest, bundleId, celebrityLeagues, comparisonLeagues) {
    const site = window.siteNavigation.selectedSite();
    const entries = manifest.filter(row => row.RelativePath === comparisonPlacementsPath);
    const entry = entries[0];
    if (entries.length !== 1 || entry.Scope !== 'shared' || entry.SchemaVersion !== '1.0' ||
        entry.ExportBundleID !== bundleId || !/^\d+$/.test(entry.DataRowCount)) return;
    let placements;
    try {
        placements = readComparisonPlacements(await fetchCSV(comparisonPlacementsPath), bundleId,
            Number(entry.DataRowCount), celebrityLeagues).get(site);
    } catch {
        return;
    }
    const distances = [...celebrityLeagues.keys()].filter(distance => comparisonSlugs.has(distance));
    await Promise.allSettled(distances.map(async distance => {
        const positions = placements.get(distance) ?? new Map();
        comparisonLeagues.set(distance, await readComparisonLeague(site, distance, manifest, bundleId, positions));
    }));
    const athletes = [...(comparisonLeagues.get(celebrityLeagueOverall)?.values() ?? [])];
    athletes.sort((a, b) => a.Participant.localeCompare(b.Participant, 'en'));
    for (const athlete of athletes) {
        comparisonFilter.add(new Option(athlete.Participant, athlete.AthleteId));
    }
    comparisonControl.hidden = !athletes.length;
}

async function loadCelebrityLeague() {
    try {
        const manifest = csvRowsToObjects(await fetchCSV('data/export_manifest.csv'));
        const entries = manifest.filter(row => row.RelativePath === celebrityLeaguePath);
        if (entries.length === 0) {
            status.textContent = 'No celebrity league results have been exported yet.';
            return;
        }
        const entry = entries[0];
        if (entries.length !== 1 || entry.Scope !== 'shared' || entry.SchemaVersion !== '1.0' ||
            !/^\d{8}T\d{9}Z-[A-F0-9]{8}$/.test(entry.ExportBundleID) || !/^\d+$/.test(entry.DataRowCount)) {
            throw new Error('Invalid celebrity league manifest entry.');
        }
        const groups = readCelebrityLeague(await fetchCSV(celebrityLeaguePath), entry.ExportBundleID, Number(entry.DataRowCount));
        const overall = groups.get(celebrityLeagueOverall);
        if (!overall.length) {
            status.textContent = 'No eligible celebrity results have been exported yet.';
            return;
        }
        for (const distance of groups.keys()) {
            if (distance !== celebrityLeagueOverall) distanceFilter.add(new Option(distance, distance));
        }
        const nationalities = new Set(overall.flatMap(nationalitiesFor));
        for (const nationality of [...nationalities].sort((a, b) => a.localeCompare(b, 'en'))) {
            nationalityFilter.add(new Option(nationality, nationality));
        }
        const comparisonLeagues = new Map();
        filters.hidden = false;
        filters.addEventListener('change', () => renderLeague(groups, comparisonLeagues));
        renderLeague(groups, comparisonLeagues);
        await loadComparisonLeagues(manifest, entry.ExportBundleID, groups, comparisonLeagues);
    } catch {
        status.textContent = 'Celebrity league results are unavailable.';
    } finally {
        container.dataset.rendered = 'true';
    }
}

loadCelebrityLeague();
