# Coolbat · 观星造物

[Coolbat](https://coolbat.xyz/) 的个人主页与博客。基于 Astro 4、Tailwind CSS 3 和 Markdown，首页展示行星插画、精选作品、最近写作和观星台，文章页保留适合阅读的窄栏。

## 本地开发

建议使用 Node.js 22（见 `.nvmrc`）；浏览器测试要求 Node.js 20 及以上。

```sh
npm ci
npm run dev
```

开发地址默认是 `http://localhost:4321`。

```sh
npm run check
npm run lint
npm run format:check
npm run build
npm run preview
```

## 浏览器回归

首次运行先安装浏览器：

```sh
npx playwright install chromium
npm run test:browser
```

测试会先构建，再启动 `127.0.0.1:4319` 上的静态预览。覆盖主题、菜单、键盘操作、无脚本与存储限制、搜索、旧文章地址、分享图和响应式布局。报告保存在 `output/playwright/`，不加入 Git。

在另一个终端运行 `npm run preview` 后，可以生成桌面、手机、平板和阅读页截图：

```sh
node scripts/capture-homepage.mjs
node scripts/capture-interior.mjs
```

预览使用其他地址时，可通过 `PREVIEW_URL` 指定。

内页截图保存在 `output/playwright/interior/`，包含作品、写作、关于和文章详情的桌面/手机双主题，以及代码块阅读截图。

作品、写作和关于页共用 `PageIntro.astro` 的星轨页头，排版位于 `src/styles/interior.css`。文章详情使用 `ArticleToc.astro` 和 `src/scripts/article.ts` 提供目录、代码复制与阅读进度；Markdown 正文和旧地址不变。

GitHub 和 X 联系方式在 `src/config.ts` 统一维护，`ContactLinks.astro`、页脚和个人结构化数据复用相同地址。

## 更新首页内容

| 内容                       | 文件                   |
| -------------------------- | ---------------------- |
| 自我介绍、行星顺序         | `src/data/home.ts`     |
| 项目名称、链接、封面、标签 | `src/data/projects.ts` |
| 站点标题、描述、社交链接   | `src/config.ts`        |
| 首页布局与动效             | `src/styles/home.css`  |
| 全站主题与字体             | `src/styles/base.css`  |

首页只展示 `featured: true` 的项目，按 `order` 升序排列，最多四个。项目不足四个时自动调整网格。

首页精选依次为 AniDiagram、HeroCards、PhraseSketch 和 Awesome DSH Plugins。Coolbat Blog 保留在全部作品中。公开项目可配置 `demo` 供访客体验，另有 GitHub 入口。PhraseSketch 标记为私有仓库，首页仅链接本站已有的预览图。

首页可在 `homeCover` 中指定独立插画。作品列表继续使用 `image` 中的原项目封面。通过 `visibility: "private"` 标识私有仓库。

## 发布文章

文章存放在 `src/content/blog/`，使用 Astro 4 的常规 content collection。示例 frontmatter：

```yaml
---
title: 文章标题
pubDatetime: 2026-09-07T12:00:00Z
description: 一句话介绍这篇文章。
tags:
  - 开发记录
draft: true
showOnHome: true
---
```

草稿完成后再设置 `draft: false`。`showOnHome` 默认 true，仅控制首页展示，不修改文章地址或其他文章列表。首页按发布日期排序，以上海时区显示日期；其他列表延续原来的更新时间排序。既有的定时发布规则含 15 分钟余量，开发模式允许预览未来文章。

原 AstroPaper 示例文章设为 `showOnHome: false`，旧地址、搜索和 RSS 入口仍保留。没有可展示的文章时显示 RSS 入口。

## 视觉资源

- `public/home/`：星空和三颗行星为离线渲染的 WebP 插画，太阳光照、轨道和大小为艺术示意。另有三个项目的 SVG 插画和保留的旧版山水图。
- `public/projects/`：真实项目封面。
- `public/fonts/`：本地 Noto Serif SC 字体子集和 OFL 许可。WOFF2 用于浏览器，TTF 用于构建分享图。
- `src/components/home/Hero.astro` 与 `src/scripts/sky/` 负责首屏。WebGL 2 绘制自转的行星与星环，Canvas 2D 绘制流星和卫星。缺少 WebGL 2 时改用 WebP 行星插画。
- 默认从土星出发，自动经过木星和海王星。拖动或手动切换行星会停止自动切换。全景观星时，左右方向键切换行星，Esc 退出。支持手动暂停与系统减少动态效果设置，离开首屏或切到后台时停止逐帧绘制。
- `src/components/home/CurrentOrbit.astro` 从观星台静态数据读取北斗七星的星点和连线。进入 `/observatory/` 才加载交互星图。
- `src/utils/og-templates/site.tsx`：使用本地字体生成 `/og.png`。

标题字体子集覆盖当前固定文案，其他字符使用字体栈回退。改动固定标题后应同步检查字形。旧版素材来源与生成提示词见 [资源记录](docs/homepage-assets.md)。

默认暗色，手动主题选择跨页保持。持续星光可暂停，并遵循系统的减少动态效果设置。

## 设计与验收

- [实施方案](docs/homepage-redesign-plan-2026-09-07.md)
- [开发与验收记录](docs/homepage-implementation-2026-09-07.md)
- [内页风格统一与联系信息](docs/interior-pages-2026-09-07.md)

## 致谢与许可

本项目基于 [Sat Naing 的 AstroPaper](https://github.com/satnaing/astro-paper) 改造，保留原项目 [MIT License](LICENSE)。Noto Serif SC 的许可单独存放在 `public/fonts/OFL-NotoSerifSC.txt`。

## 线上构建

`main` 分支推送至 GitHub 后，由 Cloudflare Pages 的 `coolbatblog` 项目自动执行 `npm run build` 并发布 `dist`。使用 Node.js 22。通过 Pages 部署记录核对提交和正式域名，根域为 `coolbat.xyz`。Cloudflare 的单一重定向规则将 `www.coolbat.xyz` 以 301 跳转至 `https://coolbat.xyz`，保留路径和查询参数。旧 Vercel 项目的自动部署在 `vercel.json` 中关闭。

## 中文互动演示

`/posts/x-growth/` 沿用文章集合的日期、标题、来源与站内入口，正文由 `src/layouts/XGrowth.astro` 和 `src/data/x-growth.json` 渲染。曲线取自原作者公开 SVG 的纵坐标，单位为原图坐标的十分之一。可使用方向键、触摸滑动或目录翻页，禁用脚本时展示连续全文。
