<template>
  <view class="profile-page">
    
    <view class="info-group">
      <view class="list-cell" hover-class="cell-hover" @click="handleNavigate('/pages/profile/edit-avatar')">
        <text class="cell-label">头像</text>
        <view class="cell-content">
          <image class="avatar" src="https://mmbiz.qpic.cn/mmbiz/icTdbqWNOwNRna42FI242Lcia07jQodd2FJGIYQfG0LAJGFxM4FbnQP6yfMxBgJ0F3YRqJCJ1aPAK2dQagdusBZg/0" mode="aspectFill"></image>
          <view class="css-arrow"></view>
        </view>
      </view>

      <view class="list-cell" hover-class="cell-hover" @click="handleNavigate('/pages/profile/detail')">
        <text class="cell-label">个人详细信息</text>
        <view class="cell-content">
          <text class="cell-value">查看姓名、学号、手机号等</text>
          <view class="css-arrow"></view>
        </view>
      </view>
    </view>

    <view class="info-group">
      <view class="list-cell" hover-class="cell-hover" @click="handleNavigate('/pages/profile/edit-nickname')">
        <text class="cell-label">昵称</text>
        <view class="cell-content">
          <text class="cell-value">{{ userInfo.nickname }}</text>
          <view class="css-arrow"></view>
        </view>
      </view>
      
      <view class="list-cell" hover-class="cell-hover" @click="handleNavigate('/pages/profile/edit-email')">
        <text class="cell-label">邮箱</text>
        <view class="cell-content">
          <text class="cell-value">{{ userInfo.email }}</text>
          <view class="css-arrow"></view>
        </view>
      </view>
    </view>

    <view class="info-group">
      <view class="list-cell" hover-class="cell-hover" @click="handleNavigate('/pages/profile/edit-password')">
        <text class="cell-label">修改密码</text>
        <view class="cell-content">
          <view class="css-arrow"></view>
        </view>
      </view>
    </view>

  </view>
</template>

<script setup>
import { reactive } from 'vue';

const userInfo = reactive({
  nickname: '猪猪侠',
  email: 'zhuzhu@example.com'
});

const handleNavigate = (url) => {
  uni.navigateTo({ url });
};
</script>

<style scoped>
/* 样式保持不变 */
.profile-page { min-height: 100vh; background-color: #EDEDED; padding-top: 20rpx; }
.info-group { background-color: #FFFFFF; margin-bottom: 20rpx; }
.list-cell { display: flex; justify-content: space-between; align-items: center; padding: 32rpx; background-color: #FFFFFF; position: relative; }
.list-cell:not(:last-child)::after { content: ''; position: absolute; bottom: 0; left: 32rpx; right: 0; height: 1px; background-color: #E5E5E5; transform: scaleY(0.5); }
.cell-hover { background-color: #ECECEC; }
.cell-label { font-size: 32rpx; color: #333333; }
.cell-content { display: flex; align-items: center; }
.cell-value { font-size: 32rpx; color: #7F7F7F; margin-right: 16rpx; }
.avatar { width: 100rpx; height: 100rpx; border-radius: 12rpx; margin-right: 16rpx; background-color: #F8F8F8; }
.css-arrow { width: 16rpx; height: 16rpx; border-top: 4rpx solid #C7C7CC; border-right: 4rpx solid #C7C7CC; transform: rotate(45deg); margin-left: 8rpx; }
</style>