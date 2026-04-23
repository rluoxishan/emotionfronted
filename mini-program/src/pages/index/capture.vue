<template>
  <view class="capture-page">
    
    <view class="header">
      <text class="date-title">{{ todayDate }}</text>
      <text class="sub-greeting">Hi~ 记录下这一刻吧 ✨</text>
    </view>

    <view class="photo-card" @click="handleCapture">
      <image 
        v-if="currentPhoto" 
        class="preview-image" 
        :src="currentPhoto" 
        mode="aspectFill"
      ></image>
      
      <view v-else class="empty-state">
        <view class="camera-icon-wrapper">
          <image class="camera-img" src="https://img.icons8.com/ios-filled/100/7ED3A1/camera--v1.png" mode="aspectFit"></image>
        </view>
        <text class="upload-tips">点击拍摄/上传照片</text>
      </view>
    </view>

    <view class="mood-section">
      <text class="section-title">现在的心情是？</text>
      <view class="mood-list">
        <view 
          class="mood-item" 
          v-for="(item, index) in moodOptions" 
          :key="index"
          @click="selectMood(item.value)"
        >
          <view 
            class="mood-emoji" 
            :class="[item.bgClass, selectedMood === item.value ? 'active-mood' : '']"
          >
            <text class="emoji-text">{{ item.emoji }}</text>
          </view>
          <text class="mood-label" :class="{ 'active-label': selectedMood === item.value }">
            {{ item.label }}
          </text>
        </view>
      </view>
    </view>

    <view v-if="uploadResult" class="result-card">
      <view class="result-title">识别结果</view>
      <view class="result-row">
        <text class="k">人脸核验：</text>
        <text class="v" :class="{ ok: uploadResult?.faceVerify?.passed === true, bad: uploadResult?.faceVerify?.passed === false }">
          {{ uploadResult?.faceVerify?.passed === true ? '通过' : (uploadResult?.faceVerify?.passed === false ? '未通过' : '—') }}
        </text>
      </view>
      <view class="result-row">
        <text class="k">相似度：</text>
        <text class="v">{{ uploadResult?.faceVerify?.similarityScore ?? '—' }}</text>
      </view>
      <view class="result-row">
        <text class="k">情绪识别：</text>
        <text class="v">{{ uploadResult?.emotionJudge?.success ? '成功' : '失败' }}</text>
      </view>
      <view class="result-row">
        <text class="k">AI 情绪：</text>
        <text class="v">{{ uploadResult?.emotionJudge?.aiEmotionType || '—' }}</text>
      </view>
      <view class="result-row" v-if="uploadResult?.emotionJudge?.aiAnalysis">
        <text class="k">分析：</text>
        <text class="v">{{ uploadResult?.emotionJudge?.aiAnalysis }}</text>
      </view>
      <view class="result-row" v-if="probeImageUrl">
        <text class="k">回看照片：</text>
        <text class="v link" @click="uni.previewImage({ urls: [probeImageUrl] })">点击预览</text>
      </view>
    </view>

    <view class="btn-group">
      <button 
        class="submit-btn" 
        :class="{ 'disabled-btn': !canSubmit }" 
        @click="handleSubmit"
      >
        {{ submitting ? '识别中...' : '发布动态' }}
      </button>
    </view>

  </view>
</template>

<script setup>
import { ref, computed } from 'vue';
import { verifyAndJudge } from '@/api/emotion.js';

