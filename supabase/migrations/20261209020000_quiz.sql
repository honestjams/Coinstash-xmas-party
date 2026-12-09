-- =====================================================================
-- Live quiz: host-run, one question at a time, speed-based scoring.
-- Players never get the correct answer before the host reveals it.
-- =====================================================================

create table public.quiz_questions (
  id            integer generated always as identity primary key,
  round         smallint not null default 1 check (round between 1 and 20),
  round_title   text not null default 'Round 1',
  position      smallint not null default 0,
  prompt        text not null check (char_length(prompt) between 1 and 300),
  options       text[] not null check (array_length(options, 1) between 2 and 4),
  correct_index smallint not null,
  time_limit_s  smallint not null default 20 check (time_limit_s between 5 and 120),
  created_at    timestamptz not null default now(),
  check (correct_index >= 0 and correct_index < array_length(options, 1))
);

alter table public.quiz_questions enable row level security;
-- Only admins can read the question bank (it contains the answers).
create policy "admins manage questions"
  on public.quiz_questions for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
revoke all on public.quiz_questions from anon;

create type public.quiz_phase as enum ('lobby', 'question', 'reveal', 'finished');

create table public.quiz_state (
  id                  boolean primary key default true check (id),
  phase               public.quiz_phase not null default 'lobby',
  question_id         integer references public.quiz_questions (id) on delete set null,
  question_started_at timestamptz,
  question_ends_at    timestamptz,
  updated_at          timestamptz not null default now()
);
insert into public.quiz_state (id) values (true);
alter table public.quiz_state enable row level security;
revoke all on public.quiz_state from anon, authenticated;

