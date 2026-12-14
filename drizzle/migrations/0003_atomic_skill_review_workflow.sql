ALTER TABLE public.skill_verifications ADD COLUMN run_id uuid, ADD COLUMN skill_snapshot jsonb;
CREATE OR REPLACE FUNCTION public.begin_skill_verification(_skill_id uuid, _links text[], _notes text, _certificate_path text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE s public.user_skills%ROWTYPE; run uuid := gen_random_uuid(); claimed uuid; BEGIN
SELECT * INTO s FROM public.user_skills WHERE id=_skill_id AND user_id=(select auth.uid()) AND type='teach' FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Teaching skill not found'; END IF;
IF cardinality(_links)>3 OR length(_notes)>2000 OR length(_notes)<20 OR (cardinality(_links)=0 AND _certificate_path='') THEN RAISE EXCEPTION 'Invalid evidence'; END IF;
IF _certificate_path<>'' AND (split_part(_certificate_path,'/',1)<>s.user_id::text OR position('..' in _certificate_path)>0) THEN RAISE EXCEPTION 'Invalid certificate owner'; END IF;
INSERT INTO public.skill_verifications(user_skill_id,user_id,proof_links,proof_notes,certificate_path,status,run_id,skill_snapshot) VALUES(s.id,s.user_id,_links,_notes,nullif(_certificate_path,''),'pending',run,jsonb_build_object('skill_id',s.skill_id,'type',s.type,'proficiency',s.proficiency,'description',s.description))
ON CONFLICT(user_skill_id) DO UPDATE SET proof_links=excluded.proof_links,proof_notes=excluded.proof_notes,certificate_path=excluded.certificate_path,status='pending',run_id=run,skill_snapshot=excluded.skill_snapshot,feedback='',score=NULL,updated_at=now() WHERE skill_verifications.status<>'pending' OR skill_verifications.updated_at<now()-interval '15 minutes' RETURNING run_id INTO claimed;
IF claimed IS NULL THEN RAISE EXCEPTION 'Review already in progress'; END IF;
UPDATE public.user_skills SET verification_status='pending' WHERE id=s.id;
RETURN claimed; END $$;
REVOKE ALL ON FUNCTION public.begin_skill_verification(uuid,text[],text,text) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.begin_skill_verification(uuid,text[],text,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.finish_skill_verification(_skill_id uuid,_run_id uuid,_status text,_score numeric,_feedback text,_model text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE s public.user_skills%ROWTYPE; v public.skill_verifications%ROWTYPE; BEGIN
IF _status NOT IN ('verified','needs_evidence','error') OR _score<0 OR _score>1 THEN RAISE EXCEPTION 'Invalid result'; END IF;
SELECT * INTO s FROM public.user_skills WHERE id=_skill_id FOR UPDATE;
IF NOT FOUND THEN RETURN; END IF;
SELECT * INTO v FROM public.skill_verifications WHERE user_skill_id=s.id AND run_id=_run_id AND status='pending' FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Review superseded'; END IF;
IF v.skill_snapshot IS DISTINCT FROM jsonb_build_object('skill_id',s.skill_id,'type',s.type,'proficiency',s.proficiency,'description',s.description) THEN _status:='needs_evidence'; _feedback:='Your skill changed during review. Submit evidence again.'; END IF;
UPDATE public.skill_verifications SET status=_status,score=_score,feedback=_feedback,model=_model,updated_at=now() WHERE id=v.id;
UPDATE public.user_skills SET verification_status=_status WHERE id=s.id;
INSERT INTO public.notifications(user_id,title,message,link) VALUES(s.user_id,'Skill evidence review',_feedback,'/profile');
END $$;
REVOKE ALL ON FUNCTION public.finish_skill_verification(uuid,uuid,text,numeric,text,text) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.finish_skill_verification(uuid,uuid,text,numeric,text,text) TO service_role;
CREATE OR REPLACE FUNCTION public.get_member_skill_verifications() RETURNS TABLE(user_skill_id uuid,verification_status text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT id,verification_status FROM public.user_skills WHERE (select auth.uid()) IS NOT NULL AND type='teach' $$;
REVOKE ALL ON FUNCTION public.get_member_skill_verifications() FROM public,anon;
GRANT EXECUTE ON FUNCTION public.get_member_skill_verifications() TO authenticated;