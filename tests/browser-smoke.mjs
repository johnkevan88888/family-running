import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStaticServer, resolveSiteRoot } from '../scripts/serve-site.mjs';
import { launchChromium, waitForLoadedImage } from '../scripts/browser-runtime.mjs';
import podiumFraming from '../gallery-podium-framing.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// The document root the pages are served from. The suite sets SITE_ROOT to the
// published artifact, so CI renders exactly what GitHub Pages deploys: a
// runtime file absent from `publishedSiteEntries` is absent here too and the
// check fails, where serving the repository root would have loaded it from the
// working tree and passed. Every expectation read from a site file -- the data
// CSVs, the brand image, the framing document, the gallery manifests -- is read
// from this root as well, so the assertions compare the served page against the
// served data rather than against the repository's copy of it.
// `repoRoot` stays for what belongs to the repository: screenshots.
const siteRoot = await resolveSiteRoot(repoRoot);
const artifactsDir = path.join(repoRoot, 'test-artifacts', 'screenshots');
const modes = ['family', 'everyone'];

// Chart.js resizes from a `ResizeObserver` callback and animates points on a
// timer, so both are delivered by the scheduler rather than on a deadline we
// control. A 5000 ms budget was exceeded twice in one full-suite run on a
// loaded machine: the canvas was still at the PREVIOUS viewport's size, with
// its container already correctly reflowed, so nothing was wrong except that
// the callback had not arrived yet. These waits poll, so a healthy machine
// still returns in about a frame and this larger budget costs it nothing; it
// only changes how long a busy machine is given before the run is called a
// failure.
const chartSettleTimeoutMs = 30000;
// How long the fitted size must hold. The old check sampled once, 250 ms after
// the fit, which cannot tell "settled" from "between two resize notifications".
const chartStableHoldMs = 250;
const newsExportHeaders = [
    'SortOrder',
    'SourceRow',
    'AthleteID',
    'AthleteName',
    'ResultDate',
    'Distance',
    'Time',
    'AgeGrade',
    'AgeGradeExact',
    'Event',
    'TimeClass',
    'MilestoneType',
    'PreviousBestTime',
    'TimeImprovementSeconds',
    'TimeImprovement',
    'PreviousBestAgeGrade',
    'PreviousBestAgeGradeExact',
    'AgeGradeImprovementExact',
    'AgeGradeImprovement',
    'CurrentDistanceRankBefore',
    'CurrentDistanceRankAfter',
    'CurrentDistanceRankedAthleteCountAfter',
    'CurrentDistancePlacesGained',
    'CurrentDistanceMedalEntry',
    'CurrentDistanceMedalBefore',
    'CurrentDistanceMedalAfter',
    'CurrentDistanceDisplacedAthleteID',
    'CurrentDistanceDisplacedAthleteName',
    'CurrentDistanceDisplacedMedalBefore',
    'CurrentDistanceDisplacedMedalAfter',
    'CurrentOverallRankBefore',
    'CurrentOverallRankAfter',
    'CurrentOverallRankedAthleteCountAfter',
    'CurrentOverallPlacesGained',
    'CurrentOverallMedalEntry',
    'CurrentOverallMedalBefore',
    'CurrentOverallMedalAfter',
    'CurrentOverallDisplacedAthleteID',
    'CurrentOverallDisplacedAthleteName',
    'CurrentOverallDisplacedMedalBefore',
    'CurrentOverallDisplacedMedalAfter',
    'AllTimeDistanceRankBefore',
    'AllTimeDistanceRankAfter',
    'AllTimeDistanceRankedAthleteCountAfter',
    'AllTimeDistancePlacesGained',
    'AllTimeDistanceMedalEntry',
    'AllTimeDistanceMedalBefore',
    'AllTimeDistanceMedalAfter',
    'AllTimeDistanceDisplacedAthleteID',
    'AllTimeDistanceDisplacedAthleteName',
    'AllTimeDistanceDisplacedMedalBefore',
    'AllTimeDistanceDisplacedMedalAfter',
    'AllTimeOverallRankBefore',
    'AllTimeOverallRankAfter',
    'AllTimeOverallRankedAthleteCountAfter',
    'AllTimeOverallPlacesGained',
    'AllTimeOverallMedalEntry',
    'AllTimeOverallMedalBefore',
    'AllTimeOverallMedalAfter',
    'AllTimeOverallDisplacedAthleteID',
    'AllTimeOverallDisplacedAthleteName',
    'AllTimeOverallDisplacedMedalBefore',
    'AllTimeOverallDisplacedMedalAfter',
    'ExportBundleID'
];
// `isMobile` makes Chromium honour the page's meta viewport tag. Without it a
// 390px context lays out at 390px regardless, so mobile assertions and
// screenshots would not reflect a real phone. A page missing the tag lays out at
// the ~980px fallback width instead, which `assertResponsiveViewport` checks for
// directly -- it does not overflow, so the overflow check alone would miss it.
const viewports = [
    {
        name: 'desktop',
        contextOptions: { viewport: { width: 1440, height: 900 } }
    },
    {
        name: 'mobile',
        contextOptions: {
            viewport: { width: 390, height: 844 },
            deviceScaleFactor: 3,
            isMobile: true,
            hasTouch: true
        }
    }
];
const updateScreenshots = process.argv.includes('--update-screenshots');
const newsBatchSize = 12;

await fs.mkdir(artifactsDir, { recursive: true });

const preview = await createStaticServer({ root: siteRoot, port: Number(process.env.PORT || 0), silent: true });
const failures = [];
// A wait that expires is not automatically a fault, but it must never be
// invisible: an unsettled page makes every later assertion unreliable, and a
// silent expiry is how a suspended machine presented itself as a layout bug.
const warnings = [];
let browser;

try {
    browser = await launchChromium();

    for (const mode of modes) {
        for (const viewport of viewports) {
            await runModeViewportTest(browser, mode, viewport);
        }
    }

    await runProgressionYearEndTests(browser);
    await runNewsPageTests(browser);
    await runNewsIntermediateLayoutTests(browser);
    await runNewsEmptyAndUnavailableTests(browser);
    await runNewsInvalidSiteFallbackTest(browser);
    await runCrownHistoryEdgeCaseTests(browser);
    await runAbsoluteRecordsEdgeCaseTests(browser);
    await runHostileExportedValueTests(browser);
    await runHostileCardTypeTests(browser);
    await runCsvParsingContractTests(browser);
    await runRecentResultsWindowTests(browser);
    await runBrandMetadataTests(browser);
    await runMobileLeaderboardCardTests(browser);
    await runDocumentTitleTests(browser);
    await runGalleryEdgeCaseTests(browser);
    await runCalculatorComparisonUnavailableEdgeCaseTests(browser);
    await runCalculatorComparisonEdgeCaseTests(browser);
    await runAgeGradeCalculatorContractEdgeCaseTests(browser);
} finally {
    if (browser) {
        await browser.close();
    }

    await preview.close();
}

// Printed whether the run passes or fails, and deduplicated with counts
// because one unsettled condition can be reached from many call sites. A run
// that passes with warnings is still a run worth looking at.
if (warnings.length) {
    const grouped = new Map();

    for (const warning of warnings) {
        grouped.set(warning, (grouped.get(warning) || 0) + 1);
    }
    console.warn(`Browser smoke tests completed with ${warnings.length} expired wait(s):`);
    for (const [warning, occurrences] of grouped) {
        console.warn(`- x${occurrences} ${warning}`);
    }
}

if (failures.length) {
    console.error('Browser smoke tests failed:');
    for (const failure of failures) {
        console.error(`- ${failure}`);
    }
    process.exit(1);
}

console.log(`Browser smoke tests passed. Screenshots saved in ${path.relative(repoRoot, artifactsDir)}.`);

async function runModeViewportTest(browserInstance, mode, viewport) {
    const context = await browserInstance.newContext(viewport.contextOptions);
    const page = await context.newPage();
    const sameOriginFailures = [];
    const consoleErrors = [];
    const pageErrors = [];
    const requestedPaths = [];

    page.setDefaultTimeout(10000);
    page.setDefaultNavigationTimeout(10000);

    await context.route('**/*', route => {
        const url = route.request().url();

        if (isSameOrigin(url) || url === 'about:blank') {
            route.continue();
        } else {
            route.abort();
        }
    });

    page.on('console', message => {
        const locationUrl = message.location().url;

        if (message.type() === 'error' && (!locationUrl || isSameOrigin(locationUrl))) {
            consoleErrors.push(message.text());
        }
    });

    page.on('pageerror', error => {
        pageErrors.push(error.message);
    });

    page.on('requestfailed', request => {
        if (isSameOrigin(request.url())) {
            sameOriginFailures.push(`${request.url()} failed: ${request.failure()?.errorText || 'unknown error'}`);
        }
    });

    page.on('request', request => {
        if (isSameOrigin(request.url())) {
            requestedPaths.push(sameOriginRequestPath(request.url()));
        }
    });

    page.on('response', response => {
        if (isSameOrigin(response.url()) && response.status() >= 400) {
            sameOriginFailures.push(`${response.url()} returned HTTP ${response.status()}`);
        }
    });

    try {
        await page.goto(`${preview.baseUrl}/index.html?site=${mode}`, { waitUntil: 'domcontentloaded' });
        await waitForRenderedChampionship(page, mode);
        await waitForNetworkToSettle(page);

        const siteName = await expectedSiteName(mode);
        await expectText(page, '#site-title', siteName, `${mode} site title`);
        await assertPrimaryNavigation(page, mode, viewport, 'championships');
        await assertNoModeSwitch(page, mode, viewport, 'championships');
        await expectCountAtLeast(page, '#leaderboards table tr', 2, `${mode} landing championship leaderboard rows`);
        await assertChampionshipPodiums(page, mode, viewport);
        await assertSitePaceToggle(page, mode, viewport);
        await assertNavigationBetweenPublicPages(page, mode, viewport);
        await assertResponsiveViewport(page, viewport, `${mode}/${viewport.name} landing championships page`);
        await assertBundleMetadataHidden(page, `${mode}/${viewport.name} landing championships page`);

        await page.goto(`${preview.baseUrl}/championships.html?site=${mode}`, { waitUntil: 'domcontentloaded' });
        await waitForRenderedChampionship(page, mode);
        await waitForNetworkToSettle(page);
        await assertPrimaryNavigation(page, mode, viewport, 'championships');
        await assertNoModeSwitch(page, mode, viewport, 'championships');
        await expectCountAtLeast(page, '#leaderboards table tr', 2, `${mode} championship leaderboard rows`);
        await assertResponsiveViewport(page, viewport, `${mode}/${viewport.name} championships page`);
        await assertBundleMetadataHidden(page, `${mode}/${viewport.name} championships page`);

        await assertLeaderboardDisplayLabels(page, mode, viewport);
        await assertChampionshipPodiums(page, mode, viewport);
        await assertCollapsibleSections(page, mode, viewport);
        await assertAthleteNavigation(page, mode, viewport);
        await assertAthleteOfficialMedals(page, mode, viewport);
        await assertAgeGradeStandards(page, mode, viewport);

        await page.goto(`${preview.baseUrl}/hall-of-fame.html?site=${mode}`, { waitUntil: 'domcontentloaded' });
        await waitForRenderedHallOfFame(page, mode);
        await waitForNetworkToSettle(page);
        await assertPrimaryNavigation(page, mode, viewport, 'hall-of-fame');
        await assertNoModeSwitch(page, mode, viewport, 'hall-of-fame');
        await expectCountAtLeast(page, '#hall-of-fame .hof-card', 1, `${mode} Hall of Fame cards`);
        await assertHallOfFameDisplayLabels(page, mode, viewport);
        await assertCrownHistory(page, mode, viewport, requestedPaths);
        await assertVisiblePaceUnit(page.locator('#hall-of-fame'), 'km', `${mode}/${viewport.name} Hall of Fame paces`);
        await assertVacantStatesRender(page, mode, viewport);
        await assertResponsiveViewport(page, viewport, `${mode}/${viewport.name} Hall of Fame page`);
        await assertBundleMetadataHidden(page, `${mode}/${viewport.name} Hall of Fame page`);

        const recordsRequestStart = requestedPaths.length;
        await page.goto(`${preview.baseUrl}/records.html?site=${mode}`, { waitUntil: 'domcontentloaded' });
        await waitForRenderedRecords(page, mode);
        await waitForNetworkToSettle(page);
        await assertPrimaryNavigation(page, mode, viewport, 'records');
        await assertNoModeSwitch(page, mode, viewport, 'records');
        await assertAbsoluteRecordsPage(page, mode, viewport, requestedPaths.slice(recordsRequestStart));
        await assertResponsiveViewport(page, viewport, `${mode}/${viewport.name} records page`);
        await assertBundleMetadataHidden(page, `${mode}/${viewport.name} records page`);

        const galleryRequestStart = requestedPaths.length;
        await page.goto(`${preview.baseUrl}/gallery.html?site=${mode}`, { waitUntil: 'domcontentloaded' });
        await waitForRenderedGallery(page, mode);
        await waitForNetworkToSettle(page);
        await assertPrimaryNavigation(page, mode, viewport, 'gallery');
        await assertNoModeSwitch(page, mode, viewport, 'gallery');
        await assertGalleryPage(page, mode, viewport, requestedPaths.slice(galleryRequestStart));
        await assertResponsiveViewport(page, viewport, `${mode}/${viewport.name} gallery page`);
        await assertBundleMetadataHidden(page, `${mode}/${viewport.name} gallery page`);

        const headToHeadRequestStart = requestedPaths.length;
        await page.goto(`${preview.baseUrl}/calculator.html?site=${mode}`, { waitUntil: 'domcontentloaded' });
        await waitForRenderedCalculator(page, mode);
        await waitForNetworkToSettle(page);
        await assertPrimaryNavigation(page, mode, viewport, 'head-to-head');
        await assertNoModeSwitch(page, mode, viewport, 'head-to-head');
        await assertCalculatorPage(page, mode, viewport, requestedPaths.slice(headToHeadRequestStart));
        await assertResponsiveViewport(page, viewport, `${mode}/${viewport.name} head-to-head page`);
        await assertBundleMetadataHidden(page, `${mode}/${viewport.name} head-to-head page`);

        const ageGradeCalculatorRequestStart = requestedPaths.length;
        await page.goto(`${preview.baseUrl}/age-grade-calculator.html?site=${mode}`, { waitUntil: 'domcontentloaded' });
        await waitForRenderedAgeGradeCalculator(page, mode);
        await waitForNetworkToSettle(page);
        await assertPrimaryNavigation(page, mode, viewport, 'calculator');
        await assertNoModeSwitch(page, mode, viewport, 'calculator');
        await assertAgeGradeCalculatorPage(
            page,
            mode,
            viewport,
            requestedPaths.slice(ageGradeCalculatorRequestStart)
        );
        await assertResponsiveViewport(page, viewport, `${mode}/${viewport.name} age-grade calculator page`);
        await assertBundleMetadataHidden(page, `${mode}/${viewport.name} age-grade calculator page`);

        const overviewRequestStart = requestedPaths.length;
        await page.goto(`${preview.baseUrl}/overview.html?site=${mode}`, { waitUntil: 'domcontentloaded' });
        await waitForRenderedOverview(page, mode);
        await waitForNetworkToSettle(page);
        await assertPrimaryNavigation(page, mode, viewport, 'overview');
        await assertNoModeSwitch(page, mode, viewport, 'overview');
        await assertOverviewPage(page, mode, viewport, requestedPaths.slice(overviewRequestStart));
        await assertVisiblePaceUnit(page.locator('#overview-dashboard'), 'km', `${mode}/${viewport.name} Overview paces`);
        await assertResponsiveViewport(page, viewport, `${mode}/${viewport.name} overview page`);
        await assertBundleMetadataHidden(page, `${mode}/${viewport.name} overview page`);

        const athleteLinkCount = await page.locator('a[href^="athlete.html?id="]').count();
        if ((await hasAthleteData()) && athleteLinkCount < 1) {
            failures.push(`${mode}/${viewport.name}: expected at least one athlete link.`);
        }

        await assertDirectAthleteProfile(page, mode, viewport);

        await page.setViewportSize(viewport.contextOptions.viewport);
        await capturePageScreenshot(page, mode, viewport, 'championships', waitForRenderedChampionship);
        await capturePageScreenshot(page, mode, viewport, 'hall-of-fame', waitForRenderedHallOfFame);
        await capturePageScreenshot(page, mode, viewport, 'records', waitForRenderedRecords);
        await capturePageScreenshot(page, mode, viewport, 'gallery', waitForRenderedGallery);
        await capturePageScreenshot(page, mode, viewport, 'head-to-head', waitForRenderedCalculator);
        await capturePageScreenshot(page, mode, viewport, 'calculator', waitForRenderedAgeGradeCalculator);
        await capturePageScreenshot(page, mode, viewport, 'overview', waitForRenderedOverview);

        if (updateScreenshots) {
            console.log(`Updated ${mode} ${viewport.name} screenshots`);
        }
    } catch (error) {
        failures.push(`${mode}/${viewport.name}: ${error.message}`);
    } finally {
        for (const error of consoleErrors) {
            failures.push(`${mode}/${viewport.name}: console error: ${error}`);
        }

        for (const error of pageErrors) {
            failures.push(`${mode}/${viewport.name}: JavaScript exception: ${error}`);
        }

        for (const error of sameOriginFailures) {
            failures.push(`${mode}/${viewport.name}: same-origin request failure: ${error}`);
        }

        await context.close();
    }
}

// The News export is workbook-owned. Exercise the exact public CSV contract in
// memory so every presentation state, the longer-history controls, navigation,
// responsive layout, and screenshots are deterministic without inventing a
// browser-side history calculation.
async function runNewsPageTests(browserInstance) {
    for (const mode of modes) {
        for (const viewport of viewports) {
            const label = `${mode}/${viewport.name} News`;
            const selectedFile = `data/${mode}/official_result_news.csv`;
            const otherMode = mode === 'family' ? 'everyone' : 'family';
            const otherFile = `data/${otherMode}/official_result_news.csv`;
            const fixture = newsFixture(mode);
            const context = await browserInstance.newContext(viewport.contextOptions);
            const page = await context.newPage();
            const requestedPaths = [];
            const consoleErrors = [];
            const pageErrors = [];
            const sameOriginFailures = [];

            page.setDefaultTimeout(10000);
            page.setDefaultNavigationTimeout(10000);
            page.on('request', request => {
                if (isSameOrigin(request.url())) {
                    requestedPaths.push(sameOriginRequestPath(request.url()));
                }
            });
            page.on('console', message => {
                const locationUrl = message.location().url;

                if (message.type() === 'error' && (!locationUrl || isSameOrigin(locationUrl))) {
                    consoleErrors.push(message.text());
                }
            });
            page.on('pageerror', error => pageErrors.push(error.message));
            page.on('requestfailed', request => {
                if (isSameOrigin(request.url())) {
                    sameOriginFailures.push(
                        `${request.url()} failed: ${request.failure()?.errorText || 'unknown error'}`
                    );
                }
            });
            page.on('response', response => {
                if (isSameOrigin(response.url()) && response.status() >= 400) {
                    sameOriginFailures.push(`${response.url()} returned HTTP ${response.status()}`);
                }
            });

            await page.route(`**/${selectedFile}`, route => route.fulfill({
                status: 200,
                contentType: 'text/csv; charset=utf-8',
                body: fixture.csv
            }));

            try {
                await page.goto(`${preview.baseUrl}/news.html?site=${mode}`, { waitUntil: 'domcontentloaded' });
                await waitForRenderedNews(page, mode);
                await waitForNetworkToSettle(page);

                await assertPrimaryNavigation(page, mode, viewport, 'news');
                await assertNoModeSwitch(page, mode, viewport, 'news');
                await assertResponsiveViewport(page, viewport, label);
                await assertNoHorizontalOverflow(page, label);
                await assertBundleMetadataHidden(page, label);
                await assertNewsFixtureRendered(page, mode, viewport, fixture);

                const newsRequests = requestedPaths.filter(path => path.endsWith('/official_result_news.csv'));
                if (newsRequests.length !== 1 || newsRequests[0] !== selectedFile) {
                    failures.push(
                        `${label}: requested News exports ${newsRequests.join(', ') || '(none)'}, expected only ${selectedFile}.`
                    );
                }
                if (requestedPaths.includes(otherFile)) {
                    failures.push(`${label}: requested the other mode's News export ${otherFile}.`);
                }
                if (requestedPaths.includes('data/athlete_results.csv')) {
                    failures.push(`${label}: requested athlete_results.csv as a News fallback.`);
                }

                await page.screenshot({
                    path: path.join(artifactsDir, `${mode}-news-${viewport.name}.png`),
                    fullPage: true,
                    scale: 'css'
                });

                if (updateScreenshots) {
                    console.log(`Updated ${mode} ${viewport.name} News screenshot`);
                }
            } catch (error) {
                failures.push(`${label}: ${error.message}`);
            } finally {
                for (const error of consoleErrors) {
                    failures.push(`${label}: console error: ${error}`);
                }
                for (const error of pageErrors) {
                    failures.push(`${label}: JavaScript exception: ${error}`);
                }
                for (const error of sameOriginFailures) {
                    failures.push(`${label}: same-origin request failure: ${error}`);
                }

                await context.close();
            }
        }
    }
}

