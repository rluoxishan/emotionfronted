<template>
  <view class="stat-page">
    <AppNavBar title="本周情绪与统计" :show-back="false" variant="mint" />
    <view class="stat-inner">
      <view class="header-nav">
        <view class="header-nav-cluster">
          <view class="week-arrow-box tap" @click="prevWeek">
            <text class="week-arrow-icon">‹</text>
          </view>
          <text class="title">{{ weekTitle }}</text>
          <view class="week-arrow-box tap" @click="nextWeek">
            <text class="week-arrow-icon">›</text>
          </view>
        </view>
      </view>

      <view class="stat-body-scroll">
        <view class="white-card white-card-week">
          <view class="card-title">本周情绪波动</view>
          <view v-if="weekLoading" class="hint">加载中…</view>
          <view v-else class="week-chart">
            <view class="week-chart-main">
              <view class="y-axis-labels" :class="{ 'y-axis--compact': weekEmotionAxisOrder.length > 4 }">
                <view v-for="row in weekEmotionAxisOrder" :key="row.key" class="y-lab-cell">
                  <text class="y-emo">{{ row.emoji }}</text>
                  <text class="y-lab">{{ row.label }}</text>
                </view>
              </view>
              <view class="canvas-area">
                <canvas type="2d" id="weekLineCanvas" class="week-line-canvas" />
                <view v-if="!weekHasLineData" class="line-chart-empty-msg">本周暂无识别数据</view>
              </view>
            </view>
            <view class="x-axis-row">
              <view class="x-axis-spacer" />
              <view class="x-axis-labels">
                <view v-for="(pt, idx) in weekChartPoints" :key="idx" class="x-col">
                  <text class="x-dow">{{ pt.dowLabel }}</text>
                  <text class="x-date">{{ pt.month }}/{{ pt.dateNum }}</text>
                </view>
              </view>
            </view>
          </view>
        </view>

        <view class="white-card">
          <view class="card-title">情绪成分与关键词</view>
          <view class="chart-section">
            <view class="donut-wrap">
              <view class="donut-area">
                <view class="donut-ring" :style="donutRingStyle" />
                <view v-if="!donutSegments.length && !weekLoading" class="donut-empty">本周暂无识别数据</view>
              </view>
              <view class="donut-legend">
                <view v-for="s in donutSegments" :key="s.type" class="lg-row">
                  <view class="lg-dot" :style="{ background: s.color }" />
                  <text class="lg-name">{{ s.label }}</text>
                  <text class="lg-pct">{{ s.pct }}%</text>
                </view>
              </view>
            </view>
            <view class="keywords-area keywords-placeholder" />
          </view>
        </view>
      </view>

      <view class="ai-card">
        <view v-if="!isExpanded" class="ai-collapsed">
          <view class="ai-header">
            <text class="ai-icon">✨</text>
            <text class="ai-desc">小灵根据你最近的情绪状态为你提供的自我调节的建议</text>
          </view>
          <button class="btn-ai-small" :loading="suggesting" @click="handleGenerateSuggest">
            为你提供情绪建议 ⚡
          </button>
        </view>

        <view v-else class="ai-expanded">
          <view class="ai-header mb-10">
            <text class="ai-icon">✨</text>
            <text class="ai-title-exp">专属情绪建议</text>
          </view>
          <view class="ai-scroll">
            <view class="ai-content-box">
              <view v-if="!suggestionBody.trim()" class="ai-empty">暂无文字建议，请稍后再试</view>
              <!-- 整段长文用 view + pre-wrap；勿用 text 插超长，部分基础库换行/截断异常 -->
              <view v-else class="ai-prose">{{ suggestionBody }}</view>
            </view>
          </view>
          <button class="btn-ai-collapse" @click="isExpanded = false">收起建议</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, watch, nextTick, getCurrentInstance } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import AppNavBar from '@/components/AppNavBar.vue';
import { fetchMyEmotionRecordPage } from '@/api/emotion.js';
import { post, getUserInfo } from '@/utils/api.js';

const pad2 = (n) => String(n).padStart(2, '0');

