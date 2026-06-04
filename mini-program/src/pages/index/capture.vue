<template>
  <view class="capture-home">
    <AppNavBar title="情绪日历与打卡" :show-back="false" variant="mint" />
    <view class="main-view">
      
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
        <view class="calendar-grid" :style="calendarGridStyle">
          <view
            v-for="(cell, idx) in calendarCells"
            :key="idx"
            class="cal-cell"
            :class="{ 'cal-cell--today': !cell.empty && cell.fullDate === todayFullDate }"
          >
            <text
              v-if="!cell.empty"
              class="cal-date"
              :class="{ 'cal-date--today': cell.fullDate === todayFullDate }"
            >{{ cell.date }}</text>
            <view v-if="!cell.empty" class="cal-icon" :class="cell.mood ? 'has-mood mood-' + cell.rawMood : ''">
              <image v-if="cell.mood" class="mood-emoji" :src="cell.mood" mode="aspectFit" />
              <image v-else :class="['cloud-emoji', cloudEmojiClass(cell)]" :src="cloudIcon" mode="aspectFit" />
            </view>
          </view>
        </view>
      </view>

      <view class="bottom-action-bar">
        <button class="action-btn btn-left" :loading="loadingTodayResults" @click="showLatestResult">
          <text class="btn-line">⭐识别结果</text>
        </button>
        <button class="action-btn btn-right" @click="openPopup('form')">
          <text class="btn-line">📷记录今天的情绪吧</text>
        </button>
      </view>
    </view>

    <view
      v-if="isPopupVisible"
      class="capture-modal-overlay"
      @click="closePopup"
      @touchmove.stop.prevent="blockModalScrollBehind"
    >
      <view
        class="capture-modal-sheet"
        :class="{ 'capture-modal-sheet--result': popupState === 'result' }"
        @click.stop
        @touchmove.stop.prevent="blockModalScrollBehind"
      >
        <view class="close-btn" @click="closePopup">✕</view>

        <view class="capture-modal-body">
          <view v-if="popupState === 'form'" class="capture-sheet-title">记录今日情绪</view>

          <view v-if="popupState === 'form'" class="form-state">
            <view class="form-mood-panel">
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
                  <view v-if="selectedMoodLabel" class="selected-mood-label">
                    <text>{{ selectedMoodLabel }}</text>
                  </view>

                  <view
                    v-for="(item, index) in moodOptions"
                    :key="item.value"
                    class="mood-orb"
                    :class="{ active: selectedMood === item.value }"
                    :style="getOrbStyle(index, moodOptions.length)"
                    @click="selectMood(item.value)"
                  >
                    <image class="orb-emoji" :src="item.icon" mode="aspectFit" />
                    <view v-if="selectedMood === item.value" class="active-badge">❤️</view>
                  </view>
                </view>
              </view>

              <view class="section-divider">
                <text class="divider-text">请选择一个图标代表今天的情绪</text>
              </view>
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
            <!-- 今日已有识别记录：GET 分页 + 当天时间过滤，多条左右滑查看 -->
            <template v-if="resultFromHistory">
              <view
                class="result-rec-swiper-wrap"
                :class="{ 'result-rec-swiper-wrap--with-nav': todayEmotionRecords.length > 1 }"
              >
                <swiper
                  class="result-rec-swiper"
                  :current="historySwipeIndex"
                  :circular="false"
                  @change="onHistorySwiperChange"
                >
                  <swiper-item v-for="(rec, idx) in todayEmotionRecords" :key="historyItemKey(rec, idx)">
                    <view class="result-slide">
                      <view class="result-header">
                        <image
                          class="result-avatar"
                          :src="historyRecordImageUrl(rec)"
                          mode="aspectFill"
                        />
                        <view class="ai-status">
                          <view class="status-title"><text class="b-text">识别结果</text></view>
                          <view class="match-text sub" v-if="formatHistoryJudgeTime(rec)">{{ formatHistoryJudgeTime(rec) }}</view>
                        </view>
                      </view>
                      <view class="ai-pill">
                        <text class="p-label">AI识别：</text>
                        <image class="p-emoji" :src="getEmotionIcon(pickListRecordEmotionType(rec))" mode="aspectFit" />
                        <text class="p-val-blue">{{ getEmotionZh(pickListRecordEmotionType(rec)) }}</text>
                        <text class="p-label ml20">得分：</text>
                        <text class="p-val-cyan">{{ displayHistoryScore(rec) }}/100</text>
                      </view>
                    </view>
                  </swiper-item>
                </swiper>
                <view
                  v-if="todayEmotionRecords.length > 1"
                  class="result-nav-arrow result-nav-arrow--left"
                  :class="{ 'result-nav-arrow--disabled': historySwipeIndex <= 0 }"
                  @tap.stop="goHistoryRecordByDelta(-1)"
                >
                  <text class="result-nav-arrow-text">‹</text>
                </view>
                <view
                  v-if="todayEmotionRecords.length > 1"
                  class="result-nav-arrow result-nav-arrow--right"
                  :class="{ 'result-nav-arrow--disabled': historySwipeIndex >= todayEmotionRecords.length - 1 }"
                  @tap.stop="goHistoryRecordByDelta(1)"
                >
                  <text class="result-nav-arrow-text">›</text>
                </view>
              </view>
              <view v-if="todayEmotionRecords.length > 1" class="result-dots">
                <view
                  v-for="(_, di) in todayEmotionRecords"
                  :key="'dot-' + di"
                  class="dot"
                  :class="{ active: di === historySwipeIndex }"
                />
              </view>
            </template>

            <!-- 本次刚上传的识别会话 -->
            <template v-else>
              <view class="result-header">
                <image class="result-avatar" :src="probeImageUrl || currentPhoto" mode="aspectFill"></image>
                <view class="ai-status">
                  <view class="status-title"><text class="b-text">识别结果</text></view>
                  <view class="match-text" v-if="sessionFaceMatchText">{{ sessionFaceMatchText }}</view>
                </view>
              </view>

              <view class="ai-pill">
                <text class="p-label">AI识别：</text>
                <image class="p-emoji" :src="getEmotionIcon(aiEmotionType)" mode="aspectFit" />
                <text class="p-val-blue">{{ aiEmotionZhText }}</text>
                <text class="p-label ml20">得分：</text>
                <text class="p-val-cyan">{{ sessionAiScoreLine }}</text>
              </view>

              <view class="self-card-mini">
                <view class="card-row">
                  <text class="c-label">自选</text>
                  <image class="c-emoji" :src="getEmotionIcon(selectedMood)" mode="aspectFit" />
                  <text class="c-tag-green">{{ getEmotionZh(selectedMood) }}</text>
                  <text class="c-label ml20">评分</text>
                  <text class="c-tag-green">{{ selfScore }}</text>
                </view>
                <view class="card-diary"><text class="d-icon">📖</text> {{ emotionDesc || '今天没有留下日记' }}</view>
              </view>
            </template>

            <view class="ai-suggest-area">
              <text class="ai-tag">AI即时建议</text>
              <view v-if="singleSuggestLoading" class="suggest-loading-row">
                <view class="suggest-spinner" />
                <text class="suggest-loading-text">正在生成情绪建议…</text>
              </view>
              <scroll-view v-else-if="singleSuggestText.trim()" scroll-y class="suggest-scroll" :show-scrollbar="true">
                <view class="suggest-prose">{{ singleSuggestText }}</view>
              </scroll-view>
              <text v-else class="suggest-muted">暂无建议文案（可稍后从「识别结果」再次查看）</text>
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
import AppNavBar from '@/components/AppNavBar.vue';
import {
  verifyAndJudge,
  createEmotionSelfAssessmentRecord,
  extractAiJudgeId,
  extractFaceVerifyRecordIdFromEmotionFlow,
  shouldSubmitSelfAssessment,
  fetchMyEmotionRecordPage,
  resolveEmotionRecordImageUrl,
  fetchEmotionSingleSuggest,
  getEmotionSingleSuggest,
  pickAiEmotionFromVerifyJudgeData,
} from '@/api/emotion.js';
import { getUserInfo } from '@/utils/api.js';
import { MOOD_OPTIONS, CLOUD_ICON, getEmotionIcon, getEmotionZh } from '@/constants/emotions.js';

