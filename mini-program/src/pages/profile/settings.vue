<template>
  <view class="settings-page">
    <view class="page-bg" aria-hidden="true" />
    <AppNavBar title="账户与安全" variant="cloud" />
    <view class="group">
      <view class="cell" @click="go('/pages/profile/edit-password')">
        <text class="label">修改密码</text>
        <text class="arrow">›</text>
      </view>
      <view class="cell" @click="go('/pages/profile/edit-face')">
        <text class="label">修改人脸信息</text>
        <text class="arrow">›</text>
      </view>
    </view>

    <view class="group logout-group">
      <view class="cell cell-logout" @click="handleLogout">
        <text class="label logout">退出登录</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import AppNavBar from '@/components/AppNavBar.vue';
import { clearToken, clearUserInfo } from '@/utils/api.js';

const go = (url) => {
  uni.navigateTo({ url });
};

const handleLogout = () => {
  uni.showModal({
    title: '退出登录',
    content: '确定要退出当前账号吗？',
    confirmColor: '#576b95',
    success: (res) => {
      if (res.confirm) {
        clearToken();
        clearUserInfo();
        uni.reLaunch({ url: '/pages/login/login' });
      }
    }
  });
};
</script>

<style scoped>
.settings-page {
  min-height: 100vh;
  position: relative;
  padding: 20rpx 0 40rpx;
  box-sizing: border-box;
  overflow: hidden;
}
.page-bg {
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
.group {
  position: relative;
  z-index: 1;
  background: linear-gradient(180deg, #ffffff 0%, #f8fcfb 100%);
  margin: 0 20rpx 24rpx;
  overflow: hidden;
  border-radius: 20rpx;
  box-shadow: 0 6rpx 24rpx rgba(35, 100, 85, 0.1);
  border: 1rpx solid rgba(255, 255, 255, 0.9);
}
.cell {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 100rpx;
  padding: 0 32rpx;
  position: relative;
}
.cell:not(:last-child)::after {
  content: '';
  position: absolute;
  left: 32rpx;
  right: 0;
  bottom: 0;
  height: 1rpx;
  background: rgba(100, 150, 135, 0.15);
  transform: scaleY(0.5);
}
.label {
  font-size: 34rpx;
  color: #1a2f28;
}
.arrow {
  color: #9bc4b8;
  font-size: 40rpx;
  font-weight: 300;
}
.cell-logout {
  justify-content: center;
}
.label.logout {
  color: #fa5151;
  font-size: 34rpx;
  font-weight: 500;
}
</style>
