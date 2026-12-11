import { activeJoinSuffix, activeRowClause } from '@/db/softDeleteSql';
import {
  tableEventsSeries,
  tableEventsSeriesRoundResults,
  tableEventsSeriesRounds,
  tableEventsSeriesStandings,
  tablePilots,
  tablePlanes,
} from '@/tables';

const pilotCallsignSql = `COALESCE(NULLIF(p.dcs_callsign, ''), NULLIF(p.il_callsign, ''), p.username)`;

export const queryProxySeriesRoundForScoring = `
SELECT
  sr.id,
  sr.series_id AS "seriesId",
  s.title_en AS "seriesTitleEn",
  sr.position,
  sr.title_en AS "titleEn",
  sr.title_ru AS "titleRu",
  sr.entry_type AS "entryType",
  to_char(sr.start_date, 'YYYY-MM-DD') AS "startDate",
  to_char(sr.end_date, 'YYYY-MM-DD') AS "endDate",
  sr.timezone,
  s.timezone AS "seriesTimezone",
  sr.best_results_count AS "bestResultsCount",
  sr.status,
  sr.schedule_pattern AS "schedulePattern",
  sr.scoring_config AS "scoringConfig"
FROM ${tableEventsSeriesRounds} sr
INNER JOIN ${tableEventsSeries} s ON s.id = sr.series_id${activeJoinSuffix('s')}
WHERE sr.id = $1
  AND ${activeRowClause('sr')}
LIMIT 1
`;

export const queryProxySeriesStandingsByRound = `
SELECT
  st.rank,
  st.pilot_id AS "pilotId",
  ${pilotCallsignSql} AS callsign,
  st.points::float AS points,
  st.results_count AS "resultsCount",
  st.counted_result_ids AS "countedResultIds"
FROM ${tableEventsSeriesStandings} st
INNER JOIN ${tablePilots} p ON p.id = st.pilot_id${activeJoinSuffix('p')}
WHERE st.round_id = $1
  AND ${activeRowClause('st')}
ORDER BY st.rank ASC NULLS LAST, st.points DESC, st.pilot_id ASC
`;

export const queryProxySeriesPilotResults = `
SELECT
  rr.id,
  rr.source_type AS "sourceType",
  rr.points::float AS points,
  rr.raw_value AS "rawValue",
  to_char(rr.occurred_at, 'YYYY-MM-DD HH24:MI:SS') AS "occurredAt",
  rr.counted,
  plane.name AS aircraft
FROM ${tableEventsSeriesRoundResults} rr
LEFT JOIN ${tablePlanes} plane ON plane.id = rr.aircraft_id${activeJoinSuffix('plane')}
WHERE rr.round_id = $1
  AND rr.pilot_id = $2
  AND rr.status = 'valid'
  AND ${activeRowClause('rr')}
ORDER BY rr.points DESC, rr.occurred_at ASC, rr.id ASC
`;

export const queryProxySeriesStandingForPilot = `
SELECT points::float AS points, counted_result_ids AS "countedResultIds"
FROM ${tableEventsSeriesStandings} st
WHERE st.round_id = $1 AND st.pilot_id = $2
  AND ${activeRowClause('st')}
LIMIT 1
`;

export const queryProxyPilotExists = `
SELECT id, ${pilotCallsignSql} AS callsign
FROM ${tablePilots} p
WHERE p.id = $1
  AND ${activeRowClause('p')}
LIMIT 1
`;

export const queryProxySeriesChampionship = `
SELECT s.id, s.title_en AS "titleEn", s.title_ru AS "titleRu", s.status,
       s.championship_config AS "championshipConfig", s.championship_standings AS standings
FROM ${tableEventsSeries} s
WHERE s.id = $1 AND ${activeRowClause('s')}
LIMIT 1
`;
