---
title: Today Loop Reward Comprehension - Plan
type: feat
date: 2026-07-10
topic: today-loop-reward-comprehension
artifact_contract: ce-unified-plan/v1
artifact_readiness: implementation-ready
product_contract_source: ce-brainstorm
execution: code
---

# Today Loop Reward Comprehension - Plan

## Goal Capsule

- **Objective:** Improve HabitVault's dashboard UX so the user understands how daily actions earn progress, unlock rank and clearance, and make rewards available.
- **Product authority:** User confirmed the combined direction from ideation ideas 1 and 2, with v1 optimized for reward comprehension over pure action speed.
- **Execution profile:** Frontend-first React/Vite feature work, using the FastAPI vault response as the source of progression truth.
- **Stop conditions:** Stop and return to planning if implementation needs new backend progression fields, retunes XP/rank rules, or changes reward mechanics beyond the existing vault contract.
- **Tail ownership:** The implementing agent owns focused UI tests, build verification, and cleanup of abandoned experiments before declaring done.

---

## Product Contract

**Product Contract preservation:** changed: Scope Boundaries, Outstanding Questions, and Sources / Research only, to classify plan-local follow-up work and implementation-time questions; R/F/AE IDs and product behavior unchanged.

### Summary

Build a reward-comprehension upgrade for HabitVault's dashboard experience.
The dashboard should teach and reinforce the causal model: complete meaningful actions to earn progress, unlock rank and clearance, then spend or redeem rewards with a clear explanation of why they are available.

### Problem Frame

HabitVault already has XP, ranks, clearance, missions, reward contracts, receipts, comeback state, achievements, and next actions.
The current UI exposes those concepts across the dashboard, Reward OS panel, micro-log, and EXP modal, but the user has to infer how the parts connect.

The selected direction is not a new economy.
It is a comprehension layer that makes the existing economy legible during normal daily use.

### Key Decisions

- **Reward comprehension comes first.** V1 should be judged by whether users understand why XP, rank, clearance, and spendable money changed, not by how many reward features are visible at once.
- **Dashboard is the teaching surface.** The EXP modal may keep deeper detail, but Dashboard should explain the reward loop without requiring the user to open a secondary surface.
- **Daily action remains the operating context.** The explanation should stay connected to today's habits, missions, boss habit, comeback state, and planned rewards instead of becoming a static help panel.
- **The underlying economy stays server-authored.** The UI should present and explain vault state; it should not invent progression, recalculate rank rules, or create an alternate reward truth.
- **Text-only plan shape.** This requirements artifact describes hierarchy and flow in prose without a wireframe.

### Requirements

**Reward model comprehension**

- R1. The dashboard must communicate the reward model as a causal loop: earn progress, unlock rank or clearance, then spend or redeem rewards.
- R2. The user must be able to tell why their current XP, rank, clearance, and spendable amount are what they are from the dashboard alone.
- R3. The dashboard must distinguish current state from next change, so the user can see both what is true now and what action would change it.
- R4. Reward language must be consistent across dashboard surfaces, planned reward surfaces, receipts, and the EXP modal.

**Daily loop hierarchy**

- R5. The dashboard must present one primary next reward-relevant action before lower-priority reward details.
- R6. The primary action should come from meaningful product state such as today's habits, missions, boss habit, comeback state, planned reward availability, or all-clear status.
- R7. Lower-priority reward details must remain available without competing visually or conceptually with the main explanation.
- R8. The dashboard must preserve fast habit completion while adding reward comprehension; explanation should not make checking off a habit feel like a detour.

**Change explanation and receipts**

- R9. Completing a habit or mission must produce a clear explanation of what changed and why, including XP impact and any reward or clearance consequence when applicable.
- R10. Planned reward availability must explain the path from earned progress to unlock state to redemption readiness.
- R11. Redeemed rewards must leave a receipt that connects the reward to the rank, clearance, and recent earned evidence that supported it.
- R12. Quick spend logging must remain understandable as different from planned reward redemption.

**New and empty states**

- R13. A user with no daily habits must see a first-step path that explains how adding and completing a habit starts the earn -> unlock -> spend loop.
- R14. A user with habits but no planned rewards must understand that planned rewards are optional and how creating one connects spending back to earned clearance.
- R15. A user with no available spendable amount must see what action or progression path could change that state.

**Consistency and recovery**

- R16. Dashboard and EXP modal must tell the same progression story for XP, rank, clearance, next unlock, missions, and next actions.
- R17. Comeback mode must explain the current reward impact and the recovery path without shame or loss-heavy language.
- R18. Level-up, comeback completion, and reward redemption should reinforce the same causal model instead of introducing separate vocabulary.

