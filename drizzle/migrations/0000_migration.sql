create type public.app_role as enum ('admin','user');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  headline text,
  bio text,
  availability text,
  avatar_url text,
  to_credits integer not null default 5 check (to_credits >= 0),
  rating_avg numeric(3,2) not null default 0,
  rating_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Members view profiles" on public.profiles for select to authenticated using (true);
create policy "Users update own profile" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create or replace function public.protect_profile_columns()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user = 'authenticated' then
    new.to_credits := old.to_credits;
    new.rating_avg := old.rating_avg;
    new.rating_count := old.rating_count;
    new.email := old.email;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger profiles_protect before update on public.profiles for each row execute function public.protect_profile_columns();

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users view own roles" on public.user_roles for select to authenticated using ((select auth.uid()) = user_id);

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''));
  insert into public.user_roles (user_id, role) values (new.id, 'user');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.skills (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  category text not null default 'General',
  description text,
  created_at timestamptz not null default now()
);
grant select on public.skills to authenticated;
grant all on public.skills to service_role;
alter table public.skills enable row level security;
create policy "Members view skills" on public.skills for select to authenticated using (true);

create table public.user_skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  skill_id uuid not null references public.skills(id) on delete cascade,
  type text not null check (type in ('teach','learn')),
  proficiency text not null default 'beginner' check (proficiency in ('beginner','intermediate','advanced','expert')),
  description text,
  created_at timestamptz not null default now(),
  unique (user_id, skill_id, type)
);
create index on public.user_skills(skill_id);
grant select, insert, update, delete on public.user_skills to authenticated;
grant all on public.user_skills to service_role;
alter table public.user_skills enable row level security;
create policy "Members view user skills" on public.user_skills for select to authenticated using (true);
create policy "Users add own skills" on public.user_skills for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update own skills" on public.user_skills for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users delete own skills" on public.user_skills for delete to authenticated using ((select auth.uid()) = user_id);

CREATE TABLE public.exchange_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  provider_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  skill_id uuid NOT NULL REFERENCES public.skills(id),
  offered_skill_id uuid REFERENCES public.skills(id),
  exchange_type text NOT NULL DEFAULT 'credit' CHECK (exchange_type IN ('reciprocal','credit')),
  message text CHECK (char_length(message) <= 500),
  proposed_at timestamptz,
  duration_minutes integer NOT NULL DEFAULT 60 CHECK (duration_minutes BETWEEN 15 AND 240),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','declined','cancelled','completed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.exchange_requests(requester_id);
CREATE INDEX ON public.exchange_requests(provider_id);
CREATE INDEX ON public.exchange_requests(skill_id);
CREATE INDEX ON public.exchange_requests(offered_skill_id);
GRANT SELECT, INSERT, UPDATE ON public.exchange_requests TO authenticated;
GRANT ALL ON public.exchange_requests TO service_role;
ALTER TABLE public.exchange_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Participants view requests" ON public.exchange_requests FOR SELECT TO authenticated
  USING ((select auth.uid()) = requester_id OR (select auth.uid()) = provider_id);
CREATE POLICY "Users create own requests" ON public.exchange_requests FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = requester_id AND status = 'pending');
CREATE POLICY "Participants update requests" ON public.exchange_requests FOR UPDATE TO authenticated
  USING ((select auth.uid()) = requester_id OR (select auth.uid()) = provider_id)
  WITH CHECK ((select auth.uid()) = requester_id OR (select auth.uid()) = provider_id);

