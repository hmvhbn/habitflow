---
title: Reward Level-Up System - Plan
type: feat
date: 2026-07-10
topic: reward-level-up-system
artifact_contract: ce-unified-plan/v1
artifact_readiness: implementation-ready
product_contract_source: ce-brainstorm
execution: code
---

# Reward Level-Up System - Plan

## Goal Capsule

Build a coherent Reward OS upgrade for HabitVault that combines all seven selected ideas from the prior ideation pass: server-authored progression ledger, mission board, boss habit encounters, reward contracts and receipts, comeback mode, level-up ceremony, and mastery achievements.

The product goal is to make reward progress feel trustworthy, earned, recoverable, and worth returning to. The system should explain why the user has their current clearance, what they can do next, what rewards they are building toward, and how to recover momentum after missed days.

This is an implementation-ready artifact. It preserves the Product Contract and adds the technical plan needed to build it.

## Product Contract

### Summary

Upgrade the current XP/rank/reward-fund experience into an integrated progression loop:

```mermaid
flowchart TB
  Habit[Habit completion] --> Ledger[Progression ledger]
  Ledger --> Mission[Mission and boss progress]
  Ledger --> Rank[Rank and unlocks]
  Mission --> Rewards[Reward contracts]
  Rank --> Rewards
  Ledger --> Comeback[Comeback state]
  Rank --> Ceremony[Level-up ceremony]
  Rewards --> Receipt[Reward receipt]
```

The first version should keep the existing HabitVault identity: local-first, single-user, habit-centered, and grounded in real completed work. It should not become a social game, gambling loop, or generic badge farm.

### Problem Frame

HabitVault already has XP, ranks, clearance, reward fund access, and spending logs. The current experience is useful but thin: progress is visible, yet the product does not fully explain where every point came from, does not give the user rich missions to pursue, and does not strongly connect rewards back to earned behavior.

The upgrade should move the product from "points plus spendable money" to "an explainable habit progression and reward system."

### Key Decisions

1. One progression authority comes first.
   The product must treat progression as a single source of truth before adding richer rewards. Dashboard, EXP modal, reward surfaces, and future history views should all tell the same XP/rank/clearance story.

2. Missions create meaning without inflating everything.
   Missions and boss habits should focus the user on valuable patterns instead of adding points to every interaction.

3. Rewards become planned contracts, not only impulse spends.
   Users should be able to plan rewards, see what unlocks them, and redeem them with a receipt that reinforces the behavior that earned the reward.

4. Recovery matters more than punishment.
   Missed days can affect clearance, but the product should always show a comeback path. The tone should be calm and practical, not shaming.

5. Achievements should represent mastery.
   Achievements should be few, meaningful, and tied to durable behavior patterns such as streaks, planned redemptions, comeback completion, and strong weeks.

### Requirements

#### Progression Truth

R1. The system must present one authoritative XP, rank, decay, clearance, and unlock story across Dashboard and the top-right EXP modal.

R2. Every XP or rank change shown to the user must be explainable in plain language, including the contribution from completed habits, missions, boss habits, decay, comeback recovery, and unlock effects where applicable.

R3. The first version should preserve the existing rank ladder unless a later tuning plan explicitly changes it: Novice, Achiever, Master, Legend.

R4. The user must be able to see the next meaningful action that would improve progression, not only the current XP number.

#### Missions and Boss Habits

R5. The system must offer a daily or weekly mission board generated from real habit and productivity behavior.

R6. Missions must reward meaningful completion patterns, such as scheduled habit completion, all-clear days, recovery actions, or planned reward progress.

R7. The user must be able to designate one weekly boss habit that carries extra visible importance for the week.

R8. Boss habit progress must be visible before completion, after completion, and at weekly reset.

R9. Missions and boss habits must not reward arbitrary app activity, repeated clicking, or low-value actions that could train compulsive use.

#### Reward Contracts and Receipts