**Accessibility and tone**

- R19. The reward explanation must be readable and scannable at the app's supported responsive breakpoints.
- R20. The experience must preserve keyboard-operable controls, visible focus states, sufficient contrast, and reduced-motion compatibility.
- R21. The copy must avoid gambling-like, pressure-heavy, or manipulative framing.

### Actors

- A1. Primary user: the single HabitVault user who completes habits, reviews progression, and decides whether to plan or redeem rewards.
- A2. HabitVault system: the server-authored vault state that supplies XP, rank, clearance, missions, comeback state, reward contracts, receipts, achievements, and next actions.

### Key Flows

- F1. Daily reward comprehension
  - **Trigger:** The user opens Dashboard during a normal day.
  - **Steps:** Dashboard shows current reward state, the primary next reward-relevant action, and the expected consequence of acting.
  - **Outcome:** The user understands what to do next and why that action matters to XP, rank, clearance, or rewards.

- F2. Habit completion feedback
  - **Trigger:** The user completes a scheduled habit.
  - **Steps:** The app updates vault state and explains the XP impact plus any mission, boss habit, clearance, or spendable consequence.
  - **Outcome:** The user can connect the completed habit to reward progress without opening the EXP modal.

- F3. Reward planning
  - **Trigger:** The user has spendable progress or wants to create a planned reward.
  - **Steps:** The reward area explains whether the reward is locked, available, or redeemed and why.
  - **Outcome:** Planned rewards feel earned and traceable rather than arbitrary.

- F4. Redemption receipt
  - **Trigger:** The user redeems a planned reward.
  - **Steps:** The app records the redemption and shows evidence that supported it, including rank or clearance state and recent earned progress.
  - **Outcome:** The user understands the redemption as the spend step of earn -> unlock -> spend.

- F5. Recovery path
  - **Trigger:** The user returns while comeback mode or decay impact is active.
  - **Steps:** Dashboard explains what changed, what recovery action is available, and how completing it affects momentum.
  - **Outcome:** The user sees recovery as part of the same reward system, not as a punishment state.

### Acceptance Examples

- AE1. Given the user opens Dashboard with incomplete scheduled habits, when they scan the main dashboard state, then they can identify the next reward-relevant action and its expected reward consequence.
- AE2. Given the user completes a hard habit, when the vault updates, then Dashboard explains the XP impact and any related mission, boss habit, rank, clearance, or spendable change.
- AE3. Given the user has no habits, when Dashboard renders the empty state, then it explains that adding and completing a habit starts the earn -> unlock -> spend loop.
- AE4. Given the user has a planned reward that is still locked, when they view it, then the UI explains what requirement keeps it locked and what kind of progress can make it available.
- AE5. Given the user redeems a planned reward, when the receipt appears, then it connects the reward to current rank or clearance and earned evidence.
- AE6. Given the user opens the EXP modal after viewing Dashboard, when they compare the progression story, then XP, rank, clearance, next unlock, missions, and next actions do not contradict Dashboard.
- AE7. Given comeback mode is active, when Dashboard explains recovery, then the language identifies the path forward without shaming the user.

### Success Criteria

- The user can describe the reward model as earn -> unlock -> spend after using Dashboard.
- The user can explain why their spendable amount is available or unavailable without reading documentation.
- Dashboard and EXP modal do not disagree about progression state or next actions.
- Habit completion, reward planning, redemption, and comeback feedback use one consistent vocabulary.
- New users can reach their first understandable reward-progress moment without a separate tutorial.

### Scope Boundaries

- No XP, rank, clearance, or reward-fund rule retuning is included in this v1 scope.
- No new reward mechanics beyond the existing reward-level-up plan are included.
- No social comparison, leaderboards, random loot, streak gambling, or public pressure loops are included.
- No redesign of non-dashboard modules is included unless needed to preserve navigation or state consistency.
- No implementation-specific component structure is defined here; that belongs in the next planning pass.

#### Deferred to Follow-Up Work

- Browser-level visual regression screenshots across breakpoints are deferred unless the implementer has an existing local browser QA harness running.
- Backend contract additions for richer explanation copy are deferred unless the current vault response cannot support the accepted UI states.

### Dependencies / Assumptions

- HabitVault progression remains server-authored by the vault API.
- The existing reward-level-up plan remains the authority for the underlying progression system.
- Current Dashboard, RewardContracts, EXP modal, and reward helper surfaces remain the main UX areas affected by this requirements scope.
- The app remains local-first and single-user.

