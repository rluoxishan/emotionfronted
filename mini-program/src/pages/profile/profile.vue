<template>
  <view class="me-page">
    <view class="me-bg" aria-hidden="true" />
    <AppNavBar title="个人中心" :show-back="false" variant="mint" />

    <!-- 头像 + 信息 + 右上操作 -->
    <view class="profile-card">
      <image class="avatar" :src="displayAvatar" mode="aspectFill" />
      <view class="profile-main">
        <text class="name">{{ userInfo.nickname || '未登录' }}</text>
        <text class="phone">手机号：{{ phoneDisplay }}</text>
        <text v-if="showFaceUploadHint" class="face-hint">
          尚未上传个人照片，请点击<text class="face-hint-link" @click.stop="goSettings">设置</text>进行上传
        </text>
      </view>
      <view class="profile-actions">
        <view class="icon-btn" @click.stop="goSettings"><text class="icon-txt">⚙</text></view>
        <view class="icon-btn" @click.stop="onBellTap"><text class="icon-txt">🔔</text></view>
      </view>
    </view>

    <!-- 打卡类统计：无专用打卡接口时，用本月情绪记录做前端估算，后端提供接口后替换 -->
    <view class="stats-card">
      <view class="stat-col">
        <text class="stat-val stat-purple">{{ stats.checkInDays }}</text>
        <text class="stat-label">打卡天数</text>
      </view>
      <view class="stat-col">
        <text class="stat-val stat-green">{{ stats.streakDays }}</text>
        <text class="stat-label">连续打卡天数</text>
      </view>
    </view>

    <!-- 本月数据：GET /student/record/me/emotion/page + startTime/endTime -->
    <view class="month-card">
      <text class="month-title">本月数据</text>
      <view class="month-pill">
        <text class="pill-icon">📅</text>
        <text>记录天数 {{ monthStats.recordDays }} 天</text>
      </view>
      <view class="mood-row">
        <view class="mood-chip mood-calm">
          <text class="m-emoji">💛</text>
          <text class="m-text">平静天数 {{ monthStats.calmDays }} 天</text>
        </view>
        <view class="mood-chip mood-low">
          <text class="m-emoji">💙</text>
          <text class="m-text">低落天数 {{ monthStats.lowDays }} 天</text>
        </view>
        <view class="mood-chip mood-happy">
          <text class="m-emoji">💚</text>
          <text class="m-text">开心天数 {{ monthStats.happyDays }} 天</text>
        </view>
      </view>
    </view>

    <view class="list-group">
      <view class="list-cell list-cell--link" @click="goEmotionRecords">
        <text class="list-icon">📋</text>
        <text class="list-label">情绪识别记录</text>
        <text class="cell-arrow">›</text>
      </view>
      <view class="list-cell list-cell--link" @click="goDetail">
        <text class="list-icon">👤</text>
        <text class="list-label">个人信息</text>
        <text class="cell-arrow">›</text>
      </view>
      <view class="list-cell list-cell--disabled" @click.stop="noopRow">
        <text class="list-icon">💬</text>
        <text class="list-label">消息通知</text>
        <text class="cell-arrow muted">›</text>
      </view>
      <view class="list-cell list-cell--disabled" @click.stop="noopRow">
        <text class="list-icon">📣</text>
        <text class="list-label">个性化设置</text>
        <text class="cell-arrow muted">›</text>
      </view>
      <view class="list-cell list-cell--disabled" @click.stop="noopRow">
        <text class="list-icon">ℹ️</text>
        <text class="list-label">关于我们</text>
        <text class="cell-arrow muted">›</text>
      </view>
    </view>

    <view class="me-footer">
      <text>情绪管理 · 学生端</text>
    </view>
  </view>
</template>

<script setup>
import { reactive, computed, onMounted } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import AppNavBar from '@/components/AppNavBar.vue';
import { getUserProfile } from '@/api/auth.js';
import { fetchMyEmotionRecordPage } from '@/api/emotion.js';

