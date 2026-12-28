import { sql } from "drizzle-orm";

export const seedLeapSevenDays = sql`
  INSERT INTO daily_leap_puzzles (puzzle_date, round_index, prompt, answer, rarity_score)
  VALUES
    (current_date, 0, 'Name a mammal native to Africa.', 'African wild dog', 100),
    (current_date, 1, 'Name a bird that cannot fly.', 'Ostrich', 100),
    (current_date, 2, 'Name a fruit with seeds on the outside.', 'Strawberry', 100),
    (current_date, 3, 'Name a country in South America.', 'Brazil', 100),
    (current_date, 4, 'Name a planet in our solar system.', 'Mars', 100),
    (current_date, 5, 'Name an animal that hibernates.', 'Bear', 100),
    (current_date, 6, 'Name a language spoken in Africa.', 'Swahili', 100)
  ON CONFLICT (puzzle_date, round_index) DO UPDATE SET
    prompt = excluded.prompt,
    answer = excluded.answer,
    rarity_score = excluded.rarity_score;
`;
