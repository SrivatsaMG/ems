import { Router, type IRouter } from "express";
import { pool } from "@workspace/db";
import { CreateCandidateBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/events/:eventId/candidates", async (req, res) => {
  const { eventId } = req.params;
  const result = await pool.query(
    'SELECT id, event_id, name FROM candidates WHERE event_id = $1',
    [eventId]
  );
  res.json(result.rows);
});

router.post("/events/:eventId/candidates", async (req, res) => {
  const { eventId } = req.params;
  const parseResult = CreateCandidateBody.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const result = await pool.query(
    'INSERT INTO candidates (event_id, name) VALUES ($1, $2) RETURNING *',
    [eventId, parseResult.data.name]
  );
  res.status(201).json(result.rows[0]);
});

router.delete("/events/:eventId/candidates/:candidateId", async (req, res) => {
  const { eventId, candidateId } = req.params;
  await pool.query(
    'DELETE FROM candidates WHERE id = $1 AND event_id = $2',
    [candidateId, eventId]
  );
  res.json({ success: true, message: "Candidate deleted" });
});

export default router;
