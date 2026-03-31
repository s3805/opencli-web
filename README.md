# OpenCLI Studio

把命令行能力变成网页工作台，无需记命令，用鼠标操作即可。

---

## 功能概览

| 功能 | 说明 |
|------|------|
| 微信公众号下载 | 粘贴文章链接，一键下载为 Markdown |
| 通用命令工作台 | 点选命令 → 填参数 → 执行，涵盖数十个平台 |
| 系统诊断 | 查看 opencli 健康状态 |

---

## 快速开始

### 环境要求

- **Node.js**（v18 以上）
- **opencli**（全局安装）
- **opencli Daemon**（后台服务，必须运行）

### 第一步：安装 opencli

```bash
npm install -g @jackwener/opencli
```

### 第二步：启动 Daemon

```bash
opencli daemon
```

> 如果提示端口被占用，先 `opencli daemon stop`，再重新启动。

### 第三步：安装浏览器扩展（可选但推荐）

下载 Chrome 扩展：https://github.com/jackwener/opencli/releases

扩展用于传递浏览器登录态，否则部分需要登录的命令无法使用。

### 第四步：启动网页服务

```bash
cd opencli-web
node server.js
```

然后打开浏览器访问：**http://localhost:3210**

---

## 各功能说明

### 1. 微信公众号下载

在左侧选择「微信公众号下载」，粘贴公众号文章链接（如 `https://mp.weixin.qq.com/s/xxx`），点击「下载文章」即可。

下载后的文件保存在 `downloads/weixin/` 目录下，可直接点击文件列表打开。

### 2. 通用命令工作台

左侧切换到「通用命令工作台」，界面分为：

- **分类 Tab**（资讯 / 搜索 / 金融 / 创作 / 效率）—— 筛选命令
- **命令卡片** —— 点击选择具体命令
- **参数表单** —— 填入参数后实时预览完整命令
- **执行** —— 点按钮运行，结果显示在右侧

**参数说明：**

| 参数 | 含义 |
|------|------|
| 数量限制 | 返回多少条结果 |
| 搜索关键词 | 搜索时输入的词 |
| 文章/内容链接 | 完整 URL |
| 用户名 / ID | 目标用户名或 ID |
| 内容 ID | 具体内容 ID |

留空即不传该参数。

### 3. 系统诊断

查看 opencli 三个核心组件状态：

- **Daemon**：后台服务是否运行
- **Extension**：Chrome 扩展是否连接
- **Connectivity**：浏览器连通性

> 如果 Daemon 状态异常，运行 `opencli daemon` 重新启动。
> 如果 Extension 未连接，确认 Chrome 扩展已安装并开启。

---

## 命令列表（部分）

| 平台 | 支持的操作 |
|------|------------|
| 知乎 | 搜索、热榜、问题详情、下载文章 |
| 微信公众号 | 下载文章 |
| Bilibili | 视频下载、评论、动态、热门搜索 |
| Twitter/X | 发推、时间线、搜索、点赞、下载媒体 |
| Reddit | 热帖、搜索、用户主页 |
| 微博 | 首页动态、热搜、用户资料 |
| 小红书 | 搜索、笔记详情、创作者数据 |
| 抖音 | 视频列表、用户资料、热度数据 |
| YouTube | 频道信息、搜索、视频字幕 |
| Medium | 搜索、用户文章、热门 Feed |
| V2EX | 热帖、最新、用户发帖 |
| 雪球 | 股票行情、搜索、热帖、自选股 |
| Hacker News | 热门、最新、提问、职位 |
| ArXiv | 搜索论文、查看论文详情 |
| Wikipedia | 搜索词条、随机条目 |
| Notion | 读取页面、写入、导出 |
| Obsidian | 笔记管理、搜索 |

完整命令列表（391 条）可在网页的「命令总表」按钮中查看。

---

## 常见问题

**Q: 提示 "Daemon 未连接" 怎么办？**
```bash
opencli daemon
```

**Q: 微信公众号下载失败？**
确认微信文章链接完整且可公开访问，部分需登录的内容无法下载。

**Q: 命令执行时报错 "invalid URL"？**
检查链接是否以 `https://` 开头，不要重复填写协议头。

**Q: 想查看完整命令清单？**
在「通用命令工作台」中点击右上角「命令总表」按钮。

---

## 目录结构

```
opencli-web/
├── opencli/         ← opencli 核心包
├── public/          ← 网页界面（无需修改）
├── downloads/       ← 下载文件存放目录
│   └── weixin/      ← 微信公众号下载目录
├── server.js        ← 服务端（无需修改）
├── package.json
└── README.md        ← 本文件
```

---

## 更新 opencli

```bash
npm install -g @jackwener/opencli
# 重启 server.js（Ctrl+C 停止后重新 node server.js）
```

---

有问题欢迎反馈。
