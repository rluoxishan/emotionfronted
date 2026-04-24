<template>
  <view class="face-page">
    <view class="card">
      <view class="title">人脸信息</view>
      <view v-if="!faceUrl" class="empty">
        <text>暂无人脸信息</text>
      </view>
      <view v-else class="img-wrap" @click="preview">
        <image class="img" :src="faceUrl" mode="aspectFill"></image>
        <view class="hint">
          <text>点击预览</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { getUserProfile } from '@/api/auth.js';

const faceUrl = ref('');

const load = async () => {
  try {
    const res = await getUserProfile();
    if (res.code === 0 || res.code === 200) {
      const data = res.data || res;
      faceUrl.value =
        data?.faceUrl ||
        data?.faceImageUrl ||
        data?.face_image_url ||
        data?.base?.faceUrl ||
        data?.base?.faceImageUrl ||
        data?.base?.face_image_url ||
        '';
    }
  } catch {
    // ignore
  }
};

onMounted(() => load());

const preview = () => {
  if (!faceUrl.value) return;
  uni.previewImage({ urls: [faceUrl.value] });
};
</script>

<style scoped>
.face-page { min-height: 100vh; background: #EDEDED; padding: 24rpx; box-sizing: border-box; }
.card { background: #fff; border-radius: 18rpx; padding: 24rpx; border: 1px solid #e9eef2; }
.title { font-size: 34rpx; font-weight: 700; color: #20313f; margin-bottom: 18rpx; }
.empty { padding: 80rpx 0; text-align: center; color: #9aa7b0; font-size: 28rpx; }
.img-wrap { position: relative; border-radius: 18rpx; overflow: hidden; border: 1px solid #eef1f4; }
.img { width: 100%; height: 520rpx; background: #f7f7f7; }
.hint { position: absolute; left: 0; right: 0; bottom: 0; height: 72rpx; background: rgba(0,0,0,0.35); display: flex; align-items: center; justify-content: center; }
.hint text { color: #fff; font-size: 26rpx; }
</style>
