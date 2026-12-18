-- Run once in the Supabase SQL Editor to enable private WebChat storage.
create extension if not exists pgcrypto;

create table if not exists public.webchat_conversations (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('direct', 'group', 'department', 'self')),
  title text not null default '',
  department text,
  direct_key text unique,
  created_by text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.webchat_members (
  conversation_id uuid not null references public.webchat_conversations(id) on delete cascade,
  user_email text not null,
  display_name text not null,
  role text not null check (role in ('pasante', 'lider', 'superadmin')),
  is_admin boolean not null default false,
  joined_at timestamptz not null default now(),
  last_read_at timestamptz not null default now(),
  primary key (conversation_id, user_email)
);

create table if not exists public.webchat_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.webchat_conversations(id) on delete cascade,
  sender_email text not null,
  sender_name text not null,
  sender_role text not null check (sender_role in ('pasante', 'lider', 'superadmin')),
  kind text not null check (kind in ('text', 'image', 'file', 'audio', 'poll', 'event')),
  body text not null default '',
  payload jsonb not null default '{}'::jsonb,
  pinned boolean not null default false,
  legacy_message_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.webchat_poll_votes (
  message_id uuid not null references public.webchat_messages(id) on delete cascade,
  voter_email text not null,
  option_id text not null,
  created_at timestamptz not null default now(),
  primary key (message_id, voter_email)
);

create index if not exists webchat_members_user_idx
  on public.webchat_members (user_email, last_read_at);
create index if not exists webchat_messages_conversation_idx
  on public.webchat_messages (conversation_id, created_at desc);
create index if not exists webchat_messages_search_idx
  on public.webchat_messages using gin (to_tsvector('simple', body));
create index if not exists webchat_poll_votes_message_idx
  on public.webchat_poll_votes (message_id, option_id);

alter table public.webchat_conversations enable row level security;
alter table public.webchat_members enable row level security;
alter table public.webchat_messages enable row level security;
alter table public.webchat_poll_votes enable row level security;

revoke all on public.webchat_conversations from anon, authenticated;
revoke all on public.webchat_members from anon, authenticated;
revoke all on public.webchat_messages from anon, authenticated;
revoke all on public.webchat_poll_votes from anon, authenticated;
grant all on public.webchat_conversations to service_role;
grant all on public.webchat_members to service_role;
grant all on public.webchat_messages to service_role;
grant all on public.webchat_poll_votes to service_role;

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'webchat-files',
  'webchat-files',
  false,
  20971520,
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'audio/webm',
    'audio/ogg',
    'audio/mpeg',
    'audio/mp4',
    'audio/wav',
    'application/pdf',
    'text/plain',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/zip'
  ]
)
on conflict (id) do update
set
  public = false,
  file_size_limit = 20971520,
  allowed_mime_types = excluded.allowed_mime_types;
