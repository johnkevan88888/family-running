(function (root, factory) {
    const contract = factory();
    if (typeof module === 'object' && module.exports) {
        module.exports = contract;
    } else {
        root.celebrityLeagueContract = contract;
    }
})(globalThis, function () {
    'use strict';

    const celebrityLeaguePath = 'data/celebrity_league.csv';
    const comparisonPlacementsPath = 'data/celebrity_comparison_placements.csv';
    const celebrityLeagueOverall = 'Overall';
    const comparisonSlugs = new Map([
        [celebrityLeagueOverall, 'overall'], ['5 km', '5km'], ['10 km', '10km'],
        ['10 Mile', '10mile'], ['Half Marathon', 'halfmarathon'], ['Marathon', 'marathon']
    ]);
    const comparisonPlacementsHeaders = ['Site', 'League', 'AthleteID', 'InsertAfter', 'ExportBundleID'];
    const celebrityLeagueHeaders = [
        'League', 'Rank', 'CelebrityID', 'Celebrity', 'KnownFor', 'Nationality', 'Distance',
        'Event', 'RaceDate', 'FinishTime', 'AgeGrade', 'ResultURL', 'CourseType',
        'RaceYear', 'TimeClass', 'SexAgeEvent', 'AgeGradedCategory', 'ExportBundleID'
    ];
    const timeClasses = new Set(['Official', 'Sourced']);

    function isDate(value) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
        const date = new Date(value);
        return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value;
    }

    function isCelebrityResultUrl(value) {
        if (!value?.startsWith('https://') || /[\s\\]/.test(value)) return false;
        try {
            const url = new URL(value);
            return Boolean(url.hostname && !url.username && !url.password);
        } catch {
            return false;
        }
    }

    function hasRaceDetails(row) {
        const ageEvent = /^[MF]\d{1,3}\|(.+)$/.exec(row.SexAgeEvent);
        const eventDistance = row.Distance === 'Half Marathon' ? 'H. Mar' : row.Distance;
        return row.RaceYear === row.RaceDate.slice(0, 4) && timeClasses.has(row.TimeClass) &&
            ageEvent?.[1] === eventDistance && Boolean(row.AgeGradedCategory);
    }

    function readCelebrityLeague(rows, bundleId, rowCount) {
        if (!bundleId || !Array.isArray(rows) || rows.length !== rowCount + 1 ||
            rows[0]?.length !== celebrityLeagueHeaders.length ||
            !celebrityLeagueHeaders.every((header, index) => rows[0][index] === header)) {
            throw new Error('Celebrity league schema or row count disagrees with the export manifest.');
        }

        const leagues = new Map([[celebrityLeagueOverall, []]]);
        const idsByLeague = new Map([[celebrityLeagueOverall, new Set()]]);
        const resultsById = new Map();
        for (const fields of rows.slice(1)) {
            if (fields.length !== celebrityLeagueHeaders.length) throw new Error('Incomplete celebrity league row.');
            const row = Object.fromEntries(celebrityLeagueHeaders.map((name, i) => [name, fields[i]]));
            if (row.ExportBundleID !== bundleId || !row.Celebrity || !row.KnownFor || !row.Nationality ||
                !row.Event || !isDate(row.RaceDate) || !/^celeb-[a-z0-9-]+$/.test(row.CelebrityID) ||
                !/^[1-9]\d*$/.test(row.Rank) || !/^\d+:([0-5]\d):([0-5]\d)(\.\d{1,3})?$/.test(row.FinishTime) ||
                !/^(?:[1-9]\d*|0)\.\d{2}%$/.test(row.AgeGrade) || !isCelebrityResultUrl(row.ResultURL) ||
                !row.Distance || row.Distance === celebrityLeagueOverall || !hasRaceDetails(row) ||
                (row.League !== celebrityLeagueOverall && row.League !== row.Distance)) {
                throw new Error('Invalid celebrity league result.');
            }
            if (!leagues.has(row.League)) {
                leagues.set(row.League, []);
                idsByLeague.set(row.League, new Set());
            }
            const entries = leagues.get(row.League);
            const ids = idsByLeague.get(row.League);
            const rank = Number(row.Rank);
            if (ids.has(row.CelebrityID) || ![entries.length + 1, Number(entries.at(-1)?.Rank)].includes(rank)) {
                throw new Error('Duplicate celebrity or invalid rank in a league.');
            }
            const grade = Number(row.AgeGrade.slice(0, -1));
            if (grade <= 0 || (entries.length && Number(entries.at(-1).AgeGrade.slice(0, -1)) < grade)) {
                throw new Error('Celebrity age grades are out of order.');
            }
            entries.push(row);
            ids.add(row.CelebrityID);
            if (row.League !== celebrityLeagueOverall) {
                const results = resultsById.get(row.CelebrityID) || new Map();
                results.set(row.Distance, row);
                resultsById.set(row.CelebrityID, results);
            }
        }

        const overall = leagues.get(celebrityLeagueOverall);
        if (overall.length !== resultsById.size) throw new Error('Overall and distance leagues contain different celebrities.');
        for (const row of overall) {
            const corresponding = resultsById.get(row.CelebrityID)?.get(row.Distance);
            const hasSameResult = corresponding && celebrityLeagueHeaders.slice(2).every(field => corresponding[field] === row[field]);
            if (!hasSameResult) throw new Error('The overall celebrity result must appear in its distance league.');
        }
        return leagues;
    }

    function readComparisonPlacements(rows, bundleId, rowCount, leagues) {
        if (rows.length !== rowCount + 1 || rows[0]?.length !== comparisonPlacementsHeaders.length ||
            !comparisonPlacementsHeaders.every((header, index) => rows[0][index] === header)) {
            throw new Error('Invalid comparison placements schema or row count.');
        }

        const sites = new Map([['family', new Map()], ['everyone', new Map()]]);
        for (const fields of rows.slice(1)) {
            const [site, league, athleteId, insertAfter, rowBundle] = fields;
            const positions = sites.get(site);
            if (fields.length !== comparisonPlacementsHeaders.length || !positions || !comparisonSlugs.has(league) ||
                !leagues.has(league) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(athleteId) ||
                !/^(0|[1-9]\d*)$/.test(insertAfter) || Number(insertAfter) > leagues.get(league).length || rowBundle !== bundleId) {
                throw new Error('Invalid comparison placement.');
            }
            if (!positions.has(league)) positions.set(league, new Map());
            const athletes = positions.get(league);
            if (athletes.has(athleteId)) throw new Error('Duplicate comparison placement.');
            athletes.set(athleteId, Number(insertAfter));
        }
        return sites;
    }

    return Object.freeze({
        celebrityLeaguePath, celebrityLeagueOverall, celebrityLeagueHeaders: Object.freeze(celebrityLeagueHeaders),
        readCelebrityLeague, comparisonPlacementsPath, comparisonSlugs,
        comparisonPlacementsHeaders: Object.freeze(comparisonPlacementsHeaders), readComparisonPlacements
    });
});
