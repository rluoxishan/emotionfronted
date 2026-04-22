<template>
  <view class="detail-page">
    
    <view class="info-group">
      <view class="list-cell">
        <text class="cell-label">姓名</text>
        <view class="cell-content">
          <text class="cell-value">{{ userInfo.name }}</text>
        </view>
      </view>
      <view class="list-cell">
        <text class="cell-label">学号</text>
        <view class="cell-content">
          <text class="cell-value">{{ userInfo.studentId }}</text>
        </view>
      </view>
      <view class="list-cell">
        <text class="cell-label">手机号</text>
        <view class="cell-content">
          <text class="cell-value">{{ userInfo.phone }}</text>
        </view>
      </view>
    </view>

    <view class="info-group">
      <view class="list-cell">
        <text class="cell-label">学院</text>
        <view class="cell-content">
          <text class="cell-value">{{ userInfo.college }}</text>
        </view>
      </view>
      <view class="list-cell">
        <text class="cell-label">专业</text>
        <view class="cell-content">
          <text class="cell-value">{{ userInfo.major }}</text>
        </view>
      </view>
      <view class="list-cell">
        <text class="cell-label">班级</text>
        <view class="cell-content">
          <text class="cell-value">{{ userInfo.className }}</text>
        </view>
      </view>
      <view class="list-cell">
        <text class="cell-label">年级</text>
        <view class="cell-content">
          <text class="cell-value">{{ userInfo.grade }}</text>
        </view>
      </view>
    </view>

    <view class="footer-tips">
      <text>如需修改关键学籍或联系方式，请联系管理员</text>
    </view>

  </view>
</template>

<script setup>
import { reactive } from 'vue';

const userInfo = reactive({
  name: '张三',
  studentId: '2023150000',
  phone: '138****0000', // 手机号现在归属于详细信息
  college: '计算机与软件学院',
  major: '软件工程',
  className: '软件工程2301班',
  grade: '2023级'
});
</script>

<style scoped>
/* 样式保持不变 */
.detail-page { min-height: 100vh; background-color: #EDEDED; padding-top: 20rpx; }
.info-group { background-color: #FFFFFF; margin-bottom: 20rpx; }
.list-cell { display: flex; justify-content: space-between; align-items: center; padding: 32rpx; background-color: #FFFFFF; position: relative; }
.list-cell:not(:last-child)::after { content: ''; position: absolute; bottom: 0; left: 32rpx; right: 0; height: 1px; background-color: #E5E5E5; transform: scaleY(0.5); }
.cell-label { font-size: 32rpx; color: #333333; min-width: 160rpx; }
.cell-content { flex: 1; display: flex; justify-content: flex-end; align-items: center; }
.cell-value { font-size: 32rpx; color: #7F7F7F; text-align: right; }
.footer-tips { padding: 40rpx; text-align: center; }
.footer-tips text { font-size: 24rpx; color: #B2B2B2; }
</style>