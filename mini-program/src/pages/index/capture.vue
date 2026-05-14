<template>
  <view class="capture-home">
    <view class="main-view" :class="{ 'blur-bg': isPopupVisible }">
      
      <view class="header-section">
        <view class="header-left">
          <text class="year-text">{{ currentYear }}年</text>
          <text class="date-text">{{ currentDate }}</text>
        </view>
        <view class="header-right">
          <text class="hi-text">Hi~</text>
          <text class="greeting-text">今天也要好好照顾自己呀</text>
        </view>
      </view>
      <view class="divider"></view>

      <view class="calendar-card">
        <view class="week-header">
          <text v-for="day in ['日', '一', '二', '三', '四', '五', '六']" :key="day" class="week-text">{{ day }}</text>
        </view>
        <view class="calendar-grid">
          <view v-for="(cell, idx) in calendarCells" :key="idx" class="cal-cell">
            <text v-if="!cell.empty" class="cal-date">{{ cell.date }}</text>
            <view v-if="!cell.empty" class="cal-icon" :class="cell.mood ? 'has-mood mood-' + cell.rawMood : ''">
              <text v-if="cell.mood" class="mood-emoji">{{ cell.mood }}</text>
              <text v-else class="cloud-emoji">☁️</text>
            </view>
          </view>
        </view>
      </view>

      <view class="bottom-action-bar">
        <button class="action-btn btn-left" @click="showLatestResult">
          <text class="btn-icon">⭐</text> <text class="btn-text">识别结果</text>
        </button>
        <button class="action-btn btn-right" @click="openPopup('form')">
          <text class="btn-icon">📷</text> <text class="btn-text">记录今天的情绪吧</text>
        </button>
      </view>
    </view>

    <view v-if="isPopupVisible" class="popup-overlay" @click="closePopup">
      <view class="popup-container" @click.stop>
        <view class="close-btn" @click="closePopup">✕</view>
        
        <view class="popup-content-fixed">

          <view v-if="popupState === 'form'" class="form-state">
            <view class="circle-selector-wrapper">
              <view class="circle-dashed">
                <view class="inner-circle-dashed"></view>
                
                <view class="center-photo" @click="handleCapture">
                  <image v-if="currentPhoto" class="preview-img" :src="currentPhoto" mode="aspectFill"></image>
                  <view v-else class="upload-placeholder">
                    <image class="placeholder-icon" src="https://img.icons8.com/ios-filled/50/737373/user-male-circle.png" />
                    <text class="upload-hint">点击传图</text>
                  </view>
                </view>

                <view 
                  v-for="(item, index) in moodOptions" :key="item.value"
                  class="mood-orb" :class="{ 'active': selectedMood === item.value }"
                  :style="getOrbStyle(index, moodOptions.length)" @click="selectMood(item.value)"
                >
                  <text class="orb-emoji">{{ item.emoji }}</text>
                  <view v-if="selectedMood === item.value" class="active-badge">❤️</view>
                </view>
              </view>
            </view>

            <view class="section-divider">
              <text class="divider-text">请选择一个图标代表今天的情绪</text>
            </view>

            <view class="input-group">
              <view class="row-item">
                <text class="label">情绪评分</text>
                <slider class="mood-slider" :value="selfScore" min="0" max="100" activeColor="#42D392" block-size="18" @change="e => selfScore = e.detail.value" />
                <text class="val">{{ selfScore }}</text>
              </view>
              <view class="row-item col">
                <text class="label">日记</text>
                <textarea v-model="emotionDesc" class="diary-input" placeholder="请描述一下今天的心情（可为空）" :maxlength="100" />
              </view>
            </view>

            <button class="submit-btn" :class="{ 'disabled': !canSubmit }" :loading="submitting" @click="handleSubmit">上 传</button>
          </view>

          <view v-else-if="popupState === 'result'" class="result-state">
            <view class="result-header">
              <image class="result-avatar" :src="probeImageUrl || currentPhoto" mode="aspectFill"></image>
              <view class="ai-status">
                <view class="status-title"><text class="b-text">识别结果</text></view>
                <view class="match-text">人脸匹配：成功 ✅</view>
              </view>
            </view>

            <view class="ai-pill">
              <text class="p-label">AI识别：</text>
              <text class="p-emoji">{{ getEmotionIcon(aiEmotionType) }}</text>
              <text class="p-val-blue">{{ aiEmotionZhText }}</text>
              <text class="p-label ml20">得分：</text>
              <text class="p-val-cyan">{{ aiEmotionIntensity }}/100</text>
            </view>

            <view class="self-card-mini">
              <view class="card-row">
                <text class="c-label">自选</text>
                <text class="c-emoji">{{ getEmotionIcon(selectedMood) }}</text>
                <text class="c-tag-green">{{ getEmotionZh(selectedMood) }}</text>
                <text class="c-label ml20">评分</text>
                <text class="c-tag-green">{{ selfScore }}</text>
              </view>
              <view class="card-diary"><text class="d-icon">📖</text> {{ emotionDesc || '今天没有留下日记' }}</view>
            </view>

            <view class="ai-suggest-area" v-if="singleSuggestList && singleSuggestList.length > 0">
              <text class="ai-tag">AI即时建议</text>
              <view class="suggest-list">
                <view class="suggest-item" v-for="(s, i) in singleSuggestList" :key="i">· {{ s }}</view>
              </view>
            </view>

            <view class="ai-summary-box" v-if="globalSummary">
              <text class="sum-tag">近期总结：</text>
              <text class="sum-text">{{ globalSummary }}</text>
            </view>

            <button class="finish-btn" @click="closePopup">完 成</button>
          </view>

        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { verifyAndJudge, createEmotionSelfAssessmentRecord, extractAiJudgeId, extractFaceVerifyRecordIdFromEmotionFlow, shouldSubmitSelfAssessment, fetchMyEmotionRecordPage } from '@/api/emotion.js';
