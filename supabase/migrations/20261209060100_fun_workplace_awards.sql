-- Awards: swap crypto-themed categories for general fun workplace ones.
-- No votes had been cast, so categories are renamed in place.
update public.awards a set emoji = v.emoji, title = v.title, description = v.description
from (values
  (1, '🌱', 'Rookie of the Year',       'Newest face on the team, already acting like they''ve been here for years.'),
  (2, '💬', 'Slack Legend',             'Best GIFs, emoji reactions and one-liners of 2026.'),
  (3, '🙋', 'The "Quick Question" Award','Their quick questions are never quick.'),
  (4, '🔥', 'The "This Is Fine" Award', 'Stays calm while everything is on fire.'),
  (5, '🥪', 'Snack Bandit',             'Most likely to finish the office snacks (or your lunch).'),
  (6, '🌙', 'Most Likely to Reply on Slack at 2am', 'Do they ever sleep?'),
  (7, '👗', 'Best Dressed',             'Best party outfit. Judged on the day.'),
  (8, '🦸', 'Unsung Hero',              'Quietly saves the day and never takes the credit.'),
  (9, '🏆', 'MVP of 2026',              'The one we couldn''t have done the year without.')
) as v(id, emoji, title, description)
where a.id = v.id;