const now = new Date();
const currentYear = now.getFullYear();
const currentDate = `${now.getMonth() + 1}月${now.getDate()}日`;
const todayFullDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

const calendarCells = ref([]);
/** 月历行数（含首尾空白格），高度按行 auto，不撑满一屏 */
const calendarRowCount = computed(() => {
  const n = calendarCells.value.length;
  if (!n) return 6;
  return Math.ceil(n / 7);
});
/** 每行随内容增高，整卡高度随本月占几周变化 */
const calendarGridStyle = computed(() => ({
  gridTemplateRows: `repeat(${calendarRowCount.value}, minmax(108rpx, auto))`,
}));
const singleSuggestText = ref('');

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
/** 识别结果弹窗：true=拉取今日历史记录；false=本次上传会话 */
const resultFromHistory = ref(false);
const todayEmotionRecords = ref([]);
const historySwipeIndex = ref(0);
const loadingTodayResults = ref(false);
/** 单次情绪建议：生成 / 拉库进行中 */
const singleSuggestLoading = ref(false);

const moodOptions = MOOD_OPTIONS;
const cloudIcon = CLOUD_ICON;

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
const selectedMoodLabel = computed(() => {
  if (!selectedMood.value) return '';
  const opt = MOOD_OPTIONS.find(m => m.value === selectedMood.value);
  return opt ? opt.label : '';
});

