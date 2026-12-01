# Team Lead Checklist

A read-only progress tree for the selected space's team lead. The filled segments show accepted work. A dashed segment and spinning ring identify a running step and its assignee.

![Team Lead Checklist](preview.png)

## What you see

A 380 px right panel uses Herdr's theme. A 33 px header names the mod and space. Beneath the task title sit an accepted/total count, a segmented track and the lead's name. Each 27 px group header shows its own count. Connected 25 px rows pair step labels with roles. Long labels truncate to fit and the tree scrolls vertically.

## How it behaves

Click a group to expand or collapse its children with a 190 ms transition. Groups with active, waiting or unconfirmed work open initially. Accepted steps have check marks. Active steps have a spinning ring. Waiting steps have a stationary ring; upcoming steps have a hollow dot. A terminal becoming idle, working, blocked or done does not independently advance task acceptance. Only the lead's snapshot supplies task state.

## Built from

One View mod, with no props or custom layout. It uses gpui-kit primitives, gpui-base flex helpers, bundled vector icons, and Herdr's spaces, theme, appHome and readTextFile functions. The palette entry calls mod.open. A two-second timer reads the local space's lead.txt, checklist.json and, for owner decisions, journal.md from the teamlead-checklist data directory beside mods. The panel runs no programs and makes no network requests.

## Watch out

Match the space ID and lead before displaying any task. Hide the previous space's snapshot immediately on a switch. Missing assignments, missing snapshots and invalid records have distinct messages. Verify an owner question against the last journal entry before showing an outstanding request. Keep data separate from installed mod files so updates preserve checklists.

## Done when

The included example shows two accepted steps out of four. Switching to an unassigned space hides the task. Changing the lead in the snapshot produces an error. Accepting a step in the snapshot updates the tree without a manual action in Herdr. A changed journal tail removes the previous owner question. The native mod check passes and the tree fits in the palette overlay as well as a docked panel.
