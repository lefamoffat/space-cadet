create table if not exists cadet_progress (
  user_id text primary key,
  display_name text not null default 'Cadet',
  stars_json text not null default '{}',
  best_json text not null default '{}',
  total_correct integer not null default 0,
  total_played integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists cadet_scores (
  id serial primary key,
  user_id text not null,
  display_name text not null,
  mode text not null,
  rank_id integer not null,
  score integer not null,
  accuracy real not null,
  created_at timestamptz not null default now()
);

create index if not exists cadet_scores_score_idx on cadet_scores (score desc);
create index if not exists cadet_scores_user_id_idx on cadet_scores (user_id);