/** 与行动页「新增行动」弹层一致：遮罩拦截 touchmove，避免穿透滚动 */
const blockModalScrollBehind = () => {};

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
    singleSuggestText.value = '';
    singleSuggestLoading.value = false;
    resultFromHistory.value = false;
    todayEmotionRecords.value = [];
    historySwipeIndex.value = 0;
  }
  popupState.value = state;
  isPopupVisible.value = true;
};

const closePopup = () => {
  isPopupVisible.value = false;
  if (popupState.value === 'result') initCalendar();
};

/** 与 Swagger 一致：当天识别时间起止（query），不传 userId，由 Token 定用户 */
const getTodayQueryRange = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return {
    startTime: `${y}-${m}-${day} 00:00:00`,
    endTime: `${y}-${m}-${day} 23:59:59`,
  };
};

const historyItemKey = (rec, idx) => {
  const parts = [rec?.recordId, rec?.faceRecordId, rec?.id, rec?.judgeTime, idx].filter((x) => x != null && x !== '');
  return parts.length ? String(parts[0]) + '-' + idx : 'h-' + idx;
};

const historyRecordImageUrl = (rec) => resolveEmotionRecordImageUrl(rec);

const formatHistoryJudgeTime = (rec) => {
  const raw = rec?.judgeTime || rec?.createTime;
  if (raw == null || String(raw).trim() === '') return '';
  const s = String(raw).replace('T', ' ').trim();
  const short = s.length > 19 ? s.slice(0, 19) : s;
  return `识别时间：${short}`;
};

/** 与列表页、日历一致：情绪类型多字段兼容 */
const pickListRecordEmotionType = (rec) => {
  if (!rec || typeof rec !== 'object') return '';
  const raw =
    rec.aiEvaluateResult?.emotionType ?? rec.aiEmotionType ?? rec.emotionType ?? '';
  return String(raw || '')
    .trim()
    .toLowerCase();
};

const displayHistoryScore = (rec) => {
  let score = Number(
    rec?.aiEmotionScore ?? rec?.emotionScore ?? rec?.aiEvaluateResult?.score ?? rec?.aiEvaluateResult?.emotionIntensity ?? 0
  );
  if (Number.isNaN(score)) score = 0;
  if (score > 0 && score <= 10) score = score * 10;
  return score;
};

const onHistorySwiperChange = async (e) => {
  const i = Number(e.detail?.current ?? 0);
  historySwipeIndex.value = i;
  const rec = todayEmotionRecords.value[i];
  if (!rec) return;
  await loadCachedSingleSuggest(extractJudgeIdForSingleSuggest(rec));
};

/** 点击左右箭头切换今日历史识别条（与 swiper 滑动一致，并刷新下方建议） */
const goHistoryRecordByDelta = async (delta) => {
  const list = todayEmotionRecords.value;
  if (!list.length || list.length <= 1) return;
  const next = historySwipeIndex.value + delta;
  if (next < 0 || next > list.length - 1) return;
  historySwipeIndex.value = next;
  const rec = list[next];
  if (rec) await loadCachedSingleSuggest(extractJudgeIdForSingleSuggest(rec));
};

const showLatestResult = async () => {
  if (loadingTodayResults.value) return;
  loadingTodayResults.value = true;
  try {
    const { startTime, endTime } = getTodayQueryRange();
    const res = await fetchMyEmotionRecordPage({
      current: 1,
      size: 50,
      startTime,
      endTime,
    });
    if (res.code !== 0 && res.code !== 200) {
      uni.showToast({ title: res.msg || '获取失败', icon: 'none' });
      return;
    }
    const page = res.data || {};
    const list = Array.isArray(page.records) ? page.records : [];
    if (!list.length) {
      uni.showToast({ title: '今日暂无识别记录', icon: 'none' });
      return;
    }
    const sorted = [...list].sort((a, b) => {
      const ta = new Date(a.judgeTime || a.createTime || 0).getTime();
      const tb = new Date(b.judgeTime || b.createTime || 0).getTime();
      return tb - ta;
    });
    todayEmotionRecords.value = sorted;
    historySwipeIndex.value = 0;
    resultFromHistory.value = true;
    singleSuggestText.value = '';
    singleSuggestLoading.value = true;
    popupState.value = 'result';
    isPopupVisible.value = true;
    const first = sorted[0];
    await loadCachedSingleSuggest(extractJudgeIdForSingleSuggest(first));
  } catch (err) {
    console.error('今日识别记录', err);
    uni.showToast({ title: '网络异常', icon: 'none' });
  } finally {
    loadingTodayResults.value = false;
  }
};

