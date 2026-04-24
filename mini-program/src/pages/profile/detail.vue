<template>
  <view class="detail-page">
    <view class="info-group">
      <view class="list-cell clickable" @click="go('/pages/profile/edit-avatar')">
        <text class="cell-label">头像</text>
        <view class="cell-content">
          <image class="avatar" :src="userInfo.avatarUrl || defaultAvatar" mode="aspectFill"></image>
          <text class="arrow">›</text>
        </view>
      </view>
      <view class="list-cell clickable" @click="go('/pages/profile/face-info')">
        <text class="cell-label">人脸信息</text>
        <view class="cell-content">
          <text class="cell-value">{{ userInfo.faceUrl ? '已录入' : '未录入' }}</text>
          <text class="arrow">›</text>
        </view>
      </view>
      <view class="list-cell clickable" @click="go('/pages/profile/edit-nickname')">
        <text class="cell-label">昵称</text>
        <view class="cell-content">
          <text class="cell-value">{{ userInfo.nickname }}</text>
          <text class="arrow">›</text>
        </view>
      </view>
      <view class="list-cell clickable" @click="go('/pages/profile/edit-email')">
        <text class="cell-label">邮箱</text>
        <view class="cell-content">
          <text class="cell-value">{{ userInfo.email }}</text>
          <text class="arrow">›</text>
        </view>
      </view>
    </view>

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
import { reactive, onMounted } from 'vue';
import { getUserProfile } from '@/api/auth.js';
import { resolveStudentOrgLabels } from '@/api/schoolOrg.js';

const userInfo = reactive({
  avatarUrl: '',
  faceUrl: '',
  nickname: '加载中...',
  email: '加载中...',
  name: '加载中...',
  studentId: '加载中...',
  phone: '加载中...',
  college: '加载中...',
  major: '加载中...',
  className: '加载中...',
  grade: '加载中...'
});

const defaultAvatar = 'https://mmbiz.qpic.cn/mmbiz/icTdbqWNOwNRna42FI242Lcia07jQodd2FJGIYQfG0LAJGFxM4FbnQP6yfMxBgJ0F3YRqJCJ1aPAK2dQagdusBZg/0';

const go = (url) => {
  uni.navigateTo({ url });
};

/**
 * 加载用户详细信息
 */
const loadUserProfile = async () => {
  try {
    const res = await getUserProfile();
    
    if (res.code === 0 || res.code === 200) {
      const data = res.data || res;
      
      // 更新页面数据 - 根据实际返回字段映射
      userInfo.avatarUrl = data.base?.avatarUrl || '';
      userInfo.faceUrl =
        data?.faceUrl ||
        data?.faceImageUrl ||
        data?.face_image_url ||
        data.base?.faceUrl ||
        data.base?.faceImageUrl ||
        data.base?.face_image_url ||
        '';
      userInfo.nickname = data.base?.nickname || data.base?.realName || '暂无昵称';
      userInfo.email = data.base?.email || '暂无邮箱';
      userInfo.name = data.base.realName || data.base.nickname || '暂无数据';
      userInfo.studentId = data.studentInfo?.studentCode || '暂无数据';
      userInfo.phone = data.base.phone || '暂无数据';
      // 学院/专业/班级/年级：与管理员 school-org 一致，用 ID 调 GET 拉名称（需后端开放只读，见 schoolOrg.js 注释）
      const si = data.studentInfo;
      try {
        const org = await resolveStudentOrgLabels(si);
        userInfo.college = org.college;
        userInfo.major = org.major;
        userInfo.className = org.className;
        userInfo.grade = org.grade;
      } catch (e) {
        console.warn('org labels', e);
        userInfo.college = '暂无数据';
        userInfo.major = '暂无数据';
        userInfo.className = '暂无数据';
        userInfo.grade = '暂无数据';
      }
    } else {
      uni.showToast({
        title: res.msg || '获取信息失败',
        icon: 'none'
      });
    }
  } catch (error) {
    console.error('获取用户信息失败:', error);
    uni.showToast({
      title: '获取信息失败，请稍后重试',
      icon: 'none'
    });
  }
};

// 页面加载时执行
onMounted(() => {
  loadUserProfile();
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
.clickable { cursor: pointer; }
.arrow { margin-left: 16rpx; color: #9aa7b0; font-size: 34rpx; }
.avatar { width: 64rpx; height: 64rpx; border-radius: 50%; border: 2rpx solid #eef1f4; background: #f8f8f8; }
.footer-tips { padding: 40rpx; text-align: center; }
.footer-tips text { font-size: 24rpx; color: #B2B2B2; }
</style>