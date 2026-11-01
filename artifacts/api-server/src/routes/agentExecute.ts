import { Router, type Request, type Response } from "express";

const router: Router = Router();

function checkKey(req: Request): boolean {
  const expected = process.env.AEGIS_API_KEY;
  if (!expected) return true;
  const header =
    req.headers["x-api-key"] ||
    (typeof req.headers.authorization === "string"
      ? req.headers.authorization.replace(/^Bearer\s+/i, "")
      : "");
  return String(header) === expected;
}

function synthesize(body: Record<string, unknown>) {
  const title = String(body.mission_title || body.title || "Missão");
  const input = String(body.input || "");
  const previous = String(body.previous_steps || body.mission_context || "");
  const taskId = body.task_id ? String(body.task_id) : null;

  const lines = [
    "# Sintese Zarith — " + title,
    taskId ? "task_id: " + taskId : "",
    "",
    "## Resumo executivo",
    'Missao "' + title + '" consolidada a partir do historico dos agentes.',
    "",
    "## Material recebido",
    previous.slice(0, 6000) || input.slice(0, 6000) || "(sem historico)",
    "",
    "## O que foi feito",
    "- Planejamento (Morpheus) consumido",
    "- Execucao / gate (Plutao) refletido no historico",
    "- Sintese final gerada pela Zarith",
    "",
    "## Onde parou / proximos passos",
    "1. Revisar auditoria no Aegis / Telegram",
    "2. Abrir follow-up se houver pendencias no historico",
    "3. Manter write-gate para qualquer mutacao futura",
    "",
    "_Zarith /api/agent/execute · " + new Date().toISOString() + "_",
  ];

  return lines.filter(Boolean).join("\n");
}

/**
 * Aegis contract — mounted at /api via routes/index
 * POST /api/agent/execute
 */
router.post("/agent/execute", async (req: Request, res: Response) => {
  try {
    if (!checkKey(req)) {
      return res.status(401).json({ success: false, error: "Unauthorized" });
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const command = String(body.command || "synthesize_real");

    if (command === "synthesize_real" || command === "synthesize") {
      const output = synthesize(body);
      return res.json({
        success: true,
        agent: "Zarith",
        command: "synthesize_real",
        output,
        synthesis: output,
      });
    }

    if (command === "plan_real_mission") {
      return res.json({
        success: true,
        agent: "Zarith",
        command,
        output: "Planejamento e papel do Morpheus. Zarith sintetiza no fim.",
      });
    }

    if (command === "execute_real") {
      return res.json({
        success: true,
        agent: "Zarith",
        command,
        output: "Execucao e papel do Plutao. Zarith nao aplica write.",
      });
    }

    return res.status(400).json({
      success: false,
      error: "Unsupported command: " + command,
      supported: ["synthesize_real", "plan_real_mission", "execute_real"],
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    return res.status(500).json({ success: false, error: message });
  }
});

router.get("/agent/execute", (_req, res) => {
  res.json({ service: "zarith-agent-execute", commands: ["synthesize_real"] });
});

export default router;