/** 以周一为一周起点（与「一二三四五六日」列顺序一致） */
const getMonday = (d) => {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const wd = x.getDay();
  const diff = wd === 0 ? -6 : 1 - wd;
  x.setDate(x.getDate() + diff);
  x.setHours(0, 0, 0, 0);
  return x;
};

const formatYmd = (d) =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

/** 本月内：含当月 1 日的那一周的周一起算，到当前周一为第几周 */
const weekIndexInMonth = (monday) => {
  const Y = monday.getFullYear();
  const M = monday.getMonth();
  const firstOfMonth = new Date(Y, M, 1);
  const anchorMonday = getMonday(firstOfMonth);
  const diffMs = monday.getTime() - anchorMonday.getTime();
  const w = Math.floor(diffMs / (86400000 * 7)) + 1;
  return Math.max(1, w);
};

const recordDateKey = (row) => {
  const raw = row.judgeTime || row.createTime || row.recognizeTime || row.evaluateTime || '';
  const s = String(raw).trim();
  if (!s) return '';
  if (s.includes('T')) return s.slice(0, 10);
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(s);
  return m ? m[1] : '';
};

const judgeTimeMs = (row) => {
  const raw = row.judgeTime || row.createTime || '';
  const t = new Date(raw).getTime();
  return Number.isNaN(t) ? 0 : t;
};

const normalizeType = (t) => {
  const s = String(t == null ? '' : t)
    .trim()
    .toLowerCase();
  if (!s) return 'neutral';
  if (['happy', 'surprise', 'sad', 'angry', 'fear', 'disgust', 'neutral'].includes(s)) return s;
  if (s === 'calm') return 'neutral';
  return s;
};

const TYPE_META = {
  happy: { label: '开心', color: '#8fd14f', emoji: '🥰', ring: 'ring-happy' },
  surprise: { label: '惊喜', color: '#e91e63', emoji: '🤩', ring: 'ring-surprise' },
  sad: { label: '难过', color: '#9c27b0', emoji: '😢', ring: 'ring-sad' },
  angry: { label: '愤怒', color: '#f44336', emoji: '😡', ring: 'ring-angry' },
  fear: { label: '恐惧', color: '#ff9800', emoji: '😨', ring: 'ring-fear' },
  disgust: { label: '厌恶', color: '#795548', emoji: '🤢', ring: 'ring-disgust' },
  neutral: { label: '平静', color: '#2196f3', emoji: '😌', ring: 'ring-neutral' },
  anxious: { label: '焦虑', color: '#ffb74d', emoji: '🥺', ring: 'ring-other' },
  tired: { label: '疲惫', color: '#9575cd', emoji: '😫', ring: 'ring-other' },
  mixed: { label: '混合', color: '#78909c', emoji: '😶', ring: 'ring-other' },
};

const emotionToDisplay = (rawType) => {
  const k = normalizeType(rawType);
  const m = TYPE_META[k] || { label: k || '其他', color: '#90a4ae', emoji: '😐', ring: 'ring-other' };
  return { emoji: m.emoji, ringClass: m.ringClass };
};

const weekOffset = ref(0);
const weekLoading = ref(false);
const dayEmotionMap = ref({});
const weekRecordsRaw = ref([]);

const displayedMonday = computed(() => {
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  t.setDate(t.getDate() + weekOffset.value * 7);
  return getMonday(t);
});

const weekTitle = computed(() => {
  const mon = displayedMonday.value;
  const sun = new Date(mon);
  sun.setDate(mon.getDate() + 6);
  const Y = mon.getFullYear();
  const M = mon.getMonth() + 1;
  const wn = weekIndexInMonth(mon);
  /** 单行标题：缩短括号与空格，避免换行 */
  return `${Y}年${M}月第${wn}周 ${M}/${mon.getDate()}-${sun.getMonth() + 1}/${sun.getDate()}`;
});

/** 情感倾向分：越大越靠近纵轴上方（偏积极），用于本周出现过的情绪排序 */
const EMOTION_VALENCE = {
  happy: 100,
  surprise: 95,
  neutral: 58,
  mixed: 52,
  anxious: 46,
  tired: 44,
  fear: 38,
  disgust: 34,
  sad: 32,
  angry: 28,
};

const valenceOf = (k) => EMOTION_VALENCE[k] ?? 50;

