## Goal
Make Paddle the single payment system. Auto-renew Academy plans. Course access reads from the `subscriptions` table. Admin keeps lifecycle controls.

## Phase 1 — Paddle catalog (test env, auto-syncs on publish)

Create one Paddle product per Academy tier with monthly + yearly prices, using `unit_price_overrides` for EGP pricing.

| product_id | price_ids | base USD | EGP override |
|---|---|---|---|
| `learn_basic` | `learn_basic_monthly` / `_yearly` | from `plan_market_prices` (INTL) | from `plan_market_prices` (EG) |
| `learn_pro`   | same pattern | … | … |
| `learn_vip`   | same pattern | … | … |

Service plans (`pricing_plans`) will also be ported, but Phase 1 focuses on Academy because it has zero payment integration today.

## Phase 2 — Schema + RLS migration

1. Add `paddle_price_id_monthly` / `paddle_price_id_yearly` (text) to `subscription_plans`. Backfill with the IDs from Phase 1.
2. New SQL function `has_active_learning_subscription(uuid, text)` that checks `subscriptions` for the academy product family in the right env.
3. Replace the `student_subscriptions` branch in `course_lessons` RLS with the new function. Keep the `course_enrollments` branch (admin-granted free access).
4. Webhook: also update `student_subscriptions` mirror is NOT needed; instead, when a paddle event arrives we just rely on `subscriptions`.
5. Webhook: handle `transaction.payment_failed` → log + leave row in `past_due` (already covered by `subscription.updated`). Add safety filter so academy products don't pollute service-plan reads.
6. Drop the broken `STRIPE_SECRET_KEY` path: delete `create-checkout` function and the `handleStripe` call site.

## Phase 3 — Frontend

1. Mount `<PaymentTestModeBanner />` at the top of `AppShell`.
2. Rewrite `learn/Plans.tsx` "Subscribe" → `usePaddleCheckout({ priceId: plan.paddle_price_id_monthly|_yearly, customData: { userId } })`. Remove the direct insert into `student_subscriptions`.
3. Update `useSubscription` consumers (and `MyLearning.tsx`) to derive entitlement from the `subscriptions` table (already done by the hook; fix the page to render Paddle status, not pending_payment manual flow).
4. `Checkout.tsx` (service plans): remove Stripe button, keep manual payment-proof path, add a "Pay with card" button that opens Paddle for non-custom plans. Service plans get their own Paddle products (`service_<plan_code>_monthly|yearly`) created the same way once you confirm pricing.
5. Update admin UIs to show `subscriptions` rows next to legacy `subscription_orders` / `student_subscriptions`.

## Phase 4 — Test card walkthrough (preview)

In the preview the app uses the test token, so checkout always opens in test mode and shows the test-mode banner.

1. Sign in as a student.
2. Open `/learn/plans`, pick a plan, click Subscribe → Paddle overlay opens.
3. Pay with test card `4242 4242 4242 4242`, any future expiry, CVC `123`.
4. Watch the webhook fire (`Cloud → Edge functions → payments-webhook` logs).
5. A row appears in `subscriptions` with `environment = 'sandbox'`.
6. Open a paid course lesson → access granted (RLS reads from `subscriptions`).
7. To simulate dunning: re-checkout with `4000 0027 6000 3184`, then trigger a billing-date fast-forward via the Paddle simulator → row flips to `past_due`.
8. To test cancel: admin uses `SubscriptionActionsDialog` → cancel → row flips to `canceled` but access stays until `current_period_end`.

When you publish, products and prices auto-sync to live; the live token in `.env.production` activates real charges.

## Notes / open questions
- Service plans (`pricing_plans`) have multi-currency setup fees + custom amounts per market. Once Phase 1–3 are working for Academy, I'll port service plans the same way — confirm before I create live products there since prices are higher.
- Manual bank-transfer / wallet (`payment_proofs`) stays available as a parallel option for service plans.
- Cleanup of obsolete `student_subscriptions.pending_payment` flow is covered, but existing rows are kept for history.
