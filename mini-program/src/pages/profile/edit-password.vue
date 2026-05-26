<template>
  <view class="edit-page">
    <AppNavBar title="修改密码" variant="cloud" />
    <view class="form-container">
      <view class="input-group">
        <text class="label">新密码</text>
        <input
          v-model="password"
          class="pwd-input"
          type="password"
          placeholder="请输入新密码"
          placeholder-class="placeholder"
        />
      </view>
    </view>

    <view class="tips">
      <text v-if="errorMsg" class="error-text">{{ errorMsg }}</text>
      <text v-else>密码建议包含字母与数字，长度不少于6位。</text>
    </view>

    <view class="btn-group">
      <button
        class="save-btn"
        :class="{ 'disabled-btn': !canSave }"
        @click="handleSave"
      >
        确认修改
      </button>
    </view>

  </view>
</template>

<script setup>
import { ref, computed } from 'vue';
import AppNavBar from '@/components/AppNavBar.vue';
import { updatePassword } from '@/api/auth.js';
import { clearToken, clearUserInfo } from '@/utils/api.js';

const password = ref('');

// 实时校验逻辑
const errorMsg = computed(() => {
  if (password.value && password.value.length < 6) {
    return '密码长度不少于6位';
  }
  return '';
});

// 按钮激活状态
const canSave = computed(() => {
  return (
    password.value.length >= 6 &&
    !errorMsg.value
  );
});

/**
 * 处理保存逻辑
 * 调用修改密码接口
 */
const handleSave = async () => {
  if (!canSave.value) return;

  uni.showLoading({ title: '修改中...' });
  
  try {
    const res = await updatePassword({
      password: password.value
    });

    uni.hideLoading();
    
    if (res.code === 0 || res.code === 200) {
      uni.showToast({ title: '密码已重置', icon: 'success' });
      
      // 清空 token 和用户信息
      clearToken();
      clearUserInfo();
      
      setTimeout(() => {
        // 跳转到登录页
        uni.reLaunch({
          url: '/pages/login/login'
        });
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
</script>

<style scoped>
.edit-page {
  min-height: 100vh;
  background-color: #EDEDED;
  padding-top: 30rpx;
}

.form-container {
  background-color: #FFFFFF;
}

.input-group {
  padding: 0 40rpx;
  height: 120rpx;
  display: flex;
  align-items: center;
  position: relative;
  background-color: #FFFFFF;
}

/* 分割线 */
.input-group:not(:last-child)::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 40rpx;
  right: 0;
  height: 1px;
  background-color: #E5E5E5;
  transform: scaleY(0.5);
}

.label {
  width: 160rpx;
  font-size: 32rpx;
  color: #333;
}

.pwd-input {
  flex: 1;
  height: 100%;
  font-size: 32rpx;
  color: #333;
}

.placeholder {
  color: #B2B2B2;
}

.tips {
  padding: 24rpx 40rpx;
  min-height: 40rpx;
}

.tips text {
  font-size: 26rpx;
  color: #7F7F7F;
}

.error-text {
  color: #FA5151;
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
}

.save-btn.disabled-btn {
  background-color: #A9E9C2; 
}
</style>