async function runNewsIntermediateLayoutTests(browserInstance) {
    const contextOptions = { viewport: { width: 720, height: 900 } };

    for (const mode of modes) {
        const label = `${mode}/intermediate News flow`;
        const selectedFile = `data/${mode}/official_result_news.csv`;
        const fixture = newsFixture(mode);
        const context = await browserInstance.newContext(contextOptions);
        const page = await context.newPage();
        const consoleErrors = [];
        const pageErrors = [];

        page.setDefaultTimeout(10000);
        page.setDefaultNavigationTimeout(10000);
        page.on('console', message => {
            const locationUrl = message.location().url;

            if (message.type() === 'error' && (!locationUrl || isSameOrigin(locationUrl))) {
                consoleErrors.push(message.text());
            }
        });
        page.on('pageerror', error => pageErrors.push(error.message));
        await page.route(`**/${selectedFile}`, route => route.fulfill({
            status: 200,
            contentType: 'text/csv; charset=utf-8',
            body: fixture.csv
        }));

        try {
            await page.goto(`${preview.baseUrl}/news.html?site=${mode}`, { waitUntil: 'domcontentloaded' });
            await waitForRenderedNews(page, mode);
            await waitForNetworkToSettle(page);
            await assertNoHorizontalOverflow(page, label);
            await assertNewsMedalGeometry(page, label);

            const layouts = await page.locator('.news-timeline > .news-timeline-item .news-flow')
                .evaluateAll(flows => flows.map(flow => {
                    const rect = target => {
                        const bounds = target.getBoundingClientRect();
                        return {
                            top: bounds.top,
                            right: bounds.right,
                            bottom: bounds.bottom,
                            left: bounds.left
                        };
                    };
                    const result = flow.querySelector(':scope > .news-flow-result');
                    const improvement = flow.querySelector(':scope > .news-flow-improvement');
                    const ranks = flow.querySelector(':scope > .news-flow-ranks');
                    const arrows = [...flow.querySelectorAll(':scope > .news-flow-arrow')];

                    return {
                        flow: rect(flow),
                        result: rect(result),
                        improvement: rect(improvement),
                        ranks: rect(ranks),
                        arrows: arrows.map(rect),
                        secondArrowTransform: arrows[1]
                            ? getComputedStyle(arrows[1]).transform
                            : 'missing'
                    };
                }));

            if (layouts.length !== newsBatchSize) {
                failures.push(`${label}: rendered ${layouts.length} compact flows, expected ${newsBatchSize}.`);
            }

            for (let index = 0; index < layouts.length; index += 1) {
                const layout = layouts[index];
                const firstRowBottom = Math.max(layout.result.bottom, layout.improvement.bottom);
                const resultAndImprovementShareRow =
                    layout.result.left < layout.improvement.left &&
                    Math.max(layout.result.top, layout.improvement.top) <
                        Math.min(layout.result.bottom, layout.improvement.bottom);
                const firstArrowLeadsAcross =
                    layout.arrows.length === 2 &&
                    layout.arrows[0].left >= layout.result.right - 2 &&
                    layout.arrows[0].right <= layout.improvement.left + 2;
                const secondArrowLeadsDown =
                    layout.arrows.length === 2 &&
                    layout.arrows[1].top >= firstRowBottom - 2 &&
                    layout.arrows[1].bottom <= layout.ranks.top + 2 &&
                    layout.secondArrowTransform !== 'none';
                const ranksFollowBelow =
                    layout.ranks.top > Math.max(layout.result.top, layout.improvement.top) &&
                    Math.abs(layout.ranks.left - layout.flow.left) <= 2 &&
                    Math.abs(layout.ranks.right - layout.flow.right) <= 2;

                if (!resultAndImprovementShareRow || !firstArrowLeadsAcross) {
                    failures.push(
                        `${label}: card ${index + 1} did not keep Result -> improvement on its first row.`
                    );
                }
                if (!secondArrowLeadsDown || !ranksFollowBelow) {
                    failures.push(
                        `${label}: card ${index + 1} did not lead down from improvement to the ranks row.`
                    );
                }
            }

            const timelineArrowContent = await page.locator('.news-timeline-item').first().evaluate(item =>
                getComputedStyle(item, '::after').content
            );
            const unquotedTimelineArrowContent = String(timelineArrowContent || '')
                .replace(/^(["'])(.*)\1$/, '$2');

            if (timelineArrowContent !== 'none' && unquotedTimelineArrowContent !== '') {
                failures.push(
                    `${label}: timeline connector exposed generated text content ${timelineArrowContent}.`
                );
            }
        } catch (error) {
            failures.push(`${label}: ${error.message}`);
        } finally {
            for (const error of consoleErrors) {
                failures.push(`${label}: console error: ${error}`);
            }
            for (const error of pageErrors) {
                failures.push(`${label}: JavaScript exception: ${error}`);
            }

            await context.close();
        }
    }
}

async function assertNewsFixtureRendered(page, mode, viewport, fixture) {
    const label = `${mode} News fixture`;
    const cards = page.locator('.news-timeline > .news-timeline-item .news-card');
    const initiallyVisibleRows = fixture.rows.slice(0, newsBatchSize);
    const expectedMilestones = initiallyVisibleRows.map(row => row.MilestoneType);
    const cardCount = await cards.count();

    if (cardCount !== expectedMilestones.length) {
        throw new Error(`${label} rendered ${cardCount} cards, expected ${expectedMilestones.length}.`);
    }

    for (let index = 0; index < expectedMilestones.length; index += 1) {
        const badge = normalizeText(await cards.nth(index).locator('.news-milestone-badge').textContent());
        if (!badge.includes(expectedMilestones[index])) {
            failures.push(
                `${label}: card ${index + 1} was not kept in exported order; badge was "${badge}", ` +
                `expected "${expectedMilestones[index]}".`
            );
        }
    }

    const introText = normalizeText(await page.locator('.news-intro').textContent()).toLowerCase();
    for (const expected of [
        'official results only',
        'milestones are personal to each athlete and supported distance',
        'currently valid result history',
        'rolling 365-day window',
        'raw-time personal best can show no position change'
    ]) {
        if (!introText.includes(expected)) {
            failures.push(`${label}: introductory caveats omitted "${expected}".`);
        }
    }

    const combined = cards.nth(0);
    const rawTime = cards.nth(1);
    const ageGrade = cards.nth(2);
    const firstMile = cards.nth(3);
    const combinedText = normalizeText(await combined.textContent());
    const rawTimeText = normalizeText(await rawTime.textContent());
    const ageGradeText = normalizeText(await ageGrade.textContent());
    const firstMileText = normalizeText(await firstMile.textContent());

    for (const expected of [
        '22 August 2026',
        fixture.rows[0].AthleteName,
        '5 km',
        fixture.rows[0].Event.replace(/\s+/g, ' '),
        'Official time 00:19:59.125',
        'Age grade 78.4%',
        'Previous77.9%',
        'New78.4%',
        '+0.52 pp',
        'Previous00:20:00.875',
        'New00:19:59.125',
        '00:00:01.750 faster'
    ]) {
        if (!combinedText.includes(expected)) {
            failures.push(`${label}: combined milestone omitted exported text "${expected}".`);
        }
    }

    if (await combined.locator('[data-news-injection]').count() !== 0) {
        failures.push(`${label}: hostile exported markup created an element instead of rendering as text.`);
    }

    const athleteLink = combined.locator('h3 a');
    const athleteHref = await athleteLink.getAttribute('href');
    const athleteParams = new URL(athleteHref, preview.baseUrl).searchParams;
    if (
        athleteParams.get('id') !== fixture.rows[0].AthleteID ||
        athleteParams.get('site') !== mode
    ) {
        failures.push(`${label}: athlete link "${athleteHref}" did not preserve exported ID and site mode.`);
    }

    const combinedMovement = (await combined.locator('.news-rank-row').allTextContents())
        .map(value => normalizeText(value)
            .replace(/[🥇🥈🥉]/gu, '')
            .replace(/\s+/g, ' ')
            .trim()
        );
    for (const expected of [
        'Distance #5 to #3 / 12 Up 2 places New Bronze medal position',
        'Overall #5 to #2 / 18 Up 3 places New Silver medal position',
        'Distance Unranked to #2 / 31 Entered the table New Silver medal position',
        'Overall #4 to #1 / 42 Up 3 places New Gold medal position'
    ]) {
        if (!combinedMovement.some(movement => movement.includes(expected))) {
            failures.push(`${label}: combined milestone omitted rank state "${expected}".`);
        }
    }

    for (const expected of [
        'Official time 00:39:59.9',
        'Previous00:40:00.0',
        'New00:39:59.9',
        '00:00:00.1 faster',
        'No rank change'
    ]) {
        if (!rawTimeText.includes(expected)) {
            failures.push(`${label}: raw-time milestone omitted exported text "${expected}".`);
        }
    }
    if (rawTimeText.includes('Age-grade personal best')) {
        failures.push(`${label}: raw-time-only milestone invented an age-grade improvement.`);
    }
    if (await rawTime.locator('.news-result-context span').count() !== 0) {
        failures.push(`${label}: blank Event rendered a placeholder field.`);
    }

    for (const expected of [
        'Age-grade personal best',
        'Previous74.2%',
        'New74.2%',
        '+<0.01 pp',
        'Movement unavailable',
        '#5 to #2 / 22'
    ]) {
        if (!ageGradeText.includes(expected)) {
            failures.push(`${label}: age-grade milestone omitted exported text "${expected}".`);
        }
    }
    if (ageGradeText.includes('Raw-time personal best')) {
        failures.push(`${label}: age-grade-only milestone invented a raw-time improvement.`);
    }

    if (
        !firstMileText.includes('1 Mile') ||
        !firstMileText.includes('Established the first official age-grade and raw-time baselines')
    ) {
        failures.push(`${label}: first 1 Mile result did not render its exported distance and baseline explanation.`);
    }
    if (await firstMile.locator('.news-improvement').count() !== 0) {
        failures.push(`${label}: first result fabricated a numeric improvement.`);
    }

    const mileRankLabels = (await firstMile.locator('.news-rank-row dt').allTextContents()).map(normalizeText);
    if (mileRankLabels.join('|') !== 'Overall|Overall') {
        failures.push(
            `${label}: 1 Mile rendered unavailable Distance ranks (${mileRankLabels.join(', ') || 'none'}).`
        );
    }
    for (const expected of ['Unranked to #5 / 11', 'Unranked to #8 / 26']) {
        if (!firstMileText.includes(expected)) {
            failures.push(`${label}: 1 Mile omitted Overall movement "${expected}".`);
        }
    }

    const bodyText = normalizeText(await page.locator('body').textContent());
    const hiddenValueFields = [
        'SortOrder',
        'SourceRow',
        'AgeGradeExact',
        'TimeImprovementSeconds',
        'PreviousBestAgeGradeExact',
        'AgeGradeImprovementExact',
        'ExportBundleID'
    ];
    const hiddenFieldNames = [
        ...hiddenValueFields,
        'CurrentDistanceMedalEntry',
        'CurrentDistanceMedalBefore',
        'CurrentDistanceMedalAfter',
        'CurrentDistanceRankedAthleteCountAfter',
        'CurrentDistanceDisplacedAthleteID',
        'CurrentDistanceDisplacedAthleteName',
        'CurrentDistanceDisplacedMedalBefore',
        'CurrentDistanceDisplacedMedalAfter',
        'CurrentOverallMedalEntry',
        'CurrentOverallMedalBefore',
        'CurrentOverallMedalAfter',
        'CurrentOverallRankedAthleteCountAfter',
        'CurrentOverallDisplacedAthleteID',
        'CurrentOverallDisplacedAthleteName',
        'CurrentOverallDisplacedMedalBefore',
        'CurrentOverallDisplacedMedalAfter',
        'AllTimeDistanceMedalEntry',
        'AllTimeDistanceMedalBefore',
        'AllTimeDistanceMedalAfter',
        'AllTimeDistanceRankedAthleteCountAfter',
        'AllTimeDistanceDisplacedAthleteID',
        'AllTimeDistanceDisplacedAthleteName',
        'AllTimeDistanceDisplacedMedalBefore',
        'AllTimeDistanceDisplacedMedalAfter',
        'AllTimeOverallMedalEntry',
        'AllTimeOverallMedalBefore',
        'AllTimeOverallMedalAfter',
        'AllTimeOverallRankedAthleteCountAfter',
        'AllTimeOverallDisplacedAthleteID',
        'AllTimeOverallDisplacedAthleteName',
        'AllTimeOverallDisplacedMedalBefore',
        'AllTimeOverallDisplacedMedalAfter'
    ];

    for (const field of hiddenFieldNames) {
        if (bodyText.includes(field)) {
            failures.push(`${label}: rendered hidden audit/exact field name "${field}".`);
        }
    }

    // A display duration necessarily contains its seconds delta as a substring
    // (for example 1.75 inside 00:00:01.750). Compare whole rendered text nodes
    // so every hidden value is covered without falsely rejecting its approved
    // formatted display counterpart.
    const renderedTextNodes = new Set(await page.evaluate(() => {
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const values = [];
        let node;

        while ((node = walker.nextNode())) {
            const value = String(node.nodeValue || '').replace(/\s+/g, ' ').trim();
            if (value) values.push(value);
        }

        return values;
    }));
    const hiddenValues = new Map();

    for (const row of fixture.rows) {
        for (const field of hiddenValueFields) {
            const value = normalizeText(row[field]);
            if (value) hiddenValues.set(value, field);
        }
    }

    for (const [value, field] of hiddenValues) {
        if (renderedTextNodes.has(value)) {
            failures.push(`${label}: rendered hidden ${field} value "${value}".`);
        }
    }

    await assertNewsMedalPresentation(page, cards, label, mode);
    await assertNewsMedalGeometry(page, label);
    await assertNewsFlowLayout(page, mode, viewport);
    await assertNewsControlsAndProgressiveLoading(page, mode, fixture);
}

async function assertNewsMedalPresentation(page, cards, label, mode) {
    const medalCard = cards.nth(0);
    const callout = medalCard.locator('.news-medal-callout');
    const calloutCount = await callout.count();
    const calloutHeading = calloutCount === 1
        ? normalizeText(await callout.locator('strong').textContent())
        : '';
    const calloutDetail = calloutCount === 1
        ? normalizeText(await callout.locator(':scope > span:not(.news-medal-callout-icon)').textContent())
        : '';

    if (!await medalCard.evaluate(card => card.classList.contains('news-card-medal-entry'))) {
        failures.push(`${label}: a card with exported medal entries did not receive the medal-card treatment.`);
    }
    if (
        calloutCount !== 1 ||
        !await callout.isVisible() ||
        calloutHeading !== 'Medal breakthrough!' ||
        calloutDetail !== 'Entered a medal-winning position'
    ) {
        failures.push(
            `${label}: medal card callout was not one visible exact ` +
            `'Medal breakthrough! Entered a medal-winning position' message.`
        );
    }
    if (await callout.locator('.news-medal-callout-icon[aria-hidden="true"]').count() !== 1) {
        failures.push(`${label}: medal callout icon was not hidden from assistive technology.`);
    }

    const medalRows = [
        {
            context: 'current-distance',
            medal: 'Bronze',
            className: 'bronze'
        },
        {
            context: 'current-overall',
            medal: 'Silver',
            className: 'silver'
        },
        {
            context: 'alltime-distance',
            medal: 'Silver',
            className: 'silver'
        },
        {
            context: 'alltime-overall',
            medal: 'Gold',
            className: 'gold'
        }
    ];

    if (await medalCard.locator('.news-rank-row-medal-entry').count() !== medalRows.length) {
        failures.push(
            `${label}: multi-context medal card did not highlight exactly ${medalRows.length} rank rows.`
        );
    }

    for (const expected of medalRows) {
        const row = medalCard.locator(
            `.news-rank-row[data-news-rank-context="${expected.context}"]`
        );
        const badge = row.locator('.news-medal-entry-badge');
        const badgeLabel = badge.locator(':scope > span:not(.news-medal-entry-icon)');
        const expectedBadgeText = `New ${expected.medal} medal position`;

        if (await row.count() !== 1) {
            failures.push(`${label}: missing unique ${expected.context} rank row.`);
            continue;
        }
        if (!await row.evaluate((element, className) =>
            element.classList.contains('news-rank-row-medal-entry') &&
            element.classList.contains(`news-rank-row-medal-${className}`), expected.className
        )) {
            failures.push(`${label}: ${expected.context} row lacked its ${expected.medal} medal treatment.`);
        }
        if (
            await badge.count() !== 1 ||
            !await badge.isVisible() ||
            await badgeLabel.count() !== 1 ||
            normalizeText(await badgeLabel.textContent()) !== expectedBadgeText ||
            !await badge.evaluate((element, className) =>
                element.classList.contains(`news-medal-entry-${className}`), expected.className
            )
        ) {
            failures.push(
                `${label}: ${expected.context} did not show one exact visible "${expectedBadgeText}" badge.`
            );
        }
        if (await badge.locator('.news-medal-entry-icon[aria-hidden="true"]').count() !== 1) {
            failures.push(`${label}: ${expected.context} medal icon was not hidden from assistive technology.`);
        }
    }

    if (await medalCard.locator('.news-medal-position-badge').count() !== 0) {
        failures.push(`${label}: an entry card duplicated its established medal-entry treatment with snapshots.`);
    }

    const snapshotCard = cards.nth(1);
    if (
        await snapshotCard.evaluate(element => element.classList.contains('news-card-medal-entry')) ||
        await snapshotCard.locator('.news-medal-callout').count() !== 0 ||
        await snapshotCard.locator('.news-rank-row-medal-entry').count() !== 0 ||
        await snapshotCard.locator('.news-medal-entry-badge').count() !== 0
    ) {
        failures.push(`${label}: an existing-podium movement was incorrectly presented as a new medal entry.`);
    }

    const snapshotRows = [
        {
            context: 'current-distance',
            className: 'gold',
            before: 'Silver',
            after: 'Gold',
            visibleLabels: ['Silver', 'Gold'],
            transition: true
        },
        {
            context: 'alltime-distance',
            className: 'bronze',
            before: 'Bronze',
            after: 'Bronze',
            visibleLabels: ['Bronze medal position retained'],
            transition: false
        }
    ];

    if (await snapshotCard.locator('.news-medal-position-badge').count() !== snapshotRows.length) {
        failures.push(
            `${label}: expected ${snapshotRows.length} workbook-owned medal snapshot badges on existing-podium movements.`
        );
    }

    for (const expected of snapshotRows) {
        const row = snapshotCard.locator(
            `.news-rank-row[data-news-rank-context="${expected.context}"]`
        );
        const badge = row.locator('.news-medal-position-badge');

        if (
            await badge.count() !== 1 ||
            !await badge.isVisible() ||
            !await badge.evaluate((element, className) =>
                element.classList.contains(`news-medal-position-${className}`), expected.className
            )
        ) {
            failures.push(`${label}: ${expected.context} lacked its ${expected.className} medal snapshot badge.`);
            continue;
        }

        const accessibleText = normalizeText(await badge.textContent());
        if (
            !accessibleText.includes('Medal position:') ||
            !accessibleText.includes(expected.before) ||
            !accessibleText.includes(expected.after) ||
            (expected.transition && !accessibleText.includes('to')) ||
            (!expected.transition && !accessibleText.includes('retained'))
        ) {
            failures.push(`${label}: ${expected.context} lacked a complete textual medal snapshot.`);
        }

        const visual = await badge.evaluate(element => {
            const visibleLabels = [...element.querySelectorAll(':scope > span')]
                .filter(span => !span.classList.contains('news-medal-position-label'))
                .filter(span => !span.classList.contains('news-medal-position-transition'))
                .filter(span => !span.classList.contains('news-medal-position-arrow'))
                .map(span => span.textContent.replace(/\s+/g, ' ').trim());
            const arrow = element.querySelector('.news-medal-position-arrow');
            const transition = element.querySelector('.news-medal-position-transition');
            const arrowBounds = arrow?.getBoundingClientRect();

            return {
                visibleLabels,
                arrowText: arrow?.textContent?.trim() || '',
                arrowHidden: arrow?.getAttribute('aria-hidden') || '',
                arrowVisible: Boolean(arrowBounds && arrowBounds.width > 0 && arrowBounds.height > 0),
                transitionText: transition?.textContent?.trim() || '',
                transitionIsVisuallyHidden: Boolean(
                    transition && getComputedStyle(transition).clipPath !== 'none'
                )
            };
        });

        if (visual.visibleLabels.join('|') !== expected.visibleLabels.join('|')) {
            failures.push(
                `${label}: ${expected.context} did not retain the visible medal labels ` +
                `"${expected.visibleLabels.join(' -> ')}".`
            );
        }

        if (expected.transition) {
            if (
                visual.arrowText !== '→' ||
                visual.arrowHidden !== 'true' ||
                !visual.arrowVisible ||
                visual.transitionText !== 'to' ||
                !visual.transitionIsVisuallyHidden
            ) {
                failures.push(
                    `${label}: ${expected.context} did not provide a visible decorative arrow and hidden textual "to".`
                );
            }
        } else if (visual.arrowText || visual.transitionText) {
            failures.push(`${label}: ${expected.context} added a transition to a retained medal position.`);
        }
    }

    const invalidSnapshotCard = cards.nth(2);
    if (
        await invalidSnapshotCard.evaluate(element => element.classList.contains('news-card-medal-entry')) ||
        await invalidSnapshotCard.locator('.news-medal-callout').count() !== 0 ||
        await invalidSnapshotCard.locator('.news-rank-row-medal-entry').count() !== 0 ||
        await invalidSnapshotCard.locator('.news-medal-entry-badge').count() !== 0 ||
        await invalidSnapshotCard.locator('.news-medal-position-badge').count() !== 0
    ) {
        failures.push(`${label}: invalid medal markers or snapshots did not fail closed.`);
    }

    for (const [context, expectedMovement] of [
        ['current-distance', '#2 to #1 / 14 Up 1 place'],
        ['current-overall', '#6 to #3 / 20 Up 3 places'],
        ['alltime-distance', '#3 to #3 / 41 No rank change']
    ]) {
        const rowText = normalizeText(await snapshotCard
            .locator(`.news-rank-row[data-news-rank-context="${context}"]`)
            .textContent());

        if (!rowText.includes(expectedMovement)) {
            failures.push(
                `${label}: snapshot ${context} control did not render movement "${expectedMovement}".`
            );
        }
    }

    const hostileCardText = normalizeText(await invalidSnapshotCard.textContent());
    if (
        !hostileCardText.includes('Movement unavailable') ||
        !hostileCardText.includes('#5 to #2 / 22 Up 3 places')
    ) {
        failures.push(`${label}: invalid ranked-athlete count did not fail closed.`);
    }
    if (
        hostileCardText.includes('Gold<img data-medal-injection') ||
        hostileCardText.includes('Silver<img data-medal-snapshot-injection') ||
        hostileCardText.includes('Silver → gold') ||
        hostileCardText.includes('New gold medal position') ||
        await page.locator('[data-medal-injection]').count() !== 0 ||
        await page.locator('[data-medal-snapshot-injection]').count() !== 0
    ) {
        failures.push(`${label}: hostile or invalid medal marker/snapshot reached rendered content.`);
    }

    await assertNewsMedalDisplacements(page, medalCard, snapshotCard, invalidSnapshotCard, label, mode);
}

async function assertNewsMedalDisplacements(page, medalCard, snapshotCard, invalidSnapshotCard, label, mode) {
    const modeLabel = mode === 'everyone' ? 'Everyone' : 'Family';
    const expectedDisplacements = [
        {
            card: medalCard,
            context: 'current-distance',
            athleteId: `${mode}-news-displaced-bronze`,
            athleteName: `${modeLabel} Blair`,
            medalBefore: 'Bronze',
            medalAfter: 'No medal'
        },
        {
            card: medalCard,
            context: 'current-overall',
            athleteId: `${mode}-news-displaced-silver`,
            athleteName: `${modeLabel} Sam`,
            medalBefore: 'Silver',
            medalAfter: 'Bronze'
        },
        {
            card: medalCard,
            context: 'alltime-distance',
            athleteId: `${mode}-news-displaced-alltime-silver`,
            athleteName: `${modeLabel} Drew`,
            medalBefore: 'Silver',
            medalAfter: 'Bronze'
        },
        {
            card: medalCard,
            context: 'alltime-overall',
            athleteId: `${mode}-news-displaced-gold`,
            athleteName: `${modeLabel} Alex`,
            medalBefore: 'Gold',
            medalAfter: 'Silver'
        },
        {
            card: snapshotCard,
            context: 'current-distance',
            athleteId: `${mode}-news-displaced-snapshot-gold`,
            athleteName: `${modeLabel} Avery`,
            medalBefore: 'Gold',
            medalAfter: 'Silver'
        },
        {
            card: snapshotCard,
            context: 'current-overall',
            athleteId: `${mode}-news-escaped-fixture`,
            athleteName: '<img data-displacement-injection src=x>',
            medalBefore: 'Bronze',
            medalAfter: 'No medal'
        }
    ];

    for (const expected of expectedDisplacements) {
        const row = expected.card.locator(
            `.news-rank-row[data-news-rank-context="${expected.context}"]`
        );
        const displacement = row.locator('.news-medal-displacement');
        const link = displacement.locator('a');
        const expectedText =
            `${expected.medalBefore} taken from ${expected.athleteName}`;

        if (
            await displacement.count() !== 1 ||
            !await displacement.isVisible() ||
            normalizeText(await displacement.textContent()) !== expectedText
        ) {
            failures.push(
                `${label}: ${expected.context} did not render the complete workbook-owned displaced-medal statement.`
            );
            continue;
        }

        if (await link.count() !== 1) {
            failures.push(`${label}: ${expected.context} did not link the exported displaced athlete.`);
            continue;
        }

        const href = await link.getAttribute('href');
        const params = new URL(href, preview.baseUrl).searchParams;

        if (params.get('id') !== expected.athleteId || params.get('site') !== mode) {
            failures.push(
                `${label}: ${expected.context} displaced-athlete link "${href}" did not preserve its exported ID and site mode.`
            );
        }

    }

    const partialDisplacementRow = snapshotCard.locator(
        '.news-rank-row[data-news-rank-context="alltime-overall"]'
    );
    if (
        await partialDisplacementRow.locator('.news-medal-displacement').count() !== 0 ||
        normalizeText(await snapshotCard.textContent()).includes('Omitted Fixture Athlete')
    ) {
        failures.push(`${label}: a partial displacement leaked an athlete identity.`);
    }

    if (
        await invalidSnapshotCard.locator('.news-medal-displacement').count() !== 0 ||
        await page.locator('[data-displacement-injection]').count() !== 0 ||
        normalizeText(await invalidSnapshotCard.textContent()).includes('<img data-displacement-injection') ||
        normalizeText(await invalidSnapshotCard.textContent()).includes(`${modeLabel} Rowan`)
    ) {
        failures.push(`${label}: an invalid rank count or hostile displacement did not fail closed.`);
    }
}

async function assertNewsMedalGeometry(page, label) {
    const medalCard = page.locator('.news-card-medal-entry').first();
    const medalCardCount = await medalCard.count();

    if (medalCardCount !== 1) {
        failures.push(`${label}: expected one medal card for geometry checks.`);
        return;
    }
    const calloutCount = await medalCard.locator('.news-medal-callout').count();
    const medalRowCount = await medalCard.locator('.news-rank-row-medal-entry').count();
    const medalBadgeCount = await medalCard.locator('.news-medal-entry-badge').count();

    if (calloutCount !== 1 || medalRowCount !== 4 || medalBadgeCount !== 4) {
        failures.push(
            `${label}: medal geometry precondition failed ` +
            `(${calloutCount} callout, ${medalRowCount} rows, ${medalBadgeCount} badges).`
        );
        return;
    }

    const geometry = await medalCard.evaluate(card => {
        const rect = element => {
            const bounds = element.getBoundingClientRect();

            return {
                top: bounds.top,
                right: bounds.right,
                bottom: bounds.bottom,
                left: bounds.left,
                width: bounds.width,
                height: bounds.height
            };
        };
        const callout = card.querySelector('.news-medal-callout');
        const rows = [...card.querySelectorAll('.news-rank-row-medal-entry')];
        const badges = [...card.querySelectorAll('.news-medal-entry-badge')];

        return {
            card: rect(card),
            callout: rect(callout),
            rows: rows.map(rect),
            badges: badges.map(rect),
            cardScrollWidth: card.scrollWidth,
            cardClientWidth: card.clientWidth,
            cardBoxShadow: getComputedStyle(card).boxShadow,
            rowBackgrounds: rows.map(row => getComputedStyle(row).backgroundImage),
            badgeBackgrounds: badges.map(badge => getComputedStyle(badge).backgroundColor)
        };
    });
    const liesInside = (inner, outer) =>
        inner.top >= outer.top - 1 &&
        inner.right <= outer.right + 1 &&
        inner.bottom <= outer.bottom + 1 &&
        inner.left >= outer.left - 1 &&
        inner.width > 0 &&
        inner.height > 0;

    if (geometry.cardScrollWidth > geometry.cardClientWidth + 1) {
        failures.push(
            `${label}: medal presentation overflowed its card ` +
            `(${geometry.cardScrollWidth}px > ${geometry.cardClientWidth}px).`
        );
    }
    if (!liesInside(geometry.callout, geometry.card)) {
        failures.push(`${label}: medal callout was not visibly contained within its card.`);
    }
    if (
        geometry.rows.length !== 4 ||
        geometry.badges.length !== 4 ||
        geometry.rows.some(row => !liesInside(row, geometry.card)) ||
        geometry.badges.some(badge => !liesInside(badge, geometry.card))
    ) {
        failures.push(`${label}: one or more multi-context medal rows or badges escaped the card.`);
    }
    if (
        geometry.cardBoxShadow === 'none' ||
        geometry.rowBackgrounds.some(background => background === 'none') ||
        geometry.badgeBackgrounds.some(background => background === 'rgba(0, 0, 0, 0)')
    ) {
        failures.push(`${label}: medal card, rows, or badges lacked visible non-text emphasis.`);
    }
}

async function assertNewsFlowLayout(page, mode, viewport) {
    const label = `${mode}/${viewport.name} News flow`;
    const cards = page.locator('.news-timeline > .news-timeline-item .news-card');
    const cardCount = await cards.count();
    const expectedChildClasses = [
        'news-flow-result',
        'news-flow-arrow',
        'news-flow-improvement',
        'news-flow-arrow',
        'news-flow-ranks'
    ];

    for (let index = 0; index < cardCount; index += 1) {
        const card = cards.nth(index);
        const flows = card.locator(':scope > .news-flow');

        if (await flows.count() !== 1) {
            failures.push(`${label}: card ${index + 1} did not render exactly one compact flow.`);
            continue;
        }

        const flow = flows.first();
        const childClasses = await flow.locator(':scope > *').evaluateAll(elements =>
            elements.map(element => [...element.classList].find(className =>
                className === 'news-flow-result' ||
                className === 'news-flow-improvement' ||
                className === 'news-flow-ranks' ||
                className === 'news-flow-arrow'
            ) || '')
        );

        if (JSON.stringify(childClasses) !== JSON.stringify(expectedChildClasses)) {
            failures.push(
                `${label}: card ${index + 1} flow order was ${childClasses.join(' -> ') || '(empty)'}, ` +
                `expected Result -> arrow -> improvement -> arrow -> ranks.`
            );
            continue;
        }

        const arrows = flow.locator(':scope > .news-flow-arrow');
        const hiddenArrows = flow.locator(':scope > .news-flow-arrow[aria-hidden="true"]');

        if (await arrows.count() !== 2 || await hiddenArrows.count() !== 2) {
            failures.push(
                `${label}: card ${index + 1} must render two connectors and hide both from assistive technology.`
            );
            continue;
        }

        for (let arrowIndex = 0; arrowIndex < 2; arrowIndex += 1) {
            const arrow = arrows.nth(arrowIndex);
            const box = await arrow.boundingBox();

            if (!await arrow.isVisible() || !box || box.width < 1 || box.height < 1) {
                failures.push(`${label}: card ${index + 1} connector ${arrowIndex + 1} was not visibly rendered.`);
            }
        }

        const layout = await flow.evaluate(element => {
            const rect = target => {
                const bounds = target.getBoundingClientRect();
                return {
                    top: bounds.top,
                    right: bounds.right,
                    bottom: bounds.bottom,
                    left: bounds.left,
                    width: bounds.width,
                    height: bounds.height
                };
            };
            const result = element.querySelector(':scope > .news-flow-result');
            const improvement = element.querySelector(':scope > .news-flow-improvement');
            const ranks = element.querySelector(':scope > .news-flow-ranks');
            const arrows = [...element.querySelectorAll(':scope > .news-flow-arrow')];
            const card = element.closest('.news-card');

            return {
                flow: rect(element),
                card: rect(card),
                result: rect(result),
                improvement: rect(improvement),
                ranks: rect(ranks),
                arrows: arrows.map(rect),
                viewportWidth: document.documentElement.clientWidth
            };
        });
        // A card can contain four independently exported displaced-athlete
        // statements. Keep the compact guard, while allowing that complete
        // workbook-owned information to wrap accessibly at each viewport.
        const maximumCompactCardHeight = viewport.name === 'desktop' ? 430 : 1160;

        if (layout.card.height > maximumCompactCardHeight) {
            failures.push(
                `${label}: card ${index + 1} was ${Math.round(layout.card.height)}px tall, ` +
                `above the ${maximumCompactCardHeight}px compact-layout ceiling.`
            );
        }

        if (viewport.name === 'desktop') {
            const stagesIncreaseLeft =
                layout.result.left < layout.improvement.left &&
                layout.improvement.left < layout.ranks.left;
            const arrowsLeadBetweenStages =
                layout.arrows[0].left >= layout.result.right - 2 &&
                layout.arrows[0].right <= layout.improvement.left + 2 &&
                layout.arrows[1].left >= layout.improvement.right - 2 &&
                layout.arrows[1].right <= layout.ranks.left + 2;
            const stagesShareVerticalBand =
                Math.max(layout.result.top, layout.improvement.top, layout.ranks.top) <
                Math.min(layout.result.bottom, layout.improvement.bottom, layout.ranks.bottom);

            if (!stagesIncreaseLeft || !arrowsLeadBetweenStages || !stagesShareVerticalBand) {
                failures.push(
                    `${label}: card ${index + 1} did not form a horizontal Result -> improvement -> ranks flow.`
                );
            }
        } else {
            const stagesIncreaseTop =
                layout.result.top < layout.improvement.top &&
                layout.improvement.top < layout.ranks.top;
            const arrowsLeadBetweenStages =
                layout.arrows[0].top >= layout.result.bottom - 2 &&
                layout.arrows[0].bottom <= layout.improvement.top + 2 &&
                layout.arrows[1].top >= layout.improvement.bottom - 2 &&
                layout.arrows[1].bottom <= layout.ranks.top + 2;
            const stagesUseCompactColumn = [layout.result, layout.improvement, layout.ranks]
                .every(stage =>
                    Math.abs(stage.left - layout.flow.left) <= 2 &&
                    Math.abs(stage.right - layout.flow.right) <= 2
                );
            const staysInsideViewport =
                layout.card.left >= -1 &&
                layout.card.right <= layout.viewportWidth + 1;

            if (!stagesIncreaseTop || !arrowsLeadBetweenStages || !stagesUseCompactColumn) {
                failures.push(
                    `${label}: card ${index + 1} did not form a compact vertical Result -> improvement -> ranks flow.`
                );
            }
            if (!staysInsideViewport) {
                failures.push(
                    `${label}: card ${index + 1} escaped the mobile viewport ` +
                    `(${layout.card.left}px to ${layout.card.right}px of ${layout.viewportWidth}px).`
                );
            }
        }
    }
}

async function assertNewsControlsAndProgressiveLoading(page, mode, fixture) {
    const label = `${mode} News filters`;
    const controls = page.locator('#official-news-controls');
    const athleteFilter = page.locator('#news-athlete-filter');
    const yearFilter = page.locator('#news-year-filter');
    const distanceFilter = page.locator('#news-distance-filter');
    const reset = page.locator('#news-reset-filters');
    const showOlder = page.locator('#news-show-older');
    const cards = page.locator('.news-timeline > .news-timeline-item .news-card');

    if (!await controls.isVisible()) {
        failures.push(`${label}: controls were not visible after a populated export loaded.`);
    }

    for (const [locator, defaultLabel, selector] of [
        [athleteFilter, 'All athletes', '#news-athlete-filter'],
        [yearFilter, 'All years', '#news-year-filter'],
        [distanceFilter, 'All distances', '#news-distance-filter']
    ]) {
        if (await locator.count() !== 1) {
            failures.push(`${label}: expected one ${selector} control.`);
            continue;
        }

        if (await locator.inputValue() !== '') {
            failures.push(`${label}: ${selector} did not default to its unfiltered value.`);
        }

        const firstOption = normalizeText(await locator.locator('option').first().textContent());
        if (firstOption !== defaultLabel) {
            failures.push(`${label}: ${selector} default option was "${firstOption}", expected "${defaultLabel}".`);
        }
    }

    await assertNewsFilterOptions(
        athleteFilter,
        fixture.rows.map(row => row.AthleteID),
        `${label} athlete options`
    );
    await assertNewsFilterOptions(
        yearFilter,
        fixture.rows.map(row => row.ResultDate.slice(-4)),
        `${label} year options`
    );
    await assertNewsFilterOptions(
        distanceFilter,
        fixture.rows.map(row => row.Distance),
        `${label} distance options`
    );

    await expectText(
        page,
        '#news-result-summary',
        `Showing ${newsBatchSize} of ${fixture.rows.length} milestones.`,
        `${label} initial summary`
    );
    await expectText(
        page,
        '#news-show-older',
        `Show ${newsBatchSize} older milestones`,
        `${label} initial batch control`
    );
    await assertNewsRenderedRowOrder(page, fixture.rows.slice(0, newsBatchSize), mode, `${label} initial batch`);

    await showOlder.click();
    await waitForNewsCardCount(page, Math.min(newsBatchSize * 2, fixture.rows.length));
    await expectText(
        page,
        '#news-result-summary',
        `Showing ${newsBatchSize * 2} of ${fixture.rows.length} milestones.`,
        `${label} second-batch summary`
    );
    await expectText(
        page,
        '#news-show-older',
        `Show ${fixture.rows.length - newsBatchSize * 2} older milestones`,
        `${label} final partial-batch control`
    );
    await assertNewsRenderedRowOrder(page, fixture.rows.slice(0, newsBatchSize * 2), mode, `${label} second batch`);

    await showOlder.click();
    await waitForNewsCardCount(page, fixture.rows.length);
    await expectText(
        page,
        '#news-result-summary',
        `Showing ${fixture.rows.length} of ${fixture.rows.length} milestones.`,
        `${label} complete-history summary`
    );
    if (!await showOlder.isHidden()) {
        failures.push(`${label}: Show older remained visible after every matching milestone was rendered.`);
    }
    await assertNewsRenderedRowOrder(page, fixture.rows, mode, `${label} complete history`);

    // Changing a filter after expanding the full history must reset batching.
    // This distance deliberately has more than one page of matches, so a
    // stale visibleEntryCount would render all of them and fail here.
    const distance = '5 km';
    const distanceMatches = fixture.rows.filter(row => row.Distance === distance);
    await distanceFilter.selectOption(distance);
    await waitForNewsCardCount(page, newsBatchSize);
    await expectText(
        page,
        '#news-result-summary',
        `Showing ${newsBatchSize} of ${distanceMatches.length} matching milestones.`,
        `${label} reset distance summary`
    );
    await expectText(
        page,
        '#news-show-older',
        `Show ${distanceMatches.length - newsBatchSize} older milestones`,
        `${label} filtered partial-batch control`
    );
    await assertNewsRenderedRowOrder(
        page,
        distanceMatches.slice(0, newsBatchSize),
        mode,
        `${label} reset distance batch`
    );
    const renderedDistances = (await cards.locator('.news-result-context strong').allTextContents()).map(normalizeText);
    if (renderedDistances.some(value => value !== distance)) {
        failures.push(`${label}: distance filter rendered ${renderedDistances.join(', ')}, expected only ${distance}.`);
    }

    await showOlder.click();
    await waitForNewsCardCount(page, distanceMatches.length);
    await expectText(
        page,
        '#news-result-summary',
        `Showing ${distanceMatches.length} of ${distanceMatches.length} matching milestones.`,
        `${label} complete distance summary`
    );
    if (!await showOlder.isHidden()) {
        failures.push(`${label}: Show older remained visible after every distance match was rendered.`);
    }
    await assertNewsRenderedRowOrder(page, distanceMatches, mode, `${label} complete distance results`);

    await reset.click();
    await waitForNewsCardCount(page, newsBatchSize);
    await assertNewsFiltersReset(page, fixture, `${label} reset after distance filter`);

    await distanceFilter.selectOption('5 Mile');
    await waitForNewsCardCount(page, 1);
    await assertNewsRenderedRowOrder(page, fixture.rows.filter(row => row.Distance === '5 Mile'), mode, `${label} five-mile results`);
    const fiveMileRanks = (await cards.locator('.news-rank-row dt').allTextContents()).map(normalizeText);
    if (fiveMileRanks.join('|') !== 'Overall|Overall') {
        failures.push(`${label}: 5 Mile rendered unavailable Distance ranks (${fiveMileRanks.join(', ') || 'none'}).`);
    }
    await reset.click();
    await waitForNewsCardCount(page, newsBatchSize);
    await assertNewsFiltersReset(page, fixture, `${label} reset after five-mile filter`);

    const targetAthlete = fixture.rows[0];
    await athleteFilter.selectOption(targetAthlete.AthleteID);
    await waitForNewsCardCount(page, 1);
    await expectText(
        page,
        '#news-result-summary',
        'Showing 1 of 1 matching milestones.',
        `${label} athlete summary`
    );
    await assertNewsRenderedRowOrder(page, [targetAthlete], mode, `${label} athlete result`);
    if (!await showOlder.isHidden()) {
        failures.push(`${label}: Show older was visible when the athlete filter had one complete match.`);
    }

    await reset.click();
    await waitForNewsCardCount(page, newsBatchSize);
    await assertNewsFiltersReset(page, fixture, `${label} reset after athlete filter`);

    const year = '2025';
    const yearMatches = fixture.rows.filter(row => row.ResultDate.endsWith(year));
    await yearFilter.selectOption(year);
    await waitForNewsCardCount(page, yearMatches.length);
    await expectText(
        page,
        '#news-result-summary',
        `Showing ${yearMatches.length} of ${yearMatches.length} matching milestones.`,
        `${label} year summary`
    );
    await assertNewsRenderedRowOrder(page, yearMatches, mode, `${label} year results`);
    const renderedYears = (await cards.locator('.news-date').allTextContents()).map(value => normalizeText(value).slice(-4));
    if (renderedYears.some(value => value !== year)) {
        failures.push(`${label}: year filter rendered ${renderedYears.join(', ')}, expected only ${year}.`);
    }

    await reset.click();
    await waitForNewsCardCount(page, newsBatchSize);
    await assertNewsFiltersReset(page, fixture, `${label} reset after year filter`);

    await athleteFilter.selectOption(targetAthlete.AthleteID);
    await yearFilter.selectOption(year);
    await distanceFilter.selectOption('Marathon');
    await waitForNewsCardCount(page, 0);
    await expectText(
        page,
        '#news-result-summary',
        'No matching milestones.',
        `${label} combined no-match summary`
    );
    await expectText(
        page,
        '#official-result-news',
        'No official result milestones match these filters.',
        `${label} combined no-match state`
    );
    if (!await showOlder.isHidden()) {
        failures.push(`${label}: Show older was visible for a combined filter with no matches.`);
    }

    await reset.click();
    await waitForNewsCardCount(page, newsBatchSize);
    await assertNewsFiltersReset(page, fixture, `${label} final reset`);
    await assertNewsRenderedRowOrder(page, fixture.rows.slice(0, newsBatchSize), mode, `${label} reset latest batch`);

    const currentUrl = new URL(page.url());
    if (currentUrl.searchParams.get('site') !== mode) {
        failures.push(`${label}: filter interactions changed the selected site in "${page.url()}".`);
    }
    const renderedAthleteLinks = page.locator('.news-card h3 a');
    for (let index = 0; index < await renderedAthleteLinks.count(); index += 1) {
        const href = await renderedAthleteLinks.nth(index).getAttribute('href');
        if (new URL(href, preview.baseUrl).searchParams.get('site') !== mode) {
            failures.push(`${label}: filtered athlete link "${href}" lost the selected site mode.`);
        }
    }
}

async function assertNewsFilterOptions(locator, values, label) {
    const expected = [...new Set(values)].sort((a, b) => a.localeCompare(b));
    const actual = (await locator.locator('option').evaluateAll(options =>
        options.map(option => option.value).filter(Boolean)
    )).sort((a, b) => a.localeCompare(b));

    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
        failures.push(`${label}: values were ${actual.join(', ')}, expected ${expected.join(', ')}.`);
    }
}

async function assertNewsFiltersReset(page, fixture, label) {
    for (const selector of ['#news-athlete-filter', '#news-year-filter', '#news-distance-filter']) {
        if (await page.locator(selector).inputValue() !== '') {
            failures.push(`${label}: ${selector} was not cleared.`);
        }
    }

    await expectText(
        page,
        '#news-result-summary',
        `Showing ${newsBatchSize} of ${fixture.rows.length} milestones.`,
        `${label} summary`
    );
    await expectText(
        page,
        '#news-show-older',
        `Show ${newsBatchSize} older milestones`,
        `${label} Show older control`
    );
}

async function assertNewsRenderedRowOrder(page, expectedRows, mode, label) {
    const cards = page.locator('.news-timeline > .news-timeline-item .news-card');
    const cardCount = await cards.count();

    if (cardCount !== expectedRows.length) {
        failures.push(`${label}: rendered ${cardCount} cards, expected ${expectedRows.length}.`);
        return;
    }

    for (let index = 0; index < expectedRows.length; index += 1) {
        const link = cards.nth(index).locator('h3 a');
        const href = await link.getAttribute('href');
        const params = new URL(href, preview.baseUrl).searchParams;
        const actualName = normalizeText(await link.textContent());
        const expectedName = normalizeText(expectedRows[index].AthleteName);

        if (params.get('id') !== expectedRows[index].AthleteID || actualName !== expectedName) {
            failures.push(
                `${label}: card ${index + 1} was ${params.get('id')} / "${actualName}", ` +
                `expected ${expectedRows[index].AthleteID} / "${expectedName}".`
            );
        }
        if (params.get('site') !== mode) {
            failures.push(`${label}: card ${index + 1} link "${href}" did not preserve ${mode}.`);
        }
    }
}

async function waitForNewsCardCount(page, expectedCount) {
    await page.waitForFunction(count =>
        document.querySelectorAll('.news-timeline > .news-timeline-item .news-card').length === count,
        expectedCount
    );
}

async function runNewsEmptyAndUnavailableTests(browserInstance) {
    const cases = [
        {
            mode: 'family',
            viewport: viewports[0],
            status: 200,
            body: `${newsExportHeaders.join(',')}\r\n`,
            expectedText: 'No official result milestones have been exported.',
            expectedClass: 'news-status-empty',
            name: 'header-only'
        },
        {
            mode: 'everyone',
            viewport: viewports[1],
            status: 503,
            body: 'temporarily unavailable',
            expectedText: 'Official result milestones are unavailable right now.',
            expectedClass: 'news-status-error',
            name: 'failed-load'
        }
    ];

    for (const testCase of cases) {
        const { mode, viewport } = testCase;
        const label = `${mode}/${viewport.name} News ${testCase.name}`;
        const selectedFile = `data/${mode}/official_result_news.csv`;
        const otherMode = mode === 'family' ? 'everyone' : 'family';
        const context = await browserInstance.newContext(viewport.contextOptions);
        const page = await context.newPage();
        const requestedPaths = [];
        const pageErrors = [];
        const sameOriginFailures = [];

        page.on('request', request => {
            if (isSameOrigin(request.url())) {
                requestedPaths.push(sameOriginRequestPath(request.url()));
            }
        });
        page.on('pageerror', error => pageErrors.push(error.message));
        page.on('requestfailed', request => {
            if (isSameOrigin(request.url())) {
                sameOriginFailures.push(
                    `${request.url()} failed: ${request.failure()?.errorText || 'unknown error'}`
                );
            }
        });
        page.on('response', response => {
            if (!isSameOrigin(response.url()) || response.status() < 400) return;

            const pathName = sameOriginRequestPath(response.url());
            const expectedFailure =
                pathName === selectedFile &&
                testCase.status >= 400 &&
                response.status() === testCase.status;

            if (!expectedFailure) {
                sameOriginFailures.push(`${response.url()} returned HTTP ${response.status()}`);
            }
        });
        await page.route(`**/${selectedFile}`, route => route.fulfill({
            status: testCase.status,
            contentType: 'text/csv; charset=utf-8',
            body: testCase.body
        }));

        try {
            await page.goto(`${preview.baseUrl}/news.html?site=${mode}`, { waitUntil: 'domcontentloaded' });
            await waitForRenderedNews(page, mode);
            await waitForNetworkToSettle(page);

            await expectText(page, '#official-news-status', testCase.expectedText, label);
            if (!await page.locator('#official-news-status').evaluate(
                (node, expectedClass) => node.classList.contains(expectedClass),
                testCase.expectedClass
            )) {
                failures.push(`${label}: status did not use ${testCase.expectedClass}.`);
            }
            if (await page.locator('.news-card').count() !== 0) {
                failures.push(`${label}: rendered News cards despite the ${testCase.name} state.`);
            }
            if (!await page.locator('#official-news-controls').isHidden()) {
                failures.push(`${label}: filter controls remained visible in the ${testCase.name} state.`);
            }
            if (!await page.locator('#news-show-older').isHidden()) {
                failures.push(`${label}: Show older remained visible in the ${testCase.name} state.`);
            }
            if (normalizeText(await page.locator('#news-result-summary').textContent())) {
                failures.push(`${label}: retained a result summary in the ${testCase.name} state.`);
            }

            const newsRequests = requestedPaths.filter(path => path.endsWith('/official_result_news.csv'));
            if (newsRequests.length !== 1 || newsRequests[0] !== selectedFile) {
                failures.push(
                    `${label}: requested News exports ${newsRequests.join(', ') || '(none)'}, expected only ${selectedFile}.`
                );
            }
            if (requestedPaths.includes(`data/${otherMode}/official_result_news.csv`)) {
                failures.push(`${label}: fell back to the other mode's News export.`);
            }
            if (requestedPaths.includes('data/athlete_results.csv')) {
                failures.push(`${label}: fell back to athlete_results.csv.`);
            }

            await assertResponsiveViewport(page, viewport, label);
            await assertNoHorizontalOverflow(page, label);
        } catch (error) {
            failures.push(`${label}: ${error.message}`);
        } finally {
            for (const error of pageErrors) {
                failures.push(`${label}: JavaScript exception: ${error}`);
            }
            for (const error of sameOriginFailures) {
                failures.push(`${label}: unexpected same-origin request failure: ${error}`);
            }
            await context.close();
        }
    }
}

// news.js has a deliberately narrow fallback for the unlikely case where the
// shared navigation script cannot initialise. An invalid query value must not
// be interpolated into the data path or select Everyone by resemblance.
async function runNewsInvalidSiteFallbackTest(browserInstance) {
    const context = await browserInstance.newContext(viewports[0].contextOptions);
    const page = await context.newPage();
    const fixture = newsFixture('family');
    const requestedPaths = [];
    const label = 'News invalid-site fallback';
    const sameOriginFailures = [];
    const pageErrors = [];

    page.on('request', request => {
        if (isSameOrigin(request.url())) {
            requestedPaths.push(sameOriginRequestPath(request.url()));
        }
    });
    page.on('requestfailed', request => {
        if (isSameOrigin(request.url())) {
            sameOriginFailures.push(
                `${request.url()} failed: ${request.failure()?.errorText || 'unknown error'}`
            );
        }
    });
    page.on('response', response => {
        if (isSameOrigin(response.url()) && response.status() >= 400) {
            sameOriginFailures.push(`${response.url()} returned HTTP ${response.status()}`);
        }
    });
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.route('**/site-navigation.js', route => route.fulfill({
        status: 200,
        contentType: 'text/javascript; charset=utf-8',
        body: '/* shared navigation intentionally unavailable for fallback coverage */'
    }));
    await page.route('**/data/family/official_result_news.csv', route => route.fulfill({
        status: 200,
        contentType: 'text/csv; charset=utf-8',
        body: fixture.csv
    }));

    try {
        await page.goto(`${preview.baseUrl}/news.html?site=..%2Feveryone`, { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('#official-result-news[data-rendered="true"]', { state: 'attached' });
        await page.locator('.news-card').first().waitFor({ state: 'visible' });
        await waitForNetworkToSettle(page);

        const newsRequests = requestedPaths.filter(path => path.endsWith('/official_result_news.csv'));
        if (
            newsRequests.length !== 1 ||
            newsRequests[0] !== 'data/family/official_result_news.csv'
        ) {
            failures.push(
                `${label}: invalid query requested ${newsRequests.join(', ') || '(none)'} instead of the Family fallback.`
            );
        }

        const href = await page.locator('.news-card h3 a').first().getAttribute('href');
        if (new URL(href, preview.baseUrl).searchParams.get('site') !== 'family') {
            failures.push(`${label}: athlete link "${href}" did not use the safe Family fallback.`);
        }
    } catch (error) {
        failures.push(`${label}: ${error.message}`);
    } finally {
        for (const error of pageErrors) {
            failures.push(`${label}: JavaScript exception: ${error}`);
        }
        for (const error of sameOriginFailures) {
            failures.push(`${label}: same-origin request failure: ${error}`);
        }
        await context.close();
    }
}

async function waitForRenderedNews(page, mode) {
    await page.waitForSelector('#official-result-news[data-rendered="true"]', { state: 'attached' });
    await page.waitForSelector('#site-title', { state: 'visible' });
    await page.waitForFunction(expectedMode => {
        const title = document.querySelector('#site-title')?.textContent?.trim() || '';
        const expected = expectedMode === 'everyone'
            ? 'Age-Graded Running Championships'
            : 'Family Running Championships';

        return title === expected;
    }, mode);
}

async function assertNoHorizontalOverflow(page, label) {
    const dimensions = await page.evaluate(() => ({
        clientWidth: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth
    }));

    if (dimensions.scrollWidth > dimensions.clientWidth + 1) {
        failures.push(
            `${label}: page has horizontal overflow (${dimensions.scrollWidth}px > ${dimensions.clientWidth}px).`
        );
    }
}

function newsFixture(mode) {
    const modeLabel = mode === 'everyone' ? 'Everyone' : 'Family';
    const bundleId = `${mode}-synthetic-news-bundle-20260823`;
    const rows = [
        {
            SortOrder: '1',
            SourceRow: '704',
            AthleteID: `${mode}-news-combined`,
            AthleteName: `${modeLabel} Ada & <b data-news-injection>Runner</b>`,
            ResultDate: '22/08/2026',
            Distance: '5 km',
            Time: '00:19:59.125',
            AgeGrade: '78.4%',
            AgeGradeExact: '78.432109%',
            Event: `Harbour, "Gold" <img data-news-injection src=x>\nSecond line`,
            TimeClass: 'Official',
            MilestoneType: 'Age Grade + Raw-Time PB',
            PreviousBestTime: '00:20:00.875',
            TimeImprovementSeconds: '1.75',
            TimeImprovement: '00:00:01.750',
            PreviousBestAgeGrade: '77.9%',
            PreviousBestAgeGradeExact: '77.912345%',
            AgeGradeImprovementExact: '0.519764%',
            AgeGradeImprovement: '+0.52 pp',
            CurrentDistanceRankBefore: '5',
            CurrentDistanceRankAfter: '3',
            CurrentDistanceRankedAthleteCountAfter: '12',
            CurrentDistancePlacesGained: '2',
            CurrentDistanceMedalEntry: 'Bronze',
            CurrentDistanceMedalBefore: '',
            CurrentDistanceMedalAfter: 'Bronze',
            CurrentDistanceDisplacedAthleteID: `${mode}-news-displaced-bronze`,
            CurrentDistanceDisplacedAthleteName: `${modeLabel} Blair`,
            CurrentDistanceDisplacedMedalBefore: 'Bronze',
            CurrentDistanceDisplacedMedalAfter: 'No medal',
            CurrentOverallRankBefore: '5',
            CurrentOverallRankAfter: '2',
            CurrentOverallRankedAthleteCountAfter: '18',
            CurrentOverallPlacesGained: '3',
            CurrentOverallMedalEntry: 'Silver',
            CurrentOverallMedalBefore: '',
            CurrentOverallMedalAfter: 'Silver',
            CurrentOverallDisplacedAthleteID: `${mode}-news-displaced-silver`,
            CurrentOverallDisplacedAthleteName: `${modeLabel} Sam`,
            CurrentOverallDisplacedMedalBefore: 'Silver',
            CurrentOverallDisplacedMedalAfter: 'Bronze',
            AllTimeDistanceRankAfter: '2',
            AllTimeDistanceRankedAthleteCountAfter: '31',
            AllTimeDistanceMedalEntry: 'Silver',
            AllTimeDistanceMedalBefore: '',
            AllTimeDistanceMedalAfter: 'Silver',
            AllTimeDistanceDisplacedAthleteID: `${mode}-news-displaced-alltime-silver`,
            AllTimeDistanceDisplacedAthleteName: `${modeLabel} Drew`,
            AllTimeDistanceDisplacedMedalBefore: 'Silver',
            AllTimeDistanceDisplacedMedalAfter: 'Bronze',
            AllTimeOverallRankBefore: '4',
            AllTimeOverallRankAfter: '1',
            AllTimeOverallRankedAthleteCountAfter: '42',
            AllTimeOverallPlacesGained: '3',
            AllTimeOverallMedalEntry: 'Gold',
            AllTimeOverallMedalBefore: '',
            AllTimeOverallMedalAfter: 'Gold',
            AllTimeOverallDisplacedAthleteID: `${mode}-news-displaced-gold`,
            AllTimeOverallDisplacedAthleteName: `${modeLabel} Alex`,
            AllTimeOverallDisplacedMedalBefore: 'Gold',
            AllTimeOverallDisplacedMedalAfter: 'Silver',
            ExportBundleID: bundleId
        },
        {
            SortOrder: '2',
            SourceRow: '703',
            AthleteID: `${mode}-news-time`,
            AthleteName: `${modeLabel} Ben`,
            ResultDate: '22/08/2026',
            Distance: '10 km',
            Time: '00:39:59.9',
            AgeGrade: '71.0%',
            AgeGradeExact: '70.950001%',
            Event: '',
            TimeClass: 'Official',
            MilestoneType: 'Raw-Time PB',
            PreviousBestTime: '00:40:00.0',
            TimeImprovementSeconds: '0.1',
            TimeImprovement: '00:00:00.1',
            CurrentDistanceRankBefore: '2',
            CurrentDistanceRankAfter: '1',
            CurrentDistanceRankedAthleteCountAfter: '14',
            CurrentDistancePlacesGained: '1',
            CurrentDistanceMedalBefore: 'Silver',
            CurrentDistanceMedalAfter: 'Gold',
            CurrentDistanceDisplacedAthleteID: `${mode}-news-displaced-snapshot-gold`,
            CurrentDistanceDisplacedAthleteName: `${modeLabel} Avery`,
            CurrentDistanceDisplacedMedalBefore: 'Gold',
            CurrentDistanceDisplacedMedalAfter: 'Silver',
            CurrentOverallRankBefore: '6',
            CurrentOverallRankAfter: '3',
            CurrentOverallRankedAthleteCountAfter: '20',
            CurrentOverallPlacesGained: '3',
            CurrentOverallMedalBefore: '',
            CurrentOverallMedalAfter: 'Bronze',
            CurrentOverallDisplacedAthleteID: `${mode}-news-escaped-fixture`,
            CurrentOverallDisplacedAthleteName: '<img data-displacement-injection src=x>',
            CurrentOverallDisplacedMedalBefore: 'Bronze',
            CurrentOverallDisplacedMedalAfter: 'No medal',
            AllTimeDistanceRankBefore: '3',
            AllTimeDistanceRankAfter: '3',
            AllTimeDistanceRankedAthleteCountAfter: '41',
            AllTimeDistancePlacesGained: '0',
            AllTimeDistanceMedalBefore: 'Bronze',
            AllTimeDistanceMedalAfter: 'Bronze',
            AllTimeOverallRankBefore: '9',
            AllTimeOverallRankAfter: '9',
            AllTimeOverallRankedAthleteCountAfter: '55',
            AllTimeOverallPlacesGained: '0',
            AllTimeOverallDisplacedAthleteID: `${mode}-news-omitted-fixture`,
            AllTimeOverallDisplacedAthleteName: 'Omitted Fixture Athlete',
            AllTimeOverallDisplacedMedalBefore: 'Bronze',
            ExportBundleID: bundleId
        },
        {
            SortOrder: '3',
            SourceRow: '699',
            AthleteID: `${mode}-news-age-grade`,
            AthleteName: `${modeLabel} Casey`,
            ResultDate: '21/08/2026',
            Distance: 'Half Marathon',
            Time: '01:30:00',
            AgeGrade: '74.2%',
            AgeGradeExact: '74.20004%',
            Event: 'Riverside Half',
            TimeClass: 'Official',
            MilestoneType: 'Age Grade PB',
            PreviousBestAgeGrade: '74.2%',
            PreviousBestAgeGradeExact: '74.20001%',
            AgeGradeImprovementExact: '0.00003%',
            AgeGradeImprovement: '+<0.01 pp',
            CurrentDistanceRankBefore: '4',
            CurrentDistanceRankAfter: '1',
            CurrentDistanceRankedAthleteCountAfter: '0',
            CurrentDistancePlacesGained: '3',
            CurrentDistanceMedalEntry: 'Gold',
            CurrentDistanceMedalBefore: '',
            CurrentDistanceMedalAfter: 'Gold',
            CurrentDistanceDisplacedAthleteID: `${mode}-news-valid-but-hidden`,
            CurrentDistanceDisplacedAthleteName: `${modeLabel} Rowan`,
            CurrentDistanceDisplacedMedalBefore: 'Gold',
            CurrentDistanceDisplacedMedalAfter: 'Silver',
            CurrentOverallRankBefore: '5',
            CurrentOverallRankAfter: '2',
            CurrentOverallRankedAthleteCountAfter: '22',
            CurrentOverallPlacesGained: '3',
            CurrentOverallMedalEntry: 'Gold<img data-medal-injection src=x>',
            CurrentOverallMedalBefore: 'Silver<img data-medal-snapshot-injection src=x>',
            CurrentOverallMedalAfter: 'Gold',
            AllTimeDistanceRankBefore: '12',
            AllTimeDistanceRankAfter: '10',
            AllTimeDistanceRankedAthleteCountAfter: '24',
            AllTimeDistancePlacesGained: '2',
            AllTimeOverallRankBefore: '30',
            AllTimeOverallRankAfter: '29',
            AllTimeOverallRankedAthleteCountAfter: '48',
            AllTimeOverallPlacesGained: '1',
            ExportBundleID: bundleId
        },
        {
            SortOrder: '4',
            SourceRow: '688',
            AthleteID: `${mode}-news-first-mile`,
            AthleteName: `${modeLabel} Drew`,
            ResultDate: '20/08/2026',
            Distance: '1 Mile',
            Time: '00:05:01.250',
            AgeGrade: '69.8%',
            AgeGradeExact: '69.812345%',
            Event: 'Track opener',
            TimeClass: 'Official',
            MilestoneType: 'First Official Result',
            CurrentOverallRankAfter: '5',
            CurrentOverallRankedAthleteCountAfter: '11',
            AllTimeOverallRankAfter: '8',
            AllTimeOverallRankedAthleteCountAfter: '26',
            ExportBundleID: bundleId
        }
    ];
    const historySpecs = [
        ['19/08/2026', '5 km'],
        ['18/08/2026', '5 km'],
        ['17/08/2026', '5 km'],
        ['16/08/2026', '5 km'],
        ['15/08/2026', '5 km'],
        ['14/08/2026', '5 km'],
        ['13/08/2026', '5 km'],
        ['12/08/2026', '5 km'],
        ['31/12/2025', '5 km'],
        ['30/11/2025', '5 km'],
        ['31/10/2025', '5 km'],
        ['30/09/2025', '5 km'],
        ['31/08/2025', '5 km'],
        ['31/07/2025', '10 km'],
        ['30/06/2025', 'Half Marathon'],
        ['31/05/2025', 'Marathon'],
        ['31/12/2024', '10 Mile'],
        ['30/11/2024', '1 Mile'],
        ['31/10/2024', '5 km'],
        ['30/09/2024', '10 km'],
        ['31/08/2024', 'Half Marathon'],
        ['31/07/2024', '5 Mile']
    ];

    for (const [index, [resultDate, distance]] of historySpecs.entries()) {
        const sortOrder = index + 5;
        const row = {
            SortOrder: String(sortOrder),
            SourceRow: String(688 - sortOrder),
            AthleteID: `${mode}-news-history-${sortOrder}`,
            AthleteName: `${modeLabel} History Runner ${sortOrder}`,
            ResultDate: resultDate,
            Distance: distance,
            Time: `00:30:${String(sortOrder).padStart(2, '0')}`,
            AgeGrade: '65.0%',
            AgeGradeExact: '65.000001%',
            Event: `History checkpoint ${sortOrder}`,
            TimeClass: 'Official',
            MilestoneType: 'First Official Result',
            CurrentOverallRankAfter: String(sortOrder),
            CurrentOverallRankedAthleteCountAfter: String(sortOrder + 4),
            AllTimeOverallRankAfter: String(sortOrder + 5),
            AllTimeOverallRankedAthleteCountAfter: String(sortOrder + 9),
            ExportBundleID: bundleId
        };

        if (!['1 Mile', '5 Mile'].includes(distance)) {
            row.CurrentDistanceRankAfter = String(sortOrder);
            row.CurrentDistanceRankedAthleteCountAfter = String(sortOrder + 4);
            row.AllTimeDistanceRankAfter = String(sortOrder + 3);
            row.AllTimeDistanceRankedAthleteCountAfter = String(sortOrder + 7);
        }

        rows.push(row);
    }

    const dataRows = rows.map(row =>
        newsExportHeaders.map(header => quoteCsvField(row[header] || '')).join(',')
    );

    return {
        bundleId,
        rows,
        csv: `${newsExportHeaders.join(',')}\r\n${dataRows.join('\r\n')}\r\n`
    };
}

async function waitForRenderedChampionship(page, mode) {
    await page.waitForSelector('#site-title', { state: 'visible' });
    await page.waitForSelector('#leaderboards table', { state: 'visible' });
    await page.waitForFunction(expectedMode => {
        const title = document.querySelector('#site-title')?.textContent?.trim() || '';
        const expected = expectedMode === 'everyone'
            ? 'Age-Graded Running Championships'
            : 'Family Running Championships';

        return title === expected;
    }, mode);
}

async function waitForRenderedOverview(page, mode) {
    await page.waitForSelector('#site-title', { state: 'visible' });
    await page.waitForSelector('#overview-dashboard .overview-stat-card', { state: 'visible' });
    await page.waitForSelector('#overview-recent-results .overview-result-card', { state: 'visible' });
    await page.waitForFunction(expectedMode => {
        const title = document.querySelector('#site-title')?.textContent?.trim() || '';
        const expected = expectedMode === 'everyone'
            ? 'Age-Graded Running Championships'
            : 'Family Running Championships';

        return title === expected;
    }, mode);
}

async function waitForRenderedHallOfFame(page, mode) {
    await page.waitForSelector('#site-title', { state: 'visible' });
    await page.waitForSelector('#hall-of-fame .hof-card', { state: 'visible' });
    await page.waitForSelector('#crown-history[data-rendered="true"]');
    await page.waitForFunction(expectedMode => {
        const title = document.querySelector('#site-title')?.textContent?.trim() || '';
        const expected = expectedMode === 'everyone'
            ? 'Age-Graded Running Championships'
            : 'Family Running Championships';

        return title === expected;
    }, mode);
}

async function waitForRenderedRecords(page, mode) {
    await page.waitForSelector('#site-title', { state: 'visible' });
    await page.waitForSelector('#absolute-records[data-rendered="true"]');
    await page.waitForFunction(expectedMode => {
        const title = document.querySelector('#site-title')?.textContent?.trim() || '';
        const expected = expectedMode === 'everyone'
            ? 'Age-Graded Running Championships'
            : 'Family Running Championships';

        return title === expected;
    }, mode);
}

async function waitForRenderedGallery(page, mode) {
    await page.waitForSelector('#site-title', { state: 'visible' });
    await page.waitForFunction(() => {
        const status = document.querySelector('#gallery-status');
        const cards = document.querySelectorAll('#gallery-grid .gallery-card');
        return cards.length > 0 || (status && !status.hidden && !status.textContent.includes('Loading'));
    });
    await page.waitForFunction(expectedMode => {
        const title = document.querySelector('#site-title')?.textContent?.trim() || '';
        const expected = expectedMode === 'everyone'
            ? 'Age-Graded Running Championships'
            : 'Family Running Championships';

        return title === expected;
    }, mode);
}

async function waitForRenderedCalculator(page, mode) {
    await page.waitForSelector('#site-title', { state: 'visible' });
    await page.waitForSelector('#comparison-results[data-rendered="true"]');
    await page.waitForFunction(expectedMode => {
        const title = document.querySelector('#site-title')?.textContent?.trim() || '';
        const expected = expectedMode === 'everyone'
            ? 'Age-Graded Running Championships'
            : 'Family Running Championships';

        return title === expected;
    }, mode);
}

async function assertCalculatorPage(page, mode, viewport, requestedPaths) {
    const context = `${mode}/${viewport.name}`;
    const selectedFile = `data/${mode}/age_grade_standards.csv`;
    const comparisonFile = `data/${mode}/athlete_comparison_targets.csv`;
    const currentChampionshipFile = `data/${mode}/overall-current-official-${mode}.csv`;
    const otherMode = mode === 'family' ? 'everyone' : 'family';
    const otherFile = `data/${otherMode}/age_grade_standards.csv`;
    const otherComparisonFile = `data/${otherMode}/athlete_comparison_targets.csv`;
    const standards = await readCsvObjects(selectedFile);
    const manifest = await readCsvObjects('data/export_manifest.csv');
    const comparisonAvailable = manifest.some(row => row.RelativePath === comparisonFile);
    const comparisonTargets = comparisonAvailable ? await readCsvObjects(comparisonFile) : [];
    const currentChampionshipRows = await readCsvObjects(currentChampionshipFile);

    if (!requestedPaths.includes(selectedFile)) {
        failures.push(`${context}: Calculator did not request ${selectedFile}.`);
    }
    if (!requestedPaths.includes('data/athlete_results.csv')) {
        failures.push(`${context}: Calculator did not request shared athlete names.`);
    }
    if (!requestedPaths.includes('data/export_manifest.csv')) {
        failures.push(`${context}: Calculator did not request the export manifest.`);
    }
    if (!requestedPaths.includes(currentChampionshipFile)) {
        failures.push(`${context}: Calculator did not request the current overall championship for its default rivalry.`);
    }
    if (requestedPaths.includes(otherFile)) {
        failures.push(`${context}: Calculator requested the other site mode's ${otherFile}.`);
    }
    if (comparisonAvailable && !requestedPaths.includes(comparisonFile)) {
        failures.push(`${context}: Calculator did not request the comparison file listed in the current manifest.`);
    }
    if (!comparisonAvailable && requestedPaths.includes(comparisonFile)) {
        failures.push(`${context}: Calculator requested a comparison file absent from the current manifest.`);
    }
    if (requestedPaths.includes(otherComparisonFile)) {
        failures.push(`${context}: Calculator requested the other site mode's comparison file.`);
    }

    const intro = normalizeText(await page.locator('.calculator-hero').textContent());
    const calculatorText = normalizeText(await page.locator('.calculator-page').textContent());
    for (const requiredText of ['Head to Head', 'latest championship export']) {
        if (!intro.includes(requiredText)) {
            failures.push(`${context}: Calculator intro omitted "${requiredText}".`);
        }
    }

    const targetAthlete = page.locator('#target-athlete');
    const targetGrade = page.locator('#target-grade');
    const exportedAthleteIds = [...new Set(standards.map(row => row.AthleteId).filter(Boolean))];

    if (await targetAthlete.count() !== 0 || await targetGrade.count() !== 0) {
        failures.push(`${context}: Calculator retained the removed race-target controls.`);
    }
    if (calculatorText.includes('Build a race target')) {
        failures.push(`${context}: Calculator retained the removed race-target section.`);
    }
    for (const selector of ['#comparison-athlete-a', '#comparison-athlete-b']) {
        if (await page.locator(`${selector} option`).count() !== exportedAthleteIds.length) {
            failures.push(`${context}: Comparison athlete options did not match the selected site's export.`);
        }
    }

    const comparisonA = await page.locator('#comparison-athlete-a').inputValue();
    const comparisonB = await page.locator('#comparison-athlete-b').inputValue();
    const summary = normalizeText(await page.locator('#comparison-summary').textContent());
    const comparisonText = normalizeText(await page.locator('#comparison-results').textContent());

    if (comparisonA === comparisonB) {
        failures.push(`${context}: Challenger and The Standard defaulted to the same athlete.`);
    }
    const expectedRivalry = closestTopFiveRivalry(currentChampionshipRows, new Set(exportedAthleteIds));
    if (expectedRivalry && (
        comparisonA !== expectedRivalry.challengerId ||
        comparisonB !== expectedRivalry.standardId
    )) {
        failures.push(`${context}: Calculator did not default to the closest top-five current championship rivalry.`);
    }
    if (await page.locator('#comparison-grade').count() !== 0) {
        failures.push(`${context}: Comparison retained the removed shared age-grade selector.`);
    }
    if (!summary.includes('challenges') || !summary.includes('official results first and unofficial results below')) {
        failures.push(`${context}: Comparison did not explain the challenger/standard relationship.`);
    }
    if (comparisonAvailable) {
        if (comparisonText.includes('Head-to-head targets are not available in this championship update yet.')) {
            failures.push(`${context}: Comparison rendered unavailable despite a manifest-listed export.`);
        }
        await assertCalculatorComparisonCards(page, comparisonTargets, context);
        const expectedPeriods = comparisonPeriods(comparisonTargets);
        if (await page.locator('input[name="comparison-period"]').count() !== expectedPeriods.length) {
            failures.push(`${context}: Standards-period options did not match the exported comparison periods.`);
        }
    } else if (!comparisonText.includes('Head-to-head targets are not available in this championship update yet.')) {
        failures.push(`${context}: Comparison did not render the current-export unavailable state.`);
    }

    const perMile = page.locator('.site-pace-control').getByRole('button', { name: 'Show pace per mile' });
    const perKm = page.locator('.site-pace-control').getByRole('button', { name: 'Show pace per kilometre' });
    await perMile.click();
    await assertVisiblePaceUnit(page.locator('.calculator-page'), 'mi', `${context} calculator paces`);
    await perKm.click();
}

async function assertAgeGradeCalculatorPage(page, mode, viewport, requestedPaths) {
    const context = `${mode}/${viewport.name} age-grade calculator`;
    const selectedFile = `data/${mode}/age_grade_calculator.csv`;
    const otherMode = mode === 'family' ? 'everyone' : 'family';
    const otherFile = `data/${otherMode}/age_grade_calculator.csv`;
    const rows = await readCsvObjects(selectedFile);
    const athleteIds = [...new Set(rows.map(row => row.AthleteId).filter(Boolean))];
    const distances = [...new Set(rows.map(row => row.Distance).filter(Boolean))];

    if (!requestedPaths.includes(selectedFile)) {
        failures.push(`${context}: did not request ${selectedFile}.`);
    }
    if (requestedPaths.includes(otherFile)) {
        failures.push(`${context}: requested the other site mode's calculator export.`);
    }

    const intro = normalizeText(await page.locator('.calculator-hero').textContent());
    for (const requiredText of ['Calculate your age grade', 'latest workbook export']) {
        if (!intro.includes(requiredText)) {
            failures.push(`${context}: intro omitted "${requiredText}".`);
        }
    }

    if (await page.locator('#age-grade-athlete option').count() !== athleteIds.length) {
        failures.push(`${context}: athlete dropdown did not match the selected site's workbook export.`);
    }
    if (await page.locator('#age-grade-distance option').count() !== distances.length) {
        failures.push(`${context}: distance dropdown did not match the workbook export.`);
    }

    const example = rows.find(row => row.Distance === '5 km') || rows[0];
    if (!example) {
        failures.push(`${context}: calculator export had no example row.`);
        return;
    }

    await page.locator('#age-grade-athlete').selectOption(example.AthleteId);
    await page.locator('#age-grade-distance').selectOption(example.Distance);
    await page.locator('#age-grade-time').fill('2430');
    await page.locator('#age-grade-time').blur();

    const normalizedTime = await page.locator('#age-grade-time').inputValue();
    if (normalizedTime !== '24:30') {
        failures.push(`${context}: compact time 2430 normalized to "${normalizedTime}" instead of "24:30".`);
    }

    const expectedPercentage = `${((Number(example.AgeGradedStandardSeconds) / 1470) * 100).toFixed(2)}%`;
    await expectText(page, '#age-grade-percentage', expectedPercentage, `${context} workbook result`);

    const longRaceExample = rows.find(row => row.Distance === 'Marathon' && row.AthleteId === example.AthleteId)
        || rows.find(row => row.Distance === 'Marathon');
    await page.locator('#age-grade-athlete').selectOption(longRaceExample.AthleteId);
    await page.locator('#age-grade-distance').selectOption(longRaceExample.Distance);
    await page.locator('#age-grade-time').fill('14530.5');
    await page.locator('#age-grade-time').blur();
    if (await page.locator('#age-grade-time').inputValue() !== '1:45:30.5') {
        failures.push(`${context}: compact time 14530.5 did not preserve its optional tenth.`);
    }
    const expectedLongPercentage = `${((Number(longRaceExample.AgeGradedStandardSeconds) / 6330.5) * 100).toFixed(2)}%`;
    await expectText(page, '#age-grade-percentage', expectedLongPercentage, `${context} fractional workbook result`);

    await page.locator('#age-grade-time').fill('14530');
    await page.locator('#age-grade-time').blur();
    if (await page.locator('#age-grade-time').inputValue() !== '1:45:30') {
        failures.push(`${context}: compact time 14530 did not work without the optional tenth.`);
    }

    await page.locator('#age-grade-time').fill('24:99');
    await page.locator('#age-grade-time').blur();
    if (await page.locator('#age-grade-time').getAttribute('aria-invalid') !== 'true') {
        failures.push(`${context}: invalid seconds were not marked invalid.`);
    }
    if (!normalizeText(await page.locator('#age-grade-time-error').textContent())) {
        failures.push(`${context}: invalid time did not render guidance.`);
    }

    const contractStatus = normalizeText(await page.locator('#age-grade-contract-status').textContent());
    if (!contractStatus.includes('Checked against the workbook calculation contract')) {
        failures.push(`${context}: workbook contract confirmation was not shown.`);
    }
}

async function assertCalculatorComparisonCards(page, targets, context) {
    const challengerId = await page.locator('#comparison-athlete-a').inputValue();
    const standardId = await page.locator('#comparison-athlete-b').inputValue();
    const selectedPeriod = await page.locator('input[name="comparison-period"]:checked').inputValue();
    const expectedRows = targets
        .filter(row =>
            row.ChallengerAthleteId === challengerId &&
            row.StandardAthleteId === standardId &&
            comparisonPeriod(row) === selectedPeriod
        )
        .sort((a, b) => {
            const classRank = value => String(value || '').trim().toLowerCase() === 'official' ? 0 : 1;
            return classRank(a.StandardTimeClass) - classRank(b.StandardTimeClass)
                || Number(a.SortOrder) - Number(b.SortOrder);
        });
    const expectedGroups = mergeExpectedComparisonBenchmarks(expectedRows);
    const expectedDistanceCount = new Set(expectedRows.map(row =>
        `${String(row.StandardTimeClass || '').trim().toLowerCase()}|${row.Distance}`
    )).size;
    const cards = page.locator('.comparison-distance-card');
    const benchmarks = page.locator('.comparison-benchmark');
    const sections = page.locator('.comparison-class-section');

    if (!expectedRows.length) {
        failures.push(`${context}: Default challenger/standard pair has no exported comparison rows.`);
        return;
    }
    if (await cards.count() !== expectedDistanceCount) {
        failures.push(`${context}: Comparison distance-card count did not match the selected export rows.`);
    }
    if (await sections.count() !== 2
        || await sections.nth(0).getAttribute('data-time-class') !== 'official'
        || await sections.nth(1).getAttribute('data-time-class') !== 'unofficial') {
        failures.push(`${context}: Comparison did not render official results before unofficial results.`);
    }
    if (await benchmarks.count() !== expectedGroups.length) {
        failures.push(`${context}: Comparison benchmark count did not match the selected export rows.`);
        return;
    }
    if (await page.locator('.comparison-benchmark-type').count() !== expectedRows.length) {
        failures.push(`${context}: Combined comparison rows did not retain every exported benchmark badge.`);
    }

    for (let index = 0; index < expectedGroups.length; index += 1) {
        const group = expectedGroups[index];
        const row = group[0];
        const text = normalizeText(await benchmarks.nth(index).textContent());

        for (const expected of [
            ...group.map(groupRow => groupRow.BenchmarkType),
            row.StandardTime,
            `${row.StandardAgeGrade} age grade`,
            formatWebsiteDate(row.StandardDate),
            row.StandardEvent,
            row.StandardTimeClass,
            row.RequiredTimeToBeat,
            `${row.RequiredPacePerKm} /km`
        ]) {
            if (!text.includes(expected)) {
                failures.push(`${context}: Comparison benchmark ${index + 1} omitted exported value "${expected}".`);
            }
        }
    }
}

function mergeExpectedComparisonBenchmarks(rows) {
    const groups = [];
    const byPerformance = new Map();

    for (const row of rows) {
        const key = JSON.stringify([
            row.StandardTimeClass,
            row.Distance,
            row.StandardTime,
            row.StandardAgeGrade,
            row.StandardDate,
            row.StandardEvent,
            row.RequiredTimeToBeat,
            row.RequiredPacePerKm,
            row.RequiredPacePerMile
        ]);
        if (!byPerformance.has(key)) {
            const group = [];
            byPerformance.set(key, group);
            groups.push(group);
        }
        byPerformance.get(key).push(row);
    }

    return groups;
}

function comparisonPeriod(row) {
    return String(row.Period || '').trim().toLowerCase() === 'current'
        ? 'Current'
        : 'All Time';
}

function comparisonPeriods(rows) {
    const available = new Set(rows.map(comparisonPeriod));
    return ['Current', 'All Time'].filter(period => available.has(period));
}

function closestTopFiveRivalry(rows, availableAthletes) {
    const contenders = rows
        .map(row => ({
            athleteId: row['Athlete ID'],
            rank: Number(row.Rank),
            ageGrade: Number(String(row['Age Graded Score'] || '').replace('%', ''))
        }))
        .filter(contender =>
            availableAthletes.has(contender.athleteId) &&
            Number.isFinite(contender.rank) &&
            contender.rank >= 1 &&
            contender.rank <= 5 &&
            Number.isFinite(contender.ageGrade)
        )
        .sort((a, b) => a.rank - b.rank);
    let closest = null;

    for (let higherIndex = 0; higherIndex < contenders.length; higherIndex += 1) {
        for (let lowerIndex = higherIndex + 1; lowerIndex < contenders.length; lowerIndex += 1) {
            const higher = contenders[higherIndex];
            const lower = contenders[lowerIndex];
            const gap = Math.abs(higher.ageGrade - lower.ageGrade);
            if (!closest || gap < closest.gap || (gap === closest.gap && higher.rank < closest.standardRank)) {
                closest = {
                    challengerId: lower.athleteId,
                    standardId: higher.athleteId,
                    standardRank: higher.rank,
                    gap
                };
            }
        }
    }

    return closest;
}

async function assertOverviewPage(page, mode, viewport, requestedPaths) {
    const context = `${mode}/${viewport.name}`;
    await expectCountAtLeast(page, '#overview-dashboard .overview-stat-card', 4, `${context} overview statistic cards`);
    await expectCountAtLeast(page, '#overview-dashboard .overview-list li', 1, `${context} overview most-active rows`);
    await expectCountAtLeast(page, '#overview-recent-results .overview-result-card', 1, `${context} overview recent results`);

    if (await page.locator('#leaderboards').count() !== 0 || await page.locator('.distance-toggle').count() !== 0) {
        failures.push(`${context}: Overview rendered the full championship catalogue.`);
    }

    if (await page.locator('#hall-of-fame').count() !== 0 || await page.locator('#crown-history').count() !== 0) {
        failures.push(`${context}: Overview rendered Hall of Fame or crown-history sections.`);
    }

    if (await page.locator('.overview-actions').count() !== 0) {
        failures.push(`${context}: Overview rendered the removed championship exploration section.`);
    }

    const bodyText = normalizeText(await page.locator('body').textContent());
    if (bodyText.includes('Explore the championships')) {
        failures.push(`${context}: Overview rendered the removed "Explore the championships" copy.`);
    }

    await assertOverviewRecentResults(page, mode, viewport);
    await assertOverviewActivity(page, mode, viewport);

    const modeRequests = requestedPaths.filter(requestPath =>
        requestPath.startsWith(`data/${mode}/`)
    );
    const forbiddenRequests = modeRequests.filter(requestPath =>
        requestPath.endsWith('/halloffame.csv') ||
        requestPath.endsWith('/crown_history.csv')
    );

    if (forbiddenRequests.length) {
        failures.push(`${context}: Overview requested historical data: ${forbiddenRequests.join(', ')}.`);
    }
}

async function assertOverviewRecentResults(page, mode, viewport) {
    const context = `${mode}/${viewport.name}`;
    const expectedRows = await expectedOverviewRecentRows(mode);
    const cards = page.locator('#overview-recent-results .overview-result-card');
    const cardCount = await cards.count();

    if (cardCount !== expectedRows.length) {
        failures.push(`${context}: rendered ${cardCount} recent result cards, expected ${expectedRows.length}.`);
    }

    const comparableCount = Math.min(cardCount, expectedRows.length);
    for (let index = 0; index < comparableCount; index += 1) {
        const expectedRow = expectedRows[index];
        const text = normalizeText(await cards.nth(index).textContent());
        const expectedValues = [
            expectedRow.Participant,
            formatWebsiteDate(expectedRow.Date),
            expectedRow.Distance,
            expectedRow.Time,
            expectedRow.AgeGrade,
            expectedRow.TimeClass,
            expectedRow.Event
        ].filter(Boolean);

        for (const value of expectedValues) {
            if (!text.includes(normalizeText(value))) {
                failures.push(`${context}: recent result ${index + 1} omitted exported value "${value}".`);
            }
        }
    }

    const renderedText = normalizeText(await page.locator('#overview-recent-results').textContent());
    if (renderedText.includes('Unofficial')) {
        failures.push(`${context}: Overview recent results included an unofficial result.`);
    }

    if (mode === 'family' && (renderedText.includes('Grace Chambers') || renderedText.includes('Jim Chambers'))) {
        failures.push(`${context}: Family Overview recent results included non-family athletes Grace or Jim.`);
    }
}

async function assertOverviewActivity(page, mode, viewport) {
    const context = `${mode}/${viewport.name}`;
    const expectedRows = await expectedOverviewActivityRows(mode);
    const items = page.locator('#overview-dashboard .overview-list li');
    const itemCount = await items.count();

    if (itemCount !== expectedRows.length) {
        failures.push(`${context}: rendered ${itemCount} 12-month activity rows, expected ${expectedRows.length}.`);
    }

    const comparableCount = Math.min(itemCount, expectedRows.length);
    for (let index = 0; index < comparableCount; index += 1) {
        const expectedRow = expectedRows[index];
        const text = normalizeText(await items.nth(index).textContent());
        const expectedText = `${expectedRow.name} ${expectedRow.count} ${expectedRow.count === 1 ? 'run' : 'runs'}`;

        if (!text.includes(expectedText)) {
            failures.push(`${context}: 12-month activity row ${index + 1} was "${text}", expected "${expectedText}".`);
        }
    }

    await expectText(
        page,
        '#most-active-title',
        'Most official runs recorded in the last 12 months',
        `${context} activity window heading`
    );
    await expectText(
        page,
        '#recent-results-title',
        'Most recent official results from the last six months',
        `${context} recent-results window heading`
    );
}

async function assertPrimaryNavigation(page, mode, viewport, activePage) {
    const context = `${mode}/${viewport.name} ${activePage}`;
    const championshipsLabel = activePage === 'athlete'
        ? 'Back to Championships'
        : 'Championships';
    const expected = new Map([
        [championshipsLabel, 'index.html'],
        ['News', 'news.html'],
        ['Hall of Fame', 'hall-of-fame.html'],
        ['Records', 'records.html'],
        ['Celebrity League', 'celebrity-league.html'],
        ['Gallery', 'gallery.html'],
        ['Head to Head', 'calculator.html'],
        ['Calculator', 'age-grade-calculator.html'],
        ['Overview', 'overview.html']
    ]);

    for (const [label, filename] of expected) {
        const link = page.locator('.site-nav').getByRole('link', { name: label, exact: true });
        const count = await link.count();
        if (count !== 1) {
            failures.push(`${context}: expected one ${label} navigation link, found ${count}.`);
            continue;
        }

        const href = await link.getAttribute('href');
        const url = new URL(href, preview.baseUrl);
        if (!url.pathname.endsWith(`/${filename}`) || url.searchParams.get('site') !== mode) {
            failures.push(`${context}: ${label} link "${href}" did not preserve site mode.`);
        }

        const expectedActive = filename === pageFileForKey(activePage);
        const ariaCurrent = await link.getAttribute('aria-current');
        if (expectedActive && ariaCurrent !== 'page') {
            failures.push(`${context}: ${label} link was not marked active.`);
        }
        if (!expectedActive && ariaCurrent === 'page') {
            failures.push(`${context}: ${label} link was incorrectly marked active.`);
        }
    }

    await assertWebsiteDateFormat(page, context);
}

async function assertWebsiteDateFormat(page, context) {
    const bodyText = normalizeText(await page.locator('body').textContent());
    const rawExportedDates = bodyText.match(/\b\d{1,2}\/\d{1,2}\/\d{4}\b/g) || [];

    if (rawExportedDates.length) {
        failures.push(`${context}: displayed unformatted date(s): ${[...new Set(rawExportedDates)].join(', ')}.`);
    }

    const updatedText = normalizeText(await page.locator('#last-updated').textContent());
    const fullDatePattern = /\b\d{1,2} (?:January|February|March|April|May|June|July|August|September|October|November|December) \d{4}\b/;
    if (!fullDatePattern.test(updatedText)) {
        failures.push(`${context}: header update timestamp was not in day Month year format: "${updatedText}".`);
    }
}

async function assertNoModeSwitch(page, mode, viewport, pageKey) {
    const context = `${mode}/${viewport.name} ${pageKey}`;
    const switchLinks = await page.locator('.site-mode-link').count();
    const badgeCount = await page.locator('.site-mode-badge').count();

    if (switchLinks !== 0) {
        failures.push(`${context}: rendered ${switchLinks} Family/Everyone switch link(s).`);
    }

    if (badgeCount !== 0) {
        failures.push(`${context}: rendered ${badgeCount} redundant current-site badge(s).`);
    }

    const expectedLabel = mode === 'everyone' ? 'Everyone' : 'Family';
    const subtitleLabel = normalizeText(await page.locator('#site-mode-label').textContent());
    if (!subtitleLabel.includes(expectedLabel)) {
        failures.push(`${context}: site subtitle was "${subtitleLabel}", expected ${expectedLabel}.`);
    }
}

async function waitForRenderedAgeGradeCalculator(page, mode) {
    await page.waitForSelector('#site-title', { state: 'visible' });
    await page.waitForFunction(() => {
        const input = document.querySelector('#age-grade-time');
        const status = document.querySelector('#age-grade-contract-status')?.textContent || '';
        return input && !input.disabled && status.includes('Checked against');
    });
    await page.waitForFunction(expectedMode => {
        const title = document.querySelector('#site-title')?.textContent?.trim() || '';
        const expected = expectedMode === 'everyone'
            ? 'Age-Graded Running Championships'
            : 'Family Running Championships';

        return title === expected;
    }, mode);
}

async function assertSitePaceToggle(page, mode, viewport) {
    const context = `${mode}/${viewport.name} site pace toggle`;
    const control = page.locator('.site-pace-control');
    const perKm = control.getByRole('button', { name: 'Show pace per kilometre' });
    const perMile = control.getByRole('button', { name: 'Show pace per mile' });

    await assertVisiblePaceUnit(page.locator('#leaderboards'), 'km', context);

    await perMile.click();
    if (await perMile.getAttribute('aria-pressed') !== 'true') {
        failures.push(`${context}: /mi was not selected after using the site-wide control.`);
    }
    await assertVisiblePaceUnit(page.locator('#leaderboards'), 'mi', context);

    await perKm.click();
    if (await perKm.getAttribute('aria-pressed') !== 'true') {
        failures.push(`${context}: /km was not restored after using the site-wide control.`);
    }
    await assertVisiblePaceUnit(page.locator('#leaderboards'), 'km', context);
}

async function assertVisiblePaceUnit(root, unit, context) {
    const otherUnit = unit === 'km' ? 'mi' : 'km';
    const visiblePaces = await root.locator('.pace-display').evaluateAll(elements =>
        elements
            .filter(element => !element.hidden && element.offsetParent !== null)
            .map(element => element.textContent.trim())
    );

    if (!visiblePaces.some(text => text.endsWith(`/${unit}`))) {
        failures.push(`${context}: no visible /${unit} pace values were rendered.`);
    }

    if (visiblePaces.some(text => text.endsWith(`/${otherUnit}`))) {
        failures.push(`${context}: /${otherUnit} pace values remained visible while /${unit} was selected.`);
    }
}

async function assertNavigationBetweenPublicPages(page, mode, viewport) {
    const context = `${mode}/${viewport.name}`;
    const targets = [
        { label: 'Hall of Fame', pageKey: 'hall-of-fame', waitFor: waitForRenderedHallOfFame },
        { label: 'Records', pageKey: 'records', waitFor: waitForRenderedRecords },
        { label: 'Gallery', pageKey: 'gallery', waitFor: waitForRenderedGallery },
        { label: 'Head to Head', pageKey: 'head-to-head', waitFor: waitForRenderedCalculator },
        { label: 'Calculator', pageKey: 'calculator', waitFor: waitForRenderedAgeGradeCalculator },
        { label: 'Overview', pageKey: 'overview', waitFor: waitForRenderedOverview },
        { label: 'Championships', pageKey: 'championships', waitFor: waitForRenderedChampionship }
    ];

    for (const target of targets) {
        const link = page.locator('.site-nav').getByRole('link', { name: target.label, exact: true });
        await Promise.all([
            page.waitForURL(url =>
                url.pathname.endsWith(`/${pageFileForKey(target.pageKey)}`) &&
                url.searchParams.get('site') === mode
            ),
            link.click()
        ]);
        await target.waitFor(page, mode);
        await waitForNetworkToSettle(page);
        await assertPrimaryNavigation(page, mode, viewport, target.pageKey);
    }

    if (new URL(page.url()).searchParams.get('site') !== mode) {
        failures.push(`${context}: page navigation did not preserve site mode.`);
    }
}

async function capturePageScreenshot(page, mode, viewport, pageKey, waitForPage) {
    await page.goto(`${preview.baseUrl}/${pageFileForKey(pageKey)}?site=${mode}`, { waitUntil: 'domcontentloaded' });
    await waitForPage(page, mode);
    await waitForNetworkToSettle(page);
    await page.screenshot({
        path: path.join(artifactsDir, `${mode}-${pageKey}-${viewport.name}.png`),
        fullPage: true,
        scale: 'css'
    });
}

function pageFileForKey(pageKey) {
    if (pageKey === 'news') return 'news.html';
    if (pageKey === 'hall-of-fame') return 'hall-of-fame.html';
    if (pageKey === 'overview') return 'overview.html';
    if (pageKey === 'records') return 'records.html';
    if (pageKey === 'gallery') return 'gallery.html';
    if (pageKey === 'head-to-head') return 'calculator.html';
    if (pageKey === 'calculator') return 'age-grade-calculator.html';
    if (pageKey === 'athlete') return 'athlete.html';

    return 'index.html';
}

async function assertGalleryPage(page, mode, viewport, requestedPaths) {
    const context = `${mode}/${viewport.name}`;
    const expectedFile = `gallery-data/${mode}.json`;
    const suppressionFile = 'gallery-data/hidden-athlete-ids.json';
    const otherMode = mode === 'family' ? 'everyone' : 'family';
    const otherFile = `gallery-data/${otherMode}.json`;
    const visibleItems = await readVisibleGalleryItems(mode);

    if (!requestedPaths.includes(expectedFile)) {
        failures.push(`${context}: Gallery did not request ${expectedFile}.`);
    }
    if (requestedPaths.includes(otherFile)) {
        failures.push(`${context}: Gallery requested the other site mode's ${otherFile}.`);
    }
    if (!requestedPaths.includes(suppressionFile)) {
        failures.push(`${context}: Gallery did not request the shared person-tag suppression list.`);
    }

    const cards = page.locator('#gallery-grid .gallery-card');
    const cardCount = await cards.count();

    if (cardCount !== visibleItems.length) {
        failures.push(`${context}: Gallery rendered ${cardCount} cards, expected ${visibleItems.length} after tag suppression.`);
    }

    if (!visibleItems.length) {
        await expectText(
            page,
            '#gallery-status',
            'The gallery is ready for its first approved race moment. Photographs and videos will appear here after they have been reviewed for publication.',
            `${context} gallery empty state`
        );

        if (!await page.locator('#gallery-filters').isHidden()) {
            failures.push(`${context}: Gallery showed filters with no published items.`);
        }
        return;
    }

    if (await page.locator('#gallery-filters').isHidden()) {
        failures.push(`${context}: Gallery hid its filters despite having published items.`);
    }
}

async function assertAbsoluteRecordsPage(page, mode, viewport, requestedPaths) {
    const context = `${mode}/${viewport.name}`;
    const file = `data/${mode}/absolute_records.csv`;
    const otherMode = mode === 'family' ? 'everyone' : 'family';
    const otherFile = `data/${otherMode}/absolute_records.csv`;

    if (!requestedPaths.includes('data/export_manifest.csv')) {
        failures.push(`${context}: records page did not request the export manifest.`);
    }

    if (requestedPaths.includes(otherFile)) {
        failures.push(`${context}: records page requested the other site mode's ${otherFile}.`);
    }

    const intro = normalizeText(await page.locator('.page-intro').textContent());
    for (const requiredText of ['Absolute fastest-time records', 'without age grading']) {
        if (!intro.includes(requiredText)) {
            failures.push(`${context}: records page intro omitted "${requiredText}".`);
        }
    }

    if (!await publicCsvExists(file)) {
        if (requestedPaths.includes(file)) {
            failures.push(`${context}: records page requested ${file} before it exists in the tracked manifest.`);
        }
        await expectText(
            page,
            '#absolute-records .absolute-records-empty',
            'No absolute records have been exported yet.',
            `${context} records empty state`
        );
        return;
    }

    const rows = await readCsvObjects(file);
    if (!requestedPaths.includes(file)) {
        failures.push(`${context}: records page did not request ${file}.`);
    }

    const cards = page.locator('#absolute-records .absolute-record-card');
    const cardCount = await cards.count();
    if (cardCount !== rows.length) {
        failures.push(`${context}: rendered ${cardCount} absolute record cards, expected ${rows.length}.`);
    }

    const groupLabels = await page.$$eval('.absolute-records-group h3', nodes =>
        nodes.map(node => node.textContent.trim())
    );
    const expectedGroups = expectedAbsoluteRecordGroups(rows);
    if (groupLabels.join('|') !== expectedGroups.join('|')) {
        failures.push(
            `${context}: records page groups were ${groupLabels.join(', ')}, expected ${expectedGroups.join(', ')} in exported order.`
        );
    }

    const displayRows = sortAbsoluteRecordRowsForDisplay(rows);
    const comparableCount = Math.min(cardCount, rows.length);
    for (let index = 0; index < comparableCount; index += 1) {
        await assertRenderedAbsoluteRecord(cards.nth(index), displayRows[index], mode, `${context} record ${index + 1}`);
    }
}

// Display order is exported order, nothing more. This used to reimplement the
// page's Women-before-Men group override, which meant the test protected the
// very behaviour that reversed the workbook's export. Audit finding P2-01.
function sortAbsoluteRecordRowsForDisplay(rows) {
    return [...rows].sort((a, b) => Number(a.SortOrder || 999) - Number(b.SortOrder || 999));
}

// Derived from the export rather than restated, so this cannot become a second
// hardcoded copy of the workbook-owned matrix.
function expectedAbsoluteRecordGroups(rows) {
    const groups = [];

    for (const row of sortAbsoluteRecordRowsForDisplay(rows)) {
        const group = String(row.RecordGroup || '').trim();

        if (group && !groups.includes(group)) {
            groups.push(group);
        }
    }

    return groups;
}

async function assertRenderedAbsoluteRecord(card, row, mode, context) {
    const text = normalizeText(await card.textContent());
    const expectedValues = [
        row.RecordTitle,
        row.Distance,
        row.Participant,
        row.Time,
        formatWebsiteDate(row.Date),
        row.Event,
        row.TimeClass,
        row.AgeClass,
        row.AgeGrade
    ].filter(Boolean);

    for (const value of expectedValues) {
        if (!text.includes(normalizeText(value))) {
            failures.push(`${context}: omitted exported value "${value}".`);
        }
    }

    const isEmpty = String(row.Participant || '').toLowerCase().includes('no eligible') ||
        String(row.Participant || '').toLowerCase().includes('vacant');
    const links = card.locator('a[href^="athlete.html?id="]');
    const linkCount = await links.count();

    if (row['Athlete ID'] && !isEmpty) {
        if (linkCount !== 1) {
            failures.push(`${context}: expected one athlete link for ${row['Athlete ID']}.`);
        } else {
            const href = await links.first().getAttribute('href');
            const params = new URL(href, preview.baseUrl).searchParams;

            if (params.get('id') !== row['Athlete ID'] || params.get('site') !== mode) {
                failures.push(`${context}: athlete link "${href}" did not preserve athlete ID and site mode.`);
            }
        }
    } else if (linkCount !== 0) {
        failures.push(`${context}: rendered an athlete link without an exported athlete ID.`);
    }
}

async function assertCrownHistory(page, mode, viewport, requestedPaths) {
    const file = `data/${mode}/crown_history.csv`;
    const otherMode = mode === 'family' ? 'everyone' : 'family';
    const otherFile = `data/${otherMode}/crown_history.csv`;
    const rows = await readCsvObjects(file);
    const crownOrder = ['Overall', 'Marathon', 'Half Marathon', '10 Mile', '10 km', '5 km'];
    const expectedGroups = crownOrder.filter(distance => rows.some(row => row.Distance === distance));
    const context = `${mode}/${viewport.name}`;

    if (!requestedPaths.includes(file)) {
        failures.push(`${context}: timeline did not request ${file}.`);
    }

    if (requestedPaths.includes(otherFile)) {
        failures.push(`${context}: timeline requested the other site mode's ${otherFile}.`);
    }

    const intro = normalizeText(await page.locator('.crown-history-intro').textContent());
    for (const requiredText of ['All-Time Official', 'Current/12-Month', 'unofficial', 'all-results']) {
        if (!intro.includes(requiredText)) {
            failures.push(`${context}: crown history scope explanation omitted "${requiredText}".`);
        }
    }

    if (!rows.length) {
        await expectText(
            page,
            '#crown-history .crown-history-empty',
            'No All-Time Official crown progression has been exported.',
            `${context} crown history empty state`
        );
        return;
    }

    const actualGroups = await page.$$eval('.crown-history-distance', nodes =>
        nodes.map(node => node.textContent.trim())
    );
    if (JSON.stringify(actualGroups) !== JSON.stringify(expectedGroups)) {
        failures.push(`${context}: crown groups were ${actualGroups.join(', ')}, expected ${expectedGroups.join(', ')}.`);
    }

    const entries = page.locator('.crown-history-item');
    const entryCount = await entries.count();
    if (entryCount !== rows.length) {
        failures.push(`${context}: rendered ${entryCount} crown transitions, expected ${rows.length}.`);
    }

    const comparableCount = Math.min(entryCount, rows.length);
    for (let index = 0; index < comparableCount; index += 1) {
        const row = rows[index];
        const entry = entries.nth(index);
        const text = normalizeText(await entry.textContent());
        const requiredValues = [
            formatWebsiteDate(row.EffectiveDate),
            row.AthleteName,
            row.Time,
            row.AgeGrade,
            row.Event,
            row.PreviousAthleteName,
            row.PreviousTime,
            row.PreviousAgeGrade,
            row.ChangeReason
        ].filter(Boolean);

        for (const value of requiredValues) {
            if (!text.includes(normalizeText(value))) {
                failures.push(`${context}: transition ${index + 1} omitted exported value "${value}".`);
            }
        }

        await assertTimelineAthleteLink(
            entry.locator('.crown-history-holder'),
            row.AthleteID,
            mode,
            `${context} transition ${index + 1} holder`
        );

        const hasPreviousValues = [
            row.PreviousAthleteID,
            row.PreviousAthleteName,
            row.PreviousTime,
            row.PreviousAgeGrade
        ].some(Boolean);
        const previous = entry.locator('.crown-history-previous');

        if (hasPreviousValues) {
            if (await previous.count() !== 1) {
                failures.push(`${context}: transition ${index + 1} omitted previous-holder details.`);
            } else {
                await assertTimelineAthleteLink(
                    previous,
                    row.PreviousAthleteID,
                    mode,
                    `${context} transition ${index + 1} previous holder`
                );
            }
        } else if (await previous.count() !== 0) {
            failures.push(`${context}: transition ${index + 1} rendered unavailable previous-holder details.`);
        }

        const eventCount = await entry.locator('.crown-history-event').count();
        if (Boolean(row.Event) !== Boolean(eventCount)) {
            failures.push(`${context}: transition ${index + 1} did not preserve Event availability.`);
        }
    }

    const toggles = page.locator('.crown-history-toggle');
    const defaultDistance = expectedGroups.includes('Overall') ? 'Overall' : expectedGroups[0];
    const firstToggleText = normalizeText(await toggles.first().textContent());
    const firstExpanded = await toggles.first().getAttribute('aria-expanded');

    if (!firstToggleText.includes(defaultDistance) || firstExpanded !== 'true') {
        failures.push(`${context}: expected ${defaultDistance} to be the default expanded crown group.`);
    }

    if (await toggles.count() > 1) {
        const closedToggle = toggles.nth(1);
        const contentId = await closedToggle.getAttribute('aria-controls');
        const content = page.locator(`#${contentId}`);

        if (await closedToggle.getAttribute('aria-expanded') !== 'false' || !await content.isHidden()) {
            failures.push(`${context}: non-default crown group was not initially collapsed.`);
        }

        await closedToggle.click();
        if (await closedToggle.getAttribute('aria-expanded') !== 'true' || !await content.isVisible()) {
            failures.push(`${context}: crown group did not expand.`);
        }

        await closedToggle.click();
        if (await closedToggle.getAttribute('aria-expanded') !== 'false' || !await content.isHidden()) {
            failures.push(`${context}: crown group did not collapse.`);
        }
    }

    const overflow = await page.evaluate(() => {
        const clientWidth = document.documentElement.clientWidth;
        const scrollWidth = document.documentElement.scrollWidth;
        const contributors = [...document.querySelectorAll('body *')]
            .map(element => {
                const bounds = element.getBoundingClientRect();
                return {
                    element: `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ''}${element.classList.length ? `.${[...element.classList].join('.')}` : ''}`,
                    right: Math.round(bounds.right),
                    width: Math.round(bounds.width)
                };
            })
            .filter(item => item.right > clientWidth + 1)
            .sort((a, b) => b.right - a.right)
            .slice(0, 4);

        return { clientWidth, scrollWidth, contributors };
    });
    if (overflow.scrollWidth > overflow.clientWidth + 1) {
        failures.push(
            `${context}: page has horizontal overflow (${overflow.scrollWidth}px > ${overflow.clientWidth}px); ` +
            `contributors: ${overflow.contributors.map(item => `${item.element} right=${item.right} width=${item.width}`).join(', ')}.`
        );
    }
}

async function assertTimelineAthleteLink(locator, athleteId, mode, label) {
    const links = locator.locator('a[href^="athlete.html?id="]');
    const linkCount = await links.count();

    if (!athleteId) {
        if (linkCount > 0) {
            failures.push(`${label}: rendered a profile link without an exported athlete ID.`);
        }
        return;
    }

    if (linkCount !== 1) {
        failures.push(`${label}: expected one profile link for exported athlete ID "${athleteId}".`);
        return;
    }

    const href = await links.first().getAttribute('href');
    const params = new URL(href, preview.baseUrl).searchParams;

    if (params.get('id') !== athleteId || params.get('site') !== mode) {
        failures.push(`${label}: profile link "${href}" did not preserve athlete ID and site mode.`);
    }
}

async function runCrownHistoryEdgeCaseTests(browserInstance) {
    const header = 'Distance,CrownScope,EffectiveDate,AthleteID,AthleteName,Time,AgeGrade,Event,PreviousAthleteID,PreviousAthleteName,PreviousTime,PreviousAgeGrade,ChangeReason';

    await withSyntheticCrownHistory(browserInstance, `${header}\r\n`, async page => {
        await expectText(
            page,
            '#crown-history .crown-history-empty',
            'No All-Time Official crown progression has been exported.',
            'header-only crown history empty state'
        );
        if (await page.locator('.crown-history-group').count() !== 0) {
            failures.push('crown-history edge case: header-only export rendered a timeline group.');
        }
    });

    const syntheticRows = [
        header,
        'Overall,All-Time Official,01/01/2020,,Legacy Runner,00:20:00,70.0%,"Legacy ""Road"", Series",,,,,Initial qualifying holder',
        'Overall,All-Time Official,02/01/2021,current-runner,Current Runner,00:19:00,72.0%,,,Legacy Runner,,69.0%,Transferred from Legacy Runner; previous-holder data incomplete'
    ].join('\r\n');

    await withSyntheticCrownHistory(browserInstance, syntheticRows, async page => {
        const entries = page.locator('.crown-history-item');
        if (await entries.count() !== 2) {
            failures.push('crown-history edge case: partial legacy export did not render two transitions.');
            return;
        }

        if (await entries.nth(0).locator('.crown-history-holder a').count() !== 0) {
            failures.push('crown-history edge case: missing new-holder ID rendered a profile link.');
        }

        const firstEvent = normalizeText(await entries.nth(0).locator('.crown-history-event').textContent());
        if (!firstEvent.includes('Legacy "Road", Series')) {
            failures.push('crown-history edge case: quoted Event text was not preserved.');
        }

        const previous = entries.nth(1).locator('.crown-history-previous');
        if (await previous.locator('a').count() !== 0) {
            failures.push('crown-history edge case: missing previous-holder ID rendered a profile link.');
        }

        const previousText = normalizeText(await previous.textContent());
        if (!previousText.includes('Legacy Runner') || !previousText.includes('69.0%') || previousText.includes('Time:')) {
            failures.push('crown-history edge case: partial previous-holder fields were not rendered selectively.');
        }

        if (await entries.nth(1).locator('.crown-history-event').count() !== 0) {
            failures.push('crown-history edge case: unavailable Event rendered an empty field.');
        }
    });

    // A quoted field is allowed to contain a newline, and the file is allowed to
    // mix CRLF and LF. Both used to split a single exported row into several
    // malformed ones before the page ever saw it.
    const multilineRows =
        `${header}\r\n` +
        'Overall,All-Time Official,01/01/2020,legacy-runner,Legacy Runner,00:20:00,70.0%,"Legacy ""Road"", Series",,,,,' +
        '"Initial qualifying holder\nrecorded across two lines"\n' +
        'Overall,All-Time Official,02/01/2021,current-runner,Current Runner,00:19:00,72.0%,Winter Series,,Legacy Runner,,69.0%,Transferred from Legacy Runner\r\n';

    await withSyntheticCrownHistory(browserInstance, multilineRows, async page => {
        const entries = page.locator('.crown-history-item');

        if (await entries.count() !== 2) {
            failures.push(
                `crown-history edge case: quoted multiline export rendered ${await entries.count()} transitions, expected 2.`
            );
            return;
        }

        const reason = normalizeText(await entries.nth(0).locator('.crown-history-reason').textContent());
        if (reason !== 'Initial qualifying holder recorded across two lines') {
            failures.push(`crown-history edge case: quoted multiline field rendered as "${reason}".`);
        }

        const event = normalizeText(await entries.nth(0).locator('.crown-history-event').textContent());
        if (!event.includes('Legacy "Road", Series')) {
            failures.push('crown-history edge case: quoted comma and escaped quotes were not preserved.');
        }

        const secondReason = normalizeText(await entries.nth(1).locator('.crown-history-reason').textContent());
        if (secondReason !== 'Transferred from Legacy Runner') {
            failures.push(`crown-history edge case: the row after an LF break rendered as "${secondReason}".`);
        }
    });
}

async function withSyntheticCrownHistory(browserInstance, csvText, assertion) {
    const context = await browserInstance.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();

    await page.route('**/data/family/crown_history.csv', route =>
        route.fulfill({
            status: 200,
            contentType: 'text/csv',
            body: csvText
        })
    );

    try {
        await page.goto(`${preview.baseUrl}/hall-of-fame.html?site=family`, { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('#crown-history[data-rendered="true"]');
        await assertion(page);
    } catch (error) {
        failures.push(`crown-history edge case: ${error.message}`);
    } finally {
        await context.close();
    }
}

async function runAbsoluteRecordsEdgeCaseTests(browserInstance) {
    const manifest = [
        'ExportBundleID,ExportedAtUTC,SchemaVersion,Scope,RelativePath,DataRowCount',
        '20990101T010203004Z-A1B2C3D4,2099-01-01T01:02:03.004Z,1.0,family,data/family/absolute_records.csv,3'
    ].join('\r\n');
    const records = [
        'SortOrder,RecordGroup,RecordTitle,Sex,Distance,ResultDistance,Participant,Athlete ID,Time,Date,Event,TimeClass,AgeClass,AgeGrade,SourceRow,ExportBundleID',
        '10,Men,Men\'s 5 km record,Men,5 km,5 km,Fast Runner,fast-runner,00:18:00,01/01/2024,New Year 5k,Official,M30,70.0%,12,20990101T010203004Z-A1B2C3D4',
        '20,Men,Men\'s 10 km record,Men,10 km,10 km,No eligible result,,,,,Official,,,,20990101T010203004Z-A1B2C3D4',
        '110,Women,Women\'s Half Marathon record,Women,Half Marathon,H. Mar,Swift Runner,,01:40:00,02/02/2024,Winter Half,Official,F25,65.0%,13,20990101T010203004Z-A1B2C3D4'
    ].join('\r\n');

    await withSyntheticAbsoluteRecords(browserInstance, manifest, records, async page => {
        const cards = page.locator('#absolute-records .absolute-record-card');
        if (await cards.count() !== 3) {
            failures.push('absolute-records edge case: expected three rendered record cards.');
            return;
        }

        const groups = await page.$$eval('.absolute-records-group h3', nodes =>
            nodes.map(node => node.textContent.trim())
        );
        // The fixture exports SortOrder 10 and 20 for Men and 110 for Women, so
        // exported order is Men then Women. Card indexes below follow from that.
        if (groups.join('|') !== 'Men|Women') {
            failures.push(`absolute-records edge case: groups were ${groups.join(', ')}, expected Men, Women.`);
        }

        await assertRenderedAbsoluteRecord(
            cards.nth(0),
            {
                RecordTitle: "Men's 5 km record",
                Distance: '5 km',
                Participant: 'Fast Runner',
                'Athlete ID': 'fast-runner',
                Time: '00:18:00',
                Date: '01/01/2024',
                Event: 'New Year 5k',
                TimeClass: 'Official',
                AgeClass: 'M30',
                AgeGrade: '70.0%'
            },
            'family',
            'absolute-records edge case linked record'
        );

        const emptyText = normalizeText(await cards.nth(1).textContent());
        if (!emptyText.includes('No eligible result') || !emptyText.includes("Men's 10 km record")) {
            failures.push('absolute-records edge case: empty exported record did not render its vacant state.');
        }
        if (await cards.nth(1).locator('a').count() !== 0) {
            failures.push('absolute-records edge case: empty exported record rendered an athlete link.');
        }
        if (await cards.nth(2).locator('a').count() !== 0) {
            failures.push('absolute-records edge case: missing athlete ID rendered an athlete link.');
        }

        await assertVisiblePaceUnit(page.locator('#absolute-records'), 'km', 'absolute-records edge case paces');
    });
}

async function withSyntheticAbsoluteRecords(browserInstance, manifestText, recordsText, assertion) {
    const context = await browserInstance.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    const requestedPaths = [];

    await page.route('**/data/export_manifest.csv', route =>
        route.fulfill({
            status: 200,
            contentType: 'text/csv',
            body: `${manifestText}\r\n`
        })
    );
    await page.route('**/data/family/absolute_records.csv', route =>
        route.fulfill({
            status: 200,
            contentType: 'text/csv',
            body: `${recordsText}\r\n`
        })
    );
    await page.route('**/data/everyone/absolute_records.csv', route =>
        route.abort()
    );
    page.on('request', request => {
        if (isSameOrigin(request.url())) {
            requestedPaths.push(sameOriginRequestPath(request.url()));
        }
    });

    try {
        await page.goto(`${preview.baseUrl}/records.html?site=family`, { waitUntil: 'domcontentloaded' });
        await waitForRenderedRecords(page, 'family');
        await waitForNetworkToSettle(page);

        if (!requestedPaths.includes('data/family/absolute_records.csv')) {
            failures.push('absolute-records edge case: did not request the selected site records CSV.');
        }
        if (requestedPaths.includes('data/everyone/absolute_records.csv')) {
            failures.push('absolute-records edge case: requested the other site records CSV.');
        }

        await assertion(page);
    } catch (error) {
        failures.push(`absolute-records edge case: ${error.message}`);
    } finally {
        await context.close();
    }
}

// Every value on a championship page comes from an exported CSV, so an exported
// value that reaches the page as markup is the whole attack surface. This drives
// hostile text through the leaderboard headings, table headers, and both the
// linked and unlinked participant paths, and proves it is rendered as text and
// never executed.
async function runHostileExportedValueTests(browserInstance) {
    const bundleId = '20990101T010203004Z-A1B2C3D4';
    const scriptProbe = 'window.__exportedValueScriptRan = true';
    const hostileDistance = `<img src=x onerror="${scriptProbe}">10 km`;
    const hostileTitle = `</h4><img src=x onerror="${scriptProbe}">Hostile Champions`;
    const hostileHeader = `<img src=x onerror="${scriptProbe}">Notes`;
    const hostileParticipant = `<script>${scriptProbe}</script>Linked Runner`;
    const hostileUnlinkedParticipant = `<svg onload="${scriptProbe}"></svg>Unlinked Runner`;
    const webtables = [
        'SortOrder,TimeClass,DisplayDistance,DisplayTitle,DisplayDescription,FileName,Enabled,ExportBundleID',
        [
            '110',
            'Official',
            quoteCsvField(hostileDistance),
            quoteCsvField(hostileTitle),
            'Hostile description',
            'hostile-current-official-family.csv',
            'TRUE',
            bundleId
        ].join(',')
    ].join('\r\n');
    const leaderboard = [
        [
            'Rank',
            'Participant',
            'Race Year',
            'Time Class',
            'SexAgeEvent',
            'Time',
            'Age Graded Score',
            'Age Graded Category',
            'Athlete ID',
            quoteCsvField(hostileHeader),
            'ExportBundleID'
        ].join(','),
        [
            '1',
            quoteCsvField(hostileParticipant),
            '2026',
            'Official',
            'M40|10 km',
            '00:40:00',
            '70.0%',
            'Club',
            'hostile-runner',
            'first note',
            bundleId
        ].join(','),
        [
            '2',
            quoteCsvField(hostileUnlinkedParticipant),
            '2026',
            'Official',
            'M45|10 km',
            '00:41:00',
            '69.0%',
            'Club',
            '',
            'second note',
            bundleId
        ].join(',')
    ].join('\r\n');

    const context = await browserInstance.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    await page.route('**/data/family/webtables.csv', route =>
        route.fulfill({ status: 200, contentType: 'text/csv', body: `${webtables}\r\n` })
    );
    await page.route('**/data/family/hostile-current-official-family.csv', route =>
        route.fulfill({ status: 200, contentType: 'text/csv', body: `${leaderboard}\r\n` })
    );

    try {
        await page.goto(`${preview.baseUrl}/championships.html?site=family`, { waitUntil: 'domcontentloaded' });
        await page.locator('.distance-toggle').first().waitFor({ state: 'visible' });

        const toggle = page.locator('.distance-toggle').first();
        const toggleText = await toggle.textContent();

        if (!toggleText.includes(hostileDistance)) {
            failures.push('hostile exported value: DisplayDistance was not rendered as literal text in its heading.');
        }
        if (await toggle.locator('img').count() !== 0) {
            failures.push('hostile exported value: DisplayDistance produced an element inside its heading.');
        }

        await toggle.click();
        await page.locator('#leaderboards table').first().waitFor({ state: 'visible' });
        await waitForNetworkToSettle(page);

        const leaderboardText = await page.locator('#leaderboards').textContent();

        for (const [label, expected] of [
            ['DisplayTitle', hostileTitle],
            ['table header', hostileHeader],
            ['linked participant', hostileParticipant],
            ['unlinked participant', hostileUnlinkedParticipant]
        ]) {
            if (!leaderboardText.includes(expected)) {
                failures.push(`hostile exported value: ${label} was not rendered as literal text.`);
            }
        }

        for (const selector of ['#leaderboards img', '#leaderboards script', '#leaderboards svg']) {
            if (await page.locator(selector).count() !== 0) {
                failures.push(`hostile exported value: "${selector}" was created from an exported CSV value.`);
            }
        }

        // The clinching assertion: the injected handlers never ran. Element
        // absence alone would not catch a payload that executed and removed
        // itself.
        if (await page.evaluate(() => window.__exportedValueScriptRan) !== undefined) {
            failures.push('hostile exported value: an exported CSV value executed script in the page.');
        }
    } catch (error) {
        failures.push(`hostile exported value: ${error.message}`);
    } finally {
        await context.close();
    }
}

// `CardType` is the one exported Hall of Fame value that reaches a `class`
// attribute instead of element text. The escaping assertions above would not
// notice a regression here, because escaping is not the defence: a card type is
// matched against the known set and anything else becomes `record`. Escaping
// alone would keep the markup valid while still letting an export invent a
// class the stylesheet never meant to apply.
async function runHostileCardTypeTests(browserInstance) {
    const bundleId = '20990101T010203005Z-B2C3D4E5';
    const cardTypeProbe = 'window.__cardtypeprobe = true';
    // Already lowercase, so `toLowerCase()` cannot be what defuses it.
    const hostileCardType = `record" onmouseover="${cardTypeProbe}`;
    const columns = [
        'Award',
        'Participant',
        'Distance',
        'Time',
        'AgeGrade',
        'Date',
        'Event',
        'Athlete ID',
        'AgeClass',
        'CardType',
        'ExportBundleID'
    ];
    const rows = [
        ['Current Champion', 'Hostile Card', '10 km', '00:40:00', '70.0%', '2026-01-01', 'Test Race', '', 'Club', hostileCardType],
        ['Fastest 10 km', 'Valid Speed Card', '10 km', '00:41:00', '69.0%', '2026-01-02', 'Test Race', '', 'Club', 'speed'],
        ['Fastest 5 km', 'Unknown Type Card', '5 km', '00:19:00', '68.0%', '2026-01-03', 'Test Race', '', 'Club', 'not-a-card-type'],
        ['All Time Best', 'Mixed Case Card', '10 km', '00:42:00', '67.0%', '2026-01-04', 'Test Race', '', 'Club', 'SPEED'],
        ['Current Champion', 'Championship Vacant', '10 km', '', '', '', '', '', '', 'speed']
    ];
    const hallOfFame = [
        columns.join(','),
        ...rows.map(row => [...row.map(quoteCsvField), bundleId].join(','))
    ].join('\r\n');
    // A known type is honoured, an unknown one falls back, and the fallback is
    // `record` -- the same default `inferHallOfFameCardType` already returns, so
    // this also pins that nothing the workbook exports today moves.
    const expectedClasses = new Map([
        ['Hostile Card', 'hof-card record'],
        ['Valid Speed Card', 'hof-card speed'],
        ['Unknown Type Card', 'hof-card record'],
        ['Mixed Case Card', 'hof-card speed'],
        ['Championship Vacant', 'hof-card speed vacant']
    ]);

    const context = await browserInstance.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    await page.route('**/data/family/halloffame.csv', route =>
        route.fulfill({ status: 200, contentType: 'text/csv', body: `${hallOfFame}\r\n` })
    );

    try {
        await page.goto(`${preview.baseUrl}/hall-of-fame.html?site=family`, { waitUntil: 'domcontentloaded' });
        await waitForRenderedHallOfFame(page, 'family');

        const rendered = await page.evaluate(() => Array.from(
            document.querySelectorAll('#hall-of-fame article.hof-card')
        ).map(card => ({
            name: card.querySelector('.hof-name')?.textContent?.trim() || '',
            className: card.className.trim()
        })));

        if (rendered.length !== 5) {
            failures.push(`hostile card type: expected 5 Hall of Fame cards, rendered ${rendered.length}.`);
        }

        for (const [name, expected] of expectedClasses) {
            const card = rendered.find(entry => entry.name === name);

            if (!card) {
                failures.push(`hostile card type: no card rendered for "${name}".`);
                continue;
            }
            if (card.className !== expected) {
                failures.push(
                    `hostile card type: "${name}" had class "${card.className}", expected "${expected}".`
                );
            }
        }

        // The breakout attempt must not have produced an attribute at all.
        const inlineHandlers = await page.evaluate(() => Array.from(
            document.querySelectorAll('#hall-of-fame, #hall-of-fame *')
        ).flatMap(element => element
            .getAttributeNames()
            .filter(name => name.startsWith('on'))));

        if (inlineHandlers.length !== 0) {
            failures.push(
                `hostile card type: an exported value created inline handler attributes (${inlineHandlers.join(', ')}).`
            );
        }

        // The clinching assertion, as above: absence of an attribute would not
        // catch a payload that ran and tidied up after itself.
        await page.evaluate(() => {
            for (const card of document.querySelectorAll('#hall-of-fame article.hof-card')) {
                card.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
            }
        });

        if (await page.evaluate(() => window.__cardtypeprobe) !== undefined) {
            failures.push('hostile card type: an exported CardType executed script in the page.');
        }
    } catch (error) {
        failures.push(`hostile card type: ${error.message}`);
    } finally {
        await context.close();
    }
}

// The browser and scripts/validate-csv.mjs must read the same bytes the same
// way. A parser that splits on line breaks first cannot: it corrupts any quoted
// field containing a newline, so a file that passes every release check would
// still render wrongly.
async function runCsvParsingContractTests(browserInstance) {
    const fixture =
        'Header A,Header B,Header C\r\n' +
        'plain,"quoted, with comma","escaped ""quotes"" inside"\r\n' +
        'lf-row,"multi\nline value",after-lf\n' +
        'crlf-row,"crlf\r\nmultiline value",after-crlf\r\n';
    const context = await browserInstance.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    try {
        await page.goto(`${preview.baseUrl}/championships.html?site=family`, { waitUntil: 'domcontentloaded' });
        await waitForRenderedChampionship(page, 'family');

        const parsed = await page.evaluate(text => parseCSV(text), fixture);
        const expected = [
            ['Header A', 'Header B', 'Header C'],
            ['plain', 'quoted, with comma', 'escaped "quotes" inside'],
            ['lf-row', 'multi\nline value', 'after-lf'],
            ['crlf-row', 'crlf\r\nmultiline value', 'after-crlf']
        ];

        if (JSON.stringify(parsed) !== JSON.stringify(expected)) {
            failures.push(
                `csv parsing: browser parse was ${JSON.stringify(parsed)}, expected ${JSON.stringify(expected)}.`
            );
        }

        // parseCsv here is the repository validator's algorithm, so this asserts
        // agreement rather than restating the expectation a second time.
        if (JSON.stringify(parsed) !== JSON.stringify(parseCsv(fixture))) {
            failures.push('csv parsing: the browser parser disagreed with the repository validator.');
        }

        const rejectsUnclosedQuote = await page.evaluate(() => {
            try {
                parseCSV('a,"unclosed\r\nb,c\r\n');
                return false;
            } catch {
                return true;
            }
        });

        if (!rejectsUnclosedQuote) {
            failures.push('csv parsing: an unclosed quoted field was accepted instead of failing closed.');
        }
    } catch (error) {
        failures.push(`csv parsing: ${error.message}`);
    } finally {
        await context.close();
    }
}

// The athlete page's Recent Results window must be measured from the export's
// own LastUpdatedUTC, not from the visitor's clock. The fixture discriminates
// permanently: the export is dated 1 June 2020, so a result from 1 March 2020
// is inside the exported window but many years outside any window measured from
// "now". If it renders, the window is anchored to exported data. If it
// disappears, something has gone back to reading the clock.
async function runRecentResultsWindowTests(browserInstance) {
    const bundleId = '20990101T010203004Z-A1B2C3D4';
    const siteInfo = [
        'Label,Value,ExportBundleID',
        `LastUpdatedUTC,2020-06-01T00:00:00Z,${bundleId}`,
        `SiteName,"Family Running Championships",${bundleId}`
    ].join('\r\n');
    const athleteResults = [
        'AthleteID,Participant,Date,Distance,Time,AgeGrade,Event,TimeClass,ExportBundleID',
        `window-runner,Window Runner,01/03/2020,5 km,00:20:00,70.0%,Inside The Exported Window,Official,${bundleId}`,
        `window-runner,Window Runner,01/03/2019,5 km,00:21:00,68.0%,Outside The Exported Window,Official,${bundleId}`
    ].join('\r\n');

    const context = await browserInstance.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    await page.route('**/data/family/siteinfo.csv', route =>
        route.fulfill({ status: 200, contentType: 'text/csv', body: `${siteInfo}\r\n` })
    );
    await page.route('**/data/athlete_results.csv', route =>
        route.fulfill({ status: 200, contentType: 'text/csv', body: `${athleteResults}\r\n` })
    );

    try {
        await page.goto(
            `${preview.baseUrl}/athlete.html?id=window-runner&site=family`,
            { waitUntil: 'domcontentloaded' }
        );
        // Wait for the section to render at all rather than for a table.
        // A regression here empties Recent Results, so waiting for a table
        // would report a timeout instead of the assertion that explains why.
        await page.waitForFunction(
            () => (document.querySelector('#recent-results')?.innerHTML.trim().length || 0) > 0
        );
        await page.locator('#all-results table').waitFor({ state: 'visible' });
        await waitForNetworkToSettle(page);

        const recent = normalizeText(await page.locator('#recent-results').textContent());

        if (!recent.includes('Inside The Exported Window')) {
            failures.push(
                'recent-results window: a result inside the exported twelve month window was omitted, so the window is being measured from the browser clock.'
            );
        }
        if (recent.includes('Outside The Exported Window')) {
            failures.push(
                'recent-results window: a result outside the exported twelve month window was included.'
            );
        }

        // Both results must still appear in the full list, so the window is
        // filtering Recent Results only.
        const all = normalizeText(await page.locator('#all-results').textContent());
        for (const event of ['Inside The Exported Window', 'Outside The Exported Window']) {
            if (!all.includes(event)) {
                failures.push(`recent-results window: "${event}" is missing from the full results table.`);
            }
        }
    } catch (error) {
        failures.push(`recent-results window: ${error.message}`);
    } finally {
        await context.close();
    }
}

async function runGalleryEdgeCaseTests(browserInstance) {
    const manifest = {
        schemaVersion: '1.0',
        items: [
            {
                id: 'finish-line-smile',
                type: 'photo',
                title: 'Finish-line smile',
                caption: '<img data-gallery-injection src=x> is text, not markup.',
                alt: 'A runner smiling after crossing the finish line, with a blue race banner ' +
                    'behind them and spectators standing beside the barriers on a bright afternoon.',
                raceDate: '2026-08-23',
                raceEvent: 'Summer 5 km',
                raceDistance: '5 km',
                sourceUrl: 'https://media.example.com/full/finish-line-smile.jpg',
                thumbnailUrl: 'https://media.example.com/thumb/finish-line-smile.webp',
                featured: true,
                athleteIds: ['carolyn-kevan']
            },
            {
                id: 'finishing-kick-video',
                type: 'video',
                title: 'The finishing kick',
                caption: 'The final turn and sprint for home.',
                alt: 'A runner accelerating around the final bend',
                raceDate: '2026-08-23',
                raceEvent: 'Summer 5 km',
                raceDistance: '5 km',
                sourceUrl: 'https://media.example.com/video/finishing-kick.mp4',
                thumbnailUrl: 'https://media.example.com/poster/finishing-kick.webp',
                featured: false,
                athleteIds: []
            }
        ]
    };
    const context = await browserInstance.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const requestedPaths = [];
    const image = await fs.readFile(path.join(siteRoot, 'assets', 'brand', 'og-image.png'));

    page.on('request', request => {
        if (isSameOrigin(request.url())) {
            requestedPaths.push(sameOriginRequestPath(request.url()));
        }
    });
    await page.route('**/gallery-data/family.json', route => route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(manifest)
    }));
    await page.route('https://media.example.com/**', route => route.fulfill({
        status: 200,
        contentType: 'image/png',
        body: image
    }));

    try {
        await page.goto(`${preview.baseUrl}/gallery.html?site=family`, { waitUntil: 'domcontentloaded' });
        await page.locator('#gallery-grid .gallery-card').nth(1).waitFor({ state: 'visible' });
        await waitForNetworkToSettle(page);

        if (await page.locator('#gallery-grid .gallery-card').count() !== 2) {
            failures.push('gallery edge case: did not render both approved photo and video entries.');
        }
        if (!await page.locator('#gallery-status').isHidden()) {
            failures.push('gallery edge case: loading status remained visible after cards rendered.');
        }
        if (!normalizeText(await page.locator('#gallery-grid').textContent()).includes('23 August 2026')) {
            failures.push('gallery edge case: card dates did not use the shared website date format.');
        }
        if (await page.locator('[data-gallery-injection]').count() !== 0) {
            failures.push('gallery edge case: caption markup created an element instead of rendering as text.');
        }

        await page.getByRole('button', { name: 'Videos', exact: true }).click();
        const visibleTypes = await page.locator('#gallery-grid .gallery-card').evaluateAll(cards =>
            cards.map(card => card.dataset.galleryType)
        );
        if (visibleTypes.join('|') !== 'video') {
            failures.push(`gallery edge case: video filter rendered ${visibleTypes.join(', ') || 'no items'}.`);
        }

        await page.getByRole('button', { name: 'All moments', exact: true }).click();
        const opener = page.locator('.gallery-card-open').first();
        await opener.click();
        await page.locator('#gallery-viewer[open]').waitFor({ state: 'visible' });
        await expectText(
            page,
            '#gallery-viewer-title',
            'Summer 5 km',
            'gallery edge case photo viewer race name'
        );
        if (await page.locator('#gallery-viewer-media img').count() !== 1) {
            failures.push('gallery edge case: opening a photo did not render its large image.');
        }
        await page.getByRole('button', { name: 'Close gallery viewer' }).click();
        const focusReturned = await opener.evaluate(element => document.activeElement === element);
        if (!focusReturned) {
            failures.push('gallery edge case: closing the viewer did not restore focus to its opener.');
        }

        await page.screenshot({
            path: path.join(artifactsDir, 'gallery-populated-desktop.png'),
            fullPage: true,
            scale: 'css'
        });

        await page.goto(`${preview.baseUrl}/index.html?site=family`, { waitUntil: 'domcontentloaded' });
        await waitForRenderedChampionship(page, 'family');
        await page.locator('.race-moments .race-moment-card').waitFor({ state: 'visible' });
        if (await page.locator('.race-moments .race-moment-card').count() !== 1) {
            failures.push('gallery edge case: Championships did not show exactly the featured moment.');
        }
        const galleryHref = await page.locator('.race-moments .race-moment-card').getAttribute('href');
        if (!galleryHref?.includes('gallery.html?site=family#moment-finish-line-smile')) {
            failures.push(`gallery edge case: featured moment link "${galleryHref}" did not preserve site mode.`);
        }
        const podiumPhoto = page.locator(
            '[data-gallery-athlete-photo="carolyn-kevan"].has-gallery-media img'
        ).first();
        await podiumPhoto.waitFor({ state: 'visible' });
        if (!(await podiumPhoto.getAttribute('src'))?.includes('finish-line-smile.webp')) {
            failures.push('gallery edge case: Carolyn\'s approved photo did not decorate her championship podium card.');
        }
        await page.screenshot({
            path: path.join(artifactsDir, 'championship-populated-desktop.png'),
            fullPage: true,
            scale: 'css'
        });

        await page.goto(`${preview.baseUrl}/athlete.html?id=carolyn-kevan&site=family`, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => {
            const name = document.querySelector('#athlete-name')?.textContent?.trim() || '';
            return name && name !== 'Loading...';
        });
        await page.locator('.race-moments .race-moment-card').waitFor({ state: 'visible' });
        if (await page.locator('.race-moments .race-moment-card').count() !== 1) {
            failures.push('gallery edge case: athlete profile did not show its associated moment.');
        }

        if (requestedPaths.includes('gallery-data/everyone.json')) {
            failures.push('gallery edge case: Family pages requested the Everyone gallery manifest.');
        }
    } catch (error) {
        failures.push(`gallery edge case: ${error.message}`);
    } finally {
        await context.close();
    }

    const mobileContext = await browserInstance.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true
    });
    const mobilePage = await mobileContext.newPage();

    await mobilePage.route('**/gallery-data/family.json', route => route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(manifest)
    }));
    await mobilePage.route('https://media.example.com/**', route => route.fulfill({
        status: 200,
        contentType: 'image/png',
        body: image
    }));

    try {
        await mobilePage.goto(`${preview.baseUrl}/gallery.html?site=family`, { waitUntil: 'domcontentloaded' });
        await mobilePage.locator('#gallery-grid .gallery-card').nth(1).waitFor({ state: 'visible' });
        const layout = await mobilePage.evaluate(() => ({
            columns: getComputedStyle(document.querySelector('#gallery-grid')).gridTemplateColumns,
            overflows: document.documentElement.scrollWidth > window.innerWidth
        }));

        if (layout.columns.trim().split(/\s+/).length !== 1) {
            failures.push(`gallery mobile edge case: card grid did not collapse to one column (${layout.columns}).`);
        }
        if (layout.overflows) {
            failures.push('gallery mobile edge case: populated gallery overflows horizontally.');
        }

        await mobilePage.locator('#gallery-grid .gallery-card').nth(1).scrollIntoViewIfNeeded();
        const secondImageLoaded = await mobilePage.locator('#gallery-grid .gallery-card').nth(1).locator('img').evaluate(async imageElement => {
            if (!imageElement.complete) {
                await new Promise(resolve => {
                    imageElement.addEventListener('load', resolve, { once: true });
                    imageElement.addEventListener('error', resolve, { once: true });
                });
            }
            // `decode()` is a rasterisation request that Chromium rejects for
            // a vector source scaled by a device pixel ratio even when the
            // image has loaded, so its rejection carried no information and was
            // discarded. `naturalWidth` after the load event is the real signal.
            return imageElement.naturalWidth > 0;
        });
        if (!secondImageLoaded) {
            failures.push('gallery mobile edge case: second card thumbnail did not load before screenshot capture.');
        }
        await mobilePage.evaluate(() => window.scrollTo(0, 0));

        await mobilePage.screenshot({
            path: path.join(artifactsDir, 'gallery-populated-mobile.png'),
            fullPage: true,
            scale: 'css'
        });

        await mobilePage.goto(`${preview.baseUrl}/index.html?site=family`, { waitUntil: 'domcontentloaded' });
        await waitForRenderedChampionship(mobilePage, 'family');
        await mobilePage.locator(
            '[data-gallery-athlete-photo="carolyn-kevan"].has-gallery-media img'
        ).first().waitFor({ state: 'visible' });
        const podiumLayout = await mobilePage.locator('.championship-podium').first().evaluate(element => ({
            columns: getComputedStyle(element).gridTemplateColumns.trim().split(/\s+/).length,
            height: Math.round(element.getBoundingClientRect().height),
            overflows: document.documentElement.scrollWidth > window.innerWidth
        }));
        if (podiumLayout.columns !== 3 || podiumLayout.height > 280 || podiumLayout.overflows) {
            failures.push(
                `gallery mobile edge case: populated podium is not compact ` +
                `(${podiumLayout.columns} columns, ${podiumLayout.height}px high, overflow ${podiumLayout.overflows}).`
            );
        }
        await mobilePage.screenshot({
            path: path.join(artifactsDir, 'championship-populated-mobile.png'),
            fullPage: true,
            scale: 'css'
        });

        await mobilePage.route('https://media.example.com/**', route => route.abort());
        await mobilePage.reload({ waitUntil: 'domcontentloaded' });
        await waitForRenderedChampionship(mobilePage, 'family');
        const failedImage = mobilePage.locator(
            '[data-gallery-athlete-photo="carolyn-kevan"].has-gallery-media img'
        ).first();
        await failedImage.waitFor({ state: 'visible' });
        const failedImageLayout = await failedImage.evaluate(async element => {
            if (!element.complete) {
                await new Promise(resolve => {
                    element.addEventListener('load', resolve, { once: true });
                    element.addEventListener('error', resolve, { once: true });
                });
            }
            return {
                failed: element.naturalWidth === 0,
                alt: element.alt,
                height: Math.round(element.closest('.championship-podium').getBoundingClientRect().height),
                overflows: document.documentElement.scrollWidth > window.innerWidth
            };
        });
        if (!failedImageLayout.failed || failedImageLayout.alt !== manifest.items[0].alt ||
            failedImageLayout.height > 280 || failedImageLayout.overflows) {
            failures.push(
                'gallery mobile edge case: a failed image with long alternative text broke ' +
                `the compact accessible podium (${failedImageLayout.height}px high).`
            );
        }
        await mobilePage.screenshot({
            path: path.join(artifactsDir, 'championship-unavailable-media-mobile.png'),
            fullPage: true,
            scale: 'css'
        });
    } catch (error) {
        failures.push(`gallery mobile edge case: ${error.message}`);
    } finally {
        await mobileContext.close();
    }

    for (const mode of ['family', 'everyone']) {
        const suppressionContext = await browserInstance.newContext({ viewport: { width: 1440, height: 900 } });
        const suppressionPage = await suppressionContext.newPage();
        const suppressionMediaRequests = [];

        for (const manifestMode of ['family', 'everyone']) {
            await suppressionPage.route(`**/gallery-data/${manifestMode}.json`, route => route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify(manifest)
            }));
        }
        await suppressionPage.route('**/gallery-data/hidden-athlete-ids.json', route => route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ schemaVersion: '1.0', hiddenAthleteIds: ['carolyn-kevan'] })
        }));
        await suppressionPage.route('https://media.example.com/**', route => {
            suppressionMediaRequests.push(route.request().url());
            return route.fulfill({
                status: 200,
                contentType: 'image/png',
                body: image
            });
        });

        try {
            await suppressionPage.goto(`${preview.baseUrl}/gallery.html?site=${mode}`, { waitUntil: 'domcontentloaded' });
            await suppressionPage.locator('#moment-finishing-kick-video').waitFor({ state: 'visible' });
            await waitForNetworkToSettle(suppressionPage);

            if (await suppressionPage.locator('#gallery-grid .gallery-card').count() !== 1) {
                failures.push(`gallery tag suppression (${mode}): did not leave exactly the untagged video visible.`);
            }
            if (await suppressionPage.locator('#moment-finish-line-smile').count() !== 0) {
                failures.push(`gallery tag suppression (${mode}): rendered a card tagged with a hidden athlete ID.`);
            }

            await suppressionPage.goto(`${preview.baseUrl}/index.html?site=${mode}`, { waitUntil: 'domcontentloaded' });
            await waitForRenderedChampionship(suppressionPage, mode);
            await waitForNetworkToSettle(suppressionPage);
            if (!await suppressionPage.locator('.race-moments').isHidden()) {
                failures.push(`gallery tag suppression (${mode}): showed a hidden featured moment.`);
            }
            if (await suppressionPage.locator(
                '[data-gallery-athlete-photo="carolyn-kevan"].has-gallery-media img'
            ).count() !== 0) {
                failures.push(`gallery tag suppression (${mode}): decorated a podium with hidden media.`);
            }

            await suppressionPage.goto(
                `${preview.baseUrl}/athlete.html?id=carolyn-kevan&site=${mode}`,
                { waitUntil: 'domcontentloaded' }
            );
            await suppressionPage.waitForFunction(() => {
                const name = document.querySelector('#athlete-name')?.textContent?.trim() || '';
                return name && name !== 'Loading...';
            });
            await waitForNetworkToSettle(suppressionPage);
            if (!await suppressionPage.locator('.race-moments').isHidden()) {
                failures.push(`gallery tag suppression (${mode}): showed hidden media on the athlete profile.`);
            }
            if (suppressionMediaRequests.some(url => url.includes('finish-line-smile'))) {
                failures.push(`gallery tag suppression (${mode}): requested hidden shared-item media.`);
            }
        } catch (error) {
            failures.push(`gallery tag suppression (${mode}): ${error.message}`);
        } finally {
            await suppressionContext.close();
        }
    }

    const invalidContext = await browserInstance.newContext({ viewport: { width: 1440, height: 900 } });
    const invalidPage = await invalidContext.newPage();
    const invalidManifest = {
        ...manifest,
        items: [{ ...manifest.items[0], sourceUrl: 'javascript:alert(1)' }]
    };

    await invalidPage.route('**/gallery-data/family.json', route => route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(invalidManifest)
    }));

    try {
        await invalidPage.goto(`${preview.baseUrl}/gallery.html?site=family`, { waitUntil: 'domcontentloaded' });
        await invalidPage.waitForFunction(() =>
            document.querySelector('#gallery-status')?.textContent?.includes('temporarily unavailable')
        );
        await expectText(
            invalidPage,
            '#gallery-status',
            'The gallery is temporarily unavailable. Championship results and records are unaffected.',
            'gallery invalid-manifest fail-closed state'
        );
        if (await invalidPage.locator('#gallery-grid .gallery-card').count() !== 0) {
            failures.push('gallery invalid-manifest: rendered cards instead of failing closed.');
        }
    } catch (error) {
        failures.push(`gallery invalid-manifest: ${error.message}`);
    } finally {
        await invalidContext.close();
    }

    const invalidSuppressionContext = await browserInstance.newContext({ viewport: { width: 1440, height: 900 } });
    const invalidSuppressionPage = await invalidSuppressionContext.newPage();

    await invalidSuppressionPage.route('**/gallery-data/family.json', route => route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(manifest)
    }));
    await invalidSuppressionPage.route('**/gallery-data/hidden-athlete-ids.json', route => route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ schemaVersion: '1.0', hiddenAthleteIds: 'carolyn-kevan' })
    }));

    try {
        await invalidSuppressionPage.goto(
            `${preview.baseUrl}/gallery.html?site=family`,
            { waitUntil: 'domcontentloaded' }
        );
        await invalidSuppressionPage.waitForFunction(() =>
            document.querySelector('#gallery-status')?.textContent?.includes('temporarily unavailable')
        );
        await expectText(
            invalidSuppressionPage,
            '#gallery-status',
            'The gallery is temporarily unavailable. Championship results and records are unaffected.',
            'gallery invalid-suppression-list fail-closed state'
        );
        if (await invalidSuppressionPage.locator('#gallery-grid .gallery-card').count() !== 0) {
            failures.push('gallery invalid-suppression-list: rendered cards instead of failing closed.');
        }
    } catch (error) {
        failures.push(`gallery invalid-suppression-list: ${error.message}`);
    } finally {
        await invalidSuppressionContext.close();
    }
}

