<template>
  <view class="login-wrapper">
    <AppNavBar title="登录" :show-back="false" variant="plain" />
    <view class="header-wave">
      <view class="wave-content">
        <view class="logo-box">
          <image class="logo-img" src="/static/logo.png" mode="aspectFit"></image>
        </view>
        <view class="welcome-box">
          <text class="greet">您好，</text>
          <text class="sub-greet">欢迎使用情绪管理系统</text>
        </view>
      </view>
    </view>

    <view class="form-section">
      <view class="input-pill">
        <image class="field-icon" src="https://img.icons8.com/ios/50/737373/phone.png"></image>
        <input 
          v-model="form.phone" 
          class="uni-input" 
          type="number" 
          maxlength="11"
          placeholder="请输入手机号" 
          placeholder-class="ph-style" 
        />
      </view>

      <view class="input-pill">
        <image class="field-icon" src="https://img.icons8.com/ios/50/737373/lock--v1.png"></image>
        <input 
          v-model="form.password" 
          class="uni-input" 
          type="password" 
          placeholder="请输入密码" 
          placeholder-class="ph-style" 
        />
      </view>

      <view class="action-bar">
        <text class="forgot-text" @click="goToForgetPwd">忘记密码？</text>
      </view>

      <button class="login-btn" :loading="loading" @click="handleLogin">登 录</button>
    </view>

    <view class="bottom-circles">
      <view class="c-1"></view>
      <view class="c-2"></view>
    </view>
  </view>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import AppNavBar from '@/components/AppNavBar.vue';
import { studentLogin } from '@/api/auth.js';
import { setToken, setUserInfo, clearToken, clearUserInfo } from '@/utils/api.js';

// 表单数据
const form = ref({
  phone: '',
  password: ''
});

// 登录状态
const loading = ref(false);

onMounted(() => {
  // 避免本地残留 access_token 影响登录页状态（也避免后续请求被误判为已登录）
  clearToken();
  clearUserInfo();
});

/**
 * 跳转到忘记密码页面
 */
const goToForgetPwd = () => {
  uni.navigateTo({ url: '/pages/login/forget-password' });
};

/**
 * 处理登录逻辑
 * 验证表单 -> 调用登录接口 -> 存储 token 和用户信息 -> 跳转拍照页
 */
const handleLogin = async () => {
  // 表单验证
  if (!form.value.phone) {
    uni.showToast({
      title: '请输入手机号',
      icon: 'none'
    });
    return;
  }

  // 验证手机号格式 (11 位数字)
  if (!/^1[3-9]\d{9}$/.test(form.value.phone)) {
    uni.showToast({
      title: '手机号格式不正确',
      icon: 'none'
    });
    return;
  }

  if (!form.value.password) {
    uni.showToast({
      title: '请输入密码',
      icon: 'none'
    });
    return;
  }

  // 开始登录
  loading.value = true;

  try {
    // 先清理旧 session，再发起登录（配合 skipToken 避免携带历史 token）
    clearToken();
    clearUserInfo();

    // 调用登录接口
    const res = await studentLogin({
      phone: form.value.phone,
      password: form.value.password
    });

    // 判断登录是否成功 (根据实际接口返回结构调整)
    if (res.code === 0 || res.code === 200) {
      // 登录成功，存储 token 和用户信息
      if (res.data && res.data.token) {
        setToken(res.data.token);
      }

      if (res.data) {
        if (res.data.userInfo) {
          setUserInfo(res.data.userInfo);
        } else if (res.data.userId != null && res.data.userId !== '') {
          // 与 Apifox 常见返回一致：data 为扁平 userId、nickname、userType，无 userInfo 包裹
          const { token: _t, userId, nickname, userType, ...rest } = res.data;
          setUserInfo({ userId, nickname, userType, ...rest });
        }
      }

      uni.showToast({
        title: '登录成功',
        icon: 'success'
      });

      // 延迟跳转，让用户看到成功提示
      setTimeout(() => {
        // 跳转到拍照上传页（tabBar 页面）
        uni.reLaunch({
          url: '/pages/index/capture'
        });
      }, 1500);
    } else {
      // 登录失败
      uni.showToast({
        title: res.msg || '登录失败',
        icon: 'none'
      });
    }
  } catch (error) {
    console.error('登录错误:', error);
    uni.showToast({
      title: error?.msg || '登录失败，请稍后重试',
      icon: 'none'
    });
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped>
.login-wrapper {
  min-height: 100vh;
  background-color: #ffffff;
  position: relative;
  overflow: hidden;
}

/* 顶部波浪还原：利用超大圆角矩形和位移 */
/* 找到 .header-wave 类进行以下调整 */
.header-wave {
  height: 320rpx;           /* 维持较矮的高度 */
  background-color: #E0F7F1;
  position: relative;
  border-bottom-left-radius: 80% 80rpx;
  border-bottom-right-radius: 80% 80rpx;
  padding: 200rpx 60rpx 0;  /* 锁定 Logo 和文字位置 */
  z-index: 1;
}

.wave-content {
  display: flex;
  align-items: center;
}

/* 修正后的 Logo 尺寸 */
.logo-box {
  width: 100rpx;
  height: 100rpx;
  background-color: #ffffff;
  border-radius: 20rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 30rpx;
  box-shadow: 0 4rpx 20rpx rgba(0,0,0,0.05);
  flex-shrink: 0; /* 防止被挤压 */
}

.logo-img {
  width: 70rpx;
  height: 70rpx;
}

.greet {
  font-size: 40rpx;
  font-weight: bold;
  color: #333;
  display: block;
}

.sub-greet {
  font-size: 30rpx;
  color: #666;
}

/* 输入框排版还原 */
.form-section {
  /* 将之前的负 margin 改为正 margin，让它降下来 */
  margin-top: 40rpx;        
  padding: 0 80rpx;
  position: relative;
  z-index: 2;
}

.input-pill {
  background-color: #F0F9F7;
  height: 110rpx;
  border-radius: 55rpx;
  margin-bottom: 40rpx;
  display: flex;
  align-items: center;
  padding: 0 45rpx;
}

.field-icon {
  width: 40rpx;
  height: 40rpx;
  margin-right: 20rpx;
  opacity: 0.6;
}

.uni-input {
  flex: 1;
  font-size: 30rpx;
}

.ph-style {
  color: #B2B2B2;
}

.action-bar {
  text-align: right;
  margin-bottom: 80rpx;
  padding-right: 10rpx;
}

.forgot-text {
  font-size: 26rpx;
  color: #5D78FF;
}

.login-btn {
  background-color: #48F295;
  color: #ffffff;
  height: 100rpx;
  line-height: 100rpx;
  border-radius: 50rpx;
  font-size: 34rpx;
  font-weight: bold;
  border: none;
}

/* 底部装饰 */
.bottom-circles {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 250rpx;
  pointer-events: none;
}

.c-1 {
  position: absolute;
  width: 600rpx;
  height: 400rpx;
  background-color: #E0F7F1;
  border-radius: 50%;
  bottom: -150rpx;
  left: -100rpx;
  opacity: 0.7;
}

.c-2 {
  position: absolute;
  width: 500rpx;
  height: 350rpx;
  background-color: #48F295;
  border-radius: 50%;
  bottom: -200rpx;
  right: -80rpx;
  opacity: 0.5;
}
</style>