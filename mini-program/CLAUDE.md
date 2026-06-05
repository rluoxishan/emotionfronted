# CLAUDE.md — 情绪管理系统 · 小程序端

## 技术栈

Vue 3 (Composition API / `<script setup>`) · uni-app 3.0 alpha · Vite 5 · 微信小程序

## 命令

```bash
npm install            # 安装依赖（用 npm，锁定版本）
npm run dev:mp-weixin  # 开发编译 → dist/dev/mp-weixin
npm run build:mp-weixin # 生产构建 → dist/build/mp-weixin
```

编译后用**微信开发者工具**导入 `dist/dev/mp-weixin` 运行。

## 目录

```
src/
├── api/           emotion.js(情绪接口) / auth.js(认证) / schoolOrg.js
├── components/    AppNavBar.vue(全局自定义导航栏) / CustomToast/
├── constants/     emotions.js (情绪图标统一配置)
├── pages/
│   ├── index/     capture.vue(首页·日历+打卡) / index.vue(欢迎页)
│   ├── calendar/  index.vue(记录·周统计) / emotion-records.vue(历史列表)
│   ├── action/    action.vue(行动管理)
│   ├── login/     login.vue / forget-password.vue
│   └── profile/   profile / detail / face-info / edit-* / settings
├── static/tab/    TabBar 图标
├── utils/api.js   HTTP 封装 (BASE_URL=http://127.0.0.1:9999)
├── pages.json     路由+TabBar 配置
└── manifest.json
```

## TabBar 路由

首页(`capture`) → 记录(`calendar/index`) → 行动(`action`) → 个人主页(`profile`)

所有页面 `navigationStyle: "custom"`，使用 `AppNavBar` 组件。

## 情绪图标系统 (`src/constants/emotions.js`)

8 种情绪，使用 40×40 PNG 图标（`src/static/emotion/`），集中管理，各页面统一导入：

| key | 中文 | 图片 | 色值 |
|-----|------|------|------|
| happy | 开心 | happy.png | #FFC107 |
| surprise | 惊喜 | surprise.png | #E040FB |
| sad | 难过 | sad.png | #5C6BC0 |
| angry | 愤怒 | angry.png | #EF5350 |
| calm | 平静 | calm.png | #66BB6A |
| anxious | 焦虑 | anxious.png | #FFB74D |
| tired | 疲惫 | tired.png | #7E57C2 |
| mixed | 混合 | mixed.png | #78909C |

无情绪时使用 `cloud.png`（云朵图标）。

导出：`EMOTION_MAP` · `MOOD_OPTIONS` · `TYPE_META` · `CLOUD_ICON` · `getEmotionIcon()` · `getEmotionZh()`

`fear`/`disgust`/`neutral` 为 AI 后端可能的返回值，仅做兜底映射，不出现在用户选择器中。

## API

- **情绪识别**: `verifyAndJudge(filePath, opts)` — 合并接口（人脸核验+AI识别）
- **情绪记录**: `fetchMyEmotionRecordPage(params)` — 分页获取
- **情绪建议**: `fetchEmotionSingleSuggest(judgeId)` — POST 生成 / `getEmotionSingleSuggest(judgeId)` — GET 读取
- **自评提交**: `createEmotionSelfAssessmentRecord(body)`
- **图片 URL**: `resolveEmotionRecordImageUrl(row)`

请求自动带 `Bearer Token`；登录接口设 `header.skipToken = true`。424 状态码 → 清除 token 跳登录。

## 关键设计

- **首页弹窗双态**：`form`（上传表单·圆圈情绪选择器）↔ `result`（AI识别结果+建议）
- **日历格子样式**：动态 class `mood-{key}`，CSS 在 capture.vue `<style scoped>`
- **周统计折线图**：Canvas 2D，纵轴动态 = 本周实际出现的情绪
- **长文本建议**：用 `<view>` + `white-space: pre-wrap`，不用 `<text>`（部分基础库截断异常）
- **自评与 AI 关联**：通过 `aiJudgeId` 关联

## 修改历史

### 2026-06-04 · 行动页 UI 重构 + 行动类型图标 + 细节优化
- **新增** `src/static/action/`：7 张 40×40 圆形 PNG 类型图标（健身/竞技/日常/康复/放松/睡眠/其他）
- **修改** `src/pages/action/action.vue`：
  - 顶端日期切换栏（左右箭头 + 日历面板 + 月份切换）
  - 过期日期隐藏操作按钮、禁止编辑和标记完成
  - 列表左侧替换为 84rpx 圆形类型图标（`getActionTypeIcon` 映射 7 种类型）
  - 行动间分隔线加深（`#d0d8dd`）
  - 新增"从历史复制"按钮（今日可见）
- **修改** `src/pages/index/capture.vue`：日历 emoji → 图片，选择器白边透明，图标放大
- **修改** `src/pages/calendar/index.vue`：图表 Y 轴 emoji → 图片
- **效果**：类型可视化、过期保护、日期自由切换

### 2026-06-03 · 情绪图标替换为 PNG 图片
- **新增** `src/static/emotion/`：9 张 40×40 PNG 图标（8 情绪 + 1 云朵）
- **生成** `anxious.png`/`tired.png`/`mixed.png`：PIL 绘制，风格与原有图标一致（圆形脸、彩色边缘、深色眉眼、高光）
- **修改** `src/constants/emotions.js`：`EMOTION_MAP` 新增 `icon` 字段指向 `/static/emotion/xxx.png`；`getEmotionIcon()` 返回图片路径而非 emoji；新增 `CLOUD_ICON` 导出
- **修改** `src/pages/index/capture.vue`：日历格子、圆圈选择器、识别结果、自评卡片中的 `<text>emoji</text>` 全部改为 `<image :src="..." mode="aspectFit" />`；CSS 中 `font-size` 改为 `width/height`；新增 `cloudIcon` 变量
- **修改** `src/pages/calendar/index.vue`：Y 轴标签改为 `<image>`；`emotionToDisplay`/`weekEmotionAxisOrder`/`weekChartPoints` 中 `emoji` 字段改为 `icon`；CSS 适配
- **效果**：全部情绪图标从 Unicode emoji 替换为自定义 40×40 PNG 图标，风格统一、更有趣美观

### 2026-06-03 · 情绪图标统一重构
- **新建** `src/constants/emotions.js`：集中定义 8 种情绪图标/标签/颜色
- **修改** `src/pages/index/capture.vue`：`moodOptions`、`getEmotionIcon`、`getEmotionZh` 改为从常量导入；新增 CSS 情绪类
- **修改** `src/pages/calendar/index.vue`：`TYPE_META` 改为从常量导入
- **修改** `src/pages/calendar/emotion-records.vue`：`emotionZh` 改为从常量导入
- **效果**：三页面风格统一，后续改图标只需编辑一处
