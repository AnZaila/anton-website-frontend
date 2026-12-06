# Anton 个人网站

个人主页。访客可以看介绍、技术栈、帖子、项目、游戏、番剧和简历。站长在「管理」里用密钥登录后自己维护这些内容。简历可以上传 PDF，也可以在编辑器里写。

后端仓库：`anton-website-backend`。先把它跑在 `3000` 端口。

```bash
pnpm install
pnpm dev
```

打开 `http://127.0.0.1:5173`。开发时 `/api` 和 `/uploads` 会代理到后端。

本地管理密钥写在后端的 `config/.env.development`，默认是 `anton-dev-key`。
