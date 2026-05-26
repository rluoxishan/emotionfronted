<template>
  <view class="edit-page">
    <AppNavBar title="修改邮箱" variant="cloud" />
    <view class="input-group">
      <input
        v-model="email"
        class="email-input"
        type="text"
        placeholder="请输入邮箱地址"
        :maxlength="50"
        focus
      />
      <view v-if="email.length > 0" class="clear-icon" @click="email = ''">×</view>
    </view>

    <view class="tips">
      <text v-if="!isValidFormat && email.length > 0" class="error-text">邮箱格式不正确</text>
      <text v-else>请填写常用的邮箱地址，以便我们通过邮件与您联系。</text>
    </view>

    <view class="btn-group">
      <button
        class="save-btn"
        :class="{ 'disabled-btn': !canSave }"
        @click="handleSave"
      >
        保存
      </button>
    </view>

  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import AppNavBar from '@/components/AppNavBar.vue';
import { updateUserProfile, getUserProfile } from '@/api/auth.js';

// 原始邮箱和当前邮箱
const originalEmail = ref('');
const email = ref('');

// 正则表达式：用于校验标准邮箱格式
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 校验 1：内容是否发生了改变
const isChanged = computed(() => {
  return email.value.trim() !== originalEmail.value.trim();
});

// 校验 2：当前输入的格式是否是合法的邮箱
const isValidFormat = computed(() => {
  if (email.value.trim() === '') return false;
  return emailRegex.test(email.value);
});

// 最终校验：只有既改变了，又符合格式，按钮才可用
const canSave = computed(() => {
  return isChanged.value && isValidFormat.value;
});

/**
 * 加载当前用户邮箱
 */
const loadUserInfo = async () => {
  try {
    const res = await getUserProfile();
    
    if (res.code === 0 || res.code === 200) {
      const data = res.data || res;
      originalEmail.value = data.base.email || '';
      email.value = originalEmail.value;
    }
  } catch (error) {
    uni.showToast({
      title: '获取信息失败',
      icon: 'none'
    });
  }
};

/**
 * 处理保存逻辑
 * 调用修改个人信息接口，只更新邮箱字段
 */
const handleSave = async () => {
  // 拦截非法点击
  if (!canSave.value) return;

  uni.showLoading({ title: '保存中...' });

  try {
    // 调用修改接口，只传递邮箱字段
    const res = await updateUserProfile({
      email: email.value.trim()
    });

    uni.hideLoading();

    if (res.code === 0 || res.code === 200) {
      uni.showToast({
        title: '邮箱更新成功',
        icon: 'success'
      });

      // 通知个人中心页面刷新数据
      uni.$emit('loadProfileData');

      setTimeout(() => {
        uni.navigateBack();
      }, 1500);
    } else {
      uni.showToast({
        title: res.msg || '修改失败',
        icon: 'none'
      });
    }
  } catch (error) {
    uni.hideLoading();
    uni.showToast({
      title: error?.msg || '修改失败，请稍后重试',
      icon: 'none'
    });
  }
};

// 页面加载时执行
onMounted(() => {
  loadUserInfo();
});
</script>

<style scoped>
.edit-page {
  min-height: 100vh;
  background-color: #EDEDED;
  padding-top: 30rpx;
}

.input-group {
  background-color: #FFFFFF;
  padding: 0 40rpx;
  height: 120rpx;
  display: flex;
  align-items: center;
  position: relative;
}

.email-input {
  flex: 1;
  height: 100%;
  font-size: 34rpx;
  color: #333333;
}

.clear-icon {
  width: 40rpx;
  height: 40rpx;
  background-color: #C9C9C9;
  color: #FFFFFF;
  border-radius: 50%;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 30rpx;
  line-height: 30rpx;
  margin-left: 20rpx;
  z-index: 10;
}

.tips {
  padding: 24rpx 40rpx;
  min-height: 40rpx; /* 保证提示语占据固定高度，防止文字切换时页面抖动 */
}

.tips text {
  font-size: 26rpx;
  color: #7F7F7F;
}

/* 输入错误时的红色提示文字 */
.tips .error-text {
  color: #FA5151; /* 微信标准错误红 */
}

.btn-group {
  padding: 80rpx 0;
  display: flex;
  justify-content: center;
}

.save-btn {
  width: 70%;
  height: 90rpx;
  line-height: 90rpx;
  background-color: #07C160; 
  color: #FFFFFF;
  font-size: 34rpx;
  font-weight: 500;
  border-radius: 16rpx;
  border: none;
  transition: background-color 0.3s;
}

.save-btn::after {
  border: none;
}

.save-btn.disabled-btn {
  background-color: #A9E9C2; 
  color: #FFFFFF;
}
</style>