import { sql } from "drizzle-orm";
import {
  date,
  check,
  integer,
  jsonb,
  pgTable,
  pgSchema,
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

export const seasons = pgTable(
  "seasons",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    label: text("label").notNull(),
    startDate: date("start_date", { mode: "string" }).notNull(),
    endDate: date("end_date", { mode: "string" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    dateRangeCheck: check("seasons_date_range_check", sql`${table.startDate} <= ${table.endDate}`),
  }),
);

export const seasonDrops = pgTable(
  "season_drops",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    seasonId: uuid("season_id").notNull().references(() => seasons.id, { onDelete: "cascade" }),
    dropDate: date("drop_date", { mode: "string" }).notNull(),
    dropType: text("drop_type").notNull().default("Daily"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    seasonDateUnique: uniqueIndex("season_drops_season_date_idx").on(table.seasonId, table.dropDate),
  }),
);

const authSchema = pgSchema("auth");
const authUsers = authSchema.table("users", {
  id: uuid("id").primaryKey(),
});

export const userSeasonProgress = pgTable(
  "user_season_progress",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull().references(() => authUsers.id, { onDelete: "cascade" }),
    seasonId: uuid("season_id").notNull().references(() => seasons.id, { onDelete: "cascade" }),
    activeDays: integer("active_days").notNull().default(0),
    tier: text("tier").notNull().default("Newcomer"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    userSeasonUnique: uniqueIndex("user_season_progress_user_season_idx").on(table.userId, table.seasonId),
    activeDaysCheck: check("user_season_progress_active_days_check", sql`${table.activeDays} >= 0`),
    tierCheck: check(
      "user_season_progress_tier_check",
      sql`${table.tier} in ('Newcomer', 'Regular', 'Dedicated', 'Champion', 'Legend')`,
    ),
  }),
);
