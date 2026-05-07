# Project Memory

## Core
كل route خاص (admin/team/instructor/client/learn ما عدا /learn/plans و /verify) محمي بـ `<RouteGuard kind="...">` في src/App.tsx. أي مسار جديد لهذه الأقسام لازم يُلف به.
RLS هي الحماية الفعلية للبيانات؛ RouteGuard يخفي الـ UI فقط. لا تعتمد عليه أمنياً وحده.
دوال SECURITY DEFINER الـ 16 المسموحة فقط (admin_*, validate_coupon, upsert_team_wallet, log_handover_action, reveal_handover_credential, scan_workflow_issues, get_wallet_account_number) قابلة للاستدعاء من authenticated. أي RPC جديد يحتاج GRANT EXECUTE صريح.
PWA Manifest فقط (لا Service Worker) لتفادي مشاكل cache في preview.
Capacitor مُهيّأ مع hot-reload من preview URL — لا تغيّر appId.

## Memories