CREATE OR REPLACE FUNCTION public.validate_exchange_request()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.requester_id = NEW.provider_id THEN RAISE EXCEPTION 'You cannot request an exchange with yourself'; END IF;
    IF NOT EXISTS (SELECT 1 FROM user_skills WHERE user_id = NEW.provider_id AND skill_id = NEW.skill_id AND type = 'teach') THEN
      RAISE EXCEPTION 'This member does not teach that skill';
    END IF;
    IF NEW.proposed_at IS NOT NULL AND NEW.proposed_at < now() THEN RAISE EXCEPTION 'Proposed time must be in the future'; END IF;
    IF NEW.exchange_type = 'credit' AND (SELECT to_credits FROM profiles WHERE id = NEW.requester_id) < 1 THEN
      RAISE EXCEPTION 'You need at least 1 TO Credit for a credit exchange';
    END IF;
    IF NEW.exchange_type = 'reciprocal' AND NEW.offered_skill_id IS NULL THEN
      RAISE EXCEPTION 'Reciprocal exchanges need a skill you offer in return';
    END IF;
    IF EXISTS (SELECT 1 FROM exchange_requests WHERE requester_id = NEW.requester_id AND provider_id = NEW.provider_id
               AND skill_id = NEW.skill_id AND status IN ('pending','accepted')) THEN
      RAISE EXCEPTION 'You already have an open request for this skill with this member';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.requester_id <> OLD.requester_id OR NEW.provider_id <> OLD.provider_id OR NEW.skill_id <> OLD.skill_id
     OR NEW.offered_skill_id IS DISTINCT FROM OLD.offered_skill_id OR NEW.exchange_type <> OLD.exchange_type
     OR NEW.message IS DISTINCT FROM OLD.message OR NEW.proposed_at IS DISTINCT FROM OLD.proposed_at
     OR NEW.duration_minutes <> OLD.duration_minutes OR NEW.created_at <> OLD.created_at THEN
    RAISE EXCEPTION 'Only the request status can be changed';
  END IF;
  IF uid IS NOT NULL AND NEW.status <> OLD.status THEN
    IF OLD.status = 'pending' AND NEW.status IN ('accepted','declined') AND uid = OLD.provider_id THEN NULL;
    ELSIF OLD.status IN ('pending','accepted') AND NEW.status = 'cancelled' AND uid = OLD.requester_id THEN NULL;
    ELSIF OLD.status = 'accepted' AND NEW.status = 'completed'
          AND coalesce(current_setting('tradeoff.completing', true), '') = 'on' THEN NULL;
    ELSE RAISE EXCEPTION 'Status change from % to % is not allowed', OLD.status, NEW.status;
    END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER exchange_requests_validate BEFORE INSERT OR UPDATE ON public.exchange_requests
  FOR EACH ROW EXECUTE FUNCTION public.validate_exchange_request();

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.exchange_requests(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  reviewee_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);
create unique index reviews_one_per_request_reviewer on public.reviews (request_id, reviewer_id);
create index on public.reviews(reviewer_id);
create index on public.reviews(reviewee_id);
grant select on public.reviews to authenticated;
grant all on public.reviews to service_role;
alter table public.reviews enable row level security;
create policy "Members view reviews" on public.reviews for select to authenticated using (true);

