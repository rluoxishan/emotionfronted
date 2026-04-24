<template>
  <view class="me-page">
    <view class="me-bg" aria-hidden="true" />
    <!-- 顶栏：微信「我」常见样式 — 头像 + 昵称 + 右箭头，点击进入个人资料 -->
    <view class="user-panel" @click="handleNavigate('/pages/profile/detail')">
      <image
        v-if="userInfo.avatarUrl"
        class="avatar"
        :src="userInfo.avatarUrl"
        mode="aspectFill"
      ></image>
      <image
        v-else
        class="avatar"
        src="https://mmbiz.qpic.cn/mmbiz/icTdbqWNOwNRna42FI242Lcia07jQodd2FJGIYQfG0LAJGFxM4FbnQP6yfMxBgJ0F3YRqJCJ1aPAK2dQagdusBZg/0"
        mode="aspectFill"
      ></image>
      <view class="user-text">
        <text class="nickname">{{ userInfo.nickname || '未登录' }}</text>
        <text v-if="userInfo.email && userInfo.email !== '加载中...'" class="wechat-id">
          {{ userInfo.email }}
        </text>
        <view class="stat-line">
          <text class="stat">打卡 31 天</text>
          <text class="stat-dot">·</text>
          <text class="stat">近期异常 1 次</text>
        </view>
      </view>
      <text class="cell-arrow">›</text>
    </view>

    <!-- 近期数据：独立白卡片，不挤在头像上 -->
    <view class="section-title">个人近期</view>
    <view class="data-block">
      <view class="data-head">
        <text class="data-title">情绪概览</text>
        <text class="data-more">查看周报 ›</text>
      </view>
      <view class="data-body">
        <view class="score-tile">
          <text class="sn">88</text>
          <text class="sl">平均情绪分</text>
        </view>
        <view class="mood-emoji" aria-hidden="true">🙂</view>
        <view class="mood-desc">
          <text class="d1">最近很开心哦</text>
          <text class="d2">继续保持，天天开心</text>
          <text class="d3">心理建议 更多 ›</text>
        </view>
      </view>
    </view>

    <!-- 与微信一样：一个白底分组，行间细分隔线 -->
    <view class="list-group">
      <view class="list-cell" @click="handleNavigate('/pages/profile/detail')">
        <text class="list-label">个人信息</text>
        <text class="cell-arrow sm">›</text>
      </view>
      <view class="list-cell" @click="handleNavigate('/pages/profile/settings')">
        <text class="list-label">设置</text>
        <text class="cell-arrow sm">›</text>
      </view>
    </view>

    <view class="me-footer">
      <text>情绪管理 · 学生端</text>
    </view>
  </view>
</template>

<script setup>
import { reactive } from 'vue';
import { getUserProfile } from '@/api/auth.js';

const userInfo = reactive({
  avatarUrl: '',
  nickname: '加载中...',
  email: '',
});

const loadUserInfo = async () => {
  try {
    const res = await getUserProfile();

    if (res.code === 0 || res.code === 200) {
      const data = res.data || res;
      userInfo.avatarUrl = data.base?.avatarUrl || '';
      userInfo.nickname = data.base?.nickname || data.base?.realName || '未设置昵称';
      userInfo.email = data.base?.email || '';
    } else {
      userInfo.nickname = '请重新登录';
    }
  } catch (error) {
    userInfo.nickname = '加载失败';
  }
};

const handleNavigate = (url) => {
  uni.navigateTo({ url });
};

uni.$on('loadProfileData', () => {
  loadUserInfo();
});

loadUserInfo();
</script>

<style scoped>
/* 薄荷绿系渐变底 + 白卡片浮在上方，不单调但层次清晰 */
.me-page {
  min-height: 100vh;
  position: relative;
  box-sizing: border-box;
  padding: 20rpx 0 40rpx;
  overflow: hidden;
}
.me-bg {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  z-index: 0;
  pointer-events: none;
  background: linear-gradient(165deg, #5ec9b3 0%, #7dd3c0 18%, #a8e0d0 40%, #d2efe6 70%, #e8f6f1 100%);
  opacity: 0.92;
}
.me-bg::after {
  content: '';
  position: absolute;
  right: -120rpx;
  top: 80rpx;
  width: 420rpx;
  height: 420rpx;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.45) 0%, transparent 70%);
}
.me-page > .user-panel,
.me-page > .section-title,
.me-page > .data-block,
.me-page > .list-group,
.me-page > .me-footer {
  position: relative;
  z-index: 1;
}