/** 列表记录 / 今日接口行 → single/suggest 的 judgeId（识别记录主键） */
const extractJudgeIdForSingleSuggest = (rec) => {
  if (!rec || typeof rec !== 'object') return undefined;
  const candidates = [
    rec.emotionJudgeId,
    rec.aiJudgeId,
    rec.emotionAiJudgeId,
    rec.judgeId,
    rec.recordId,
    rec.id,
  ];
  for (const v of candidates) {
    if (v != null && v !== '' && Number.isFinite(Number(v)) && Number(v) > 0) {
      return Number(v);
    }
  }
  return undefined;
};

/** 解析 EmotionSingleSuggestVO → 正文 */
const applySingleSuggestResponse = (res) => {
  if (res.code === 200 || res.code === 0) {
    const t = res.data?.suggestionText ?? res.data?.suggestion_text ?? '';
    singleSuggestText.value = String(t || '').trim();
    return true;
  }
  singleSuggestText.value = '';
  if (res.msg) {
    uni.showToast({ title: res.msg, icon: 'none' });
  }
  return false;
};

/** 查看历史识别结果：GET 读库，不调大模型 */
const loadCachedSingleSuggest = async (judgeId) => {
  singleSuggestText.value = '';
  singleSuggestLoading.value = true;
  try {
    const res = await getEmotionSingleSuggest(judgeId);
    applySingleSuggestResponse(res);
  } catch (e) {
    console.error('读取单次综合建议', e);
  } finally {
    singleSuggestLoading.value = false;
  }
};

/** 本次识别刚完成：POST 生成（可能较慢；由调用方控制 loading） */
const generateSingleSuggestAfterJudge = async (judgeId) => {
  try {
    const res = await fetchEmotionSingleSuggest(judgeId);
    applySingleSuggestResponse(res);
  } catch (e) {
    console.error('生成单次综合建议', e);
  }
};

const canSubmit = computed(() => currentPhoto.value && selectedMood.value && !submitting.value);

// ================= 提交识别 =================
const normalizeR = (res) => {
  if (!res) return { ok: false, msg: '空响应', data: null };
  const ok = res.code === 0 || res.code === 200;
  return { ok, msg: res.msg || '', data: res.data ?? res };
};

const handleSubmit = async () => {
  if (!canSubmit.value) return;

  submitting.value = true;
  uni.showLoading({ title: '人脸与情绪识别中…' });

  try {
    const raw = await verifyAndJudge(currentPhoto.value, {
      selfEmotionType: selectedMood.value,
      selfEmotionScore: selfScore.value,
      emotionDesc: emotionDesc.value.trim()
    });
    
    const r = normalizeR(raw);
    if (!r.ok) {
      uni.hideLoading();
      uni.showToast({ title: r.msg || '识别失败，请重试', icon: 'none' });
      return;
    }

    const data = r.data || {};
    resultFromHistory.value = false;
    todayEmotionRecords.value = [];
    historySwipeIndex.value = 0;
    uploadResult.value = data;
    probeImageUrl.value = data?.faceVerify?.probeImageUrl || data?.emotionJudge?.evaluateImageUrl || currentPhoto.value;

    uni.hideLoading();
    popupState.value = 'result';
    singleSuggestText.value = '';
    singleSuggestLoading.value = true;

    const judgeId = extractAiJudgeId(data);
    void (async () => {
      try {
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
        await generateSingleSuggestAfterJudge(judgeId);
      } finally {
        singleSuggestLoading.value = false;
      }
    })();
    
  } catch (e) {
    uni.hideLoading();
    uni.showToast({ title: e?.msg || '识别失败，请重试', icon: 'none' });
  } finally {
    submitting.value = false;
  }
};

const pickedSessionAi = computed(() => pickAiEmotionFromVerifyJudgeData(uploadResult.value));
const aiEmotionType = computed(() => pickedSessionAi.value.type);
const aiEmotionZhText = computed(() => {
  const t = aiEmotionType.value;
  return t ? getEmotionZh(t) : '—';
});
/** 得分行：无返回时不写死 80 */
const sessionAiScoreLine = computed(() => {
  const raw = pickedSessionAi.value.intensity;
  if (raw == null || raw === '') return '—';
  let n = Number(raw);
  if (Number.isNaN(n)) return '—';
  if (n > 0 && n <= 10) n = n * 10;
  return `${Math.round(n)}/100`;
});