const defaultAvatar =
  'https://mmbiz.qpic.cn/mmbiz/icTdbqWNOwNRna42FI242Lcia07jQodd2FJGIYQfG0LAJGFxM4FbnQP6yfMxBgJ0F3YRqJCJ1aPAK2dQagdusBZg/0';

const userInfo = reactive({
  avatarUrl: '',
  faceUrl: '',
  nickname: '加载中…',
  phone: '',
});

const stats = reactive({
  /** 本月至少有一条情绪记录的天数（占位「打卡天数」，待打卡接口） */
  checkInDays: '—',
  /** 从今天往前连续有记录的天数（占位「连续打卡」） */
  streakDays: '—',
});

const monthStats = reactive({
  recordDays: 0,
  calmDays: 0,
  lowDays: 0,
  happyDays: 0,
});

const phoneDisplay = computed(() => {
  const p = String(userInfo.phone || '').trim();
  return p && p !== '加载中…' && p !== '暂无数据' ? p : '—';
});

const hasFacePhoto = computed(() => {
  const f = String(userInfo.faceUrl || '').trim();
  return f.length > 0;
});

const showFaceUploadHint = computed(() => !hasFacePhoto.value);

const displayAvatar = computed(() => userInfo.avatarUrl || userInfo.faceUrl || defaultAvatar);

const pad2 = (n) => String(n).padStart(2, '0');

const getMonthRangeQuery = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const last = new Date(y, m + 1, 0).getDate();
  const startTime = `${y}-${pad2(m + 1)}-01 00:00:00`;
  const endTime = `${y}-${pad2(m + 1)}-${pad2(last)} 23:59:59`;
  return { startTime, endTime };
};

/** 近 N 个日历日（含今天）的时间窗，用于连续天数等统计 */
const getRollingRangeQuery = (lastDays) => {
  const end = new Date();
  const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - (lastDays - 1));
  return {
    startTime: `${start.getFullYear()}-${pad2(start.getMonth() + 1)}-${pad2(start.getDate())} 00:00:00`,
    endTime: `${end.getFullYear()}-${pad2(end.getMonth() + 1)}-${pad2(end.getDate())} 23:59:59`,
  };
};

const buildByDayLatest = (list) => {
  const byDay = new Map();
  for (const row of list) {
    const d = recordDayKey(row);
    if (!d) continue;
    const prev = byDay.get(d);
    const tms = new Date(row.judgeTime || row.createTime || 0).getTime();
    if (!prev || tms >= prev.t) byDay.set(d, { t: tms, row });
  }
  return byDay;
};

const recordDayKey = (row) => {
  const raw = row.judgeTime || row.createTime || row.recognizeTime || '';
  const s = String(raw).trim();
  if (!s) return '';
  if (s.includes('T')) return s.slice(0, 10);
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(s);
  return m ? m[1] : '';
};

const normalizeEmotion = (row) => {
  const t = String(row?.aiEmotionType ?? row?.emotionType ?? '')
    .trim()
    .toLowerCase();
  return t || 'neutral';
};

/** 低落：偏负向；开心：正向高唤醒；其余算平静桶 */
const isLow = (t) => ['sad', 'angry', 'fear', 'disgust'].includes(t);
const isHappy = (t) => ['happy', 'surprise'].includes(t);

const loadMonthEmotionStats = async () => {
  try {
    const { startTime, endTime } = getMonthRangeQuery();
    const res = await fetchMyEmotionRecordPage({
      current: 1,
      size: 500,
      startTime,
      endTime,
    });
    if (res.code !== 0 && res.code !== 200) return;
    const page = res.data || {};
    const list = Array.isArray(page.records) ? page.records : [];
    const byDay = buildByDayLatest(list);
    const days = [...byDay.keys()].sort();
    monthStats.recordDays = days.length;

    let calm = 0;
    let low = 0;
    let happy = 0;
    for (const d of days) {
      const t = normalizeEmotion(byDay.get(d).row);
      if (isHappy(t)) happy += 1;
      else if (isLow(t)) low += 1;
      else calm += 1;
    }
    monthStats.calmDays = calm;
    monthStats.lowDays = low;
    monthStats.happyDays = happy;

    stats.checkInDays = String(monthStats.recordDays);
  } catch (e) {
    console.warn('本月情绪统计', e);
  }
};

