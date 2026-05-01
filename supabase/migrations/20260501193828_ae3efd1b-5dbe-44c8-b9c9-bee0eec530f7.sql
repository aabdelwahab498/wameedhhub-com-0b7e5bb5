UPDATE bundle_services SET active = false WHERE code = 'courses';
DELETE FROM bundle_service_links
 WHERE service_id IN (SELECT id FROM bundle_services WHERE code = 'courses');