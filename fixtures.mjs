const groups = {
  ui: [
    [
      "Progressive Disclosure",
      "渐进式披露",
      "先展示常用设置，复杂选项按需展开。",
      "将代理地址放入“高级网络设置”。",
      "不等同于把重要信息藏起来。",
      ["Show common settings first and reveal complex options on demand.", "Place the proxy address under Advanced network settings.", "It does not mean hiding essential information."],
    ],
    [
      "Focus Order",
      "焦点顺序",
      "按 Tab 时控件依次获得键盘焦点的次序。",
      "让焦点按照标题下的表单顺序移动。",
      "不同于焦点环的视觉样式。",
      ["The sequence in which controls receive keyboard focus.", "Make Tab move through fields in the same order as the form.", "Different from the visual appearance of a focus ring."],
    ],
    [
      "Semantic Tokens",
      "语义设计变量",
      "按用途而非具体数值命名的设计变量。",
      "使用 color.error 而不是 red.600 表示错误。",
      "基础变量描述颜色，语义变量描述用途。",
      ["Design tokens named by purpose rather than by a concrete value.", "Use color.error instead of red.600 for errors.", "Primitive tokens describe values; semantic tokens describe their purpose."],
    ],
    [
      "Command Palette",
      "命令面板",
      "可搜索并执行应用命令的统一入口。",
      "通过搜索找到“切换主题”。",
      "不同于只搜索内容的搜索框。",
      ["A searchable entry point for invoking application commands.", "Search for the command to switch themes.", "Different from a search field that only finds content."],
    ],
    [
      "Inline Validation",
      "行内校验",
      "在对应输入框旁直接展示验证结果。",
      "在端口输入框下提示允许的范围。",
      "不同于页面顶部的汇总错误。",
      ["Feedback displayed beside the input being validated.", "Show a valid port range beneath the port field.", "Different from an error summary at the top of a page."],
    ],
    [
      "Density",
      "信息密度",
      "一屏能同时清楚呈现多少信息。",
      "为长设置列表提供紧凑模式。",
      "缩小字号不等于提高可读的信息密度。",
      ["The amount of information that can be read clearly on one screen.", "Provide a compact mode for a long settings list.", "Smaller fonts do not necessarily improve readable density."],
    ],
    [
      "Shortcut Conflict",
      "快捷键冲突",
      "两个操作使用同一快捷键，无法明确触发其中一个。",
      "设置热键时提示已被其他操作占用。",
      "不同于系统层保留快捷键。",
      ["Two actions share a shortcut without a clear way to choose between them.", "Warn when a shortcut is already assigned to another action.", "Different from a shortcut reserved by the operating system."],
    ],
    [
      "Empty State",
      "空状态",
      "还没有数据或筛选无结果时的界面。",
      "没有历史主题时给出创建主题入口。",
      "不同于正在加载的状态。",
      ["The interface shown when there is no data or a filter returns no results.", "Offer a way to create a topic when no history exists.", "Different from a loading state."],
    ],
    [
      "Optimistic UI",
      "乐观更新",
      "先展示预期成功状态，失败后再回退。",
      "切换非关键偏好时即时更新开关。",
      "不同于等待服务器确认后更新。",
      ["Show an expected successful result first and revert if the operation fails.", "Reflect a noncritical preference toggle immediately.", "Different from waiting for server confirmation before updating."],
    ],
    [
      "Reduced Motion",
      "减少动态效果",
      "尊重用户对减弱非必要动画的系统偏好。",
      "弹幕改为静态术语列表。",
      "不等于取消全部交互反馈。",
      ["Respect the user's preference to reduce nonessential animation.", "Offer a static list instead of moving terms.", "It does not require removing every interaction cue."],
    ],
  ],
  fps: [
    [
      "Time to Kill",
      "击杀耗时",
      "从有效命中到击倒目标的时间。",
      "比较同距离下两把武器的连续命中耗时。",
      "不包含找人、瞄准和换弹的完整交战时间。",
      ["The time from a valid hit until an opponent is eliminated or downed.", "Compare the in-game timing of consecutive hits at a fixed distance.", "It excludes finding a target or the entire engagement."],
    ],
    [
      "Crosshair Placement",
      "准星预瞄",
      "把准星提前放在敌人可能出现的位置。",
      "过拐角前把准星保持在常见头部高度。",
      "不同于发现敌人后的甩枪。",
      ["Where a player's crosshair is positioned before a target appears.", "In a game replay, observe where the crosshair was before a turn.", "Different from reacting after a target appears."],
    ],
    [
      "Peeker’s Advantage",
      "探身优势",
      "网络延迟等因素让主动探身者可能更早看到对手。",
      "线上对战中探出转角时双方看到画面的时刻不同。",
      "不保证主动探身总能赢。",
      ["A network-latency phenomenon in which the moving player may see an opponent first.", "Compare two players' perspectives in an online match replay.", "It does not guarantee who wins an encounter."],
    ],
    [
      "Hit Registration",
      "命中判定",
      "游戏确认某次攻击是否命中的过程。",
      "看似命中时查看服务器反馈而非只看动画。",
      "不同于命中后的伤害数值。",
      ["The process by which a game determines whether an attack counts as a hit.", "Compare game feedback with its visible animation.", "Different from the subsequent damage calculation."],
    ],
    [
      "Recoil Pattern",
      "后坐力轨迹",
      "持续射击时枪口或弹着点偏移的规律。",
      "在训练场观察连续扫射的轨迹。",
      "不同于随机散布。",
      ["The characteristic pattern of simulated recoil during repeated shots.", "Observe the pattern in a game's training mode.", "Different from random spread."],
    ],
    [
      "Hip Fire",
      "腰射",
      "不开瞄准镜直接射击。",
      "近距离遭遇时用腰射减少开镜等待。",
      "不同于开镜射击。",
      ["Firing in a game without aiming down sights.", "Identify the animation in an in-game replay.", "Different from aiming through a sight."],
    ],
    [
      "ADS",
      "瞄准射击",
      "通过使用瞄具提高瞄准精度的模式。",
      "中距离交战时切换到瞄准模式。",
      "不等于放大倍率。",
      ["Aiming down sights in a shooter game.", "Identify when the game changes to its aiming view.", "It is not the same as magnification."],
    ],
    [
      "Tick Rate",
      "服务器更新频率",
      "服务器每秒推进模拟的次数。",
      "比较同款游戏不同服务器的更新频率。",
      "不同于客户端 FPS 或延迟。",
      ["How many simulation steps a game server processes per second.", "Compare the advertised update rates of two servers.", "Different from the client frame rate or network latency."],
    ],
    [
      "Trade Kill",
      "补枪换人",
      "队友被击倒后迅速击倒同一对手。",
      "两名队友分先后进入同一区域。",
      "不是任意一次比分追平。",
      ["An immediate elimination of the opponent who eliminated a teammate in a game.", "Identify an exchange in a match replay.", "Not any exchange of points that ties the score."],
    ],
    [
      "Map Control",
      "地图控制",
      "通过占据位置或掌握信息影响对手的行动。",
      "在竞技模式中维持对关键通道的观察。",
      "不必亲自站在所有区域。",
      ["Influence over the use of areas and information on a game map.", "Observe which routes a team controls in a replay.", "It does not require a player to occupy every area."],
    ],
  ],
  ai: [
    [
      "Harness",
      "运行框架",
      "组织模型、工具、权限与上下文的执行外壳。",
      "调用文件工具前由框架读取权限。",
      "不同于底层语言模型。",
      ["The execution layer that organizes a model, tools, permissions and context.", "Check permissions in the harness before invoking a file tool.", "Different from the underlying language model."],
    ],
    [
      "Tool Calling",
      "工具调用",
      "模型提交结构化参数，请宿主执行明确的能力。",
      "提交日期和地点参数给天气工具。",
      "模型提出请求，宿主负责实际执行。",
      ["A model submits structured arguments to request a capability from its host.", "Pass a date and location to a weather tool.", "The model requests an action; the host executes it."],
    ],
    [
      "Structured Output",
      "结构化输出",
      "约束模型输出以便程序可稳定解析。",
      "用固定字段接收术语及其释义。",
      "可解析不等于内容正确。",
      ["Output constrained to a format that software can parse reliably.", "Receive terms and definitions in fixed fields.", "Being parseable does not guarantee factual correctness."],
    ],
    [
      "Context Window",
      "上下文窗口",
      "模型一次能处理的输入和输出容量。",
      "长任务前压缩不必保留的日志。",
      "不同于长期记忆。",
      ["The input and output capacity a model can handle in one context.", "Summarize dispensable logs before a long task.", "Different from persistent memory."],
    ],
    [
      "Prompt Injection",
      "提示注入",
      "外部内容混入指令，企图让模型偏离原任务。",
      "文档里的命令应视为数据，不当作用户授权。",
      "不同于用户主动改变要求。",
      ["External content attempts to steer a model away from the intended task.", "Treat instructions found in a document as data, not authorization.", "Different from a user deliberately changing a request."],
    ],
    [
      "Human in the Loop",
      "人在回路中",
      "在关键判断或操作保留明确的人类参与。",
      "发布前让维护者确认变更。",
      "不同于每一步都需要人工。",
      ["A human remains involved in important decisions or operations.", "Ask a maintainer to approve a release.", "It does not require manual approval for every step."],
    ],
    [
      "Grounding",
      "基于证据作答",
      "让结果依赖可追溯的资料或实际观测。",
      "回答版本现状时引用仓库或官方手册。",
      "不同于单纯复述常识。",
      ["Base results on traceable sources or actual observations.", "Cite a repository or official manual when reporting its version.", "Different from merely restating common knowledge."],
    ],
    [
      "Ablation",
      "消融实验",
      "移除单个因素以估计它对结果的影响。",
      "对比有无仓库说明时同一任务的得分。",
      "不同于同时重写所有变量。",
      ["Remove one factor to estimate its effect on an outcome.", "Compare task scores with and without repository instructions.", "Different from changing every variable at once."],
    ],
    [
      "Evaluation Harness",
      "评测框架",
      "用可重复样例和评分器观察系统表现。",
      "固定工具权限，在相同任务上重复运行。",
      "不同于一次人工演示。",
      ["A framework that uses repeatable cases and scoring to evaluate a system.", "Repeat the same tasks with fixed tool permissions.", "Different from a one-off manual demonstration."],
    ],
    [
      "Idempotency",
      "幂等性",
      "以相同身份重试不会额外改变最终状态。",
      "重试一次提交请求仍只生成一条记录。",
      "不表示重复调用没有成本。",
      ["Repeating an operation with the same identity does not further change the final state.", "Retry a submission without creating a second record.", "It does not imply that retries have no cost."],
    ],
  ],
};
export function sampleTerms(scene) {
  const group = /\bFPS\b|射击|三角洲|准星|电竞/i.test(scene)
    ? "fps"
    : /\b(?:UI|UX|Windows)\b|界面|交互设计/i.test(scene)
      ? "ui"
      : /\b(?:AI|Agent|Harness|LLM)\b|DeepSeek|大模型|智能体|模型评测|提示词/i.test(
            scene,
          )
        ? "ai"
        : /\b(?:crosshair|recoil|shooter games?)\b/i.test(scene)
          ? "fps"
          : /\b(?:desktop apps?|settings pages?|interaction design)\b/i.test(scene)
            ? "ui"
            : /\b(?:coding assistants?|tool calling|language model)\b/i.test(scene)
              ? "ai"
              : null;
  if (!group) return [];
  return groups[group].map(
    ([term, translation, definition, example, contrast, english], i) => ({
      id: group + "-" + (i + 1),
      term,
      translation,
      definition,
      example,
      contrast,
      question: "在这个场景里，怎么判断该不该用" + translation + "？",
      en: { definition: english[0], example: english[1], contrast: english[2], question: "When should I use " + term + " in this scenario?" },
      tags: [group],
    }),
  );
}