R10. The system must let the user create a planned reward contract with at least a name, cost, required clearance, and status.

R11. The user must be able to see whether a planned reward is locked, available, or redeemed.

R12. When the user redeems a planned reward, the system must show a receipt that connects the reward to the completed habits, missions, or progression that made it available.

R13. Quick spend logging must remain available for low-friction use. Planned rewards should enrich the system, not make quick logging harder.

R14. The system must distinguish planned reward redemption from ordinary logged spending.

#### Comeback Mode

R15. When the user returns after missed activity, the system must explain any decay, freeze, or clearance impact clearly.

R16. Comeback mode must offer a concrete recovery path, such as a small recovery mission or focused action set.

R17. Comeback language must avoid shame, loss framing, and exaggerated failure states.

R18. Recovery completion must visibly restore momentum, either through mission completion, a receipt, progress explanation, or achievement progress.

#### Level-Up Ceremony and Unlock Preview

R19. Crossing a rank threshold must trigger a concise level-up ceremony.

R20. The ceremony must show the old rank, new rank, changed unlocks, and next target.

R21. The EXP modal must preview the next unlock and the next few useful actions even when the user has not leveled up.

R22. Level-up celebration must be skippable or dismissible and must not block core task completion.

#### Mastery Achievements

R23. The system must include a small set of mastery achievements tied to durable behavior patterns.

R24. Achievement examples may include streak consistency, all-clear weeks, comeback completion, planned reward redemption, boss habit wins, and rank milestones.

R25. Achievements must not be the main source of progression. They should recognize mastery and help the user understand their identity in the system.

R26. Achievement progress should be visible enough to motivate, but not noisy enough to dominate the daily workflow.

#### Safety and Product Ethics

R27. The reward system must avoid random loot, gambling-like mechanics, public leaderboards, social pressure loops, and indefinite engagement traps.

R28. The product should favor autonomy, competence, recovery, and clarity over compulsion.

R29. The system must not encourage users to overspend reward funds or treat financial spending as the only meaningful reward.

### Actors

A1. Primary user: a single HabitVault user who completes habits, checks task progress, manages clearance, and redeems rewards.

A2. HabitVault system: computes and explains progression, missions, reward state, comeback state, and level-up events.

### Key Flows

F1. Daily Progression
The user completes a habit. The system updates progression, mission state, boss habit state if relevant, rank progress, and next-action guidance. Dashboard and EXP modal show the same result.

F2. Weekly Boss Habit
The user selects or confirms one boss habit for the week. The system highlights progress toward that habit, rewards completion with clear progression impact, and resets the boss state at the appropriate weekly boundary.

F3. Planned Reward
The user creates a reward contract. The system shows whether it is locked or available based on clearance and available fund state. When redeemed, the system creates a receipt showing why it was earned.

F4. Comeback
The user returns after missed activity. The system explains the current impact, offers a recovery path, and marks comeback progress when the user completes the recovery action.

F5. Level-Up
The user crosses a rank threshold. The system shows a concise ceremony, updates unlock previews, and returns the user to their normal workflow.

### Acceptance Examples

AE1. Given the user completes a hard habit, when they open Dashboard and the EXP modal, then both surfaces show the same total XP, rank, progress, and next action.

AE2. Given the user has scheduled habits for the day, when the mission board appears, then missions are based on meaningful completion patterns rather than arbitrary clicks.

AE3. Given the user has a planned reward that is now available, when they redeem it, then the receipt shows the reward, cost, clearance state, and the recent habit or mission progress that supported redemption.

AE4. Given the user returns after missed activity, when comeback mode appears, then it explains the impact and offers a specific recovery action without shaming language.

AE5. Given the user crosses a rank threshold, when the level-up ceremony appears, then it shows the old rank, new rank, changed unlocks, next target, and a dismiss action.

AE6. Given the user earns a mastery achievement, when achievement state updates, then the achievement reflects durable behavior rather than one-off app activity.

### Success Criteria

