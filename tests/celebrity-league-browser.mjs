import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStaticServer, resolveSiteRoot } from '../scripts/serve-site.mjs';
import { launchChromium } from '../scripts/browser-runtime.mjs';
import league from '../celebrity-league-contract.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const siteRoot = await resolveSiteRoot(root);
const manifestPath = 'data/export_manifest.csv';
const bundleId = '20261204T120000000Z-1234ABCD';
const columns = league.celebrityLeagueHeaders;
const exportHeader = 'ExportBundleID,ExportedAtUTC,SchemaVersion,Scope,RelativePath,DataRowCount';
const tableHeaders = ['Rank', 'Participant', 'Race Year', 'Time Class', 'SexAgeEvent', 'Time',
    'Age Graded Score', 'Age Graded Category', 'Result link'];
const raceA = ['celeb-example-a', 'Example <A>', 'Actor', 'British / Australian', '5 km', 'River parkrun',
    '2025-06-01', '0:19:40.31', '76.20%', 'https://example.org/finish/a', 'Timed parkrun',
    '2025', 'Official', 'F40|5 km', 'Regional Class', bundleId];
const raceB = ['celeb-example-b', 'Example B', 'Musician', 'Canadian', 'Marathon', 'City Marathon',
    '2025-09-28', '3:11:00', '73.20%', 'https://example.org/finish/b', '',
    '2025', 'Sourced', 'M49|Marathon', 'Local Competitive', bundleId];
const raceC = [...raceA];
raceC.splice(4, 5, 'Marathon', 'City Marathon', '2025-09-28', '3:22:00', '70.00%');
raceC[13] = 'F40|Marathon';
raceC[14] = 'Local Competitive';
const csvRows = [columns, ['Overall', '1', ...raceA], ['Overall', '2', ...raceB],
    ['5 km', '1', ...raceA], ['Marathon', '1', ...raceB], ['Marathon', '2', ...raceC]];
const csv = csvRows.map(fields => fields.join(',')).join('\n');
const manifestEntry = [bundleId, '2026-12-04T12:00:00.000Z', '1.0', 'shared',
    league.celebrityLeaguePath, csvRows.length - 1].join(',');
const comparisonHeader = [...tableHeaders.slice(0, -1), 'Athlete ID', 'ExportBundleID'].join(',');

function comparisonFixtures(mode) {
    const name = mode === 'family' ? 'Family runner' : 'Everyone runner';
    const id = mode + '-runner';
    const manifest = [exportHeader, manifestEntry];
    const exports = new Map();
    const cases = [
        ['overall', ['1', name, '2026', 'Official', 'M44|10 km', '00:39:12', '75.1%', 'Regional Class', id, bundleId]],
        ['5km', ['1', name, '2025', 'Unofficial', 'M43|5 km', '00:20:00', '76.2%', 'Regional Class', id, bundleId]],
        ['marathon', ['', 'No eligible results', '', '', '', '', '', '', '', bundleId]]
    ];
    for (const [slug, row] of cases) {
        const path = `data/${mode}/${slug}-alltime-all-${mode}.csv`;
        manifest.push([bundleId, '2026-12-04T12:00:00.000Z', '1.0', mode, path, 1].join(','));
        exports.set(path, [comparisonHeader, row.join(',')].join('\n'));
    }
    const placements = [league.comparisonPlacementsHeaders,
        [mode, 'Overall', id, 1, bundleId], [mode, '5 km', id, 1, bundleId]];
    manifest.push([bundleId, '2026-12-04T12:00:00.000Z', '1.0', 'shared',
        league.comparisonPlacementsPath, placements.length - 1].join(','));
    exports.set(league.comparisonPlacementsPath, placements.map(fields => fields.join(',')).join('\n'));
    return { manifest: manifest.join('\n'), exports, name, id };
}
assert.throws(() => league.readCelebrityLeague(csvRows, 'another-bundle', csvRows.length - 1));
assert.throws(() => league.readCelebrityLeague(csvRows, bundleId, csvRows.length));
assert.throws(() => league.readCelebrityLeague(
    csvRows.map((row, index) => index === 1 ? row.map(cell => cell.replace(/^https:/, 'javascript:')) : row),
    bundleId, csvRows.length - 1));
