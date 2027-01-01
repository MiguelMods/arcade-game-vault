-- Claude Touch This: player scores, only for ROCAS (SPEC 06)
create table public.scores (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  game_id text not null check (game_id = 'rocas'),
  score integer not null check (score between 0 and 9999999),
  created_at timestamptz not null default now()
);

create index scores_user_game_score_idx on public.scores (user_id, game_id, score desc);

alter table public.scores enable row level security;
revoke all on table public.scores from anon, authenticated;
grant select, insert (game_id, score) on table public.scores to authenticated;

create policy "Users can read their own scores"
  on public.scores for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert their own scores"
  on public.scores for insert to authenticated
  with check ((select auth.uid()) = user_id);