- The user can explain why their XP, rank, and clearance changed without reading code.
- Dashboard and the EXP modal never disagree about progression state.
- Reward redemption feels planned and earned, not like arbitrary permission to spend.
- Missed days produce a practical re-entry path instead of abandonment.
- The system adds motivation without adding manipulative engagement mechanics.

### Scope Boundaries

In scope:

- Authoritative progression story across reward surfaces.
- Daily or weekly mission board.
- Weekly boss habit.
- Planned rewards and receipts.
- Comeback mode.
- Level-up ceremony and next unlock preview.
- Small mastery achievement set.

Deferred:

- Push notifications.
- Social sharing.
- Public leaderboards.
- Marketplace-style perks.
- Custom rank naming.
- Full skill tree or class system.
- AI-generated mission copy.

Out of scope:

- Random loot boxes.
- Gambling-style variable rewards.
- Competitive social pressure.
- Financial coaching or budgeting claims beyond the existing reward-fund metaphor.

### Dependencies and Assumptions

- HabitVault remains a local-first, single-user app for this upgrade.
- Existing habit, schedule, checklist, and reward fund data should be enough to support a first mission system.
- Exact XP thresholds, mission templates, boss rules, and achievement names can be tuned during implementation planning without changing this product contract.
- Current rank names can stay in place for the first version.

### Outstanding Questions

Deferred to planning:

1. What is the smallest data model that can support progression explanations, reward contracts, receipts, comeback state, and achievements without overbuilding?
2. Should missions be generated daily, weekly, or both for the first implementation?
3. Should the boss habit be selected manually, suggested by the system, or both?
4. What exact events should trigger the level-up ceremony?
5. Which three to five mastery achievements should ship first?

### Sources and Research

Repo context:

- `backend/routers/vault.py`
- `backend/database.py`
- `frontend/src/views/Dashboard.jsx`
- `frontend/src/components/Nav.jsx`
- `docs/ideation/2026-07-10-reward-level-up-system-ideation.html`

External research from prior ideation:

- `https://arxiv.org/abs/2512.08551`
- `https://arxiv.org/abs/2405.12639`
- `https://arxiv.org/abs/2601.04841`
- `https://arxiv.org/abs/1708.04418`

---

## Planning Contract

### Product Contract Preservation

Product Contract unchanged. Planning resolves the deferred technical questions without changing the accepted product scope.

### Key Technical Decisions

- KTD1. Server-side progression service is the source of truth. Reward math, rank state, decay/comeback state, mission state, boss habit state, achievement state, and reward availability should be computed by backend code and returned through vault APIs. Dashboard and EXP modal should render that state instead of carrying duplicate rank and XP rules.
- KTD2. Add isolated backend test support before changing vault behavior. The current SQLite path is module-fixed, so tests need a safe way to point the app at a temporary database before new persistent reward state is added.
- KTD3. Daily mission board ships first, with one weekly boss habit alongside it. Daily missions keep v1 useful without inventing a campaign system. The boss habit gives weekly focus without requiring generated long-running quests.
- KTD4. Boss habit selection is manual in v1. Suggestions are deferred because they require product tuning and historical heuristics that should not block the first trustworthy progression loop.
- KTD5. Reward contracts reuse the vault transaction model at redemption time but stay distinct before redemption. Planning a reward should not reduce the fund until redeemed, and redeemed rewards should leave a receipt that links back to the contract and progression state.
- KTD6. Comeback is computed from inactivity and completed through a recovery mission. The first version should explain decay and offer a concrete re-entry action without adding a punitive freeze system beyond the existing clearance rules.
- KTD7. Achievements are a fixed small catalog. Configurable achievements and user-authored badges are follow-up work; v1 only needs durable mastery signals that can be tested.
- KTD8. Frontend reward helpers centralize display behavior. The app should remove duplicated rank and XP fallback logic from Dashboard and Nav, then use shared helpers only for display formatting and client-side fallback when the API is temporarily unavailable.