// 动态获取今天的日期
const now = new Date();
const todayDate = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`;

// 状态定义
const currentPhoto = ref(''); 
const selectedMood = ref(''); 
const uploadResult = ref(null);
const probeImageUrl = ref('');
const submitting = ref(false);

const moodOptions = [
  { label: '开心', value: 'happy', emoji: '😊', bgClass: 'bg-happy' },
  { label: '平静', value: 'calm', emoji: '😐', bgClass: 'bg-calm' },
  { label: '惊喜', value: 'surprise', emoji: '😲', bgClass: 'bg-surprise' },
  { label: '难过', value: 'sad', emoji: '😢', bgClass: 'bg-sad' },
  { label: '愤怒', value: 'angry', emoji: '😡', bgClass: 'bg-angry' }
];

// 选择心情
const selectMood = (val) => {
  selectedMood.value = val;
};

// 触发拍照或相册选择
const handleCapture = () => {
  uni.chooseMedia({
    count: 1, 
    mediaType: ['image'],
    sourceType: ['camera', 'album'],
    success: (res) => {
      currentPhoto.value = res.tempFiles[0].tempFilePath;
    }
  });
};

// 校验按钮状态
const canSubmit = computed(() => {
  return currentPhoto.value !== '' && selectedMood.value !== '' && !submitting.value;
});

const normalizeR = (res) => {
  if (!res) return { ok: false, msg: '空响应', data: null };
  const code = res.code;
  const ok = code === 0 || code === 200;
  return { ok, msg: res.msg || '', data: res.data ?? res };
};

// 真实提交：上传图片 -> 人脸核验 -> 情绪识别（编排接口）
const handleSubmit = async () => {
  if (!canSubmit.value) return;

  submitting.value = true;
  uploadResult.value = null;
  probeImageUrl.value = '';
  uni.showLoading({ title: '识别中...' });

  try {
    const raw = await verifyAndJudge(currentPhoto.value, {
      // device 可选：如需传设备标识，可在这里取系统信息拼一个
      // device: uni.getSystemInfoSync()?.deviceId || ''
    });
    const r = normalizeR(raw);
    const data = r.data || {};
    uploadResult.value = data;
    const url = data?.faceVerify?.probeImageUrl || data?.emotionJudge?.probeImageUrl || '';
    probeImageUrl.value = url;
    if (url) currentPhoto.value = url; // 用对象存储 URL 替换本地临时图，便于“当天回看”

    uni.hideLoading();

    const passed = data?.faceVerify?.passed;
    if (r.ok && passed === true) {
      uni.showToast({ title: '核验通过', icon: 'success' });
    } else if (passed === false) {
      uni.showToast({ title: '核验未通过', icon: 'none' });
    } else {
      uni.showToast({ title: r.msg || '请求完成', icon: 'none' });
    }
  } catch (e) {
    uni.hideLoading();
    uni.showToast({ title: e?.msg || '请求失败，请稍后重试', icon: 'none' });
  } finally {
    submitting.value = false;
  }
};
</script>

<style scoped>
.capture-page {
  /* 改为自适应高度并防止滚动，减去导航栏高度 */
  height: calc(100vh - var(--window-top));
  overflow: hidden; 
  box-sizing: border-box;
  background-color: #E6F7F4; 
  /* 加大底部留白，将按钮向上托起 */
  padding-bottom: 80rpx; 
  display: flex;
  flex-direction: column;
}

/* 头部样式 */
.header {
  padding: 40rpx 40rpx 20rpx;
}
.date-title {
  display: block;
  font-size: 48rpx;
  font-weight: bold;
  color: #333333;
}
.sub-greeting {
  display: block;
  font-size: 28rpx;
  color: #7F7F7F;
  margin-top: 10rpx;
}

/* 拍照大卡片 - 高度改为弹性自适应 */
.photo-card {
  margin: 10rpx 40rpx;
  flex: 1; /* 自动撑满剩余空间，不再写死高度 */
  max-height: 560rpx; /* 限制最大高度，防止屏幕过长时拉伸太夸张 */
  background-color: #FFFFFF;
  border-radius: 40rpx;
  border: 4rpx dashed #D1EAE5;
  display: flex;
  justify-content: center;
  align-items: center;
  overflow: hidden;
  box-shadow: 0 10rpx 30rpx rgba(126, 211, 161, 0.1);
  transition: all 0.2s;
}
.photo-card:active {
  transform: scale(0.98);
}
.preview-image {
  width: 100%;
  height: 100%;
  border-radius: 36rpx;
}

/* 空状态样式 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.camera-icon-wrapper {
  width: 140rpx;
  height: 140rpx;
  background-color: #E6F7F4;
  border-radius: 50%;
  display: flex;
  justify-content: center;
  align-items: center;
  margin-bottom: 24rpx;
}
.camera-img {
  width: 64rpx;
  height: 64rpx;
  opacity: 0.8;
}
.upload-tips {
  font-size: 30rpx;
  color: #7ED3A1;
  font-weight: bold;
}

/* 心情选择区 */
.mood-section {
  padding: 30rpx 40rpx; /* 稍微压缩一下上下内边距 */
}
.section-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 30rpx;
  display: block;
}
.mood-list {
  display: flex;
  justify-content: space-between;
}
.mood-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.mood-emoji {
  width: 90rpx;
  height: 90rpx;
  border-radius: 24rpx;
  display: flex;
  justify-content: center;
  align-items: center;
  margin-bottom: 12rpx;
  border: 4rpx solid transparent;
  transition: all 0.2s;
}
.emoji-text {
  font-size: 44rpx;
}
.mood-label {
  font-size: 24rpx;
  color: #999999;
}

/* 各心情背景色映射 */
.bg-happy { background-color: #C1E8D5; }
.bg-calm { background-color: #D1ECF1; }
.bg-surprise { background-color: #FFF3CD; }
.bg-sad { background-color: #F8D7DA; }
.bg-angry { background-color: #F8D7DA; } 

/* 选中状态 */
.active-mood {
  border-color: #07C160;
  transform: scale(1.1);
  box-shadow: 0 8rpx 16rpx rgba(0,0,0,0.1);
}
.active-label {
  color: #07C160;
  font-weight: bold;
}

/* 按钮组 */
.btn-group {
  margin-top: auto; 
  padding: 0 40rpx;
  display: flex;
  justify-content: center;
}

.result-card {
  margin: 0 40rpx 18rpx;
  background: #ffffff;
  border: 1px solid #cbe4e2;
  border-radius: 22rpx;
  padding: 16rpx;
  box-shadow: 0 10rpx 24rpx rgba(31, 79, 70, 0.06);
}
.result-title {
  font-size: 28rpx;
  font-weight: 700;
  color: #20313f;
  margin-bottom: 10rpx;
}
.result-row {
  display: flex;
  margin-top: 6rpx;
}
.k {
  min-width: 150rpx;
  font-size: 24rpx;
  color: #50606a;
}
.v {
  flex: 1;
  font-size: 24rpx;
  color: #20313f;
}
.ok { color: #07C160; font-weight: 700; }
.bad { color: #FA5151; font-weight: 700; }
.link { color: #2E8BFF; text-decoration: underline; }
.submit-btn {
  width: 80%;
  height: 96rpx;
  line-height: 96rpx;
  background-color: #07C160;
  color: #FFF;
  font-size: 34rpx;
  font-weight: bold;
  border-radius: 48rpx;
  box-shadow: 0 10rpx 20rpx rgba(7, 193, 96, 0.3);
}
.submit-btn::after {
  border: none;
}
.disabled-btn {
  background-color: #A9E9C2;
  box-shadow: none;
}
</style>