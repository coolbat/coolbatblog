---
title: "译文｜让 AI 真正理解设计系统：1000 次 Agent 测试带来的启示"
author: Tony Chan
pubDatetime: 2026-12-12T08:17:33+08:00
slug: ai-ready-design-system-documentation-agent-audit
featured: false
showOnHome: true
draft: false
tags:
  - AI
  - agents
  - design-systems
  - product-design
  - translation
description: "从 Luke Murphy 的设计系统文档测试出发，讨论如何将设计知识变成 Agent 能检索、执行和验证的工程契约。"
---

> **译文说明**：本文为中文适配摘要与独立工程评论，不是逐句或全文翻译。第一部分概述原文，其余部分为译者的分析与实践方案。
>
> **原文标题**：How To Make Your Design System Documentation AI-Ready  
> **原文作者**：Luke Murphy（zeroheight 首席设计倡导者）  
> **发表平台**：Smashing Magazine  
> **发布日期**：2026 年 12 月 8 日（原文及[刊物文章索引](https://www.smashingmagazine.com/articles/)均已核实）  
> **原文链接**：[阅读全文](https://www.smashingmagazine.com/2026/12/how-make-design-system-documentation-ai-ready/)  
> **阅读时间**：11 分钟，免费阅读。原文由 zeroheight 支持发表。

当我们把一套组件库交给 Coding Agent，为什么它仍然会设计出完全不符合预期的界面？

这个问题有时并不是模型的审美不好，而是工程系统从来没有把审美判断转化成清晰的约束。设计稿中显而易见的关系、团队口头达成的共识、资深设计师不假思索的选择，都可能没有进入 Agent 实际能够访问的信息空间。

## 一、原文摘要：从文档可读到任务可完成

Murphy 开发了 DS ARC，用 Agent 对设计系统文档进行任务测试。约一千次运行后，作者发现问题经常出在内容，而非接入方式。

测试通过普通 HTTP 获取最多 40 页文档，考查组件选择、Props、Token、键盘操作等八类任务。主要故障包括信息缺失、回答不稳定、缺乏来源支持。四套系统的早期试验中，三套无法回答一个 Props 问题。

作者建议把接口信息从代码生成到文档，明确规则的约束等级，并补充非法组合及键盘行为。另一个重要观察是，两套文档的结构可读性评分分别为 56% 和 44%，却都完成了八项任务。结构评分不是任务成功的充分代理指标。

维护方面，作者正在尝试让 Agent 监测设计稿和代码的变化、起草文档更新；出现冲突时停止并报告，而非自行选择真相。

**证据边界**：上述结果来自作者自己的工具与有限页面样本。边缘评分在重跑时存在波动，且文章有商业赞助，不宜视为独立行业基准。[原文](https://www.smashingmagazine.com/2026/12/how-make-design-system-documentation-ai-ready/)提供了完整方法与实例。

---

## 二、译者观察：设计系统需要从资产库变成决策系统

以下内容是面向独立开发者的工程延伸，不是原作者的实验结论。

过去设计系统解决的是人和人之间的协作：设计师建立规范，开发者根据已有经验选组件。现在 Coding Agent 也成为规范的消费者，设计系统应当承担额外的责任：为自动化实现提供可追溯的决策依据。

这并不意味着把每一条审美原则变成硬规则。恰恰相反，我们应区分四类知识：

| 知识 | 示例 | 验证手段 |
| --- | --- | --- |
| 组件契约 | 属性类型、枚举、默认值 | TypeScript、单元测试 |
| 视觉约束 | 间距、字号、层级关系 | Token 检查、截图比较 |
| 交互约束 | 键盘操作、焦点恢复 | 浏览器端行为测试 |
| 设计判断 | 页面是否简洁、信息是否突出 | 人工评审、任务测试 |

越接近确定性规则，越适合交给程序验证。越接近复杂的审美判断，越需要参考案例和人工反馈。不要让一个 LLM 评分替代全部验收。

## 三、一个可以落地的 Design Contract

以一个面向多个工具站复用的搜索组件为例。假设我们发现 Agent 经常生成多个相互竞争的搜索入口，或者在用户尚未输入关键词时发起请求。

可以先写一个轻量契约。以下是译者自拟示例，不是 DSDS 官方格式：

```yaml
id: search-entry
version: 1
rules:
  - id: SEARCH-01
    level: must
    statement: 每个主任务区域只设置一个主要搜索入口
    verification: visual-review
  - id: SEARCH-02
    level: must-not
    statement: 空查询不得发起搜索请求
    verification: integration-test
  - id: SEARCH-03
    level: should
    statement: 有历史记录时优先提供最近使用的查询
    verification: manual-review
exceptions:
  - 管理后台的独立筛选区域不属于主任务区域
```

它有三个工程价值：规则可以版本化；失败可以关联到具体规则 ID；不同的验证方法可以独立演进。

当 Agent 提交一个新页面时，不必要求它输出笼统的自我评价，而是要求给出对应规则的证据，例如测试结果、截图位置或需要人工确认的例外。

如果发现规则妨碍了正确的设计，应当修改契约而不是让 Agent 静默绕过它。这样才能把例外转化为下一次开发可以利用的知识。

## 四、把设计评审变成可累积的工程资产

我会在个人 Agent 工作台或 DeepSeek Harness 中增加一个 Design Review Skill。它不负责直接生成界面，而是为设计、实现和验收三个阶段提供不同的上下文。

实现前，检索当前产品的设计规范、组件用法及典型页面；实现后，从浏览器采集关键视口截图，运行确定性检查，并指出需要人判断的问题。

评审结束时，将反复出现的问题整理成候选规则，但不自动提升为全局规范。例如某个游戏站采用高饱和色彩并不代表面向专业用户的数据工具也应该如此。每条规则需要记录作用域、例外和证据，避免把一次局部判断错误推广到全部网站。

建议工作流：

```text
Design brief
  -> Retrieve scoped design contracts
  -> Implement with Coding Agent
  -> Run browser and contract checks
  -> Human review of unresolved decisions
  -> Propose rule updates
  -> Approve and version
```

其中最后一步尤为重要：不是每条反馈都值得长期保存。只有具有重复价值、能够界定适用范围的判断，才应该进入共享规则库。

## 五、Agent Readiness Checker 的新方向

对于 Agent Readiness Checker，可以增加 Design System Readiness Audit 模块。与单纯检查 llms.txt 或 MCP 是否存在相比，这个模块可以把重点放到实际任务成功率。

第一阶段不必做一个覆盖所有设计系统的爬虫。先允许用户输入一个公开的组件文档 URL，再运行少量可验证任务，例如：

- 按需求选择组件，并提供原始文档依据。
- 根据文档生成合法组件配置，交给类型检查器验证。
- 生成一个交互组件，检查焦点与键盘行为是否符合已声明的契约。

报告将「是否获取到文档」「能否找到答案」「答案能否通过验证」分开呈现。文档未声明的规则应标为未知，不应直接推断为错误实现。

对于独立开发者，一个更容易验证的 MVP 是在自己的两三个项目里使用这套检查器，观察它是否减少反复设计修改的时间。没有实际收益之前，不必扩大产品范围。

## 六、三个可以实施的小实验

| 实验 | 对照条件 | 评价指标 |
| --- | --- | --- |
| 规则表达 | 普通设计描述 vs. 带约束等级的契约 | 违规比例、人工修改次数 |
| 上下文获取 | 整库文档 vs. 任务相关规则检索 | 完成率、输入 Token、耗时 |
| 反馈沉淀 | 每次独立评审 vs. 版本化规则复用 | 重复问题比例、返工时间 |

使用同一模型、相同任务和固定版本的组件库。每种方案可以先测试十个任务，保存截图、执行轨迹和人工验收结论；样本不足时仅把结果作为探索性数据，不宣称普遍效果。

如果实验发现规范越多反而让 Agent 越不稳定，应当优先排查规则冲突、检索噪声和不适用的约束，而不是继续堆叠 Prompt。

## 结语

AI 降低了实现设计的成本，也使那些原本依赖隐性知识的设计决策暴露出来。

真正值得建设的不是一个越来越长的设计提示词，而是可以被检索、执行、验证和修正的设计知识体系。它既能帮助 Agent 生成更一致的产品，也能帮助开发者明确自己究竟在追求怎样的设计质量。

对于维护多个产品的独立开发者，这可能比再增加一套组件库更有长期价值。

---

延伸资源：[Design System Documentation Spec](https://designsystemdocspec.org/)（社区草案）；[Smashing Magazine 原文](https://www.smashingmagazine.com/2026/12/how-make-design-system-documentation-ai-ready/)。
