import { Router, type IRouter } from "express";
import { pool } from "@workspace/db";
import { CreateEventBody, UpdateEventBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/events", async (_req, res) => {
  const result = await pool.query(
    'SELECT id, title, description, is_active, max_votes_per_citizen FROM events ORDER BY title'
  );
  res.json(result.rows);
});

router.post("/events", async (req, res) => {
  const parseResult = CreateEventBody.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { title, description, max_votes_per_citizen } = parseResult.data as any;
  const maxVotes = typeof max_votes_per_citizen === "number" && max_votes_per_citizen >= 1 ? max_votes_per_citizen : 1;

  const result = await pool.query(
    'INSERT INTO events (title, description, is_active, max_votes_per_citizen) VALUES ($1, $2, false, $3) RETURNING *',
    [title, description || "", maxVotes]
  );
  res.status(201).json(result.rows[0]);
});

router.get("/events/active", async (_req, res) => {
  const eventsResult = await pool.query(
    'SELECT id, title, description, is_active, max_votes_per_citizen FROM events WHERE is_active = true LIMIT 1'
  );

  if (eventsResult.rows.length === 0) {
    res.status(404).json({ error: "No active voting event" });
    return;
  }

  const event = eventsResult.rows[0];

  const candidatesResult = await pool.query(
    'SELECT id, event_id, name FROM candidates WHERE event_id = $1',
    [event.id]
  );

  res.json({ ...event, candidates: candidatesResult.rows });
});

router.patch("/events/:eventId", async (req, res) => {
  const { eventId } = req.params;

  const parseResult = UpdateEventBody.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const updates = parseResult.data as any;

  if (updates.is_active === true) {
    await pool.query('UPDATE events SET is_active = false WHERE is_active = true');
  }

  const setClauses: string[] = [];
  const values: unknown[] = [];
  let i = 1;

  if (updates.is_active !== undefined) {
    setClauses.push(`is_active = $${i++}`);
    values.push(updates.is_active);
  }
  if (updates.title !== undefined) {
    setClauses.push(`title = $${i++}`);
    values.push(updates.title);
  }
  if (updates.description !== undefined) {
    setClauses.push(`description = $${i++}`);
    values.push(updates.description);
  }
  if (updates.max_votes_per_citizen !== undefined && updates.max_votes_per_citizen >= 1) {
    setClauses.push(`max_votes_per_citizen = $${i++}`);
    values.push(updates.max_votes_per_citizen);
  }

  if (setClauses.length === 0) {
    res.status(400).json({ error: "No fields to update" });
    return;
  }

  values.push(eventId);
  const result = await pool.query(
    `UPDATE events SET ${setClauses.join(", ")} WHERE id = $${i} RETURNING *`,
    values
  );

  if (result.rows.length === 0) {
    res.status(404).json({ error: "Event not found" });
    return;
  }

  res.json(result.rows[0]);
});

export default router;
