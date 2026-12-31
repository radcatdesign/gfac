import 'server-only';

/**
 * One tiny query function over Postgres.
 * Production: Neon over HTTP, from DATABASE_URL (Vercel sets it when a Neon database is attached).
 * Local dev without DATABASE_URL: an embedded Postgres (PGlite) in .data/, so everything runs with no setup.
 */
type Row = Record<string, unknown>;
type Query = (text: string, params?: unknown[]) => Promise<Row[]>;

const SCHEMA = `
create table if not exists leads (
  id serial primary key,
  created_at timestamptz not null default now(),
  first_name text not null,
  last_name text not null,
  email text not null,
  phone text,
  plan text not null,
  location text not null,
  visitor text,
  source text
);
create table if not exists events (
  id bigserial primary key,
  ts timestamptz not null default now(),
  type text not null,
  path text not null,
  visitor text not null,
  referrer text,
  device text,
  x real,
  y real,
  target text,
  value int
);
create index if not exists events_ts on events (ts);
create index if not exists events_type_path on events (type, path);
create table if not exists schedule (
  id serial primary key,
  day int not null,
  start_time text not null,
  duration int not null default 60,
  name text not null,
  instructor text,
  room text,
  location text not null default 'indianapolis'
);
create table if not exists settings (
  key text primary key,
  value jsonb not null
);
alter table events add column if not exists campaign text;
alter table leads add column if not exists campaign text;
create index if not exists events_campaign on events (campaign, ts);
create table if not exists campaigns (
  id serial primary key,
  created_at timestamptz not null default now(),
  name text not null,
  slug text not null unique,
  source text,
  medium text,
  path text not null default '/',
  notes text
);
create table if not exists requests (
  id serial primary key,
  created_at timestamptz not null default now(),
  kind text not null,
  first_name text not null,
  last_name text not null,
  email text not null,
  phone text,
  goal text,
  sms_consent boolean not null default false,
  visitor text,
  source text,
  campaign text
);
alter table requests add column if not exists details jsonb;
create table if not exists subscribers (
  id serial primary key,
  created_at timestamptz not null default now(),
  email text not null unique,
  first_name text,
  token text not null,
  source text
);
`;

let ready: Promise<Query> | null = null;

async function connect(): Promise<Query> {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  let run: Query;
  if (url) {
    const { neon } = await import('@neondatabase/serverless');
    const sql = neon(url);
    run = async (text, params = []) => (await sql.query(text, params)) as Row[];
    for (const statement of SCHEMA.split(';').map((s) => s.trim()).filter(Boolean)) await run(statement);
  } else {
    if (process.env.VERCEL) throw new Error('DATABASE_URL is not set. Attach a Postgres database to the Vercel project.');
    const { PGlite } = await import('@electric-sql/pglite');
    const { mkdirSync } = await import('node:fs');
    const dir = process.env.PGLITE_DIR || '.data/pg';
    mkdirSync(dir, { recursive: true });
    const db = new PGlite(dir);
    await db.exec(SCHEMA);
    run = async (text, params = []) => (await db.query(text, params as never[])).rows as Row[];
  }
  return run;
}

export async function sql(text: string, params: unknown[] = []): Promise<Row[]> {
  ready ??= connect().catch((err) => {
    ready = null;
    throw err;
  });
  return (await ready)(text, params);
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const rows = await sql('select value from settings where key = $1', [key]);
  return rows.length ? (rows[0].value as T) : fallback;
}

export async function setSetting(key: string, value: unknown) {
  await sql('insert into settings (key, value) values ($1, $2::jsonb) on conflict (key) do update set value = excluded.value', [key, JSON.stringify(value)]);
}
