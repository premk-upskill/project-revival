DROP POLICY "Members view reviews" ON public.reviews;
CREATE POLICY "Participants view reviews" ON public.reviews FOR SELECT TO authenticated
  USING ((select auth.uid()) = reviewer_id OR (select auth.uid()) = reviewee_id);

DROP POLICY "Members view user skills" ON public.user_skills;
CREATE POLICY "Users view own skills" ON public.user_skills FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY "Members view profiles" ON public.profiles;
CREATE POLICY "Users view own or partner profiles" ON public.profiles FOR SELECT TO authenticated
  USING ((select auth.uid()) = id OR id IN (
    SELECT provider_id FROM public.exchange_requests WHERE requester_id = (select auth.uid())
    UNION SELECT requester_id FROM public.exchange_requests WHERE provider_id = (select auth.uid())));

CREATE OR REPLACE FUNCTION public.get_member_skills()
RETURNS TABLE (id uuid, user_id uuid, type text, proficiency text, skill_id uuid, skill_name text, skill_category text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT us.id, us.user_id, us.type, us.proficiency, s.id, s.name, s.category
  FROM user_skills us JOIN skills s ON s.id = us.skill_id
  WHERE auth.uid() IS NOT NULL AND us.user_id <> auth.uid()
$$;

CREATE OR REPLACE FUNCTION public.get_member_profiles(_ids uuid[])
RETURNS TABLE (id uuid, full_name text, headline text, avatar_url text, availability text, rating_avg numeric, rating_count integer, to_credits integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id, p.full_name, p.headline, p.avatar_url, p.availability, p.rating_avg, p.rating_count, p.to_credits
  FROM profiles p
  WHERE auth.uid() IS NOT NULL AND p.id = ANY(_ids)
    AND EXISTS (SELECT 1 FROM user_skills us WHERE us.user_id = p.id)
$$;

REVOKE EXECUTE ON FUNCTION public.get_member_skills() FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.get_member_profiles(uuid[]) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_member_skills() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_member_profiles(uuid[]) TO authenticated;