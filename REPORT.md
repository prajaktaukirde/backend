# Implementation report

The API uses Express routing and JSON parsing in a single file. POST and PUT share validation so both apply the same rules to the title and description. An Express route parameter handler performs the task lookup and returns a consistent 404 for missing IDs. The final error middleware formats request errors as JSON and logs unexpected errors server-side.

A JavaScript `Map` stores each task under its ID. The runtime can look up, update, and delete a task by key without scanning the collection. Listing tasks takes O(n) time and creates an array of n entries in insertion order. A counter assigns each new task a unique ID within the running process, and PUT preserves the ID when replacing the fields. Storage grows with the number of tasks and resets when the process restarts.

The list route filters first, sorts the matches, then slices the requested page. ID order uses the map's insertion order, while title order compares titles with `localeCompare`. The total count reflects all filtered matches before slicing. A shared bearer token configured through the environment grants write access, with no user accounts needed for this API.

## Verification

Curl checks confirmed that the list starts empty, POST creates a task with status 201, both GET routes return the stored data, PUT changes the fields while preserving the ID, and DELETE returns 204 with an empty body. The list was empty again after deletion. The checks also confirmed 400 responses for missing or blank fields and malformed JSON, and 404 responses for a deleted task, an update or delete against a missing task, and an unknown route.

Additional curl checks verified case-insensitive filtering, title sorting, descending ID order, page boundaries, the filtered total count, invalid query parameters, public reads, and bearer-token enforcement on all three write methods.
