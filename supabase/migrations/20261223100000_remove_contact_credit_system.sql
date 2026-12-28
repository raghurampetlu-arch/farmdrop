DROP FUNCTION IF EXISTS public.kd_unlock_contact(uuid, uuid);

ALTER TABLE public.kd_users
  DROP COLUMN IF EXISTS credits;
