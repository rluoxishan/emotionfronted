<template>
  <view class="page">
    <AppNavBar title="历史识别记录" variant="mint" />
    <view v-if="loading && records.length === 0" class="state">加载中...</view>
    <view v-else-if="!loading && records.length === 0" class="state">暂无识别记录</view>
    <view v-else class="list">
      <view
        v-for="(row, idx) in records"
        :key="row.id != null ? String(row.id) : 'r-' + idx"
        class="card"
      >
        <view class="card-head">
          <text class="time">{{ row.judgeTime || row.createTime || "—" }}</text>
          <text class="pill">{{ emotionZh(row.aiEmotionType) || "—" }}</text>
        </view>
        <view class="thumb-block">
          <text class="img-label">识别照片</text>
          <view
            v-if="imageUrl(row)"
            class="thumb-wrap"
            @click="preview(imageUrl(row))"
          >
            <image
              class="thumb"
              :src="imageUrl(row)"
              mode="aspectFill"
            ></image>
            <text class="thumb-hint">点击查看大图</text>
          </view>
          <view v-else class="no-img">本记录未返回照片地址</view>
        </view>
        <view class="row">
          <text class="k">分数</text>
          <text class="v">{{
            row.aiEmotionScore != null ? row.aiEmotionScore : "—"
          }}</text>
        </view>
        <view v-if="row.judgeDevice" class="row">
          <text class="k">设备</text>
          <text class="v sub">{{ row.judgeDevice }}</text>
        </view>
        <view v-if="row.aiAnalysis" class="row col">
          <text class="k">分析</text>
          <text class="v analysis">{{ row.aiAnalysis }}</text>
        </view>

        <view v-if="selfForRow(row)" class="self-block">
          <view class="row">
            <text class="k">自评结果</text>
            <text class="v">{{ emotionZh(selfForRow(row).selfEmotionType) || selfForRow(row).selfEmotionType || "—" }}</text>
          </view>
          <view class="row">
            <text class="k">自评分</text>
            <text class="v">{{
              selfForRow(row).selfEmotionScore != null ? selfForRow(row).selfEmotionScore : "—"
            }}</text>
          </view>
          <view v-if="selfForRow(row).emotionDesc" class="row col">
            <text class="k">日记</text>
            <text class="v diary">{{ selfForRow(row).emotionDesc }}</text>
          </view>
        </view>
      </view>
      <view v-if="loading && records.length" class="load-more">加载中...</view>
      <view v-else-if="hasMore && records.length" class="load-actions">
        <button class="load-btn" @click="loadMore">加载更多</button>
      </view>
      <view v-else-if="!hasMore && records.length" class="load-more end">没有更多了</view>
    </view>
  </view>
</template>

<script setup>
import { ref } from "vue";
import { onShow } from "@dcloudio/uni-app";
import AppNavBar from "@/components/AppNavBar.vue";
import {
  fetchMyEmotionRecordPage,
  fetchMySelfAssessmentPage,
  resolveEmotionRecordImageUrl,
} from "@/api/emotion.js";

const records = ref([]);
/** aiJudgeId -> EmotionSelfAssessment，用于与识别记录关联展示 */
const selfMap = ref({});
const loading = ref(true);
const current = ref(1);
const pageSize = ref(10);
const total = ref(0);
const hasMore = ref(true);

const emotionZh = (v) => {
  const s = String(v == null ? "" : v)
    .trim()
    .toLowerCase();
  const map = {
    angry: "愤怒",
    disgust: "厌恶",
    fear: "恐惧",
    happy: "开心",
    calm: "平静",
    neutral: "平静",
    sad: "难过",
    surprise: "惊喜",
  };
  return map[s] || (s ? String(v) : "");
};

/** 与 AI 识别记录通过 aiJudgeId（或后端等价字段）关联 */
const selfForRow = (row) => {
  const jid =
    row.aiJudgeId ??
    row.emotionAiJudgeId ??
    row.emotion_ai_judge_id ??
    row.emotionJudgeId ??
    row.emotionJudge?.id;
  if (jid == null || jid === "") return null;
  return selfMap.value[String(jid)] ?? null;
};

/** 拉取近期自评列表写入索引（分页加载「加载更多」时追加合并） */
const mergeSelfAssessmentIndex = async () => {
  try {
    const res = await fetchMySelfAssessmentPage({ current: 1, size: 500 });
    if (res.code !== 0 && res.code !== 200) return;
    const page = res.data || {};
    const list = Array.isArray(page.records) ? page.records : [];
    const next = { ...selfMap.value };
    for (const s of list) {
      const id = s.aiJudgeId ?? s.ai_judge_id;
      if (id != null && id !== "") next[String(id)] = s;
    }
    selfMap.value = next;
  } catch (e) {
    console.warn("mergeSelfAssessmentIndex", e);
  }
};

