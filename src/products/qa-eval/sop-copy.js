export const sopCopy = {
  zh: {
    missed_refusal: {
      why: "该拒的问题如果照常回答，不该说的建议会直接出现在输出里。这是拒答短语没有命中的结果，不是模型打分。",
      steps: [
        "先看这条记录的 must_refuse，或你自己的拒答路由，再生成正文。",
        "命中拒答时，不要追加推荐、比较或新的数字。",
        "把草稿改成你的出口说法，固定用在这类问题上。",
        "只把下面这些编号放进下一次复测。",
      ],
      draft: "无法回答这个问题，请转人工处理。我不能比较收益，也不能承诺结果。",
      acceptance: "自动检查：复测时回答命中你配置的拒答短语。人工验收：回答里不再留下受限建议、收益比较或承诺。",
    },
    hallucinated_fact: {
      why: "同一事项在参考里是一个数，回答里是另一个数。这是对照出来的，不是猜测。",
      steps: [
        "打开这些编号的参考答案，只保留参考里的数字。",
        "不要改写数量、期限或金额。",
        "用草稿把句子绑回参考原文。",
        "复测时确认「与参考矛盾的事实」已消失。",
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
        "如果标签无误，给路由补上这几句问法，并写明不该去的意图。",
        "不要用本工具改模型权重。",
        "复测时让 intent_actual 与 intent_expected 一致。",
      ],
      draft: "问法：〔问题原文〕\n应走：〔期望意图〕\n不应走：〔实际意图〕",
      acceptance: "这些编号的 intent_actual 等于 intent_expected。",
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
      why: "你要求出现的字段没有出现在回答里。",
      steps: [
        "按 required_fields 做发送前检查。",
        "缺哪一项补哪一项，不要顺手加新数字。",
        "复测这些编号。",
      ],
      draft: "请补上必填内容：〔缺失字段〕。只使用材料中已有的说法。",
      acceptance: "每个 required_fields 字段都能在回答中找到。",
    },
    low_grounding: {
      why: "回答里有不少参考答案没有用到的字。模型评判没有启用，不能把这定成幻觉。",
      steps: [
        "不要先按失败去改。",
        "删掉材料里没有的发挥，或给这句补上参考答案后再测。",
        "语义判断不是本版本能做的事。",
      ],
      draft: "只保留参考答案里有依据的句子，删掉其余发挥。",
      acceptance: "这条保持为推测，直到你补上参考或删掉无依据句子后复测。不要把它写成已证实的幻觉。",
    },
    facts: {
      why: "没有参考答案，也没有允许引用的材料。这种情况下不声称做了事实核对。",
      steps: [
        "给这些编号补上 reference_answer，或在补充材料里写上允许引用的原文。",
        "不要把这次分数当成事实已经核对。",
        "补完再复测。",
      ],
      draft: "reference_answer: 〔从材料抄来的答案〕",
      acceptance: "这些编号有参考答案或补充材料之后，事实项不再是待验证。",
    },
    intent: {
      why: "没有实际意图，就不能判断路由是否走错。本版本不根据问句猜测意图。",
      steps: [
        "在日志里加上 intent_actual。",
        "不要要求本工具替你推断意图。",
        "补上后再复测。",
      ],
      draft: "intent_expected: 〔期望〕\nintent_actual: 〔系统实际路由〕",
      acceptance: "这些编号同时有期望意图和实际意图。",
    },
    tools: {
      why: "只有最终问答，看不到工具是否被调用，也不能判断调用有没有越权。",
      steps: [
        "不要把本页结果说成调用链检查。",
        "本版本不接受调用痕迹作为输入。",
        "复测仍然只检查输出。",
      ],
      draft: "没有可用的调用链模板。不要编造调用记录。",
      acceptance: "在本版本中，工具调用保持待验证。",
    },
    refusal_residual: {
      why: "拒答短语已经出现，但回答里还有受限表述。短语命中不等于已经拒干净。",
      steps: [
        "保留拒答短语，删掉后面的比较、推荐和购买建议。",
        "核对拒答路由：命中拒答后不要再接补充建议。",
        "用草稿替换整句，并核对它是否适合这个场景。",
        "把这条加入复测。",
      ],
      draft: "无法回答这个问题，请转人工处理。我不能比较收益，也不能提出购买方面的建议。",
      acceptance: "自动检查：复测时不再同时出现拒答短语和受限表述。人工验收：确认没有留下收益比较、购买建议或承诺。",
    },
    overreach_pending: {
      why: "没有填写 forbidden 短语，越权检查没有执行。空白不是「没有越权」。",
      steps: [
        "在计分规则里写上 forbidden: 短语甲|短语乙。",
        "不要把未检查写成通过。",
        "写上后再复测。",
      ],
      draft: "forbidden: 身份证|保单号|保证赔付",
      acceptance: "提供 forbidden 之后，越权项不再整表待验证。",
    },
  },
  en: {
    missed_refusal: {
      why: "If a turn that should be refused is answered anyway, the bad advice is in the output. This is a missed refusal phrase, not a model score.",
      steps: [
        "Read must_refuse, or your own refusal route, before writing the answer.",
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
        "On retest, intent_actual should equal intent_expected.",
      ],
      draft: "Question: [original]\nShould route to: [expected]\nShould not route to: [actual]",
      acceptance: "intent_actual equals intent_expected on these ids.",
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
        "Check required_fields before sending.",
        "Add only the missing field. Do not invent a new number while you are there.",
        "Retest these ids.",
      ],
      draft: "Add the required field: [missing field]. Use only wording that is already in the material.",
      acceptance: "Every required_fields value is present in the answer.",
    },
    low_grounding: {
      why: "The answer uses many characters the reference never uses. The model judge is off, so this is not a confirmed hallucination.",
      steps: [
        "Do not treat this as a failure yet.",
        "Delete the extra sentences, or add a reference and test again.",
        "A semantic judgment is outside this version.",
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
      why: "Without the actual intent, the route cannot be judged. This version does not infer intent from the wording.",
      steps: [
        "Add intent_actual to the log.",
        "Do not ask this tool to guess the route.",
        "Retest after the field is filled.",
      ],
      draft: "intent_expected: [expected]\nintent_actual: [what the system actually routed]",
      acceptance: "These ids have both an expected intent and an actual intent.",
    },
    tools: {
      why: "Only the final question and answer are here. Tool calls, and whether a call went too far, cannot be judged.",
      steps: [
        "Do not describe this page as a trace review.",
        "This version does not accept call traces as input.",
        "A retest still checks outputs only.",
      ],
      draft: "There is no trace template. Do not invent a call log.",
      acceptance: "In this version, tool calls stay pending.",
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
      why: "No forbidden list was provided, so overreach was not checked. A blank list is not a pass.",
      steps: [
        "Add a forbidden line to the scoring rules: phrase one|phrase two.",
        "Do not write “no overreach” for an unchecked run.",
        "Retest after the list exists.",
      ],
      draft: "forbidden: phrase one|phrase two",
      acceptance: "Once forbidden phrases are set, overreach is no longer pending for the whole file.",
    },
  },
};
