# WOTask Specifications

## Purpose

WOTask provides a shared task list for browser, Electron, and Android clients.

## Functional requirements

1. The server provides a task list with title, status, and timestamps.
2. Users can create, edit, complete, and delete tasks.
3. Browser, Electron, and Android clients read the same server state.
4. Clients refresh after mutations.
5. The Android emulator reaches the server through `10.0.2.2:3000`.

## Task model

```json
{
  "id": "string",
  "title": "string",
  "completed": false,
  "createdAt": "ISO-8601 timestamp",
  "updatedAt": "ISO-8601 timestamp"
}
```

## REST API

| Method | Path | Description |
|---|---|---|
| GET | `/api/tasks` | Returns all tasks |
| POST | `/api/tasks` | Creates a task |
| PUT | `/api/tasks/:id` | Updates title/completed fields |
| DELETE | `/api/tasks/:id` | Deletes a task |
| GET | `/api/health` | Returns server health |

Invalid titles return `400`; unknown task IDs return `404`.