import { post, getUserInfo } from '@/utils/api.js';

const now = new Date();
const currentYear = now.getFullYear();
const currentDate = `${now.getMonth() + 1}月${now.getDate()}日`;

const calendarCells = ref([]);
const singleSuggestList = ref([]);
const globalSummary = ref('');

const initCalendar = async () => {
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay(); 
  
  let cells = [];

  for (let i = 0; i < firstDayOfWeek; i++) {
    cells.push({ empty: true });
  }

  for (let i = 1; i <= daysInMonth; i++) {
    cells.push({ 
      empty: false, 
      date: i, 
      fullDate: `${year}-${String(month+1).padStart(2, '0')}-${String(i).padStart(2, '0')}`,
      mood: '', 
      rawMood: ''
    });
  }
  calendarCells.value = cells;

  try {
    const userInfo = getUserInfo();
    if (!userInfo?.userId) return;

    const res = await fetchMyEmotionRecordPage({
      current: 1,
      size: 100
    });

    if (res.code === 200 || res.code === 0) {
      const records = res.data?.records || res.data?.list || [];
      
      records.forEach(row => {
        // 兼容取时间字段
        const dateStr = (row.recognizeTime || row.evaluateTime || row.judgeTime || row.createTime || '').split(' ')[0];
        // 兼容取情绪字段
        const emotion = row.aiEvaluateResult?.emotionType || row.aiEmotionType || row.emotionType || 'calm';
        
        calendarCells.value.forEach(cell => {
          if (!cell.empty && cell.fullDate === dateStr) {
            cell.rawMood = emotion.toLowerCase();
            cell.mood = getEmotionIcon(cell.rawMood);
          }
        });
      });
    }
  } catch (err) {
    console.error('日历加载失败', err);
  }
};

onMounted(() => {
  initCalendar();
});

// ================= 表单与弹窗状态 =================
const isPopupVisible = ref(false);
const popupState = ref('form'); 
const currentPhoto = ref(''); 
const selectedMood = ref(''); 
const selfScore = ref(100);
const emotionDesc = ref('');

const uploadResult = ref(null);
const probeImageUrl = ref('');
const submitting = ref(false);

const moodOptions = [
  { label: '焦虑', value: 'anxious', emoji: '🥺' },
  { label: '开心', value: 'happy', emoji: '🥰' },
  { label: '惊喜', value: 'surprise', emoji: '🤩' },
  { label: '平静', value: 'calm', emoji: '😌' },
  { label: '难过', value: 'sad', emoji: '😢' },
  { label: '疲惫', value: 'tired', emoji: '😫' },
  { label: '愤怒', value: 'angry', emoji: '😡' },
  { label: '混合', value: 'mixed', emoji: '😶' }
];

const getOrbStyle = (index, total) => {
  const angle = (index * (360 / total) - 90) * (Math.PI / 180);
  const radius = 45; 
  const x = 50 + radius * Math.cos(angle);
  const y = 50 + radius * Math.sin(angle);
  return {
    left: `${x}%`,
    top: `${y}%`,
    transform: 'translate(-50%, -50%)'
  };
};

const selectMood = (val) => selectedMood.value = val;

const handleCapture = () => {
  uni.chooseMedia({
    count: 1, 
    mediaType: ['image'],
    sourceType: ['camera', 'album'],
    success: (res) => currentPhoto.value = res.tempFiles[0].tempFilePath
  });
};

