# 答鉴台 / Dajiantai

企业智能体问答记录的规则检查与修复工作台. Simplified Chinese is the default. An EN control switches the interface. The core of the page is the finding and the fix steps. Overall scores are not the headline.

You upload a fixed-format log, say what the agent is for, and optionally add scoring rules or reference notes. The browser runs the rules and shows scores, evidence, and an executable fix list. Nothing is uploaded and nothing is stored. A person is not a required step.

This repository has not been deployed.

## Run

```bash
npm ci
npm run dev
```

Open http://127.0.0.1:5173

```bash
npm run build
npm run preview
```

Preview serves the production build at http://127.0.0.1:4173

`npm start` serves `dist/` on `0.0.0.0:$PORT` after a build. Use that only if you deploy as a Node web service. The intended Render setup is a static site.

## Deploy on Render (not done here)

`render.yaml` describes a static site:

- Build: `npm ci --include=dev && npm run build`
- Publish directory: `dist`

Do not sync that blueprint until you intend to publish. There is no checkout and no analytics.

## What is computed

On the fictional sample (24 rows, labeled 虚构示例) and on a trial file:

- Numbers in an answer must appear in the question, the reference answer, or the allowed notes.
- A different number for the same item is a contradiction with the reference.
- If `must_refuse` is yes, the answer must contain a refusal phrase.
- `required_fields` must appear. `forbidden` phrases are matched literally.
- If both intent labels are present and differ, that is an intent mismatch.
- Rows with no reference and no notes stay 待验证. Tool calls stay 待验证 until the log has a readable `tool_calls` column. If `forbidden_tools` or `once_tools` is missing, that check stays 待验证 and is not a pass. The page says once that checks use rules and do not use AI to score.
- Suggestions (low overlap with the reference) are labeled 推测性建议 and do not count as failures.
- The sample includes a v1/v2 comparison. A trial can compare a second file in the same page view. Refresh clears it.

The connect-my-agent run has four row results: no issue found, needs human review, risky claim hit, unanswered. Rules match wording and a set of sentence patterns; they do not understand meaning, so unseen paraphrases can be missed. CSV files may be UTF-8, GBK, or Big5. The `id` column is optional and rows are numbered when it is absent. Sign-in is hidden until accounts have real features.

Trial limits, stated on the page: 60 rows, 200 KB for the log, 100 KB of `.txt` or `.md` notes. Templates:

- `public/templates/qa-log-template.csv`
- `public/templates/qa-log-template.jsonl`
- `public/templates/qa-log-tools-template.jsonl`

Load tests, certificates, algorithm filing, separate trace files, and copywriting requests get a specific note: what this page checks, and which file or column to upload instead.

## What is not real

- Paid tiers are a manual pilot. The public price is 待定. There is no online checkout and no order. Private deploy and saved history are not offered on the page.
- The fix list can be exported as Markdown or CSV, or printed and saved as PDF from the browser.
- Tool-call checks read only the `tool_calls` column in the file. They do not query a live business system. A matched phrase is not a correct answer. Rules can also set `answer_max_chars`, `forbid_regex`, `exclude_exact`, `weight.<category>`, `skip`, and `optional`.
- The sample numbers are a fictional log scored by these rules. They are not a client result, a certificate, or an accuracy promise.

Pilot support covers usage and faults. It does not include unlimited report rewrites, and it does not apply the fixes for you. The free check does not require a pilot application.

## Layout for a later sibling product

`src/ui/kit.js` renders progress, pricing, the report, SOP cards, and a comparison from the shapes in `src/report-model.js`. The Q&A rules live under `src/products/qa-eval/`. Another diagnosis product can fill the same view models.

## Checks

`npm run check` runs the rule tests and scans the source for names that must not appear.