### High-Level Technical Design

```mermaid
flowchart TB
  DB[(SQLite source tables)]
  Service[Backend reward/progression service]
  VaultAPI[Vault API]
  Dashboard[Dashboard reward panels]
  ExpModal[Top-right EXP modal]
  Tests[Backend and frontend tests]

  DB --> Service
  Service --> VaultAPI
  VaultAPI --> Dashboard
  VaultAPI --> ExpModal
  Service --> Tests
  Dashboard --> Tests
  ExpModal --> Tests
```

```mermaid
stateDiagram-v2
  [*] --> Planned
  Planned --> Locked: clearance or fund insufficient
  Planned --> Available: clearance and fund sufficient
  Locked --> Available: progression improves
  Available --> Redeemed: user redeems
  Redeemed --> Receipt: receipt persisted
  Receipt --> [*]
```

```mermaid
flowchart TB
  Return[User returns after inactivity] --> Explain[Explain decay or clearance impact]
  Explain --> Recovery[Offer recovery mission]
  Recovery --> Complete[User completes recovery action]
  Complete --> Restore[Show restored momentum]
  Restore --> Achievement[Update achievement progress when applicable]
```

### Assumptions

- Daily missions are sufficient for v1 as long as the weekly boss habit creates a visible longer arc.
- The first fixed achievement catalog should include all-clear week, comeback completed, boss habit win, first planned redemption, and first rank-up.
- The first level-up ceremony can be frontend-detected by comparing previous and current API rank state after a user action.
- Existing local-first storage remains the persistence model; no auth, sync, or multi-user behavior is introduced.

### Scope Boundaries

#### Deferred to Follow-Up Work

- System-suggested boss habits.
- Configurable achievement definitions.
- AI-written mission copy.
- Push notification reminders.
- Historical progression analytics beyond the latest ledger and receipts needed for v1.

#### Outside This Product's Identity

- Random rewards, loot boxes, gambling-like mechanics, and public leaderboards remain out of scope.
- Social comparison and competitive pressure remain out of scope.

### System-Wide Impact

- Persistent schema expands beyond fund settings and vault transactions. The implementation must keep upgrades idempotent for existing local SQLite files.
- Dashboard and EXP modal both depend on the vault API response shape after this work. Cross-surface parity is a primary risk and must be tested.
- Backend tests require isolated database configuration so local user data is not modified during test runs.
- Frontend tests require new tooling because the current Vite app has build-only verification.

### Risks and Dependencies

- Existing local data must survive schema upgrades. Mitigation: add only idempotent table creation and guarded column additions, then cover repeated initialization in backend tests.
- Reward redemption can create inconsistent fund, contract, and receipt state if writes are split. Mitigation: perform redemption as one database transaction and test locked, available, and already-redeemed paths.
- Dashboard and EXP modal can drift if frontend fallback logic recreates reward rules. Mitigation: centralize frontend display helpers and treat backend vault state as authoritative.
- New frontend test tooling can expand dependency surface. Mitigation: add the smallest Vite-compatible test stack needed for React component and helper tests.

---

## Implementation Units

### U1. Add Isolated Test Harness and Database Configuration

- **Goal:** Make backend reward work testable without touching the user's local SQLite file.
- **Requirements:** Supports R1, R2, R10-R14, R15-R18, R23-R26 by making persistent reward behavior testable.
- **Dependencies:** None.
- **Files:** `backend/database.py`, `backend/requirements.txt`, `backend/tests/conftest.py`, `backend/tests/test_database_isolation.py`.
- **Approach:** Add a test-safe database path override and keep the production default unchanged. Build pytest fixtures that initialize a temporary database, enable foreign keys, and exercise FastAPI routes through a test client.
- **Patterns to follow:** Preserve the current raw `sqlite3` and idempotent `_apply_schema_upgrades` style in `backend/database.py`.
- **Test scenarios:**
  - Creating a temporary database initializes all existing tables and new reward tables without creating or mutating `backend/habitflow.db`.
  - Running initialization twice does not fail and does not duplicate seed rows.
  - A FastAPI request in tests reads from the temporary database and closes the connection cleanly.