/** 本次上传返回里若有 faceVerify / emotionJudge 状态则展示，不写死成功 */
const sessionFaceMatchText = computed(() => {
  const d = uploadResult.value;
  if (!d || typeof d !== 'object') return '';
  const fv = d.faceVerify ?? d._merged?.faceVerify;
  if (fv && typeof fv.passed === 'boolean') {
    return fv.passed ? '人脸匹配：通过' : '人脸匹配：未通过';
  }
  const ej = d.emotionJudge ?? d._merged?.emotionJudge;
  if (ej == null || typeof ej !== 'object') return '';
  if (ej.success === true || ej.success === 'true') return '情绪识别：已完成';
  if (ej.success === false || ej.success === 'false') return '情绪识别：未完成';
  return '';
});


/** 无情绪记录时的云朵：过去偏灰，未来偏淡彩，今天居中区分 */
const cloudEmojiClass = (cell) => {
  if (cell.empty || cell.mood) return '';
  if (cell.fullDate < todayFullDate) return 'cloud-emoji--past';
  if (cell.fullDate > todayFullDate) return 'cloud-emoji--future';
  return 'cloud-emoji--today';
};
</script>

<style scoped>
.capture-home {
  min-height: 100vh;
  background: #E6FAFA;
  position: relative;
  display: flex;
  flex-direction: column;
}
.main-view {
	flex: 1;
	min-height: 0;
	box-sizing: border-box;
	padding: 36rpx 28rpx calc(24rpx + env(safe-area-inset-bottom));
	display: flex;
	flex-direction: column;
	transition: filter 0.3s;
}
.header-section { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12rpx; flex-shrink: 0; position: relative; z-index: 2; }
.header-left { display: flex; flex-direction: column; }
.header-right { display: flex; flex-direction: column; align-items: flex-end; padding-top: 2rpx; }

