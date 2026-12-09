-- =====================================================================
-- Make the quiz Coinstash-first: a 13-question "Coinstash Lore" round,
-- then the 4 best crypto history questions. The Christmas round goes.
-- Sources: Coinstash About Us, Business News Australia, Finextra,
-- Birchal / CSF Yearbook 2021, Coinstash blog (Finder award, StashPoints),
-- plus Josh (TWMT).
-- =====================================================================

-- Only safe before the quiz has been played.
do $$
begin
  if exists (select 1 from public.quiz_answers) then
    raise exception 'Quiz already has answers; edit questions in the admin page instead';
  end if;
end $$;

update public.quiz_state set phase = 'lobby', question_id = null,
       question_started_at = null, question_ends_at = null, updated_at = now();

delete from public.quiz_questions where round_title = 'Christmas';
delete from public.quiz_questions
 where round_title = 'Crypto History'
   and prompt in (
     'In which year was the Bitcoin genesis block mined?',
     'Ethereum''s 2022 "Merge" moved it to which consensus mechanism?',
     'On average, how often is a new Bitcoin block mined?',
     'Which Australian agency do digital currency exchanges register with?'
   );
update public.quiz_questions set round = 2 where round_title = 'Crypto History';
update public.quiz_questions set position = 1 where round_title = 'Crypto History' and prompt like 'Bitcoin Pizza Day%';
update public.quiz_questions set position = 2 where round_title = 'Crypto History' and prompt = 'What is the maximum supply of Bitcoin?';
update public.quiz_questions set position = 3 where round_title = 'Crypto History' and prompt like 'Which exchange collapsed in 2014%';
update public.quiz_questions set position = 4 where round_title = 'Crypto History' and prompt like '"HODL" started life as%';

insert into public.quiz_questions (round, round_title, position, prompt, options, correct_index, time_limit_s) values
  (1, 'Coinstash Lore', 1, 'In what year was Coinstash founded?',
   array['2015', '2016', '2017', '2019'], 2, 15),
  (1, 'Coinstash Lore', 2, 'Coinstash''s legal entity is TWMT Pty Ltd. What does TWMT stand for?',
   array['To Wealth, Moon & Tendies', 'The World''s Most Trusted', 'Ting Wang Mena Theodorou', 'Trade, Wallet, Mint, Transfer'], 2, 20),
  (1, 'Coinstash Lore', 3, 'Finish the tagline: "Buy. Sell. Swap. ___."',
   array['HODL', 'Stash', 'Moon', 'Repeat'], 1, 15),
  (1, 'Coinstash Lore', 4, 'Coinstash is registered as a digital currency exchange with which Australian agency?',
   array['ASIC', 'APRA', 'AUSTRAC', 'The ATO'], 2, 15),
  (1, 'Coinstash Lore', 5, 'In 2021 Coinstash crowdfunded on Birchal. How much did it raise?',
   array['$500k', '$1.2 million', '$2.8 million', '$10 million'], 2, 20),
  (1, 'Coinstash Lore', 6, 'Roughly how many people invested in that 2021 crowdfund?',
   array['About 130', 'About 1,300', 'About 13,000', 'About 130,000'], 1, 20),
  (1, 'Coinstash Lore', 7, 'In the 2022 crowdfund, how quickly was the minimum target smashed?',
   array['12 minutes', '12 hours', '2 days', '2 weeks'], 0, 20),
  (1, 'Coinstash Lore', 8, 'How much did Coinstash raise in its July 2025 Series A?',
   array['$1 million', '$4.7 million', '$12 million', '$47 million'], 1, 20),
  (1, 'Coinstash Lore', 9, 'Who led the 2025 Series A?',
   array['Coinbase Ventures', 'Blackbird', 'A Brisbane family office', 'Elon (in our dreams)'], 2, 20),
  (1, 'Coinstash Lore', 10, 'The Series A came with a big goal: onboard how many more Aussie investors?',
   array['10,000', '50,000', '100,000', '1 million'], 2, 20),
  (1, 'Coinstash Lore', 11, 'Which Finder award did Coinstash win?',
   array['Best Exchange for Beginners', 'Best Exchange for Altcoins', 'Best Crypto App', 'Best Customer Service'], 1, 20),
  (1, 'Coinstash Lore', 12, 'Which Coinstash product opened up 500+ DeFi coins in 2022?',
   array['Stash Bridge', 'Coinstash Earn', 'Swap Pro', 'DeFi Connector'], 3, 20),
  (1, 'Coinstash Lore', 13, 'What are Coinstash''s loyalty reward points called?',
   array['StashPoints', 'Stash Sats', 'CoinCoins', 'Stashbacks'], 0, 15);
