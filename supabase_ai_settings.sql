-- Jalankan sekali di Supabase: SQL Editor -> New query -> tempel -> Run.
-- Menyimpan pengaturan AI per akun (penyedia, model, rasio, dll). API key TIDAK disimpan di sini.
create table if not exists public.user_ai_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_ai_settings enable row level security;

create policy "baca milik sendiri" on public.user_ai_settings
  for select using (auth.uid() = user_id);
create policy "tambah milik sendiri" on public.user_ai_settings
  for insert with check (auth.uid() = user_id);
create policy "ubah milik sendiri" on public.user_ai_settings
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "hapus milik sendiri" on public.user_ai_settings
  for delete using (auth.uid() = user_id);
