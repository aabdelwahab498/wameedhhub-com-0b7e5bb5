-- Reconfigure bundle service inclusions per new logic
-- Starter: only website + chatbot + ads (rest locked)
UPDATE bundle_service_links SET inclusion_type='included'
 WHERE bundle_id=(SELECT id FROM bundles WHERE code='starter')
   AND service_id IN (SELECT id FROM bundle_services WHERE code IN ('website','chatbot','ads'));
UPDATE bundle_service_links SET inclusion_type='locked'
 WHERE bundle_id=(SELECT id FROM bundles WHERE code='starter')
   AND service_id IN (SELECT id FROM bundle_services WHERE code IN ('courses','web_app','mobile_app','erp'));

-- Growth: starter trio included + (mobile_app, web_app, erp) optional (UI lets user pick ONE)
UPDATE bundle_service_links SET inclusion_type='included'
 WHERE bundle_id=(SELECT id FROM bundles WHERE code='growth')
   AND service_id IN (SELECT id FROM bundle_services WHERE code IN ('website','chatbot','ads'));
UPDATE bundle_service_links SET inclusion_type='optional'
 WHERE bundle_id=(SELECT id FROM bundles WHERE code='growth')
   AND service_id IN (SELECT id FROM bundle_services WHERE code IN ('mobile_app','web_app','erp','courses'));

-- Enterprise: starter trio + courses included; the 3 systems all optional add-ons (user picks base + can add others)
UPDATE bundle_service_links SET inclusion_type='included'
 WHERE bundle_id=(SELECT id FROM bundles WHERE code='enterprise')
   AND service_id IN (SELECT id FROM bundle_services WHERE code IN ('website','chatbot','ads','courses'));
UPDATE bundle_service_links SET inclusion_type='optional'
 WHERE bundle_id=(SELECT id FROM bundles WHERE code='enterprise')
   AND service_id IN (SELECT id FROM bundle_services WHERE code IN ('mobile_app','web_app','erp'));