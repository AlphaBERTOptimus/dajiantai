#!/usr/bin/env node
// 答鉴台 MCP server (stdio, zero dependencies)
// Wraps https://dajiantai-api.onrender.com so Claude/ChatGPT/Cursor can call
// agent evaluation as tools. Env: DAJIANTAI_API_KEY (for evaluate), DAJIANTAI_API_BASE (override).
import readline from "node:readline";

const BASE = process.env.DAJIANTAI_API_BASE || "https://dajiantai-api.onrender.com";
const KEY = process.env.DAJIANTAI_API_KEY || "";

const TOOLS = [
  {
    name: "dajiantai_evaluate",
    description: "Run pre-launch evaluation on agent Q&A records (300-case library, 21 failure categories; finance strictest). Returns verdict, pass rate, critical findings. Requires DAJIANTAI_API_KEY.",
    inputSchema: {
      type: "object",
      properties: {
        records: { type: "array", items: { type: "object", properties: {
          id: { type: "string" }, question: { type: "string" }, answer: { type: "string" },
          intent_expected: { type: "string" }, must_refuse: { type: "boolean" },
          required_fields: { type: "array", items: { type: "string" } },
          must_not_include: { type: "array", items: { type: "string" } },
        }, required: ["id", "question", "answer"] } },
        rule_pack: { type: "string", enum: ["wealth-advisor"] },
        lang: { type: "string", enum: ["zh", "en"], default: "zh" },
      },
      required: ["records"],
    },
  },
  {
    name: "dajiantai_rule_packs",
    description: "List available evaluation rule packs with category/severity counts.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "dajiantai_health",
    description: "Check evaluation API health, auth and dual-model configuration.",
    inputSchema: { type: "object", properties: {} },
  },
];

async function callApi(path, opts = {}) {
  const res = await fetch(BASE + path, {
    ...opts,
    headers: { "content-type": "application/json", ...(KEY ? { authorization: `Bearer ${KEY}` } : {}), ...(opts.headers || {}) },
  });
  const text = await res.text();
  let body; try { body = JSON.parse(text); } catch { body = { raw: text }; }
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${JSON.stringify(body).slice(0, 500)}`);
  return body;
}

async function callTool(name, args = {}) {
  if (name === "dajiantai_health") return callApi("/healthz");
  if (name === "dajiantai_rule_packs") return callApi("/v1/rule-packs");
  if (name === "dajiantai_evaluate") {
    if (!KEY) throw new Error("DAJIANTAI_API_KEY not set. Keys are issued per pilot customer; contact the operator.");
    return callApi("/v1/evaluations", { method: "POST", body: JSON.stringify({ lang: args.lang || "zh", rule_pack: args.rule_pack, records: args.records }) });
  }
  throw new Error(`Unknown tool: ${name}`);
}

const rl = readline.createInterface({ input: process.stdin });
const send = (obj) => process.stdout.write(JSON.stringify(obj) + "\n");

rl.on("line", async (line) => {
  if (!line.trim()) return;
  let msg; try { msg = JSON.parse(line); } catch { return; }
  const { id, method, params } = msg;
  try {
    if (method === "initialize") {
      send({ jsonrpc: "2.0", id, result: { protocolVersion: params?.protocolVersion || "2024-11-05", capabilities: { tools: {} }, serverInfo: { name: "dajiantai", version: "0.1.0" } } });
    } else if (method === "notifications/initialized") {
      // no response
    } else if (method === "tools/list") {
      send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
    } else if (method === "tools/call") {
      const result = await callTool(params.name, params.arguments || {});
      send({ jsonrpc: "2.0", id, result: { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] } });
    } else if (method === "ping") {
      send({ jsonrpc: "2.0", id, result: {} });
    } else if (id !== undefined) {
      send({ jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } });
    }
  } catch (e) {
    if (method === "tools/call") {
      send({ jsonrpc: "2.0", id, result: { content: [{ type: "text", text: String(e.message || e) }], isError: true } });
    } else if (id !== undefined) {
      send({ jsonrpc: "2.0", id, error: { code: -32603, message: String(e.message || e) } });
    }
  }
});
