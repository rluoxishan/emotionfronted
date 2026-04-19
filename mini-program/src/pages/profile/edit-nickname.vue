<template>
  <view class="edit-page">
    
    <view class="input-group">
      <input
        v-model="nickname"
        class="nickname-input"
        type="text"
        placeholder="请输入昵称"
        :maxlength="20"
        focus
      />
      <view v-if="nickname.length > 0" class="clear-icon" @click="nickname = ''">×</view>
    </view>

    <view class="btn-group">
      <button
        class="save-btn"
        :class="{ 'disabled-btn': !isChanged || nickname.trim() === '' }"
        @click="handleSave"
      >
        保存
      </button>
    </view>

  </view>
</template>

<script setup>
import { ref, computed } from 'vue';

// 模拟从全局状态或上一个页面传递过来的初始昵称
const originalName = '猪猪侠';
const nickname = ref(originalName);

// 校验逻辑：只有当名字发生改变，且不全是空格时，按钮才可用
const isChanged = computed(() => {
  return nickname.value !== originalName;
});

// 处理保存逻辑
const handleSave = () => {
  // 如果按钮处于不可用状态，直接拦截点击
  if (!isChanged.value || nickname.value.trim() === '') return;

  uni.showLoading({ title: '保存中...' });

  // 模拟请求后端 API 的延迟
  setTimeout(() => {
    uni.hideLoading();
    uni.showToast({
      title: '修改成功',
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
  padding-top: 30rpx; /* 顶部留白稍微加大一点 */
}

/* 优化后的输入框：变高、变宽敞 */
.input-group {
  background-color: #FFFFFF;
  padding: 0 40rpx; 
  height: 120rpx; /* 增加输入框高度 */
  display: flex;
  align-items: center;
  position: relative;
}

.nickname-input {
  flex: 1;
  height: 100%;
  font-size: 34rpx; /* 稍微放大一点字号 */
  color: #333333;
}

/* 微信原生的灰色小叉号按钮，稍微放大适配新高度 */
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
}

.tips text {
  font-size: 26rpx;
  color: #7F7F7F;
}

/* 优化后的按钮组：居中对齐 */
.btn-group {
  padding: 80rpx 0;
  display: flex;
  justify-content: center; /* 让按钮居中 */
}

/* 优化后的保存按钮：宽度变窄，视觉更精致 */
.save-btn {
  width: 70%; /* 将宽度缩窄到屏幕的 70% */
  height: 90rpx;
  line-height: 90rpx;
  background-color: #07C160; 
  color: #FFFFFF;
  font-size: 34rpx;
  font-weight: 500;
  border-radius: 16rpx; /* 圆角略微增大，更柔和 */
  border: none;
  transition: background-color 0.3s;
}

.save-btn::after {
  border: none;
}

/* 禁用状态下的半透明绿色 */
.save-btn.disabled-btn {
  background-color: #A9E9C2; 
  color: #FFFFFF;
}
</style>