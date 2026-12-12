/**
 * View models shared by product pages. A later SEO/GEO diagnosis product can
 * fill the same shapes and reuse src/ui/kit.js without knowing about Q&A logs.
 *
 * ProgressModel
 *   steps: { id, label, state: "wait"|"now"|"done"|"locked" }[]
 *
 * PricingModel
 *   tiers: { id, name, price, detail, items: string[], action: "go"|"locked", actionLabel, href? }[]
 *
 * ReportModel
 *   productId: string
 *   fictional: boolean
 *   fictionalLabel: string
 *   title: string
 *   modelJudge: { enabled: boolean, label: string }
 *   summary: { total, fail, pass, pending, mean, passScore, verifiedFindings }
 *   summaryLabels: { total, fail, pass, pending, mean, verifiedFindings }
 *   scoreNote: string
 *   honestyTitle: string
 *   honesty: string[]
 *   methodNote: string
 *   categories: { id, label, count }[]
 *   records: RecordRow[]
 *   sop: SopCard[]
 *   comparison: ComparisonModel | null
 *   paywall: { title, body, actionLabel }
 *
 * RecordRow
 *   id, score, status: "pass"|"fail"|"pending", statusLabel
 *   chips: string[]
 *   fields: { label, value }[]
 *   diff: { type: "same"|"del"|"ins", text }[] | null
 *   diffCaption: string
 *
 * SopCard
 *   id, status: "verified"|"speculative"|"pending", statusLabel, title
 *   problem, why, steps: string[], draft, acceptance, retestLabel
 *   quotes: { label, text }[]
 *
 * ComparisonModel
 *   title, note
 *   metrics: { label, left, right }[]
 *   rows: { id, leftScore, rightScore, leftStatus, rightStatus, change }[]
 *   changeLabels: { improved, worsened, same, missing }
 */

export const PRODUCT_QA = "qa-eval";