const openPopup = (state) => {
  if (state === 'form') {
    currentPhoto.value = '';
    selectedMood.value = '';
    selfScore.value = 100;
    emotionDesc.value = '';
    uploadResult.value = null;
    singleSuggestList.value = [];
    globalSummary.value = '';
  }
  popupState.value = state;
  isPopupVisible.value = true;
};

const closePopup = () => {
  isPopupVisible.value = false;
  if (popupState.value === 'result') initCalendar();
};

const showLatestResult = () => {
  if (uploadResult.value) {
    openPopup('result');
  } else {
    uni.showToast({ title: '今日暂无识别记录', icon: 'none' });
  }
};

const canSubmit = computed(() => currentPhoto.value && selectedMood.value && !submitting.value);

const fetchSingleSuggest = async (type, score) => {
  try {
    const res = await post('/student/emotion/single/suggest', {
      emotionType: getEmotionZh(type),
      emotionScore: score,
      userId: String(getUserInfo()?.userId || '12')
    });
    if (res.code === 200) {
      singleSuggestList.value = res.data?.suggestList || [];
    }
  } catch (e) { console.error('单次建议获取失败', e); }
};

const fetchGlobalSuggest = async () => {
  try {
    const res = await post('/student/emotion/suggestion', {
      userId: String(getUserInfo()?.userId || '12')
    });
    if (res.code === 200) {
      globalSummary.value = res.data?.emotionSummary || '';
    }
  } catch (e) { console.error('整体建议获取失败', e); }
};

// ================= 提交识别 =================
const normalizeR = (res) => {
  if (!res) return { ok: false, msg: '空响应', data: null };
  const ok = res.code === 0 || res.code === 200;
  return { ok, msg: res.msg || '', data: res.data ?? res };
};

const handleSubmit = async () => {
  if (!canSubmit.value) return;

  submitting.value = true;
  uni.showLoading({ title: 'AI分析中...' });

  try {
    const raw = await verifyAndJudge(currentPhoto.value, {
      selfEmotionType: selectedMood.value,
      selfEmotionScore: selfScore.value,
      emotionDesc: emotionDesc.value.trim()
    });
    
    const r = normalizeR(raw);
    const data = r.data || {};
    uploadResult.value = data;
    probeImageUrl.value = data?.faceVerify?.probeImageUrl || data?.emotionJudge?.evaluateImageUrl || currentPhoto.value;

    if (shouldSubmitSelfAssessment(data, r.ok)) {
      try {
        const aiJudgeId = extractAiJudgeId(data);
        const faceVerifyRecordId = extractFaceVerifyRecordIdFromEmotionFlow(data);
        await createEmotionSelfAssessmentRecord({
          ...(aiJudgeId ? { aiJudgeId } : {}),
          ...(faceVerifyRecordId ? { faceVerifyRecordId, recognizeRecordId: faceVerifyRecordId } : {}),
          userId: getUserInfo()?.userId,
          selfEvaluateTime: new Date().toISOString().slice(0, 19).replace('T', ' '),
          selfEvaluateEmotionType: selectedMood.value,
          emotionIntensity: Number(selfScore.value),
          emotionDescription: emotionDesc.value.trim()
        });
      } catch (e) {
        console.warn('自评上传异常', e);
      }
    }

    // 调用建议接口
    await fetchSingleSuggest(aiEmotionType.value, aiEmotionIntensity.value);
    await fetchGlobalSuggest();

    uni.hideLoading();
    popupState.value = 'result';
    
  } catch (e) {
    uni.hideLoading();
    uni.showToast({ title: e?.msg || '识别失败，请重试', icon: 'none' });
  } finally {
    submitting.value = false;
  }
};

const aiEmotionType = computed(() => uploadResult.value?.emotionJudge?.emotionType || 'calm');
const aiEmotionIntensity = computed(() => {
  let score = uploadResult.value?.emotionJudge?.emotionIntensity || 80;
  return score <= 10 && score > 0 ? score * 10 : score;
});
const aiEmotionZhText = computed(() => getEmotionZh(aiEmotionType.value));

const getEmotionZh = (v) => {
  const opt = moodOptions.find(m => m.value === String(v).toLowerCase());
  return opt ? opt.label : '平静';
};
const getEmotionIcon = (type) => {
  const opt = moodOptions.find(m => m.value === String(type).toLowerCase());
  return opt ? opt.emoji : '😌';
};
</script>

