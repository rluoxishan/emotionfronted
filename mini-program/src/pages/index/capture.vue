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

    <view class="self-card">
      <view class="self-title">情绪自评</view>
      <view class="self-row">
        <text class="self-k">自评分：</text>
        <text class="self-v">{{ selfScore }}</text>
      </view>
      <slider
        class="self-slider"
        :value="selfScore"
        min="0"
        max="100"
        step="1"
        activeColor="#07C160"
        @changing="onSelfScoreChanging"
        @change="onSelfScoreChanging"
      />
      <view class="self-row mt8">
        <text class="self-k">描述：</text>
      </view>
      <textarea v-model="emotionDesc" class="self-textarea" placeholder="可选：描述一下此刻的感受（最多 200 字）" :maxlength="200" />
      <view class="self-row mt8">
        <text class="self-k">建议：</text>
      </view>
      <textarea v-model="suggestion" class="self-textarea" placeholder="可选：给自己一句建议（最多 200 字）" :maxlength="200" />
      <view class="self-hint">
        <text>说明：自评会自动关联到本次识别记录。</text>
      </view>
    </view>

    <view v-if="uploadResult" class="result-card">
      <view class="result-title">识别结果</view>
      <view class="result-row">
        <text class="k">人脸核验：</text>
        <text class="v strong" :class="{ ok: uploadResult?.faceVerify?.passed === true, bad: uploadResult?.faceVerify?.passed === false }">
          {{ facePassedText }}<text v-if="faceReasonText" class="sub-reason">（{{ faceReasonText }}）</text>
        </text>
      </view>
      <view class="result-row">
        <text class="k">相似度：</text>
        <text class="v strong">{{ uploadResult?.faceVerify?.similarityScore ?? '—' }}</text>
      </view>
      <view class="result-row">
        <text class="k">AI 情绪：</text>
        <text class="v strong emotion">{{ aiEmotionZhText }}<text v-if="emotionSuccessText" class="sub-reason">（{{ emotionSuccessText === '成功' ? '识别成功' : '识别失败' }}）</text></text>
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
        {{ submitting ? '识别中...' : '上传识别' }}
      </button>
    </view>

  </view>
</template>

<script setup>
import { ref, computed } from 'vue';
import {
  verifyAndJudge,
  createEmotionSelfAssessmentRecord,
  extractAiJudgeId,
  extractFaceVerifyRecordIdFromEmotionFlow,
  shouldSubmitSelfAssessment,
} from '@/api/emotion.js';

