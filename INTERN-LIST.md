# Intern list — material held back from the resident app

A place to collect the detail that was taken **off** the working app to keep it fast,
but that an intern would need spelled out. The app stays terse because you already
know the steps; the intern version will say them.

Nothing here is dead code. Every key listed is still recorded by the app — only the
display was simplified — so an intern build can switch the fuller set back on without
a migration.

---

## 1. Consult milestones — the full chain

The rounds list shows four (v0.0.317):

> **Handoff · Seen · Staffed · Note**

The app still records all eight. `WF_ITEMS` in `index.html` is unchanged; only
`visibleWorkflowSet()` narrows what a consult card draws, via `CONSULT_WF_SIMPLE`.

| key | full label | shown now | what it means for an intern |
|---|---|---|---|
| `list` | List | — | on the running consult list, so the team knows it exists |
| `handoff` | Handoff | **Handoff** | written into the handoff document |
| `pendnote` | Pend note | — | note started and pended, not yet signed |
| `seen` | Seen | **Seen** | you have laid eyes on and examined the patient |
| `staffedC` | Staffed-Chief | — | run by the chief first |
| `staffedA` | Staffed-Attg | **Staffed** | run by the attending |
| `commplan` | Comm'd Plan | — | plan communicated back to the requesting team |
| `signednote` | Signed note | **Note** | note signed |

**Order matters, and the app enforces it.** `consultWfPrereqMissing()` blocks
Staffed until Handoff and Seen are ticked; `clearConsultWfAfter()` un-ticks
everything downstream if you take an earlier step back — including the note,
since a note is written off a staffed plan.

For the intern build, restore the eight-step chain and keep the original
prerequisites (`staffedC` before `staffedA`, `staffedA` before `commplan`): the
point for a new intern is that staffing is two conversations, not one, and that
the requesting team has to hear the plan.

---

## 2. The day, in full

The resident app shows five marks (`DAY_MARKS`). The reasoning behind each, which
the app does not say:

| time | mark | why |
|---|---|---|
| 8 AM | Plans sent out · NCCU seen in person | ICU patients get eyes before the day runs away; plans go out before anyone asks |
| 9:30 AM | Everyone else seen | the floor, after the ICU |
| 10 AM | Chart check — *if* no consult has come in | optional by design; it never counts as a miss |
| 12–1 PM | Chart check — **protected hour** | in the chair until done. Critical care or Hasbro ER only |
| 4 PM | Updates round · NCCU in person | catch what changed; second in-person ICU pass |

The protected hour is a real rule, not a suggestion — it is why the app has a
protected-block timer at noon (`PACE_SIT_AT`, `protectStart`).

The longer day structure is still in the app under **Day** as the block list
(Pre-signout, ICU signout, Backwash, The Battle, PM signout) with its own
checklists. That came from the intern boot camp and is already intern-facing.

---

## 3. Still to collect

- The sign-out scripts (aSAH · TSSH · post-op crani · severe TBI) — in Reference.
- W&I / NICU logistics how-tos — in Reference under *Logistics how-to*.
- What "in extremis" actually licenses interrupting for.
- Escalation: when to call the chief vs. the attending directly.
