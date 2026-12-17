# Obsidian Gantt

A plugin that brings a task-management UI like a project-management tool's to Obsidian. One file = one task, and a folder's contents are shown and edited as a "table + timeline" Gantt.

## Language

**Task**:
One Markdown file. Its frontmatter is the source of truth for the schedule (start, end, status, assignee, predecessor tasks), and its body (Body) is the task description. On the Gantt it is one bar (or a diamond = milestone) and one table row.
_Avoid_: Event, Item, Issue, Note

**Board**:
The whole table + timeline Gantt screen, gathering everything under the configured parent folder. A dedicated view opened from the ribbon icon.
_Avoid_: Plan, Chart, Timeline, View

**Group**:
A subfolder directly under the parent folder. In the table and the timeline it gathers the Tasks inside it under a "group heading row".
_Avoid_: Section, Folder, Category, List

**Body**:
The body of a Task (file): the Markdown content without the frontmatter. Shown in the detail panel.
_Avoid_: Description, Content, Note

**Dependency**:
A predecessor / successor relationship between Tasks. Written as the frontmatter `after` (an array of wikilinks to predecessor Tasks) and drawn as arrows on the timeline. When a predecessor's dates change, SS/FF successors line up with the predecessor, and FS successors are pushed later only when they overlap it (this can be turned off in settings; successors are never pulled back). Either way they keep their Duration. A separate concept from Subtask (parent/child).
_Avoid_: Link, Relation, Blocker, Predecessor

**Duration**:
The length of a Task: the number of **workdays** from its start date to its due date (both ends included; the weekdays set as non-working days are not counted). Not kept in frontmatter; worked out from `start` / `end` each time (the dates are the source of truth). Changing the duration keeps the start date and moves the due date; changing only the start date keeps the duration and moves the due date along with it (as Wrike does). Milestones have no duration.
_Avoid_: Length, Span, Estimate

**Workday**:
A working day: any day other than the weekdays in the "Non-working days" setting (Friday and Saturday by default, a Sunday-to-Thursday week). Duration and the moving of successors through a Dependency are all counted in workdays. Public holidays (specific dates) are not handled yet.
_Avoid_: Business day, Working day

**Subtask**:
A Task that has a parent Task. Written as the frontmatter `parent` (a single wikilink to the parent Task); in the table it is nested directly under its parent Task (sub-subtasks too, to any depth). A child lives in the same Group (folder) as its parent, and dragging and dropping it onto a parent moves it into the parent's folder. A hierarchy axis separate from Dependency (predecessor/successor) and Group (folder).
_Avoid_: Child, Sub-item, Nested task

**Rollup**:
A display that gathers the dates of everything under a parent Task (its descendant Tasks) into one summary bar. Switched by a board-wide toggle (OFF by default), and it applies to parent Tasks' bars only. While it is OFF, a parent Task is drawn with its own dates. The summary bars of Group (folder) rows always roll up and are not affected by this toggle.
_Avoid_: Summary, Aggregate, Parent bar

**Assignee**:
The person responsible for a Task. **Multi-valued**: the frontmatter `assignee` may be a single value or a list (with one person it is written as a single value). A Task with two or more assignees is a **shared task**; grouped by assignee, it appears in each assignee's group (the same additive multiple membership as Tag; a drag and drop onto an assignee group adds that assignee).
_Avoid_: Owner, Member, Person

**Task kind**:
The kind of content a Task holds, one of three: **Note** (the default), **Kanban** (a body in the Kanban plugin's format; frontmatter `kanban-plugin: board`) and **Canvas** (the content is the `.canvas` that the frontmatter `canvas` links to). Whatever its kind, a Task is one note, and that note's frontmatter is the source of truth for the schedule (the `.canvas` itself never becomes a Task).
_Avoid_: Type, Format, Template

**Status**:
The progress state of a Task (e.g. To do / In progress / Done). Defined in settings and reflected in the bar color.
_Avoid_: State, Phase

**Status group**:
The four classes a Status belongs to (Active / Completed / Deferred / Cancelled). **A fixed set of four**, modelled on Wrike, that users can't add to; every Status belongs to exactly one. Whether a task is completed or not is decided by this group alone, never guessed from a Status's id or label. Not kept in frontmatter; looked up from the Status definitions in settings each time.
_Avoid_: Category, Bucket, Phase

**Inline edit**:
Editing a value in place by double-clicking a table cell. **Every column the table can show supports Inline edit** (a new column ships with both its display rendering and its editor). Enter or losing focus saves, Esc cancels, and nothing is written when the value hasn't changed. A single click on an editable cell only selects the row (it doesn't open the detail panel), so the detail panel is opened by clicking the task name cell or the Bar, or by pressing Enter on the row. The task name cell alone can be renamed in place, by double-clicking it while the detail panel is open on that task (while the panel is closed, the first click only opens the panel). Columns are implemented as column definitions in `src/columns.ts`, whose types require a renderer and an editor for every column except name.
_Avoid_: Quick edit, Cell edit, Direct edit