### Outstanding Questions

Deferred to implementation:

- Which exact dashboard copy best fits the final information hierarchy?
- How much explanation should remain visible persistently versus appear only after a state change?
- Which vault next action should win if implementation finds multiple equal-priority actions after applying the planned priority rules?

### Sources / Research

- `README.md`
- `docs/plans/2026-07-10-001-feat-reward-level-up-system-plan.md`
- `frontend/src/views/Dashboard.jsx`
- `frontend/src/components/RewardContracts.jsx`
- `frontend/src/components/Nav.jsx`
- `frontend/src/rewardSystem.js`
- `frontend/src/views/Dashboard.test.jsx`
- `frontend/src/components/Nav.test.jsx`
- `frontend/src/rewardSystem.test.js`
- `frontend/src/styles.css`
- `backend/progression.py`
- `backend/routers/vault.py`

---

## Planning Contract

### Key Technical Decisions

- KTD1. Keep the implementation frontend-first.
  The backend already returns rank, next rank, XP explanation parts, missions, comeback state, reward contracts, receipts, available spend, evidence, and next actions, so the first implementation should use that contract before adding API fields.

- KTD2. Centralize reward-comprehension presentation derivation in `frontend/src/rewardSystem.js`.
  Dashboard, RewardContracts, and the EXP modal all need the same vocabulary and priority logic; duplicating those rules inside components would recreate the current fragmented explanation problem.

- KTD3. Treat Dashboard as the primary teaching surface and EXP as the detail surface.
  Dashboard should show the causal loop, primary next action, and immediate state explanation; the EXP modal should reuse the same model for parity and deeper inspection.

- KTD4. Prioritize next actions by recovery, incomplete daily habits, boss habit, available reward redemption, and planning fallback.
  This order keeps recovery safe, preserves fast habit completion, and avoids letting optional reward redemption outrank the daily loop.

- KTD5. Use existing visual primitives rather than a dashboard redesign.
  The implementation should extend current card, state pill, panel, note, list, and modal patterns in `frontend/src/styles.css`, keeping layout changes bounded to HabitVault surfaces.

### High-Level Technical Design

The plan uses one frontend explanation model derived from the server-authored vault response and then rendered by three UI surfaces.

```mermaid
flowchart TB
  Vault[Vault API response] --> Helper[rewardSystem presentation helpers]
  Helper --> Dashboard[Dashboard teaching surface]
  Helper --> Contracts[Reward contracts and receipts]
  Helper --> Exp[EXP modal parity surface]
  Dashboard --> Tests[Dashboard tests]
  Contracts --> Tests
  Exp --> Tests
```

The user-facing loop is a state presentation, not a new progression calculation.

```mermaid
flowchart TB
  Earn[Earn: habits, missions, boss, comeback] --> Unlock[Unlock: XP, rank, clearance]
  Unlock --> Spend[Spend: quick spend or planned redemption]
  Spend --> Receipt[Receipt: evidence and explanation]
  Receipt --> Next[Next action: continue, recover, redeem, or plan]
```

### Implementation Constraints

- Do not calculate authoritative XP, rank, clearance, or spendable amounts in the UI.
- Do not add new reward mechanics or new backend persistence.
- Keep copy calm and explanatory; avoid pressure, shame, gambling, or urgency framing.
- Keep responsive constraints stable so explanatory text does not overlap or resize fixed-format controls.
- Prefer focused helper functions over large new abstractions.

### Sequencing

- U1 must land before components can share vocabulary and priority decisions.
- U2 should land before U3 and U4 because Dashboard is the primary teaching surface.
- U5 should follow component changes so styles are driven by actual UI needs.

---

## Implementation Units

### U1. Shared Reward Comprehension Helpers

