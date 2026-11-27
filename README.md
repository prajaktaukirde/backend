# Tasks API

A simple Express API for to-do items. Tasks are stored in memory and reset when the server restarts.

## Run locally

Use Node.js 18 or later.

```sh
npm ci
npm start
```

Open [http://localhost:3000/tasks](http://localhost:3000/tasks). An empty list returns `[]`.

## Endpoints

| Request | Result |
| --- | --- |
| `GET /tasks` | List tasks (200) |
| `GET /tasks/:id` | Get one task (200) |
| `POST /tasks` | Create a task (201) |
| `PUT /tasks/:id` | Update a task (200) |
| `DELETE /tasks/:id` | Delete a task (204, empty body) |

POST and PUT require JSON with a non-blank `title` and `description`. Invalid input returns 400, a missing task returns 404, and unexpected errors return 500.

## Test with curl

Run these in PowerShell. Replace `1` with the ID returned by POST if needed.

```powershell
$url = 'http://localhost:3000/tasks'
'{"title":"Buy milk","description":"Get one litre"}' | curl.exe -i $url -H 'Content-Type: application/json' --data-binary '@-'
curl.exe -i $url
curl.exe -i "$url/1"
'{"title":"Buy milk","description":"Get two litres"}' | curl.exe -i -X PUT "$url/1" -H 'Content-Type: application/json' --data-binary '@-'
curl.exe -i -X DELETE "$url/1"
```

POST returns a task with status 201.

```json
{"id":"1","title":"Buy milk","description":"Get one litre"}
```

A missing task returns this response with status 404.

```json
{"error":"Task not found."}
```

## Optional features

- Filter by title or description with `q`, sort with `sort=id|title` and `order=asc|desc`, and paginate with `page` and `limit`. For example, open [filtered tasks](http://localhost:3000/tasks?q=milk&sort=title&page=1&limit=5). Paginated responses include `X-Total-Count`.
- To protect POST, PUT, and DELETE, set `TASKS_TOKEN` before starting the server and send the matching `Authorization: Bearer <token>` header. Missing or invalid tokens return 401.

See [REPORT.md](REPORT.md) for implementation details.
