# 情绪管理系统 (EmotionBuildByPigFrontend)

一个基于 **AI 人脸情绪识别**的情绪追踪与管理系统。用户可以每日打卡记录情绪、上传照片进行 AI 自动情绪分析、管理日常行动任务，并通过图表直观了解情绪变化趋势。

项目包含两个子项目：**微信小程序端**（用户端）和 **Web 管理后台**（管理端）。

---

## 📁 项目结构

```
EmotionBuildByPigFrontend/
├── mini-program/          # 微信小程序 — 用户端
│   ├── src/
│   │   ├── api/           # 接口封装（情绪 / 认证 / 学校组织）
│   │   ├── components/    # 公共组件（自定义导航栏 AppNavBar / CustomToast）
│   │   ├── constants/     # 常量（情绪图标统一配置）
│   │   ├── pages/
│   │   │   ├── index/     # 首页（欢迎页 + 情绪打卡日历）
│   │   │   ├── calendar/  # 情绪记录（周统计图表 + 历史列表）
│   │   │   ├── action/    # 行动管理（7 种行动类型）
│   │   │   ├── login/     # 登录 / 忘记密码
│   │   │   └── profile/   # 个人中心（个人信息 / 面部信息 / 设置）
│   │   ├── static/        # 图标资源（情绪 / TabBar / 行动类型）
│   │   └── utils/         # 工具函数（HTTP 封装）
│   ├── pages.json         # 路由 + TabBar 配置
│   └── manifest.json      # 应用配置
│
├── pig-ui/                # Web 管理后台 — 管理员端
│   └── src/               # Vue 3 + Element Plus 管理面板
│
└── README.md
```

---

## 🎭 小程序端 (`mini-program`)

### 技术栈

| 技术 | 版本 | 用途 |
|------|------|------|
| Vue 3 | Composition API | 前端框架 |
| uni-app | 3.0 alpha | 跨端开发框架 |
| Vite | 5.x | 构建工具 |
| 微信小程序 | 原生 API | 运行平台 |

### 四大 TabBar 模块

| Tab | 页面 | 功能说明 |
|-----|------|---------|
| 🏠 **首页** | `capture.vue` | 日历打卡 + AI 情绪识别弹窗（上传人脸照片 → AI 识别 → 返回情绪 + 建议） |
| 📊 **记录** | `calendar/index.vue` | 周统计折线图（Canvas 2D 绘制） + 历史情绪列表 |
| 🏃 **行动** | `action/action.vue` | 日常行动管理：创建、编辑、标记完成、从历史复制，支持 7 种类型 |
| 👤 **我的** | `profile/index.vue` | 个人信息、面部信息管理、系统设置 |

### 核心功能

- **AI 情绪识别**：上传自拍/照片 → 后端人脸核验 + AI 情绪识别 → 返回 8 种情绪判断 + AI 建议
- **情绪打卡系统**：日历视图展示每日情绪，支持自评（可关联 AI 识别结果）
- **周统计图表**：Canvas 2D 绘制折线图，直观显示本周情绪波动趋势
- **行动管理**：创建每日行动任务，支持 7 种类型图标（健身/竞技/日常/康复/放松/睡眠/其他），含日期切换、过期保护、历史复制
- **个人中心**：用户信息编辑、面部信息录入、登录认证（JWT Token）

### 情绪识别 API

| 接口 | 说明 |
|------|------|
| `verifyAndJudge(filePath, opts)` | 合并接口：人脸核验 + AI 情绪识别 |
| `fetchMyEmotionRecordPage(params)` | 分页获取情绪记录 |
| `fetchEmotionSingleSuggest(judgeId)` | POST 生成情绪建议 |
| `getEmotionSingleSuggest(judgeId)` | GET 读取已生成建议 |
| `createEmotionSelfAssessmentRecord(body)` | 提交自评记录 |

请求自动携带 `Bearer Token`；登录接口跳过 token。424 状态码自动清除 token 并跳转登录页。

### 快速开始

```bash
cd mini-program
npm install                  # 安装依赖
npm run dev:mp-weixin        # 开发编译 → dist/dev/mp-weixin
npm run build:mp-weixin      # 生产构建 → dist/build/mp-weixin
```

编译后使用**微信开发者工具**导入 `dist/dev/mp-weixin` 目录即可预览。