<style scoped>
.capture-home { min-height: 100vh; background: #E6FAFA; position: relative; }
.main-view { padding: 80rpx 40rpx 140rpx; transition: filter 0.3s; }
.blur-bg { filter: blur(8px); }

.header-section { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 20rpx; }
/* 关键修复：恢复纵向布局 */
.header-left { display: flex; flex-direction: column; }
.header-right { display: flex; flex-direction: column; align-items: flex-end; }

.year-text { font-size: 32rpx; color: #666; margin-bottom: 4rpx; }
.date-text { font-size: 56rpx; font-weight: bold; color: #111; }
.hi-text { font-size: 40rpx; color: #333; margin-bottom: 4rpx; }
.greeting-text { font-size: 26rpx; color: #555; }

.divider { width: 100%; height: 2rpx; background: rgba(0,0,0,0.05); margin-bottom: 40rpx; }

/* 日历区域 */
.calendar-card { margin-bottom: 40rpx; }
.week-header { display: grid; grid-template-columns: repeat(7, 1fr); margin-bottom: 20rpx; }
.week-text { text-align: center; font-size: 28rpx; color: #333; font-weight: bold; }
.calendar-grid { display: grid; grid-template-columns: repeat(7, 1fr); row-gap: 30rpx; column-gap: 10rpx; }
.cal-cell { display: flex; flex-direction: column; align-items: center; justify-content: center; }
.cal-date { font-size: 26rpx; color: #999; margin-bottom: 8rpx; font-weight: bold; }

.cal-icon { width: 70rpx; height: 70rpx; border-radius: 50%; display: flex; align-items: center; justify-content: center; transition: all 0.3s; }
.has-mood { background-color: #FFF; box-shadow: 0 4rpx 10rpx rgba(0,0,0,0.08); }
.mood-happy, .mood-surprise { border: 4rpx solid #A9E9C2; background: #EFFFF5; }
.mood-sad, .mood-tired { border: 4rpx solid #D8D2FA; background: #F8F5FF; }
.mood-anxious { border: 4rpx solid #FAD17A; background: #FFFBF0; }
.mood-calm, .mood-healed { border: 4rpx solid #BCEBEB; background: #F0FDFA; }
.mood-angry { border: 4rpx solid #FFA3A3; background: #FFF0F0; }

.mood-emoji { font-size: 48rpx; }
.cloud-emoji { font-size: 50rpx; opacity: 0.3; filter: grayscale(100%); }

/* 底部按钮 */
.bottom-action-bar { display: flex; justify-content: center; align-items: center; gap: 20rpx; margin-top: 50rpx; }
.action-btn { height: 100rpx; border-radius: 20rpx; display: flex; align-items: center; justify-content: center; font-weight: bold; border: none; padding: 0 20rpx; white-space: nowrap; box-shadow: 0 10rpx 20rpx rgba(0,0,0,0.06); }
.action-btn::after { border: none; }
.btn-left { flex: 0.45; background: #DAF4C8; color: #333; }
.btn-right { flex: 0.55; background: #A7E4D5; color: #333; }
.btn-icon { margin-right: 8rpx; font-size: 34rpx; }
.btn-text { font-size: 30rpx; }


.popup-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(255, 255, 255, 0.5); backdrop-filter: blur(4px); z-index: 999; display: flex; align-items: center; justify-content: center; }
.popup-container { width: 90%; height: 82vh; background: linear-gradient(180deg, #E5F9EF 0%, #F4FDF9 100%); border-radius: 60rpx; position: relative; box-shadow: 0 20rpx 60rpx rgba(0,0,0,0.1); border: 2rpx solid #FFF; }
.close-btn { position: absolute; top: 30rpx; right: 40rpx; width: 60rpx; height: 60rpx; background: rgba(255,255,255,0.8); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 32rpx; color: #666; z-index: 10; }

.popup-content-fixed { height: 100%; padding: 40rpx; box-sizing: border-box; display: flex; flex-direction: column; justify-content: center; }

.circle-selector-wrapper { width: 100%; display: flex; justify-content: center; margin: 40rpx 0; transform: scale(0.9); }
.circle-dashed { width: 480rpx; height: 480rpx; border: 3rpx dashed #9AD8BE; border-radius: 50%; position: relative; }
.inner-circle-dashed { position: absolute; top: 18%; left: 18%; right: 18%; bottom: 18%; border: 3rpx dashed #B8E4D1; border-radius: 50%; }
.center-photo { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 150rpx; height: 150rpx; background: #FFF; border-radius: 30rpx; box-shadow: 0 8rpx 20rpx rgba(0,0,0,0.1); overflow: hidden; display: flex; align-items: center; justify-content: center; z-index: 5; border: 4rpx solid #FFF; }
.preview-img { width: 100%; height: 100%; }
.placeholder-icon { width: 60rpx; height: 60rpx; opacity: 0.5; }
.upload-hint { font-size: 20rpx; color: #999; margin-top: 8rpx; }

.mood-orb { position: absolute; width: 84rpx; height: 84rpx; background: #FFF; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 4rpx 12rpx rgba(0,0,0,0.06); transition: all 0.3s; }
.mood-orb.active { transform: translate(-50%, -50%) scale(1.2) !important; border: 4rpx solid #FFD04B; }
.orb-emoji { font-size: 54rpx; }
.active-badge { position: absolute; top: -10rpx; right: -10rpx; font-size: 24rpx; }

.divider-text { text-align: center; font-size: 26rpx; color: #666; width: 100%; display: block; margin-bottom: 20rpx; border-top: 1rpx solid rgba(0,0,0,0.05); padding-top: 20rpx; }

.input-group { background: rgba(255,255,255,0.4); border-radius: 30rpx; padding: 20rpx; margin-bottom: 30rpx; }
.row-item { display: flex; align-items: center; margin-bottom: 10rpx; }
.row-item.col { flex-direction: column; align-items: flex-start; }
.label { font-size: 28rpx; font-weight: bold; color: #333; margin-right: 15rpx; }
.mood-slider { flex: 1; }
.val { font-size: 28rpx; color: #42D392; font-weight: bold; width: 60rpx; text-align: right; }
.diary-input { width: 100%; height: 100rpx; background: #FFF; border-radius: 16rpx; padding: 15rpx; font-size: 26rpx; margin-top: 10rpx; box-sizing: border-box; }

.submit-btn { width: 220rpx; height: 84rpx; line-height: 84rpx; background: linear-gradient(135deg, #53E2A4, #36C88A); color: #FFF; font-size: 32rpx; font-weight: bold; border-radius: 42rpx; box-shadow: 0 10rpx 20rpx rgba(54, 200, 138, 0.2); margin: 0 auto; display: block; }

.result-header { display: flex; align-items: center; margin-bottom: 25rpx; }
.result-avatar { width: 140rpx; height: 140rpx; border-radius: 30rpx; border: 4rpx solid #FFF; box-shadow: 0 8rpx 20rpx rgba(0,0,0,0.08); margin-right: 25rpx; }
.status-title { font-size: 32rpx; font-weight: bold; margin-bottom: 8rpx; }
.match-text { font-size: 26rpx; color: #555; }

.ai-pill { background: #D9F2E6; border-radius: 40rpx; padding: 15rpx 25rpx; display: flex; align-items: center; margin-bottom: 25rpx; }
.p-label { font-size: 24rpx; color: #555; }
.p-emoji { font-size: 36rpx; margin: 0 10rpx; }
.p-val-blue { color: #156B8C; font-weight: bold; font-size: 26rpx; }
.p-val-cyan { color: #167A7A; font-weight: bold; font-size: 26rpx; }
.ml20 { margin-left: 20rpx; }

.self-card-mini { background: #FFF; border-radius: 24rpx; padding: 20rpx; margin-bottom: 25rpx; box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.02); }
.card-row { display: flex; align-items: center; margin-bottom: 10rpx; }
.c-label { font-size: 24rpx; color: #777; margin-right: 10rpx; }
.c-tag-green { background: #D5F6B9; padding: 4rpx 16rpx; border-radius: 12rpx; color: #4B8519; font-size: 24rpx; font-weight: bold; }
.card-diary { font-size: 26rpx; color: #444; margin-top: 12rpx; line-height: 1.4; border-top: 1rpx solid #F5F5F5; padding-top: 12rpx; }

.ai-suggest-area { margin-bottom: 25rpx; background: #F8F5FF; padding: 15rpx; border-radius: 20rpx; }
.ai-tag { background: #D8D2FA; color: #5B48B2; font-size: 22rpx; padding: 4rpx 16rpx; border-radius: 10rpx; font-weight: bold; display: inline-block; margin-bottom: 10rpx; }
.suggest-item { font-size: 24rpx; color: #444; margin-bottom: 6rpx; }

.ai-summary-box { line-height: 1.4; }
.sum-tag { font-size: 24rpx; color: #5B48B2; font-weight: bold; }
.sum-text { font-size: 24rpx; color: #333; }

.finish-btn { width: 180rpx; height: 76rpx; line-height: 76rpx; background: #FFF; border: 2rpx solid #36C88A; color: #36C88A; font-size: 28rpx; border-radius: 38rpx; margin: 30rpx auto 0; display: block; }
</style>