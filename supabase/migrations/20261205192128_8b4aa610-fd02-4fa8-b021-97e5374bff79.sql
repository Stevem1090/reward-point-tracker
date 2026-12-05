ALTER TABLE public.meal_ratings ALTER COLUMN rating TYPE numeric USING rating::numeric;
ALTER TABLE public.meal_ratings DROP CONSTRAINT meal_ratings_rating_check;
ALTER TABLE public.meal_ratings ADD CONSTRAINT meal_ratings_rating_check CHECK (rating >= 1 AND rating <= 5 AND mod(rating, 0.5) = 0);