> 后端 API 默认指向 `http://127.0.0.1:9999`，可在 `src/utils/api.js` 修改 `BASE_URL`。

---

## 🎨 情绪图标系统

8 种情绪全部使用自定义 **40×40 PNG 圆形图标**，替换了原有的 Unicode emoji，风格统一、更有趣美观。

统一在 [src/constants/emotions.js](mini-program/src/constants/emotions.js) 中管理，导出了 `EMOTION_MAP`、`MOOD_OPTIONS`、`TYPE_META`、`getEmotionIcon()`、`getEmotionZh()` 等，所有页面统一引用。

| Key | 中文 | 图标文件 | 主题色 |
|-----|------|---------|--------|
| `happy` | 😊 开心 | `happy.png` | `#FFC107` |
| `surprise` | 😲 惊喜 | `surprise.png` | `#E040FB` |
| `sad` | 😢 难过 | `sad.png` | `#5C6BC0` |
| `angry` | 😡 愤怒 | `angry.png` | `#EF5350` |
| `calm` | 😌 平静 | `calm.png` | `#66BB6A` |
| `anxious` | 😰 焦虑 | `anxious.png` | `#FFB74D` |
| `tired` | 😴 疲惫 | `tired.png` | `#7E57C2` |
| `mixed` | 😐 混合 | `mixed.png` | `#78909C` |

> 无情绪时使用 `cloud.png`（云朵图标）。`fear`/`disgust`/`neutral` 为后端可能返回值，仅做兜底映射，不出现在用户选择器中。

---

## 🖥️ Web 管理后台 (`pig-ui`)

基于 **PigCloud 微服务开发平台**的管理后台，用于系统管理、数据查看等。

### 技术栈

| 技术 | 说明 |
|------|------|
| Vue 3 + TypeScript | 前端框架 |
| Element Plus 2.x | UI 组件库 |
| Pinia | 状态管理 |
| Vue Router 4 | 路由管理 |
| ECharts 5 | 数据图表 |
| Tailwind CSS 3 | 样式框架 |
| Axios | HTTP 请求 |

### 快速开始

```bash
cd pig-ui
npm install
npm run dev          # 启动开发服务器
npm run build        # 生产构建
```

---

## 🏗️ 技术架构

```
┌─────────────────────────────────────────┐
│            微信小程序 (mini-program)       │
│     Vue 3 + uni-app + Vite              │
│              ↕ HTTP (JWT)               │
│         Spring Boot 微服务后端            │
│              ↕                         │
│       Web 管理后台 (pig-ui)              │
│     Vue 3 + Element Plus               │
└─────────────────────────────────────────┘
```

---

## 🔑 关键设计

- **首页弹窗双态切换**：`form` 态（上传表单 + 圆圈情绪选择器）↔ `result` 态（AI 识别结果 + 建议展示）
- **日历格子动态样式**：根据 `mood-{key}` 动态 class 切换背景，CSS 在页面 `<style scoped>` 中定义
- **周统计折线图**：Canvas 2D 手动绘制，Y 轴标签为情绪图标图片，动态显示本周实际出现的情绪类型
- **页面全自定义导航栏**：所有页面 `navigationStyle: "custom"`，使用 `AppNavBar` 组件统一导航
- **长文本建议渲染**：使用 `<view>` + `white-space: pre-wrap`，避免微信基础库 `<text>` 截断异常
- **自评与 AI 关联**：自评记录通过 `aiJudgeId` 关联 AI 识别结果

---

## 📝 修改历史

### 2026-06-04 · 行动页 UI 重构
- 新增 7 张 40×40 圆形 PNG 行动类型图标（健身/竞技/日常/康复/放松/睡眠/其他）
- 行动页：日期切换栏、过期日期保护、类型图标替换 emoji、分隔线加深、"从历史复制"按钮
- 首页日历 emoji → 图片，选择器白边透明，图标放大

### 2026-06-03 · 情绪图标 PNG 化
- 新增 9 张自定义 40×40 PNG 情绪图标 + 云朵图标
- 日历格子、圆圈选择器、识别结果、自评卡片、周统计 Y 轴：emoji 全部替换为图片
- 图标统一管理，三页面风格统一

---

## 📄 后端

后端为基于 Spring Boot 的微服务系统（本仓库仅包含前端代码）。

---

## 📦 依赖安装

```bash
# 小程序
cd mini-program && npm install

# 管理后台
cd pig-ui && npm install
```