/** 连续天数需跨月数据：单独拉取近 150 天窗口（与「业务打卡」仍可能不一致，待打卡接口） */
const loadStreakFromRecentWindow = async () => {
  try {
    const { startTime, endTime } = getRollingRangeQuery(150);
    const res = await fetchMyEmotionRecordPage({
      current: 1,
      size: 800,
      startTime,
      endTime,
    });
    if (res.code !== 0 && res.code !== 200) {
      stats.streakDays = '—';
      return;
    }
    const page = res.data || {};
    const list = Array.isArray(page.records) ? page.records : [];
    const byDay = buildByDayLatest(list);
    stats.streakDays = String(computeStreakDays(byDay));
  } catch {
    stats.streakDays = '—';
  }
};

/** 从今天起连续有情绪记录的天数（日历日） */
const computeStreakDays = (byDayMap) => {
  const today = new Date();
  let n = 0;
  for (let i = 0; i < 366; i++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    const key = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
    if (byDayMap.has(key)) n += 1;
    else break;
  }
  return n;
};

const mapProfileFace = (data) => {
  return (
    data?.faceUrl ||
    data?.faceImageUrl ||
    data?.face_image_url ||
    data?.base?.faceUrl ||
    data?.base?.faceImageUrl ||
    data?.base?.face_image_url ||
    ''
  );
};

const loadUserInfo = async () => {
  try {
    const res = await getUserProfile();
    if (res.code === 0 || res.code === 200) {
      const data = res.data || res;
      userInfo.avatarUrl = data.base?.avatarUrl || '';
      userInfo.faceUrl = mapProfileFace(data);
      userInfo.nickname = data.base?.nickname || data.base?.realName || '未设置昵称';
      userInfo.phone = data.base?.phone || '';
    } else {
      userInfo.nickname = '请重新登录';
    }
  } catch {
    userInfo.nickname = '加载失败';
  }
  await Promise.all([loadMonthEmotionStats(), loadStreakFromRecentWindow()]);
};

const goDetail = () => {
  uni.navigateTo({ url: '/pages/profile/detail' });
};

const goEmotionRecords = () => {
  uni.navigateTo({ url: '/pages/calendar/emotion-records' });
};

const goSettings = () => {
  uni.navigateTo({ url: '/pages/profile/settings' });
};

const onBellTap = () => {
  uni.showToast({ title: '敬请期待', icon: 'none' });
};

const noopRow = () => {
  uni.showToast({ title: '敬请期待', icon: 'none' });
};

onMounted(() => {
  loadUserInfo();
});

onShow(() => {
  loadUserInfo();
});

uni.$on('loadProfileData', () => {
  loadUserInfo();
});
</script>