**Custom field**:
Any frontmatter key the user declares in settings (`key` / display label / type text, number or date). It can be shown and sorted as a table column. It runs on the same "column definition" mechanism as the built-in columns (Start, Due, Assignee, Status).
_Avoid_: Property, Attribute, Metadata

**Tag**:
Obsidian's native tags (frontmatter `tags:` + body `#tag`). Multi-valued; used by filters, grouping and the Tags column. Where a Group (folder) is exclusive, one place only, tags are **additive multiple membership** (a drag and drop onto a tag group adds the tag; when grouped, a task appears in several groups). Reading includes body `#tag`s, but tags are added and removed in the frontmatter `tags:`.
_Avoid_: Label, Category, Keyword

**Deviation reason** — the explanation the team records when a task slips; asked only once it has (overdue, extended, or finished after its plan). **Plan snapshot** — the dated tasks saved alongside an exported work plan.

**Extension** — the due date moved later once the work is under way (a status past the not-started ones, or past its first day); moves before that are planning. The first extension keeps the date it replaced as the **planned due date** (`planned`), and each one counts (`extensions`), in the same write as the date. A task's own plan is its planned due date, else its due date: the report and Insights (without a saved plan) measure lateness against it, and a card says *Extended twice* once it moved more than once.

**Outcome** — where a task ended up relative to a plan for a quarter or half: on time, late, carried over, dropped, still open or added during the period. The export uses the board’s workweek to count slips.

**Report snapshot** — what a sent status report saw (each task's status group, due date, problems, finish day, the health, its asks and the note it was saved as), taken once per report however often it is copied, saved or retried, and kept in this computer's local storage per board: the last one sent before today and today's. The next report's **changes** are measured against the last one sent before today: new problems, solved (a blocker cleared while the work stays overdue says so), dates moved, added, dropped and done.

**Ask** — a request in a report's *What I need from you* (a decision, an approval, help). It carries into the next report with the day it was first asked until someone ticks it once, in the note it was first saved in or in the last one. An ask is its whole text: *Approve access* and *Approve access to QA* are two.

**Team lead tools** — the status report (its toolbar button, ⋯ menu entry and command) and saving it to a folder, Insights, the work plan and plan vs actual decks, the plan assistant with its settings, the board facts file and the quiet mark: switched on per computer (local storage), never by a shared settings file, and off until then, so none of them shows. With them off, a coworker's card on People is cut to its one line (see **Step line**).

**Step line** — what a task's card says it stands on, in words: *Now · step*, *Next · step*, or *Waiting · what for* when the whole task waits (a blocked status, or no step left that isn't held up). One step held up while another can be taken shows the next one.

**Held-up step** — an open card in the lane of a Kanban task named like a Deferred status (Blocked). It is what the task waits for: typed on the board or answered in the details (*What is it waiting for?* adds it as a card there), it flags the task Blocked and is named as the reason on its card, in the details and in the report. A plain note, or a board without such a lane, keeps the reason in its `blocker` property instead.

**Page template** — a note whose first code block is a team's own Confluence report page in wiki markup, with `$fields` the report fills (a value, a list's rows, lines kept only while something is there). Named per computer under the team lead tools; the Confluence copy is then that page instead of the standard report.

**Update** (status line) — a line in a task's note that starts with a date: what moved, what is next, what blocks. The details' Update field adds one dated today on top of the note's Status section; the newest shows on the task's card in People and under the field. Plain notes only: a Kanban task's steps are its update (ticked = what moved, the current step = next, a step in Blocked = the blocker), and any change to them is news.

**Steps** — a Kanban task's cards. They say where the task stands, so its people don't set a status as well: it **reads as started** from the first ticked or moved step (worked out on every computer, never written; `noteStatus` keeps what the note holds), a step in a lane named like a Deferred status makes it **Blocked** for attention with the step as the reason (`stuck`), and with every step ticked it is **ready**: one click on Mark as Done closes it (a person closes a task, ticks don't).

**Quiet** — started work that shows no sign of progress (a change to a Kanban task's steps, an update on a plain note, the work starting) for a work week, marked on its own card for the team lead. A computer says nothing about a task in its first five workdays with it (**first seen**, kept per computer and following renames), and work that waits as a whole is never quiet. **Bare** — a task whose note holds nothing but headings, comments, empty steps and updates; the Needs detail preset finds them.
