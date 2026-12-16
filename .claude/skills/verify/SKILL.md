---
name: verify
description: How to build, run, and drive Doro to verify changes end-to-end.
---

# Verifying Doro changes

Vite + React SPA, all state in localStorage. No backend needed for core flows
(Todoist import hits `/api/todoist`, absent in dev without vercel).

## Launch

```bash
npm run dev -- --port 5199   # ready in <1s
```

## Drive headlessly

Playwright with the pre-installed browser: `chromium.launch({ executablePath: "/opt/pw-browsers/chromium" })`.

- **Seed state** instead of clicking through modals:
  `page.addInitScript(seed => localStorage.setItem("doroTasks", JSON.stringify(seed)), SEED)`.
  Task shape: `{ id, text, notes: "", subtasks: [], events: [], status, duration, date, order, weekOrder, estimate }`
  with status one of ready | working | active | done and `date` a local
  `YYYY-MM-DD` key (a missing `subtasks` is migrated to `[]`, a missing
  `date` to the load day, a missing `weekOrder` to `order`). Every pause
  recomputes `duration` from `events`, so a seeded duration only survives
  if backed by a matching `start`/`stop` pair.
- **Settings**: the gear button (aria-label "Open settings", right end of
  the top nav, on every page) opens `[data-testid="settings-modal"]`: theme radios
  (`role="radio"`, names Light/Dark/System), feature switches
  `#feature-gold`, `#feature-accomplishable`, `#feature-goals`, and
  `#todoist-mode` / `#workflowy-mode` switches whose inputs (aria-labels
  "Todoist API token", "Todoist label filter", "Workflowy API key",
  "Workflowy parent node") show while the mode is on. Flags persist at
  once to `doroFeatures` (`{ gold, accomplishable, goals }`; seed it to
  skip the modal). Off, gold hides its readout and never stops the timer,
  accomplishable hides the "Time left" bar and row coloring, goals hides
  the goal bars. Accomplishable is off by default (a legacy
  `doroShowAccomplishable` of `"true"` turns it on when `doroFeatures` is
  absent); coloring needs `doroTimeBudget` (ms) > 0 as well. Todoist mode
  (`doroTodoistEnabled`, defaulting to on when `doroTodoistToken` exists)
  shows "Import from Todoist" only with a token; Workflowy mode
  (`doroWorkflowyEnabled` + `doroWorkflowyApiKey` +
  `doroWorkflowyParentInput`) adds a "Workflowy mode … Sync" footer to
  the timer page and syncs on enable/load once configured. The node is
  dated (`doroWorkflowyParentDate`, a local date key, set when the node
  is pasted): on any other day, or with no date stored, nothing syncs on
  load, the footer is replaced by `[data-testid="workflowy-day-prompt"]`
  at the top of today's page (input "Today's Workflowy node", `Sync`
  with `exact: true`, and "Keep yesterday's node" / "Keep the node from
  <day>" / "Keep the saved node"), and new tasks aren't created in
  Workflowy until one of those is used. There's no `/api/workflowy` in
  dev: stub it with `page.route("**/api/workflowy", ...)`, answering by
  the POSTed `op` (`list` by `parentId`, absent for the root; `create`
  returns `{ item_id }`). The modal
  fades out over ~200ms, so wait for it to detach before asserting on
  the page behind it.
- **Backup**: the settings modal's Backup section has "Export data"
  (downloads `doro-backup-YYYY-MM-DD.json`: `{ app: "doro", version,
  exportedAt, data }` with every `doro*` localStorage key except `doroTodoistToken` and
  `doroWorkflowyApiKey`, which are never exported and survive a restore;
  object/array
  values embedded as JSON, the rest as raw strings) and "Restore from
  file" (hidden `[data-testid="backup-file-input"]`, so use
  `setInputFiles`). Restore validates, asks via window.confirm, replaces
  all `doro*` keys, then reloads the page; bad files show an error line.
- **Gold**: rates live in `doroGoldSettings`
  (`{ version: 2, rules: { [hex]: { mode, rate } } }`, rate per minute; an
  unversioned bare map is read as the old per-10-minute format and divided
  by 10). Seed a huge spend rate to hit the out-of-gold stop in seconds.
  The readout is `[data-testid="gold-readout"]`.
- **Days**: the Day page (`#/`, nav label "Day") has "Previous day" /
  "Next day" buttons around `[data-testid="day-title"]`; off today it shows
  "Back to today", hides the countdown (still mounted) and always shows the
  lists. The timer, gold and goals only use today's tasks. To test past
  days, fix the clock with `page.clock.setFixedTime(...)` — `clock.install`
  fakes animation frames and breaks dnd-kit drags.