- **Verification:** Backend tests can create habits, vault settings, and reward state in an isolated database.

### U2. Centralize Backend Progression and Reward State

- **Goal:** Move XP, rank, decay, next actions, comeback status, mission state, boss state, and achievement calculation into one backend service.
- **Requirements:** R1-R9, R15-R18, R21, R23-R29, F1, F2, F4, AE1, AE2, AE4, AE6.
- **Dependencies:** U1.
- **Files:** `backend/progression.py`, `backend/database.py`, `backend/models.py`, `backend/routers/vault.py`, `backend/tests/test_progression.py`.
- **Approach:** Create a backend module that reads habits, habit logs, tasks, schedule blocks, vault settings, reward contracts, and reward events to produce one progression summary. Keep the current rank ladder and base XP values. Add explanation fields for base XP, decay, mission bonuses, boss progress, comeback state, next actions, and achievements.
- **Execution note:** Implement the service against backend tests first because the logic has several state transitions and the current UI duplicates the rules.
- **Patterns to follow:** Mirror `kpi.py`: pure functions over an open SQLite connection, recomputed from source tables instead of fragile denormalized counters where practical.
- **Test scenarios:**
  - Covers AE1. Completing easy, medium, and hard habits produces the expected base XP and rank state.
  - A user with no completed habits receives Novice rank, zero XP, and non-shaming next actions.
  - Inactivity beyond the existing decay threshold returns decay days and comeback guidance.
  - A completed recovery action clears or improves comeback state according to the v1 rule.
  - A daily mission generated from scheduled habits completes only when the required scheduled behavior is complete.
  - A weekly boss habit reports selected, incomplete, complete, and reset-ready states.
  - Fixed achievements unlock only when their durable behavior conditions are met.
- **Verification:** The vault summary can be generated without frontend fallback math and includes explainable progression state.

### U3. Add Reward Contracts, Redemption, and Receipts

- **Goal:** Let users plan rewards, see lock/available/redeemed state, redeem available rewards, and receive an earned-reward receipt.
- **Requirements:** R10-R14, R27-R29, F3, AE3.
- **Dependencies:** U1, U2.
- **Files:** `backend/database.py`, `backend/models.py`, `backend/routers/vault.py`, `backend/tests/test_reward_contracts.py`.
- **Approach:** Add persistent reward contract and receipt state. A planned contract stores name, cost, required clearance, and status. Redemption validates current clearance and available fund, writes the spend transaction, marks the contract redeemed, and persists a receipt snapshot that references recent progression evidence.
- **Patterns to follow:** Reuse the current vault spend validation behavior in `backend/routers/vault.py`, but keep planned contract state separate from ordinary quick spending.
- **Test scenarios:**
  - Covers AE3. Creating a reward contract below current clearance returns an available status.
  - Creating a reward contract above current clearance returns a locked status.
  - Redeeming an available contract reduces the vault fund, writes a spend transaction, marks the contract redeemed, and returns a receipt.
  - Redeeming a locked contract fails without changing fund, contract, or transaction state.
  - Quick spend still works for a valid amount and does not require a planned contract.
  - A receipt includes the reward name, cost, rank/clearance state, and recent habit or mission evidence.
- **Verification:** Planned rewards and quick spends coexist without double-spending or ambiguous transaction history.

### U4. Expose Full Vault API Contract to the Frontend