.year-text { font-size: 28rpx; color: #5a6d6a; margin-bottom: 2rpx; font-weight: 600; }
.date-text { font-size: 58rpx; font-weight: bold; color: #0f3d36; line-height: 1.06; letter-spacing: 1rpx; }
.hi-text { font-size: 36rpx; color: #333; margin-bottom: 2rpx; }
.greeting-text { font-size: 24rpx; color: #555; }

.divider { width: 100%; height: 2rpx; background: rgba(0, 0, 0, 0.06); margin-bottom: 12rpx; margin-top: 0; flex-shrink: 0; }

/* 日历区域：高度随本月行数；与顶部分开，避免压住「今天」 */
.calendar-card {
	flex-shrink: 0;
	display: flex;
	flex-direction: column;
	margin-top: 0;
	margin-bottom: 0;
	position: relative;
	z-index: 1;
	background: #f5fbf8;
	border-radius: 22rpx;
	padding: 14rpx 14rpx 16rpx;
	border: 2rpx solid rgba(167, 228, 213, 0.45);
	box-shadow: 0 10rpx 28rpx rgba(18, 90, 78, 0.06), inset 0 1rpx 0 rgba(255, 255, 255, 0.65);
}
.week-header {
	flex-shrink: 0;
	display: grid;
	grid-template-columns: repeat(7, 1fr);
	margin-bottom: 10rpx;
	padding-bottom: 10rpx;
	border-bottom: 1rpx solid rgba(13, 92, 77, 0.08);
}
.week-text { text-align: center; font-size: 30rpx; color: #2d4a44; font-weight: 700; }
.calendar-grid {
	display: grid;
	grid-template-columns: repeat(7, 1fr);
	column-gap: 8rpx;
	row-gap: 10rpx;
	align-items: stretch;
	justify-items: center;
}
.cal-cell {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	min-height: 0;
	padding: 4rpx 0;
	box-sizing: border-box;
}
.cal-cell--today { padding-top: 0; }
.cal-date { font-size: 30rpx; color: #889896; margin-bottom: 8rpx; font-weight: 600; line-height: 1.1; }
.cal-date--today {
	color: #0a5c4f;
	font-size: 38rpx;
	font-weight: 800;
	transform: translateY(-12rpx);
	margin-bottom: 0;
	line-height: 1.05;
}
.cal-cell--today .cal-icon {
	margin-top: -8rpx;
	box-shadow: 0 0 0 4rpx rgba(66, 211, 146, 0.45), 0 6rpx 16rpx rgba(54, 200, 138, 0.18);
}

.cal-icon { width: 76rpx; height: 76rpx; border-radius: 50%; display: flex; align-items: center; justify-content: center; transition: all 0.3s; flex-shrink: 0; }
.has-mood { background-color: transparent; box-shadow: 0 3rpx 8rpx rgba(0, 0, 0, 0.06); }
.mood-happy, .mood-surprise { border: 4rpx solid #a9e9c2; background: transparent; }
.mood-sad, .mood-tired { border: 4rpx solid #d8d2fa; background: transparent; }
.mood-anxious { border: 4rpx solid #fad17a; background: transparent; }
.mood-calm, .mood-healed { border: 4rpx solid #bcebeb; background: transparent; }
.mood-angry { border: 4rpx solid #ffa3a3; background: transparent; }
.mood-fear { border: 4rpx solid #ffcc80; background: transparent; }
.mood-disgust { border: 4rpx solid #d7ccc8; background: transparent; }
.mood-mixed { border: 4rpx solid #cfd8dc; background: transparent; }
.mood-neutral { border: 4rpx solid #bcebeb; background: transparent; }

.mood-emoji { width: 72rpx; height: 72rpx; border-radius: 50%; }
.cloud-emoji {
	width: 54rpx; height: 54rpx;
}
.cloud-emoji--past {
	opacity: 0.35;
	filter: grayscale(100%) brightness(0.72) contrast(1.05);
}
.cloud-emoji--future {
	opacity: 0.92;
	filter: grayscale(0%) saturate(1.45) brightness(1.08);
}
.cloud-emoji--today {
	opacity: 0.5;
	filter: grayscale(42%) brightness(1.02);
}

/* 底部按钮：更大可点区，文案放大以填满视觉，减少 button 默认内边距 */
.bottom-action-bar {
	display: flex;
	justify-content: center;
	align-items: stretch;
	gap: 16rpx;
	margin-top: 20rpx;
	flex-shrink: 0;
	padding-top: 0;
	padding-bottom: 8rpx;
	box-sizing: border-box;
}
.action-btn {
	height: 96rpx;
	min-height: 96rpx;
	border-radius: 48rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	font-weight: bold;
	padding: 0 !important;
	margin: 0;
	line-height: 1.2;
	white-space: nowrap;
	box-shadow: 0 8rpx 18rpx rgba(0, 0, 0, 0.07);
	border-width: 2rpx;
	border-style: solid;
	border-color: rgba(22, 101, 90, 0.22);
	box-sizing: border-box;
	overflow: hidden;
}
.action-btn::after {
	border: none;
}
.btn-left {
	flex: 1;
	min-width: 0;
	width: 0;
	background: #daf4c8;
	color: #2d4a44;
	border-color: rgba(46, 125, 50, 0.38);
}
.btn-right {
	flex: 1.15;
	min-width: 0;
	width: 0;
	background: #a7e4d5;
	color: #1a3d36;
	border-color: rgba(18, 90, 78, 0.32);
}
.btn-line {
	display: block;
	width: 100%;
	text-align: center;
	font-size: 30rpx;
	font-weight: bold;
	line-height: 1.25;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
	padding: 0 4rpx;
	box-sizing: border-box;
}
.btn-left .btn-line {
	font-size: 31rpx;
	letter-spacing: 0.5rpx;
}
.btn-right .btn-line {
	font-size: 28rpx;
	letter-spacing: 0;
}


/* 与行动页「新增行动」一致：底部抽屉 + 全宽白底 + 顶圆角 */
.capture-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100vh;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  z-index: 999;
}
.capture-modal-sheet {
  background: #ffffff;
  width: 100%;
  border-radius: 32rpx 32rpx 0 0;
  padding: 0;
  padding-bottom: env(safe-area-inset-bottom);
  position: relative;
  max-height: 88vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}
.capture-modal-sheet--result {
  max-height: 85vh;
}
.capture-modal-body {
  flex: 1;
  min-height: 0;
  width: 100%;
  box-sizing: border-box;
  padding: 48rpx 32rpx 36rpx;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}
.capture-sheet-title {
  font-size: 36rpx;
  font-weight: 700;
  text-align: center;
  margin-bottom: 24rpx;
  color: #333;
}
.capture-modal-sheet--result .capture-modal-body {
  padding-top: 44rpx;
  padding-bottom: 28rpx;
}
.capture-modal-sheet--result .result-rec-swiper {
  height: 260rpx;
}
.capture-modal-sheet--result .result-avatar {
  width: 112rpx;
  height: 112rpx;
  border-radius: 22rpx;
  margin-right: 18rpx;
}
.capture-modal-sheet--result .result-header {
  margin-bottom: 14rpx;
}
.capture-modal-sheet--result .status-title {
  font-size: 28rpx;
}
.capture-modal-sheet--result .self-card-mini {
  margin-bottom: 16rpx;
  padding: 16rpx;
}
.capture-modal-sheet--result .ai-suggest-area {
  margin-bottom: 16rpx;
  padding: 12rpx;
}
.capture-modal-sheet--result .suggest-scroll {
  height: 180rpx;
  max-height: 26vh;
}
.close-btn {
  position: absolute;
  top: 16rpx;
  right: 24rpx;
  width: 56rpx;
  height: 56rpx;
  background: #f5f5f5;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28rpx;
  color: #636e72;
  z-index: 10;
}

.form-state {
  display: flex;
  flex-direction: column;
  gap: 4rpx;
}
.form-mood-panel {
  background: linear-gradient(180deg, #ecf9f4 0%, #dff5ef 100%);
  border-radius: 24rpx;
  padding: 12rpx 8rpx 4rpx;
  margin-bottom: 12rpx;
  border: 1rpx solid rgba(54, 200, 138, 0.14);
  box-sizing: border-box;
}
.section-divider {
  padding-bottom: 8rpx;
}

.circle-selector-wrapper { width: 100%; display: flex; justify-content: center; margin: 20rpx 0 4rpx; transform: scale(0.9); }
.circle-dashed { width: 480rpx; height: 480rpx; border: 3rpx dashed #9AD8BE; border-radius: 50%; position: relative; }
.inner-circle-dashed { position: absolute; top: 18%; left: 18%; right: 18%; bottom: 18%; border: 3rpx dashed #B8E4D1; border-radius: 50%; }
.center-photo { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 150rpx; height: 150rpx; background: #FFF; border-radius: 30rpx; box-shadow: 0 8rpx 20rpx rgba(0,0,0,0.1); overflow: hidden; display: flex; align-items: center; justify-content: center; z-index: 5; border: 4rpx solid #FFF; }
.preview-img { width: 100%; height: 100%; }
.placeholder-icon { width: 60rpx; height: 60rpx; opacity: 0.5; }
.upload-hint { font-size: 20rpx; color: #999; margin-top: 8rpx; }
n.selected-mood-label { position: absolute; top: calc(50% + 84rpx); left: 50%; transform: translateX(-50%); background: rgba(0,0,0,0.7); color: #fff; font-size: 22rpx; font-weight: bold; padding: 6rpx 18rpx; border-radius: 20rpx; white-space: nowrap; z-index: 10; }

.mood-orb { position: absolute; width: 84rpx; height: 84rpx; background: transparent; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 4rpx 12rpx rgba(0,0,0,0.06); transition: all 0.3s; }
.mood-orb.active { transform: translate(-50%, -50%) scale(1.2) !important; border: 4rpx solid #FFD04B; }
.orb-emoji { width: 84rpx; height: 84rpx; border-radius: 50%; }
.active-badge { position: absolute; top: -10rpx; right: -10rpx; font-size: 24rpx; }

.divider-text { text-align: center; font-size: 26rpx; color: #555; width: 100%; display: block; margin-bottom: 4rpx; border-top: 1rpx solid rgba(0,0,0,0.06); padding-top: 16rpx; }

.input-group { background: #f4faf7; border-radius: 22rpx; padding: 22rpx; margin-bottom: 16rpx; border: 1rpx solid rgba(54, 200, 138, 0.12); box-sizing: border-box; }
.row-item { display: flex; align-items: center; margin-bottom: 10rpx; }
.row-item.col { flex-direction: column; align-items: flex-start; }
.label { font-size: 28rpx; font-weight: bold; color: #333; margin-right: 15rpx; }
.mood-slider { flex: 1; }
.val { font-size: 28rpx; color: #42D392; font-weight: bold; width: 60rpx; text-align: right; }
.diary-input { width: 100%; height: 100rpx; background: #FFF; border-radius: 16rpx; padding: 15rpx; font-size: 26rpx; margin-top: 10rpx; box-sizing: border-box; border: 1rpx solid rgba(0,0,0,0.06); }

.submit-btn {
  width: 100%;
  height: auto;
  line-height: 1.4;
  background: #52c41a;
  color: #fff;
  font-size: 30rpx;
  font-weight: 600;
  border-radius: 50rpx;
  padding: 24rpx;
  margin: 12rpx 0 0;
  display: block;
  border: none;
}
.submit-btn.disabled {
  opacity: 0.45;
}

.result-header { display: flex; align-items: center; margin-bottom: 25rpx; }
.ai-pill {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4rpx 0;
  background: linear-gradient(180deg, #f0faf7 0%, #e6f7f1 100%);
  border-radius: 20rpx;
  padding: 16rpx 18rpx;
  margin-bottom: 16rpx;
  border: 1rpx solid rgba(54, 200, 138, 0.12);
  box-sizing: border-box;
}
.result-avatar { width: 140rpx; height: 140rpx; border-radius: 30rpx; border: 4rpx solid #FFF; box-shadow: 0 8rpx 20rpx rgba(0,0,0,0.08); margin-right: 25rpx; }
.status-title { font-size: 32rpx; font-weight: bold; margin-bottom: 8rpx; }
.match-text { font-size: 26rpx; color: #555; }
.match-text.sub { font-size: 24rpx; color: #888; line-height: 1.35; }

.result-rec-swiper-wrap {
  position: relative;
  width: 100%;
}
.result-rec-swiper {
  width: 100%;
  height: 340rpx;
  box-sizing: border-box;
}
.result-nav-arrow {
  position: absolute;
  top: 50%;
  margin-top: -40rpx;
  z-index: 6;
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.95);
  border: 2rpx solid rgba(54, 200, 138, 0.35);
  box-shadow: 0 6rpx 20rpx rgba(18, 90, 78, 0.12);
  display: flex;
  align-items: center;
  justify-content: center;
}
.result-nav-arrow--left { left: 0; }
.result-nav-arrow--right { right: 0; }
.result-nav-arrow--disabled {
  opacity: 0.32;
  pointer-events: none;
}
.result-nav-arrow-text {
  font-size: 52rpx;
  font-weight: 700;
  color: #2a9d6a;
  height: 52rpx;
  margin-top: -6rpx;
}
.result-slide {
  height: 100%;
  box-sizing: border-box;
  padding: 0 8rpx;
}
.result-rec-swiper-wrap--with-nav .result-slide {
  padding-left: 72rpx;
  padding-right: 72rpx;
}
.result-dots {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 12rpx;
  margin: 12rpx 0 4rpx;
}
.result-dots .dot {
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
  background: #cfd8d6;
  transition: all 0.2s ease;
}
.result-dots .dot.active {
  width: 22rpx;
  border-radius: 8rpx;
  background: #36c88a;
}
.p-label { font-size: 24rpx; color: #555; }
.p-emoji { width: 36rpx; height: 36rpx; margin: 0 10rpx; flex-shrink: 0; display: block; }
.p-val-blue { color: #156B8C; font-weight: bold; font-size: 26rpx; }
.p-val-cyan { color: #167A7A; font-weight: bold; font-size: 26rpx; }
.ml20 { margin-left: 20rpx; }

.self-card-mini { background: #FFF; border-radius: 24rpx; padding: 20rpx; margin-bottom: 25rpx; box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.02); }
.card-row { display: flex; align-items: center; margin-bottom: 10rpx; flex-wrap: wrap; }
.c-label { font-size: 24rpx; color: #777; margin-right: 10rpx; }
.c-emoji { width: 36rpx; height: 36rpx; margin: 0 10rpx; flex-shrink: 0; display: block; }
.c-tag-green { background: #D5F6B9; padding: 4rpx 16rpx; border-radius: 12rpx; color: #4B8519; font-size: 24rpx; font-weight: bold; }
.card-diary { font-size: 26rpx; color: #444; margin-top: 12rpx; line-height: 1.4; border-top: 1rpx solid #F5F5F5; padding-top: 12rpx; }

.ai-suggest-area { margin-bottom: 25rpx; background: #F8F5FF; padding: 15rpx; border-radius: 20rpx; }
.suggest-loading-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 16rpx;
  padding: 20rpx 8rpx;
}
.suggest-spinner {
  width: 36rpx;
  height: 36rpx;
  border: 4rpx solid rgba(15, 118, 110, 0.2);
  border-top-color: #0f766e;
  border-radius: 50%;
  animation: suggest-spin 0.75s linear infinite;
}
.suggest-loading-text {
  font-size: 26rpx;
  color: #555;
}
.suggest-muted {
  display: block;
  font-size: 24rpx;
  color: #9e9e9e;
  padding: 12rpx 8rpx 4rpx;
}
@keyframes suggest-spin {
  to { transform: rotate(360deg); }
}
.suggest-scroll {
  height: 280rpx;
  max-height: 36vh;
  width: 100%;
}
.suggest-prose {
  font-size: 26rpx;
  color: #444;
  line-height: 1.55;
  word-break: break-word;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
  padding-bottom: 8rpx;
}

.finish-btn {
  width: 100%;
  height: auto;
  line-height: 1.4;
  background: #f5f5f5;
  color: #636e72;
  font-size: 30rpx;
  font-weight: 600;
  border-radius: 50rpx;
  padding: 24rpx;
  margin: 20rpx 0 0;
  display: block;
  box-sizing: border-box;
  border: none;
}
</style>