for (const [column, value] of [['RaceYear', '2024'], ['TimeClass', ''], ['SexAgeEvent', 'F40|10 km'], ['AgeGradedCategory', '']]) {
    const malformed = csvRows.map(row => [...row]);
    malformed[1][columns.indexOf(column)] = value;
    assert.throws(() => league.readCelebrityLeague(malformed, bundleId, csvRows.length - 1));
}

const server = await createStaticServer({ root: siteRoot, port: 0, silent: true });
let browser;
try {
    browser = await launchChromium();
    const screenshots = path.join(root, 'test-artifacts', 'screenshots');
    await fs.mkdir(screenshots, { recursive: true });
    const actualLeague = await fs.readFile(path.join(siteRoot, league.celebrityLeaguePath), 'utf8')
        .then(() => true).catch(error => {
            if (error.code === 'ENOENT') return false;
            throw error;
        });
    for (const mode of ['family', 'everyone']) {
        for (const viewport of [{ name: 'desktop', width: 1440, height: 900 }, { name: 'mobile', width: 390, height: 844 }]) {
            const page = await browser.newPage({
                viewport: { width: viewport.width, height: viewport.height },
                isMobile: viewport.name === 'mobile', hasTouch: viewport.name === 'mobile'
            });
            try {
                const url = new URL('celebrity-league.html?site=' + mode, server.baseUrl).href;
                await page.route('**/*', route => route.request().url().startsWith(server.baseUrl + '/')
                    ? route.continue() : route.abort());
                await page.goto(url);
                await page.waitForSelector('#celebrity-league[data-rendered="true"]');
                const filter = page.getByLabel('Distance', { exact: true });
                const nationality = page.getByLabel('Nationality', { exact: true });
                const comparison = page.getByLabel('Compare an athlete', { exact: true });
                const comparisonRow = page.locator('#celebrity-league .celebrity-comparison-row');
                const comparisonNote = page.locator('#celebrity-comparison-status');
                const comparisonJump = page.getByRole('link', { name: 'Find comparison row' });
                if (actualLeague) {
                    assert.ok(await filter.isVisible(), await page.locator('#celebrity-league-status').innerText());
                    assert.equal(await filter.inputValue(), 'Overall');
                    assert.equal(await nationality.inputValue(), '');
                    assert.ok(await page.locator('#celebrity-league tbody tr').count() > 0);
                    assert.deepEqual(await page.locator('#celebrity-league th').allTextContents(), tableHeaders);
                    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
                    if (viewport.name === 'mobile') {
                        await page.locator('#celebrity-league').evaluate(element => element.scrollIntoView({ block: 'start' }));
                    }
                    await page.screenshot({ path: path.join(screenshots, mode + '-' + viewport.name + '-celebrity-league.png') });
                    for (const distance of await filter.locator('option').evaluateAll(options =>
                        options.slice(1).map(option => option.value))) {
                        await filter.selectOption(distance);
                        const raceKeys = await page.locator('#celebrity-league td[data-label="SexAgeEvent"]').allTextContents();
                        const keyDistance = distance === 'Half Marathon' ? 'H. Mar' : distance;
                        assert.ok(raceKeys.length && raceKeys.every(key => key.endsWith('|' + keyDistance)));
                    }
                    await filter.selectOption('Overall');
                    await nationality.selectOption({ index: 1 });
                    const selectedNationality = await nationality.inputValue();
                    const people = await page.locator('#celebrity-league .cell-participant .celebrity-details:last-child').allTextContents();
                    assert.ok(people.length && people.every(value => value.split('/').map(part => part.trim()).includes(selectedNationality)));
                    await nationality.selectOption('');
                    await comparison.selectOption({ index: 1 });
                    assert.equal(await comparisonRow.count(), 1);
                    const scores = (await page.locator('#celebrity-league td[data-label="Age Graded Score"]').allTextContents())
                        .map(score => Number.parseFloat(score));
                    assert.ok(scores.every((score, index) => index === 0 || score <= scores[index - 1]));
                    await comparisonJump.click();
                    await page.screenshot({ path: path.join(screenshots, mode + '-' + viewport.name + '-celebrity-comparison.png') });
                } else {
                    assert.match(await page.locator('#celebrity-league-status').innerText(), /No (eligible celebrity results|celebrity league results)/);
                    assert.equal(await comparison.isVisible(), false);
                }

                const fixture = comparisonFixtures(mode);
                await page.route('**/' + manifestPath, route => route.fulfill({ contentType: 'text/csv', body: fixture.manifest }));
                await page.route('**/' + league.celebrityLeaguePath, route => route.fulfill({ contentType: 'text/csv', body: csv }));
                for (const [file, body] of fixture.exports) {
                    await page.route('**/' + file, route => route.fulfill({ contentType: 'text/csv', body }));
                }
                await page.goto(url);
                await page.waitForSelector('#celebrity-league[data-rendered="true"]');
                assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'), 'noindex, follow');
                assert.equal(await page.getByRole('navigation').getByRole('link', { name: 'Celebrity League' }).getAttribute('aria-current'), 'page');
                assert.ok(new URL(await page.getByRole('navigation').getByRole('link', { name: 'Records' })
                    .getAttribute('href'), url).searchParams.get('site') === mode);

                assert.equal(await filter.inputValue(), 'Overall');
                assert.equal(await nationality.inputValue(), '');
                assert.deepEqual(await nationality.locator('option').allTextContents(), ['All nationalities', 'Australian', 'British', 'Canadian']);
                assert.deepEqual(await page.locator('#celebrity-league th').allTextContents(), tableHeaders);
                assert.deepEqual(await page.locator('#celebrity-league tbody strong').allTextContents(), ['Example <A>', 'Example B']);
                assert.deepEqual(await filter.locator('option').allTextContents(), ['All distances', '5 km', 'Marathon']);
                assert.equal(await page.getByRole('link', { name: 'Official result for Example <A>', exact: true }).getAttribute('href'), raceA[9]);
                assert.equal(await page.getByRole('link', { name: 'Published source for Example B', exact: true }).getAttribute('href'), raceB[9]);
                const firstRow = page.locator('#celebrity-league tbody tr').first();
                assert.equal(await firstRow.locator('[data-label="Race Year"]').textContent(), '2025');
                assert.equal(await firstRow.locator('[data-label="Time Class"]').textContent(), 'Official');
                assert.equal(await firstRow.locator('[data-label="SexAgeEvent"]').textContent(), 'F40|5 km');
                assert.equal(await firstRow.locator('.result-time').textContent(), '00:19:40.31');
                assert.equal(await firstRow.locator('.pace-display:visible').textContent(), '3:56 /km');
                assert.equal(await firstRow.locator('[data-label="Age Graded Score"]').textContent(), '76.20%');
                assert.equal(await firstRow.locator('[data-label="Age Graded Category"] .regional').textContent(), 'Regional');
                assert.equal(await firstRow.locator('time').getAttribute('datetime'), '2025-06-01');
                await page.evaluate(() => window.paceDisplay.setUnit('mi', true));
                assert.equal(await firstRow.locator('.pace-display:visible').textContent(), '6:20 /mi');
                await filter.selectOption('5 km');
                assert.deepEqual(await page.locator('#celebrity-league tbody strong').allTextContents(), ['Example <A>']);
                assert.match(await page.locator('#celebrity-league .celebrity-details').last().innerText(), /Timed parkrun/);
                await filter.selectOption('Marathon');
                assert.deepEqual(await page.locator('#celebrity-league tbody strong').allTextContents(), ['Example B', 'Example <A>']);
                assert.equal(await page.locator('#celebrity-league .cell-rank .medal').first().getAttribute('aria-label'), 'Rank 1');
                assert.match(await firstRow.locator('.pace-display:visible').textContent(), /\/mi$/);
                await nationality.selectOption('Australian');
                assert.deepEqual(await page.locator('#celebrity-league tbody strong').allTextContents(), ['Example <A>']);
                assert.equal(await firstRow.locator('.medal').getAttribute('aria-label'), 'Rank 2');
                await nationality.selectOption('British');
                assert.deepEqual(await page.locator('#celebrity-league tbody strong').allTextContents(), ['Example <A>']);
                await nationality.selectOption('Canadian');
                await filter.selectOption('5 km');
                assert.equal(await page.locator('#celebrity-league tbody tr').count(), 0);
                assert.match(await page.locator('#celebrity-league-status').innerText(), /No celebrity results match/);
                assert.equal(await nationality.inputValue(), 'Canadian');
                await nationality.selectOption('');
                assert.deepEqual(await page.locator('#celebrity-league tbody strong').allTextContents(), ['Example <A>']);
                assert.deepEqual(await comparison.locator('option').allTextContents(), ['No athlete selected', fixture.name]);
                await filter.selectOption('Overall');
                await comparison.selectOption(fixture.id);
                assert.deepEqual(await page.locator('#celebrity-league tbody strong').allTextContents(),
                    ['Example <A>', fixture.name, 'Example B']);
                assert.equal(await comparisonRow.locator('.cell-rank').textContent(), '—');
                assert.equal(await comparisonRow.locator('.celebrity-comparison-label').innerText(), 'Comparison athlete');
                assert.equal(await comparisonRow.evaluate(row => getComputedStyle(row).backgroundColor), 'rgb(255, 240, 168)');
                assert.equal(await comparisonJump.getAttribute('href'), '#celebrity-comparison-row');
                await nationality.selectOption('Canadian');
                assert.deepEqual(await page.locator('#celebrity-league tbody strong').allTextContents(), [fixture.name, 'Example B']);
                await nationality.selectOption('');
                assert.equal(await comparisonRow.locator('[data-label="Age Graded Score"]').textContent(), '75.1%');
                assert.equal(await comparisonRow.locator('[data-label="SexAgeEvent"]').textContent(), 'M44|10 km');
                const profileLink = new URL(await comparisonRow.getByRole('link', { name: 'Athlete results' }).getAttribute('href'), url);
                assert.equal(profileLink.searchParams.get('id'), fixture.id);
                assert.equal(profileLink.searchParams.get('site'), mode);
                await filter.selectOption('5 km');
                assert.equal(await comparison.inputValue(), fixture.id);
                assert.deepEqual(await page.locator('#celebrity-league tbody strong').allTextContents(), ['Example <A>', fixture.name]);
                assert.equal(await comparisonRow.locator('[data-label="Age Graded Score"]').textContent(), '76.2%');
                assert.equal(await comparisonRow.locator('[data-label="SexAgeEvent"]').textContent(), 'M43|5 km');
                assert.equal(await comparisonRow.locator('[data-label="Time Class"]').textContent(), 'Unofficial');
                await nationality.selectOption('Canadian');
                assert.equal(await page.locator('#celebrity-league tbody tr').count(), 1);
                assert.equal(await comparisonRow.count(), 1);
                await nationality.selectOption('');
                await filter.selectOption('Marathon');
                assert.equal(await comparisonRow.count(), 0);
                assert.match(await comparisonNote.innerText(), /has no result for this distance/);
                assert.equal(await page.locator('#celebrity-league tbody tr').count(), 2);
                await filter.selectOption('5 km');
                assert.equal(await comparisonRow.count(), 1);
                await comparison.selectOption('');
                assert.equal(await comparisonRow.count(), 0);
                assert.equal(await comparisonJump.isVisible(), false);
                assert.equal(await comparisonNote.textContent(), '');
                assert.equal(await page.evaluate(() => document.documentElement.clientWidth), viewport.width);
                assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
                if (!actualLeague) {
                    await page.screenshot({ path: path.join(screenshots, mode + '-' + viewport.name + '-celebrity-league-fixture.png') });
                }

                if (viewport.name === 'desktop') {
                    const stalePath = [...fixture.exports.keys()].find(file => file.includes('/5km-'));
                    const staleCsv = fixture.exports.get(stalePath).replace(bundleId, 'another-bundle');
                    await page.route('**/' + stalePath, route => route.fulfill({ contentType: 'text/csv', body: staleCsv }));
                    await page.goto(url);
                    await page.waitForSelector('#celebrity-league[data-rendered="true"]');
                    await comparison.selectOption(fixture.id);
                    assert.equal(await comparisonRow.count(), 1);
                    await filter.selectOption('5 km');
                    assert.equal(await comparisonRow.count(), 0);
                    assert.match(await comparisonNote.innerText(), /comparison is unavailable/);
                    assert.equal(await page.locator('#celebrity-league tbody tr').count(), 1);
                }

                await page.route('**/' + league.celebrityLeaguePath, route =>
                    route.fulfill({ contentType: 'text/csv', body: csv.replaceAll(bundleId, 'another-bundle') }));
                await page.goto(url);
                await page.waitForSelector('#celebrity-league[data-rendered="true"]');
                assert.equal(await page.locator('#celebrity-league tbody tr').count(), 0);
                assert.match(await page.locator('#celebrity-league-status').innerText(), /results are unavailable/);
            } finally {
                await page.close();
            }
        }
    }
} finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.server.close(resolve));
}
console.log('Celebrity League shows standard columns, filters and highlighted athlete comparisons in exported age-grade order on desktop and mobile.');