- **Week**: `#/week`. `[data-testid="week-range"]` with "Previous week" /
  "Next week" / "This week" buttons; days are
  `section[data-testid="week-day"][data-date="YYYY-MM-DD"]` (past ones at
  opacity 0.6), rows `[data-testid="week-task"]` sorted by `weekOrder`,
  with a done checkbox (`Mark "<text>" done`; it relabels on toggle, so
  use `click()`, not `check()`), a ⋮ menu whose "Move to next day" moves
  it, and `[data-testid="week-task-duration"]`. A day's add box (a
  `SlashInput`, label `New task for <day>`) only exists after clicking
  the + under its list (`Add task to <day>`); Escape or blurring it empty
  removes it. `Collapse <day>` /
  `Expand <day>` toggle a day (collapsed: `[data-testid="week-day-count"]`,
  saved to `doroWeekCollapsed`). Drags go day to day (the day section is the droppable,
  id = date key); grab a row by its text, not its left edge (checkbox).
  Moving a task with logged time adds a copy on the target day and keeps
  the original where it was.
- **Projects**: the projects page is `#/projects`; the timer page stays
  mounted (hidden) underneath so the countdown keeps running (same for
  `#/templates`). Seed
  `doroProjects` as `{ projects: [{ id, name, order, collapsed }],
  tasks: [{ id, projectId, text, notes, subtasks?, done, order, points? }] }`.
  A day task pulled from a project carries `projectTaskId`;
  notes/subtasks/done sync both ways through effects in `App`, so wait
  ~700ms before reading either store.
  Rows are `[data-testid="project-task"]`; projects are
  `section[data-testid="project"]` and reorder by dragging their header
  (their sortable id is `project:<id>`, the task list droppable is the
  bare id). Each project header has a ⋮ button (aria-label
  `Actions for project <name>`) opening `[data-testid="project-menu"]`
  with Archive (Unarchive on archived ones) and Delete (window.confirm).
  Archived projects (`archived: true`) show only on `#/archive`, the
  Archive tab; their tasks stay on today's list. The sun button is labelled
  "Add to today" / "Remove from today", progress is
  `[data-testid="project-progress"]`. A project header shows
  `[data-testid="project-today-count"]` (sun + count) only while one of its
  tasks is on today's list; in the timer view a linked day task carries
  `[data-testid="task-project-indicator"]`, a folder icon linking to
  `#/projects`. Uncolored tasks spend gold by
  default, so seed an earning rule for `#9ca3af` before running the timer.
- **Task menu** (`TaskMenu`): every day/week task row and the active
  task have a ⋮ button labelled `Actions for <text>` (use `exact: true`:
  the sortable row's own accessible name contains it too) opening
  `[data-testid="task-menu"]`: color swatches (`Color <name>`), a `Link`
  input, "Add notes" (only while notes are empty; opens and focuses the
  `[data-testid="task-notes"]` box above the subtasks), "Move to next
  day" (week), "Deactivate" (paused active task) and Delete
  (window.confirm). Scope menu buttons to the testid — "Delete" also
  matches subtask × buttons and Delete Completed/All. Day-view rows have
  the same done checkbox as the week; the active task's is
  `Complete "<text>"`.
- **Add rows** (`AddInline`): lists end in a + (`Add task to Working`,
  `Add task to Next`, `Add task to <project>`, `Add subtask`) that turns
  into a `SlashInput` (`New task for Working`/`Next`, `New subtask`, …);
  Enter adds and keeps it open, Escape or blurring it empty closes it.
  The "Ready" list is labelled Next in the UI (status stays `ready`).
- **Subtasks**: `{ id, text, done }[]` on both task kinds, ordered by
  array position. The checklist renders inside a task's expanded area
  (the row's "Show details" button on projects, the ▶ toggle on the timer
  page) and in the active task view, as `[data-testid="subtasks"]` with
  `[data-testid="subtask"]` rows; the "New subtask" input (behind the
  `Add subtask` +) adds on Enter
  and keeps focus, so blur it before using the `a`/`s` shortcuts.
  Checkboxes are labelled `Mark "<text>" done` / `not done`, rows drag
  to reorder in their own nested DndContext (5px activation) — except on
  the projects page, where checklists join the page's DndContext so a
  subtask drags into another expanded task's checklist (lower half of a
  row = after it) or onto a task row (appends, even when folded); a
  folded row shows `[data-testid="subtask-count"]` as `done/total`.
  Prefer `exact: true` on role/label locators and scope them to a row:
  the timer page stays mounted (hidden) under the projects page, so its
  checklist is also in the DOM.