- **Goal:** Add frontend helper output that turns normalized vault state into consistent earn -> unlock -> spend labels, primary action guidance, availability explanations, and receipt evidence summaries.
- **Requirements:** R1, R2, R3, R4, R6, R10, R11, R12, R16, R18, AE4, AE5, AE6.
- **Dependencies:** None.
- **Files:** `frontend/src/rewardSystem.js`, `frontend/src/rewardSystem.test.js`.
- **Approach:** Extend `formatRewardState` or adjacent exported helpers so components can ask for presentation-ready reward comprehension without recalculating progression.
- **Approach:** Derive from existing fields such as `explanation.parts`, `next_actions`, `rank`, `next_rank`, `available`, `reward_contracts`, `receipts`, `comeback`, and `boss_habit`.
- **Approach:** Return stable concepts for the UI: loop labels, primary next action, current-state explanation, spendable explanation, contract lock reason, redemption receipt summary, and EXP parity values.
- **Patterns to follow:** Existing `money`, `contractStatusLabel`, `missionPercent`, `achievementSummary`, and `formatRewardState` helpers stay small and deterministic.
- **Test scenarios:**
  - Covers AE1. Given a vault with an incomplete habit next action, helper output identifies that habit as the primary action and describes the XP consequence.
  - Covers AE3. Given empty habits and a planning fallback next action, helper output explains how adding or scheduling a habit starts the loop.
  - Covers AE4. Given a locked contract because required rank is too high, helper output explains rank as the lock reason without marking it available.
  - Covers AE4. Given a locked contract because cost exceeds available spend, helper output explains spendable amount as the lock reason.
  - Covers AE5. Given a receipt with evidence, helper output summarizes reward name, cost, rank, and earned evidence.
  - Given missing optional vault fields, helper output falls back to non-crashing neutral copy and does not invent progression values.
- **Verification:** Helper tests prove priority, explanation, lock-reason, receipt, and empty-state behavior without component rendering.

### U2. Dashboard Reward Teaching Surface

- **Goal:** Rework the Dashboard reward area so current state, primary next action, and expected consequence are visible before dense reward details.
- **Requirements:** R1, R2, R3, R5, R6, R7, R8, R9, R13, R15, R17, R19, R21, F1, F2, F5, AE1, AE2, AE3, AE7.
- **Dependencies:** U1.
- **Files:** `frontend/src/views/Dashboard.jsx`, `frontend/src/views/Dashboard.test.jsx`, `frontend/src/styles.css`.
- **Approach:** Add a concise loop explanation and primary-action area to Dashboard using the shared helper output.
- **Approach:** Keep the existing habit checklist interaction fast; explanation should sit around the action, not block the check-in path.
- **Approach:** Update habit completion, comeback completion, fund injection, quick spend, contract creation, and contract redemption activity lines to use the same causal vocabulary.
- **Approach:** Make empty daily habits and zero spendable states teach the first useful step instead of only showing a generic empty message.
- **Patterns to follow:** Dashboard already loads vault state through `api.vault`, normalizes with `formatRewardState`, and records micro-log activity through `addActivity`.
- **Test scenarios:**
  - Covers AE1. Given scheduled incomplete habits and a vault next action, Dashboard renders the primary next action and its consequence before lower-priority reward details.
  - Covers AE2. Given a user completes a hard habit, Dashboard calls the existing check-in path and shows a reward explanation that includes XP and causal consequence.
  - Covers AE3. Given no scheduled habits, Dashboard explains that adding and completing a habit starts earn -> unlock -> spend.
  - Covers AE7. Given active comeback state, Dashboard shows recovery as the primary reward-relevant action and avoids failure/shame wording.
  - Given available spend is zero, Dashboard explains what type of action can change that state and keeps the claim/log spend button disabled.
  - Given all scheduled habits are complete, Dashboard shows a planning or reward follow-up action instead of an empty active state.
- **Verification:** Dashboard tests prove the comprehension hierarchy, empty states, comeback state, completion feedback, and disabled spend explanation.

### U3. Reward Contracts and Receipts Explanation

- **Goal:** Make planned reward cards, lock states, redemption states, quick spend distinction, and receipts explain the unlock path.
- **Requirements:** R4, R10, R11, R12, R14, R18, R19, R21, F3, F4, AE4, AE5.
- **Dependencies:** U1.
- **Files:** `frontend/src/components/RewardContracts.jsx`, `frontend/src/views/Dashboard.test.jsx`, `frontend/src/styles.css`.
- **Approach:** Use shared helper output to show why each contract is locked, available, or redeemed.
- **Approach:** Preserve quick spend as a separate low-friction action while framing planned reward redemption as the earned spend path.
- **Approach:** Expand receipt display enough to connect reward, cost, rank or clearance, and earned evidence without turning receipts into a history view.
- **Patterns to follow:** `RewardContracts` already receives vault state and action callbacks from Dashboard, and current contract rows use status-derived button labels.
- **Test scenarios:**
  - Covers AE4. Given a locked contract, the reward area explains the blocking requirement and keeps redemption disabled.
  - Covers AE4. Given an available contract, the reward area marks it as redeemable and explains why it is ready.
  - Covers AE5. Given a redeemed receipt with evidence, the receipt text connects reward, rank, and evidence.
  - Given no planned rewards, the empty state explains planned rewards as optional and connected to earned clearance.
  - Given quick spend remains available, Dashboard still opens the quick spend dialog separately from planned reward redemption.