/**
 * 纵轴条目：本周「每日代表记录」里实际出现过的情绪（去重），
 * 自上而下按 valence 降序；同分按中文标签排序。
 */
const weekEmotionAxisOrder = computed(() => {
  const map = dayEmotionMap.value;
  const set = new Set();
  for (const rec of Object.values(map)) {
    if (!rec) continue;
    const k = normalizeType(rec.aiEmotionType ?? rec.emotionType);
    set.add(k);
  }
  const keys = [...set];
  keys.sort((a, b) => {
    const d = valenceOf(b) - valenceOf(a);
    if (d !== 0) return d;
    const la = (TYPE_META[a] || { label: a }).label;
    const lb = (TYPE_META[b] || { label: b }).label;
    return String(la).localeCompare(String(lb), 'zh-CN');
  });
  return keys.map((key) => {
    const meta = TYPE_META[key] || { label: key, color: '#90a4ae', emoji: '😐' };
    return {
      key,
      label: meta.label,
      color: meta.color,
      emoji: meta.emoji,
    };
  });
});

const weekChartPoints = computed(() => {
  const labels = ['一', '二', '三', '四', '五', '六', '日'];
  const mon = displayedMonday.value;
  const map = dayEmotionMap.value;
  const axis = weekEmotionAxisOrder.value;
  const keyToIndex = new Map(axis.map((x, i) => [x.key, i]));
  const cols = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(mon);
    d.setDate(mon.getDate() + i);
    const key = formatYmd(d);
    const rec = map[key];
    const hasData = !!rec;
    const raw = rec?.aiEmotionType ?? rec?.emotionType ?? '';
    const disp = hasData ? emotionToDisplay(raw) : { emoji: '·', ringClass: 'ring-empty' };
    const ek = hasData ? normalizeType(raw) : null;
    const yAxisIndex = ek != null && keyToIndex.has(ek) ? keyToIndex.get(ek) : null;
    cols.push({
      dowLabel: labels[i],
      dateNum: d.getDate(),
      month: d.getMonth() + 1,
      emoji: disp.emoji,
      ringClass: disp.ringClass,
      hasData,
      emotionKey: ek,
      yAxisIndex,
    });
  }
  return cols;
});

const weekHasLineData = computed(() => weekChartPoints.value.some((p) => p.hasData));

const donutSegments = computed(() => {
  const list = weekRecordsRaw.value;
  if (!list.length) return [];
  const counts = {};
  for (const row of list) {
    const k = normalizeType(row.aiEmotionType ?? row.emotionType);
    counts[k] = (counts[k] || 0) + 1;
  }
  const total = list.length;
  const segs = Object.entries(counts)
    .map(([type, n]) => {
      const meta = TYPE_META[type] || { label: type, color: '#90a4ae' };
      return {
        type,
        label: meta.label,
        color: meta.color,
        pct: Math.round((n / total) * 1000) / 10,
      };
    })
    .sort((a, b) => b.pct - a.pct);
  const sum = segs.reduce((s, x) => s + x.pct, 0);
  if (segs.length && Math.abs(sum - 100) > 0.2) {
    segs[0].pct = Math.round((segs[0].pct + (100 - sum)) * 10) / 10;
  }
  return segs;
});

const donutRingStyle = computed(() => {
  const segs = donutSegments.value;
  if (!segs.length) {
    return {
      background: '#eceff1',
    };
  }
  let acc = 0;
  const parts = [];
  for (const s of segs) {
    const start = acc;
    acc += s.pct;
    parts.push(`${s.color} ${start}% ${Math.min(100, acc)}%`);
  }
  if (acc < 100) {
    parts.push(`#eceff1 ${acc}% 100%`);
  }
  return {
    background: `conic-gradient(${parts.join(', ')})`,
  };
});

let weekLoadSeq = 0;

