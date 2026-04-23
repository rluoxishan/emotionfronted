<template>
  <view class="action-page">
    <view class="page-title">行动页面</view>
    <view class="action-card">
      <text class="card-title">今日行动建议</text>
      <view class="task-item">- 进行 10 分钟呼吸练习</view>
      <view class="task-item">- 记录 1 条积极事件</view>
      <view class="task-item">- 完成 15 分钟步行</view>
    </view>
    <button class="action-btn">开始今日行动</button>
  </view>
</template>

<script setup>
</script>

<style scoped>
.action-page {
  min-height: 100vh;
  background: #f7f8fb;
  padding: 24rpx;
}
.page-title {
  font-size: 36rpx;
  font-weight: 700;
  color: #2f3a4a;
  margin-bottom: 18rpx;
}
.action-card {
  background: #ffffff;
  border-radius: 16rpx;
  padding: 24rpx;
  box-shadow: 0 8rpx 20rpx rgba(0, 0, 0, 0.05);
  margin-bottom: 24rpx;
}
.card-title {
  display: block;
  font-size: 30rpx;
  color: #2f3a4a;
  margin-bottom: 12rpx;
}
.task-item {
  font-size: 26rpx;
  color: #4b5563;
  margin: 8rpx 0;
}
.action-btn {
  height: 88rpx;
  line-height: 88rpx;
  border: none;
  border-radius: 14rpx;
  background: linear-gradient(180deg, #86aaf0, #7298e8);
  color: #fff;
  font-size: 30rpx;
  font-weight: 600;
}
.action-btn::after {
  border: none;
}
</style>
