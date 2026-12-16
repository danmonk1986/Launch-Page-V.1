-- V20-550 (Dan, Dec 16): the day-7 and day-14 check-ins land in the same feedback table.
-- In plain words: feedback can now also be a "day7" (five questions after a week) or a "day14" (the fit question),
-- and each check-in keeps its answers in one structured field. Nothing existing changes.
-- Backup first: backup.feedback_v20_550 (4 rows).
alter table public.feedback drop constraint if exists feedback_kind_check;
alter table public.feedback add constraint feedback_kind_check check (kind in ('flag','setup','day7','day14'));
alter table public.feedback add column if not exists answers jsonb;
