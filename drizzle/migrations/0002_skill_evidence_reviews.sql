ALTER TABLE public.user_skills ADD COLUMN verification_status text NOT NULL DEFAULT 'unverified';
CREATE TABLE public.skill_verifications (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_skill_id uuid NOT NULL UNIQUE REFERENCES public.user_skills(id) ON DELETE CASCADE, user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, proof_links text[] NOT NULL DEFAULT '{}', proof_notes text NOT NULL DEFAULT '', certificate_path text, status text NOT NULL DEFAULT 'pending', score numeric, feedback text NOT NULL DEFAULT '', model text, updated_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX skill_verifications_user_id_idx ON public.skill_verifications(user_id);
GRANT SELECT ON public.skill_verifications TO authenticated;
GRANT ALL ON public.skill_verifications TO service_role;
ALTER TABLE public.skill_verifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read skill evidence" ON public.skill_verifications FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE OR REPLACE FUNCTION public.protect_skill_verification() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN
IF current_user = 'authenticated' THEN
 IF TG_OP = 'INSERT' THEN NEW.verification_status := 'unverified';
 ELSE NEW.verification_status := OLD.verification_status;
 IF NEW.skill_id IS DISTINCT FROM OLD.skill_id OR NEW.proficiency IS DISTINCT FROM OLD.proficiency OR NEW.type IS DISTINCT FROM OLD.type OR NEW.description IS DISTINCT FROM OLD.description THEN NEW.verification_status := 'unverified'; END IF;
 END IF;
END IF;
IF NEW.verification_status NOT IN ('unverified','pending','verified','needs_evidence','error') THEN RAISE EXCEPTION 'Invalid verification status'; END IF;
RETURN NEW; END $$;
CREATE TRIGGER user_skills_protect_verification BEFORE INSERT OR UPDATE ON public.user_skills FOR EACH ROW EXECUTE FUNCTION public.protect_skill_verification();
CREATE POLICY "Owners upload skill certificates" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'skill-evidence' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Owners read skill certificates" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'skill-evidence' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Owners delete skill certificates" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'skill-evidence' AND (storage.foldername(name))[1] = (select auth.uid())::text);