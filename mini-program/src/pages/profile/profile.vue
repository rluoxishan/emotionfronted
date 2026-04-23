<template>
  <view class="profile-page">
    <view class="profile-header">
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
      <view class="header-stats">
        <view class="stat-item"><text class="num">31</text><text class="lbl">打卡天数</text></view>
        <view class="stat-item"><text class="num">1</text><text class="lbl">近期异常次数</text></view>
      </view>
    </view>

    <view class="user-name">{{ userInfo.nickname || '用户姓名' }}</view>

    <view class="data-card">
      <view class="data-top">
        <text>个人近期数据</text>
        <text class="report-link">查看周报 ›</text>
      </view>
      <view class="score-row">
        <view class="score-box"><text class="score-num">88</text><text class="score-label">平均情绪分</text></view>
        <view class="emoji-face">🙂</view>
        <view class="mood-text">
          <text>最近很开心哦</text>
          <text>继续保持，天天开心</text>
          <text class="more">心理建议 更多 ›</text>
        </view>
      </view>
    </view>

    <view class="menu-list">
      <view class="menu-item" @click="handleNavigate('/pages/profile/detail')">
        <text>👤 个人信息</text>
        <text class="arrow">›</text>
      </view>
      <view class="menu-item" @click="handleNavigate('/pages/profile/settings')">
        <text>⚙️ 设置</text>
        <text class="arrow">›</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { reactive } from 'vue';
import { getUserProfile } from '@/api/auth.js';

const userInfo = reactive({
  avatarUrl: '',
  nickname: '加载中...',
  email: '加载中...'
});

/**
 * 页面加载时获取用户信息（只从远程接口获取）
 */
const loadUserInfo = async () => {
  try {
    const res = await getUserProfile();
    
    if (res.code === 0 || res.code === 200) {
      const data = res.data || res;
      userInfo.avatarUrl = data.base.avatarUrl || '';
      userInfo.nickname = data.base.nickname || data.base.realName || '暂无昵称';
      userInfo.email = data.base.email || '暂无邮箱';
    } else {
      uni.showToast({
        title: res.msg || '获取信息失败',
        icon: 'none'
      });
      userInfo.nickname = '加载失败';
      userInfo.email = '加载失败';
    }
  } catch (error) {
    uni.showToast({
      title: '获取信息失败，请稍后重试',
      icon: 'none'
    });
    userInfo.avatarUrl = '';
    userInfo.nickname = '加载失败';
    userInfo.email = '加载失败';
  }
};

const handleNavigate = (url) => {
  uni.navigateTo({ url });
};

// 页面首次加载时执行
uni.$on('loadProfileData', () => {
  loadUserInfo();
});

// 页面加载时执行
loadUserInfo();
</script>

<style scoped>
.profile-page { min-height: 100vh; background: #d7efed; padding: 24rpx; box-sizing: border-box; }
.profile-header { display: flex; align-items: center; gap: 18rpx; background: #d8f0ee; border: 1px solid #cbe4e2; border-radius: 24rpx; padding: 16rpx; }
.avatar { width: 96rpx; height: 96rpx; border-radius: 50%; border: 2rpx solid #b6d2d0; background: #f8f8f8; }
.header-stats { display: flex; flex: 1; justify-content: space-around; }
.stat-item { display: flex; flex-direction: column; align-items: center; }
.num { font-size: 42rpx; font-weight: 700; color: #20313f; line-height: 1.1; }
.lbl { font-size: 22rpx; color: #465b67; margin-top: 6rpx; }
.user-name { margin: 18rpx 8rpx; font-size: 34rpx; font-weight: 700; color: #20313f; }
.data-card { background: #d8f0ee; border: 1px solid #cbe4e2; border-radius: 22rpx; padding: 16rpx; margin-bottom: 18rpx; }
.data-top { display: flex; justify-content: space-between; align-items: center; font-size: 26rpx; color: #274150; margin-bottom: 12rpx; }
.report-link { color: #2d4a5a; }
.score-row { display: flex; align-items: center; gap: 12rpx; background: #dff5f3; border: 1px solid #c7e6e3; border-radius: 18rpx; padding: 12rpx; }
.score-box { width: 120rpx; text-align: center; background: #7be0b7; border-radius: 16rpx; padding: 8rpx 0; }
.score-num { display: block; font-size: 40rpx; font-weight: 700; color: #14342b; }
.score-label { font-size: 18rpx; color: #1f4b3e; }
.emoji-face { width: 72rpx; height: 72rpx; border-radius: 50%; background: #ffd8ca; display: flex; align-items: center; justify-content: center; font-size: 40rpx; }
.mood-text { display: flex; flex-direction: column; font-size: 24rpx; color: #213a48; gap: 4rpx; }
.more { color: #d92d57; font-weight: 600; }
.menu-list { display: flex; flex-direction: column; gap: 14rpx; }
.menu-item { background: #f8f8f8; border: 1px solid #dae2e7; border-radius: 18rpx; min-height: 88rpx; display: flex; align-items: center; justify-content: space-between; padding: 0 24rpx; font-size: 32rpx; color: #1f2f3b; }
.arrow { color: #6b7c87; font-size: 30rpx; }
</style>