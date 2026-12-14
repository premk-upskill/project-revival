# TRADEOFF Roadmap

## Current data setup
- [x] Expand the live skills catalog across 19 categories, preserving existing skills.
- [x] Create 24 fictional sign-in test accounts and populate profiles, skills, exchanges, reviews, wallets, roles, and notifications with consistent synthetic data.

## Done
- [x] Phase 1 Auth, Phase 2 Profiles/Skills, Phase 3 Matching, Phase 4 Requests

## Phase 5 — Wallet + Reviews (next)
- [x] DB function `complete_exchange(request_id, rating, comment)`: one atomic step — checks caller is requester, status = accepted, not already completed (idempotent), balance >= 1, moves 1 credit, writes 2 ledger rows, saves review, updates rating avg
- [x] Lock down wallet ledger: no direct client writes
- [x] `wallet.ts` calls that function only
- [x] Wire "Complete & review" button into Requests page (accepted requests)
- [x] Wallet page: balance + history
- [x] Tests (rating rule in app; double-pay, negative balance, self-review enforced in DB): no double credit, no negative balance, rating 1–5, no self-review

## Phase 6 — Notifications + Polish
- [x] Auto notifications on request created / accepted / declined / completed / reviewed (DB triggers)
- [x] Header bell with unread count, mark as read
- [ ] Security tests: edit someone else's profile, change own credits — both must fail
- [ ] Two-account end-to-end check
- [ ] Design-decisions page for viva (edge cases)


## Current verification work
- [ ] Enable signup confirmation, confirmation callback, and resend controls.
- [ ] Add private teaching evidence submission and secure AI review.
- [ ] Check review access rules, status changes, and signup screens.