.user-panel {
  display: flex;
  flex-direction: row;
  align-items: center;
  margin: 8rpx 20rpx 20rpx;
  padding: 40rpx 28rpx 36rpx;
  border-radius: 24rpx;
  background: linear-gradient(145deg, #ffffff 0%, #f0fbf7 50%, #e4f5ef 100%);
  box-shadow: 0 8rpx 32rpx rgba(30, 110, 95, 0.12);
  border: 1rpx solid rgba(255, 255, 255, 0.9);
}
.avatar {
  width: 128rpx;
  height: 128rpx;
  border-radius: 12rpx;
  flex-shrink: 0;
  background: #e0f0ec;
  box-shadow: 0 2rpx 12rpx rgba(40, 120, 100, 0.15);
}
.user-text {
  flex: 1;
  min-width: 0;
  margin-left: 28rpx;
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}
.nickname {
  font-size: 40rpx;
  font-weight: 600;
  color: #1a2f28;
  line-height: 1.2;
}
.wechat-id {
  font-size: 26rpx;
  color: #5a7a72;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.stat-line {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  margin-top: 6rpx;
  gap: 8rpx;
}
.stat {
  font-size: 24rpx;
  color: #5f8a7e;
}
.stat-dot {
  color: #9cc4b8;
  font-size: 24rpx;
}
.cell-arrow {
  font-size: 48rpx;
  color: #9bc4b8;
  font-weight: 300;
  line-height: 1;
  padding-left: 16rpx;
}
.cell-arrow.sm {
  font-size: 40rpx;
}

.section-title {
  font-size: 24rpx;
  color: #3d6b5f;
  font-weight: 500;
  padding: 4rpx 36rpx 12rpx;
  letter-spacing: 0.5rpx;
}

.data-block {
  margin: 0 20rpx 24rpx;
  padding: 0 0 24rpx;
  overflow: hidden;
  border-radius: 20rpx;
  background: linear-gradient(180deg, #feffff 0%, #f2faf7 100%);
  box-shadow: 0 6rpx 24rpx rgba(35, 100, 85, 0.1);
  border: 1rpx solid rgba(255, 255, 255, 0.85);
}
.data-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24rpx 28rpx 16rpx;
  border-bottom: 1rpx solid rgba(100, 160, 140, 0.12);
}
.data-title {
  font-size: 30rpx;
  font-weight: 600;
  color: #1a332c;
}
.data-more {
  font-size: 26rpx;
  color: #2a8f7a;
}
.data-body {
  display: flex;
  align-items: center;
  padding: 24rpx 28rpx 0;
  gap: 20rpx;
}
.score-tile {
  width: 140rpx;
  text-align: center;
  background: linear-gradient(160deg, #e0f6ee 0%, #c8ecdf 100%);
  border-radius: 16rpx;
  padding: 16rpx 8rpx;
  border: 1rpx solid rgba(80, 170, 140, 0.25);
}
.sn {
  display: block;
  font-size: 44rpx;
  font-weight: 700;
  color: #0d7a5c;
  line-height: 1.1;
}
.sl {
  font-size: 20rpx;
  color: #3d6b5f;
  margin-top: 6rpx;
  display: block;
}
.mood-emoji {
  width: 80rpx;
  height: 80rpx;
  border-radius: 12rpx;
  background: linear-gradient(180deg, #fff8ec 0%, #ffe8cc 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 44rpx;
  flex-shrink: 0;
  border: 1rpx solid rgba(255, 180, 100, 0.35);
}
.mood-desc {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6rpx;
  min-width: 0;
}
.d1,
.d2 {
  font-size: 26rpx;
  color: #333;
  line-height: 1.35;
}
.d3 {
  font-size: 24rpx;
  color: #c45c5c;
  margin-top: 4rpx;
}

/* 微信式列表 + 轻色感白卡片 */
.list-group {
  background: linear-gradient(180deg, #ffffff 0%, #f8fcfb 100%);
  margin: 0 20rpx 24rpx;
  overflow: hidden;
  border-radius: 20rpx;
  box-shadow: 0 6rpx 24rpx rgba(35, 100, 85, 0.09);
  border: 1rpx solid rgba(255, 255, 255, 0.9);
}
.list-cell {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 100rpx;
  padding: 0 32rpx;
  position: relative;
}
.list-cell:not(:last-child)::after {
  content: '';
  position: absolute;
  left: 32rpx;
  right: 0;
  bottom: 0;
  height: 1rpx;
  background: rgba(100, 150, 135, 0.15);
  transform: scaleY(0.5);
}
.list-label {
  font-size: 34rpx;
  color: #1a2f28;
}

.me-footer {
  text-align: center;
  padding: 24rpx 32rpx 40rpx;
}
.me-footer text {
  font-size: 22rpx;
  color: rgba(40, 90, 75, 0.55);
}
</style>