// Link previews and favicons fail silently: nothing on the page looks wrong when
// an Open Graph tag is missing or its image 404s, so only a check like this
// catches it. The asset requests are made from the page itself, so a path that
// is correct in the repository but absent from the published artifact fails
// here too.
async function runBrandMetadataTests(browserInstance) {
    const pages = [
        'index.html',
        'championships.html',
        'news.html',
        'hall-of-fame.html',
        'records.html',
        'gallery.html',
        'calculator.html',
        'age-grade-calculator.html',
        'overview.html',
        'athlete.html'
    ];
    const requiredMeta = [
        ['name', 'description'],
        ['name', 'theme-color'],
        ['name', 'twitter:card'],
        ['property', 'og:type'],
        ['property', 'og:site_name'],
        ['property', 'og:title'],
        ['property', 'og:description'],
        ['property', 'og:image']
    ];
    const context = await browserInstance.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    try {
        for (const pagePath of pages) {
            await page.goto(`${preview.baseUrl}/${pagePath}?site=family`, { waitUntil: 'domcontentloaded' });

            const head = await page.evaluate(() => ({
                meta: [...document.querySelectorAll('meta')].map(node => ({
                    key: node.getAttribute('name') || node.getAttribute('property') || '',
                    content: node.getAttribute('content') || ''
                })),
                icons: [...document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]')]
                    .map(node => node.getAttribute('href') || '')
            }));

            for (const [, key] of requiredMeta) {
                const tag = head.meta.find(entry => entry.key === key);

                if (!tag) {
                    failures.push(`brand metadata: ${pagePath} is missing its "${key}" tag.`);
                } else if (!tag.content.trim()) {
                    failures.push(`brand metadata: ${pagePath} has an empty "${key}" tag.`);
                }
            }

            // The site serves both modes from one static file, so Open Graph
            // text cannot vary by mode. Copy naming one mode would be wrong for
            // every share of the other.
            for (const key of ['description', 'og:title', 'og:description']) {
                const content = head.meta.find(entry => entry.key === key)?.content.toLowerCase() || '';

                if (content.includes('family') || content.includes('everyone')) {
                    failures.push(
                        `brand metadata: ${pagePath} "${key}" names a single site mode, but one static file serves both.`
                    );
                }
            }

            if (head.icons.length < 3) {
                failures.push(`brand metadata: ${pagePath} declares ${head.icons.length} icon links, expected 3.`);
            }

            for (const href of head.icons) {
                const response = await page.request.get(new URL(href, `${preview.baseUrl}/`).toString());

                if (!response.ok()) {
                    failures.push(`brand metadata: ${pagePath} icon "${href}" returned HTTP ${response.status()}.`);
                }
            }

            const ogImage = head.meta.find(entry => entry.key === 'og:image')?.content || '';
            const ogImagePath = ogImage.replace(/^https?:\/\/[^/]+\//, '');
            const ogResponse = await page.request.get(`${preview.baseUrl}/${ogImagePath}`);

            if (!ogResponse.ok()) {
                failures.push(
                    `brand metadata: ${pagePath} og:image "${ogImage}" is not served at ${ogImagePath} (HTTP ${ogResponse.status()}).`
                );
            }
        }
    } catch (error) {
        failures.push(`brand metadata: ${error.message}`);
    } finally {
        await context.close();
    }
}

// Below the mobile breakpoint the championship standings render as one card per
// athlete. The important property is not that it looks like a card but that
// nothing was lost doing it: every exported column still reaches the reader, and
// the desktop table is untouched. The old cramped table never failed a check,
// because it fits 390px without overflowing, so these assertions are about
// content parity rather than layout.
async function runMobileLeaderboardCardTests(browserInstance) {
    for (const mode of modes) {
        const mobile = await browserInstance.newContext({
            viewport: { width: 390, height: 844 },
            deviceScaleFactor: 3,
            isMobile: true,
            hasTouch: true
        });
        const page = await mobile.newPage();

        try {
            await page.goto(`${preview.baseUrl}/championships.html?site=${mode}`, { waitUntil: 'domcontentloaded' });
            await waitForRenderedChampionship(page, mode);
            await waitForNetworkToSettle(page);

            const layout = await page.evaluate(() => {
                const table = document.querySelector('.leaderboard-section table');
                const row = table.querySelector('tbody tr');

                return {
                    thead: getComputedStyle(table.querySelector('thead')).display,
                    row: getComputedStyle(row).display,
                    headers: [...table.querySelectorAll('thead th')].map(th => th.textContent.trim()),
                    labels: [...row.querySelectorAll('td')].map(td => td.dataset.label || ''),
                    labelled: [...row.querySelectorAll('td')].map(td => ({
                        label: td.dataset.label || '',
                        before: getComputedStyle(td, '::before').content,
                        heading: td.classList.contains('cell-rank') || td.classList.contains('cell-participant'),
                        empty: td.textContent.trim() === ''
                    })),
                    overflows: document.documentElement.scrollWidth > window.innerWidth
                };
            });

            if (layout.thead !== 'none') {
                failures.push(`mobile leaderboard cards (${mode}): the header row is still displayed.`);
            }
            if (layout.row !== 'block') {
                failures.push(`mobile leaderboard cards (${mode}): rows did not become cards.`);
            }
            if (layout.overflows) {
                failures.push(`mobile leaderboard cards (${mode}): the card layout overflows horizontally.`);
            }

            // Content parity: the card shows exactly the columns the table has.
            // A card layout that quietly drops columns would be a regression
            // dressed as an improvement.
            if (layout.labels.join('|') !== layout.headers.join('|')) {
                failures.push(
                    `mobile leaderboard cards (${mode}): card fields ${layout.labels.join(', ')} do not match table columns ${layout.headers.join(', ')}.`
                );
            }

            for (const cell of layout.labelled) {
                if (cell.heading) {
                    if (cell.before !== 'none') {
                        failures.push(
                            `mobile leaderboard cards (${mode}): the "${cell.label}" heading cell repeats its label.`
                        );
                    }
                    continue;
                }

                if (cell.empty) {
                    continue;
                }

                if (!cell.before.includes(cell.label)) {
                    failures.push(
                        `mobile leaderboard cards (${mode}): "${cell.label}" renders without its column label.`
                    );
                }
            }
        } catch (error) {
            failures.push(`mobile leaderboard cards (${mode}): ${error.message}`);
        } finally {
            await mobile.close();
        }

        // The same markup must still be a table on a wide viewport. Scoping the
        // card layout to a media query is the whole point.
        const desktop = await browserInstance.newContext({ viewport: { width: 1440, height: 900 } });
        const desktopPage = await desktop.newPage();

        try {
            await desktopPage.goto(`${preview.baseUrl}/championships.html?site=${mode}`, { waitUntil: 'domcontentloaded' });
            await waitForRenderedChampionship(desktopPage, mode);
            await waitForNetworkToSettle(desktopPage);

            const desktopLayout = await desktopPage.evaluate(() => {
                const table = document.querySelector('.leaderboard-section table');

                return {
                    thead: getComputedStyle(table.querySelector('thead')).display,
                    row: getComputedStyle(table.querySelector('tbody tr')).display,
                    before: getComputedStyle(table.querySelector('tbody td'), '::before').content
                };
            });

            if (desktopLayout.thead === 'none') {
                failures.push(`mobile leaderboard cards (${mode}): the desktop table lost its header row.`);
            }
            if (desktopLayout.row !== 'table-row') {
                failures.push(
                    `mobile leaderboard cards (${mode}): the desktop table stopped rendering as rows (${desktopLayout.row}).`
                );
            }
            if (desktopLayout.before !== 'none') {
                failures.push(`mobile leaderboard cards (${mode}): desktop cells repeat their column label.`);
            }
        } catch (error) {
            failures.push(`mobile leaderboard cards (${mode}) desktop: ${error.message}`);
        } finally {
            await desktop.close();
        }
    }
}

// The browser tab is the one place the site named a mode without honouring it:
// every <title> is static, so an Everyone-mode tab read "Family Running
// Championships" while the header showed the exported Everyone name. Nothing
// visible on the page was wrong, which is why it went unnoticed.
async function runDocumentTitleTests(browserInstance) {
    const pages = [
        'index.html',
        'championships.html',
        'news.html',
        'hall-of-fame.html',
        'records.html',
        'gallery.html',
        'calculator.html',
        'age-grade-calculator.html',
        'overview.html'
    ];
    const context = await browserInstance.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    try {
        for (const mode of modes) {
            const siteName = await expectedSiteName(mode);
            const otherName = await expectedSiteName(mode === 'family' ? 'everyone' : 'family');

            for (const pagePath of pages) {
                await page.goto(`${preview.baseUrl}/${pagePath}?site=${mode}`, { waitUntil: 'domcontentloaded' });
                const named = await page.waitForFunction(
                    expected => document.title.includes(expected),
                    siteName,
                    { timeout: 10000 }
                ).then(() => null).catch(error => error);

                const title = await page.title();

                if (named && describesTimeout(named)) {
                    failures.push(
                        `document title (${mode}): timed out after 10000 ms waiting for ${pagePath} to name the exported site "${siteName}"; last observed "${title}".`
                    );
                } else if (!title.includes(siteName)) {
                    failures.push(
                        `document title (${mode}): ${pagePath} is "${title}", which does not name the exported site "${siteName}".`
                    );
                }
                if (title.includes(otherName)) {
                    failures.push(
                        `document title (${mode}): ${pagePath} is "${title}", which names the other site mode "${otherName}".`
                    );
                }
            }
        }

        // The athlete page carries no site name at all, so it was never wrong
        // and must not gain one. Its title is the athlete, which is what a
        // bookmark or history entry should say.
        await page.goto(`${preview.baseUrl}/athlete.html?id=carolyn-kevan&site=everyone`, { waitUntil: 'domcontentloaded' });
        const profileNamed = await page
            .waitForFunction(() => document.title.includes('Athlete Profile'), null, { timeout: 10000 })
            .then(() => null).catch(error => error);

        const athleteTitle = await page.title();

        if (profileNamed && describesTimeout(profileNamed)) {
            failures.push(
                `document title: timed out after 10000 ms waiting for the athlete page to name the profile; last observed "${athleteTitle}".`
            );
        } else if (!athleteTitle.includes('Athlete Profile')) {
            failures.push(`document title: athlete page is "${athleteTitle}", expected it to name the profile.`);
        }
        for (const mode of modes) {
            const siteName = await expectedSiteName(mode);

            if (athleteTitle.includes(siteName)) {
                failures.push(
                    `document title: athlete page is "${athleteTitle}", which should not name a site mode.`
                );
            }
        }
    } catch (error) {
        failures.push(`document title: ${error.message}`);
    } finally {
        await context.close();
    }
}

async function runAgeGradeCalculatorContractEdgeCaseTests(browserInstance) {
    const context = await browserInstance.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    try {
        const filePath = path.join(siteRoot, 'data', 'family', 'age_grade_calculator.csv');
        const csv = await fs.readFile(filePath, 'utf8');
        const mismatchedCsv = csv.replace(
            'AGOC:=[@OC]/[@[Age Factor]]|AGSCORE:=[@[AG OC]]/[@[Time Seconds]]|FORMAT:0.00%',
            'changed-workbook-contract'
        );

        await page.route('**/data/family/age_grade_calculator.csv', route => route.fulfill({
            status: 200,
            contentType: 'text/csv; charset=utf-8',
            body: mismatchedCsv
        }));
        await page.goto(`${preview.baseUrl}/age-grade-calculator.html?site=family`, { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('#age-grade-result[data-state="error"]');

        if (!await page.locator('#age-grade-time').isDisabled()) {
            failures.push('age-grade calculator contract mismatch: time input remained enabled.');
        }
        const status = normalizeText(await page.locator('#age-grade-contract-status').textContent());
        if (!status.includes('Excel age-grade formula has changed')) {
            failures.push('age-grade calculator contract mismatch: fail-closed explanation was not shown.');
        }
    } catch (error) {
        failures.push(`age-grade calculator contract mismatch: ${error.message}`);
    } finally {
        await context.close();
    }
}

async function runCalculatorComparisonUnavailableEdgeCaseTests(browserInstance) {
    const manifestPath = path.join(siteRoot, 'data', 'export_manifest.csv');
    const manifest = (await fs.readFile(manifestPath, 'utf8'))
        .replace(/\r\n/g, '\n')
        .replace(/\r/g, '\n')
        .split('\n')
        .filter(line => !line.includes('/athlete_comparison_targets.csv,'))
        .join('\r\n');

    for (const viewport of viewports) {
        const context = await browserInstance.newContext(viewport.contextOptions);
        const page = await context.newPage();
        const requestedPaths = [];

        await page.route('**/data/export_manifest.csv', route =>
            route.fulfill({ status: 200, contentType: 'text/csv', body: manifest })
        );
        page.on('request', request => {
            if (isSameOrigin(request.url())) {
                requestedPaths.push(sameOriginRequestPath(request.url()));
            }
        });

        try {
            await page.goto(`${preview.baseUrl}/calculator.html?site=family`, { waitUntil: 'domcontentloaded' });
            await waitForRenderedCalculator(page, 'family');
            await waitForNetworkToSettle(page);

            if (requestedPaths.includes('data/family/athlete_comparison_targets.csv')) {
                failures.push(`calculator unavailable ${viewport.name}: requested a comparison file absent from the manifest.`);
            }

            const text = normalizeText(await page.locator('#comparison-results').textContent());
            if (!text.includes('Head-to-head targets are not available in this championship update yet.')) {
                failures.push(`calculator unavailable ${viewport.name}: unavailable state was not rendered.`);
            }
        } catch (error) {
            failures.push(`calculator unavailable ${viewport.name}: ${error.message}`);
        } finally {
            await context.close();
        }
    }
}

async function runCalculatorComparisonEdgeCaseTests(browserInstance) {
    const manifest = [
        'ExportBundleID,ExportedAtUTC,SchemaVersion,Scope,RelativePath,DataRowCount',
        '20990101T010203004Z-A1B2C3D4,2099-01-01T01:02:03.004Z,1.0,family,data/family/athlete_comparison_targets.csv,8'
    ].join('\r\n');
    const comparisonTargets = [
        'ChallengerAthleteId,StandardAthleteId,Distance,BenchmarkType,StandardTime,StandardAgeGrade,StandardDate,StandardEvent,StandardTimeClass,Period,RequiredTimeToBeat,RequiredPacePerKm,RequiredPacePerMile,SortOrder,ExportBundleID',
        'john-kevan,carolyn-kevan,5 km,Best Age Grade,00:25:20,78.0%,28/03/2026,Northern Counties Womens Relay,Official,Current,00:18:08,3:37.6,5:50.1,101,20990101T010203004Z-A1B2C3D4',
        'john-kevan,carolyn-kevan,5 km,Fastest Time,00:25:20,78.0%,28/03/2026,Northern Counties Womens Relay,Official,Current,00:18:08,3:37.6,5:50.1,102,20990101T010203004Z-A1B2C3D4',
        'john-kevan,carolyn-kevan,10 km,Best Age Grade,00:52:00,72.0%,01/02/2026,Training effort,Unofficial,Current,00:38:00,3:48.0,6:06.3,201,20990101T010203004Z-A1B2C3D4',
        'john-kevan,carolyn-kevan,10 km,Fastest Time,00:51:00,71.0%,01/02/2026,Training effort,Unofficial,Current,00:38:30,3:51.0,6:11.1,202,20990101T010203004Z-A1B2C3D4',
        'john-kevan,carolyn-kevan,5 km,Best Age Grade,00:25:20,78.0%,28/03/2026,Northern Counties Womens Relay,Official,All Time,00:18:08,3:37.6,5:50.1,101,20990101T010203004Z-A1B2C3D4',
        'john-kevan,carolyn-kevan,5 km,Fastest Time,00:23:27,77.8%,16/11/2019,Northern Masters 5k Championships,Official,All Time,00:18:11,3:38.2,5:51.1,102,20990101T010203004Z-A1B2C3D4',
        'john-kevan,carolyn-kevan,10 km,Best Age Grade,00:52:00,72.0%,01/02/2026,Training effort,Unofficial,All Time,00:38:00,3:48.0,6:06.3,201,20990101T010203004Z-A1B2C3D4',
        'john-kevan,carolyn-kevan,10 km,Fastest Time,00:51:00,71.0%,01/02/2026,Training effort,Unofficial,All Time,00:38:30,3:51.0,6:11.1,202,20990101T010203004Z-A1B2C3D4'
    ].join('\r\n');
    const currentChampionship = [
        'Rank,Participant,Race Year,Time Class,SexAgeEvent,Time,Age Graded Score,Age Graded Category,Athlete ID,ExportBundleID',
        '1,Carolyn Kevan,2026,Official,F66|5 km,00:25:20,78.0%,Regional Class,carolyn-kevan,20990101T010203004Z-A1B2C3D4',
        '2,John Kevan,2026,Official,M46|5 km,00:18:00,77.9%,Regional Class,john-kevan,20990101T010203004Z-A1B2C3D4',
        '3,David Graham-Kevan,2026,Official,M57|5 km,00:23:37,65.5%,Local Competitive,david-graham-kevan,20990101T010203004Z-A1B2C3D4',
        '4,Poppy Coleman,2026,Official,F24|5 km,00:22:37,61.5%,Local Competitive,poppy-coleman,20990101T010203004Z-A1B2C3D4',
        '5,Jack Graham-Kevan,2026,Official,M22|5 km,00:24:00,58.6%,Club,jack-graham-kevan,20990101T010203004Z-A1B2C3D4'
    ].join('\r\n');

    for (const viewport of viewports) {
        const context = await browserInstance.newContext(viewport.contextOptions);
        const page = await context.newPage();
        const requestedPaths = [];

        await page.route('**/data/export_manifest.csv', route =>
            route.fulfill({ status: 200, contentType: 'text/csv', body: `${manifest}\r\n` })
        );
        await page.route('**/data/family/athlete_comparison_targets.csv', route =>
            route.fulfill({ status: 200, contentType: 'text/csv', body: `${comparisonTargets}\r\n` })
        );
        await page.route('**/data/family/overall-current-official-family.csv', route =>
            route.fulfill({ status: 200, contentType: 'text/csv', body: `${currentChampionship}\r\n` })
        );
        await page.route('**/data/everyone/athlete_comparison_targets.csv', route => route.abort());
        page.on('request', request => {
            if (isSameOrigin(request.url())) {
                requestedPaths.push(sameOriginRequestPath(request.url()));
            }
        });

        try {
            await page.goto(`${preview.baseUrl}/calculator.html?site=family`, { waitUntil: 'domcontentloaded' });
            await waitForRenderedCalculator(page, 'family');
            await page.locator('.comparison-distance-card').first().waitFor({ state: 'visible' });
            await waitForNetworkToSettle(page);

            if (!requestedPaths.includes('data/family/athlete_comparison_targets.csv')) {
                failures.push(`calculator comparison ${viewport.name}: selected-site comparison export was not requested.`);
            }
            if (requestedPaths.includes('data/everyone/athlete_comparison_targets.csv')) {
                failures.push(`calculator comparison ${viewport.name}: other-site comparison export was requested.`);
            }
            if (await page.locator('.comparison-distance-card').count() !== 2) {
                failures.push(`calculator comparison ${viewport.name}: expected one official and one unofficial distance card.`);
            }
            if (await page.locator('.comparison-benchmark').count() !== 3) {
                failures.push(`calculator comparison ${viewport.name}: matching current benchmarks were not combined into one row.`);
            }
            if (await page.locator('.comparison-benchmark-type').count() !== 4) {
                failures.push(`calculator comparison ${viewport.name}: combined current row did not retain both benchmark badges.`);
            }
            if (await page.locator('input[name="comparison-period"]').count() !== 2
                || await page.locator('input[name="comparison-period"]:checked').inputValue() !== 'Current') {
                failures.push(`calculator comparison ${viewport.name}: did not default the period switch to Current.`);
            }

            const text = normalizeText(await page.locator('.comparison-panel').textContent());
            for (const expected of [
                'John Kevan challenges Carolyn Kevan',
                'Best Age Grade',
                '00:25:20',
                '78.0% age grade',
                '00:18:08',
                'Fastest Time',
                'Official results',
                'Unofficial results',
                'Training effort',
                '00:52:00',
                '00:51:00'
            ]) {
                if (!text.includes(expected)) {
                    failures.push(`calculator comparison ${viewport.name}: omitted exported value "${expected}".`);
                }
            }
            if (text.includes('00:23:27') || text.includes('Northern Masters 5k Championships')) {
                failures.push(`calculator comparison ${viewport.name}: Current view included an all-time-only performance.`);
            }

            await page.getByText('All time', { exact: true }).click();
            if (await page.locator('.comparison-benchmark').count() !== 4) {
                failures.push(`calculator comparison ${viewport.name}: All-time view did not show its four distinct standards.`);
            }
            const allTimeText = normalizeText(await page.locator('.comparison-panel').textContent());
            for (const expected of ['Showing all-time standards', '00:23:27', '77.8% age grade', '00:18:11']) {
                if (!allTimeText.includes(expected)) {
                    failures.push(`calculator comparison ${viewport.name}: All-time view omitted "${expected}".`);
                }
            }
            await assertVisiblePaceUnit(
                page.locator('.comparison-panel'),
                'km',
                `calculator comparison ${viewport.name} paces`
            );
            await page.locator('.site-pace-control').getByRole('button', { name: 'Show pace per mile' }).click();
            await assertVisiblePaceUnit(
                page.locator('.comparison-panel'),
                'mi',
                `calculator comparison ${viewport.name} mile paces`
            );
            await page.getByText('Current', { exact: true }).click();

            await page.locator('.comparison-panel').screenshot({
                path: path.join(artifactsDir, `family-calculator-comparison-${viewport.name}.png`)
            });

            await page.locator('#comparison-athlete-b').selectOption('john-kevan');
            const challenger = await page.locator('#comparison-athlete-a').inputValue();
            const standard = await page.locator('#comparison-athlete-b').inputValue();
            if (challenger === standard) {
                failures.push(`calculator comparison ${viewport.name}: allowed a self-comparison.`);
            }
        } catch (error) {
            failures.push(`calculator comparison ${viewport.name}: ${error.message}`);
        } finally {
            await context.close();
        }
    }
}

async function waitForNetworkToSettle(page) {
    const expiry = await page.waitForLoadState('networkidle', { timeout: 10000 })
        .then(() => null)
        .catch(error => firstMessageLine(error));

    // Deliberately a warning, not a failure. `networkidle` legitimately fails
    // to settle on a busy machine, and making 31 call sites fatal would invent
    // exactly the brittleness this work removes. It is recorded so an expiry
    // can be seen rather than inferred from a later confusing assertion.
    if (expiry) {
        warnings.push(`timed out after 10000 ms waiting for the network to settle; last observed ${expiry}`);
    }
}

function firstMessageLine(error) {
    return String(error?.message || error).split(String.fromCharCode(10))[0].trim();
}

function describesTimeout(error) {
    return error?.name === 'TimeoutError' || /Timeout.*exceeded/i.test(String(error?.message || ''));
}

// Reports an expired wait as a timeout naming the duration, the condition and
// the last value actually seen, instead of collapsing expiry into a boolean or
// null and letting the caller describe a content fault that never happened.
async function observedValue(page, observe) {
    if (!observe) {
        return '(not captured)';
    }

    try {
        return JSON.stringify(await page.evaluate(observe));
    } catch (error) {
        return `(unreadable: ${firstMessageLine(error)})`;
    }
}

async function waitForCondition(page, { description, timeoutMs, predicate, argument = null, observe = null }) {
    try {
        const handle = await page.waitForFunction(predicate, argument, { timeout: timeoutMs });

        return { ok: true, value: await handle.jsonValue().catch(() => undefined) };
    } catch (error) {
        const observed = await observedValue(page, observe);

        return {
            ok: false,
            message: describesTimeout(error)
                ? `timed out after ${timeoutMs} ms waiting for ${description}; last observed ${observed}`
                : `failed while waiting for ${description}: ${firstMessageLine(error)}; last observed ${observed}`
        };
    }
}

async function assertCollapsibleSections(page, mode, viewport) {
    const toggles = page.locator('.distance-toggle');
    const count = await toggles.count();
    let closedIndex = -1;

    for (let index = 0; index < count; index += 1) {
        const text = await toggles.nth(index).textContent();

        if (text?.includes('[+]')) {
            closedIndex = index;
            break;
        }
    }

    if (closedIndex < 0) {
        return;
    }

    const closedToggle = toggles.nth(closedIndex);
    const content = page.locator('.distance-content').nth(closedIndex);
    await closedToggle.click();
    await page.waitForFunction(
        element => element.style.display === 'block',
        await content.elementHandle()
    );
    await content.locator('table').first().waitFor({ state: 'visible' });
    await waitForNetworkToSettle(page);
    const structure = await content.evaluate(element => ({
        sections: [...element.querySelectorAll(':scope > .leaderboard-section')].map(section => ({
            title: section.querySelector('h4')?.textContent?.trim() || '',
            podiums: section.querySelectorAll(':scope > .championship-podium').length,
            tables: section.querySelectorAll(':scope > table').length,
            hasRankedMedal: section.querySelectorAll(':scope > table tbody .medal').length > 0
        }))
    }));
    if (structure.sections.length !== 2
        || !structure.sections[0].title.startsWith('Current ')
        || !structure.sections[1].title.startsWith('All Time ')
        || structure.sections.some(section =>
            section.tables !== 1 || section.podiums !== (section.hasRankedMedal ? 1 : 0)
        )) {
        failures.push(
            `${mode}/${viewport.name}: an opened distance did not render Current podium/table ` +
            'followed by All-Time podium/table.'
        );
    }
    await closedToggle.click();
    await page.waitForFunction(
        element => element.style.display === 'none',
        await content.elementHandle()
    );
}

async function assertLeaderboardDisplayLabels(page, mode, viewport) {
    const labels = await page.$$eval('.distance-toggle', nodes =>
        nodes.map(node => node.textContent.trim().replace(/\s+/g, ' '))
    );

    if (!labels.some(label => label.includes('10 Mile'))) {
        failures.push(`${mode}/${viewport.name}: expected a visible 10 Mile leaderboard section.`);
    }

    if (labels.some(label => label.includes('10mile'))) {
        failures.push(`${mode}/${viewport.name}: 10 Mile leaderboard section is displayed as "10mile".`);
    }
}

async function assertChampionshipPodiums(page, mode, viewport) {
    const context = `${mode}/${viewport.name} championship podiums`;
    const visibleItems = await readVisibleGalleryItems(mode);
    const framingDocument = JSON.parse(await fs.readFile(path.join(siteRoot, 'gallery-podium-framing.json'), 'utf8'));
    if (podiumFraming.validateDocument(framingDocument).length) {
        failures.push(`${context}: invalid presentation-only framing document.`);
    }
    // The exact photo/person digest is asynchronous; do not race an incomplete
    // decoration merely because the independently loaded table has appeared.
    for (const item of visibleItems) for (const athleteId of item.athleteIds) {
        const containers = page.locator(`#leaderboards [data-gallery-athlete-photo="${athleteId}"]`);
        if (await containers.count()) await containers.first().locator('img').waitFor({ state: 'attached' });
    }
    const layout = await page.evaluate(() => {
        const sections = [...document.querySelectorAll('#leaderboards .leaderboard-section')];
        const firstPodium = document.querySelector('#leaderboards .championship-podium');
        const firstTable = document.querySelector('#leaderboards .leaderboard-section table');
        const firstTime = firstTable?.querySelector('.time-with-pace');
        const visiblePace = firstTime?.querySelector('.pace-display:not([hidden])');
        const categoryBadges = [...document.querySelectorAll(
            '#leaderboards .recreational, #leaderboards .club, #leaderboards .local, ' +
            '#leaderboards .regional, #leaderboards .national, #leaderboards .world'
        )];

        return {
            sectionCount: sections.length,
            podiumCount: sections.filter(section => section.querySelector(':scope > .championship-podium')).length,
            podiumPrecedesTable: sections.every(section => {
                const podium = section.querySelector(':scope > .championship-podium');
                const table = section.querySelector(':scope > table');
                return !podium || !table || Boolean(podium.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING);
            }),
            cardCount: firstPodium?.querySelectorAll('.championship-podium-card').length || 0,
            cardMedalCount: firstPodium?.querySelectorAll('.championship-podium-medal').length || 0,
            tableMedalCount: firstTable?.querySelectorAll('tbody .medal').length || 0,
            fallbackCount: firstPodium?.querySelectorAll('.championship-podium-media[role="img"]').length || 0,
            mediaCount: firstPodium?.querySelectorAll('.championship-podium-media.has-gallery-media img').length || 0,
            athleteMedia: [...document.querySelectorAll(
                '#leaderboards [data-gallery-athlete-photo]'
            )].map(container => ({
                athleteId: container.dataset.galleryAthletePhoto,
                itemId: container.dataset.galleryMediaId || null,
                imageCount: container.querySelectorAll('img').length,
                source: container.querySelector('img')?.getAttribute('src') || null,
                alt: container.querySelector('img')?.getAttribute('alt') || null,
                hasMedia: container.classList.contains('has-gallery-media'),
                hasFraming: container.classList.contains('has-podium-framing'),
                hasFallback: container.getAttribute('role') === 'img' &&
                    Boolean(container.getAttribute('aria-label'))
            })),
            columns: firstPodium ? getComputedStyle(firstPodium).gridTemplateColumns : '',
            height: firstPodium ? Math.round(firstPodium.getBoundingClientRect().height) : 0,
            overflows: document.documentElement.scrollWidth > window.innerWidth,
            categoryLabels: categoryBadges.map(badge => badge.textContent.trim()),
            categoryAriaLabels: categoryBadges.map(badge => badge.getAttribute('aria-label') || ''),
            timeDisplay: firstTime ? getComputedStyle(firstTime).display : '',
            timeTop: firstTime?.querySelector('.result-time')?.getBoundingClientRect().top || 0,
            paceTop: visiblePace?.getBoundingClientRect().top || 0
        };
    });

    if (layout.sectionCount < 2 || layout.podiumCount !== layout.sectionCount) {
        failures.push(`${context}: every rendered Current/All-Time table did not retain its podium.`);
    }
    if (!layout.podiumPrecedesTable) {
        failures.push(`${context}: a standings table appeared before its podium.`);
    }
    if (layout.cardCount !== 3 || layout.cardMedalCount !== 3 || layout.tableMedalCount !== 3) {
        failures.push(
            `${context}: expected three podium cards and matching card/table medals ` +
            `(cards ${layout.cardCount}, card medals ${layout.cardMedalCount}, table medals ${layout.tableMedalCount}).`
        );
    }
    if (layout.fallbackCount + layout.mediaCount !== 3) {
        failures.push(`${context}: expected one approved image or accessible fallback per podium card.`);
    }
    for (const media of layout.athleteMedia) {
        const taggedItems = visibleItems.filter(item => item.athleteIds.includes(media.athleteId));
        const expectedItem = taggedItems.find(item => item.type === 'photo') || taggedItems[0];
        if (expectedItem) {
            const key = expectedItem.type === 'photo' ? await podiumFraming.keyFor(expectedItem, media.athleteId) : null;
            const hasFraming = expectedItem.type === 'photo' &&
                (Boolean(expectedItem.podiumFraming && Object.hasOwn(expectedItem.podiumFraming, media.athleteId)) ||
                (key !== null && Object.hasOwn(framingDocument.frames, key)));
            const expectedSource = hasFraming ? expectedItem.sourceUrl : expectedItem.thumbnailUrl;
            if (media.itemId !== expectedItem.id || media.source !== expectedSource || media.hasFraming !== hasFraming ||
                media.alt !== expectedItem.alt || media.imageCount !== 1 || !media.hasMedia ||
                media.hasFallback) {
                failures.push(`${context}: ${media.athleteId} did not use its first eligible Gallery image ` +
                    `(item ${media.itemId === expectedItem.id}, source ${media.source === expectedSource}, ` +
                    `framing ${media.hasFraming}/${hasFraming}, images ${media.imageCount}, ` +
                    `media ${media.hasMedia}, fallback ${media.hasFallback}).`);
            }
        } else if (!media.hasFallback || media.hasMedia || media.imageCount !== 0 || media.itemId) {
            failures.push(`${context}: ${media.athleteId} lost its accessible fallback without eligible media.`);
        }
    }
    if (layout.categoryLabels.some(label => label.split(/\s+/).length !== 1)) {
        failures.push(`${context}: an age-graded category still displays more than its first word.`);
    }
    if (!layout.categoryAriaLabels.some(label => label.includes(' '))) {
        failures.push(`${context}: shortened category badges lost their full exported accessible label.`);
    }
    if (!['grid', 'inline-grid'].includes(layout.timeDisplay) || !(layout.paceTop > layout.timeTop)) {
        failures.push(`${context}: time and pace do not use the same deliberate line break.`);
    }
    if (viewport.name === 'mobile') {
        const columnCount = layout.columns.trim().split(/\s+/).filter(Boolean).length;
        if (columnCount !== 3 || layout.height > 280) {
            failures.push(
                `${context}: mobile podium did not stay compact in three columns ` +
                `(${columnCount} columns, ${layout.height}px high).`
            );
        }
    }
    if (layout.overflows) {
        failures.push(`${context}: podium or standings content overflows horizontally.`);
    }
}

async function readVisibleGalleryItems(mode) {
    const manifest = JSON.parse(
        await fs.readFile(path.join(siteRoot, 'gallery-data', `${mode}.json`), 'utf8')
    );
    const suppressionDocument = JSON.parse(
        await fs.readFile(path.join(siteRoot, 'gallery-data', 'hidden-athlete-ids.json'), 'utf8')
    );
    const hiddenAthleteIds = new Set(suppressionDocument.hiddenAthleteIds);
    return manifest.items.filter(item =>
        !item.athleteIds.some(athleteId => hiddenAthleteIds.has(athleteId))
    );
}

async function assertHallOfFameDisplayLabels(page, mode, viewport) {
    const awards = await page.$$eval('#hall-of-fame .hof-award', nodes =>
        nodes.map(node => node.textContent.trim().replace(/\s+/g, ' '))
    );

    if (!awards.some(award => award.includes('10 Mile'))) {
        failures.push(`${mode}/${viewport.name}: expected visible 10 Mile Hall of Fame cards.`);
    }

    if (awards.some(award => award.includes('10mile'))) {
        failures.push(`${mode}/${viewport.name}: Hall of Fame card is displayed as "10mile".`);
    }
}

async function assertAthleteNavigation(page, mode, viewport) {
    const link = page.locator('a[href^="athlete.html?id="]').first();

    if (await link.count() === 0) {
        return;
    }

    const href = await link.getAttribute('href');
    if (!href || !href.includes(`site=${mode}`)) {
        failures.push(`${mode}/${viewport.name}: athlete link does not preserve site parameter.`);
        return;
    }

    await page.goto(new URL(href, page.url()).href, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#athlete-name');
    await page.waitForFunction(() => {
        const name = document.querySelector('#athlete-name')?.textContent?.trim() || '';
        return name && name !== 'Loading...';
    });
    await waitForNetworkToSettle(page);
    await assertResponsiveViewport(page, viewport, `${mode}/${viewport.name} athlete page`);
    await assertBundleMetadataHidden(page, `${mode}/${viewport.name} athlete page`);

    const backHref = await page.locator('.back-link').getAttribute('href');
    if (backHref !== `index.html?site=${mode}`) {
        failures.push(`${mode}/${viewport.name}: back link was "${backHref}", expected index.html?site=${mode}.`);
    }

    await page.goto(new URL(backHref, page.url()).href, { waitUntil: 'domcontentloaded' });

    if (new URL(page.url()).searchParams.get('site') !== mode) {
        failures.push(`${mode}/${viewport.name}: back navigation did not preserve site parameter.`);
    }

    await waitForRenderedChampionship(page, mode);
}

async function assertDirectAthleteProfile(page, mode, viewport) {
    const rows = await readCsvObjects('data/athlete_results.csv');
    const athleteId = rows.find(row => row.AthleteID)?.AthleteID;

    if (!athleteId) {
        return;
    }

    await page.goto(`${preview.baseUrl}/athlete.html?id=${encodeURIComponent(athleteId)}&site=${mode}`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#athlete-name');
    await page.waitForFunction(() => {
        const name = document.querySelector('#athlete-name')?.textContent?.trim() || '';
        return name && name !== 'Loading...' && name !== 'Athlete not found';
    });
    await waitForNetworkToSettle(page);
    await assertPrimaryNavigation(page, mode, viewport, 'athlete');
    await assertNoModeSwitch(page, mode, viewport, 'athlete');
    await assertAthleteHeaderLayout(page, mode, viewport);
    await assertProgressionChart(page, mode, viewport);
    await assertResponsiveViewport(page, viewport, `${mode}/${viewport.name} direct athlete page`);
    await assertBundleMetadataHidden(page, `${mode}/${viewport.name} direct athlete page`);
}

async function assertAthleteHeaderLayout(page, mode, viewport) {
    const context = `${mode}/${viewport.name} athlete header`;
    const layout = await page.evaluate(() => {
        const bounds = selector => {
            const element = document.querySelector(selector);
            if (!element) return null;
            const rect = element.getBoundingClientRect();
            return {
                bottom: rect.bottom,
                height: rect.height,
                left: rect.left,
                right: rect.right,
                top: rect.top
            };
        };

        return {
            athleteHeader: bounds('.athlete-profile-header'),
            athleteLabel: bounds('.athlete-header-label'),
            athleteName: bounds('#athlete-name'),
            backLinkInNavigation: document.querySelectorAll('.site-nav .back-link').length,
            contextCount: document.querySelectorAll('#athlete-context').length,
            mainHeader: bounds('.site-header-main'),
            modeBadgeCount: document.querySelectorAll('.site-mode-badge').length,
            navigation: bounds('.site-navigation-panel'),
            paceControl: bounds('.site-pace-control'),
            primaryNavigation: bounds('.site-nav'),
            profileToplineCount: document.querySelectorAll('.athlete-header-topline').length,
            siteHeader: bounds('.site-header'),
            updated: bounds('#last-updated')
        };
    });

    if (layout.backLinkInNavigation !== 1) {
        failures.push(`${context}: expected the back link in the primary navigation.`);
    }
    if (layout.profileToplineCount !== 0 || layout.contextCount !== 0) {
        failures.push(`${context}: the removed championship-context row is still present.`);
    }
    if (layout.modeBadgeCount !== 0) {
        failures.push(`${context}: the redundant current-site badge is still present.`);
    }
    if (!layout.athleteHeader || layout.athleteHeader.height >= 120) {
        failures.push(`${context}: athlete banner was not reduced below 120px.`);
    }
    if (!layout.athleteLabel || !layout.athleteName || layout.athleteName.left <= layout.athleteLabel.left) {
        failures.push(`${context}: athlete name was not positioned to the right of its label.`);
    }
    if (!layout.updated || !layout.mainHeader || layout.updated.top < layout.mainHeader.top || layout.updated.bottom > layout.mainHeader.bottom + 1) {
        failures.push(`${context}: updated timestamp was not kept in the top header row.`);
    }
    if (!layout.navigation || !layout.mainHeader || layout.navigation.top < layout.mainHeader.bottom - 1) {
        failures.push(`${context}: header controls were not positioned below the title row.`);
    }
    if (!layout.paceControl || !layout.navigation || Math.abs(layout.paceControl.right - layout.navigation.right) > 1) {
        failures.push(`${context}: pace control was not aligned to the right of the menu row.`);
    }
    if (viewport.name === 'desktop' && (!layout.primaryNavigation || !layout.paceControl || layout.paceControl.left - layout.primaryNavigation.right < 24)) {
        failures.push(`${context}: menu links were not separated from the right-aligned pace control.`);
    }
    if (viewport.name === 'desktop' && (!layout.siteHeader || layout.siteHeader.height >= 210)) {
        failures.push(`${context}: main header was not reduced below 210px on desktop.`);
    }
}

// The chart library is vendored and same-origin, so unlike the previous CDN
// build it is reachable under the cross-origin blocking above and this path can
// actually be exercised.
async function runProgressionYearEndTests(browserInstance) {
    for (const mode of modes) {
        for (const viewport of viewports) {
            const label = `${mode}/${viewport.name} progression year-end`;
            const context = await browserInstance.newContext(viewport.contextOptions);
            const page = await context.newPage();
            await context.route('**/*', route => isSameOrigin(route.request().url()) ? route.continue() : route.abort());
            try {
                await page.clock.setFixedTime(new Date('2030-06-15T12:00:00Z'));
                const rows = await readCsvObjects('data/athlete_results.csv');
                await page.goto(`${preview.baseUrl}/athlete.html?id=${encodeURIComponent(rows[0].AthleteID)}&site=${mode}`);
                await page.waitForFunction(() => window.Chart?.getChart(document.getElementById('age-grade-chart')));
                const cases = [
                    { date: '06/10/2025', year: 2030 },
                    { date: '04/10/2030', year: 2030 },
                    { date: '31/12/2030', year: 2030 },
                    { date: '12/11/2032', year: 2032 },
                    { date: '04/10/2030', year: 2031, now: '2031-01-01T12:00:00Z' }
                ];
                for (const scenario of cases) {
                    if (scenario.now) await page.clock.setFixedTime(new Date(scenario.now));
                    const result = await page.evaluate(({date, year}) => {
                        Chart.getChart(document.getElementById('age-grade-chart')).destroy();
                        buildProgressionChart([{ Date: date, AgeGrade: '60%', TimeClass: 'Official', Event: 'Chart fixture', Distance: '5km', Time: '00:25:00' }]);
                        const chart = Chart.getChart(document.getElementById('age-grade-chart'));
                        const points = chart.data.datasets.flatMap(dataset => dataset.data);
                        const end = new Date(year, 11, 31, 23, 59, 59, 999).getTime();
                        return {
                            max: chart.scales.x.max, end,
                            endLabel: chart.scales.x.ticks.at(-1)?.label,
                            points: points.length, score: points[0]?.y,
                            datePreserved: Number(points[0]?.x) === parseDate(date).getTime(),
                            dateVisible: Number(points[0]?.x) >= chart.scales.x.min && Number(points[0]?.x) <= chart.scales.x.max
                        };
                    }, scenario);
                    if (result.max !== result.end || result.endLabel !== `31 Dec ${scenario.year}`) {
                        failures.push(`${label}: ${scenario.date} did not end at the expected visible 31 Dec ${scenario.year} boundary.`);
                    }
                    if (result.points !== 1 || result.score !== 60 || !result.datePreserved || !result.dateVisible) {
                        failures.push(`${label}: ${scenario.date} was changed, clipped or given an invented point.`);
                    }
                }
            } catch (error) {
                failures.push(`${label}: ${error.message}`);
            } finally {
                await context.close();
            }
        }
    }
}

async function assertProgressionChart(page, mode, viewport) {
    const context = `${mode}/${viewport.name}`;
    const progression = page.locator('#progression');

    const outcome = await page.waitForFunction(() => {
        const canvas = document.getElementById('age-grade-chart');
        const text = document.getElementById('progression')?.textContent?.trim() || '';

        if (text) {
            return { state: 'message', text };
        }

        if (!canvas || typeof Chart === 'undefined') {
            return null;
        }

        const instance = Chart.getChart(canvas);

        if (!instance) {
            return null;
        }

        return {
            state: 'chart',
            points: instance.data.datasets.reduce(
                (total, dataset) => total + dataset.data.length,
                0
            ),
            xScaleType: instance.scales.x?.type || ''
        };
    }, null, { timeout: 10000 })
        .then(handle => handle.jsonValue())
        .catch(error => ({ expired: true, timedOut: describesTimeout(error), detail: firstMessageLine(error) }));

    if (!outcome || outcome.expired) {
        const text = normalizeText(await progression.textContent());

        if (outcome && outcome.timedOut) {
            failures.push(
                `${context}: timed out after 10000 ms waiting for the progression chart to render or report a state; last observed section text "${text}".`
            );
        } else {
            failures.push(
                `${context}: progression chart neither rendered nor reported a state (section text: "${text}").`
            );
        }
        return;
    }

    if (outcome.state === 'message') {
        // "No progression data found." is a legitimate exported state. A failure
        // to load the vendored library is not.
        if (!outcome.text.startsWith('No progression data found')) {
            failures.push(`${context}: progression chart reported "${outcome.text}".`);
        }
        return;
    }

    if (outcome.xScaleType !== 'time') {
        failures.push(
            `${context}: progression x-axis was "${outcome.xScaleType}", expected the date adapter's "time" scale.`
        );
    }

    if (outcome.points < 1) {
        failures.push(`${context}: progression chart plotted no exported age-grade points.`);
    }

    const yearEnd = await page.evaluate(() => {
        const chart = Chart.getChart(document.getElementById('age-grade-chart'));
        const newest = Math.max(...chart.data.datasets.flatMap(d => d.data.map(p => Number(p.x))));
        const year = Math.max(new Date().getFullYear(), new Date(newest).getFullYear());
        return { expected: new Date(year, 11, 31, 23, 59, 59, 999).getTime(),
            actual: chart.scales.x.max, label: chart.scales.x.ticks.at(-1)?.label, year };
    });
    if (yearEnd.actual !== yearEnd.expected || yearEnd.label !== `31 Dec ${yearEnd.year}`) {
        failures.push(`${context}: progression chart did not retain a visible year-end boundary.`);
    }

    await assertProgressionSizing(page, mode, viewport);
    // Canvas animation is not a CSS animation, so screenshot() does not wait
    // for it. Check that the visible points have reached their exported values.
    const pointsSettled = await waitForCondition(page, {
        description: 'the visible progression points to settle at their exported values',
        timeoutMs: chartSettleTimeoutMs,
        predicate: () => {
            const chart = Chart.getChart(document.getElementById('age-grade-chart'));
            return chart.data.datasets.every((dataset, datasetIndex) =>
                chart.getDatasetMeta(datasetIndex).data.every((point, pointIndex) => {
                    const exported = dataset.data[pointIndex];
                    return Math.abs(point.x - chart.scales.x.getPixelForValue(exported.x)) <= 0.5
                        && Math.abs(point.y - chart.scales.y.getPixelForValue(exported.y)) <= 0.5;
                })
            );
        },
        observe: () => {
            const chart = Chart.getChart(document.getElementById('age-grade-chart'));
            let worst = 0;
            chart.data.datasets.forEach((dataset, datasetIndex) => {
                chart.getDatasetMeta(datasetIndex).data.forEach((point, pointIndex) => {
                    const exported = dataset.data[pointIndex];
                    worst = Math.max(
                        worst,
                        Math.abs(point.x - chart.scales.x.getPixelForValue(exported.x)),
                        Math.abs(point.y - chart.scales.y.getPixelForValue(exported.y))
                    );
                });
            });
            return { worstPointOffsetPx: Number(worst.toFixed(2)), tolerancePx: 0.5 };
        }
    });
    if (!pointsSettled.ok) {
        failures.push(`${context}: ${pointsSettled.message}`);
    }
    await progression.screenshot({
        path: path.join(artifactsDir, `${mode}-progression-${viewport.name}.png`),
        scale: 'css'
    });
}

async function assertProgressionSizing(page, mode, viewport) {
    const readData = () => page.evaluate(() => {
        const chart = Chart.getChart(document.getElementById('age-grade-chart'));
        return JSON.stringify({
            datasets: chart.data.datasets.map(dataset => dataset.data),
            yMin: chart.scales.y.min,
            yMax: chart.scales.y.max,
            xMin: chart.scales.x.min,
            xMax: chart.scales.x.max
        });
    });
    const originalData = await readData();
    const originalViewport = page.viewportSize();
    // Reproduce the reported resize path without reloading: narrow, intermediate,
    // then wide. A fresh navigation alone misses a chart that gets stuck small.
    const widths = viewport.name === 'desktop' ? [390, 768, 1920, 2560, 1440] : [originalViewport.width];

    // Probes for a failure nobody has explained yet.
    //
    // This wait has expired twice with the canvas exactly one viewport step
    // behind while its container had already reflowed correctly -- once against
    // a 5 s budget and once against 30 s. A thirty-second wait for a
    // `ResizeObserver` callback is not a slow machine, so the question is
    // whether the callback and the frames arrive at all. Neither CPU
    // saturation nor a second concurrent Chromium reproduces it, so the next
    // occurrence has to explain itself.
    //
    // Behaviour-neutral: these only count things. They are installed before the
    // walk and read only when a wait expires.
    await page.evaluate(() => {
        window.__chartProbe = { frames: 0, resizeCallbacks: 0, chartResizes: 0, installedAt: performance.now() };

        const tick = () => {
            window.__chartProbe.frames += 1;
            requestAnimationFrame(tick);
        };

        requestAnimationFrame(tick);

        const canvas = document.getElementById('age-grade-chart');
        const section = document.getElementById('progression');

        // A second observer on the same element Chart.js watches. If ours fires
        // and the canvas has not changed, Chart.js heard it too and did not
        // act; if ours never fires, the notification itself is not arriving.
        if (typeof ResizeObserver === 'function' && section) {
            new ResizeObserver(() => { window.__chartProbe.resizeCallbacks += 1; }).observe(section);
        }

        const chart = canvas && window.Chart ? Chart.getChart(canvas) : null;

        if (chart && typeof chart.resize === 'function') {
            const original = chart.resize.bind(chart);

            chart.resize = (...args) => {
                window.__chartProbe.chartResizes += 1;
                return original(...args);
            };
        }
    });

    // Everything a reader would want and cannot get afterwards. Read only on a
    // timeout, so a passing run is unchanged.
    const chartDiagnostics = () => page.evaluate(() => {
        const canvas = document.getElementById('age-grade-chart');
        const section = document.getElementById('progression');
        const style = getComputedStyle(section);
        const rect = canvas.getBoundingClientRect();
        const chart = Chart.getChart(canvas);
        const probe = window.__chartProbe || {};

        return {
            frames: probe.frames ?? null,
            resizeCallbacks: probe.resizeCallbacks ?? null,
            chartResizes: probe.chartResizes ?? null,
            msSinceProbeInstalled: probe.installedAt === undefined
                ? null
                : Math.round(performance.now() - probe.installedAt),
            visibilityState: document.visibilityState,
            hasFocus: document.hasFocus(),
            innerWidth: window.innerWidth,
            devicePixelRatio: window.devicePixelRatio,
            sectionClientWidth: section.clientWidth,
            sectionPadding: `${style.paddingLeft} ${style.paddingRight}`,
            // Chart.js sizes the canvas from its PARENT, not from the section,
            // so the parent's own width is the measurement that decides the
            // outcome. Recording only the section left the one gap that
            // mattered when this first fired.
            frame: (() => {
                const parent = canvas.parentElement;

                if (!parent) {
                    return null;
                }

                const parentStyle = getComputedStyle(parent);
                const parentRect = parent.getBoundingClientRect();

                return {
                    tag: parent.tagName.toLowerCase(),
                    className: parent.className || null,
                    clientWidth: parent.clientWidth,
                    rectWidth: Number(parentRect.width.toFixed(2)),
                    rectHeight: Number(parentRect.height.toFixed(2)),
                    display: parentStyle.display,
                    position: parentStyle.position,
                    width: parentStyle.width,
                    height: parentStyle.height,
                    boxSizing: parentStyle.boxSizing
                };
            })(),
            canvasPosition: getComputedStyle(canvas).position,
            offsetParentTag: canvas.offsetParent ? canvas.offsetParent.tagName.toLowerCase() : null,
            canvasRect: { width: Number(rect.width.toFixed(2)), height: Number(rect.height.toFixed(2)) },
            canvasAttributes: { width: canvas.width, height: canvas.height },
            canvasStyle: { width: canvas.style.width, height: canvas.style.height },
            chartSize: chart ? { width: chart.width, height: chart.height } : null
        };
    }).catch(error => ({ unavailable: firstMessageLine(error) }));

    const reportChartDiagnostics = async (label, width) => {
        const detail = await chartDiagnostics();
        const shot = path.join(artifactsDir, `${mode}-${viewport.name}-chart-stall-${width}px.png`);

        failures.push(`${mode}/${viewport.name}: ${label} at ${width}px; chart diagnostics ${JSON.stringify(detail)}`);

        try {
            await page.screenshot({ path: shot, fullPage: false });
            failures.push(`${mode}/${viewport.name}: chart stall screenshot saved to ${path.relative(repoRoot, shot)}`);
        } catch (error) {
            failures.push(`${mode}/${viewport.name}: chart stall screenshot could not be saved: ${firstMessageLine(error)}`);
        }
    };

    try {
        for (const width of widths) {
            await page.setViewportSize({ width, height: originalViewport.height });
            const fits = await waitForCondition(page, {
                description: `the progression chart to fit its available width and readable height at ${width}px`,
                timeoutMs: chartSettleTimeoutMs,
                predicate: () => {
                    const canvas = document.getElementById('age-grade-chart');
                    const section = document.getElementById('progression');
                    const chart = Chart.getChart(canvas);
                    const rect = canvas.getBoundingClientRect();
                    const style = getComputedStyle(section);
                    const availableWidth = section.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
                    const ratio = window.devicePixelRatio;
                    return Math.abs(rect.width - availableWidth) <= 2
                        && rect.height >= 279 && rect.height <= 521
                        && Math.abs(chart.width - rect.width) <= 2
                        && Math.abs(chart.height - rect.height) <= 2
                        && Math.abs(canvas.width - rect.width * ratio) <= 3
                        && Math.abs(canvas.height - rect.height * ratio) <= 3;
                },
                observe: () => {
                    const canvas = document.getElementById('age-grade-chart');
                    const section = document.getElementById('progression');
                    const chart = Chart.getChart(canvas);
                    const rect = canvas.getBoundingClientRect();
                    const style = getComputedStyle(section);
                    return {
                        availableWidth: Number((section.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)).toFixed(2)),
                        rectWidth: Number(rect.width.toFixed(2)),
                        rectHeight: Number(rect.height.toFixed(2)),
                        chartWidth: chart ? chart.width : null,
                        chartHeight: chart ? chart.height : null,
                        canvasWidth: canvas.width,
                        canvasHeight: canvas.height,
                        devicePixelRatio: window.devicePixelRatio
                    };
                }
            });

            if (!fits.ok) {
                failures.push(`${mode}/${viewport.name}: ${fits.message}`);
                await reportChartDiagnostics('the chart never fitted', width);
            }
            // Fitting for one frame must not hide a canvas that keeps shrinking
            // or growing, so require the fitted size to HOLD continuously. A
            // single sample taken 250 ms later could not distinguish a settled
            // chart from the gap between two resize notifications.
            await page.evaluate(() => { window.__progressionStableSince = null; });

            const stable = await waitForCondition(page, {
                description: `the progression chart size to remain stable for ${chartStableHoldMs} ms at ${width}px`,
                timeoutMs: chartSettleTimeoutMs,
                argument: chartStableHoldMs,
                predicate: holdMs => {
                    const chart = Chart.getChart(document.getElementById('age-grade-chart'));
                    const section = document.getElementById('progression');
                    const style = getComputedStyle(section);
                    const availableWidth = section.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);

                    if (!(Math.abs(chart.width - availableWidth) <= 2 && chart.height >= 279 && chart.height <= 521)) {
                        window.__progressionStableSince = null;
                        return false;
                    }
                    if (window.__progressionStableSince === null) {
                        window.__progressionStableSince = performance.now();
                    }
                    return performance.now() - window.__progressionStableSince >= holdMs;
                },
                observe: () => {
                    const chart = Chart.getChart(document.getElementById('age-grade-chart'));
                    const section = document.getElementById('progression');
                    const style = getComputedStyle(section);
                    return {
                        availableWidth: Number((section.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)).toFixed(2)),
                        chartWidth: chart ? chart.width : null,
                        chartHeight: chart ? chart.height : null,
                        stableForMs: window.__progressionStableSince === null
                            ? 0
                            : Math.round(performance.now() - window.__progressionStableSince)
                    };
                }
            });

            if (!stable.ok) {
                failures.push(`${mode}/${viewport.name}: ${stable.message}`);
                await reportChartDiagnostics('the chart size never settled', width);
            }
            if (width >= 1920) {
                // Measured against the viewport's CONTENT width, not the width
                // that was asked for. A real window spends about 16px of it on
                // a scrollbar and headless Chromium spends none, so a bound
                // derived from the requested width passes headless at 1824px
                // and fails a visible window at 1808px -- which it did, five
                // runs out of five, with nothing wrong with the page.
                //
                // `clientWidth` is what the page actually has to lay out in, so
                // this still catches a chart that is genuinely too narrow
                // instead of being loosened until nothing can trip it.
                const measured = await page.locator('#age-grade-chart').evaluate(canvas => ({
                    canvasWidth: canvas.getBoundingClientRect().width,
                    contentWidth: document.documentElement.clientWidth
                }));
                const allowed = Math.min(measured.contentWidth - 100, 2150);

                if (measured.canvasWidth < allowed) {
                    failures.push(`${mode}/${viewport.name}: progression chart remained unnecessarily narrow at ${width}px ` +
                        `(${measured.canvasWidth}px canvas, ${measured.contentWidth}px of content width, ${allowed}px expected).`);
                }
            }
            if (await readData() !== originalData) {
                failures.push(`${mode}/${viewport.name}: resizing changed progression points or axis bounds at ${width}px.`);
            }
        }
    } finally {
        await page.setViewportSize(originalViewport);
    }
}

// Checked explicitly rather than inferred from the overflow assertion: a page
// missing the tag simply lays out at the ~980px fallback width, which does not
// overflow and so would otherwise pass unnoticed.
async function assertResponsiveViewport(page, viewport, context) {
    const layout = await page.evaluate(() => ({
        content: document.querySelector('meta[name="viewport"]')?.getAttribute('content') || '',
        robots: document.querySelector('meta[name="robots"]')?.getAttribute('content') || '',
        lang: document.documentElement.getAttribute('lang') || '',
        clientWidth: document.documentElement.clientWidth
    }));

    // The site is deliberately kept out of search results by this tag rather
    // than by a robots.txt Disallow, so a page shipping without it would be
    // indexed while every other page is not.
    if (!/\bnoindex\b/i.test(layout.robots)) {
        failures.push(
            `${context}: missing a noindex robots meta tag (found "${layout.robots}").`
        );
    }

    if (!/width\s*=\s*device-width/i.test(layout.content)) {
        failures.push(
            `${context}: missing a width=device-width viewport meta tag (found "${layout.content}").`
        );
    }

    if (!layout.lang) {
        failures.push(`${context}: <html> has no lang attribute.`);
    }

    const expectedWidth = viewport.contextOptions.viewport.width;

    if (layout.clientWidth > expectedWidth + 1) {
        failures.push(
            `${context}: laid out at ${layout.clientWidth}px inside a ${expectedWidth}px viewport, ` +
            'so the meta viewport tag is not being applied.'
        );
    }
}

async function assertBundleMetadataHidden(page, context) {
    const manifestRows = await readCsvObjects('data/export_manifest.csv');
    const bundleId = manifestRows[0]?.ExportBundleID || '';
    const bodyText = normalizeText(await page.locator('body').textContent());

    if (bodyText.includes('ExportBundleID')) {
        failures.push(`${context}: rendered the ExportBundleID metadata column name.`);
    }

    if (bundleId && bodyText.includes(bundleId)) {
        failures.push(`${context}: rendered export bundle metadata value "${bundleId}".`);
    }
}

async function assertAthleteOfficialMedals(page, mode, viewport) {
    const medalScenario = await findMedalledAthleteScenario(mode);

    if (!medalScenario) {
        return;
    }

    const requestUrls = [];
    const captureRequest = request => {
        if (isSameOrigin(request.url())) {
            requestUrls.push(request.url());
        }
    };

    page.on('request', captureRequest);

    try {
        await page.goto(`${preview.baseUrl}/athlete.html?id=${encodeURIComponent(medalScenario.athleteId)}&site=${mode}`, { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('#athlete-name');
        await page.waitForFunction(() => {
            const name = document.querySelector('#athlete-name')?.textContent?.trim() || '';
            return name && name !== 'Loading...' && name !== 'Athlete not found';
        });
        await page.locator('#official-medals-section:not(.hidden) .official-medal').first().waitFor({ state: 'visible' });
        await waitForNetworkToSettle(page);
    } finally {
        page.off('request', captureRequest);
    }

    const requestedPaths = requestUrls
        .map(sameOriginRequestPath)
        .filter(Boolean);
    const officialMedalsPath = `data/${mode}/official_medals.csv`;

    if (!requestedPaths.includes(officialMedalsPath)) {
        failures.push(`${mode}/${viewport.name}: athlete medal profile did not request ${officialMedalsPath}.`);
    }

    const leaderboardPaths = await athleteMedalForbiddenLeaderboardPaths(mode);
    const requestedLeaderboardPaths = leaderboardPaths.filter(file => requestedPaths.includes(file));

    if (requestedLeaderboardPaths.length) {
        failures.push(`${mode}/${viewport.name}: athlete medal profile requested leaderboard data: ${requestedLeaderboardPaths.join(', ')}.`);
    }

    await assertDisplayedOfficialMedals(page, mode, viewport, medalScenario.medals);
}

async function assertAgeGradeStandards(page, mode, viewport) {
    const paceScenario = await findAgeGradePaceScenario(mode);

    if (!paceScenario) {
        failures.push(`${mode}/${viewport.name}: no athlete has all required age-grade pace examples.`);
        return;
    }

    await page.goto(
        `${preview.baseUrl}/athlete.html?id=${encodeURIComponent(paceScenario.athleteId)}&site=${mode}`,
        { waitUntil: 'domcontentloaded' }
    );
    await page.locator('#age-grade-standards-section:not(.hidden)').waitFor({ state: 'visible' });
    await waitForNetworkToSettle(page);

    const section = page.locator('#age-grade-standards-section');
    const control = page.locator('.site-pace-control');
    const perKm = control.getByRole('button', { name: 'Show pace per kilometre' });
    const perMile = control.getByRole('button', { name: 'Show pace per mile' });
    const context = `${mode}/${viewport.name}`;

    await expectText(
        page,
        '.age-grade-standards-intro p',
        'Target times and required pace. Pace is rounded down to the nearest tenth of a second.',
        `${context} age-grade pace helper`
    );

    if (await section.locator('.pace-unit-control').count() !== 0) {
        failures.push(`${context}: age-grade standards rendered a duplicate pace control.`);
    }
    if (await perKm.getAttribute('aria-pressed') !== 'true') {
        failures.push(`${context}: header /km was not selected for a first-time visitor.`);
    }
    if (await perMile.getAttribute('aria-pressed') !== 'false') {
        failures.push(`${context}: header /mi was selected before the user changed pace unit.`);
    }

    await assertRenderedAgeGradePaces(section, paceScenario.examples, 'km', context);
    await section.screenshot({
        path: path.join(artifactsDir, `${mode}-age-grade-standards-${viewport.name}-km.png`)
    });

    await perMile.focus();
    await page.keyboard.press('Enter');

    if (await perMile.getAttribute('aria-pressed') !== 'true') {
        failures.push(`${context}: keyboard selection did not activate /mi.`);
    }
    if (await perKm.getAttribute('aria-pressed') !== 'false') {
        failures.push(`${context}: /km remained pressed after selecting /mi.`);
    }

    await assertRenderedAgeGradePaces(section, paceScenario.examples, 'mi', context);
    await section.screenshot({
        path: path.join(artifactsDir, `${mode}-age-grade-standards-${viewport.name}-mi.png`)
    });

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('#age-grade-standards-section:not(.hidden)').waitFor({ state: 'visible' });

    const reloadedSection = page.locator('#age-grade-standards-section');
    const reloadedControl = page.locator('.site-pace-control');
    const reloadedPerMile = reloadedControl.getByRole('button', { name: 'Show pace per mile' });
    const reloadedPerKm = reloadedControl.getByRole('button', { name: 'Show pace per kilometre' });
    if (await reloadedPerMile.getAttribute('aria-pressed') !== 'true') {
        failures.push(`${context}: /mi selection did not persist after reload.`);
    }
    await assertRenderedAgeGradePaces(reloadedSection, paceScenario.examples, 'mi', `${context} after reload`);
    await assertVisiblePaceUnit(page.locator('#personal-bests'), 'mi', `${context} athlete profile paces`);

    await reloadedPerKm.click();
    await assertRenderedAgeGradePaces(reloadedSection, paceScenario.examples, 'km', `${context} restored to km`);
}

async function assertRenderedAgeGradePaces(section, examples, unit, context) {
    for (const example of examples) {
        const rows = section.locator('tbody tr');
        const rowIndex = await rows.evaluateAll(
            (elements, distance) => elements.findIndex(element =>
                element.querySelector('th')?.textContent?.trim() === distance
            ),
            example.distance
        );

        if (rowIndex < 0) {
            failures.push(`${context}: no age-grade standards row was rendered for ${example.distance}.`);
            continue;
        }

        const row = rows.nth(rowIndex);
        const cells = row.locator('td');
        const cellIndex = await cells.evaluateAll(
            (elements, targetTime) => elements.findIndex(element =>
                element.querySelector('.age-grade-target-time')?.textContent?.trim() === targetTime
            ),
            example.targetTime
        );

        if (cellIndex < 0) {
            failures.push(
                `${context}: ${example.distance} did not render target time ${example.targetTime}.`
            );
            continue;
        }

        const cell = cells.nth(cellIndex);
        const targetTime = normalizeText(await cell.locator('.age-grade-target-time').textContent());
        const paces = cell.locator('.age-grade-pace');
        const visiblePaces = [];

        for (let index = 0; index < await paces.count(); index += 1) {
            const pace = paces.nth(index);
            if (await pace.isVisible()) {
                visiblePaces.push(pace);
            }
        }

        const visiblePaceCount = visiblePaces.length;
        const expectedPace = `${example[unit]} /${unit}`;

        if (targetTime !== example.targetTime) {
            failures.push(
                `${context}: ${example.distance} target time was "${targetTime}", expected "${example.targetTime}".`
            );
        }
        if (visiblePaceCount !== 1) {
            failures.push(
                `${context}: ${example.distance} showed ${visiblePaceCount} pace values, expected exactly one.`
            );
            continue;
        }

        const actualPace = normalizeText(await visiblePaces[0].textContent());
        if (actualPace !== expectedPace) {
            failures.push(
                `${context}: ${example.distance} pace was "${actualPace}", expected "${expectedPace}".`
            );
        }
    }
}

async function assertDisplayedOfficialMedals(page, mode, viewport, expectedMedals) {
    const cards = page.locator('#official-medals .official-medal');
    const cardCount = await cards.count();

    if (cardCount !== expectedMedals.length) {
        failures.push(`${mode}/${viewport.name}: rendered ${cardCount} official medal cards, expected ${expectedMedals.length}.`);
    }

    const comparableCount = Math.min(cardCount, expectedMedals.length);

    for (let index = 0; index < comparableCount; index += 1) {
        const medal = expectedMedals[index];
        const text = normalizeText(await cards.nth(index).textContent());
        const expectedValues = [
            medal.AwardTitle,
            medal.Period,
            medal.Distance,
            medal.Time ? `Time: ${medal.Time}` : '',
            medal.AgeGrade ? `Age grade: ${medal.AgeGrade}` : '',
            medal.EventName,
            formatWebsiteDate(medal.EventDate),
            medal.Place ? `#${medal.Place}` : ''
        ].filter(Boolean);

        for (const expectedValue of expectedValues) {
            if (!text.includes(normalizeText(expectedValue))) {
                failures.push(`${mode}/${viewport.name}: official medal card ${index + 1} did not include exported value "${expectedValue}".`);
            }
        }
    }
}

async function assertVacantStatesRender(page, mode, viewport) {
    const hallRows = await readCsvObjects(`data/${mode}/halloffame.csv`);
    const hasVacant = hallRows.some(row => String(row.Participant || '').toLowerCase().includes('vacant'));

    if (!hasVacant) {
        return;
    }

    const vacantCards = await page.locator('.hof-card.vacant').count();
    if (vacantCards < 1) {
        failures.push(`${mode}/${viewport.name}: Hall of Fame has vacant data but no vacant card rendered.`);
    }
}

async function expectText(page, selector, expected, label) {
    const actual = await page.locator(selector).first().textContent();

    if (actual?.trim() !== expected) {
        throw new Error(`${label} was "${actual?.trim()}", expected "${expected}".`);
    }
}

async function expectCountAtLeast(page, selector, minimum, label) {
    const count = await page.locator(selector).count();

    if (count < minimum) {
        throw new Error(`${label} count was ${count}, expected at least ${minimum}.`);
    }
}

async function expectedSiteName(mode) {
    const rows = await readCsvObjects(`data/${mode}/siteinfo.csv`);
    const row = rows.find(candidate => candidate.Label === 'SiteName');
    return row?.Value || (mode === 'everyone' ? 'Age-Graded Running Championships' : 'Family Running Championships');
}

async function hasAthleteData() {
    const rows = await readCsvObjects('data/athlete_results.csv');
    return rows.some(row => row.AthleteID);
}

async function expectedOverviewRecentRows(mode) {
    const [officialRows, windowEnd] = await Promise.all([
        overviewOfficialRows(mode),
        overviewReferenceDate(mode)
    ]);
    const windowStart = subtractCalendarMonths(windowEnd, 6);

    return officialRows
        .filter(row => row.parsedDate >= windowStart && row.parsedDate <= windowEnd)
        .sort((a, b) =>
            b.parsedDate - a.parsedDate ||
            String(a.Participant || '').localeCompare(String(b.Participant || '')) ||
            a.__csvIndex - b.__csvIndex
        );
}

async function expectedOverviewActivityRows(mode) {
    const [officialRows, windowEnd] = await Promise.all([
        overviewOfficialRows(mode),
        overviewReferenceDate(mode)
    ]);
    const windowStart = subtractCalendarMonths(windowEnd, 12);
    const counts = new Map();

    for (const row of officialRows.filter(candidate =>
        candidate.parsedDate >= windowStart && candidate.parsedDate <= windowEnd
    )) {
        const athleteId = cleanAthleteId(row.AthleteID);
        const current = counts.get(athleteId) || {
            count: 0,
            name: row.Participant || row.AthleteID
        };

        current.count += 1;
        counts.set(athleteId, current);
    }

    return [...counts.values()]
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

async function overviewOfficialRows(mode) {
    const [athleteRows, siteAthleteIds] = await Promise.all([
        readCsvObjects('data/athlete_results.csv'),
        overviewSiteAthleteIds(mode)
    ]);

    return athleteRows
        .filter(row => row.AthleteID && siteAthleteIds.has(cleanAthleteId(row.AthleteID)))
        .filter(row => String(row.TimeClass || '').toLowerCase() === 'official')
        .map((row, index) => ({
            ...row,
            __csvIndex: index,
            parsedDate: parseOverviewDate(row.Date)
        }))
        .filter(row => row.parsedDate);
}

async function overviewReferenceDate(mode) {
    const siteInfoRows = await readCsvObjects(`data/${mode}/siteinfo.csv`);
    const updatedAt = siteInfoRows.find(row => row.Label === 'LastUpdatedUTC')?.Value || '';
    return parseOverviewDate(String(updatedAt).split('T')[0]) || new Date();
}

async function overviewSiteAthleteIds(mode) {
    const ids = new Set();
    const standardsRows = await readCsvObjects(`data/${mode}/age_grade_standards.csv`);

    for (const row of standardsRows) {
        const id = cleanAthleteId(row.AthleteId || row.AthleteID || row['Athlete ID']);
        if (id) ids.add(id);
    }

    if (!ids.size && mode === 'everyone') {
        const athleteRows = await readCsvObjects('data/athlete_results.csv');
        for (const row of athleteRows) {
            const id = cleanAthleteId(row.AthleteID);
            if (id) ids.add(id);
        }
    }

    return ids;
}

function parseOverviewDate(value) {
    const text = String(value || '').trim();
    const exportedMatch = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    const isoMatch = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    let year;
    let month;
    let day;

    if (exportedMatch) {
        [, day, month, year] = exportedMatch.map(Number);
    } else if (isoMatch) {
        [, year, month, day] = isoMatch.map(Number);
    } else {
        return null;
    }

    const parsed = new Date(year, month - 1, day);
    return parsed.getFullYear() === year && parsed.getMonth() === month - 1 && parsed.getDate() === day
        ? parsed
        : null;
}

function subtractCalendarMonths(value, months) {
    const result = new Date(value.getTime());
    const originalDay = result.getDate();
    result.setDate(1);
    result.setMonth(result.getMonth() - months);
    result.setDate(Math.min(originalDay, new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate()));
    return result;
}

function formatWebsiteDate(value) {
    const parsed = parseOverviewDate(value);
    if (!parsed) return String(value || '');

    const months = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];
    return `${parsed.getDate()} ${months[parsed.getMonth()]} ${parsed.getFullYear()}`;
}

function cleanAthleteId(value) {
    return String(value || '').trim().toLowerCase();
}

async function findMedalledAthleteScenario(mode) {
    const medalRows = await readCsvObjects(`data/${mode}/official_medals.csv`);
    const athleteRows = await readCsvObjects('data/athlete_results.csv');
    const athleteIds = new Set(athleteRows.map(row => row.AthleteID).filter(Boolean));
    const medalsByAthlete = new Map();

    for (const medal of sortRowsByExportedOrder(medalRows).filter(row => athleteIds.has(row.AthleteId))) {
        if (!medalsByAthlete.has(medal.AthleteId)) {
            medalsByAthlete.set(medal.AthleteId, []);
        }

        medalsByAthlete.get(medal.AthleteId).push(medal);
    }

    const [athleteId, medals] = medalsByAthlete.entries().next().value || [];

    return athleteId
        ? { athleteId, medals }
        : null;
}

async function findAgeGradePaceScenario(mode) {
    const rows = await readCsvObjects(`data/${mode}/age_grade_standards.csv`);
    const examples = [
        { distance: '5 km', targetTime: '00:20:13', km: '4:02.6', mi: '6:30.4' },
        { distance: '10 Mile', targetTime: '01:07:20', km: '4:11.0', mi: '6:44.0' },
        { distance: 'Half Marathon', targetTime: '01:29:35', km: '4:14.7', mi: '6:50.0' },
        { distance: 'Marathon', targetTime: '02:24:12', km: '3:25.0', mi: '5:29.9' }
    ];
    const athleteIds = [...new Set(rows.map(row => row.AthleteId).filter(Boolean))];
    const athleteId = athleteIds.find(candidate => examples.every(example =>
        rows.some(row =>
            row.AthleteId === candidate &&
            row.Distance === example.distance &&
            row.RequiredTime === example.targetTime &&
            row.pace_per_km === example.km &&
            row.pace_per_mile === example.mi
        )
    ));

    return athleteId ? { athleteId, examples } : null;
}

async function athleteMedalForbiddenLeaderboardPaths(mode) {
    const webtables = await readCsvObjects(`data/${mode}/webtables.csv`);
    const paths = new Set([`data/${mode}/webtables.csv`]);

    for (const row of webtables) {
        if (row.FileName) {
            paths.add(`data/${mode}/${row.FileName}`);
        }
    }

    return [...paths];
}

async function readCsvObjects(relativePath) {
    const text = await fs.readFile(path.join(siteRoot, relativePath), 'utf8');
    const rows = parseCsv(text);
    const headers = rows[0] || [];

    return rows.slice(1)
        .filter(row => row.some(value => value !== ''))
        .map(row => Object.fromEntries(headers.map((header, index) => [header, row[index] || ''])));
}

async function publicCsvExists(relativePath) {
    try {
        await fs.access(path.join(siteRoot, relativePath));
        return true;
    } catch {
        return false;
    }
}

function sortRowsByExportedOrder(rows) {
    return rows
        .map((row, index) => ({
            ...row,
            __csvIndex: index
        }))
        .sort(compareExportedRowOrder);
}

function compareExportedRowOrder(a, b) {
    const sortA = exportedSortValue(a);
    const sortB = exportedSortValue(b);

    if (sortA !== null && sortB !== null && sortA !== sortB) {
        return sortA - sortB;
    }

    return a.__csvIndex - b.__csvIndex;
}

function exportedSortValue(row) {
    for (const field of ['SortOrder', 'DisplayOrder', 'Order']) {
        if (!Object.prototype.hasOwnProperty.call(row, field)) {
            continue;
        }

        const value = Number(row[field]);

        if (Number.isFinite(value)) {
            return value;
        }
    }

    return null;
}

function sameOriginRequestPath(url) {
    try {
        return decodeURIComponent(new URL(url).pathname)
            .replace(/^\/+/, '')
            .replace(/\\/g, '/');
    } catch {
        return '';
    }
}

function normalizeText(value) {
    return String(value || '').replace(/\s+/g, ' ').trim();
}

function quoteCsvField(value) {
    return `"${String(value).replace(/"/g, '""')}"`;
}

function parseCsv(text) {
    const rows = [];
    let row = [];
    let value = '';
    let insideQuotes = false;

    for (let index = 0; index < text.length; index += 1) {
        const char = text[index];
        const next = text[index + 1];

        if (char === '"') {
            if (insideQuotes && next === '"') {
                value += '"';
                index += 1;
            } else {
                insideQuotes = !insideQuotes;
            }
            continue;
        }

        if (char === ',' && !insideQuotes) {
            row.push(value.trim());
            value = '';
            continue;
        }

        if ((char === '\n' || char === '\r') && !insideQuotes) {
            row.push(value.trim());
            rows.push(row);
            row = [];
            value = '';

            if (char === '\r' && next === '\n') {
                index += 1;
            }
            continue;
        }

        value += char;
    }

    if (value.length || row.length) {
        row.push(value.trim());
        rows.push(row);
    }

    return rows;
}

function isSameOrigin(url) {
    try {
        return new URL(url).origin === new URL(preview.baseUrl).origin;
    } catch {
        return false;
    }
}
