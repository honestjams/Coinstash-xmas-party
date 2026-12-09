-- Photo bingo: swap crypto prompts for Christmas party / long lunch ones.
-- Updated in place so any card already dealt keeps its layout with new wording.
update public.bingo_prompts p set emoji = v.emoji, prompt = v.prompt
from (values
  (1,  '🥂', 'Someone giving a toast'),
  (2,  '🍽️', 'A plate stacked way too high'),
  (3,  '🍰', 'The best-looking dessert on the table'),
  (4,  '👑', 'Someone wearing their bon-bon paper crown'),
  (12, '😋', 'Someone caught mid-bite'),
  (13, '🧑‍🍳', 'A selfie with the chef or bar staff'),
  (14, '🤣', 'A whole table cracking up'),
  (17, '👯', 'Two people accidentally matching outfits'),
  (25, '🍾', 'A champagne pop (bonus if caught mid-pop)'),
  (26, '🎭', 'Your best impression of a colleague')
) as v(id, emoji, prompt)
where p.id = v.id;

insert into public.bingo_prompts (emoji, prompt) values
  ('🎊', 'A Christmas cracker being pulled'),
  ('🧑‍🎄', 'Someone in a full Christmas costume'),
  ('🥗', 'Someone actually eating the salad'),
  ('🍦', 'Something cold to beat the heat');
