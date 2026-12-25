# 答鉴台 MCP Server

让 Claude / ChatGPT / Cursor 直接调用答鉴台智能体上线前验收（300 案例 / 21 类失败，金融最严），不用离开对话。零依赖，Node ≥ 18。

## 工具
- `dajiantai_evaluate` — 提交问答记录跑评测，返回结论/通过率/严重问题（需 API Key）
- `dajiantai_rule_packs` — 列规则包（财富顾问 60 条等）
- `dajiantai_health` — 健康/鉴权/双模型状态

## 接入（Claude Code / Cursor 等 MCP 客户端）
```json
{
  "mcpServers": {
    "dajiantai": {
      "command": "node",
      "args": ["/path/to/dajiantai/mcp/server.mjs"],
      "env": { "DAJIANTAI_API_KEY": "<试点客户发放的 Key>" }
    }
  }
}
```

## 鉴权与限流
- API Key 按试点客户发放，无自助注册；`Authorization: Bearer` 透传到评测 API，Key 不落盘不记日志。
- 免费试跑走网页版（20 条）；MCP 评测按试点包计费：远程评测 ¥2,999/次起，团队订阅 ¥1,699/月起（与站内定价一致，收款开通以站内公告为准）。

## 部署说明
本 server 是 stdio 本地进程，无需部署；后端评测 API 已在线：https://dajiantai-api.onrender.com （`/healthz`、`/v1/rule-packs`、`/v1/evaluations`）。
远程 MCP（Streamable HTTP）为下一步：同一工具清单挂到评测 API 服务上，客户填 URL+Key 即可，免本地安装。
