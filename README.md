<div align="center">
  <a href="https://anandtian.top/" target="_blank">
    <img src="./public/logo.png" alt="Anton Website Logo" width="76" height="76" />
  </a>

  <h1>Anton Website · Frontend</h1>

  <p>
    <strong>一座克制、细腻、持续生长的个人数字花园与内容空间</strong><br />
    集博客随笔、项目作品、游戏番剧书架、旅行足迹地图、在线简历、13 款内置街机小游戏与全功能 RBAC 后台于一体
  </p>

  <p>
    <strong>简体中文</strong> · <a href="./README.en.md">English</a> · <a href="https://anandtian.top/" target="_blank">在线访问 anandtian.top ↗</a>
  </p>

  <p>
    <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19.3-149ECA?style=flat-square&logo=react&logoColor=white" alt="React 19" /></a>
    <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 6" /></a>
    <a href="https://vite.dev/"><img src="https://img.shields.io/badge/Vite-8.4-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 8" /></a>
    <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" /></a>
    <a href="https://mui.com/"><img src="https://img.shields.io/badge/MUI-9.6-007FFF?style=flat-square&logo=mui&logoColor=white" alt="MUI 9" /></a>
    <a href="https://tanstack.com/query"><img src="https://img.shields.io/badge/TanStack_Query-5-FF4154?style=flat-square&logo=reactquery&logoColor=white" alt="TanStack Query 5" /></a>
    <a href="https://zustand-demo.pmnd.rs/"><img src="https://img.shields.io/badge/Zustand-5-443E38?style=flat-square" alt="Zustand 5" /></a>
  </p>
</div>

---

## ✨ 核心亮点

### 🎨 设计语言与微交互
- **统一的大厂级设计系统**：基于编辑风 Bento 网格、暖白纸感 / 曜石暗黑双主题与精细化 `4px` 圆角阶梯（卡片 `12px`、按钮 `8px`、弹窗 `16px`），全站公共页、阅读页、状态页与管理台共享统一视觉 Token。
- **光波换肤动效**：基于原生 `View Transitions API` + `clip-path: circle()`，从点击坐标向外扩散完成丝滑的明暗主题切换。
- **灵动导航体验**：随滚动平滑收缩的悬浮毛玻璃导航胶囊、跟随当前路由滑动的高亮指示器、顶部进度条与丝滑卡片悬浮微光（Spotlight）。

### 🌌 访客外观实验室（本地偏好持久化）
右上角内置**外观设置面板**，所有偏好持久化于 `localStorage` 并在首帧绘制前完成零闪烁注入：
- **6 种按需懒加载动态背景**：
  - `星网吸附 Constellation`（默认）— 粒子引力吸附与近邻连线
  - `实时天象 Live Sky` — 根据当地真实日出日落时间、太阳高度角与实时天气动态渲染昼夜天光与雨雪云层
  - `交互点阵 Dot Matrix` — 光标涟漪推斥波纹
  - `极光流光 Aurora` — 柔和缓慢漂移的极光渐变幕
  - `浮光萤火 Fireflies` — 轻盈漂浮的微光粒子
  - `纯净模式 Clean` — 极简无动态背景
- **精细开关控制**：自动日出日落昼夜换肤、背景光标微光开关、毛玻璃卡片质感、减弱动画模式（同步响应系统 `prefers-reduced-motion`）。

### 🖼️ 知乎风 FLIP 无缝看图灯箱
- 零第三方灯箱依赖，纯手写 **FLIP（First-Last-Invert-Play）** 原位放大与归位动效。
- 支持**以光标为锚点的鼠标滚轮无级缩放（100% – 500%）**、拖拽平移、多图画廊切换与键盘快捷键（`Esc` / `←` / `→`）。

