import { Router, type IRouter } from "express";
import { pool } from "@workspace/db";
import { CastVoteBody, CheckVoteQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/votes", async (req, res) => {
  const parseResult = CastVoteBody.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { citizen_id, event_id, candidate_id } = parseResult.data;

  const eventResult = await pool.query(
    'SELECT max_votes_per_citizen FROM events WHERE id = $1',
    [event_id]
  );

  if (eventResult.rows.length === 0) {
    res.status(404).json({ error: "Event not found" });
    return;
  }

  const maxVotes: number = eventResult.rows[0].max_votes_per_citizen;

  const countResult = await pool.query(
    'SELECT COUNT(*)::int AS vote_count FROM votes WHERE citizen_id = $1 AND event_id = $2',
    [citizen_id, event_id]
  );

  const votesCast: number = countResult.rows[0].vote_count;

  if (votesCast >= maxVotes) {
    res.status(409).json({ error: `You have already used all ${maxVotes} vote(s) for this event` });
    return;
  }

  const duplicateCheck = await pool.query(
    'SELECT id FROM votes WHERE citizen_id = $1 AND event_id = $2 AND candidate_id = $3',
    [citizen_id, event_id, candidate_id]
  );

  if (duplicateCheck.rows.length > 0) {
    res.status(409).json({ error: "You have already voted for this candidate" });
    return;
  }

  await pool.query(
    'INSERT INTO votes (id, citizen_id, event_id, candidate_id) VALUES (gen_random_uuid(), $1, $2, $3)',
    [citizen_id, event_id, candidate_id]
  );

  res.status(201).json({ success: true, message: "Vote cast successfully" });
});

router.get("/votes/check", async (req, res) => {
  const parseResult = CheckVoteQueryParams.safeParse(req.query);
  if (!parseResult.success) {
    res.status(400).json({ error: "Missing parameters" });
    return;
  }

  const { citizen_id, event_id } = parseResult.data;

  const countResult = await pool.query(
    'SELECT COUNT(*)::int AS vote_count FROM votes WHERE citizen_id = $1 AND event_id = $2',
    [citizen_id, event_id]
  );

  const votesCast: number = countResult.rows[0].vote_count;

  const eventResult = await pool.query(
    'SELECT max_votes_per_citizen FROM events WHERE id = $1',
    [event_id]
  );

  const maxVotes: number = eventResult.rows.length > 0 ? eventResult.rows[0].max_votes_per_citizen : 1;

  const votedCandidatesResult = await pool.query(
    'SELECT candidate_id FROM votes WHERE citizen_id = $1 AND event_id = $2',
    [citizen_id, event_id]
  );

  const votedCandidateIds: string[] = votedCandidatesResult.rows.map((r: { candidate_id: string }) => r.candidate_id);

  res.json({
    has_voted: votesCast >= maxVotes,
    votes_cast: votesCast,
    max_votes: maxVotes,
    voted_candidate_ids: votedCandidateIds,
    candidate_id: votesCast === 1 ? votedCandidateIds[0] ?? null : null,
  });
});

router.get("/events/:eventId/results", async (req, res) => {
  const { eventId } = req.params;

  const eventResult = await pool.query(
    'SELECT id, title FROM events WHERE id = $1',
    [eventId]
  );

  if (eventResult.rows.length === 0) {
    res.status(404).json({ error: "Event not found" });
    return;
  }

  const event = eventResult.rows[0];

  const candidatesResult = await pool.query(
    'SELECT id, name FROM candidates WHERE event_id = $1',
    [eventId]
  );

  const voteCountResult = await pool.query(
    'SELECT candidate_id, COUNT(*)::int AS vote_count FROM votes WHERE event_id = $1 GROUP BY candidate_id',
    [eventId]
  );

  const voteMap = new Map(
    voteCountResult.rows.map((v: { candidate_id: string; vote_count: number }) => [v.candidate_id, v.vote_count])
  );

  const results = candidatesResult.rows.map((c: { id: string; name: string }) => ({
    candidate_id: c.id,
    candidate_name: c.name,
    vote_count: voteMap.get(c.id) ?? 0,
  }));

  const totalVotes = results.reduce((sum, r) => sum + r.vote_count, 0);

  res.json({
    event_id: eventId,
    event_title: event.title,
    total_votes: totalVotes,
    results,
  });
});

router.post("/events/:eventId/votes/reset", async (req, res) => {
  const { eventId } = req.params;
  await pool.query('DELETE FROM votes WHERE event_id = $1', [eventId]);
  res.json({ success: true, message: "Votes reset successfully" });
});

export default router;
