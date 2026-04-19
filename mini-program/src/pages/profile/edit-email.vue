<template>
  <view class="edit-page">
    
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
import { ref, computed } from 'vue';

// 模拟从全局状态或上一个页面传递过来的初始邮箱
const originalEmail = 'zhuzhu@example.com';
const email = ref(originalEmail);

// 正则表达式：用于校验标准邮箱格式
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 校验 1：内容是否发生了改变
const isChanged = computed(() => {
  return email.value !== originalEmail;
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

// 处理保存逻辑
const handleSave = () => {
  // 拦截非法点击
  if (!canSave.value) return;

  uni.showLoading({ title: '保存中...' });

  // 模拟请求后端 API 的延迟
  setTimeout(() => {
    uni.hideLoading();
    uni.showToast({
      title: '邮箱更新成功',
      icon: 'success'
    });

    // 保存成功后，延迟 1.5 秒自动返回上一页
    setTimeout(() => {
      uni.navigateBack();
    }, 1500);
  }, 800);
};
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