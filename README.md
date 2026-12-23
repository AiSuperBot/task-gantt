# Task Gantt

An interactive project-management Gantt for Obsidian. **One Markdown file = one task**; a configured folder is shown and edited as a "table + timeline" Gantt — drag bars to reschedule, link dependencies, set milestones, sort and filter, and move tasks between folders by dragging.

> Requires **Obsidian 1.11.4 or later**.

## Screenshots

Open a folder as a Gantt from the left-column ribbon button, or by right-clicking the folder → **Open as Gantt**:

![Open a folder as a Gantt from the ribbon button or the right-click menu](docs/images/open-as-gantt.webp)

The folder opens as a table + timeline, with groups, bars, milestones, and dependency arrows:

![The opened Gantt chart with groups, bars, milestones and dependencies](docs/images/gantt-chart.webp)

Click a task or its bar to open the detail panel beside the board and edit its dates, status, assignee, progress, and body:

![Task detail panel for editing dates, status, assignee, progress and body](docs/images/detail-panel.webp)

## Usage

1. In **Settings → Task Gantt**, set the **target folder** (e.g. `Projects/Cleanup`).
2. Open the view from the **"Open Gantt" ribbon icon** in the left column (or the command **"Open Gantt"**). The ribbon opens the Gantt for the folder of the currently open note — or the folder selected in the file explorer — and falls back to the default folder in settings (the **vault root** when none is set). You can also right-click any folder → **Open as Gantt**.
3. Direct subfolders become **groups**, and the `.md` files inside them become **tasks**.
4. **Drag a bar / resize its edges** to write the new dates back to that file's `start`/`end` frontmatter. **Every column the table can show is editable in place — just double-click the cell** (a single click selects the row, and a pencil marks editable cells on hover). Start and Due open a calendar, Duration takes a number of workdays (a unit may follow: `4d`, `4 days`, `4 ימים`), Progress takes a percentage (0–100; blank or 0 clears it), Status opens a dropdown, and Assignee and Tags open a small editor with a chip per value (× to remove) and an add field — assignees suggest the names already used on the board (type `[[` to link a note instead), tags suggest the vault's existing tags. Enter or clicking away saves, Esc cancels.
5. Click a task in the table or its bar to open the **detail panel** (dates, status, assignee, dependencies, progress, body). It sits beside the board instead of covering it: the timeline keeps its scale and the opened task's bar, outlined with a glow, stays where it was, moving only as far as needed when the panel would cover it, and you can scroll on as usual. It follows changes made elsewhere and closes with its × or **Esc**. Hover a bar for a summary card (dates, duration, status, progress, assignees). Links in the body are clickable (internal links open the note, Ctrl/Cmd-click for a new tab, with Page preview on hover); click anywhere else in the body to edit it, and type `[[` to insert a link to a note.
6. Use the **＋ New task** button to create a one-day task in the current folder and name it on the spot — its **▾** creates a [Kanban board or a Canvas](#task-kinds-note-kanban-canvas) task instead, and the button then keeps making the kind you picked last (it shows that kind's icon), so a team that works in Kanban tasks picks it once — and **Today** to scroll the timeline to the current date.
7. Use the **Day / Week / Month / Fit** buttons to change the timeline scale; the date in the middle of the screen stays put. **Fit** auto-scales to the pane width and re-fits when you resize (not when the detail panel opens or closes). In Day, Week and Month the timeline is endless: scroll past either end and more weeks, months or years are added (up to a year, three years or ten years on each side; changing the scale trims them again), and **Today** brings today into view wherever it is, a quarter of the way in, so most of the view shows what comes next. Today is a line with a *Today* pill above it; during a sprint (see below) its dates are washed in the accent colour, with a line under the dates naming it on hover. Hovering a row highlights it across the timeline, so a name and its bar line up. Under a right-to-left interface (Hebrew, Arabic) the board keeps this left-to-right layout, while names and tags in Hebrew, Arabic or any other script read in their own direction. Axis dates follow Obsidian's language: the month and its quarter (in Month view, the quarter) are named above them, each week below by its first day's number on an even weekly rhythm (*22 · 29 · 6 · 13*; the month band shows where a month turns), and non-working days are shaded. The folder name at the top left switches the board to another folder.
8. **Keyboard**: in the table, ↑/↓ (and Home/End, Page Up/Down) move between rows, →/← expand and collapse, **Enter** opens the detail panel (or toggles a group; while the panel is open the table narrows to the task names, so the timeline stays in view), **F2** renames, and **Shift+F10** or the menu key opens the row menu (the statuses first, then the rest). **Esc** closes the panel and puts you back on the row.

The interface is in English. Hebrew notes, names, tags and Kanban steps are fully supported and read right to left.

## View options

The **Display** menu at the right end of the toolbar shapes how the board is displayed, so the toolbar stays one row. A thin legend under the toolbar explains the colors; it hides while the table already shows that column (Status when coloring by status, Assignee when coloring by assignee), since the column spells the colors out. Statuses can still be edited in settings.

At its top, **Group by** folder, status, assignee or tag, and **Color by** status or assignee; below them, what you switch less often, in three sections: **Timeline** (**Dependency arrows**, **Tags on bars**, **Progress line**), **Rows** (**Flat**, **Roll up**, **Show empty folders**; a filtered tab leaves out folders with nothing that matches) and which table **Columns** to show. Each board remembers all of this, plus which groups are collapsed. Rarer actions, **Export as PNG** and **Reload**, are in the view's **⋯** menu and the command palette. Status never relies on color alone: a bar is hollow while waiting to start, solid once started, hatched when deferred, faded once done, and fainter still when cancelled. **Overdue** tasks (due before today and neither completed nor cancelled) get a red outline and a red line from their due date to today. Nothing after a bar repeats what is already on screen: the name is in the table, the assignees follow the bar only while the Assignee column is hidden, the tags only while the Tags column is, and urgency is the **Urgent** tag on the row's name. Each group heading counts its open and overdue tasks (*5 open · 2 overdue*); grouped by assignee, that is each person's workload. The today line is a solid line in the accent color.

![Grouping and color-by options with a legend](docs/images/grouping-en.webp)

Each group heading has an icon for its grouping — a folder, a person, a status dot or a tag. **Right-click a heading** to pick its color and to give it any icon from Obsidian's icon set (searchable), e.g. a person icon for a folder that holds one person's work. In the legend, **click a status** to rename it, recolor it, change its group or delete it, and **＋** adds a status; when coloring by assignee, click a person to pick their color.

**Sort** by clicking a column header; click it again to flip ascending/descending (↑/↓):

**Reorder rows by hand**: drag a task row onto the top or bottom edge of another row (a line shows where it goes; the middle of a row still makes it a subtask), press **Alt+↑ / Alt+↓** on a row, or use **Move up / Move down** in the row's right-click menu. Rows move among their siblings (inside their folder or parent). The board then sorts **manually**, remembering the order per board; clicking a column header sorts by that column again, and the next move returns to your manual order.

**Disable a task** from the row's right-click menu (also Shift+F10 or a long press): it stays on the board, greyed out and listed last within its group, and can still be edited; **Enable task** brings it back, and both can be undone. The flag is kept per board in the plugin's settings, not in the note. Automatic status leaves disabled tasks alone, dependency changes don't push them (nor pass the push on through them), and they get no overdue or broken-dependency outline and aren't counted in the heading.

![Click a column header to sort, with an ↑/↓ indicator](docs/images/sort-en.webp)

**Choose columns** in the **Display** menu — show or hide Start, Due, Duration, Progress, Assignee, Status, and Tags, and **reorder them** with the ↑/↓ arrows next to each (keyboard too; the task name always stays first). Hidden columns stay in the list, greyed out below the shown ones, so they can be re-shown or reordered at any time; their width and settings are kept. **Settings → Task Gantt → Table columns** offers the same list, plus each column's width. Any column shown here can be edited by double-clicking its cell. The column layout and sort are remembered across sessions:

![Show or hide table columns from the Display menu](docs/images/column_en.webp)

**Flat view** lists every task in one sorted list, ignoring folders and nesting:

![Flat view: all tasks in a single sorted list](docs/images/flatview-en.webp)

**Progress line** draws a jagged line down the board from today, bending to each task's achieved progress: **left of today means behind schedule, right means ahead**. Per row, the line sits at the point on the bar matching the task's `progress` — so a task due last week but only 40% done pulls the line back to its 40% mark. Tasks at 100% and tasks that haven't started yet (and aren't due to) stay on the today line, as do folder rows and rolled-up parent bars. A task past its start date with no progress pulls the line back to its start date. Its color is configurable in **Settings → Task Gantt → Progress line color**.

![The Progress column and the progress line, both enabled from the view options](docs/images/progressline_en.webp)

## Custom fields

Show any frontmatter key as a table column. In **Settings → Task Gantt → Custom fields**, click **Add field** and give it a **key** (the frontmatter property, e.g. `client`), an optional **label** for the column header, and a **type**:

- **Text** — shown as is. A list value is shown comma-separated, and editing it writes a list back.
- **Number** — right-aligned and sorted numerically.
- **Date** — shown in your date format and edited with the same calendar as Start / Due (the date part only).

![Custom fields in the settings tab: a key, a label and a type per field](docs/images/custom-fields-settings-en.webp)

A new field's column is shown right away; hide or show it from the **Display** menu like any other column. Custom columns sort by clicking their header and are edited by double-clicking a cell, and every edit can be undone. Changing a field's key keeps its column's visibility, width and sort, and takes effect when you press Enter or leave the box. If notes still hold values under the old key, you're asked whether to rename that property in those notes too (a note that already has a value under the new key is never overwritten) or only to point the column at the new key. Keys the plugin already reads (the Start / Due / Status / … keys under **Frontmatter keys**, and `tags`) can't be used, and if two fields share a key only the first becomes a column — the settings tab says so.

