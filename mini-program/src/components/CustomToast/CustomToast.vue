<template>
  <view class="custom-toast" v-if="show">
    <view class="toast-content">
      <view class="toast-icon" v-if="icon === 'success'">
        <text class="icon-text">✓</text>
      </view>
      <view class="toast-icon" v-else-if="icon === 'warning'">
        <text class="icon-text">⚠</text>
      </view>
      <view class="toast-icon" v-else-if="icon === 'error'">
        <text class="icon-text">✕</text>
      </view>
      <text class="toast-text">{{ title }}</text>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'

const show = ref(false)
const title = ref('')
const icon = ref('success')
const duration = ref(2000)

const showToast = (options) => {
  // 防止重复调用
  if (show.value) return
  title.value = options.title
  icon.value = options.icon || 'success'
  duration.value = options.duration || 2000
  show.value = true
  
  setTimeout(() => {
    show.value = false
  }, duration.value)
}

defineExpose({ showToast })
</script>

<style scoped>
.custom-toast {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 99999;
  pointer-events: none;
}

.toast-content {
  background: rgba(0, 0, 0, 0.75);
  border-radius: 20rpx;
  padding: 36rpx 52rpx;
  min-width: 260rpx;
  max-width: 650rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20rpx;
  box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.2);
}

.toast-icon {
  width: 76rpx;
  height: 76rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.toast-icon[class*="success"] {
  background: linear-gradient(135deg, #52c41a 0%, #73d13d 100%);
}

.toast-icon[class*="warning"] {
  background: linear-gradient(135deg, #faad14 0%, #ffc53d 100%);
}

.toast-icon[class*="error"] {
  background: linear-gradient(135deg, #ff4d4f 0%, #ff7875 100%);
}

.icon-text {
  color: white;
  font-size: 42rpx;
  font-weight: 700;
}

.toast-text {
  color: white;
  font-size: 30rpx;
  line-height: 1.6;
  text-align: center;
  font-weight: 500;
}
</style>