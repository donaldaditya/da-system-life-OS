-- One-time admin seed for Donald's account.
-- Run AFTER Donald has signed up normally through the app (so auth.users + the
-- auto-created profiles row already exist). Replace <his signup email> below.

-- 1. Promote to admin + set username
update public.profiles
set role = 'admin', username = 'donald_aditya'
where id = (select id from auth.users where email = '<his signup email>');

-- 2. Fetch his UUID for the inserts below
-- select id from auth.users where email = '<his signup email>';
-- Paste the UUID in place of :donald_id in every statement below (psql \set
-- won't work in the Supabase SQL editor, so do a manual find/replace).

-- 3. Activate all 8 catalog tracks (defaults come from backend/seed_catalog.py —
--    run the onboarding flow once for a throwaway test user first to confirm the
--    catalog values match, then adapt this block, OR simpler: sign up, go through
--    onboarding selecting all 8 tracks, then just run step 4 below to override
--    ai_career with the sharper milestones).

-- 4. Override the ai_career track with Donald's specific milestones + tasks.
--    Run this after onboarding has created his tracks/tasks rows.
update public.tracks
set
  objective = 'Land GTM Strategy & Ops (or equivalent) role at Anthropic or OpenAI Singapore within 3-6 months, agent-scaleup APAC lead as parallel track',
  milestone_1 = 'CV reframed in SaaS/enterprise language (L''Oreal JBP -> committed spend/adoption/expansion framing); Aeolus dashboard live with real data; applied to OpenAI Sales Strategy & Ops APAC + Anthropic GTM S&O Business Partner',
  milestone_2 = 'Active interview process at 2+ of: OpenAI APAC S&O, Anthropic GTM S&O, a category-leader agent scaleup APAC build-out (Sierra/Decagon/Glean/Harvey); VC-intro network started (Sky9, a16z APAC, Sequoia SEA)',
  milestone_3 = 'Offer or final round secured; pricing-model fluency (usage/outcome-based) demonstrated in interviews'
where user_id = (select id from auth.users where email = '<his signup email>')
  and track_key = 'ai_career';

-- 5. Replace the generic ai_career tasks with the specific named reqs from his docs.
delete from public.tasks
where track_id = (
  select id from public.tracks
  where user_id = (select id from auth.users where email = '<his signup email>')
    and track_key = 'ai_career'
);

insert into public.tasks (track_id, label, frequency, sort_order)
select
  t.id,
  label,
  'weekly',
  row_number() over () - 1
from public.tracks t,
  unnest(array[
    'Apply / follow up: OpenAI Sales Strategy & Ops APAC',
    'Apply / follow up: Anthropic GTM Strategy & Ops Business Partner',
    'Apply / follow up: Anthropic Sales Strategy & Ops Partner Industry'
  ]) as label
where t.user_id = (select id from auth.users where email = '<his signup email>')
  and t.track_key = 'ai_career';
