import { sql } from "drizzle-orm";

export const seedLeapSevenDays = sql`
  INSERT INTO daily_leap_puzzles (puzzle_date, round_index, prompt, answer, rarity_score)
  VALUES
    (current_date, 0, 'Name the only planet that rotates clockwise.', 'Venus', 100),
    (current_date, 1, 'What is the smallest prime number?', 'Two', 90),
    (current_date, 2, 'Which element has the chemical symbol Fe?', 'Iron', 80),
    (current_date, 3, 'What is the capital city of Iceland?', 'Reykjavik', 70),
    (current_date, 4, 'Which mammal is capable of true flight?', 'Bat', 60),
    (current_date, 5, 'What is the name for a word that reads the same backward?', 'Palindrome', 50),
    (current_date, 6, 'Which ocean is the smallest by area?', 'Arctic Ocean', 40)
  ON CONFLICT (puzzle_date, round_index) DO NOTHING;
`;
