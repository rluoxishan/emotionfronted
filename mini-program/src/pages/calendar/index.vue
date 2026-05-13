<template>
  <view class="record-page">
    <view class="action-row">
      <button class="btn-emotion-list" @click="goEmotionRecords">查看我的情绪识别记录</button>
    </view>

    <view class="month-header">
      <text class="arrow">‹</text>
      <text class="month-title">2026年1月</text>
      <text class="arrow">›</text>
    </view>

    <view class="record-card">
      <view class="week-row">
        <text v-for="w in weekDays" :key="w" class="week-text">{{ w }}</text>
      </view>
      <view class="calendar-grid">
        <view v-for="item in calendarCells" :key="item.day" class="cell-wrap">
          <text class="day-num">{{ item.day }}</text>
          <view class="emoji-box" :class="`mood-${item.mood}`">
            <text class="emoji">{{ moodEmoji[item.mood] }}</text>
          </view>
        </view>
      </view>
    </view>

    <view class="record-card stat-card">
      <view class="stat-head">
        <text class="stat-title">累计拍照天数：31天</text>
        <view class="switch-pill">
          <text class="pill-item">周</text>
          <text class="pill-item active">月</text>
          <text class="pill-item">年</text>
        </view>
      </view>
      <view class="stat-body">
        <view class="legend">
          <view class="legend-item"><text class="dot happy"></text><text>开心 45%</text></view>
          <view class="legend-item"><text class="dot surprise"></text><text>惊喜 15%</text></view>
          <view class="legend-item"><text class="dot calm"></text><text>平静 25%</text></view>
          <view class="legend-item"><text class="dot sad"></text><text>伤感 15%</text></view>
          <view class="legend-item"><text class="dot hard"></text><text>难过 15%</text></view>
        </view>
        <view class="donut"></view>
      </view>
    </view>
  </view>
</template>

<script setup>
const goEmotionRecords = () => {
  uni.navigateTo({ url: '/pages/calendar/emotion-records' });
};

const weekDays = ['1', '2', '3', '4', '5', '6', '7'];
const moodEmoji = { happy: '🙂', surprise: '✨', calm: '😌', sad: '😢', hard: '☹️' };
const moodOrder = ['happy', 'sad', 'surprise', 'calm', 'hard'];
const calendarCells = Array.from({ length: 31 }, (_, i) => ({
  day: i + 1,
  mood: moodOrder[i % moodOrder.length],
}));
</script>

<style scoped>
.record-page { min-height: 100vh; background: #d7efed; padding: 20rpx; box-sizing: border-box; }
.action-row { margin-bottom: 20rpx; }
.btn-emotion-list {
  width: 100%;
  height: 80rpx;
  line-height: 80rpx;
  background: linear-gradient(135deg, #3db89c 0%, #2a9d86 100%);
  color: #fff;
  font-size: 28rpx;
  font-weight: 600;
  border-radius: 40rpx;
  border: none;
  box-shadow: 0 8rpx 20rpx rgba(42, 157, 134, 0.35);
}
.btn-emotion-list::after { border: none; }
.month-header { display: flex; align-items: center; justify-content: space-between; padding: 12rpx 10rpx 18rpx; }
.arrow { font-size: 38rpx; color: #7d8f99; width: 40rpx; text-align: center; }
.month-title { font-size: 38rpx; font-weight: 700; color: #243746; }
.record-card { background: #d8f0ee; border-radius: 28rpx; box-shadow: 0 10rpx 20rpx rgba(0, 0, 0, 0.10); padding: 16rpx; margin-bottom: 22rpx; border: 1px solid #cbe4e2; }
.week-row { display: grid; grid-template-columns: repeat(7, 1fr); margin-bottom: 8rpx; }
.week-text { text-align: center; color: #6f8791; font-size: 22rpx; }
.calendar-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 8rpx; }
.cell-wrap { display: flex; flex-direction: column; align-items: center; min-height: 88rpx; }
.day-num { font-size: 20rpx; color: #7d8f99; margin-bottom: 4rpx; }
.emoji-box { width: 60rpx; height: 60rpx; border-radius: 12rpx; display: flex; align-items: center; justify-content: center; border: 2rpx solid rgba(0,0,0,0.08); }
.emoji { font-size: 34rpx; }
.mood-happy { background: #88d64f; }
.mood-surprise { background: #ef8bb0; }
.mood-calm { background: #45c1ea; }
.mood-sad { background: #ef6557; }
.mood-hard { background: #f0cc2e; }
.stat-card { padding-top: 18rpx; }
.stat-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16rpx; }
.stat-title { font-size: 30rpx; font-weight: 600; color: #253746; }
.switch-pill { display: inline-flex; background: #d2ddd9; border-radius: 24rpx; padding: 4rpx; gap: 4rpx; }
.pill-item { font-size: 20rpx; color: #84939b; padding: 6rpx 14rpx; border-radius: 18rpx; }
.pill-item.active { background: #4ed57b; color: #fff; }
.stat-body { display: flex; align-items: center; justify-content: space-between; }
.legend-item { display: flex; align-items: center; margin: 10rpx 0; font-size: 24rpx; color: #2d3f4c; }
.dot { width: 18rpx; height: 18rpx; border-radius: 50%; margin-right: 12rpx; }
.dot.happy { background: #9dcfb3; }
.dot.surprise { background: #ea99b9; }
.dot.calm { background: #7fb0df; }
.dot.sad { background: #c688c8; }
.dot.hard { background: #f2cc57; }
.donut { width: 190rpx; height: 190rpx; border-radius: 50%; background: conic-gradient(#9dcfb3 0 45%, #7fb0df 45% 70%, #c688c8 70% 85%, #ea99b9 85% 95%, #f2cc57 95% 100%); position: relative; margin-right: 8rpx; }
.donut::after { content: ''; position: absolute; inset: 32rpx; background: #d8f0ee; border-radius: 50%; }
</style>