<style scoped>
.me-page {
  min-height: 100vh;
  position: relative;
  box-sizing: border-box;
  padding: 24rpx 24rpx 48rpx;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.me-bg {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  z-index: 0;
  pointer-events: none;
  background: linear-gradient(180deg, #c5ebe0 0%, #dff5ef 45%, #eaf9f5 100%);
}
.profile-card,
.stats-card,
.month-card,
.list-group {
  position: relative;
  z-index: 1;
}

.profile-card {
  display: flex;
  flex-direction: row;
  align-items: flex-start;
  background: #fff;
  border-radius: 28rpx;
  padding: 32rpx 24rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 8rpx 28rpx rgba(30, 110, 95, 0.08);
}
.avatar {
  width: 120rpx;
  height: 120rpx;
  border-radius: 50%;
  flex-shrink: 0;
  background: #e8f4f0;
}
.profile-main {
  flex: 1;
  min-width: 0;
  margin-left: 24rpx;
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}
.name {
  font-size: 36rpx;
  font-weight: 600;
  color: #1a2f28;
}
.phone {
  font-size: 26rpx;
  color: #5a6f6a;
}
.face-hint {
  font-size: 24rpx;
  color: #e85a5a;
  line-height: 1.45;
}
.face-hint-link {
  color: #07c160;
  font-weight: 600;
  text-decoration: underline;
}
.profile-actions {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  flex-shrink: 0;
  margin-left: 8rpx;
}
.icon-btn {
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  background: #f0faf7;
  border: 1rpx solid #d0ebe0;
  display: flex;
  align-items: center;
  justify-content: center;
}
.icon-txt {
  font-size: 34rpx;
}

.stats-card {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  background: #fff;
  border-radius: 28rpx;
  padding: 36rpx 20rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 8rpx 28rpx rgba(30, 110, 95, 0.08);
}
.stat-col {
  flex: 1;
  text-align: center;
}
.stat-val {
  display: block;
  font-size: 44rpx;
  font-weight: 700;
  line-height: 1.2;
}
.stat-purple {
  color: #7c6fd6;
}
.stat-green {
  color: #36c88a;
}
.stat-mint {
  color: #5ec9b3;
}
.stat-label {
  display: block;
  margin-top: 12rpx;
  font-size: 24rpx;
  color: #6f8791;
}

.month-card {
  background: #fff;
  border-radius: 28rpx;
  padding: 28rpx 24rpx 32rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 8rpx 28rpx rgba(30, 110, 95, 0.08);
}
.month-title {
  font-size: 32rpx;
  font-weight: 700;
  color: #1a2f28;
  margin-bottom: 20rpx;
  display: block;
}
.month-pill {
  display: inline-flex;
  align-items: center;
  gap: 10rpx;
  background: linear-gradient(90deg, #ffe4f0 0%, #ffd6e8 100%);
  color: #c2185b;
  font-size: 26rpx;
  font-weight: 600;
  padding: 12rpx 24rpx;
  border-radius: 999rpx;
  margin-bottom: 24rpx;
}
.pill-icon {
  font-size: 28rpx;
}
.mood-row {
  display: flex;
  flex-direction: row;
  gap: 16rpx;
  flex-wrap: wrap;
}
.mood-chip {
  flex: 1;
  min-width: 200rpx;
  border-radius: 20rpx;
  padding: 20rpx 16rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
}
.mood-calm {
  background: #fff9e6;
}
.mood-low {
  background: #e8f4ff;
}
.mood-happy {
  background: #e8f8ef;
}
.m-emoji {
  font-size: 36rpx;
}
.m-text {
  font-size: 22rpx;
  color: #333;
  text-align: center;
}

.list-group {
  background: #fff;
  border-radius: 28rpx;
  overflow: hidden;
  box-shadow: 0 8rpx 28rpx rgba(30, 110, 95, 0.08);
}
.list-cell {
  display: flex;
  flex-direction: row;
  align-items: center;
  min-height: 104rpx;
  padding: 0 28rpx;
  position: relative;
}
.list-cell:not(:last-child)::after {
  content: '';
  position: absolute;
  left: 88rpx;
  right: 0;
  bottom: 0;
  height: 1rpx;
  background: #eef2f1;
}
.list-icon {
  width: 48rpx;
  font-size: 36rpx;
  text-align: center;
  margin-right: 20rpx;
}
.list-label {
  flex: 1;
  font-size: 32rpx;
  color: #1a2f28;
}
.cell-arrow {
  font-size: 36rpx;
  color: #c5d5d0;
  font-weight: 300;
}
.cell-arrow.muted {
  opacity: 0.45;
}
.list-cell--link:active {
  background: #f7fcfa;
}
.list-cell--disabled {
  opacity: 0.92;
}

.me-footer {
  position: relative;
  z-index: 1;
  text-align: center;
  padding: 32rpx 0 16rpx;
}
.me-footer text {
  font-size: 22rpx;
  color: rgba(40, 90, 75, 0.5);
}
</style>
