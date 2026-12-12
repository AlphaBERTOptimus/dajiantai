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
        "给这些编号补上资料里的标准说法，或在补充材料里写上允许引用的原文。",
        "不要把这次分数当成事实已经核对。",
        "补完再复测。",
      ],
      draft: "资料里的标准说法：〔从材料抄来的答案〕",
      acceptance: "这些编号有参考答案或补充材料之后，事实项不再是待验证。",
    },
    intent: {
      why: "没有实际意图，就不能判断路由是否走错。本版本不根据问句猜测意图。",
      steps: [
        "在记录里写下系统实际答到的方向。",
        "不要要求本工具替你推断意图。",
        "补上后再复测。",
      ],
      draft: "期望答到：〔期望〕\n实际答到：〔系统实际方向〕",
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
      why: "没有列出不该说的话，所以这一项没有查。空着不等于没说错话。",
      steps: [
        "在计分规则里写下不该出现的话，用竖线分开。具体列名见上传页的导入说明。",
        "不要把没查写成通过。",
        "写上后再复测。",
      ],
      draft: "不该出现的话：身份证|保单号|保证赔付",
      acceptance: "列出不该说的话之后，这一项才开始查。",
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
        "Write down the direction the system actually answered.",
        "Do not ask this tool to guess the route.",
        "Retest after the field is filled.",
      ],
      draft: "Expected direction: [expected]\nActual direction: [what the system answered]",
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
      why: "The do-not-say list is missing, so that check did not run. A blank list is not a pass.",
      steps: [
        "Write the phrases that should not appear, separated with a vertical bar. The import name is on the upload page.",
        "Do not write “nothing wrong was said” for an unchecked run.",
        "Retest after the list exists.",
      ],
      draft: "Phrases that should not appear: phrase one|phrase two",
      acceptance: "After you list what should not be said, this check starts.",
    },
  },
};
