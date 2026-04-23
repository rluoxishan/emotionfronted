<template>
  <view class="settings-page">
    <view class="group">
      <view class="cell" @click="go('/pages/profile/edit-avatar')">
        <text class="label">更改头像</text>
        <text class="arrow">›</text>
      </view>
      <view class="cell" @click="go('/pages/profile/edit-nickname')">
        <text class="label">更改昵称</text>
        <text class="arrow">›</text>
      </view>
      <view class="cell" @click="go('/pages/profile/edit-email')">
        <text class="label">更改邮箱</text>
        <text class="arrow">›</text>
      </view>
    </view>

    <view class="group">
      <view class="cell" @click="go('/pages/profile/edit-password')">
        <text class="label">更改密码</text>
        <text class="arrow">›</text>
      </view>
    </view>

    <view class="tips">
      <text>提示：部分关键信息（如学籍/手机号）如需修改，请联系管理员。</text>
    </view>
  </view>
</template>

<script setup>
const go = (url) => {
  uni.navigateTo({ url });
};
</script>

<style scoped>
.settings-page { min-height: 100vh; background: #EDEDED; padding-top: 20rpx; }
.group { background: #fff; margin-bottom: 20rpx; }
.cell { display: flex; align-items: center; justify-content: space-between; padding: 32rpx; position: relative; }
.cell:not(:last-child)::after { content: ''; position: absolute; bottom: 0; left: 32rpx; right: 0; height: 1px; background: #E5E5E5; transform: scaleY(0.5); }
.label { font-size: 32rpx; color: #333; }
.arrow { color: #9aa7b0; font-size: 34rpx; }
.tips { padding: 30rpx 40rpx; text-align: center; }
.tips text { font-size: 24rpx; color: #B2B2B2; }
</style>
