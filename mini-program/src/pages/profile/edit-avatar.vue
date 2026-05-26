<template>
  <view class="edit-page">
    <AppNavBar title="更换头像" variant="cloud" />
    <view class="avatar-preview-section">
      <view class="avatar-wrapper" @click="handleChooseImage">
        <image 
          class="preview-image" 
          :src="currentAvatar" 
          mode="aspectFill"
        ></image>
        <view class="upload-mask">
          <text class="mask-text">点击更换头像</text>
        </view>
      </view>
    </view>

    <view class="tips">
      <text>建议上传正方形的高清图片，展示效果更佳</text>
    </view>

    <view class="btn-group">
      <button
        class="save-btn"
        :class="{ 'disabled-btn': !isChanged }"
        @click="handleSave"
      >
        保存修改
      </button>
    </view>

  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import AppNavBar from '@/components/AppNavBar.vue';
import { uploadAvatar, getUserProfile } from '@/api/auth.js';

// 初始头像
const initialAvatar = ref('');
const currentAvatar = ref('');

// 校验：只有当用户选择了新图片，保存按钮才激活
const isChanged = computed(() => {
  return currentAvatar.value !== initialAvatar.value && currentAvatar.value !== '';
});

/**
 * 加载当前用户头像
 */
const loadUserInfo = async () => {
  try {
    const res = await getUserProfile();
    
    if (res.code === 0 || res.code === 200) {
      const data = res.data || res;
      initialAvatar.value = data.base.avatarUrl || '';
      currentAvatar.value = initialAvatar.value;
    }
  } catch (error) {
    uni.showToast({
      title: '获取头像失败',
      icon: 'none'
    });
  }
};

// 页面加载时执行
onMounted(() => {
  loadUserInfo();
});

// 调用微信原生接口选择图片
const handleChooseImage = () => {
  uni.chooseImage({
    count: 1, // 最多可以选择几张
    sizeType: ['compressed'], // 可以指定是原图还是压缩图，默认二者都有
    sourceType: ['album', 'camera'], // 从相册选择或从相机拍摄
    success: (res) => {
      // 拿到本地临时路径
      currentAvatar.value = res.tempFilePaths[0];
    }
  });
};

/**
 * 处理保存/上传逻辑
 * 调用上传头像接口
 */
const handleSave = async () => {
  if (!isChanged.value) return;

  uni.showLoading({ title: '上传中...' });

  try {
    const res = await uploadAvatar(currentAvatar.value);

    uni.hideLoading();
    
    if (res.code === 0 || res.code === 200) {
      uni.showToast({
        title: '头像设置成功',
        icon: 'success'
      });

      // 通知个人中心页面刷新数据
      uni.$emit('loadProfileData');

      // 延迟后返回
      setTimeout(() => {
        uni.navigateBack();
      }, 1500);
    } else {
      uni.showToast({
        title: res.msg || '上传失败',
        icon: 'none'
      });
    }
  } catch (error) {
    uni.hideLoading();
    console.error('上传头像失败:', error);
    uni.showToast({
      title: error?.msg || '上传失败，请稍后重试',
      icon: 'none'
    });
  }
};
</script>

<style scoped>
.edit-page {
  min-height: 100vh;
  background-color: #EDEDED;
  display: flex;
  flex-direction: column;
}

/* 顶部预览区：通过 Flex 居中 */
.avatar-preview-section {
  background-color: #FFFFFF;
  padding: 100rpx 0;
  display: flex;
  justify-content: center;
  align-items: center;
}

.avatar-wrapper {
  width: 400rpx;
  height: 400rpx;
  position: relative;
  border-radius: 24rpx;
  overflow: hidden;
  box-shadow: 0 10rpx 40rpx rgba(0,0,0,0.1);
}

.preview-image {
  width: 100%;
  height: 100%;
}

/* 半透明提示遮罩层 */
.upload-mask {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 80rpx;
  background-color: rgba(0, 0, 0, 0.4);
  display: flex;
  justify-content: center;
  align-items: center;
}

.mask-text {
  color: #FFFFFF;
  font-size: 24rpx;
}

.tips {
  padding: 30rpx 40rpx;
  text-align: center;
}

.tips text {
  font-size: 26rpx;
  color: #7F7F7F;
}

.btn-group {
  padding: 60rpx 0;
  display: flex;
  justify-content: center;
}

/* 沿用你要求的 70% 宽度的绿色按钮 */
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

.save-btn::after {
  border: none;
}

.save-btn.disabled-btn {
  background-color: #A9E9C2; 
  color: #FFFFFF;
}
</style>