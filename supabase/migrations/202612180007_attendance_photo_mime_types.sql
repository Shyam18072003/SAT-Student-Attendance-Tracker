-- Allow image formats commonly returned by web and mobile image pickers.
-- Safe to re-run; the attendance-photos bucket remains private.
update storage.buckets
set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']::text[],
    public = false
where id = 'attendance-photos';
