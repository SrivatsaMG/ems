import { Router, type IRouter } from "express";
import { pool } from "@workspace/db";
import { LookupCitizenQueryParams, UploadCitizensBody } from "@workspace/api-zod";

const router: IRouter = Router();

function validateCitizenId(citizen_id: string): string | null {
  const trimmed = citizen_id.trim();
  const num = parseInt(trimmed, 10);
  if (isNaN(num) || num < 1 || num > 9999 || String(num) !== trimmed) {
    return "Citizen ID must be a number between 1 and 9999";
  }
  return null;
}

router.get("/citizens", async (req, res) => {
  const { search, page = "1", limit = "50" } = req.query as any;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  const params: any[] = [];
  let whereClause = "";

  if (search) {
    params.push(`%${search}%`);
    whereClause = ` WHERE citizen_id ILIKE $1 OR name ILIKE $1`;
  }

  const countResult = await pool.query(
    `SELECT COUNT(*) FROM citizens${whereClause}`,
    params
  );

  const listParams = [...params, parseInt(limit), offset];
  const result = await pool.query(
    `SELECT id, citizen_id, name FROM citizens${whereClause} ORDER BY citizen_id ASC LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
    listParams
  );

  res.json({
    citizens: result.rows,
    total: parseInt(countResult.rows[0].count),
    page: parseInt(page),
    limit: parseInt(limit),
  });
});

router.post("/citizens", async (req, res) => {
  const { citizen_id, name } = req.body;
  if (!citizen_id || !name) {
    res.status(400).json({ error: "citizen_id and name are required" });
    return;
  }
  const validationError = validateCitizenId(citizen_id);
  if (validationError) {
    res.status(400).json({ error: validationError });
    return;
  }
  const existing = await pool.query('SELECT id FROM citizens WHERE citizen_id = $1', [citizen_id]);
  if (existing.rows.length > 0) {
    res.status(409).json({ error: "A citizen with this ID already exists" });
    return;
  }
  const result = await pool.query(
    'INSERT INTO citizens (citizen_id, name) VALUES ($1, $2) RETURNING id, citizen_id, name',
    [citizen_id.trim(), name.trim()]
  );
  res.status(201).json(result.rows[0]);
});

router.put("/citizens/:id", async (req, res) => {
  const { id } = req.params;
  const { citizen_id, name } = req.body;
  if (!citizen_id && !name) {
    res.status(400).json({ error: "At least one field is required" });
    return;
  }
  if (citizen_id) {
    const validationError = validateCitizenId(citizen_id);
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }
  }
  const existing = await pool.query('SELECT * FROM citizens WHERE id = $1', [id]);
  if (existing.rows.length === 0) {
    res.status(404).json({ error: "Citizen not found" });
    return;
  }
  if (citizen_id && citizen_id !== existing.rows[0].citizen_id) {
    const conflict = await pool.query('SELECT id FROM citizens WHERE citizen_id = $1 AND id != $2', [citizen_id, id]);
    if (conflict.rows.length > 0) {
      res.status(409).json({ error: "A citizen with this ID already exists" });
      return;
    }
  }
  const newCitizenId = citizen_id?.trim() ?? existing.rows[0].citizen_id;
  const newName = name?.trim() ?? existing.rows[0].name;
  const result = await pool.query(
    'UPDATE citizens SET citizen_id = $1, name = $2 WHERE id = $3 RETURNING id, citizen_id, name',
    [newCitizenId, newName, id]
  );
  res.json(result.rows[0]);
});

router.delete("/citizens/:id", async (req, res) => {
  const { id } = req.params;
  const result = await pool.query('DELETE FROM citizens WHERE id = $1 RETURNING id', [id]);
  if (result.rows.length === 0) {
    res.status(404).json({ error: "Citizen not found" });
    return;
  }
  res.json({ success: true, message: "Citizen deleted" });
});

router.get("/citizens/lookup", async (req, res) => {
  const parseResult = LookupCitizenQueryParams.safeParse(req.query);
  if (!parseResult.success) {
    res.status(400).json({ error: "Missing citizen_id parameter" });
    return;
  }

  const { citizen_id } = parseResult.data;
  const result = await pool.query(
    'SELECT id, citizen_id, name FROM citizens WHERE citizen_id = $1',
    [citizen_id]
  );

  if (result.rows.length === 0) {
    res.status(404).json({ error: "Citizen not found" });
    return;
  }
  res.json(result.rows[0]);
});

router.post("/citizens/upload", async (req, res) => {
  const parseResult = UploadCitizensBody.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { citizens } = parseResult.data;
  let inserted = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (const citizen of citizens) {
    const validationError = validateCitizenId(citizen.citizen_id);
    if (validationError) {
      errors.push(`${citizen.citizen_id}: ${validationError}`);
      skipped++;
      continue;
    }
    const result = await pool.query(
      'INSERT INTO citizens (citizen_id, name) VALUES ($1, $2) ON CONFLICT (citizen_id) DO NOTHING',
      [citizen.citizen_id, citizen.name]
    );
    if (result.rowCount && result.rowCount > 0) {
      inserted++;
    } else {
      skipped++;
    }
  }

  res.json({ inserted, skipped, total: citizens.length, errors: errors.length > 0 ? errors : undefined });
});

export default router;