- **Goal:** Return one frontend-ready reward system payload and add API methods for boss selection, mission completion where needed, reward contracts, redemption, and receipt retrieval.
- **Requirements:** R1-R4, R7-R14, R19-R22, F1-F5, AE1-AE5.
- **Dependencies:** U2, U3.
- **Files:** `backend/routers/vault.py`, `backend/models.py`, `frontend/src/api.js`, `backend/tests/test_vault_api.py`.
- **Approach:** Extend the existing vault summary response rather than creating a separate reward endpoint for v1. Add focused routes for user actions that change reward state. Keep response fields stable enough for both Dashboard and EXP modal to consume.
- **Patterns to follow:** Follow the thin route style in existing routers: validate with Pydantic bodies, delegate computation, return JSON dictionaries.
- **Test scenarios:**
  - Covers AE1. `GET /api/vault` returns the same rank, XP, next action, and mission state after a habit check-in.
  - Selecting a boss habit persists and appears in the next vault summary.
  - Creating and redeeming a reward contract returns updated contract, receipt, and available fund state.
  - Invalid contract costs and invalid boss habit IDs return validation errors without partial writes.
  - Existing `POST /api/vault/spend` behavior remains compatible for quick spend.
- **Verification:** One API payload can drive the Dashboard reward panels and EXP modal without recomputing rank client-side.

### U5. Add Frontend Reward System Helpers and Tests

- **Goal:** Centralize frontend reward formatting, fallback handling, rank display, ceremony detection, and status labels.
- **Requirements:** R1-R4, R19-R22, R23-R26, AE1, AE5, AE6.
- **Dependencies:** U4.
- **Files:** `frontend/package.json`, `frontend/vite.config.js`, `frontend/src/rewardSystem.js`, `frontend/src/rewardSystem.test.js`.
- **Approach:** Add frontend test tooling and a small helper module for display-only reward behavior. The helper should not become a second progression authority; it formats backend state, detects rank transitions between prior/current payloads, and supplies safe fallback labels when the API is unavailable.
- **Patterns to follow:** Keep `frontend/src/api.js` as the fetch boundary and keep React components mostly presentational.
- **Test scenarios:**
  - Formatting a backend rank payload produces consistent level, XP, unlock, and next-action labels.
  - Ceremony detection returns a level-up only when rank level increases between previous and current vault payloads.
  - Locked, available, and redeemed reward contracts map to distinct display states.
  - Missing optional backend fields do not crash the Dashboard or EXP modal helper paths.
- **Verification:** Frontend reward math duplication is removed or limited to documented fallback behavior.

### U6. Upgrade Dashboard Reward Workflow

- **Goal:** Turn the Dashboard into the main daily reward workflow for missions, boss habit, planned rewards, receipts, comeback, and quick spend.
- **Requirements:** R1-R18, R23-R29, F1-F4, AE1-AE4, AE6.
- **Dependencies:** U4, U5.
- **Files:** `frontend/src/views/Dashboard.jsx`, `frontend/src/components/RewardContracts.jsx`, `frontend/src/styles.css`, `frontend/src/views/Dashboard.test.jsx`.
- **Approach:** Replace duplicated local XP/rank derivation with the vault payload. Add mission board, boss habit selector/status, reward contract planning, receipt display, comeback panel, and achievement strip. Preserve the current quick habit and quick spend flows.
- **Execution note:** Keep the dashboard dense and work-focused. This is an operational surface, not a marketing page.
- **Patterns to follow:** Match the current HabitVault card, panel, modal, and compact metric styling in `frontend/src/styles.css`.
- **Test scenarios:**
  - Covers AE2. Scheduled habits render mission progress and mission completion state from the vault payload.
  - Covers AE3. Planning and redeeming a reward updates contract state and displays a receipt.
  - Covers AE4. Comeback mode renders impact and recovery action without shame-framed copy.
  - Quick spend remains available and disabled only when current clearance is insufficient.
  - Boss habit selection updates the visible weekly boss state after the API response.
  - Achievement strip renders unlocked and locked fixed achievements without taking over the page.
- **Verification:** Dashboard supports the daily reward loop without disagreeing with the EXP modal.

### U7. Upgrade EXP Modal and Level-Up Ceremony

