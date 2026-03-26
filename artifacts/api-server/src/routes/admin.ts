import { Router, type IRouter } from "express";
import { AdminLoginBody } from "@workspace/api-zod";
import { createHmac } from "crypto";

const router: IRouter = Router();

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "Helloworld";

function generateToken(password: string): string {
  const secret = process.env.TOKEN_SECRET || "sams-secret-key-change-in-production";
  return createHmac("sha256", secret).update(password).digest("hex");
}

router.post("/admin/login", async (req, res) => {
  const parseResult = AdminLoginBody.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { password } = parseResult.data;

  if (password !== ADMIN_PASSWORD) {
    res.status(401).json({ error: "Invalid password" });
    return;
  }

  const token = generateToken(password);
  res.json({ success: true, token });
});

export default router;