const loadWeekData = async () => {
  const seq = ++weekLoadSeq;
  weekLoading.value = true;
  try {
    const mon = displayedMonday.value;
    const sun = new Date(mon);
    sun.setDate(mon.getDate() + 6);
    const startTime = `${mon.getFullYear()}-${pad2(mon.getMonth() + 1)}-${pad2(mon.getDate())} 00:00:00`;
    const endTime = `${sun.getFullYear()}-${pad2(sun.getMonth() + 1)}-${pad2(sun.getDate())} 23:59:59`;

    const res = await fetchMyEmotionRecordPage({
      current: 1,
      size: 200,
      startTime,
      endTime,
    });
    if (res.code !== 0 && res.code !== 200) {
      if (seq !== weekLoadSeq) return;
      dayEmotionMap.value = {};
      weekRecordsRaw.value = [];
      uni.showToast({ title: res.msg || '周数据加载失败', icon: 'none' });
      return;
    }
    const page = res.data || {};
    const list = Array.isArray(page.records) ? page.records : [];
    if (seq !== weekLoadSeq) return;
    weekRecordsRaw.value = list;

    const byDay = {};
    for (const row of list) {
      const key = recordDateKey(row);
      if (!key) continue;
      const prev = byDay[key];
      if (!prev || judgeTimeMs(row) >= judgeTimeMs(prev)) {
        byDay[key] = row;
      }
    }
    dayEmotionMap.value = byDay;
  } catch (e) {
    console.error(e);
    if (seq === weekLoadSeq) {
      dayEmotionMap.value = {};
      weekRecordsRaw.value = [];
      uni.showToast({ title: '网络异常', icon: 'none' });
    }
  } finally {
    if (seq === weekLoadSeq) weekLoading.value = false;
  }
};

const prevWeek = () => {
  weekOffset.value -= 1;
};

const nextWeek = () => {
  weekOffset.value += 1;
};

watch(weekOffset, () => {
  loadWeekData();
});

/** #RRGGBB → rgba，用于画布背景带 */
const hexToRgba = (hex, alpha) => {
  let h = String(hex || '').replace('#', '');
  if (h.length === 3) {
    h = h
      .split('')
      .map((c) => c + c)
      .join('');
  }
  const num = parseInt(h, 16);
  if (!Number.isFinite(num) || h.length !== 6) return `rgba(144, 160, 174, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r},${g},${b},${alpha})`;
};

