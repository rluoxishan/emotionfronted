<template>
  <view class="stat-page">
    
    <view class="header-nav">
      <text class="arrow">‹</text>
      <text class="title">2026年5月 第1周</text>
      <text class="arrow">›</text>
      <text class="nav-list" @click="goEmotionRecords">列表</text>
    </view>

    <view class="white-card">
      <view class="card-title">本周情绪波动</view>
      <view class="week-grid">
        <view class="week-col" v-for="(day, idx) in weekDays" :key="idx">
          <text class="day-text">{{ day }}</text>
          <view class="emoji-circle" :class="weekData[idx].class">
            <text class="emoji-char">{{ weekData[idx].emoji }}</text>
          </view>
        </view>
      </view>
    </view>

    <view class="white-card">
      <view class="card-title">情绪成分与关键词</view>
      <view class="chart-section">
        
        <view class="donut-area">
          <view class="donut-ring"></view>
          <view class="d-label l-1"><text class="l-name">惊喜</text><text class="l-pct">15%</text></view>
          <view class="d-label l-2"><text class="l-name">开心</text><text class="l-pct">30%</text></view>
          <view class="d-label l-3"><text class="l-name">难过</text><text class="l-pct">10%</text></view>
          <view class="d-label l-4"><text class="l-name">愤怒</text><text class="l-pct">10%</text></view>
          <view class="d-label l-5"><text class="l-name">平静</text><text class="l-pct">35%</text></view>
        </view>

        <view class="keywords-area">
          <text class="kw-pill c-green">小确幸</text>
          <text class="kw-pill c-yellow">略带压力</text>
          <text class="kw-pill c-blue">平静如水</text>
          <text class="kw-pill c-pink">元气满满</text>
          <text class="kw-pill c-green-light">睡得香</text>
        </view>

      </view>
    </view>

    <view class="white-card ai-card">
      
      <view v-if="!isExpanded">
        <view class="ai-header">
          <text class="ai-icon">✨</text>
          <text class="ai-desc">小灵根据你最近的情绪状态为你提供的自我调节的建议</text>
        </view>
        <button class="btn-ai-small" :loading="suggesting" @click="handleGenerateSuggest">
          为你提供情绪建议 ⚡
        </button>
      </view>

      <view class="ai-expanded" v-else>
        <view class="ai-header mb-10">
          <text class="ai-icon">✨</text>
          <text class="ai-title-exp">专属情绪建议</text>
        </view>
        
        <view class="ai-content-box">
          <view class="ai-summary" v-if="emotionSummary">{{ emotionSummary }}</view>
          <view class="ai-list">
            <view class="ai-item" v-for="(item, idx) in suggestions" :key="idx">
              <text class="ai-dot"></text>
              <text class="ai-item-text">{{ item }}</text>
            </view>
          </view>
        </view>

        <button class="btn-ai-collapse" @click="isExpanded = false">收起建议</button>
      </view>

    </view>

  </view>
</template>

<script setup>
import { ref } from 'vue';
import { post, getUserInfo } from '@/utils/api.js';

// 路由跳转
const goEmotionRecords = () => {
  uni.navigateTo({ url: '/pages/calendar/emotion-records' });
};

// 静态界面数据（还原设计稿）
const weekDays = ['一', '二', '三', '四', '五', '六', '日'];
const weekData = [
  { emoji: '🥰', class: 'bg-green' },
  { emoji: '🥰', class: 'bg-green' },
  { emoji: '🥰', class: 'bg-green' },
  { emoji: '🥰', class: 'bg-green' },
  { emoji: '😡', class: 'bg-red' },
  { emoji: '🥰', class: 'bg-green' },
  { emoji: '😢', class: 'bg-purple' }
];

// AI 建议状态
const isExpanded = ref(false);
const suggesting = ref(false);
const suggestions = ref([]);
const emotionSummary = ref('');

// 点击按钮请求并展开
const handleGenerateSuggest = async () => {
  if (suggesting.value) return;
  suggesting.value = true;
  
  try {
    const res = await post('/student/emotion/suggestion', {
      userId: String(getUserInfo()?.userId || '12')
    });
    
    if (res.code === 200 || res.code === 0) {
      suggestions.value = res.data?.suggestions || [];
      emotionSummary.value = res.data?.emotionSummary || '';
      // 请求成功后，平滑切换到展开视图
      isExpanded.value = true; 
    } else {
      uni.showToast({ title: res.msg || '获取失败', icon: 'none' });
    }
  } catch (e) {
    uni.showToast({ title: '请求异常', icon: 'none' });
  } finally {
    suggesting.value = false;
  }
};
</script>

<style scoped>
/* ================= 基础页面 ================= */
.stat-page {
  min-height: 100vh;
  background: #EAF9F5;
  padding: 24rpx;
  box-sizing: border-box;
}

