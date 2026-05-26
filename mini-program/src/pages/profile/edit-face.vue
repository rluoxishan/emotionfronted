<template>
  <view class="edit-page">
    <AppNavBar title="录入人脸" variant="cloud" />
    <view class="avatar-preview-section">
      <view class="avatar-wrapper" @click="handleChooseImage">
        <image class="preview-image" :src="currentFace" mode="aspectFill"></image>
        <view class="upload-mask">
          <text class="mask-text">点击更换人脸底图</text>
        </view>
      </view>
    </view>

    <view class="tips">
      <text>请上传清晰正脸照片（建议光线充足、无遮挡），用于人脸核验。</text>
    </view>

    <view class="btn-group">
      <button class="save-btn" :class="{ 'disabled-btn': !isChanged }" @click="handleSave">
        保存修改
      </button>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import AppNavBar from '@/components/AppNavBar.vue';
import { uploadFace, getUserProfile } from '@/api/auth.js';

const defaultFace = 'https://mmbiz.qpic.cn/mmbiz/icTdbqWNOwNRna42FI242Lcia07jQodd2FJGIYQfG0LAJGFxM4FbnQP6yfMxBgJ0F3YRqJCJ1aPAK2dQagdusBZg/0';
const initialFace = ref('');
const currentFace = ref(defaultFace);

const isChanged = computed(() => currentFace.value !== '' && currentFace.value !== initialFace.value);

const loadFace = async () => {
  try {
    const res = await getUserProfile();
    if (res.code === 0 || res.code === 200) {
      const data = res.data || res;
      // 兼容不同字段命名：faceUrl / face_image_url / faceImageUrl
      const faceUrl =
        data?.faceUrl ||
        data?.faceImageUrl ||
        data?.face_image_url ||
        data?.base?.faceUrl ||
        data?.base?.faceImageUrl ||
        data?.base?.face_image_url ||
        '';
      initialFace.value = faceUrl || '';
      currentFace.value = faceUrl || defaultFace;
    }
  } catch {
    // ignore
  }
};

onMounted(() => loadFace());

const handleChooseImage = () => {
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: (res) => {
      currentFace.value = res.tempFilePaths[0];
    },
  });
};

const handleSave = async () => {
  if (!isChanged.value) return;
  uni.showLoading({ title: '上传中...' });
  try {
    const res = await uploadFace(currentFace.value);
    uni.hideLoading();
    if (res.code === 0 || res.code === 200) {
      uni.showToast({ title: '人脸信息更新成功', icon: 'success' });
      uni.$emit('loadProfileData');
      setTimeout(() => uni.navigateBack(), 1200);
    } else {
      uni.showToast({ title: res.msg || '上传失败', icon: 'none' });
    }
  } catch (e) {
    uni.hideLoading();
    uni.showToast({ title: e?.msg || '上传失败，请稍后重试', icon: 'none' });
  }
};
</script>

<style scoped>
.edit-page { min-height: 100vh; background-color: #EDEDED; display: flex; flex-direction: column; }
.avatar-preview-section { background-color: #FFFFFF; padding: 100rpx 0; display: flex; justify-content: center; align-items: center; }
.avatar-wrapper { width: 400rpx; height: 400rpx; position: relative; border-radius: 24rpx; overflow: hidden; box-shadow: 0 10rpx 40rpx rgba(0,0,0,0.1); }
.preview-image { width: 100%; height: 100%; }
.upload-mask { position: absolute; bottom: 0; left: 0; right: 0; height: 80rpx; background-color: rgba(0, 0, 0, 0.4); display: flex; justify-content: center; align-items: center; }
.mask-text { color: #FFFFFF; font-size: 24rpx; }
.tips { padding: 30rpx 40rpx; text-align: center; }
.tips text { font-size: 26rpx; color: #7F7F7F; }
.btn-group { padding: 60rpx 0; display: flex; justify-content: center; }
.save-btn { width: 70%; height: 90rpx; line-height: 90rpx; background-color: #07C160; color: #FFFFFF; font-size: 34rpx; font-weight: 500; border-radius: 16rpx; border: none; }
.save-btn::after { border: none; }
.save-btn.disabled-btn { background-color: #A9E9C2; color: #FFFFFF; }
</style>
