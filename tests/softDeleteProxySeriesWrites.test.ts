import { describe, expect, it } from "vitest";
import {
  resetSeriesRoundResultCountedFlags,
  updateDuelSeriesRound,
  updateSeriesRoundResult,
  updateSeriesRoundResultCounted,
  updateSeriesStandingRanks,
} from "@/queries/proxy/proxySeriesQueries";

/** SD-SEED-005: proxy series scoring writes must not mutate soft-deleted rows. */
describe("SD-SEED-005 proxy series write guards", () => {
  it("UPDATE paths include deleted_at IS NULL", () => {
    for (const sql of [
      resetSeriesRoundResultCountedFlags,
      updateSeriesRoundResult,
      updateSeriesRoundResultCounted,
      updateSeriesStandingRanks,
      updateDuelSeriesRound,
    ]) {
      expect(sql).toContain("deleted_at IS NULL");
      expect(sql).not.toMatch(/DELETE FROM/i);
    }
  });
});