create table public.quiz_answers (
  question_id integer not null references public.quiz_questions (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  choice      smallint not null,
  is_correct  boolean not null,
  points      integer not null default 0,
  answered_at timestamptz not null default now(),
  primary key (question_id, user_id)
);
create index quiz_answers_user_idx on public.quiz_answers (user_id);
alter table public.quiz_answers enable row level security;
revoke all on public.quiz_answers from anon, authenticated;

-- What a player (or the big screen) sees right now. The answer and the
-- answer breakdown are only included once the host has revealed it.
create or replace function public.quiz_current()
returns json
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_state public.quiz_state;
  v_q     public.quiz_questions;
  v_me    uuid := (select auth.uid());
  v_mine  public.quiz_answers;
  v_total integer;
  v_index integer;
begin
  if not public.is_approved() then
    raise exception 'Your account is waiting for approval' using errcode = '42501';
  end if;

  select * into v_state from public.quiz_state where id;
  select count(*) into v_total from public.quiz_questions;

  if v_state.question_id is not null then
    select * into v_q from public.quiz_questions where id = v_state.question_id;
    select * into v_mine from public.quiz_answers where question_id = v_q.id and user_id = v_me;
    select count(*) into v_index from public.quiz_questions q
     where (q.round, q.position, q.id) <= (v_q.round, v_q.position, v_q.id);
  end if;

  return json_build_object(
    'server_now', now(),
    'phase', v_state.phase,
    'total_questions', v_total,
    'question', case when v_q.id is null or v_state.phase = 'lobby' then null else json_build_object(
      'id', v_q.id,
      'number', v_index,
      'round', v_q.round,
      'round_title', v_q.round_title,
      'prompt', v_q.prompt,
      'options', v_q.options,
      'time_limit_s', v_q.time_limit_s,
      'started_at', v_state.question_started_at,
      'ends_at', v_state.question_ends_at,
      'answers_in', (select count(*) from public.quiz_answers a where a.question_id = v_q.id),
      'correct_index', case when v_state.phase in ('reveal', 'finished') then v_q.correct_index end,
      'breakdown', case when v_state.phase in ('reveal', 'finished') then (
        select coalesce(json_agg(c order by i), '[]'::json) from (
          select i, (select count(*) from public.quiz_answers a where a.question_id = v_q.id and a.choice = i) as c
            from generate_series(0, array_length(v_q.options, 1) - 1) as i
        ) s
      ) end
    ) end,
    'my_answer', case when v_mine.question_id is null then null else json_build_object(
      'choice', v_mine.choice,
      'is_correct', case when v_state.phase in ('reveal', 'finished') then v_mine.is_correct end,
      'points', case when v_state.phase in ('reveal', 'finished') then v_mine.points end
    ) end,
    'my_total', (select coalesce(sum(points), 0) from public.quiz_answers where user_id = v_me)
  );
end;
$$;

-- Lock in an answer. Faster correct answers score more (500–1000).
create or replace function public.quiz_submit(p_question_id integer, p_choice smallint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_state public.quiz_state;
  v_q     public.quiz_questions;
  v_frac  numeric;
  v_ok    boolean;
begin
  if not public.is_approved() then
    raise exception 'Your account is waiting for approval' using errcode = '42501';
  end if;
  select * into v_state from public.quiz_state where id;
  if v_state.phase <> 'question' or v_state.question_id is distinct from p_question_id then
    raise exception 'This question isn''t open';
  end if;
  if now() > v_state.question_ends_at + interval '1 second' then
    raise exception 'Too slow! Time''s up ⏱️';
  end if;
  select * into v_q from public.quiz_questions where id = p_question_id;
  if p_choice < 0 or p_choice >= array_length(v_q.options, 1) then
    raise exception 'Invalid choice';
  end if;

  v_ok := p_choice = v_q.correct_index;
  v_frac := greatest(0, least(1,
    extract(epoch from (v_state.question_ends_at - now())) / v_q.time_limit_s));

  insert into public.quiz_answers (question_id, user_id, choice, is_correct, points)
  values (p_question_id, (select auth.uid()), p_choice, v_ok,
          case when v_ok then 500 + round(500 * v_frac)::integer else 0 end)
  on conflict (question_id, user_id) do nothing;  -- first answer is final
end;
$$;

create or replace function public.quiz_leaderboard(p_limit integer default 50)
returns table (user_id uuid, display_name text, points bigint, correct bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.display_name, coalesce(sum(a.points), 0), count(*) filter (where a.is_correct)
    from public.quiz_answers a
    join public.profiles p on p.id = a.user_id
   where public.is_approved()
   group by p.id, p.display_name
   order by 3 desc, 4 desc, p.display_name
   limit p_limit;
$$;

-- ---------- Host controls (admin only) ----------------------------------
create or replace function public.quiz_host(p_action text, p_question_id integer default null)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_state public.quiz_state;
  v_q     public.quiz_questions;
  v_next  integer;
begin
  if not public.is_admin() then
    raise exception 'Only the host can do that' using errcode = '42501';
  end if;
  select * into v_state from public.quiz_state where id for update;

  if p_action = 'start' then
    -- Start a specific question, or the next one after the current.
    if p_question_id is not null then
      v_next := p_question_id;
    elsif v_state.question_id is null then
      select id into v_next from public.quiz_questions order by round, position, id limit 1;
    else
      select q2.id into v_next
        from public.quiz_questions q1, public.quiz_questions q2
       where q1.id = v_state.question_id
         and (q2.round, q2.position, q2.id) > (q1.round, q1.position, q1.id)
       order by q2.round, q2.position, q2.id limit 1;
    end if;
    if v_next is null then
      raise exception 'No more questions. Hit Finish to show the final leaderboard.';
    end if;
    select * into v_q from public.quiz_questions where id = v_next;
    update public.quiz_state
       set phase = 'question', question_id = v_q.id,
           question_started_at = now(),
           question_ends_at = now() + make_interval(secs => v_q.time_limit_s),
           updated_at = now()
     where id;
  elsif p_action = 'reveal' then
    update public.quiz_state
       set phase = 'reveal', question_ends_at = least(question_ends_at, now()), updated_at = now()
     where id and question_id is not null;
  elsif p_action = 'finish' then
    update public.quiz_state set phase = 'finished', updated_at = now() where id;
  elsif p_action = 'reset' then
    delete from public.quiz_answers where true;
    update public.quiz_state
       set phase = 'lobby', question_id = null, question_started_at = null,
           question_ends_at = null, updated_at = now()
     where id;
  else
    raise exception 'Unknown action %', p_action;
  end if;

  return (select row_to_json(s) from public.quiz_state s where id);
end;
$$;

revoke execute on function public.quiz_current() from public, anon;
revoke execute on function public.quiz_submit(integer, smallint) from public, anon;
revoke execute on function public.quiz_leaderboard(integer) from public, anon;
revoke execute on function public.quiz_host(text, integer) from public, anon;
grant execute on function public.quiz_current() to authenticated;
grant execute on function public.quiz_submit(integer, smallint) to authenticated;
grant execute on function public.quiz_leaderboard(integer) to authenticated;
grant execute on function public.quiz_host(text, integer) to authenticated;