/* ================= 头部栏 ================= */
.header-nav {
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  margin-bottom: 30rpx;
  padding-top: 10rpx;
}
.header-nav .arrow { font-size: 40rpx; color: #999; padding: 0 40rpx; }
.header-nav .title { font-size: 34rpx; font-weight: bold; color: #333; }
.header-nav .nav-list { position: absolute; right: 10rpx; font-size: 26rpx; color: #07C160; font-weight: bold; }

/* 公用白卡片 */
.white-card {
  background: #fff;
  border-radius: 30rpx;
  padding: 30rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 8rpx 20rpx rgba(0,0,0,0.02);
}
.card-title {
  font-size: 32rpx; font-weight: bold; color: #333; margin-bottom: 30rpx;
}

/* ================= 卡片1：情绪波动 ================= */
.week-grid {
  display: flex; justify-content: space-between;
}
.week-col {
  display: flex; flex-direction: column; align-items: center;
}
.day-text {
  font-size: 26rpx; color: #666; margin-bottom: 16rpx;
}
.emoji-circle {
  width: 64rpx; height: 64rpx; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: 38rpx; border: 4rpx solid transparent; background: #fff;
}
.bg-green { border-color: #A9E9C2; box-shadow: 0 4rpx 10rpx rgba(7,193,96,0.1); }
.bg-red { border-color: #FFA3A3; box-shadow: 0 4rpx 10rpx rgba(250,81,81,0.1); }
.bg-purple { border-color: #D8D2FA; box-shadow: 0 4rpx 10rpx rgba(91,72,178,0.1); }

/* ================= 卡片2：图表与关键词 ================= */
.chart-section {
  display: flex; justify-content: space-between; align-items: center; padding: 20rpx 0;
}

/* 中间环纯 CSS 绘制 */
.donut-area {
  position: relative; width: 260rpx; height: 260rpx;
  display: flex; align-items: center; justify-content: center;
}
.donut-ring {
  width: 150rpx; height: 150rpx; border-radius: 50%;
  /* conic-gradient 顺时针绘制出各个情绪的比例 */
  background: conic-gradient(
    #8fd14f 0% 30%,     /* 开心 30% */
    #fdb833 30% 40%,    /* 难过 10% */
    #f44336 40% 50%,    /* 愤怒 10% */
    #2196f3 50% 85%,    /* 平静 35% */
    #e91e63 85% 100%    /* 惊喜 15% */
  );
  /* mask 属性用于在中心掏个洞，形成环形 */
  -webkit-mask: radial-gradient(transparent 45%, #000 46%);
  mask: radial-gradient(transparent 45%, #000 46%);
}
/* 环外悬浮标签 */
.d-label { position: absolute; display: flex; flex-direction: column; align-items: center; font-size: 22rpx; color: #333; }
.l-name { margin-bottom: 2rpx; }
.l-pct { font-weight: bold; font-family: monospace; }
/* 定位到环的四周 */
.l-1 { top: 0; left: 10rpx; } 
.l-2 { top: 50rpx; right: -10rpx; } 
.l-3 { bottom: 20rpx; right: 0rpx; } 
.l-4 { bottom: -10rpx; left: 50%; transform: translateX(-50%); } 
.l-5 { top: 50%; left: -20rpx; transform: translateY(-50%); } 

/* 关键词胶囊 */
.keywords-area {
  display: flex; flex-direction: column; align-items: flex-end; gap: 16rpx;
}
.kw-pill { padding: 8rpx 24rpx; border-radius: 12rpx; font-size: 24rpx; font-weight: bold; }
.c-green { background: #E8F9F0; color: #07C160; }
.c-yellow { background: #FFFBE6; color: #FAAD14; }
.c-blue { background: #E6F7FF; color: #1890FF; }
.c-pink { background: #FFF0F6; color: #EB2F96; }
.c-green-light { background: #F6FFED; color: #52C41A; }

/* ================= 卡片3：AI 建议 ================= */
.ai-card { min-height: 200rpx; }
.ai-header { display: flex; align-items: flex-start; margin-bottom: 20rpx; }
.ai-icon { font-size: 36rpx; margin-right: 12rpx; margin-top: -4rpx; }
.ai-desc { font-size: 26rpx; color: #666; line-height: 1.5; flex: 1; }

/* 用户要求的：胶囊小按钮 */
.btn-ai-small {
  width: 360rpx; height: 76rpx; line-height: 76rpx;
  background: #36C88A; color: #FFF; font-size: 28rpx; font-weight: bold;
  border-radius: 38rpx; margin-top: 30rpx; box-shadow: 0 6rpx 16rpx rgba(54,200,138,0.3);
}
.btn-ai-small::after { border: none; }

/* 展开后的内容区 */
.mb-10 { margin-bottom: 10rpx; }
.ai-title-exp { font-size: 30rpx; font-weight: bold; color: #333; }
.ai-content-box {
  background: #F4FDF9; border-radius: 16rpx; padding: 24rpx; border: 1px solid #E0F5EC; margin-top: 10rpx;
}
.ai-summary {
  font-size: 28rpx; color: #333; font-weight: bold; margin-bottom: 16rpx; line-height: 1.5;
}
.ai-item {
  display: flex; align-items: flex-start; margin-bottom: 16rpx;
}
.ai-dot {
  width: 12rpx; height: 12rpx; background: #36C88A; border-radius: 50%; margin-top: 14rpx; margin-right: 16rpx; flex-shrink: 0;
}
.ai-item-text {
  font-size: 26rpx; color: #555; line-height: 1.5;
}
.btn-ai-collapse {
  width: 220rpx; height: 64rpx; line-height: 64rpx;
  background: #FFF; color: #999; border: 1px solid #DDD; font-size: 24rpx; border-radius: 32rpx; margin-top: 30rpx;
}
.btn-ai-collapse::after { border: none; }
</style>