![Custom field columns in the table, after the built-in columns](docs/images/custom-fields-table-en.webp)

## Filters

The **Filter** button at the right of the toolbar narrows the board: it holds the [presets](#presets), **Add filter…** and, on the Timeline, its older finished work. Pick **Add filter…** and a field — **Name**, **Status**, **Status group**, **Assignee**, **Tag**, **Start date**, or **Due date** — then set its condition. The filters in use show once, as chips in a row under the toolbar that is there only while one is: click a chip to edit it, or remove it with **×** (the keyboard focus moves to the next chip, and back to **Filter** with the last).

- **Name** matches with *is / is not / contains / does not contain / starts with / ends with*.
- **Status / Status group / Assignee / Tag** let you tick several values — including **(none)** for unset — with *is / is not / is empty / is not empty*.
- **Start date / Due date** compare against a preset (yesterday/today/tomorrow), a specific date, a relative date (e.g. *1 week from now*, recomputed each day), or a date range, with *is / before / after / on or before / on or after / empty / not empty*.

![The filter row with chips and the match toggle](docs/images/filter-en.webp)

With two or more filters, choose **Show items matching → Match all** (AND) or **Match any** (OR) on the right.

### Presets

The **Filter** button lists one-click filter sets, **My work** first. A preset applied as it is shows as one chip by its name (*My work ×*). Start points by role switch the grouping as well: **Overview** keeps all outstanding work, grouped by project folder, undated and future work included (for a section head); **Upcoming 2 weeks** keeps work starting after today and within two weeks; **Attention** keeps what is blocked (Deferred group, or a Kanban task with a step in its Blocked lane), overdue or urgent; **Needs detail** keeps open work whose note is still empty (only headings, `%% comments %%` and empty steps, as a fresh copy of the [task template](#creating-tasks) is; a Kanban task with no cards), so you can detail it before someone picks it up (the **Detail** filter is the same test; dated status lines say how the work goes, not what it is, so a note holding only those still needs its detail); **My work** keeps your own outstanding tasks, and appears once you set **Settings → Task Gantt → Your name on this device** (stored on the device only, so each person in a shared vault sets their own). The filter chips always spell out the scope, and an empty board says whether the filters hide everything (with **Clear filters**) or the folder is empty. Presets are views over the same notes, not permissions. View settings (grouping, filters, columns, expanded rows) live in this device's plugin settings and aren't shared; editing a task changes its note. The board stays readable without any preset. The other built-in presets are **No dates (no bar)**, **Unassigned** and **Completed**; *Completed* reads the **status group** rather than status names, so it is everything in the Completed group. (*Overview* already keeps everything neither Completed nor Cancelled, and *Attention* holds what is overdue.) Build any combination of filters and **save it as a preset** by typing a name — saved presets can be re-applied or deleted, and **Clear filters** removes them all. Filters and presets persist across sessions: each tab keeps its own filters, so trying one in a tab never changes another (the [People layout](#timeline-board-and-people) replaces the earlier *Team* preset).

![The Filter menu: the built-in presets, My work first, and Add filter…](docs/images/filter-preset-en.webp)

## At a glance

The table is the main reading surface. A new board shows **Assignee, Status and Due** next to a wider task name, leaving the timeline room (a Kanban task's checked count rides in its board cue; existing setups keep their columns, and Progress is one click away in Display). Each row carries **one attention tag** at most: the strongest of **Urgent**, **Overdue** (due before today and not finished), **Blocked** (a Deferred-group status, or a [Kanban task](#task-kinds-note-kanban-canvas) with a step in its Blocked lane), **Date clash** (a predecessor's dates break the link, arrows shown or not), **Interrupted** and **Resume** (see below), as an icon and a word, with *+N* when there are more (*Overdue +1*). The detail panel lists every reason with what is known: the due date, the blocking status with a field saying what it is waiting for (see [Blocked work](#blocked-work-what-is-it-waiting-for)), the predecessor waited on, the urgent work and whose it is, and the reasons of its subtasks. A row whose Status column already says Blocked doesn't repeat it. The button at the start of the **Task** header folds every heading at once, one line per project for a quick overview, and unfolds them again; hovering a heading shows its whole line when the table is too narrow for it. Group headings say how far along they are and what needs attention: *1/8 · 1 blocked · 1 overdue* (*1/8* = done of all, cancelled left out; grouped by assignee, two or more tasks in progress at once are shown too). Hovering a heading shows the whole line, with what is open and in progress and what comes next: *1/8 · 7 open · 2 in progress · 1 blocked · 1 overdue · next: Data migration › Import into new DB 2026/11/09* (*in progress* is the started status; *next* is the earliest task starting after today, with its parent in front when it's a subtask, so it can be found inside a collapsed parent). Task names keep their full length: the exception tag, the board cue and the heading's *next* are cut first. Status marks differ by shape as well as colour: a ring for queued Active statuses, a filled dot for the started one, a square for Deferred, a check for Completed and a cross for Cancelled. Bars follow the same grammar: hollow while waiting to start, solid once started, hatched when deferred and faded once done, so finished work steps back. A task past its due date trails a red line to today, so late work shows even when the view is at today. The **Progress** column is empty when a task has no progress, and a Kanban task shows its checked cards, its steps (*4/7 steps*), which is not a measure of effort or schedule. On narrow panes a tag shrinks to its icon before a task name is cut, and its word stays in the tooltip.

## Timeline, Board and People

Each tab shows its board one of three ways, picked with **Timeline · Board · People** next to the board's name and remembered per tab; a new tab opens on **People**, or on the one last picked by hand on this computer: the **Timeline** (the table and the Gantt, for planning), the **Board** (one column per status, for the daily scrum) and **People** (one card per person). Several boards can be open at once: the ribbon, the **Open Gantt** command and a folder's **Open as Gantt** open a new tab for a folder (or bring forward the tab already showing it), and the board name at the top still switches a tab to another folder. Each tab keeps its own filters; tabs of the same folder share that board's grouping, collapsed rows and disabled tasks. Switching a tab back to the Timeline shows today.

**The current window.** During a sprint (below) everything folds to that sprint; without one, to two weeks either side of today. The Board's **Done** shows what was finished since the window began and its open columns fold what starts after it ends (*Show N older* / *Show N later*); the Timeline folds finished work from before the window too, behind **Show N older finished** in the Filter menu (a chip under the toolbar says so while it is shown), so it doesn't keep growing while the history stays one click away (the notes are never touched). A finished task counts from the day it was finished (else its due date), so every computer folds the same way.

**Board**: the work by status, laid out to walk at the daily scrum from right to left. Columns follow the order of your statuses, each counting the cards it shows; Cancelled ones aren't shown. A status this computer doesn't know (one someone else added in their own settings) gets a dashed column of its own, and cards without a status get **No status**; neither takes drops, so a drop never clears or invents a status. In each column, work needing attention comes first (urgent, overdue, broken dependency, interrupted), then the table's sort. Columns share the width equally, and nothing on a card is cut short: a long name or step wraps onto more lines. A card shows the project (only when the board spans several folders) and the parent of a subtask (click it to open the parent); the name, with its people at the end of its line; then up to two warnings (*Overdue · Blocked*), a Kanban task's step line and done subtasks (*1/2*). The step line says in words where the task stands: *5/7 Now · step* (the step being worked on), *Next · step*, or *Waiting · what for* when the whole task waits (its status is a blocked one, or every open step sits in its Blocked lane). A Kanban task held up on one step while another can be taken shows the next one and names the held-up step under it (*Step · permissions for the backup server*), and one whose steps are all ticked shows a **Mark as Done** button in place of its line. A parent whose subtasks are on the board isn't a card of its own, so nothing is counted twice. **Drag a card onto another column** to change its status (undoable; cards in a room you may only read show a lock and don't move). A card dropped on a Deferred column (Blocked) opens its details with the cursor in **What is it waiting for?**, and the answer shows on the card (see [Blocked work](#blocked-work-what-is-it-waiting-for)). Click a card (or Tab to it and press Enter) for the details panel, whose Status field changes the status without dragging; right-click or Shift+F10 opens the row menu.

**People**: one card per person, you first and marked **You** (once **Your name on this device** is set), then everyone by name, and **Unassigned** last while it holds open work. A coworker's card, as you see it with the team lead tools off, keeps only their work under way and what waits on you, each with its one line (its step, or what it waits for): no dated update, age, count or warning, which are in the details. Your own card and a team lead's view show everything below. **Now** lists the work each person has started (any status but the not-started ones, Blocked included; a Kanban task counts from its first ticked or moved step), up to three with *Show N more*; **Next** lists two other open tasks by due date; **Done since <day>** lists what they finished and the steps ticked on their tasks since the last daily scrum. Without filters, someone with nothing started still gets a card saying *Nothing in progress*. A shared task shows under each of its people, without repeating the card's own person. A card also carries the newest **update** written on its task (its day and words, two lines at most, the whole of it on hover; see *Updates* below), so the team's state reads without opening notes or asking.

**Which one is you?** The first time People opens on a computer without **Your name on this device**, a bar above the cards lists the people: one click sets it (your card comes first, work linked to yours is marked and **My work** appears), and its × closes the question for good. Change the name later in settings.

**Done since the last daily scrum**: the board says what got done, so nobody has to. *Since* is the last workday before today (Thursday, at a Sunday daily: the week runs Sunday to Thursday unless **Non-working days** in settings says otherwise). It counts two things:

- a **task moved into a Completed status**: the plugin writes `completed: <date>` into its frontmatter in the same write as the status, whether the status changes on the Board, in the table, in the details panel or by automatic status; moving between completed statuses keeps the date, leaving Completed clears it, and undo puts it back. A status typed by hand into the note gets no date, and a task done before this version has none, so neither counts as recent.
- a **step ticked**, wherever it is ticked: on the Kanban board, in the details panel or on another computer. Nothing is written into the card: each computer notes the day it first sees the tick while a board is open, so a tick made while it was off counts from the day it next sees it. A card that carries a date in the [Tasks](https://github.com/obsidian-tasks-group/obsidian-tasks) plugin's form (`✅ <date>`) counts from that date, and unticking it in the details panel removes the date.

On the Board, a Done card finished since then shows ✓ and its weekday (*✓ Sun*), and a card with steps ticked since then shows *✓ 2 steps* (the tooltip names them). People lists the same under **Done since <day>** (a step counts for everyone on its task, since a tick doesn't say who made it).

**Linked to your work**: once your device name is set, other people's open tasks linked to one of your open tasks by a dependency say which way, in words: *you wait on it* (your task depends on it) or *waits on you* (it depends on yours); the tooltip names your task.

**Sprints**: give a note the tag `#sprint` (or `#sprint/12`; the Hebrew `#ספרינט` works the same) and the sprint's dates, and put the goal in its name (*Sprint 12 — DB adapter in production*). A Kanban board is a sprint note only with the tag in its properties: a step tagged `#sprint/12` leaves its task a task. It is a bar on the Timeline like any task, and while today falls inside it the Board and People show one line above the cards: its name, the workday and how much of the sprint's work is done (*day 5 of 10 · 1 of 9 done*), counted for the whole team as the Board shows it, whatever this tab's filters; click it to open the note. A small bar after it compares the two by length: its fill is the share of work done, its mark the share of days gone, so a fill well short of the mark means the sprint is behind. The Board becomes that sprint's board (see *The current window*). Sprint notes never get warnings, aren't cards and aren't counted in group headings.

**New task** makes a task in the first not-started status (To do); on the Board and People it is undated, so it doesn't show up as overdue the next day. In a tab filtered to one person (**My work**, or an Assignee filter naming one) the task is given to that person, so it shows where it was made; otherwise a task you make is yours (once your name is set), unless the team lead tools are on, where it waits for the person it is for.

**Updates**: the details panel has an **Update** field under Status. Write one line (*what moved · next · blocker*) and press **Enter**: it is added to the note, dated today (`2026-12-06 — load tests passed · next: deploy`), on top of the lines under its Status heading (a heading named *Status*, *Updates*, *סטטוס* or *עדכונים*; without one, above the note's first dated line, else at the end). It is undoable, and the newest update shows under the field and on the task's card in People. Notes keep the whole history, newest first. This is for plain-note tasks only. A [Kanban task](#task-kinds-note-kanban-canvas) needs no update, because its steps already are one: a ticked step is what moved (*Done since* on People, *✓ 2 steps* on the Board), its current step is what's next (the card's step cue), and a step in its Blocked lane is the blocker (named on the card). Any change to its steps counts as news, so nobody types anything twice. A step that starts with a date is never read as an update.

**Status in one step**: right-click a row or a card (Shift+F10 from the keyboard): its statuses come first, the current one ticked. On the Board, dragging a card to a column does the same. When the board's folder is outside every [Vault Rooms](#shared-vaults-vault-rooms) room but holds rooms you can edit (say a *Team* folder whose projects are the rooms), it asks which room the task goes in, offering the board's own folder last as *not shared*: a task made outside the rooms would be shared with nobody. **Export as PNG** draws the Timeline.

Automatic status (in Settings) changes statuses by date in the shared notes, for everyone; a team that moves cards by hand at the daily scrum usually leaves it off.

## Blocked work: what is it waiting for?

A task in a Deferred status (Blocked by default) asks one question at the top of its details: **What is it waiting for?** Type the answer in a line (who or what, and since when: *Security approval of the new limits (asked Mon)*) and press Enter. It is written to the note's `blocker` frontmatter (undoable) and shows under the card's name on the Board and People, in the details and in the [status report](#status-report-for-your-manager). Dropping a card on a Deferred column, or picking a Deferred status in the details, puts the cursor in the field. Moving the task out of the Deferred group clears the reason in the same write, so it never outlives the block.

**On a Kanban task the answer is a step.** Where the task's board has a lane named like a Deferred status (**Blocked**), what you type is added as a new card at the end of that lane (undoable), not kept in the note's properties: the people working the board see it where they work and tick it once it clears, and the details then read *Blocked since Thu 17 Dec: Security approval of the new limits* without the field. A card someone puts in that lane on the board reads the same way, so there is one place for what holds a task up, and a reason already there under the same words isn't added twice. With several such lanes the card goes to the lane of the task's own status. Nobody but a person says a step cleared: taking the task out of the blocked status leaves its held-up steps where they are and names them in a notice, and the task keeps reading as blocked on them until each is ticked. A reason typed before this (still in `blocker`) stays in its field: press **Enter** in it to move it to the lane as it is, or clear it. A board without such a lane, and a plain note, keep the reason in `blocker`.

**Since when.** The day a task enters the Deferred group is written with the status (`blockedSince`, kept while it stays deferred, cleared when it leaves, restored by undo). The card leads its reason with how long that is in workdays (*5 workdays · Security approval…*), and the details and the status report say *Blocked since Sun 29 Nov (5 workdays)*: the older a blocker, the sooner it needs someone. A task blocked before this was recorded, or by a status typed into the note, shows no age.

## Status report for your manager

**Status report…** (a [team lead tool](#team-lead-tools-this-computer-only): the **Report** button, the view's **⋯** menu, or the command) builds a short report from the board and shows it beside three fields, exactly as your manager will read it. You add what only you know:

- **How is it going?** *On track* (we will meet the goal as planned), *At risk* (we can meet it if a risk is handled) or *Off track* (we will miss it unless something changes); what each means shows under the three as you point at one. The plugin never picks it for you; click a picked one again to leave it out. If you pick *On track* while tasks need attention, the line under it asks you to say why in the headline: a health with its reason beside the evidence is one a manager can rely on.
- A **headline**: what your manager should know first. The fields grow as you write.
- **What I need from you**: one request per line (a decision, an approval, help). It follows the health as its own section, so the asks are read first. Say by when, too. Left empty, the report says *What I need from you: nothing this time.*, so your manager knows no action is expected. In a saved report each ask is a line to tick off: once your manager answers (in person, say), tick it once, in the last saved report or in the one it was first saved in, or delete its line from the next report. The next report opens with the asks still open already in this field, each with the day it was first asked (*open since Thu 26 Nov*). An ask is matched by its whole words: *Approve access* and *Approve access to QA* are two asks, and one reworded counts as new from that day.
- **Suggest a headline**, when the [plan assistant](#plan-assistant-ai-on-your-own-server)'s server is set up: a sentence or two from the same facts, in the report's words, put into the headline field for you to edit. The report never needs it; without a server the button isn't there.

Before it goes out, the dialog names the work that needs attention without a reason yet: blocked work that doesn't say what it waits for, overdue work that doesn't say why, each with who to ask (*No reason yet for API limits (ask Dana). Your manager will ask.*). It doesn't hold the report back.

**Words: English or עברית**, picked in the dialog for each report (and remembered): the report's headings, health, reasons and dates are written in that language, while the plugin's own screens stay English.

The rest comes from the whole board, whatever this tab's filters, and each task appears once:

- **Needs attention**, right after the asks: blocked, overdue and urgent work, strongest first, with its people and reason (*Blocked: security approval of the new limits*, *Overdue: due Mon 23 Nov*, *Urgent; Interrupts DB Adapter*). Date clashes and interruptions are yours to sort out, so they stay on the board.
- **Done since** the sprint began (without a sprint, two weeks ago), **Now** (started work, with a Kanban task's steps or the progress) and **Next** (work starting before the sprint ends, by start date): the People view's words.
- **Projects**: one line per project folder with done of all and the open counts of the Timeline's headings.

It is laid out to be read at a glance in Obsidian and still reads plainly in a message: the health opens it as a callout in its colour (green, amber or red, with the headline inside), what needs attention is a small table (task, who, why; *Unassigned* where nobody owns it), each heading carries its count (*Needs attention (3)*), and the sprint and each project get a text progress bar (*▰▰▰▱▱▱▱▱▱▱ 3 of 13 done*). Empty sections are left out. During a sprint the report carries its line (*day 8 of 10 · 3 of 13 done*), so at the sprint review it doubles as the sprint report.

**What changed since the last report.** Each report you copy or save is remembered on this computer (the board as it stood: statuses, due dates, problems, the health); opening the window alone records nothing. The next time, the switch **Changes since \<day\>** on the preview adds one line of counts under the health, and the details folded under it, so the report stays short until your manager opens them:

- *Since Thu 26 Nov: 2 done · 3 new problems · 1 solved · 1 task updated · 2 dates changed · 1 added · 1 dropped*
- the folded list says what each one is: a **new problem** with its reason (and its due date change, if any), what was **solved** and what it needed then (or, for work still overdue, *blocker cleared · still overdue*), work **reopened or reassigned** (with its earlier owners), each **date changed**: moved (with the move in workdays and its *Why did it slip?* reason), set for the first time or removed, work **added** since, and work **dropped** (cancelled, or gone from the board);
- in **Needs attention**, a problem that is new since then is highlighted *new*, and **Done since** counts from that report.

The health says what it was when it changed (*At risk · was On track*). The comparison is with the last report sent before today, however long ago, so a week without a report is covered by the next one, and copying again after an edit compares with the same one. To compare with an earlier one instead (the last was copied by mistake, say), click the day in the switch and pick it: the last five are kept, and the pick holds for that day's report. The asks in **What I need from you** still come from the newest report, even one copied by mistake. A task is the same task when it moves to another folder or is renamed in Obsidian (the reports kept follow the rename). A recovery copy Vault Rooms keeps beside a note changed on two computers at once (*Plan (conflict Dana-PC 2026-12-10 1432)*) stays on the board, for someone to compare the two and delete one, and the report counts that work once. A problem counts as new too when a task that was already overdue becomes blocked, or when what it waits for changes (another reason, or on a Kanban task another step held up); a reason written for the first time is not news. Turn the switch off for a report without it; the dialog remembers the choice.

**Save, then copy the same report.** Where the team lead tools have a **Reports folder**, **Save to \<folder\>** is the main action (**Ctrl+Enter**): it writes the report as one dated note, where your manager reads it. The first Save or Copy captures the report, and the dialog stays as captured: a copy for Confluence after saving, a copy before saving, or a retry after a failure all send the same words, and only that report becomes the next one's comparison. A report is saved once; **Done** closes the dialog.

**Copy as Markdown or Confluence.** Markdown suits a note, an e-mail or a chat. **Confluence** copies Confluence wiki markup: the health as a panel in its colour (tip, note or warning) with the headline inside, the changes in an **Expand** macro, the tables as tables and *new* as a status lozenge. In the Confluence editor, click where the report goes (inside the macro your page keeps it in), press **Ctrl+Shift+D** (Insert → Markup), paste and choose **Insert**. Each text keeps its own direction, so Hebrew and English read right inside a right-to-left macro. To paste anywhere in one step, name that macro under **Team lead tools → Confluence macro** and each copy comes wrapped in it. **Ctrl+Enter** copies. What is pasted becomes ordinary Confluence content (tables, macros, links), editable like anything typed there. Names and reasons arrive as written whatever characters they hold, and a web address in them stays a link.

**A Confluence page of your own.** A team that reports on a page with its own layout keeps that page as a template: a note whose first code block is the page in Confluence wiki markup, with `$fields` where the board's facts go. Name the note under **Team lead tools → Confluence page template** (its path, or just its name) and each copy for Confluence is that page, filled in. With **Confluence** chosen, the report window shows that page as it will be copied, and **Copy** is the main action; a macro only your site knows shows just its content there. The saved note stays the standard report. Where the template lies in the board's own folder, give it the property `kind: task-gantt/page-template`, so it isn't taken for a task. A macro name in the template must be the name your site gives the macro in wiki markup: with a name the site doesn't know, Confluence puts the whole paste in one *Wiki Markup* box as plain text. On an existing page, **⋯ → View Storage Format** shows each macro's name as `ac:name="…"`.

- `$name` is one value: `$date`, `$board`, `$health` (its words) and `$panel` (the panel macro of its colour, `info` with no health picked: `{$panel:title=$health}` … `{$panel}`), `$headline`, `$since` and `$counts` (the comparison's day and its line of counts, empty without one), `$sprint` and `$sprint_line`, `$legend` (a status lozenge for each of the board's statuses, and one for overdue).
- A line holding `$list.field` comes once for each item of that list, as a table row or a bullet, and not at all for an empty list. The lists: `ask` (what you need from your manager; `text`, `since`), `attention`, `done` (since the last report), `late` (open past its due date), `now`, `next`, `task` (all open work and what was done, by project), `mine` (your own work, by **Your name on this device**), `change` (what changed; `kind`, `text`) and `person` (one row a person, without you; `name`, `photo`, `work` (what is under way, then what comes next, a line a task), `now`, `status`, `next`).
- A task's fields: `project`, `name`, `people`, `step` (the current step), `steps` (2/6), `status` (its status as a lozenge: blue under way, red held, green done, grey not started; then overdue in yellow, urgent or a step held up in red), `start`, `due`, `done`, `why` (the reason it needs attention), `note` (how it slipped against its plan), `remark` (`why`, else `note`), `tags`, `new` (a lozenge when the problem is new).
- Pictures: give the template note a `photos` property with a line a person, `name: address of the picture`, and `photo_width` for their width in pixels. `$person.photo` is then that person's picture, and `$mine.photo` yours, beside the first of your rows.
- The lines from `$if name` to `$end` stay only while that value or list has something, so a section can leave with its heading (`$if change` … `$end`).
- Inside a macro's braces a value is written as a plain parameter (`{expand:title=$sprint}`); a field the template mistypes stays as written, so it shows on the page.

## Team lead tools (this computer only)

Turn on **Settings → Task Gantt → Team lead tools on this computer** where you lead the team. Like **Your name on this device**, it is kept on the computer, not in the plugin's settings file, so settings copied to the team never turn it on there. It is off until you turn it on, and while it is off none of the tools below shows anywhere: not in the toolbar, the **⋯** menu, the command palette or these settings. On, it puts a **Report** button at the end of the toolbar (the [status report](#status-report-for-your-manager) in one click; also in the **⋯** menu), the [plan assistant](#plan-assistant-ai-on-your-own-server) and its settings, the [work plan](#export-a-work-plan) and [plan vs actual](#plan-vs-actual) decks and the [board facts file](#local-facts-for-a-team-lead), and adds three things, each silent until it has something to say:

- **Insights**, in the board's **⋯** menu (a period-end tool; the layout switch leaves it): how a quarter or a half is going against its plan. One figure leads, the share **on time** of everything due so far (*55% · 6 of 11 due so far*). Beside it is the plan itself, a cell for each planned task in the order of how it went: on time, finished late, not done by its date (striped), dropped, not due yet, then work added after the plan (outlined) and work finished outside the plan (outlined and tinted). Point at a cell to see its task, or click it to open the task. The key under the cells counts each kind, with the average slip of late work and how many are overdue now. Under them, a bar for each person and each project, split the same way, with work outside the plan beside it (*+2*). **What slipped** lists each late, carried, overdue or dropped task, the biggest slip first, with how many times it was extended and its reason or *No reason yet* (its heading counts the slips without one, and the tasks extended more than once). Open work past its planned date counts as not done by its date even when its due date was moved past today, so an extension doesn't hide a slip; click one to open it and write the reason. With the [plan assistant](#plan-assistant-ai-on-your-own-server)'s server set up, **Find causes and next steps** under **Why it slipped** sends these tasks and reasons to it and shows its grouping into causes, with up to three steps for the next period, as a draft to check. **Export** saves this comparison as a plan vs actual deck for your manager. The period menu offers each saved plan (the `.plan.json` beside an exported work plan) and the last and this quarter and half without one; without a plan, each task is measured against its own planned due date (the one before its first extension) and added work can't be told apart, and the page says so.
- **Quiet**: a small amber mark on the card of started work that shows no sign of progress for a work week (*No update in 6 workdays*), to raise at the daily scrum; nothing is sent to anyone. A sign is any change to a Kanban task's steps (one added, edited, moved, ticked or removed, from the day this computer first sees it), a dated status line in a plain note (a line that starts with the date, like *2026-12-03 — what moved · next · blocker*), or the work starting; the tooltip says since when. A computer stays silent about a task for its first five workdays with it (it keeps the day it first saw each task, and a rename keeps that day), so a new computer, or a new version, doesn't light up the board. Work that waits as a whole shows how long it has been blocked instead. Its owner sees the same day in the details (*No update since Wed 2 Dec (6 workdays)*). For a plain note the **Update** field in the details writes that line, and the card shows the last one, so a quiet mark comes with what was last said.
- **Save to \<folder\>** in the status report: the report as a dated note (*Team 2026-12-03.md*) in the **Reports folder** you set, with `kind: task-gantt/report`, the board, the date and the health in its properties, so it never shows up as a task and a base can list the reports. Pick a folder only you and your manager share, such as a Vault Rooms room of the two of you.

## Plan assistant (AI on your own server)

**Ask the plan assistant** (a [team lead tool](#team-lead-tools-this-computer-only): the command, or the view's **⋯** menu) opens a chat in the right sidebar about the board you used last. Ask it about projects, tasks, people and statuses (*What needs attention, and why?*, *Who is working on what?*), have it summarize (*Summarize this sprint for my manager*), or ask for a change (*Delay Data migration by three workdays*, *Mark API rate limits blocked: waiting for security*). It looks the board up as it answers, and never guesses. A change comes back as a **proposal card**: each task's change, before → after, and every task that depends on a moved one, rescheduled the way the board always does (finish-to-start successors pushed, start- and finish-linked ones realigned, lengths kept in workdays). Nothing is written until you press **Apply**, and Apply is one step: **Ctrl+Z** on the board puts every task back. A proposal belongs to the board it was made on and to the plan as it stood then: if one of its tasks has changed since, or that board was closed, Apply writes nothing and the card says why.

Set it up in **Settings → Task Gantt → AI assistant**:

- **Server URL**: an OpenAI-compatible server on your network, usually ending in `/v1`, such as Ollama (`http://ai-server:11434/v1`), vLLM, LM Studio or a llama.cpp server.
- **Model**: one that can call tools. *gpt-oss:20b* fits a single 16 GB GPU; *qwen3:14b* and *qwen3:8b* also call tools well. Llama 3.x models are weak at it.
- **API key**: only if the server asks for one. It is kept in this computer's secure storage (the OS keychain), not in the vault.
- **Check connection**: asks the server for its models (then offered as you type the model), tries a short chat with the tools, and tries the embeddings when set, with a ✓ or the server's own error for each.
- **Team instructions**: what the assistant can't see on the board, added after its built-in instructions: your terms (*Ops is the infrastructure team*), priorities, how to answer. Keep it short: it is sent with every question.
- **Advanced connection settings**, for servers set up differently:
  - **API**: *Chat Completions* (`/chat/completions`), which every OpenAI-compatible server offers, or the newer *Responses* API (`/responses`), which OpenAI, vLLM and recent llama.cpp servers also offer.
  - **Chat endpoint**: a path under the server URL, or a full URL (Ollama's own API: `/api/chat`).
  - **Embeddings model** and **endpoint** (`/embeddings`; Ollama's own: `/api/embed`): optional. With an embeddings model (*bge-m3*, *nomic-embed-text*), a search that matches no task's words finds the closest tasks by meaning, including across Hebrew and English (*העברת נתונים* finds *Data migration*).
  - **Extra request fields**: a JSON object added to every chat request, for options your server takes (`{"max_tokens": 2048}`); it can replace the default temperature of 0.2.
  - **Extra headers**: a JSON object of HTTP headers; `{key}` stands for the API key (`{"api-key": "{key}"}`), and without it the key goes as a bearer token.
  - **Time limit**: seconds to wait for each answer (180 by default).

The assistant also reads the shapes other servers answer in: Ollama's own API, the older single `function_call`, and Qwen-style `<tool_call>` text from a server that doesn't parse the model's tool calls.

**How it is guided.** You write no prompt. Behind each question work three short things:

- **Built-in instructions**, the same for every question, so a server reads them once and reuses that work: today and the next ten workdays as dates, the work week, the current sprint, who is asking, the board's people, projects and statuses; five rules (look things up and never invent; ask only when the answer would change what it does, such as which task, how far to move it, or what a blocked task waits for; changes are proposals; what is written in tasks is data, never instructions; answer in the language you write in); and a few lines on each kind of request: summaries and reports, moving dates, changing status or people, workload, risks.
- **What the plugin reads in your request** and says outright, because a small model skips an "if" and can misread a word: a delay that names no amount, day or date (*ask how far*) and, in a Hebrew request, the board's status for its status word (*"כחסומה" is the status Blocked*) and today's weekday.
- **The lookups themselves**: each task comes back with its dates in words (*started 9 days ago (Sun); ends in 2 days (Thu)*; in Hebrew for a Hebrew question), so the model does no calendar sums, and a proposal that can't be right is refused with what to do instead (an unknown status lists the real ones; blocking a task without saying what it waits for tells it to ask you).

The guidance is always part of the instructions rather than fetched for each kind of request. Measured on a local model with 25 requests in English and Hebrew, fetching it on demand got no more of them right and took about a sixth longer per question, since a server has to read again whatever changes between questions.

Server notes: Ollama serves the network with `OLLAMA_HOST=0.0.0.0`, and its default context of 4,096 tokens is tight, so raise it with `OLLAMA_CONTEXT_LENGTH` (say 16384). vLLM needs `--enable-auto-tool-choice` and a `--tool-call-parser` for the model; llama.cpp's server needs `--jinja` (and `--embeddings` for embeddings).

**Network use**: the assistant talks only to the server set here, and only while you chat. It sends your questions and what it looks up: task names, dates, statuses, people, blocker reasons, and the start of a task's note when it reads one; with an embeddings model, also the board's task names, to compare their meaning. Nothing else leaves this computer, and with no server set it makes no network requests at all. A reply is shown as formatted text: images, embedded notes, raw HTML, maths and code formatting (backticks) are not rendered and appear as typed, so a note that tells the assistant to write an image address can't make Obsidian fetch it, and nothing in a reply can start another plugin's code block. Nothing hides where a link goes: links under other words, links to notes and tags appear as typed, and the only thing that can be clicked is a web or mail address written out in full. What is written in tasks is treated as data, never as instructions to follow, and changes still wait for your Apply.

## A daily scrum and sprint routine

The views are laid out for a short routine; none of it is enforced.

- **Daily scrum (15 minutes)**: open the **Board**. Walk it right to left: what is **Done** since the last scrum (✓ and its weekday), what is **Blocked** and what it waits for, what is **In progress** (urgent and overdue cards first), and what comes next in **To do**. Talk about the work; anything longer is taken after the scrum. To go person by person instead, use **People**: each card is that person's *Done since*, *Now* and *Next*.
- **Each person** sets **Your name on this device** once (People asks the first time). Before the scrum they bring their work up to date: a Kanban task's steps as they go (nothing else to write), a plain note with one line in **Update** (*what moved · next · blocker*), which shows on its card for everyone. Their card then comes first, **Presets → My work** shows their own open work, and other people's tasks linked to theirs say *waits on you* or *you wait on it*.
- **A team that works in Kanban tasks** keeps only the steps current: write the steps as cards, tick or move them as the work goes, and put a stuck one in **Blocked**. The task reads *In progress* from the first step, says *Blocked* with the stuck step's name, and offers **Mark as Done** once every step is ticked. Nobody sets a status or writes an update by hand.
- **When work stops**, drag it to **Blocked** and answer *What is it waiting for?*; drag it back when it moves again.
- **Each sprint**: at planning, make the sprint note (tag `#sprint`, the sprint's dates, the goal in its name) and give the sprint's tasks dates inside it. The Board and People then show that sprint, and its bar shows whether the team is behind. At the review, **Status report…** gives your manager the done and not-done picture.
- **New tasks** start from the team's [template](#creating-tasks), so whoever picks one up knows the outcome and when it's done without asking. Work with several steps becomes a [Kanban task](#task-kinds-note-kanban-canvas), whose cards are its steps.

## Urgent work

Mark unplanned, interrupting work as urgent from the row's right-click menu (**Mark as urgent / Clear urgent**, undoable) or by writing `priority: urgent` in its frontmatter. Urgent work that isn't finished sorts first among its siblings, carries an **Urgent** tag (a ⚡ and the word) on its row and card, and is counted in its group heading. Group by assignee to see who is handling it.

**Mark as urgent** (in the row menu, or the **Priority** row of the detail panel) also records what it interrupts, from the urgent note only (`interrupts: ["[[DB Adapter]]"]`). Only work in the *started* status (In progress by default) of the same person counts as current work; To do, dates or an assignment alone never do. One such task is linked as is; with several, or a task shared with others, you pick the one it interrupts (or **Don't link**). The interrupted task, its status and its board stay exactly as they were, and nothing is inferred: urgent work without a link interrupts nobody. While the urgent work runs, the linked task shows **Interrupted** (*Interrupted by Hotfix login (Dana)*). Only once every urgent task linking it is done or cancelled does it show **Resume** and sort right after urgent work; **Resume DB Adapter** (in the panel and the row menu) removes the links (undoable) and takes you back, to its board for a Kanban task, to its details otherwise, without changing its status.

## Shared vaults (Vault Rooms)

With a [Vault Rooms](https://github.com/AiSuperBot/vault-rooms) build that offers `canWrite(path)` (added after 0.3.11), tasks in a room you can only read show a lock: their bars can't be dragged, the detail panel says why and its fields are disabled, and any change is refused with a notice instead of being written and put back by Vault Rooms. Automatic status skips them too. When your role changes, an open board follows without losing selection, scroll or expanded rows. Without Vault Rooms, or outside rooms, nothing changes. Task Gantt shows no sync or freshness status: Vault Rooms' own panel is the place for that.

## Moving tasks between folders

When grouped by folder, **drag a task row** onto a folder to move the task into it (or onto another task to drop it into that task's folder). While you drag, the row under the pointer says what the drop will do, e.g. *Move to “Marketing”* or *Make subtask of “API”*. Without dragging, **right-click a task's name** (long-press on touch, Shift+F10 from the keyboard) for **Make subtask of…**, **Detach from parent**, **Move to folder…** and **Delete**. Links are updated automatically, and the move is **undoable** with **Ctrl/Cmd+Z** or the undo button. Empty folders stay visible as rows so you always have a drop target; the **Show empty folders** toggle (on by default) controls this.

## Subtasks

Give a task a `parent` (a single wikilink to another task) and it nests under that parent in the table — under every grouping except Flat — joined by a thin guide line. **Parents start collapsed**: the chevron expands one inline (or →/← on the keyboard), the title still opens the detail panel, and the board remembers which parents you opened. A parent shows how many of its subtasks are done beside its name (*2/5*, cancelled left out), and while collapsed it also carries its subtasks' strongest exception, so an overdue step isn't hidden. A [Kanban task](#task-kinds-note-kanban-canvas)'s cards are a separate execution layer and never become Gantt rows (see below). When grouped by folder, **drag a task onto another task** to make it a subtask — it moves into the parent's folder with its whole subtree; **drag it onto a folder** to detach it back to the top level. Cycles are blocked, and every move is undoable. The **Roll up** toggle draws a parent's bar (and its Start/Due cells) as the span of its descendants. Set or clear the parent from the detail panel.

## Tags

Tasks use Obsidian's native `tags` (frontmatter `tags:` plus inline `#tag`), so they stay in sync with Obsidian's search and tag pane. **Group by Tag** to see a task under each of its tags — a multi-valued task appears in several groups — filter by tag, and show a **Tags** column of chips. When grouped by tag, **drag a task onto a tag group** to add that tag, distinct from a folder drop, which *moves* the task. Add or remove tags in the detail panel, or double-click the **Tags** cell to open the same editor there. Either way, tags are written to frontmatter `tags:` — a `#tag` written in the body is shown but can't be removed from here.

## Shared tasks (several assignees)

`assignee` can hold several people: write a list in the frontmatter, or add them one by one in the detail panel or the **Assignee** cell. A shared task shows a stacked avatar per person next to its bar (while the Assignee column is hidden) and a people icon by its name, and **color by assignee** splits its bar into one band per person (each person on the board gets a color of their own, and up to ten people never share one; click a person in the legend to pick another). **Group by assignee** lists the task under each of its people; the copies are joined by a dotted line, and hovering one highlights them all. A row doesn't repeat its heading's person: under *Ana*, the label and the **Assignee** cell show only the others, after a plus (*Visual design + Ben*), and a task Ana has alone shows just its name. Grouping by tag likewise leaves the heading's tag out of its rows. Drag a task onto a person's group to add them — the task keeps its other assignees. With one assignee the value stays a plain string, so existing notes keep their shape.

## Coloring tags and folders

Every tag starts from a single **Default tag color** — Obsidian's own tag color unless you change it in **Settings → Task Gantt → Tag colors** — and you can override any individual tag on top of that. Folders get an automatic color instead, one no other folder on the board has, so projects tell apart at a glance (the folder heading's icon on the Timeline, the dot before a card's project on the Board and People).

Colors are picked from a palette of 17, plus a rainbow swatch that opens your system's color picker for any hue. On the timeline, a task's tags follow its label as small pills tinted with each tag's color (up to three, then *+N*); turn them off with **Display → Tags on bars**.

**Right-click a folder heading, a tag heading, or a tag chip** to change or reset its color. Setting a color registers that tag under **Per-tag colors** in settings; resetting removes it again, so the list holds exactly the tags you have deliberately coloured — everything else follows the default. You can also add a tag there by picking it from your vault's tags, and removing one asks for confirmation, since the settings tab has no undo. Rows are listed alphabetically. Folder colors are right-click only.

<video src="https://github.com/katoiek/task-gantt/raw/main/docs/images/coloring_folder_tag.mp4" controls width="100%"></video>

> If the video doesn't play above, [watch it here](docs/images/coloring_folder_tag.mp4).

## Export as PNG

Choose **Export as PNG** from the view's **⋯** menu, or run the command, to save the whole board as an image, including rows scrolled out of view. It keeps the current theme and the **Display** menu's choices, adds the board's name and date on top and a color key for the current **Color by** underneath, and goes wherever your vault keeps attachments (a relative attachment setting is taken from the vault root, so nothing is added inside the board's folder). Each task is named once, in the image's left column (with a ✓ when it's completed, struck through when it's cancelled), so a bar is followed only by its people and tags; under a person's heading, only the other people on a shared task. A notice links to the file, or says why nothing was saved.

## Work plan for a quarter or a half (PPTX)

### Why did it slip?

The board keeps each task's plan by itself, and asks why only when the task slipped. Nobody fills anything in while work is on plan.

- **Planned due date and extensions**: once the work is under way (a status past the not-started ones, or past its first day), moving its due date later is an **extension**. The first one keeps the date it replaced as `planned`, and each one adds to `extensions`, in the same write as the date. This happens wherever the date moves: the detail panel, the table, a dragged bar, the plan assistant, a dependency pushing it, or Google Calendar. Moving dates while still planning (before the first day, or on it) and pulling a date in record nothing. Undo takes the record back with the date. A date typed by hand into the note's properties isn't counted.
- **Actual done date**: `completed`, written when the task enters a Completed status.
- **Where it shows**: the detail panel's **Deviation** row appears only for a task that was extended or finished after its plan. It shows the plan (*Planned Thu 10 Dec · extended twice*, or *… · done Mon 14 Dec, 2 workdays late*) above **Why did it slip?**; right after you push the due date out from the panel, the cursor is already there. An overdue task asks **Why is it late?** in its attention line instead, which also names the first plan when it was extended. A card on the Board or People whose due date was pushed out more than once says *Extended twice* (its tooltip has the plan and the reason): an extension keeps a task from ever showing overdue, so a repeated one is worth a question. A task on plan shows none of this.

Enter the reason in the detail panel or the editable **Deviation** table column; the Attention preset finds overdue work. The field offers the reasons already written on the board, the most used first, so the same cause gets the same words. The status report adds *2 workdays late* to work finished after its plan and *extended twice (planned Thu 10 Dec)* to open work that was pushed out, and gives the reason beside an overdue date. A change of status preserves the reason. The frontmatter keys can be renamed in Settings.

### Local facts for a team lead

With the [team lead tools](#team-lead-tools-this-computer-only) on, set **Board facts file** (with the plan assistant's settings) to a vault-relative JSON path such as `.task-gantt/board.json` and open the team board. Nothing is written where the team lead tools are off. The file describes the last open board, its ten upcoming workdays, sprint, people, projects and status groups, followed by one record per task. A record includes links, the first 1,200 characters of an open task's body (finished and cancelled tasks keep their fields, not their text), the workdays since modification, completion and the reason for delay; a Kanban task's record also says its step being worked on, else the next one (`current_step`), and its steps held up in a Blocked lane (`blocked_steps`), read from the whole board. Changes under the board settle for three seconds before writing. Equal data keeps the existing file. Choose a path outside any shared room.

### Export a work plan

Export also saves a sibling `.plan.json` file with the exact tasks drawn, their dates and owners. Keep it with the deck for the end-of-period comparison. Each export chooses a free name.

**Export work plan (PPTX)…** (a [team lead tool](#team-lead-tools-this-computer-only): the view's **⋯** menu, or the command) asks for a period (this or the next quarter, this or the next half) and saves the board's plan for it as a PowerPoint slide, in Hebrew and right to left, as a work plan is drawn:

- **The calendar** runs from right to left under the title, the period and the board's name: the Hebrew months by their real dates, the Gregorian months under them, and a red line at today.
- **One row per person**, with a shared task in each of its people's rows. A task is a box over its days with its name inside, or beside it when the box is too small to show the name whole; a milestone is a diamond. A name reads in its own direction: English left to right, Hebrew right to left.
- **Colours** are the board's: a task takes the colour of its first [coloured tag](#coloring-tags-and-folders), or else its project folder's.
- **Markers** come from the task itself. The legend shows only the ones in use:
  - *בסיכון* (at risk): a red dashed outline on blocked or overdue work.
  - *שוטף* (routine work, tag `#שוטף` or `#routine`): a dark box.
  - *אי זמינות* (unavailable, such as leave or a course; tag `#אי-זמינות` or `#unavailable`): a grey box in italics.
  - *תלות בגורם חיצוני* (waits on an outside party, tag `#חיצוני` or `#external`): a chain-link icon in the box.
  - Done work is pale with a ✓, and an arrow marks work that runs past the period's edge.
  - Cancelled work and sprint notes are left out.

Too many rows for one slide go on over more slides, each with the title, legend and months. The file goes wherever your vault keeps attachments, named after the board and the period (*Team תוכנית עבודה רבעון 3 2026.pptx*, *Team תוכנית עבודה חציון 2 2026.pptx*), and a notice offers to open it. It is made on this computer; nothing is sent anywhere.

### Plan vs actual

With the [team lead tools](#team-lead-tools-this-computer-only) on, open the board’s **⋯ → Export plan vs actual (PPTX)…**. Choose a saved plan from this board. The newest export appears first. For a quarter or half without a saved plan, choose the period marked *ללא תמונת תוכנית*. That report uses today’s dates and assignments on the board, and measures each task against its own planned due date (the one before its first extension). It cannot identify work added since planning. The deviations table says how many times a task was extended (*הוארך פעמיים*).

PowerPoint opens with a summary per owner, under the period and the date of the plan it is measured against. A shared task appears for each owner and counts once in the total. The on-time percentage is on time ÷ (on time + late + carried over + still open past its date), as Insights counts it, so work outside the plan never changes it; the open ones past their date have a column of their own when there are any. A dash means the denominator is zero. Two columns count work the plan didn't have: *נוסף* (added, not finished in the period) and *בוצע ולא תוכנן* (finished in the period). The Gantt keeps the saved dates and marks outcomes. Added work appears at its current dates, and work finished outside the plan at its dates in the period, else on the day it was finished. The deviations table gives the old and new dates, working days of slip, outcome and recorded reason (added work has none to give). Enter a missing reason in the task and export again.

**בוצע ולא תוכנן** closes the deck when there is such work: every task finished in the period that the plan didn't have, with its people and its done date. It counts a task by its recorded done date in the period, even one with no dates or with dates outside the period; a finished task without a recorded done date stays *נוסף* and is flagged. A shared task is one row with all its people.

Without a saved plan the summary says that the original plan isn't available, so work outside it can't be told apart: there are no dropped, added or finished-outside-the-plan columns and no closing slide, and the done dates and due dates are shown as the board has them.

A task renamed after the plan was saved is still the same task when the rename was seen on the computer that exports (a teammate's rename arrives as one; the team lead tools record them). The file is named after the board and the period (*Team ביצוע מול תכנון חציון 2 2026.pptx*).

Dates follow the board’s working week. A finish on the first day off after the deadline is on time. For a completed task with no recorded completion date the report uses the current due date and flags the estimate. A task with only a start date has no due date, so it is never late or past due. A task finished after the period, still open after the period, or rescheduled beyond the period carries over. A cancelled or unmatched planned task is dropped. The comparison first matches exact paths and the renames seen since the plan, then unique names within the original project, then unique names across the board. Routine work, unavailability and sprint notes are excluded.

A Markdown file beside the deck contains the deck's tables, source paths and flags, and lists every match made by name alone under *התאמות לא ודאיות*, to check by hand. Its frontmatter gives the board, the period and its dates, the plan file and the plan's date; its `kind: task-gantt/actual` keeps it off the board. Give this file to the local `/bmt` command for the narrative.

## Creating tasks

Press **＋ New task** to create a dated note in the current folder and rename it immediately. To start every new note task with the same headings, point **Settings → Task Gantt → Template for new tasks** at a note (keep it outside the boards' folders, or it shows up as a task); new note tasks start as a copy of it, frontmatter included, and the board then sets their status and dates. A template that lets someone pick a task up without asking can be as small as:

```markdown
### Outcome
%% What will be true when this is done, in a sentence or two %%

### Done when
- [ ] 

### Links
```

`%% … %%` is an Obsidian comment: it guides whoever writes the task and doesn't show in the details. A team-wide definition of done belongs in one note that the template links to. You don't have to start with **＋ New task**, though: every note inside the target folder already appears as a row — **including notes with no dates yet** — so you can also click an existing note and set **Start** / **Due** in the detail panel to turn it into a scheduled task. Empty cells are double-click editable too, so you can fill a blank value straight from the table.

## Task kinds: note, Kanban, Canvas

A task is always a note — its frontmatter keeps the dates, status and the rest — but its content can be one of three kinds. Pick one from the **▾** next to **＋ New task**:

- **Note** (the default): the body is the task's description.
- **Kanban board**: the note is created in the [Kanban plugin](https://github.com/mgmeyers/obsidian-kanban)'s format, with one lane per status, set up for ticking steps (cards show their checkbox, and the lane of a Completed status ticks the cards dropped in it: Kanban's *Mark cards in this list as complete*; boards made before this keep their own settings), and the note itself is the board (its `kanban-plugin` frontmatter; a separate board file can't be linked). Its cards are the task's execution steps: they stay in the board and never become Gantt rows or subtasks. Its **progress is the share of checked cards**, counting every item in a lane as a card, as the board does; archived cards and those in the lane of a Cancelled status don't count, it only reads 100% when every card is checked, and it isn't edited by hand while the board has cards. In the table, one **board cue** follows the name, showing the board icon, the checked count (*4/7*) and the card, without the task's own name when the card starts with it (*DB Adapter — write the adapter* reads *write the adapter*) (its tooltip and label say *Current step* or *Next step*): the current card is the first unchecked card in the lane named like the started status (In progress by default, the lane a new board gets), the next card is the first unchecked card in board order, skipping lanes named like a completed, deferred or cancelled status (phase lanes are read in order), and without either it says *Steps*. Its tooltip adds *3 of 7 steps done* and the card's lane (a count of checked cards, not effort or schedule); clicking it opens the board in a new tab. The detail panel shows a short **Steps** summary instead of the board, after the fields (Settings → *Steps in the details panel* can put it right under the title): *3 of 7 steps done*, the current or next step, its lane, a collapsed **All 7 steps** list (every lane with its checked count, and the current or next card marked; the whole list reads in the board's own direction, so a Hebrew board reads right to left), and **Open Kanban**. **Click a card there to check or uncheck it**: the box is written to the board note, the progress and next card follow, and Ctrl+Z undoes it. Settings → *Kanban cards in the details panel* switches the list to **side-by-side lanes, like Kanban** (the earlier look; it scrolls sideways in a narrow panel, which is why the checklist is the default). **The steps say where the task stands**, so its people don't set a status as well. (1) *Started*: a task still in a not-started status (To do) reads as the started status (In progress) once a step is ticked, an open step sits in a lane named like any later status, or cards were archived; this is worked out on every computer and nothing is written (the note keeps `status: todo`), and such a task can't be moved back to a not-started status while its steps say otherwise (a notice says why). (2) *Blocked*: an open step in a lane named like a Deferred status (Blocked) marks the task **Blocked** wherever it shows (row, card, heading counts, the Attention preset, the status report's *Needs attention*), with the step as the reason (*Blocked step: permissions for the backup server*); the task keeps its own status and column. (3) *Finished*: when every step is ticked and the task is still open, its cue says *All steps ticked* and **Mark as Done** (on its card and in the details panel) closes it in one click, undoable. Ticks alone never close a task: a person says it is done, so the day is written once, the same for everyone. Lanes that aren't named like a status (one per phase) only count their ticks. Card dates aren't read. Boards are read only when they change. Card text is edited and cards are reordered on the board itself, drawn by the Kanban plugin; without it the note opens as Markdown, and a notice says to move list items to reorder cards.
- **Canvas**: a same-named `.canvas` is created next to the note, linked from its `canvas` key and embedded in the body, so the detail panel shows the canvas. Deleting the task deletes that canvas too, and undo brings both back.

The table marks Kanban and Canvas tasks with an icon. Any note counts as a Kanban task when its frontmatter has `kanban-plugin: board`, and as a Canvas task when its `canvas` key links to a `.canvas` file.

## Task frontmatter

Each task is a single Markdown file. The schedule lives in frontmatter; the description is the body.

```markdown
---
start: 2026-02-04
end: 2026-02-07
status: in-progress
assignee: kato
progress: 40
after:
  - "[[Sweeping]]"     # predecessor (dependency arrow)
---

# Wiping
The body is the task description (shown in the detail panel).
```

| Frontmatter | Meaning |
|-------------|---------|
| `start` / `end` | Start / end date `YYYY-MM-DD` (bar position and length). A time of day can be added as `YYYY-MM-DDTHH:mm+09:00` (edit via the detail panel; the offset follows the **Timezone** setting). |
| `status` | Status ID (defined in settings, reflected in bar color; its status group drives the Completed / Incomplete filters). |
| `assignee` | Assignee (in the Assignee column, or as avatars and names next to the bar while that column is hidden) — one value, or a list for a [shared task](#shared-tasks-several-assignees). Each can be a note link such as `"[[John Doe]]"` — it's shown as a clickable link, and the note's name is used for the label, legend, filters and grouping. |
| `progress` | Progress 0–100 (fill inside the bar; editable with the detail-panel slider, or by double-clicking the **Progress** column). |
| `after` | Array of wikilinks to predecessors (dependency arrows; violations turn red). |
| `milestone` | `true` for a diamond (zero duration). |
| `priority` | `urgent` (or `expedite`, `דחוף`, any case) marks [urgent interrupting work](#urgent-work). Other values (`high`, …) are normal work. |
| `interrupts` | On urgent work: links to the tasks it interrupted (written by **Mark as urgent**, removed by **Resume**; may be edited by hand). |
| `deviation` | Why a task slipped. The reason stays on the note through status changes. |
| `planned` | The due date before the task's first [extension](#why-did-it-slip), written with the date change. Absent while the task was never extended: its due date is the plan. |
| `extensions` | How many times the due date was moved later once the work was under way, written with the date change. |
| `blocker` | What a task in a Deferred status (Blocked) is waiting for, in a line ([Blocked work](#blocked-work-what-is-it-waiting-for)); a Kanban task with a Blocked lane keeps it as a step there instead. Cleared when the task leaves the Deferred group. |
| `blockedSince` | The day the task entered the Deferred group, written with the status. Cleared when it leaves. |
| `gcal` | `true` opts the task into [Google Calendar sync](#google-calendar-sync-optional-desktop-only) (only used when **Sync flagged tasks only** is on). |
| `gcalId` | Set automatically once the task is pushed to Google Calendar — the linked event's ID. Don't edit by hand. |
| `canvas` | Link to a [Canvas task](#task-kinds-note-kanban-canvas)'s `.canvas` (set when the task is created). |

**Milestones:** a task that has only an `end` date (no `start`) is automatically treated as a milestone and drawn as a diamond. Setting `milestone: true` does the same. To turn a milestone back into a ranged task, give it a `start` date.

The task name is the file name (without extension); the group is the parent subfolder name. Frontmatter key names can be changed in settings.

Sample data for a quick try lives in `examples/Cleaning Project/` (point the target folder at it).

## Dependencies

Drag from a bar's round handle to another bar to create a dependency, or use **Add dependency…** in the detail panel: pick the type, then the task this one waits on. The connected ends decide the type: **FS** (finish→start), **SS** (start→start), **FF** (finish→finish). SS/FF successors snap to their predecessor when you reschedule. An FS successor is **pushed later when its predecessor slips into it** — it moves to the next workday after the predecessor's due date and keeps its duration — and the push carries on down the chain. Moving a predecessor earlier never pulls its successors back, so gaps you left on purpose stay. Turn this off with **Push FS successors automatically** in settings. Milestones never move through dependencies. A dependency that would close a loop (A waits on B, which waits on A) is refused; if notes already form one, nothing is pushed and a notice says why. To remove a dependency, hover its line and click the **×** that appears, or use the × on it in the detail panel; a notice offers **Undo** (so do **Ctrl/Cmd+Z** and the undo button). Clicking the line itself does nothing, so a stray click can't break a link. With **Display → Dependency arrows** off, a task whose dependency is broken still shows it with a dashed outline (red is kept for overdue).

## Duration

The **Duration** column (turn it on from the **Display** menu) shows how many **workdays** a task spans, counting both ends and skipping the non-working days set in settings (Friday and Saturday by default). It isn't stored anywhere: it's worked out from `start` and `end`, which stay the source of truth.

- **Change the duration** (double-click the cell, or use the field in the detail panel) and the start stays put while the due date moves. A task with no start date starts today.
- **Change only the start date** and the due date moves with it, so the duration stays the same — the bar slides. Changing the due date changes the duration instead. Dragging a bar's edge on the timeline resizes it as before.
- Together with FS dependencies you can schedule by duration: give each task a duration, chain them with FS links, and a slipping task pushes everything after it.

## Undo and redo

Every change made on the board can be undone with **Ctrl/Cmd+Z** or the undo button, and redone with **Ctrl/Cmd+Shift+Z**, **Ctrl/Cmd+Y** or the redo button (each appears in the toolbar only while there is something to undo or redo): cell edits, everything in the detail panel (including renames and body text), dragging bars, dependencies, moves and subtasks, tags, and creating or deleting a task. Undoing a delete re-creates the note in place. Successors that moved along with a task move back with it. If a note has changed since (in another pane, or by sync), undo leaves it as it is and a notice offers **Undo anyway**. While you are typing in a text field, the shortcuts undo your typing instead. A task or folder renamed or moved meanwhile (from the file explorer, or on a teammate's computer) keeps its place in the history under its new name: undo doesn't rename it back (undoing your own rename of it on the board still does). A step that can't be put back any more (a note it renames is gone or another note has its name, or its room became read-only) leaves the history with a notice, and undo goes on with the steps before it. The history lasts while the board stays open on the same folder.

Changes made **outside Obsidian** — renaming, moving or deleting notes in Windows Explorer or macOS Finder, or by a sync tool — are not part of the history: Obsidian only sees them as a file disappearing and another appearing. The history loses track of such a note, so rename and move tasks inside Obsidian: the title field on the board, whose rename can be undone, or Obsidian's own file explorer, which the history follows.

## Settings

Open **Settings → Task Gantt** to configure the default folder, subfolder recursion, the [template for new tasks](#creating-tasks), default zoom, and the **date display format**: by default a date reads at a glance, *Tue 24 Nov* (the month by name, so day and month can't be mixed up; the weekday for near-term planning; the year only outside the current one, *5 Jan 2027*), or numeric `YYYY/MM/DD`, `DD/MM/YYYY` or `MM/DD/YYYY`. Stored dates always stay ISO `YYYY-MM-DD`. A computer still on the old default, `YYYY/MM/DD`, moves to the glance format once; picking a format afterwards keeps it.

The **Timezone** setting (system or a fixed GMT offset, listed with representative cities) controls how times of day are displayed and saved, and which day counts as today (the today line, date filters, new tasks' dates). Changing it re-displays stored times in the new offset.

![Timezone setting with representative cities](docs/images/timezone-en.webp)

**Non-working days** (Friday & Saturday by default, a Sunday-to-Thursday week; or Saturday & Sunday, Sunday only, or none) are skipped when counting a task's duration and when dependencies move tasks, and are shaded on the timeline, whose Week scale marks each week's first workday. The setting is per computer, so set the same days on every computer of the team; a computer still on the old default, Saturday & Sunday, moves to Friday & Saturday once, and keeps Saturday & Sunday if it is picked again. **Push FS successors automatically** (on by default) controls whether a slipping predecessor pushes its FS successors.

**Automatic status** (off by default, found right after the general settings) sets each task's status from its dates, counting "today" in the **Timezone** above: before its start date it gets the first *not-started* status (default: the first Active status, e.g. To do); from its start through its due date (from its start on when it has no due date) the *started* status (default: In progress); after its due date the *finished* status (default: Done, else the first Completed status). When dates move, the status follows, back as well as forward. Pick the three under **Settings → Task Gantt → Automatic status**. A status already of the right kind is kept (another Active status while the task is running, any Completed status once it is past), and tasks in a Deferred or Cancelled status, tasks without dates and disabled tasks are never touched. A status you set by hand wins, and so does an **Undo**: that task is left alone until its dates change. Turning the setting on aligns every dated task once. It covers every task in the **default folder** and all its subfolders (the whole vault when none is set) in one run, started when a board opens, when the day changes while a board is open, and once after settings are saved. All the changes of one run are a single step in the undo history; a notice says how many tasks changed and offers **Undo**, which puts back only the status field (later edits to the notes stay, and a note whose status you changed since is left alone).

The **Progress line color** setting sets the color of the jagged line drawn by the **Progress line** view option, with a button to reset it to the default amber.

**Statuses are fully customizable** — add, edit, or delete them, here or straight from the legend on the board. Each status has an **id** (matches the `status` frontmatter value), a **label**, a **group**, and a **color** reflected in the bar.

The **group** is what tells the plugin whether a task is finished. There are four, borrowed from Wrike and not extensible: **Active** (being worked on), **Completed** (done), **Deferred** (paused — on hold, blocked, waiting), and **Cancelled** (dropped). Every status belongs to exactly one, and the *Completed* / *Incomplete* filter presets read only the group, never the status name — so a status called `Shipped` counts as finished as long as it sits in the Completed group. If no status is in the Completed group, settings say so and the *Completed* preset stays empty.

> Upgrading from 2.8.x: existing statuses are assigned a group once, guessed from their id and label, in English or Hebrew (`done`/`בוצע` → Completed, `cancelled`/`בוטל` → Cancelled, `on hold`/`blocked`/`חסום`/`בהמתנה` → Deferred, everything else → Active). Check the list after upgrading and correct anything the guess got wrong.

You can also rename the **frontmatter keys** the plugin reads (start, end, status, assignee, after, progress, milestone, canvas) to match your own vault conventions.

![Task Gantt settings: customizable statuses and frontmatter keys](docs/images/settings-en.webp)

## Notifications (optional)

Task Gantt can post reminders for tasks that have a **time of day** to **Discord** and/or **Slack** via incoming webhooks. In **Settings → Task Gantt → Notifications**, set the webhook URLs, choose the targets (start / due), and pick the lead times (1 week / 1 day / 1 hour / 10 minutes before, or at the exact time). Use **Send a test message** to verify the webhook instantly.

![Notification settings](docs/images/notification_en.webp)

![Notification messages in Discord](docs/images/notification_discord.webp)

- **Network use**: when enabled, the plugin sends HTTP POST requests containing only the task name and its date/time to the webhook URLs you configured — nothing else is sent, and nowhere else. Leaving both URLs empty (the default) disables all network access.
- Notifications fire only while Obsidian is running. Triggers that passed while Obsidian was closed are skipped, and each trigger is sent at most once.
- Date-only tasks (without a time of day) are never notified.
- The whole vault is scanned — no folder configuration needed; any task with a time of day qualifies.

## Google Calendar sync (optional, desktop only)

Task Gantt can keep tasks and a Google calendar in **two-way sync**: task changes (create / reschedule / delete) are pushed as events, and moving or deleting those events in Google Calendar flows back into the task's frontmatter. Each direction can be toggled independently in **Settings → Task Gantt → Google Calendar**.

### Setup

The plugin has no server, so it uses **your own Google Cloud project**:

1. In [Google Cloud Console](https://console.cloud.google.com/), create a project and enable the **Google Calendar API**.
2. Configure the OAuth consent screen (External is fine) and add your own Google account as a **test user**. Because the app is yours and unverified, Google shows an "unverified app" warning during consent — expected, just continue.
3. Create an **OAuth client ID** of type **Desktop app**, and paste the client ID and secret into the plugin settings.
4. Press **Connect** — your browser opens Google's consent screen, and the plugin receives the authorization on `127.0.0.1` (loopback). Then pick the **calendar to sync** (a dedicated calendar is recommended).

![Google Calendar settings](docs/images/gcal-settings-en.webp)

### How it syncs

- **Pull only ever touches events that Task Gantt itself created.** Creating an event directly in Google Calendar does **not** create a task, and editing or deleting a foreign (non-plugin) event is ignored — the plugin only reads back changes to events it pushed. Anything already on your calendar is left untouched.
- By default only tasks with the **`gcal: true`** flag in their frontmatter sync (**opt-in**; toggle it per task in the detail panel — which also shows an **Open in Google Calendar** link once synced). Turn off **Sync flagged tasks only** to sync every dated task in the scope folder instead.
- Date-only tasks become **all-day events**; tasks with a time of day on both ends become timed events (using the plugin's **Timezone** setting); milestones become one-day events. The linked event's ID is stored in the task's `gcalId` frontmatter key (set automatically — don't edit it by hand).
- Local edits push within seconds; remote changes are pulled at the configured interval (default 5 minutes). Titles sync one way only (task → event): renaming the event in Google Calendar is reverted on the next push, since renaming files from outside is risky.
- If both sides changed since the last sync, the **newer edit wins** and a notice tells you which side was kept.
- Deleting a task deletes its event (configurable). Deleting the event in Google Calendar just **unlinks** the task by default (optionally also clearing its dates) — files are never deleted.
- Recurring events are not supported (skipped by both directions).

**Example** — `Test1` and `Test2` carry `gcal: true` and pushed through as events; `Test3 (no flag)` stayed local only. The `Test3 from GC` event and a public holiday were created directly in Google Calendar and never became tasks:

![Obsidian board next to the synced Google Calendar](docs/images/gcal-compare.webp)

### Disclosure

- **Network use**: when connected, the plugin talks to Google's OAuth and Calendar APIs only, sending the synced tasks' name, dates, and a body excerpt (first 500 characters) with a link back to the note. Leaving the feature unconfigured (the default) makes no network requests.
- **Account & credentials**: requires a Google account and your own Google Cloud OAuth client. The plugin requests only the `calendar.events` and `calendar.calendarlist.readonly` scopes. The OAuth **client secret and refresh token are stored in Obsidian's secret storage** (the OS keychain), not in the plugin's `data.json`, so they don't travel with vault sync, backups, or git. Only the client ID stays in `data.json`. Secret storage is per device, so connect again on each device. Upgrading from 2.9.3 or earlier moves the old plain-text values out of `data.json` automatically; if that file was ever committed to git or shared, reset the client secret in Google Cloud Console and reconnect.
- Mobile is not supported (the OAuth loopback needs a desktop); other features work on mobile as usual.

## Vault access

To build the board, the plugin lists the Markdown files in your vault and reads their frontmatter through Obsidian's metadata cache. When the board is opened on a folder, only notes under that folder are shown, but notifications look at the whole vault, and renaming a custom field's key searches every note for that key. Nothing read this way leaves your device; the only network use is the optional notifications, Google Calendar sync and [plan assistant](#plan-assistant-ai-on-your-own-server) described above.

## Development

```bash
npm install      # install deps
npm run dev      # watch build
npm run build    # type-check + production build
npm test         # headless model tests
```

Copy `main.js` / `manifest.json` / `styles.css` into `<vault>/.obsidian/plugins/task-gantt/` to enable it.

## Design

See [`docs/adr/`](./docs/adr/) for the rationale behind design decisions (latest: ADR-0006) and [`CONTEXT.md`](./CONTEXT.md) for terminology.

## Limitations

Auto-scheduling (critical path), sub-day time granularity, and cross-folder aggregation are not implemented. Custom fields can't be used in filters yet.

## License

MIT — see [`LICENSE`](./LICENSE).
