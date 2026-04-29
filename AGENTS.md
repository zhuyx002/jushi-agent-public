# AGENTS.md

面向所有自动编程 agent 的项目规范。无论使用 Claude、Codex、Cursor、Qoder 或其他 coding agent，都应先阅读本文件再修改代码。

## 快速理解项目

本仓库包含三个主要应用：

| 路径 | 说明 |
| --- | --- |
| `jushi_agent/` | Next.js Web 前端与 API proxy |
| `jushi_backend/` | FastAPI 后端 |
| `mobile/jushi_mobile/` | Expo / React Native 移动端 |

不要在不了解对应子项目结构的情况下跨目录修改。

## 修改边界

- 用户只要求前端时，默认只改 `jushi_agent/` 或 `mobile/jushi_mobile/`。
- 用户只要求后端时，默认只改 `jushi_backend/`。
- 需要跨端联动时，先说明 API 契约变化，再同步修改调用方。
- 不要顺手修全仓库 lint warning、格式化全仓库或做大规模重构。

## 不要提交的内容

以下内容属于本地环境或运行产物，禁止进入提交：

- `.env`、`.env.*`，除 `.env.example` 外。
- `.claude/settings.local.json`。
- `node_modules/`、`.next/`、`.next_stale_*/`、`dist/`、`build/`。
- `.venv/`、`.venv*/`、`jushi_backend/.venv*/`、`venv/`、`env/`。
- `nohup.out`、临时输出、日志、压缩包。

特别注意：`jushi_backend/.venv` 可能是历史已跟踪文件。若看到海量删除 diff，不要把它混入功能提交；单独向用户说明并等待确认。

## 后端规则

- Python 版本：看 `jushi_backend/.python-version`。
- 虚拟环境可用 `.venv312`，但不能提交。
- 后端启动依赖安全配置：`JWT_SECRET`、`JWT_REFRESH_SECRET`、`ENCRYPTION_SECRET`。
- 可选重依赖应懒加载：知识库/RAG、语音识别、YouTube 摘要、OSS、Agent 工具等。
- 缺可选依赖时，相关功能应返回清晰 503；基础服务不应启动失败。
- 非导入类初始化错误不要伪装成缺依赖；应记录日志并保留 500 或明确错误。
- 包 `__init__.py` 不应强制导入会触发重依赖的模块。

后端常用验证：

```bash
cd jushi_backend
JWT_SECRET=test JWT_REFRESH_SECRET=test ENCRYPTION_SECRET=test .venv312/bin/python -c "import app.main; print('ok')"
curl -sS http://127.0.0.1:8080/api/v1/health/
```

## Web 前端规则

- 目录：`jushi_agent/`。
- 使用现有 Next.js、React、Tailwind、Radix UI 风格。
- 不引入新状态管理或 UI 框架，除非用户明确要求。
- React hook dependency warning 不能用禁用规则糊弄；优先调整依赖或 `useCallback`。
- 认证、API proxy、管理后台相关日志不能包含敏感数据。
- 避免打印：token、JWT、密码、邮箱、用户名 identifier、重置链接、完整 backend URL query、响应正文片段。

Web 常用验证：

```bash
cd jushi_agent
npm run lint
npm run build
npm test
```

如果 lint 失败，要说明是本次新增还是既有问题。

## Mobile 规则

- 目录：`mobile/jushi_mobile/`。
- 使用现有 Expo Router / React Native 风格。
- 尽量用具体类型替代 `any`；无法确定外部 payload 时用 `unknown` 再归一化。
- 涉及聊天、日程、个人资料的改动，要特别注意登录态失效、部分失败、旧请求返回覆盖新状态等边界。

Mobile 常用验证：

```bash
cd mobile/jushi_mobile
npm run lint
npm start
```

如果没有 `node_modules`，不要自行假设验证通过；说明依赖未安装。

## 日志与安全

- 不输出密钥、令牌、密码、重置链接、邮箱、用户 identifier、完整请求 URL query。
- 错误响应不要包含内部路径、完整上游 URL、密钥片段。
- 文件上传、文档读取、下载接口必须防目录穿越。
- 不绕过鉴权，不降低权限检查。
- 不把临时 dev secret 写入代码或 `.env`。

## 代码风格

- 保持现有风格和命名。
- 小改动优先，不为一次性逻辑抽象 helper。
- 删除无用代码可以，但不要添加“兼容占位”或“removed 注释”。
- 只在复杂逻辑处写必要注释，避免重复解释代码本身。
- 类型修复要保持运行时行为不变。

## 提交前检查

提交前必须确认：

```bash
git status --short --untracked-files=normal
git diff --cached --name-status
git diff --cached --stat
```

确认 staged 中没有：

- `.venv` / `.venv312`
- `.claude/settings.local.json`
- `.env`
- `node_modules`
- `.next`
- 日志和构建产物

## 推荐工作流程

1. 读相关文件与现有实现。
2. 明确改动范围。
3. 做最小代码修改。
4. 运行最小验证。
5. 汇报：改了什么、验证了什么、哪些失败是既有问题、还有什么风险。
