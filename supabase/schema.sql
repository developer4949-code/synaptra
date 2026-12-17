-- SYNAPTRA Decision Fabric schema
-- Run this in Supabase SQL Editor after creating the project.

create extension if not exists vector with schema extensions;

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.datasets (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  source_type text not null check (source_type in ('csv', 'xlsx', 'postgresql', 'api')),
  row_count bigint not null default 0,
  quality_score numeric(5,2) not null default 0,
  last_synced_at timestamptz,
  schema_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.investigations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  question text not null,
  status text not null default 'complete' check (status in ('queued', 'running', 'complete', 'failed')),
  confidence numeric(5,2),
  sql_query text,
  answer text,
  created_at timestamptz not null default now()
);

create table if not exists public.evidence_artifacts (
  id uuid primary key default gen_random_uuid(),
  investigation_id uuid not null references public.investigations(id) on delete cascade,
  artifact_type text not null,
  title text not null,
  payload jsonb not null default '{}'::jsonb,
  source_ref text,
  created_at timestamptz not null default now()
);

create table if not exists public.forecast_runs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  metric_name text not null,
  model_version text not null,
  confidence numeric(5,2),
  backtest_error numeric(8,4),
  forecast_json jsonb not null default '[]'::jsonb,
  assumptions_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.decision_reports (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  investigation_id uuid references public.investigations(id) on delete set null,
  title text not null,
  passport_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.knowledge_documents (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null,
  content text not null,
  embedding extensions.vector(1536),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists knowledge_documents_embedding_hnsw
  on public.knowledge_documents using hnsw (embedding extensions.vector_cosine_ops);

insert into public.workspaces (name)
select 'Northstar Retail'
where not exists (select 1 from public.workspaces where name = 'Northstar Retail');

insert into public.datasets (workspace_id, name, source_type, row_count, quality_score, last_synced_at)
select w.id, d.name, d.source_type, d.row_count, d.quality_score, now() - d.age
from public.workspaces w
cross join (values
  ('Sales transactions', 'csv', 2400000::bigint, 98.4::numeric, interval '2 minutes'),
  ('Customer profiles', 'csv', 184000::bigint, 96.7::numeric, interval '12 minutes'),
  ('Product catalog', 'xlsx', 8492::bigint, 94.1::numeric, interval '1 hour'),
  ('Inventory snapshots', 'csv', 1100000::bigint, 95.6::numeric, interval '3 hours')
) as d(name, source_type, row_count, quality_score, age)
where w.name = 'Northstar Retail'
  and not exists (select 1 from public.datasets existing where existing.name = d.name and existing.workspace_id = w.id);