- **Verification:** Component behavior is covered through Dashboard integration tests because RewardContracts is rendered and driven through Dashboard callbacks.

### U4. EXP Modal Parity

- **Goal:** Update the EXP modal so it repeats the same reward story as Dashboard while retaining deeper progression detail.
- **Requirements:** R4, R16, R18, R19, R20, R21, AE6.
- **Dependencies:** U1.
- **Files:** `frontend/src/components/Nav.jsx`, `frontend/src/components/Nav.test.jsx`, `frontend/src/styles.css`.
- **Approach:** Reuse shared reward-comprehension helper output inside the EXP modal.
- **Approach:** Keep rank, XP progress, next unlock, missions, next actions, and rules visible, but align labels and explanatory copy with Dashboard.
- **Approach:** Ensure level-up, comeback, mission, boss, and reward terms do not diverge between the modal and Dashboard.
- **Patterns to follow:** `ExpSystemModal` already fetches `api.vault`, combines scheduled/completed habits, and renders normalized `formatRewardState` output.
- **Test scenarios:**
  - Covers AE6. Given the same vault state used by Dashboard, the EXP modal shows matching XP, rank, clearance, next unlock, missions, and next action vocabulary.
  - Given no next actions except fallback planning, the modal uses the same planning language as Dashboard.
  - Given active comeback state, the modal shows recovery language consistent with Dashboard.
  - Given a level-up occurs, existing ceremony behavior remains dismissible and does not replace the modal's progression explanation.
- **Verification:** Nav tests prove modal parity and protect existing level-up ceremony behavior.

### U5. Responsive and Accessibility Polish

- **Goal:** Ensure the added reward-comprehension UI remains readable, keyboard-operable, and visually stable across supported breakpoints.
- **Requirements:** R7, R8, R19, R20, R21.
- **Dependencies:** U2, U3, U4.
- **Files:** `frontend/src/styles.css`, `frontend/src/views/Dashboard.test.jsx`, `frontend/src/components/Nav.test.jsx`.
- **Approach:** Extend the existing dark HabitVault style system with bounded card, state pill, note, list, and modal styles.
- **Approach:** Keep card radii at the app's existing 8px rhythm, use current color tokens, and avoid introducing a new palette.
- **Approach:** Add stable dimensions and wrapping rules for explanation text, state chips, contract rows, and modal grids so text does not overlap on mobile.
- **Patterns to follow:** Existing `.vault-*`, `.reward-*`, `.exp-*`, responsive breakpoints at 1380px, 860px, and 480px, and reduced-motion handling already present in `frontend/src/styles.css`.
- **Test scenarios:**
  - Given Dashboard renders the new explanatory elements, text is exposed as accessible text rather than image-only or decoration.
  - Given interactive controls are unchanged, tests can still find action buttons, contract controls, and modal controls by role or label.
  - Test expectation: no unit assertion for visual breakpoints; final verification covers responsive layout through build and manual/browser smoke.
- **Verification:** Component tests keep accessible labels discoverable, and final smoke verifies no obvious overlap at desktop and mobile widths.

---

## Verification Contract

| Gate | Command | Proves |
|---|---|---|
| Frontend unit tests | `npm --prefix frontend run test` | Reward helpers, Dashboard behavior, RewardContracts integration through Dashboard, EXP modal parity, and existing frontend tests pass. |
| Frontend production build | `npm --prefix frontend run build` | The Vite/React bundle compiles after UI and style changes. |
| Backend regression check | `cd backend && pytest` | Optional unless backend files are changed; required if implementation adds or changes vault API behavior. |

Manual/browser smoke is required after tests: inspect Dashboard and EXP modal with populated vault data, no habits, zero spendable amount, active comeback, locked reward, available reward, and redeemed receipt states.
At minimum, inspect desktop and narrow mobile widths for text overlap and preserved keyboard/focus behavior.

---

## Definition of Done

- U1 through U5 are implemented in dependency order or with an equivalent dependency-safe sequence.
- Product Contract requirements R1 through R21 are satisfied or explicitly returned to planning with a blocker.
- Acceptance examples AE1 through AE7 are covered by helper, component, integration, or smoke verification.
- Dashboard and EXP modal use consistent earn -> unlock -> spend vocabulary.
- The UI does not calculate authoritative XP, rank, clearance, or spendable values outside the server-authored vault response.
- All required verification gates pass.
- Added explanatory UI is responsive, keyboard-accessible, and avoids manipulative or shame-heavy copy.
- No abandoned experimental UI, dead helper paths, or unused styles remain in the diff.
