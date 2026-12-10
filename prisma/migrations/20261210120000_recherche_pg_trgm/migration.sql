CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

-- `unaccent` est stable par défaut. Le dictionnaire utilisé est fixe, donc cette
-- petite enveloppe immutable permet de l'utiliser dans des index trigrammes.
CREATE OR REPLACE FUNCTION public.search_unaccent(texte text)
RETURNS text
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
STRICT
AS $$
  SELECT public.unaccent('public.unaccent'::regdictionary, texte)
$$;

CREATE INDEX IF NOT EXISTS "Product_name_search_trgm_idx"
  ON "Product" USING GIN (public.search_unaccent(lower("name")) gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Product_nameWo_search_trgm_idx"
  ON "Product" USING GIN (public.search_unaccent(lower("nameWo")) gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Product_slug_search_trgm_idx"
  ON "Product" USING GIN (public.search_unaccent(lower("slug")) gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Dish_name_search_trgm_idx"
  ON "Dish" USING GIN (public.search_unaccent(lower("name")) gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Dish_nameWo_search_trgm_idx"
  ON "Dish" USING GIN (public.search_unaccent(lower("nameWo")) gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Dish_slug_search_trgm_idx"
  ON "Dish" USING GIN (public.search_unaccent(lower("slug")) gin_trgm_ops);