/** 绘制「本周情绪波动」折线图（canvas 2d）；纵轴刻度 = 本周出现过的情绪 */
const drawWeekLineCanvas = () => {
  if (weekLoading.value) return;
  nextTick(() => {
    const run = () => {
      const proxy = getCurrentInstance()?.proxy;
      const q = uni.createSelectorQuery();
      if (proxy) q.in(proxy);
      q.select('#weekLineCanvas')
        .fields({ node: true, size: true })
        .exec((res) => {
          const hit = res && res[0];
          if (!hit || !hit.node) return;
          const canvas = hit.node;
          const ctx = canvas.getContext('2d');
          const w = hit.width;
          const h = hit.height;
          if (!w || !h) return;
          const dpr = uni.getSystemInfoSync().pixelRatio || 1;
          canvas.width = w * dpr;
          canvas.height = h * dpr;
          ctx.scale(dpr, dpr);

          const padT = 10;
          const padB = 6;
          const padL = 0;
          const padR = 0;
          const iw = w - padL - padR;
          const ih = h - padT - padB;

          ctx.clearRect(0, 0, w, h);

          const axis = weekEmotionAxisOrder.value;
          const n = axis.length;

          /** 与左侧纵轴一致：每个情绪占等高色带，标签在带内居中，数据点取带中心 Y */
          const cyFromIndex = (idx) => {
            if (n <= 0) return padT + ih / 2;
            const bandH = ih / n;
            return padT + (idx + 0.5) * bandH;
          };

          if (n > 0) {
            const bandH = ih / n;
            for (let bi = 0; bi < n; bi++) {
              ctx.fillStyle = hexToRgba(axis[bi].color, 0.09);
              ctx.fillRect(padL, padT + bi * bandH, iw, bandH);
            }
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.07)';
            ctx.lineWidth = 1;
            for (let b = 1; b < n; b++) {
              const y = padT + b * bandH;
              ctx.beginPath();
              ctx.moveTo(padL, y);
              ctx.lineTo(padL + iw, y);
              ctx.stroke();
            }
          }

          const pts = weekChartPoints.value;
          const cx = (i) => padL + ((i + 0.5) / 7) * iw;

          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';
          ctx.strokeStyle = '#36c88a';
          ctx.lineWidth = 3;
          ctx.beginPath();
          let started = false;
          for (let i = 0; i < 7; i++) {
            const p = pts[i];
            if (!p.hasData || p.yAxisIndex == null) {
              started = false;
              continue;
            }
            const x = cx(i);
            const y = cyFromIndex(p.yAxisIndex);
            if (!started) {
              ctx.moveTo(x, y);
              started = true;
            } else {
              ctx.lineTo(x, y);
            }
          }
          ctx.stroke();

          for (let i = 0; i < 7; i++) {
            const p = pts[i];
            if (!p.hasData || p.yAxisIndex == null) continue;
            const x = cx(i);
            const y = cyFromIndex(p.yAxisIndex);
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#2a9d6a';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(x, y, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        });
    };
    run();
    setTimeout(run, 120);
  });
};

watch([weekChartPoints, weekLoading, weekEmotionAxisOrder], () => {
  if (!weekLoading.value) {
    drawWeekLineCanvas();
  }
});

/** Tab 切回「记录」或从首页识别返回时重新拉周数据，避免必须重登才看到新记录 */
onShow(() => {
  loadWeekData();
});

const isExpanded = ref(false);
const suggesting = ref(false);
/** 合并后的完整建议正文（含换行），用于单块 pre-wrap 展示 */
const suggestionBody = ref('');

/** 将单条建议项转为可展示文案（兼容对象数组） */
const normalizeSuggestionLine = (x) => {
  if (x == null || x === '') return '';
  if (typeof x === 'string') return x.trim();
  if (typeof x === 'object') {
    const t =
      x.text ??
      x.content ??
      x.title ??
      x.message ??
      x.suggestion ??
      x.advice ??
      x.desc ??
      x.name;
    return t != null ? String(t).trim() : '';
  }
  return String(x).trim();
};

/**
 * 兼容多种后端字段；注意 data 可能直接为长字符串。
 * 长段落与列表合并为一块正文，避免 text 组件超长异常。
 */
const parseSuggestionResponse = (res) => {
  const d = res?.data;
  if (typeof d === 'string') {
    const t = d.trim();
    return { body: t };
  }
  if (d == null || typeof d !== 'object') {
    return { body: '' };
  }
  const rawList =
    d.suggestions ??
    d.suggestionList ??
    d.adviceList ??
    d.advices ??
    d.list ??
    d.items ??
    d.records;
  let lines = [];
  if (Array.isArray(rawList)) {
    lines = rawList.map(normalizeSuggestionLine).filter(Boolean);
  } else if (typeof rawList === 'string' && rawList.trim()) {
    lines = rawList
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  const sumRaw =
    d.emotionSummary ??
    d.emotion_summary ??
    d.summary ??
    d.content ??
    d.overview ??
    d.advice ??
    d.answer ??
    d.reply ??
    d.message ??
    d.text ??
    d.suggestion ??
    d.emotionAdvice ??
    d.emotion_advice ??
    d.analysis ??
    d.result ??
    '';
  let summary = '';
  if (typeof sumRaw === 'string') {
    summary = sumRaw.trim();
  } else if (Array.isArray(sumRaw)) {
    summary = sumRaw.map(normalizeSuggestionLine).filter(Boolean).join('\n');
  } else if (sumRaw != null && typeof sumRaw === 'object') {
    summary = normalizeSuggestionLine(sumRaw);
  }
  if (!summary && !lines.length) {
    for (const k of Object.keys(d)) {
      const v = d[k];
      if (typeof v === 'string' && v.trim().length > 80) {
        summary = v.trim();
        break;
      }
    }
  }
  if (!lines.length && summary) {
    const nl = summary.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    if (nl.length > 1) {
      summary = nl[0];
      lines = nl.slice(1);
    }
  }
  const parts = [];
  if (summary) parts.push(summary);
  if (lines.length) parts.push(lines.join('\n\n'));
  return { body: parts.join('\n\n').trim() };
};

const handleGenerateSuggest = async () => {
  if (suggesting.value) return;
  suggesting.value = true;
  let expand = false;
  try {
    const body = {};
    const uid = getUserInfo()?.userId;
    if (uid != null && uid !== '') body.userId = String(uid);
    const res = await post('/student/emotion/suggestion', body);
    if (res.code === 200 || res.code === 0) {
      const { body: prose } = parseSuggestionResponse(res);
      suggestionBody.value = prose;
      expand = !!prose;
      if (!prose) {
        uni.showToast({ title: '未返回建议内容', icon: 'none' });
      }
    } else {
      uni.showToast({ title: res.msg || '获取失败', icon: 'none' });
    }
  } catch (e) {
    uni.showToast({ title: '请求异常', icon: 'none' });
  } finally {
    suggesting.value = false;
  }
  if (expand) {
    await nextTick();
    isExpanded.value = true;
  }
};
</script>

<style scoped>
.stat-page {
  height: 100%;
  min-height: 100vh;
  overflow: hidden;
  box-sizing: border-box;
  background: #eaf9f5;
  display: flex;
  flex-direction: column;
}

.stat-inner {
  height: 100%;
  min-height: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 24rpx;
  padding-bottom: calc(24rpx + env(safe-area-inset-bottom));
  box-sizing: border-box;
}

.header-nav {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-bottom: 24rpx;
  padding-top: 10rpx;
}
.header-nav-cluster {
  display: flex;
  align-items: center;
  justify-content: center;
  max-width: 100%;
  gap: 20rpx;
}
.week-arrow-box {
  width: 68rpx;
  height: 68rpx;
  border-radius: 14rpx;
  background: linear-gradient(180deg, #e8faf4 0%, #c5ebda 100%);
  border: 2rpx solid rgba(13, 92, 71, 0.12);
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 2rpx 8rpx rgba(30, 110, 90, 0.12);
}
.week-arrow-box.tap:active {
  opacity: 0.88;
  transform: scale(0.96);
}
.week-arrow-icon {
  font-size: 44rpx;
  font-weight: 700;
  color: #0d5c47;
  line-height: 1;
  margin-top: -4rpx;
  text-shadow: 0 1rpx 0 rgba(255, 255, 255, 0.65);
}
.header-nav .title {
  flex: 0 1 auto;
  max-width: 520rpx;
  font-size: 26rpx;
  font-weight: bold;
  color: #333;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.25;
}

.stat-body-scroll {
  flex: 1;
  min-height: 0;
  width: 100%;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.white-card {
  background: #fff;
  border-radius: 30rpx;
  padding: 30rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 8rpx 20rpx rgba(0, 0, 0, 0.02);
}
.white-card-week {
  padding-left: 16rpx;
  padding-right: 16rpx;
}
.card-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 24rpx;
}

.hint {
  text-align: center;
  color: #888;
  font-size: 28rpx;
  padding: 24rpx 0;
}

.week-chart {
  width: calc(100% + 8rpx);
  margin-left: -4rpx;
  margin-right: -4rpx;
}
.week-chart-main {
  display: flex;
  flex-direction: row;
  align-items: stretch;
  gap: 0;
  height: 360rpx;
  margin-bottom: 4rpx;
}
.y-axis-labels {
  width: 84rpx;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  min-height: 0;
  /* 与右侧 canvas 同高对齐，避免纵轴与折线垂直基准不一致 */
  padding: 0;
  box-sizing: border-box;
}
.y-lab-cell {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: center;
  padding-right: 0;
  min-height: 0;
}
.y-emo {
  font-size: 22rpx;
  line-height: 1.1;
}
.y-lab {
  font-size: 20rpx;
  color: #555;
  font-weight: 600;
  line-height: 1.15;
  text-align: right;
  max-width: 82rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.y-axis--compact .y-emo {
  font-size: 20rpx;
}
.y-axis--compact .y-lab {
  font-size: 18rpx;
}
.canvas-area {
  flex: 1;
  min-width: 0;
  position: relative;
  height: 100%;
}
.week-line-canvas {
  width: 100%;
  height: 100%;
  display: block;
}
.line-chart-empty-msg {
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  transform: translateY(-50%);
  text-align: center;
  font-size: 24rpx;
  color: #9e9e9e;
  pointer-events: none;
}
.x-axis-row {
  display: flex;
  flex-direction: row;
  align-items: flex-start;
  width: 100%;
}
.x-axis-spacer {
  width: 84rpx;
  flex-shrink: 0;
}
.x-axis-labels {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: row;
  justify-content: space-between;
}
.x-col {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.x-dow {
  font-size: 22rpx;
  color: #666;
  margin-bottom: 2rpx;
}
.x-date {
  font-size: 18rpx;
  color: #999;
}

.chart-section {
  display: flex;
  justify-content: space-between;
  align-items: stretch;
  padding: 12rpx 0;
}

.donut-wrap {
  display: flex;
  flex-direction: row;
  align-items: center;
  flex: 1;
  min-width: 0;
  gap: 20rpx;
}

.donut-area {
  position: relative;
  width: 220rpx;
  height: 220rpx;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.donut-ring {
  width: 150rpx;
  height: 150rpx;
  border-radius: 50%;
  -webkit-mask: radial-gradient(transparent 45%, #000 46%);
  mask: radial-gradient(transparent 45%, #000 46%);
}

.donut-empty {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22rpx;
  color: #9e9e9e;
  text-align: center;
  padding: 0 12rpx;
  pointer-events: none;
}

.donut-legend {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 12rpx;
  justify-content: center;
}
.lg-row {
  display: flex;
  align-items: center;
  font-size: 24rpx;
  color: #333;
}
.lg-dot {
  width: 16rpx;
  height: 16rpx;
  border-radius: 50%;
  margin-right: 10rpx;
  flex-shrink: 0;
}
.lg-name {
  flex: 1;
  min-width: 0;
}
.lg-pct {
  font-weight: bold;
  font-variant-numeric: tabular-nums;
  color: #555;
}

.keywords-area {
  width: 24rpx;
  flex-shrink: 0;
}
.keywords-placeholder {
  /* 占位：关键词区暂不展示 */
}

.ai-card {
  flex-shrink: 0;
  background: #fff;
  border-radius: 30rpx;
  padding: 28rpx 30rpx 30rpx;
  box-shadow: 0 8rpx 20rpx rgba(0, 0, 0, 0.02);
}
.ai-collapsed {
  width: 100%;
}
.ai-header {
  display: flex;
  align-items: flex-start;
  margin-bottom: 16rpx;
}
.ai-icon {
  font-size: 36rpx;
  margin-right: 12rpx;
  margin-top: -4rpx;
}
.ai-desc {
  font-size: 26rpx;
  color: #666;
  line-height: 1.5;
  flex: 1;
}
.btn-ai-small {
  width: 360rpx;
  height: 76rpx;
  line-height: 76rpx;
  background: #36c88a;
  color: #fff;
  font-size: 28rpx;
  font-weight: bold;
  border-radius: 38rpx;
  margin-top: 20rpx;
  box-shadow: 0 6rpx 16rpx rgba(54, 200, 138, 0.3);
}
.btn-ai-small::after {
  border: none;
}

.mb-10 {
  margin-bottom: 10rpx;
}
.ai-title-exp {
  font-size: 30rpx;
  font-weight: bold;
  color: #333;
}

.ai-expanded {
  display: flex;
  flex-direction: column;
  width: 100%;
}

.ai-scroll {
  width: 100%;
  height: 420rpx;
  max-height: 46vh;
  overflow: hidden;
  box-sizing: border-box;
}

.ai-content-box {
  background: #f4fdf9;
  border-radius: 16rpx;
  padding: 24rpx;
  border: 1px solid #e0f5ec;
  box-sizing: border-box;
  height: 100%;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}
.ai-prose {
  font-size: 28rpx;
  color: #333;
  line-height: 1.65;
  word-break: break-word;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
.ai-empty {
  font-size: 26rpx;
  color: #999;
  line-height: 1.5;
  margin-bottom: 12rpx;
}
.btn-ai-collapse {
  width: 220rpx;
  height: 64rpx;
  line-height: 64rpx;
  background: #fff;
  color: #999;
  border: 1px solid #ddd;
  font-size: 24rpx;
  border-radius: 32rpx;
  margin-top: 20rpx;
  flex-shrink: 0;
  align-self: center;
}
.btn-ai-collapse::after {
  border: none;
}
</style>