- **Goal:** Make the top-right EXP system a trustworthy summary of current rank, next unlock, next actions, achievements, and level-up celebration.
- **Requirements:** R1-R4, R19-R26, F1, F5, AE1, AE5, AE6.
- **Dependencies:** U4, U5.
- **Files:** `frontend/src/components/Nav.jsx`, `frontend/src/components/LevelUpCeremony.jsx`, `frontend/src/styles.css`, `frontend/src/components/Nav.test.jsx`.
- **Approach:** Have the modal render backend vault state through frontend helpers. Add a dismissible ceremony that appears only after rank increases due to user action. Keep Escape and backdrop close behavior intact.
- **Patterns to follow:** Reuse the current modal accessibility pattern in `ExpSystemModal` and keep topbar behavior in `TopBar`.
- **Test scenarios:**
  - Covers AE1. EXP modal displays the same XP, rank, and next action as a supplied vault payload.
  - Covers AE5. A rank increase opens the level-up ceremony with old rank, new rank, unlock change, next target, and a dismiss control.
  - Escape closes the EXP modal and does not leave ceremony state stuck open.
  - The modal previews next unlock and next actions when the user has not leveled up.
  - Achievement state appears in the modal without hiding rank progress.
- **Verification:** Clicking the EX avatar opens a coherent EXP system that uses backend state and supports ceremony dismissal.

### U8. End-to-End Verification and Documentation Update

- **Goal:** Prove the integrated reward loop works across backend, frontend, and browser behavior, then document the new local API surface.
- **Requirements:** R1-R29, F1-F5, AE1-AE6.
- **Dependencies:** U1-U7.
- **Files:** `README.md`, `docs/plans/2026-07-10-001-feat-reward-level-up-system-plan.md`.
- **Approach:** Run the backend tests, frontend tests, build, and browser smoke checks for Dashboard and EXP modal. Update README API notes to include vault progression, reward contracts, boss habit, and receipts.
- **Test scenarios:**
  - Browser smoke: completing a habit updates Dashboard mission/progression state and EXP modal state consistently.
  - Browser smoke: planning and redeeming a reward shows a receipt and preserves quick spend behavior.
  - Browser smoke: opening and dismissing the level-up ceremony does not block continued app use.
  - Browser smoke: mobile and desktop viewports do not show overlapping reward panels, modal text, or broken controls.
- **Verification:** The feature meets the Definition of Done and the README no longer describes the vault as only fund/spend endpoints.

---

## Verification Contract

| Gate | Applies To | Command | Done Signal |
|---|---|---|---|
| Backend unit/API tests | U1-U4 | `python -m pytest backend/tests` | Progression, vault API, reward contracts, and database isolation tests pass. |
| Frontend unit/component tests | U5-U7 | `npm --prefix frontend run test -- --run` | Reward helpers, Dashboard workflow, and EXP modal tests pass. |
| Frontend build | U5-U8 | `npm --prefix frontend run build` | Vite production build completes without errors. |
| App smoke | U6-U8 | `npm run dev:all` plus browser checks | Dashboard and EXP modal show consistent reward state after habit completion, reward redemption, and ceremony dismissal. |

External research was not load-bearing for implementation choices in this plan. The prior ideation research remains load-bearing for product ethics and reward-system direction.

---

## Definition of Done

- Product Contract requirements R1-R29 are implemented or explicitly deferred only where this plan already marks them as follow-up work.
- Dashboard and EXP modal consume one authoritative vault/progression payload and do not carry conflicting rank or XP rule tables.
- Backend reward logic is covered by isolated tests that do not mutate `backend/habitflow.db`.
- Planned rewards, quick spends, redemption receipts, missions, boss habit state, comeback state, level-up ceremony, and mastery achievements are all visible in the UI.
- The reward system avoids random rewards, social comparison, and shame-based comeback copy.
- Backend tests, frontend tests, frontend build, and browser smoke checks pass.
- README API notes reflect the expanded vault/reward surface.
- Experimental or abandoned implementation code is removed from the final diff.
