
INSERT INTO storage.buckets (id, name, public)
VALUES ('invoices', 'invoices', false)
ON CONFLICT (id) DO NOTHING;

-- Clients read their own invoice files (path prefix = their user id)
CREATE POLICY "Clients read own invoice files"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'invoices'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Admins read all invoice files
CREATE POLICY "Admins read all invoice files"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'invoices'
  AND has_role(auth.uid(), 'admin'::app_role)
);

-- Admins manage all invoice files
CREATE POLICY "Admins manage invoice files"
ON storage.objects FOR ALL
TO authenticated
USING (bucket_id = 'invoices' AND has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (bucket_id = 'invoices' AND has_role(auth.uid(), 'admin'::app_role));
