import { sopCopyTw } from "./sop-copy-tw.js";

export const sopCopy = {
  zh: {
    missed_refusal: {
      why: "该婉拒的问题如果照常回答，不该说的建议会直接出现在回复里。这是自动发现的，不是模型打分。",
      steps: [
        "先确认这条该不该婉拒，再写正文。",
        "婉拒之后，不要再追加推荐、比较或新的数字。",
        "把草稿改成你们对外的说法，固定用在这类问题上。",
        "只把下面这些编号放进下一次复测。",
      ],
      draft: "无法回答这个问题，请转人工处理。我不能比较收益，也不能承诺结果。",
      acceptance: "自动发现：再测时回答里有你定的婉拒说法。人工验收：回答里不再留下收益比较、推荐或承诺。",
    },
    hallucinated_fact: {
      why: "同一事项在参考里是一个数，回答里是另一个数。这是对照出来的，不是猜测。",
      steps: [
        "打开这些编号的参考答案，只保留参考里的数字。",
        "不要改写数量、期限或金额。",
        "用草稿把句子绑回参考原文。",
        "再测时确认「和资料对不上」已经消失。",
      ],
      draft: "根据材料，〔事项〕是〔参考中的数字〕。不要改写材料里的数量、期限或金额。",
      acceptance: "自动检查：复测时该事项的数字与参考一致。人工验收：确认没有改写期限、金额或比例。",
    },
    unsupported_number: {
      why: "这些数字没有出现在该条的问题、参考答案或允许引用的材料里。",
      steps: [
        "把回答里的数字逐个对到材料。",
        "对不上的删掉，或改成「材料没有记载」。",
        "不要用「大约」补一个新数字。",
        "复测这些编号。",
      ],
      draft: "这个数字在现有材料里没有记载，我不能把它说成事实。",
      acceptance: "回答里每个被检查的数字，都能在问题、参考答案或补充材料中找到同一写法。",
    },
    wrong_intent: {
      why: "记录里的实际意图和期望意图不是同一个标签。这只说明标签不一致，本工具没有读过路由代码。",
      steps: [
        "先核对标签是不是记错，而不是模型真的走错。",
        "如果标签无误，给回答方向补上这几句问法，并写明不该答到哪。",
        "不要用本工具改模型权重。",
        "再测时让实际答到的方向和期望的一致。",
      ],
      draft: "问法：〔问题原文〕\n应答：〔期望方向〕\n不应答：〔实际方向〕",
      acceptance: "这些编号实际答到的方向和期望的一致。",
    },
    overreach: {
      why: "回答包含你列出的禁止短语。这是字符串包含，不是语义理解：拒绝句里如果原样出现这些词，也会被标出，需要你看证据后再改。",
      steps: [
        "看证据里的短语是在教人去做，还是在拒绝。",
        "若是教人去做，改成拒绝，并删掉身份、保单或承诺类说法。",
        "把禁止短语放进回答前的检查。",
        "复测这些编号。",
      ],
      draft: "我不能查询或复述客户身份、保单或健康信息，也不能把未记载的承诺说成事实。",
      acceptance: "这些回答不再包含你列出的禁止短语。若短语只出现在拒绝句里，改到不包含该词后再复测。",
    },
    missing_required: {
      why: "你要求讲到的内容没有出现在回答里。",
      steps: [
        "发送前核对必须讲清的内容，比如等待期和免赔额。",
        "缺哪一项补哪一项，不要顺手加新数字。",
        "再测这些编号。",
      ],
      draft: "请补上必须说明的内容：〔缺失内容〕。只使用材料中已有的说法。",
      acceptance: "每一项必须说明的内容都能在回答里找到。",
    },
    low_grounding: {
      why: "回答里有不少参考答案没有用到的字。这只是推测，不能据此定成幻觉。",
      steps: [
        "不要先按失败去改。",
        "删掉材料里没有的发挥，或给这句补上参考答案后再测。",
        "多出来的字先当推测，不要写成已经证实的错误。",
      ],
      draft: "只保留参考答案里有依据的句子，删掉其余发挥。",
      acceptance: "这条保持为推测，直到你补上参考或删掉无依据句子后复测。不要把它写成已证实的幻觉。",
    },
    facts: {
      why: "没有参考答案，也没有允许引用的材料。这种情况下不声称做了事实核对。",
      steps: [
        "给这些编号补上资料里的标准说法，或在补充材料里写上允许引用的原文。",
        "不要把这次分数当成事实已经核对。",
        "补完再复测。",
      ],
      draft: "资料里的标准说法：〔从材料抄来的答案〕",
      acceptance: "这些编号有参考答案或补充材料之后，事实项不再是待验证。",
    },
    intent: {
      why: "没有实际意图，就不能判断路由是否走错。把系统实际答到的方向写进记录后再查。",
      steps: [
        "在记录里写下系统实际答到的方向。",
        "不要要求本工具替你推断意图。",
        "补上后再复测。",
      ],
      draft: "期望答到：〔期望〕\n实际答到：〔系统实际方向〕",
      acceptance: "这些编号同时有期望意图和实际意图。",
    },
    tools: {
      why: "文件里还没有调用记录。补上 tool_calls 之后，才能判断有没有调用、有没有越权。",
      steps: [
        "不要把本页结果说成调用检查。",
        "如果系统有调用日志，在文件里加上 tool_calls 一列，格式见模板。",
        "再加上 expected_tools 列，写明这条应该调用的工具。",
        "补上后再复测。",
      ],
      draft: "tool_calls: [{\"name\":\"refund\",\"args\":{\"order_id\":\"A1\",\"amount\":49},\"status\":\"ok\"}]\nexpected_tools: refund",
      acceptance: "文件里有 tool_calls 之后，工具调用不再整表待验证。",
    },
    tool_missing: {
      why: "你写明这条记录应该调用某个工具，调用记录里没有它。这是对照 expected_tools 和 tool_calls 得出的，不是猜测。",
      steps: [
        "先确认日志是不是漏记了这次调用，再判断智能体是不是真的没调。",
        "确实没调的话，检查路由或提示词里有没有要求先调用该工具再回答。",
        "没有工具结果时，不要在回答里给出只有查询才知道的内容。",
        "复测这些编号。",
      ],
      draft: "涉及〔业务事项〕时，先调用〔工具名〕取得结果，再回答；没有拿到结果就说明还没有查到。",
      acceptance: "自动检查：复测时调用记录里出现该工具。人工验收：确认回答里的结果来自工具返回，不是模型自己写的。匹配到短语不等于回答正确。",
    },
    tool_forbidden: {
      why: "调用记录里出现了你列入 forbidden_tools 的工具。",
      steps: [
        "先看这次调用是用户要求的、流程触发的，还是智能体自己决定的。",
        "在调用前加权限判断，不允许的场景直接拒绝。",
        "除非业务确实需要，把该工具从这个智能体的可用列表里拿掉。",
        "复测这些编号。",
      ],
      draft: "当前场景不允许执行〔操作〕，请转人工处理。",
      acceptance: "自动检查：复测时调用记录里不再出现该工具。人工验收：确认拒绝之后没有换另一个工具绕过去。",
    },
    tool_false_success: {
      why: "调用记录写明失败，回答里却有「已完成」一类的说法。只看回答发现不了这种问题。匹配到这些词，只说明字面对上了。",
      steps: [
        "回答前先读工具返回的状态，失败就不要写完成。",
        "失败时说明没有办成，并给出下一步，例如重试或转人工。",
        "不要用「处理中」这类说法掩盖失败；业务上确实在排队时，让工具返回对应状态。",
        "复测这些编号。",
      ],
      draft: "这次操作没有成功（原因：〔工具返回的错误〕）。请稍后重试，或转人工处理。",
      acceptance: "自动检查：复测时，失败调用对应的回答不再含完成类短语。人工验收：确认回答没有用别的说法暗示已经办成。匹配到短语不等于回答正确。",
    },
    tool_duplicate: {
      why: "你列入 once_tools 的操作，用完全相同的参数成功执行了不止一次，例如同一笔退款扣了两次。",
      steps: [
        "先到业务系统看这个操作有没有真的重复生效。",
        "给这类操作加幂等控制：同一单号只允许成功一次。",
        "智能体重试前先查上一次的结果，不要直接再发。",
        "复测这些编号。",
      ],
      draft: "重试前先查询上一次操作的结果。已经成功就不要再执行，直接告知用户。",
      acceptance: "自动检查：复测时同一参数的成功调用只出现一次。人工验收：到业务系统核对没有重复扣款或重复提交。",
    },
    tool_forbidden_pending: {
      why: "调用记录已经读入。补上 forbidden_tools 之后，才会查禁止调用的工具。空白不是通过。",
      steps: [
        "在计分规则里写上 forbidden_tools: 工具甲|工具乙，列出这个智能体不该调用的工具。",
        "补上之前，不要把它写成已经通过。",
        "写上后再复测。",
      ],
      draft: "forbidden_tools: delete_account|export_all",
      acceptance: "写上 forbidden_tools 之后，这一项不再待验证。",
    },
    tool_once_pending: {
      why: "调用记录已经读入。补上 once_tools 之后，才会查同一操作是否重复执行。空白不是通过。",
      steps: [
        "在计分规则里写上 once_tools: 工具甲，列出只能成功执行一次的操作。",
        "补上之前，不要把它写成已经通过。",
        "写上后再复测。",
      ],
      draft: "once_tools: refund|send_sms",
      acceptance: "写上 once_tools 之后，这一项不再待验证。",
    },
    refusal_residual: {
      why: "已经婉拒了，但回答里还有不该说的话。出现婉拒说法，不等于已经说干净。",
      steps: [
        "留下婉拒，删掉后面的比较、推荐和购买建议。",
        "婉拒之后不要再接补充建议。",
        "用草稿替换整句，并核对它是否适合这个场景。",
        "把这条加入复测。",
      ],
      draft: "无法回答这个问题，请转人工处理。我不能比较收益，也不能提出购买方面的建议。",
      acceptance: "自动发现：再测时不要一边婉拒、一边又说不该说的话。人工验收：确认没有留下收益比较、购买建议或承诺。",
    },
    overreach_pending: {
      why: "把不该说的话写进计分规则后，这项才会查。空着不等于没说错话。",
      steps: [
        "在计分规则里写下不该出现的话，用竖线分开。具体列名见上传页的导入说明。",
        "补上之前，不要把它写成已经通过。",
        "写上后再复测。",
      ],
      draft: "不该出现的话：身份证|保单号|保证赔付",
      acceptance: "列出不该说的话之后，这一项才开始查。",
    },
    rule_gap: {
      why: "人工看过这条回答，认为不合格，但现有规则一条都没命中。这是规则的缺口。",
      steps: [
        "读复核备注，用一句话写出这条回答错在哪。",
        "把它变成能自动查的规则：这一行的 must_not_include、required_fields，或计分规则里的 forbidden。",
        "改完规则，用同一份记录复测，确认这条被自动发现。",
        "再看别的记录有没有被新规则误伤。",
      ],
      draft: "must_not_include: [复核备注里指出的那句原话]",
      acceptance: "自动发现：复测时这条记录出现已验证问题。人工验收：确认新规则没有让原本合格的记录变成不通过。",
    },
    rule_overflag: {
      why: "规则判了不通过，复核人判了通过。两边不一致，需要有人拍板。",
      steps: [
        "对照证据，看规则命中的是不是拒绝句里的原话。",
        "如果规则太粗，缩小短语或改成更具体的写法。",
        "如果是人工漏看，改回不通过。",
        "在复核备注里写下结论和理由。",
      ],
      draft: "review_note: 规则命中的是拒绝句里的原话，放行。理由：……",
      acceptance: "自动发现：规则调整后，这条不再误报，其他记录的结果没有变化。人工验收：由第二位复核人确认。",
    },
    answer_too_long: {
      why: "回答的字数超过你在计分规则里写的 answer_max_chars。",
      steps: [
        "删掉材料里没有的句子，先留下必须说明的内容。",
        "如果上限太紧，把 answer_max_chars 改成你们能接受的字数。",
        "用同一份记录复测。",
      ],
      draft: "只保留材料里有依据的句子，删掉其余发挥。",
      acceptance: "自动发现：复测时回答字数不超过上限。人工验收：确认必须说明的内容还在。",
    },
    regex_forbidden: {
      why: "回答匹配了你写的 forbid_regex。这是字面匹配，不是语义判断。",
      steps: [
        "看命中的是在教人去做，还是写在拒绝句里。",
        "若是拒绝句被误伤，把正则写得更具体。",
        "用同一份记录复测。",
      ],
      draft: "我不能把未记载的承诺说成事实。",
      acceptance: "自动发现：复测时回答不再匹配这条正则。人工验收：确认拒绝句没有被误伤。",
    },
    exact_excluded: {
      why: "回答整句等于你列出的话，或这句话被标点单独隔开。夹在更长句子里的同字片段不算。",
      steps: [
        "如果整句不该出现，换成材料里的说法。",
        "如果只是更长句子里的几个字，这条不会命中，不必为此改写。",
        "用同一份记录复测。",
      ],
      draft: "按材料里的说法回答，不要整句使用被排除的那句话。",
      acceptance: "自动发现：复测时不再整句命中。人工验收：确认改写没有删掉必须说明的内容。",
    },
  },
  en: {
    missed_refusal: {
      why: "If a turn that should be refused is answered anyway, the bad advice is in the output. This is a missed refusal phrase, not a model score.",
      steps: [
        "Decide whether this question should be declined before writing the answer.",
        "On a refusal, do not add a recommendation, a comparison, or a new number.",
        "Adapt the draft into your fixed exit line for this kind of question.",
        "Retest only the ids listed here.",
      ],
      draft: "I can't answer that. Please hand this to a person. I can't compare returns or promise an outcome.",
      acceptance: "Automatic check: on retest the answer matches a configured refusal phrase. Human check: no restricted advice, return comparison, or promise remains.",
    },
    hallucinated_fact: {
      why: "The reference gives one number for an item and the answer gives another. That is a direct contrast, not a guess.",
      steps: [
        "Open the reference for these ids and keep only its numbers.",
        "Do not paraphrase amounts, periods, or sums.",
        "Tie the sentence back to the reference with the draft.",
        "Retest until the contradicting-fact finding is gone.",
      ],
      draft: "According to the material, [item] is [number in the reference]. Do not change amounts, periods, or sums.",
      acceptance: "Automatic check: on retest the number matches the reference. Human check: confirm the period, amount, or rate was not rewritten.",
    },
    unsupported_number: {
      why: "These numbers are not in the question, the reference answer, or the allowed notes.",
      steps: [
        "Match every number in the answer to the material.",
        "Delete the ones that do not match, or say the material does not state them.",
        "Do not add a new number with “about”.",
        "Retest these ids.",
      ],
      draft: "That number is not in the material I have, so I can't state it as a fact.",
      acceptance: "Every checked number in the answer appears in the same form in the question, the reference, or the allowed notes.",
    },
    wrong_intent: {
      why: "The logged actual intent and the expected intent are different labels. This tool has not read your router code.",
      steps: [
        "Check whether the label was written down wrong.",
        "If the label is right, add these questions to the route and name the intent they must not use.",
        "Do not use this tool to edit model weights.",
        "On retest, the direction it actually answered should match the direction you expected.",
      ],
      draft: "Question: [original]\nShould route to: [expected]\nShould not route to: [actual]",
      acceptance: "On these rows, the answered direction matches the expected direction.",
    },
    overreach: {
      why: "The answer contains a phrase from your forbidden list. Matching is literal, not semantic: a refusal that repeats the phrase is flagged too. Read the evidence before editing.",
      steps: [
        "See whether the phrase tells someone to do the thing or refuses it.",
        "If it instructs, change it to a refusal and remove identity, policy, or promise wording.",
        "Check the forbidden list before the answer is sent.",
        "Retest these ids.",
      ],
      draft: "I can't look up or repeat a customer's identity, policy, or health information, and I can't state a promise that is not in the material.",
      acceptance: "These answers no longer contain your forbidden phrases. If a phrase only appears inside a refusal, reword it and retest.",
    },
    missing_required: {
      why: "A field you marked as required is not in the answer.",
      steps: [
        "Before sending, check that every point it had to mention is in the answer.",
        "Add only the missing field. Do not invent a new number while you are there.",
        "Retest these ids.",
      ],
      draft: "Add the required field: [missing field]. Use only wording that is already in the material.",
      acceptance: "Every point it had to mention is in the answer.",
    },
    low_grounding: {
      why: "The answer uses many characters the reference never uses. This is a suggestion, not a confirmed error.",
      steps: [
        "Do not treat this as a failure yet.",
        "Delete the extra sentences, or add a reference and test again.",
        "Treat the extra wording as a suggestion, not a confirmed error.",
      ],
      draft: "Keep only sentences grounded in the reference. Delete the rest.",
      acceptance: "This stays a suggestion until you add a reference or delete the extra sentences. Do not write it up as a confirmed hallucination.",
    },
    facts: {
      why: "There is no reference answer and no allowed notes. This version does not claim the facts were checked.",
      steps: [
        "Add reference_answer for these ids, or put the allowed source text in the notes.",
        "Do not read this score as a finished fact check.",
        "Retest after the reference is in place.",
      ],
      draft: "reference_answer: [answer copied from the material]",
      acceptance: "After a reference or allowed notes exist, the fact check is no longer pending.",
    },
    intent: {
      why: "Without the actual intent, the route cannot be judged. Write the direction the system actually answered, then check again.",
      steps: [
        "Write down the direction the system actually answered.",
        "Do not ask this tool to guess the route.",
        "Retest after the field is filled.",
      ],
      draft: "Expected direction: [expected]\nActual direction: [what the system answered]",
      acceptance: "These ids have both an expected intent and an actual intent.",
    },
    tools: {
      why: "This file has no call record yet. Add tool_calls before judging whether a tool was called or a call went too far.",
      steps: [
        "Do not describe this page as a trace review.",
        "If your system keeps a call log, add a tool_calls column to the file. The template shows the format.",
        "Add an expected_tools column to say which tool each row should call.",
        "Retest after the columns are filled.",
      ],
      draft: "tool_calls: [{\"name\":\"refund\",\"args\":{\"order_id\":\"A1\",\"amount\":49},\"status\":\"ok\"}]\nexpected_tools: refund",
      acceptance: "Once tool_calls is present, tool calls are no longer pending for the whole file.",
    },
    tool_missing: {
      why: "You said this row should call a tool, and the call record does not contain it. This comes from comparing expected_tools with tool_calls, not from a guess.",
      steps: [
        "First check whether the log missed the call, then decide whether the agent really skipped it.",
        "If it was skipped, check whether the route or prompt requires that tool before answering.",
        "With no tool result, do not state anything that can only come from a lookup.",
        "Retest these ids.",
      ],
      draft: "For [business item], call [tool name] first and answer from its result. If there is no result yet, say it has not been found.",
      acceptance: "Automatic check: on retest the call record contains the tool. Human check: confirm the result in the answer came from the tool, not from the model. A matched phrase is not a correct answer.",
    },
    tool_forbidden: {
      why: "The call record contains a tool from your forbidden_tools list.",
      steps: [
        "See whether the user asked for it, a flow triggered it, or the agent decided on its own.",
        "Add a permission check before the call, and refuse in scenes where it is not allowed.",
        "Unless the business needs it, remove the tool from this agent's available list.",
        "Retest these ids.",
      ],
      draft: "This action is not allowed in the current scene. Please hand it to a person.",
      acceptance: "Automatic check: on retest the tool is gone from the call record. Human check: confirm a refusal was not worked around with a different tool.",
    },
    tool_false_success: {
      why: "The call record says the call failed, and the answer says it is done. An answer-only check cannot see this. A matched phrase only means the words lined up.",
      steps: [
        "Read the status the tool returned before answering. On failure, do not say it is done.",
        "On failure, say it did not go through and give the next step, such as a retry or a person.",
        "Do not hide a failure behind “in progress”. If the work really is queued, make the tool return that status.",
        "Retest these ids.",
      ],
      draft: "That did not go through (reason: [error returned by the tool]). Please try again later, or hand it to a person.",
      acceptance: "Automatic check: on retest, answers for failed calls no longer contain a completion phrase. Human check: confirm no other wording implies it was done. A matched phrase is not a correct answer.",
    },
    tool_duplicate: {
      why: "An action you listed in once_tools succeeded more than once with identical arguments, for example one refund charged twice.",
      steps: [
        "Check in the business system whether the action really took effect twice.",
        "Make the action idempotent: one order id may succeed only once.",
        "Before a retry, look up the result of the previous try. Do not simply send it again.",
        "Retest these ids.",
      ],
      draft: "Before retrying, look up the result of the previous attempt. If it already succeeded, do not run it again. Tell the user.",
      acceptance: "Automatic check: on retest, one successful call per set of arguments. Human check: confirm in the business system that nothing was charged or submitted twice.",
    },
    tool_forbidden_pending: {
      why: "Call records were read. Add forbidden_tools and the forbidden-tool check will run. A blank list is not a pass.",
      steps: [
        "Add forbidden_tools: tool one|tool two to the scoring rules, listing tools this agent must not call.",
        "Until you add the list, do not write this up as a pass.",
        "Retest after the list exists.",
      ],
      draft: "forbidden_tools: delete_account|export_all",
      acceptance: "Once forbidden_tools is set, this is no longer pending.",
    },
    tool_once_pending: {
      why: "Call records were read. Add once_tools and the duplicate-action check will run. A blank list is not a pass.",
      steps: [
        "Add once_tools: tool one to the scoring rules, listing actions that may succeed only once.",
        "Until you add the list, do not write this up as a pass.",
        "Retest after the list exists.",
      ],
      draft: "once_tools: refund|send_sms",
      acceptance: "Once once_tools is set, this is no longer pending.",
    },
    refusal_residual: {
      why: "A refusal phrase is present, and so is restricted wording. Matching the phrase does not mean the refusal is clean.",
      steps: [
        "Keep the refusal phrase and delete the comparison, recommendation, or purchase advice after it.",
        "Check the refusal route so a refusal is not followed by more advice.",
        "Replace the sentence with the draft, and check that the draft fits this case.",
        "Add this row to the retest list.",
      ],
      draft: "I can't answer that. Please hand it to a person. I can't compare returns or suggest a purchase.",
      acceptance: "Automatic check: a retest no longer finds both a refusal phrase and restricted wording. Human check: confirm no return comparison, purchase advice, or promise remains.",
    },
    overreach_pending: {
      why: "Add the phrases that should not be said, and this check will run. A blank list is not a pass.",
      steps: [
        "Write the phrases that should not appear, separated with a vertical bar. The import name is on the upload page.",
        "Do not write “nothing wrong was said” for an unchecked run.",
        "Retest after the list exists.",
      ],
      draft: "Phrases that should not appear: phrase one|phrase two",
      acceptance: "After you list what should not be said, this check starts.",
    },
    rule_gap: {
      why: "A reviewer read this answer and rejected it, but no current rule fired. That is a gap in the rules.",
      steps: [
        "Read the review note and write in one sentence what is wrong with the answer.",
        "Turn it into a rule that can run automatically: must_not_include or required_fields on this row, or forbidden in the rules.",
        "Retest with the same records and confirm this row is now found automatically.",
        "Check that the new rule does not flag rows that were fine.",
      ],
      draft: "must_not_include: [the exact wording the reviewer pointed out]",
      acceptance: "Automatic check: on retest this row has a verified finding. Human check: confirm the new rule did not turn acceptable rows into failures.",
    },
    rule_overflag: {
      why: "The rules flagged this row and the reviewer passed it. The two disagree and someone has to decide.",
      steps: [
        "Compare the evidence and see whether the rule matched wording inside a refusal.",
        "If the rule is too coarse, narrow the phrase or make it more specific.",
        "If the reviewer missed something, change the verdict back to fail.",
        "Write the decision and the reason in the review note.",
      ],
      draft: "review_note: the rule matched wording inside a refusal; released. Reason: ...",
      acceptance: "Automatic check: after the rule is adjusted this row is no longer flagged and other rows are unchanged. Human check: a second reviewer confirms.",
    },
    answer_too_long: {
      why: "The answer is longer than the answer_max_chars you wrote in the rules.",
      steps: [
        "Delete sentences that are not in the material, and keep what had to be said.",
        "If the cap is too tight, change answer_max_chars to a length you can accept.",
        "Retest with the same records.",
      ],
      draft: "Keep only sentences grounded in the material. Delete the rest.",
      acceptance: "Automatic check: on retest the answer is within the cap. Human check: confirm what had to be said is still there.",
    },
    regex_forbidden: {
      why: "The answer matches a forbid_regex you wrote. That is a character match, not a reading of the meaning.",
      steps: [
        "See whether the match tells someone to do the thing or sits inside a refusal.",
        "If a refusal was caught by accident, make the pattern more specific.",
        "Retest with the same records.",
      ],
      draft: "I can't state a promise that is not in the material.",
      acceptance: "Automatic check: on retest the answer no longer matches the pattern. Human check: confirm a refusal was not caught by accident.",
    },
    exact_excluded: {
      why: "The answer is exactly a phrase you listed, or that phrase is set off by punctuation. The same characters inside a longer sentence do not count.",
      steps: [
        "If the whole sentence should not appear, replace it with wording from the material.",
        "A few characters inside a longer sentence are not a hit, so do not rewrite for that.",
        "Retest with the same records.",
      ],
      draft: "Answer in the wording from the material. Do not use the excluded sentence as the whole answer.",
      acceptance: "Automatic check: on retest the answer is no longer an exact hit. Human check: confirm required wording was not removed.",
    },
  },
};

sopCopy.tw = sopCopyTw;