### 🌤️ 实时天气与未来 7 天温度趋势
- 接入 [Open-Meteo](https://open-meteo.com/)，在首页 Bento 卡片内呈现当前实况、日出日落与平滑**双贝塞尔 SVG 7 日高低温趋势图**。
- **三级定位兜底机制**：手动一键 GPS 精确定位 → 零弹窗 IP 地理定位 → 默认城市兜底，兼顾手机端体验与隐私友好。

### 🗺️ 交互式旅行足迹地图（`/places`）
- 手写惯性拖拽与缩放瓦片地图，支持暗黑模式自适应滤镜、坐标照片聚合标记、平滑飞镜定位与地点详情抽屉。

### 🕹️ 内置 13 款轻量化街机与 3D 小游戏（`/arcade`）
全部游戏均按路由懒加载，配备 **Web Audio API 实时合成音效**、`canvas-confetti` 胜利彩带与本地最佳成绩记录：

<details>
<summary><strong>点击展开全部 13 款内置游戏清单</strong></summary>

| 游戏 | 类型 | 亮点实现 |
| :--- | :--- | :--- |
| **破晓海湾 · 极速跨海 (Dawn Bay)** | 3D 竞速 | WebGPU/WebGL 双渲染 + Rapier 物理、5 赛道 / 8 模式 / 12 关战役、KTX2 贴图与独立资产托管 |
| **2048** | 益智合成 | 流畅滑块合并、触控手势与最高分记录 |
| **霓虹贪吃蛇 (Neon Snake)** | 经典街机 | 霓虹拖尾 Canvas 渲染、速度递进 |
| **经典扫雷 (Minesweeper)** | 逻辑推理 | 多难度切换、首击保护、旗标计数 |
| **物理合成球 (Drop Merge)** | 物理休闲 | 基于 `matter-js` 刚体物理引擎的合成玩法 |
| **俄罗斯方块 (Tetris)** | 经典消除 | 幽灵落点预览、下一个方块队列与计分升级 |
| **霓虹打砖块 (Neon Breakout)** | 动作弹球 | 粒子破碎特效、多排彩色砖块 |
| **3D 记忆翻牌 (Memory Flip)** | 记忆配对 | CSS 3D 透视翻转、最少步数统计 |
| **反应力测试 (Reaction Test)** | 极速测试 | 5 轮毫秒级采样与均值评级 |
| **人机五子棋 (Gomoku AI)** | 棋类博弈 | 3 档难度 AI（启发式评分与进攻防守权重） |
| **Flappy 穿梭 (Flappy Orb)** | 敏捷闯关 | 丝滑重力物理与动态管道节奏 |
| **烧脑推箱子 (Sokoban)** | 经典解谜 | 精选 12 关 BFS 算法验证有解关卡 + 悔步栈 |
| **复古太空射击 (Space Invaders)** | 复古弹幕 | 阵型推进、掩体护盾与波次升级 |

</details>

### 📚 全站内容模块与 RBAC 管理后台
- **完整内容矩阵**：首页 Bento 看板、帖子文章（Tiptap 3 富文本 + `lowlight` 代码高亮）、项目作品、游戏与番剧书架、在线简历（富文本 + `react-pdf` 在线预览与 PDF 下载）。
- **双语路由**：完整中文 `/` 与英文 `/en/...` 路由体系，一键无缝切换。
- **权限化管理后台（`/manage`）**：基于 RBAC 细粒度权限控制，涵盖个人资料、菜单树、角色权限、文章、项目、书架、足迹、技能、Logo 跑马灯与简历的完整 CRUD 与图片裁剪上传。

---

## 🧱 技术栈

| 分类 | 核心选型 |
| :--- | :--- |
| **核心框架** | React 19.3 · TypeScript 6.0 · Vite 8.4 · React Router 8 |
| **UI 与样式** | MUI 9 (`@mui/material` / `@mui/x-tree-view`) · Tailwind CSS 4 · Emotion |
| **状态与请求** | Zustand 5 · TanStack Query 5 · Axios |
| **富文本与文档** | Tiptap 3 · lowlight · marked · react-markdown · DOMPurify · react-pdf (`pdfjs-dist`) |
| **动效与交互** | View Transitions API · Canvas 2D · `matter-js` · `canvas-confetti` · Swiper 14 · `react-easy-crop` |

---

## 🗂️ 目录结构

```text
src/
├── api/                 # Axios 实例、媒体地址拼装与全站 TypeScript 类型定义
├── components/
│   ├── arcade/          # 街机舞台框架与 12 款懒加载小游戏实现
│   ├── background/      # 6 套动态背景引擎（Constellation / Live Sky / DotGrid / Aurora / Fireflies）
│   ├── manage/          # 后台通用控件（RecordList / EntryList / MenuTree / ImageQueue / IconPicker）
│   └── *.tsx            # 全局通用组件（PageHeader / SearchField / ImageLightbox / WeatherNow / PlaceMap 等）
├── hooks/               # 权限判断 usePermission、天气与定位 useWeather
├── i18n/                # 中英双语词典与本地化路由工具
├── layouts/             # SiteShell 主壳（悬浮导航、外观面板、主题切换、全局灯箱与页脚）
├── pages/
│   ├── manage/          # /manage 后台各业务面板与统一登录门禁
│   └── *.tsx            # 公开站页面（Home / Posts / Projects / Shelf / Places / Arcade / Resume / 403 / 404）
├── router/              # 中英双语路由与懒加载分包配置
├── store/               # Zustand 持久化状态（外观偏好 / 街机纪录 / 认证 / 灯箱 / 全局提示）
├── styles/              # 全局样式令牌、字体变量、View Transitions 与卡片微光样式
├── utils/               # 天文昼夜计算、地理定位、图片裁剪、街机音频合成、分页与格式化工具
└── providers.tsx        # MUI 双主题配置、组件全局覆写与 React Query / Snackbar 容器
```

---

## 🚀 本地开发

### 环境要求
- **Node.js** `>= 20`（推荐配合 **pnpm**）
- 配套后端服务 [`anton-website-backend`](../anton-website-backend)（Express 5 + Prisma + MySQL，默认监听 `http://127.0.0.1:3000`）

### 安装与启动

```bash
# 1. 安装依赖
pnpm install

# 2. 启动本地开发服务器（默认端口 5173，支持局域网访问）
pnpm dev
```

启动后访问 `http://localhost:5173`。

### 开发代理配置

[`vite.config.ts`](./vite.config.ts) 默认会将 `/api` 与 `/uploads` 代理至 `http://127.0.0.1:3000`。如需指向远端或自定义端口，可在项目根目录创建 `.env.development`（不会提交至仓库）：

```env
API_PROXY_TARGET=http://127.0.0.1:3000
# 可选：指定本地「破晓海湾」部署包目录（默认自动寻找 ../破晓海湾-部署包）
DAWN_BAY_DIR=D:/Study/FrontEndStudy/破晓海湾-部署包
```

| 代理 / 挂载路径 | 默认目标 | 用途 |
| :--- | :--- | :--- |
| `/api` | `http://127.0.0.1:3000` | 后端 REST API 接口 |
| `/uploads` | `http://127.0.0.1:3000` | 上传的图片、封面与 PDF 静态资源 |
| `/games/dawn-bay/` | `../破晓海湾-部署包`（仅开发态） | 本地零拷贝挂载 3D 赛车静态部署包（不进入 Git 与 `dist/`） |

### 常用命令

| 命令 | 说明 |
| :--- | :--- |
| `pnpm dev` | 启动 Vite 开发服务器（HMR 热更新） |
| `pnpm build` | 执行 TypeScript 类型检查（`tsc -b`）并构建生产产物至 `dist/` |
| `pnpm preview` | 本地预览 `dist/` 生产构建结果 |
| `pnpm lint` | 使用 ESLint 校验全项目代码规范 |

---

## 📦 生产构建与部署

本项目构建产物为纯静态单页应用（SPA），推荐通过 **Nginx** 托管 `dist/` 并将 `/api` 与 `/uploads` 反向代理至 PM2 托管的 Node.js 后端：

```nginx
server {
    listen 443 ssl http2;
    server_name anandtian.top;

    root /var/www/anton-website-frontend/dist;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /uploads/ {
        proxy_pass http://127.0.0.1:3000;
    }

    # 独立托管 3D 赛车静态资产（与前端发布目录解耦，避免每次发版重传）
    location ^~ /games/dawn-bay/ {
        root /var/anton-website-frontend;
        index index.html;
        try_files $uri $uri/ =404;

        location ~* \.wasm$ { types { application/wasm wasm; } expires 30d; }
        location ~* \.ktx2$ { types { image/ktx2 ktx2; } expires 30d; }
        location ~* \.glb$  { types { model/gltf-binary glb; } expires 30d; }
        location ~* \.gltf$ { types { model/gltf+json gltf; } expires 30d; }
        location ~* \.(js|css|png|jpg|bin)$ { expires 7d; }
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

---

<div align="center">
  <p>Crafted with care by <strong>Anton Huang</strong> · <a href="https://anandtian.top/" target="_blank">anandtian.top</a></p>
</div>
