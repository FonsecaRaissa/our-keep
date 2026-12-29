# OurKeep — Design

## Intent

OurKeep is a simple local web app for coordinating tasks carried out by one or more people. The core promise is explicit shared completion: a task is only complete after every listed executor has marked their own contribution as done.

The first delivery is intentionally local and dependency-light. It gives a visitor a clear product landing page and a usable task workspace without authentication, a server, or external integrations.

## Goals

- Explain the product in a clear, friendly landing page.
- Let any local user create a task with a title, optional details, and one or more executor names.
- Let each executor mark or unmark only their own contribution through a checkbox.
- Derive task completion from all executor checkboxes; never allow a partially complete task to appear complete.
- Persist tasks in the browser so a refresh does not erase local work.
- Keep the rules and implementation notes current in `README.md` after accepted implementations.

## Non-goals for this delivery

- Authentication, accounts, permissions, or real multi-device collaboration.
- Remote database, API, notifications, due dates, comments, or file attachments.
- A framework or build pipeline that makes local evaluation harder.

## Anti-goals

- A task must not be marked complete by a separate manual status control.
- The interface must not imply that one person's checkbox completes the whole task.
- Empty or invalid tasks must not be saved.

## Constraints

- The project must remain local to this repository.
- Use plain HTML, CSS, and JavaScript with no external runtime dependency.
- Use browser `localStorage` for the first persistence layer.
- The application must work from a local development server and remain understandable as a small static project.

## Approaches

1. React + Vite: scalable component model, but adds a runtime toolchain and installation burden for this first local prototype.
2. Local backend: prepares for real multi-user collaboration, but expands the first delivery into API, persistence, and authentication work.
3. Static HTML/CSS/JavaScript with a small tested task model: lowest friction, keeps the product inspectable, and cleanly isolates the completion rule for future migration. This is the chosen approach for this delivery.

## Product design

The public landing view contains:

- a compact brand header with a “Abrir meu espaço” call to action;
- a hero message centered on finishing work together;
- a visual task card showing three executor states and the “2 de 3 concluíram” progress cue;
- three feature cards: shared visibility, individual responsibility, and automatic completion;
- a short three-step explanation and a final call to action.

The workspace view contains:

- a simple header with a return link to the landing view;
- a task creation form with task title, optional description, and executor names separated by commas or line breaks;
- summary counters for total, in-progress, and completed tasks;
- task cards displaying progress, status, and one checkbox per executor;
- an empty state when no task has been created.

## Behavior rules

- A task requires a non-blank title and at least one non-blank executor name.
- Executor names are normalized, blank entries are discarded, and duplicate names in the same task are collapsed case-insensitively.
- New executor records start with `completed: false`.
- A task is complete if and only if every executor record has `completed: true`.
- Toggling any executor recalculates task status immediately.
- Removing the last local task is allowed, but no task is auto-created.
- Malformed saved data is ignored and replaced with an empty task list.

## Open implementation decisions

- The app uses URL hash navigation (`#inicio` and `#app`) so it remains a single static entry point.
- Task and executor identifiers use timestamp-plus-random values; they are local UI identifiers, not security credentials.
- The landing page is in Portuguese because the initial product requirements are in Portuguese.
