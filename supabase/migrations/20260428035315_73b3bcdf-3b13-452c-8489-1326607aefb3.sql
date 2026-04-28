ALTER TABLE public.learning_recommendations ADD COLUMN IF NOT EXISTS urls JSONB NOT NULL DEFAULT '[]'::jsonb;

-- backfill: include the existing single url as the first entry (if not already present)
UPDATE public.learning_recommendations
SET urls = jsonb_build_array(jsonb_build_object('label', '', 'url', url))
WHERE url IS NOT NULL AND url <> '' AND (urls IS NULL OR jsonb_array_length(urls) = 0);