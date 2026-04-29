# CLAUDE.md

本文件是本仓库的 Claude Code / 编程 agent 工作规范。开始修改代码前请先阅读并遵守。

## 项目结构

- `jushi_agent/`：Next.js Web 前端与 API proxy。
- `jushi_backend/`：FastAPI 后端服务。
- `mobile/jushi_mobile/`：Expo / React Native 移动端。
- `docs/`、`文档/`：项目文档与归档资料。

## 工作原则

1. 先读代码，再修改。不要基于猜测改文件。
2. 保持改动最小，优先解决用户明确提出的问题。
3. 不做无关重构，不批量格式化全项目。
4. 不提交本地运行环境、缓存、日志、构建产物或个人配置。
5. 发现历史遗留问题时，先说明风险；除非用户要求，不要顺手扩大范围。
6. 任何涉及认证、token、API key、密码、重置链接、用户隐私的日志都应避免输出敏感值。

## 本地环境与不可提交内容

不要提交以下内容：

- `.env`、`.env.*`，但 `.env.example` 可以提交。
- `.claude/settings.local.json`。
- `node_modules/`、`.next/`、`dist/`、`build/`。
- Python 虚拟环境：`.venv/`、`.venv*/`、`jushi_backend/.venv*/`。
- 运行日志、临时输出、调试产物、压缩包。

注意：`jushi_backend/.venv` 历史上曾被 git 跟踪。如果它在工作区显示大量删除 diff，不要把它混入功能提交；应作为单独的环境清理事项处理，并先征求用户确认。

## 后端规范

- 后端目录：`jushi_backend/`。
- Python 版本以 `jushi_backend/.python-version` 为准，当前为 `3.12.10`。
- 本地运行优先使用项目虚拟环境，例如 `.venv312`，但不要把虚拟环境提交到 git。
- 启动命令：

```bash
cd jushi_backend
JWT_SECRET=dev-jwt-secret JWT_REFRESH_SECRET=dev-refresh-secret ENCRYPTION_SECRET=dev-encryption-secret .venv312/bin/python start.py
```

- 健康检查：

```bash
curl -sS http://127.0.0.1:8080/api/v1/health/
```

- `JWT_SECRET`、`JWT_REFRESH_SECRET`、`ENCRYPTION_SECRET` 是必需配置。测试时可用临时环境变量，禁止把 dev 密钥写入 `.env` 或代码。
- 对重型/可选依赖保持运行时懒加载，例如 `llama_index`、语音、YouTube、OSS、Agent 相关依赖。缺少可选依赖时，应让对应功能返回清晰错误，不应拖垮整个 FastAPI 启动。
- 不要把真实运行错误都伪装成“缺少依赖”。导入缺失可返回 503；初始化或配置错误应保留 500 或明确日志。
- 后端路由聚合要避免在包 `__init__` 中强制导入可选重依赖模块。

## Web 前端规范

- Web 目录：`jushi_agent/`。
- 常用命令：

```bash
cd jushi_agent
npm run lint
npm run build
npm test
```

- Next.js 页面和组件优先保持现有风格，不引入新的状态管理库。
- 修 React hook dependency warning 时，优先使用 `useCallback` / `useMemo` 保持依赖正确，不要用空依赖数组掩盖 stale closure。
- API proxy、AuthService、认证/管理页面中禁止打印完整 token、密码、重置链接、邮箱、用户 identifier、完整后端 URL query、响应正文片段。
- MongoDB / mongoose 连接缓存应保持单例语义，避免热重载下重复连接。

## Mobile 规范

- Mobile 目录：`mobile/jushi_mobile/`。
- 常用命令：

```bash
cd mobile/jushi_mobile
npm run lint
npm start
```

- 如果 `node_modules` 不存在，不要假设 lint/build 可运行；先向用户说明依赖缺失。
- 类型收窄优先使用明确 payload 类型或 `unknown`，避免继续扩大 `any`。
- 修改移动端交互逻辑后，优先验证：登录态失效、会话切换、日程删除部分失败、表单保存失败等边界。

## 验证要求

按修改范围选择最小可行验证：

- 后端：导入检查、健康检查、相关 endpoint 的成功/失败路径。
- Web：`npm run lint`，必要时 `npm run build`，并尽量浏览关键页面。
- Mobile：`npm run lint` 或说明依赖缺失；涉及 UI 的改动要说明未能实际点击时的限制。

如果验证失败，要区分：

1. 本次改动引入的问题。
2. 仓库既有 lint debt / 缺依赖 / 环境问题。

不要声称未执行过的验证已经通过。

## Git 与提交规范

- 提交前必须检查 staged 内容：

```bash
git diff --cached --name-status
git diff --cached --stat
```

- 只暂存与任务相关的代码文件。
- 不要提交 `.venv` 删除、`.claude/settings.local.json`、运行日志、构建产物。
- 未经用户明确要求，不要 push、不要创建 PR、不要改写历史。
- commit message 用简短英文或中文均可，但要准确描述目的。

## 安全规范

- 禁止把密钥、token、cookie、JWT、密码、重置链接写入日志、异常响应或测试快照。
- 对用户输入、上传文件路径、外部 API 响应保持边界校验。
- 文件路径处理必须防止目录穿越。
- 不要绕过认证/权限检查来“方便测试”。
- 发现潜在安全问题时，优先做最小修复并明确说明影响范围。