// 动态获取今天的日期
const now = new Date();
const todayDate = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`;

// 状态定义
const currentPhoto = ref(''); 
const selectedMood = ref(''); 
const uploadResult = ref(null);
const probeImageUrl = ref('');
const submitting = ref(false);
const hasRecognized = ref(false);
const selfScore = ref(70);
const emotionDesc = ref('');
const suggestion = ref('');

const emotionTypeZh = (v) => {
  const s = String(v ?? '').trim().toLowerCase();
  if (!s) return '';
  const map = {
    happy: '开心',
    calm: '平静',
    surprise: '惊喜',
    sad: '难过',
    angry: '愤怒',
  };
  return map[s] || v;
};

const facePassedText = computed(() => {
  const passed = uploadResult.value?.faceVerify?.passed;
  if (passed === true) return '通过';
  if (passed === false) return '未通过';
  return '—';
});
const faceReasonText = computed(() => {
  const fv = uploadResult.value?.faceVerify || {};
  const code = fv.code ? String(fv.code) : '';
  const msg = fv.message ? String(fv.message) : '';
  const text = `${code}${code && msg ? ' ' : ''}${msg}`.trim();
  return text;
});
const emotionSuccessText = computed(() => {
  const ok = uploadResult.value?.emotionJudge?.success;
  if (ok === true) return '成功';
  if (ok === false) return '失败';
  return '';
});
const aiEmotionZhText = computed(() => {
  const v = uploadResult.value?.emotionJudge?.aiEmotionType;
  return emotionTypeZh(v) || '—';
});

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

const onSelfScoreChanging = (e) => {
  const v = e?.detail?.value;
  selfScore.value = Number.isFinite(Number(v)) ? Number(v) : selfScore.value;
};

// 触发拍照或相册选择
const handleCapture = () => {
  uni.chooseMedia({
    count: 1, 
    mediaType: ['image'],
    sourceType: ['camera', 'album'],
    success: (res) => {
      currentPhoto.value = res.tempFiles[0].tempFilePath;
      hasRecognized.value = false;
      uploadResult.value = null;
      probeImageUrl.value = '';
    }
  });
};

// 校验按钮状态
const canSubmit = computed(() => {
  // 识别完成后必须重新选图才允许再次识别
  return currentPhoto.value !== '' && selectedMood.value !== '' && !submitting.value && !hasRecognized.value;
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
    // 1) multipart：优先 POST `/student/emotion/verify-and-judge`（人脸+情绪一次落库）；formData 附自评字段
    const raw = await verifyAndJudge(currentPhoto.value, {
      selfEmotionType: selectedMood.value,
      selfEmotionScore: selfScore.value,
      emotionDesc: emotionDesc.value.trim(),
      suggestion: suggestion.value.trim(),
    });
    const r = normalizeR(raw);
    const data = r.data || {};
    uploadResult.value = data;
    const url = data?.faceVerify?.probeImageUrl || data?.emotionJudge?.probeImageUrl || '';
    probeImageUrl.value = url;

    const passed = data?.faceVerify?.passed;

    // 2) JSON 自评 POST `/student/emotion/self-assessment`（与 multipart 分离；须带上后端要求的关联 id）
    if (shouldSubmitSelfAssessment(data, r.ok)) {
      try {
        const aiJudgeId = extractAiJudgeId(data);
        const faceVerifyRecordId = extractFaceVerifyRecordIdFromEmotionFlow(data);
        const body = {
          ...(aiJudgeId != null && aiJudgeId !== '' ? { aiJudgeId } : {}),
          ...(faceVerifyRecordId != null && faceVerifyRecordId !== '' ? { faceVerifyRecordId } : {}),
          assessmentTime: new Date().toISOString().slice(0, 19),
          selfEmotionType: selectedMood.value,
          selfEmotionScore: Number(selfScore.value),
          ...(emotionDesc.value.trim() ? { emotionDesc: emotionDesc.value.trim() } : {}),
          ...(suggestion.value.trim() ? { suggestion: suggestion.value.trim() } : {}),
        };
        const selfRes = await createEmotionSelfAssessmentRecord(body);
        const sr = normalizeR(selfRes);
        const bizFail = sr.ok && Object.prototype.hasOwnProperty.call(selfRes, 'data') && selfRes.data === false;
        if (!sr.ok || bizFail) {
          uni.showToast({
            title: selfRes.msg || '自评记录未写入（请确认后端需关联 aiJudgeId / faceVerifyRecordId）',
            icon: 'none',
          });
        }
      } catch (e) {
        uni.showToast({ title: e?.msg || '自评提交失败', icon: 'none' });
      }
    }

    uni.hideLoading();

    if (r.ok && passed === true) {
      uni.showToast({ title: '核验通过', icon: 'success' });
    } else if (passed === false) {
      uni.showToast({ title: '核验未通过', icon: 'none' });
    } else {
      uni.showToast({ title: r.msg || '请求完成', icon: 'none' });
    }

    // 上传识别完成后：请求整体成功或刷脸已通过即清空选图（便于区分「仅 AI 失败」）
    if (r.ok || passed === true) {
      currentPhoto.value = '';
      hasRecognized.value = true;
    }
  } catch (e) {
    uni.hideLoading();
    uni.showToast({ title: e?.msg || '请求失败，请稍后重试', icon: 'none' });
  } finally {
    submitting.value = false;
    // 若失败则允许用户基于当前照片重试；成功时已在 try 内清空并置灰
  }
};
</script>

<style scoped>
.capture-page {
  /* 允许滚动，避免内容过长导致“拍照卡片/按钮”被挤没 */
  min-height: calc(100vh - var(--window-top));
  overflow-y: auto; 
  box-sizing: border-box;
  background-color: #E6F7F4; 
  /* 预留少量底部空间，避免紧贴 TabBar；按钮不再吸底覆盖内容 */
  padding-bottom: 40rpx; 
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
  flex: 0 0 auto; /* 避免被后续自评卡片撑挤到不可见 */
  /* 给明确高度：避免“有图片时容器高度塌陷”导致看起来被压缩/消失 */
  height: 360rpx;
  min-height: 320rpx;
  max-height: 560rpx; /* 兼容极端长屏 */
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
  padding: 22rpx 40rpx; /* 再压缩一点，尽量同屏 */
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
  position: relative;
  margin: 18rpx 0 calc(env(safe-area-inset-bottom) + 18rpx);
  padding: 0 40rpx;
  display: flex;
  justify-content: center;
  background: transparent;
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
  color: #60717c;
}
.v {
  flex: 1;
  font-size: 26rpx;
  color: #20313f;
  line-height: 1.4;
}
.strong {
  font-weight: 800;
  font-size: 28rpx;
}
.sub-reason {
  font-weight: 500;
  font-size: 24rpx;
  color: #6d7e88;
}
.ok { color: #07C160; font-weight: 700; }
.bad { color: #FA5151; font-weight: 800; }
.emotion {
  color: #2E8BFF;
}
.link { color: #2E8BFF; text-decoration: underline; }

.self-card {
  margin: 0 40rpx 12rpx;
  background: #ffffff;
  border: 1px solid rgba(7, 193, 96, 0.18);
  border-radius: 22rpx;
  padding: 12rpx 14rpx;
  box-shadow: 0 10rpx 24rpx rgba(7, 193, 96, 0.06);
}
.self-title {
  font-size: 28rpx;
  font-weight: 800;
  color: #20313f;
  margin-bottom: 6rpx;
}
.self-row { display: flex; align-items: center; }
.self-k { font-size: 24rpx; color: #60717c; }
.self-v { margin-left: 10rpx; font-size: 30rpx; font-weight: 900; color: #07C160; }
.self-slider { margin-top: 2rpx; }
.self-textarea {
  width: 100%;
  /* 再砍一半以上，尽量同屏 */
  min-height: 32rpx;
  height: 56rpx;
  margin-top: 6rpx;
  padding: 10rpx 12rpx;
  background: #f7fffb;
  border: 1px solid rgba(7, 193, 96, 0.18);
  border-radius: 14rpx;
  font-size: 24rpx;
  color: #20313f;
  box-sizing: border-box;
}
.self-hint { margin-top: 8rpx; }
.self-hint text { font-size: 22rpx; color: #8a9aa3; }
.mt8 { margin-top: 8rpx; }

.submit-btn.disabled-btn {
  background-color: #cfeee0;
  color: rgba(20, 52, 43, 0.45);
}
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