create table public.credit_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount integer not null,
  transaction_type text not null,
  reference_id uuid,
  description text not null default '',
  created_at timestamptz not null default now()
);
create unique index credit_tx_one_per_request_user on public.credit_transactions (reference_id, user_id, transaction_type) where reference_id is not null;
create index on public.credit_transactions(user_id, created_at desc);
grant select on public.credit_transactions to authenticated;
grant all on public.credit_transactions to service_role;
alter table public.credit_transactions enable row level security;
create policy "Users view own transactions" on public.credit_transactions for select to authenticated using ((select auth.uid()) = user_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  link text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.notifications(user_id, created_at desc);
grant select on public.notifications to authenticated;
grant update (read) on public.notifications to authenticated;
grant all on public.notifications to service_role;
alter table public.notifications enable row level security;
create policy "Users view own notifications" on public.notifications for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users mark own notifications" on public.notifications for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

CREATE OR REPLACE FUNCTION public.complete_exchange(_request_id uuid, _rating integer, _comment text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); r exchange_requests%ROWTYPE; bal integer;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  IF _rating IS NULL OR _rating < 1 OR _rating > 5 THEN RAISE EXCEPTION 'Rating must be between 1 and 5'; END IF;
  SELECT * INTO r FROM exchange_requests WHERE id = _request_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Request not found'; END IF;
  IF r.requester_id <> uid THEN RAISE EXCEPTION 'Only the learner can complete this session'; END IF;
  IF r.status = 'completed' THEN RAISE EXCEPTION 'This session is already completed'; END IF;
  IF r.status <> 'accepted' THEN RAISE EXCEPTION 'Only accepted sessions can be completed'; END IF;
  IF r.provider_id = uid THEN RAISE EXCEPTION 'You cannot review yourself'; END IF;
  IF r.exchange_type = 'credit' THEN
    SELECT to_credits INTO bal FROM profiles WHERE id = r.requester_id FOR UPDATE;
    IF bal < 1 THEN RAISE EXCEPTION 'Not enough TO Credits to complete this session'; END IF;
    PERFORM 1 FROM profiles WHERE id = r.provider_id FOR UPDATE;
    UPDATE profiles SET to_credits = to_credits - 1 WHERE id = r.requester_id;
    UPDATE profiles SET to_credits = to_credits + 1 WHERE id = r.provider_id;
    INSERT INTO credit_transactions (user_id, amount, transaction_type, reference_id, description) VALUES
      (r.requester_id, -1, 'session_spent', r.id, 'Paid 1 TO Credit for a learning session'),
      (r.provider_id, 1, 'session_earned', r.id, 'Earned 1 TO Credit for teaching a session');
  END IF;
  INSERT INTO reviews (request_id, reviewer_id, reviewee_id, rating, comment)
  VALUES (r.id, uid, r.provider_id, _rating, nullif(trim(coalesce(_comment, '')), ''));
  UPDATE profiles p SET rating_count = s.c, rating_avg = s.a
  FROM (SELECT count(*)::int c, round(avg(rating)::numeric, 2) a FROM reviews WHERE reviewee_id = r.provider_id) s
  WHERE p.id = r.provider_id;
  PERFORM set_config('tradeoff.completing', 'on', true);
  UPDATE exchange_requests SET status = 'completed' WHERE id = r.id;
  PERFORM set_config('tradeoff.completing', 'off', true);
END $$;
REVOKE EXECUTE ON FUNCTION public.complete_exchange(uuid, integer, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.complete_exchange(uuid, integer, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.notify_exchange_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE sname text; rname text; pname text;
BEGIN
  SELECT name INTO sname FROM skills WHERE id = NEW.skill_id;
  SELECT coalesce(nullif(full_name,''),'A member') INTO rname FROM profiles WHERE id = NEW.requester_id;
  SELECT coalesce(nullif(full_name,''),'A member') INTO pname FROM profiles WHERE id = NEW.provider_id;
  IF TG_OP = 'INSERT' THEN
    INSERT INTO notifications (user_id, title, message, link)
    VALUES (NEW.provider_id, 'New exchange request', rname || ' wants to learn ' || coalesce(sname,'a skill') || ' from you.', '/requests');
  ELSIF NEW.status <> OLD.status THEN
    IF NEW.status IN ('accepted','declined') THEN
      INSERT INTO notifications (user_id, title, message, link)
      VALUES (NEW.requester_id, 'Request ' || NEW.status, pname || ' ' || NEW.status || ' your request for ' || coalesce(sname,'a skill') || '.', '/requests');
    ELSIF NEW.status = 'cancelled' THEN
      INSERT INTO notifications (user_id, title, message, link)
      VALUES (NEW.provider_id, 'Request cancelled', rname || ' cancelled the request for ' || coalesce(sname,'a skill') || '.', '/requests');
    ELSIF NEW.status = 'completed' THEN
      INSERT INTO notifications (user_id, title, message, link)
      VALUES (NEW.provider_id, 'Session completed', rname || ' completed the ' || coalesce(sname,'') || ' session and left you a review.', '/wallet');
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER exchange_requests_notify AFTER INSERT OR UPDATE ON public.exchange_requests
  FOR EACH ROW EXECUTE FUNCTION public.notify_exchange_change();

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

insert into public.skills (name, category) values
 ('React','Web Development'),('TypeScript','Web Development'),('Graphic Design','Design'),
 ('Figma','Design'),('Spanish','Languages'),('Photography','Creative');