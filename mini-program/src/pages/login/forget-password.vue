<template>
  <view class="edit-page">
    <AppNavBar title="找回密码" variant="cloud" />
    <view class="form-container">
      <view class="input-group">
        <text class="label">手机号</text>
        <input
          v-model="phone"
          class="pwd-input"
          type="number"
          placeholder="请输入手机号"
          maxlength="11"
        />
      </view>

      <view class="input-group">
        <text class="label">图形码</text>
        <input
          v-model="captcha"
          class="pwd-input"
          type="text"
          placeholder="请输入图形码"
        />
        <image class="captcha-img" src="https://dummyimage.com/120x40/f3e8ff/6b21a8&text=giV6J" mode="aspectFit"></image>
      </view>

      <view class="input-group">
        <text class="label">验证码</text>
        <input
          v-model="vCode"
          class="pwd-input"
          type="number"
          placeholder="请输入短信码"
          maxlength="6"
        />
        <view 
          class="get-code-text" 
          :class="{ 'disabled': countdown > 0 }"
          @click="sendCode"
        >
          {{ countdown > 0 ? `${countdown}s后重发` : '获取验证码' }}
        </view>
      </view>

      <view class="input-group">
        <text class="label">新密码</text>
        <input
          v-model="newPassword"
          class="pwd-input"
          type="password"
          placeholder="请输入新密码"
        />
      </view>
    </view>

    <view class="tips">
      <text>请确保输入的手机号为注册时绑定的号码。</text>
    </view>

    <view class="btn-group">
      <button
        class="save-btn"
        :class="{ 'disabled-btn': !canSubmit }"
        @click="handleSubmit"
      >
        确定修改
      </button>
    </view>

  </view>
</template>

<script setup>
import { ref, computed } from 'vue';
import AppNavBar from '@/components/AppNavBar.vue';

const phone = ref('');
const captcha = ref('');
const vCode = ref('');
const newPassword = ref('');
const countdown = ref(0);

// 校验按钮是否激活
const canSubmit = computed(() => {
  return (
    /^1[3-9]\d{9}$/.test(phone.value) &&
    captcha.value.length > 0 &&
    vCode.value.length >= 4 &&
    newPassword.value.length >= 6
  );
});

// 发送验证码倒计时
const sendCode = () => {
  if (countdown.value > 0 || !/^1[3-9]\d{9}$/.test(phone.value)) return;
  
  uni.showToast({ title: '验证码已发送', icon: 'none' });
  countdown.value = 60;
  const timer = setInterval(() => {
    countdown.value--;
    if (countdown.value <= 0) clearInterval(timer);
  }, 1000);
};

const handleSubmit = () => {
  if (!canSubmit.value) return;
  uni.showLoading({ title: '重置中...' });
  setTimeout(() => {
    uni.hideLoading();
    uni.showToast({ title: '重置成功', icon: 'success' });
    setTimeout(() => uni.navigateBack(), 1500);
  }, 1000);
};
</script>

<style scoped>
/* 完全复刻 edit 风格的 CSS */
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
}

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

.captcha-img {
  width: 140rpx;
  height: 60rpx;
  margin-left: 20rpx;
}

.get-code-text {
  font-size: 28rpx;
  color: #07C160;
  padding-left: 20rpx;
  border-left: 1px solid #E5E5E5;
  min-width: 160rpx;
  text-align: center;
}

.get-code-text.disabled {
  color: #B2B2B2;
}

.tips {
  padding: 24rpx 40rpx;
}

.tips text {
  font-size: 26rpx;
  color: #7F7F7F;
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