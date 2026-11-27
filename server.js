const { timingSafeEqual } = require('node:crypto');
const express = require('express');

const app = express();
const tasks = new Map();
let nextId = 1;

app.use(express.json());

function authorizeWrite(req, res, next) {
  const token = process.env.TASKS_TOKEN;
  if (!token) return next();

  const expected = Buffer.from('Bearer ' + token);
  const provided = Buffer.from(req.get('Authorization') || '');
  if (provided.length === expected.length && timingSafeEqual(provided, expected)) {
    return next();
  }

  res.set('WWW-Authenticate', 'Bearer').status(401).json({ error: 'A valid bearer token is required.' });
}

app.use('/tasks', (req, res, next) => {
  if (['POST', 'PUT', 'DELETE'].includes(req.method)) return authorizeWrite(req, res, next);
  next();
});

function validateTask(req, res, next) {
  const { title, description } = req.body ?? {};
  if (typeof title !== 'string' || !title.trim() ||
      typeof description !== 'string' || !description.trim()) {
    return res.status(400).json({ error: 'Title and description must be non-empty strings.' });
  }

  req.taskFields = { title: title.trim(), description: description.trim() };
  next();
}

app.param('id', (req, res, next, id) => {
  const task = tasks.get(id);
  if (!task) {
    return res.status(404).json({ error: 'Task not found.' });
  }

  req.task = task;
  next();
});

app.get('/tasks', (req, res) => {
  const { q = '', sort = 'id', order = 'asc', page, limit } = req.query;
  if (typeof q !== 'string' || !['id', 'title'].includes(sort) ||
      !['asc', 'desc'].includes(order)) {
    return res.status(400).json({ error: 'Invalid filter or sorting options.' });
  }

  const search = q.trim().toLowerCase();
  const results = Array.from(tasks.values()).filter(task =>
    task.title.toLowerCase().includes(search) || task.description.toLowerCase().includes(search));
  if (sort === 'title') results.sort((a, b) => a.title.localeCompare(b.title));
  if (order === 'desc') results.reverse();
  if (page === undefined && limit === undefined) return res.json(results);

  const parsePositive = value => typeof value === 'string' && /^[1-9]\d*$/.test(value)
    ? Number(value) : NaN;
  const pageNumber = parsePositive(page ?? '1');
  const pageSize = parsePositive(limit ?? '10');
  const offset = (pageNumber - 1) * pageSize;
  if (!Number.isSafeInteger(offset + pageSize) || pageSize > 100) {
    return res.status(400).json({ error: 'Use a positive page and a limit between 1 and 100.' });
  }

  res.set('X-Total-Count', String(results.length)).json(results.slice(offset, offset + pageSize));
});

app.get('/tasks/:id', (req, res) => {
  res.json(req.task);
});

app.post('/tasks', validateTask, (req, res) => {
  const task = { id: String(nextId++), ...req.taskFields };
  tasks.set(task.id, task);
  res.location('/tasks/' + task.id).status(201).json(task);
});

app.put('/tasks/:id', validateTask, (req, res) => {
  const task = { id: req.task.id, ...req.taskFields };
  tasks.set(task.id, task);
  res.json(task);
});

app.delete('/tasks/:id', (req, res) => {
  tasks.delete(req.task.id);
  res.status(204).end();
});

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found.' });
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err.status >= 400 && err.status < 500) {
    const error = err.type === 'entity.parse.failed' ? 'Invalid JSON body.' : 'Invalid request.';
    return res.status(err.status).json({ error });
  }

  console.error(err);
  res.status(500).json({ error: 'Internal server error.' });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log('Tasks API listening on port ' + port));