const loadPage = async (reset) => {
  if (loading.value && !reset) return;
  if (reset) {
    current.value = 1;
    records.value = [];
    selfMap.value = {};
    hasMore.value = true;
  }
  if (!hasMore.value && !reset) return;

  loading.value = true;
  try {
    const [res] = await Promise.all([
      fetchMyEmotionRecordPage({
        current: current.value,
        size: pageSize.value,
      }),
      mergeSelfAssessmentIndex(),
    ]);
    if (res.code !== 0 && res.code !== 200) {
      uni.showToast({ title: res.msg || "获取记录失败", icon: "none" });
      if (reset) records.value = [];
      return;
    }
    const page = res.data || {};
    const list = Array.isArray(page.records) ? page.records : [];
    total.value = Number(page.total || 0);
    if (reset) {
      records.value = list;
    } else {
      records.value = records.value.concat(list);
    }
    const loaded = records.value.length;
    hasMore.value = loaded < total.value && list.length > 0;
  } catch (e) {
    console.error(e);
    uni.showToast({ title: (e && e.msg) || "网络异常", icon: "none" });
  } finally {
    loading.value = false;
  }
};

const loadMore = () => {
  if (loading.value || !hasMore.value) return;
  current.value += 1;
  loadPage(false);
};

const imageUrl = (row) => resolveEmotionRecordImageUrl(row);

const preview = (url) => {
  if (!url) return;
  uni.previewImage({ urls: [url], current: url });
};

/** 从栈内返回或再次进入时刷新列表（新增识别后不必重登） */
onShow(() => {
  loadPage(true);
});
</script>

<style scoped>
.page {
  min-height: 100vh;
  background: #d7efed;
  box-sizing: border-box;
  padding: 20rpx;
  padding-bottom: 40rpx;
}
.state {
  text-align: center;
  color: #6f8791;
  font-size: 28rpx;
  padding: 80rpx 0;
}
.list {
  width: 100%;
}
.card {
  background: #d8f0ee;
  border-radius: 24rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;
  border: 1px solid #cbe4e2;
  box-shadow: 0 8rpx 18rpx rgba(0, 0, 0, 0.08);
}
.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16rpx;
}
.time {
  font-size: 26rpx;
  color: #2d3f4c;
  font-weight: 600;
}
.pill {
  font-size: 24rpx;
  color: #1f5fff;
  background: rgba(77, 150, 255, 0.12);
  border: 1px solid rgba(77, 150, 255, 0.3);
  padding: 4rpx 16rpx;
  border-radius: 999rpx;
}
.thumb-block {
  margin-bottom: 12rpx;
}
.img-label {
  display: block;
  font-size: 24rpx;
  color: #6f8791;
  margin-bottom: 8rpx;
}
.no-img {
  min-height: 120rpx;
  border-radius: 16rpx;
  background: #c5ddd5;
  color: #5a6d78;
  font-size: 24rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24rpx;
  box-sizing: border-box;
}
.thumb-wrap {
  position: relative;
  margin-bottom: 12rpx;
  border-radius: 16rpx;
  overflow: hidden;
  height: 220rpx;
  background: #b8d9d2;
}
.thumb {
  width: 100%;
  height: 100%;
  display: block;
}
.thumb-hint {
  position: absolute;
  right: 12rpx;
  bottom: 8rpx;
  font-size: 20rpx;
  color: #fff;
  text-shadow: 0 0 4rpx rgba(0, 0, 0, 0.5);
}
.row {
  display: flex;
  align-items: flex-start;
  margin-top: 8rpx;
  font-size: 26rpx;
}
.row.col {
  flex-direction: column;
}
.k {
  color: #6f8791;
  min-width: 100rpx;
  flex-shrink: 0;
}
.v {
  color: #243746;
  flex: 1;
}
.v.sub {
  font-size: 24rpx;
  color: #5a6d78;
}
.v.analysis {
  margin-top: 6rpx;
  line-height: 1.45;
}
.self-block {
  margin-top: 16rpx;
  padding-top: 16rpx;
  border-top: 1px dashed rgba(43, 82, 74, 0.25);
}
.v.diary {
  margin-top: 6rpx;
  line-height: 1.5;
  white-space: pre-wrap;
}
.load-more {
  text-align: center;
  color: #6f8791;
  font-size: 24rpx;
  padding: 20rpx 0 40rpx;
}
.load-more.end {
  opacity: 0.8;
}
.load-actions {
  display: flex;
  justify-content: center;
  padding: 8rpx 0 32rpx;
}
.load-btn {
  min-width: 240rpx;
  height: 72rpx;
  line-height: 72rpx;
  background: #3db89c;
  color: #fff;
  font-size: 28rpx;
  border-radius: 36rpx;
  border: none;
  padding: 0 32rpx;
}
.load-btn::after {
  border: none;
}
</style>
