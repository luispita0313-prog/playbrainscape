import { sql } from "drizzle-orm";
import {
  date,
  check,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const dailyPuzzles = pgTable("daily_puzzles", {
  id: serial("id").primaryKey(),
  puzzleDate: date("puzzle_date", { mode: "string" }).notNull().unique(),
  payload: jsonb("payload").notNull(),
});

export const dailyAlibiMysteries = pgTable("daily_alibi_mysteries", {
  id: serial("id").primaryKey(),
  puzzleDate: date("puzzle_date", { mode: "string" }).notNull().unique(),
  payload: jsonb("payload").notNull(),
});

export const dailyLeapPuzzles = pgTable(
  "daily_leap_puzzles",
  {
    id: serial("id").primaryKey(),
    puzzleDate: date("puzzle_date", { mode: "string" }).notNull(),
    roundIndex: integer("round_index").notNull(),
    prompt: text("prompt").notNull(),
    answer: text("answer").notNull(),
    rarityScore: integer("rarity_score").notNull(),
  },
  (table) => ({
    dateRoundUnique: uniqueIndex("daily_leap_puzzles_date_round_idx").on(table.puzzleDate, table.roundIndex),
    // The daily course and its database contract both contain exactly seven rounds.
    roundIndexCheck: check("daily_leap_puzzles_round_index_check", sql`${table.roundIndex} between 0 and 6`),
  }),
);

export const leapSubmissions = pgTable(
  "leap_submissions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    puzzleDate: date("puzzle_date", { mode: "string" }).notNull(),
    roundIndex: integer("round_index").notNull(),
    score: integer("score").notNull(),
    submittedAnswer: text("submitted_answer").notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    roundIndexCheck: check("leap_submissions_round_index_check", sql`${table.roundIndex} between 0 and 6`),
    scoreCheck: check("leap_submissions_score_check", sql`${table.score} >= 0`),
  }),
);
