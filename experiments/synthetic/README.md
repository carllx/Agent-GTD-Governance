# 最小可复跑研究资产（候选；不等于产品）

本目录只整理 #10 已实际复跑的5个原始资产及一个统一测试入口；其他历史证据固定留在原 PR，不删除、不重写，不将历史缺陷 mock 晋级。

```sh
node experiments/synthetic/run-synthetic-checks.mjs
```

无第三方依赖。不连接真实账号，不发提醒，不修改任务。固定夹具逐字一致时，预期五组合成检查：29/29（小样内置）、16/16（独立组合）、15/15（周回顾）、8/8（附加）、33/33（同步门槛），总101/101；任何缺组、数量变化、夹具不一致或失败应非零退出。实际研究主 Agent 和独立专家已在 V8 运行原函数，101/101；聚合判断另核验3个反例（夹具不一致/缺组/失败项均拒绝）。独立专家随后在云电脑 Node v24.24.0、仅复制7个公共合成文件的 `/tmp` 隔离目录中实际运行上述入口：7个 Git blob SHA 全匹配，退出码0、fixtureExact=true、101/101、ok=true。另仅在临时夹具末尾增加一个空格：仍101/101但 fixtureExact=false、ok=false，实际退出码1；随后恢复原字节。不把 V8 或 Node CLI 合成测试等同实际 UI/同步/设备测试。

电脑浏览器可本地打开 [GTD-03-projection-v1.html](GTD-03-projection-v1.html)，纯虚构，当前只证明函数级逻辑；真实拖拽、触控、resize、权限、远端条件写、同步和提醒尚未验收。

- 现行决策以根目录 [AGENTS.md](../../AGENTS.md) 和 [主线 #8](https://github.com/carllx/Agent-GTD-Governance/issues/8) 最新用户明确决定为准。原型不是最终平台；Notion/Obsidian路线二选一，拒绝每日生成 HTML。
- [原始 #10 证据](https://github.com/carllx/Agent-GTD-Governance/tree/70e02100f2f8cd8587868d05d2c56944f176e/experiments/synthetic) 保留所有阶段审查与方法卡，非现行选型指令。
- [#7 历史生命周期 mock](https://github.com/carllx/Agent-GTD-Governance/pull/7) 仍有已知硬截止/空写缺陷，仅研究证据，不进入此候选。当前晋级边界及下一步见 [#14](https://github.com/carllx/Agent-GTD-Governance/issues/14)。