- **Templates**: the templates page is `#/templates`; seed `doroTemplates`
  as `{ templates: [{ id, name, steps: string[] }] }` (array order is the
  display order). Cards are `[data-testid="template"]` with a
  `[data-testid="template-steps"]` textarea (aria-label
  `Subtasks for <name>`, one step per line) and
  `[data-testid="template-step-count"]`; the header drags to reorder and
  double-clicks to rename (`Template name` input, use `exact: true` — the
  "New template name" box also matches). Every add-task / add-subtask
  `Input` is a `SlashInput` (`role="combobox"`, placeholder ends in
  "(/ for a template)"): typing `/` opens `[data-testid="slash-menu"]`
  with `role="option"` rows; ArrowUp/Down move, Enter/Tab/click pick,
  Escape closes just the menu. Picking fires no change event, so after
  an Escape retype the slash (`fill("")` then `pressSequentially("/")`)
  to reopen it. Picking in a subtask box adds the steps as subtasks; in a
  task box it adds a task named after the template with them; in the
  Add Task modal it fills the name and shows
  `[data-testid="add-task-template"]` (subtasks ride along on Add); in
  the switch modal "/name" lists `Start "<name>"` items. The template
  list reaches these through `TemplatesContext`, so a component rendered
  outside `App` sees none.
- **Links**: task/subtask text renders through `LinkedText`: bare
  http(s)/www URLs and `[label](url)` become `<a target="_blank">`
  (locate with `a[href='...']`); clicks on them stop propagation.
  `#tag` / `@tag` words render as `[data-testid="tag"]` pills (class
  `tag-pill`, colored through `--tag-hue` / `--tag-chroma`; compare
  computed `background-color` to tell colors apart).
- **Tag colors**: Settings › "Tag colors" closes settings and opens
  `[data-testid="tag-colors-modal"]`: one
  `[data-testid="tag-color-row"][data-tag="#salud"]` per tag in use
  (day tasks of any date, project tasks, subtasks, templates), each a
  radiogroup of palette swatches (`role="radio"`, names Red … Pink,
  Gray; ids in `TAG_COLORS`, `src/lib/tags.ts`). Picks save to
  `doroTagColors` (`{ "#salud": "green" }`, keyed by the lowercased tag
  with its sigil); unlisted tags keep a color hashed from their name.
  "Reset to automatic" empties it.
- **Use a tall viewport** (e.g. 1280x2000). With a few tasks the Next/Done
  lists fall below the default 720px fold and mouse events silently miss.
- **Drag & drop** (dnd-kit, 8px pointer activation): mouse.down on the row
  center, move 12px to activate, then move in steps to the target, brief
  pause, mouse.up. Task lists only render while the timer is paused.
  Sensors come from `useDragSensors`: the pointer sensor ignores touch,
  which drags after a 250ms hold instead (`Input.dispatchTouchEvent` via
  a CDP session: touchStart, wait 400ms, touchMove steps, touchEnd; a
  quick swipe scrolls). A hold that starts on an input, button or link
  never drags.
- **Touch screens**: controls that reveal on hover (`can-hover:opacity-0`,
  see `index.css`) are always visible where `(hover: none)`. Chromium's
  emulation of that query is unreliable across navigations and taps, so
  pin it per page with `Emulation.setEmulatedMedia` `features:
  [{ name: "hover", value: "none" }]` on a fresh page. Below `sm` a task
  row wraps its estimate/duration/delete controls onto a second line when
  they don't fit beside the text.
- **Timer flows**: set the minutes input (aria-label "Timer minutes",
  beside Shuffle at the end of the Start/Reset/Next row) to 1 for a fast
  completion cycle.
  Keyboard: `a` add modal, `s` switch modal (type + Enter creates & starts).
- **Notifications**: stub `window.Notification` via addInitScript and
  override `document.hasFocus = () => false` (completion notification is
  skipped when the app has focus).
- localStorage writes are debounced 500ms — wait ~700ms before reading
  `doroTasks` back from a live page. Pending writes are flushed when the
  page is hidden or unloads (`usePersistedState`), so a reload right after
  a change keeps it; a backup restore suspends writes so the reload can't
  undo it.
