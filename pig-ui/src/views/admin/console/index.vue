<template>
	<Teleport to="body" :disabled="!isFullscreen">
		<div
			class="console-page-root"
			:class="isFullscreen ? 'console-fs-overlay' : 'layout-padding console-page'"
		>
			<button
				v-if="isFullscreen"
				type="button"
				class="console-fs-exit"
				@click.stop="exitFullscreen"
			>
				退出
			</button>
			<div class="layout-padding-auto layout-padding-view console-shell" :class="{ 'console-shell--locked': isFullscreen }">
			<header class="console-header">
				<div class="console-header-left">
					<h1 class="console-title">情绪管理控制台</h1>
					<p class="console-subtitle">实时监测识别与预警动态</p>
				</div>
				<div v-if="!isFullscreen" class="console-header-right">
					<span class="console-stat-date">统计日 {{ dashboard.statDate || statDate }}</span>
					<el-date-picker
						v-model="statDate"
						type="date"
						value-format="YYYY-MM-DD"
						format="YYYY-MM-DD"
						:clearable="false"
						class="console-date-picker"
						@change="loadDashboard"
					/>
					<el-button type="primary" plain :loading="loading" @click="loadDashboard">刷新</el-button>
					<el-button type="primary" @click="enterFullscreen">全屏</el-button>
					<span class="console-poll-tip">{{ pollTip }}</span>
				</div>
			</header>

			<section class="console-kpi-grid">
				<div v-for="card in kpiCards" :key="card.key" class="kpi-card">
					<div class="kpi-label console-text-gradient">{{ card.label }}</div>
					<div class="kpi-value console-text-gradient">{{ card.value }}</div>
					<div :class="['kpi-desc', `kpi-desc--${card.descTone}`]">{{ card.desc }}</div>
				</div>
			</section>

			<section class="console-main-grid">
				<div class="panel panel-feed">
					<div class="panel-head">
						<span class="panel-title console-text-gradient">识别滚动</span>
						<span class="panel-badge">{{ recognitionFeed.length }} 条</span>
					</div>
					<div ref="recognitionScrollRef" class="feed-scroll">
						<div v-if="!recognitionFeed.length" class="feed-empty">当日暂无有效识别</div>
						<div v-for="(item, idx) in recognitionFeed" :key="`rec-${item.recordId ?? idx}`" class="feed-item">
							<div class="feed-item-top">
								<span class="feed-name">{{ item.studentName || '—' }}</span>
								<span :class="['feed-emotion', emotionClass(item.aiEmotionType)]">{{ emotionZh(item.aiEmotionType) }}</span>
							</div>
							<div class="feed-item-meta">
								<span>{{ formatDateTime(item.judgeTime) }}</span>
								<span v-if="item.aiEmotionScore != null">分数 {{ item.aiEmotionScore }}</span>
							</div>
						</div>
					</div>
				</div>

				<div class="panel panel-chart">
					<div class="panel-head">
						<span class="panel-title console-text-gradient">当日情绪分布</span>
					</div>
					<div ref="distributionChartRef" class="chart-box"></div>
				</div>

				<div class="panel panel-feed panel-feed--warning">
					<div class="panel-head">
						<span class="panel-title console-text-gradient">预警滚动</span>
						<span class="panel-badge panel-badge--warn">{{ warningFeed.length }} 条</span>
					</div>
					<div ref="warningScrollRef" class="feed-scroll">
						<div v-if="!warningFeed.length" class="feed-empty">当前无预警/异常学生</div>
						<div v-for="(item, idx) in warningFeed" :key="`warn-${item.statusId ?? idx}`" class="feed-item feed-item--warn">
							<div class="feed-item-top">
								<span class="feed-name">{{ item.studentName || '—' }}</span>
								<span :class="['warn-tag', warnTagClass(item.emotionStatusText, item.emotionStatus)]">
									{{ item.emotionStatusText || warnStatusText(item.emotionStatus) }}
								</span>
							</div>
							<div class="feed-item-desc">{{ item.abnormalInfo || '—' }}</div>
							<div class="feed-item-meta">
								<span>{{ formatDateTime(item.checkTime) }}</span>
							</div>
						</div>
					</div>
				</div>
			</section>

			<section class="console-trend-grid">
				<div class="panel panel-chart">
					<div class="panel-head">
						<span class="panel-title console-text-gradient">识别走势（近 {{ trendDays }} 日）</span>
					</div>
					<div ref="recognitionTrendRef" class="chart-box chart-box--trend"></div>
				</div>
				<div class="panel panel-chart">
					<div class="panel-head">
						<span class="panel-title console-text-gradient">预警走势（近 {{ trendDays }} 日）</span>
					</div>
					<div ref="warningTrendRef" class="chart-box chart-box--trend"></div>
				</div>
			</section>
			</div>
		</div>
	</Teleport>
</template>

<script lang="ts" name="adminEmotionConsole" setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import { onBeforeRouteLeave } from 'vue-router';
import * as echarts from 'echarts';
import {
	fetchEmotionDashboard,
	type EmotionDashboardData,
} from '/@/api/admin/emotionDashboard';

const POLL_MS = 30_000;
const trendDays = 7;
const feedLimit = 20;

const loading = ref(false);
const isFullscreen = ref(false);
const statDate = ref(formatToday());
const pollTip = ref('每 30 秒自动刷新');
const dashboard = reactive<EmotionDashboardData>({});

const recognitionScrollRef = ref<HTMLElement | null>(null);
const warningScrollRef = ref<HTMLElement | null>(null);
const distributionChartRef = ref<HTMLElement | null>(null);
const recognitionTrendRef = ref<HTMLElement | null>(null);
const warningTrendRef = ref<HTMLElement | null>(null);

let pollTimer: ReturnType<typeof setInterval> | null = null;
let recognitionScrollTimer: ReturnType<typeof setInterval> | null = null;
let warningScrollTimer: ReturnType<typeof setInterval> | null = null;

let distributionChart: echarts.ECharts | null = null;
let recognitionTrendChart: echarts.ECharts | null = null;
let warningTrendChart: echarts.ECharts | null = null;

const EMOTION_OPTIONS = [
	{ value: 'angry', label: '愤怒', color: '#ff7875' },
	{ value: 'disgust', label: '厌恶', color: '#d7ccc8' },
	{ value: 'fear', label: '恐惧', color: '#ffcc80' },
	{ value: 'happy', label: '开心', color: '#95de64' },
	{ value: 'neutral', label: '平静', color: '#69c0ff' },
	{ value: 'sad', label: '难过', color: '#b37feb' },
	{ value: 'surprise', label: '惊喜', color: '#ffd666' },
];

const recognitionFeed = computed(() => dashboard.recognitionFeed ?? []);
const warningFeed = computed(() => dashboard.warningFeed ?? []);

const kpiCards = computed(() => {
	const s = dashboard.summary ?? {};
	const c = dashboard.cumulative ?? {};
	return [
		{
			key: 'todayUsers',
			label: '今日识别人数',
			value: fmtNum(s.todayJudgeUsers),
			desc: '当日有效识别去重',
			descTone: 'emerald',
		},
		{
			key: 'todayCount',
			label: '今日识别次数',
			value: fmtNum(s.todayJudgeCount),
			desc: '已识别出情绪类型的记录',
			descTone: 'sky',
		},
		{
			key: 'totalStudents',
			label: '学生总数',
			value: fmtNum(s.totalStudents),
			desc: '学籍状态正常的在读学生',
			descTone: 'violet',
		},
		{
			key: 'totalJudgeUsers',
			label: '累计识别人数',
			value: fmtNum(c.totalJudgeUsers),
			desc: '历史有效识别去重',
			descTone: 'amber',
		},
		{
			key: 'currentWarning',
			label: '当前预警人数',
			value: fmtNum(c.currentWarningUsers),
			desc: '处于预警或异常状态',
			descTone: 'rose',
		},
	];
});

function formatToday() {
	const d = new Date();
	const y = d.getFullYear();
	const m = String(d.getMonth() + 1).padStart(2, '0');
	const day = String(d.getDate()).padStart(2, '0');
	return `${y}-${m}-${day}`;
}

function fmtNum(v: unknown) {
	if (v == null || v === '') return '—';
	const n = Number(v);
	return Number.isFinite(n) ? n.toLocaleString('zh-CN') : '—';
}

function formatDateTime(raw?: string | null) {
	if (!raw) return '—';
	const s = String(raw).replace('T', ' ');
	return s.length >= 16 ? s.slice(0, 16) : s;
}

function emotionZh(v?: string | null) {
	const s = String(v ?? '').trim().toLowerCase();
	return EMOTION_OPTIONS.find((o) => o.value === s)?.label || s || '—';
}

function emotionClass(v?: string | null) {
	const s = String(v ?? '').trim().toLowerCase();
	return s ? `feed-emotion--${s}` : '';
}

function warnStatusText(status?: number | null) {
	if (status === 3) return '异常';
	if (status === 2) return '预警';
	return '—';
}

function warnTagClass(text?: string | null, status?: number | null) {
	const t = String(text ?? '');
	if (t.includes('异常') || status === 3) return 'warn-tag--abnormal';
	return 'warn-tag--warning';
}

function emotionColor(type?: string | null) {
	const s = String(type ?? '').trim().toLowerCase();
	return EMOTION_OPTIONS.find((o) => o.value === s)?.color || '#5cdbd3';
}

function emotionLabel(type?: string | null) {
	return emotionZh(type);
}

const applyDashboard = (data: EmotionDashboardData) => {
	Object.assign(dashboard, data);
	if (data.statDate) statDate.value = data.statDate;
};

const renderCharts = () => {
	renderDistributionChart();
	renderRecognitionTrendChart();
	renderWarningTrendChart();
};

const renderDistributionChart = () => {
	if (!distributionChartRef.value) return;
	if (!distributionChart) distributionChart = echarts.init(distributionChartRef.value);
	const list = [...(dashboard.emotionDistribution ?? [])].sort((a, b) => (b.count ?? 0) - (a.count ?? 0));
	distributionChart.setOption({
		grid: { left: 72, right: 24, top: 16, bottom: 24 },
		tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
		xAxis: {
			type: 'value',
			axisLine: { lineStyle: { color: '#3d5a80' } },
			splitLine: { lineStyle: { color: 'rgba(255,255,255,0.08)' } },
			axisLabel: { color: '#a8c0d8' },
		},
		yAxis: {
			type: 'category',
			data: list.map((i) => emotionLabel(i.type)),
			axisLine: { show: false },
			axisTick: { show: false },
			axisLabel: { color: '#dce9f5' },
		},
		series: [
			{
				type: 'bar',
				data: list.map((i) => ({
					value: i.count ?? 0,
					itemStyle: { color: emotionColor(i.type), borderRadius: [0, 6, 6, 0] },
				})),
				barMaxWidth: 18,
				label: { show: true, position: 'right', color: '#a8c0d8' },
			},
		],
	});
};

const renderRecognitionTrendChart = () => {
	if (!recognitionTrendRef.value) return;
	if (!recognitionTrendChart) recognitionTrendChart = echarts.init(recognitionTrendRef.value);
	const list = dashboard.trends?.recognitionTrend ?? [];
	recognitionTrendChart.setOption({
		color: ['#36cfc9', '#597ef7'],
		legend: { data: ['识别次数', '识别人数'], textStyle: { color: '#a8c0d8' }, top: 0 },
		grid: { left: 48, right: 24, top: 40, bottom: 28 },
		tooltip: { trigger: 'axis' },
		xAxis: {
			type: 'category',
			data: list.map((i) => String(i.date ?? '').slice(5)),
			axisLine: { lineStyle: { color: '#3d5a80' } },
			axisLabel: { color: '#a8c0d8' },
		},
		yAxis: {
			type: 'value',
			axisLine: { show: false },
			splitLine: { lineStyle: { color: 'rgba(255,255,255,0.08)' } },
			axisLabel: { color: '#a8c0d8' },
		},
		series: [
			{
				name: '识别次数',
				type: 'line',
				smooth: true,
				symbol: 'circle',
				data: list.map((i) => i.judgeCount ?? 0),
				areaStyle: { color: 'rgba(54, 207, 201, 0.12)' },
			},
			{
				name: '识别人数',
				type: 'line',
				smooth: true,
				symbol: 'circle',
				data: list.map((i) => i.judgeUserCount ?? 0),
				areaStyle: { color: 'rgba(89, 126, 247, 0.1)' },
			},
		],
	});
};

const renderWarningTrendChart = () => {
	if (!warningTrendRef.value) return;
	if (!warningTrendChart) warningTrendChart = echarts.init(warningTrendRef.value);
	const list = dashboard.trends?.warningTrend ?? [];
	warningTrendChart.setOption({
		color: ['#ff9c6e'],
		grid: { left: 48, right: 24, top: 24, bottom: 28 },
		tooltip: { trigger: 'axis' },
		xAxis: {
			type: 'category',
			data: list.map((i) => String(i.date ?? '').slice(5)),
			axisLine: { lineStyle: { color: '#3d5a80' } },
			axisLabel: { color: '#a8c0d8' },
		},
		yAxis: {
			type: 'value',
			minInterval: 1,
			axisLine: { show: false },
			splitLine: { lineStyle: { color: 'rgba(255,255,255,0.08)' } },
			axisLabel: { color: '#a8c0d8' },
		},
		series: [
			{
				name: '预警行数',
				type: 'line',
				smooth: true,
				symbol: 'circle',
				data: list.map((i) => i.warningRowCount ?? 0),
				areaStyle: { color: 'rgba(255, 156, 110, 0.15)' },
			},
		],
	});
};

const resizeCharts = () => {
	distributionChart?.resize();
	recognitionTrendChart?.resize();
	warningTrendChart?.resize();
};

const startFeedAutoScroll = (el: HTMLElement | null, timerRef: 'recognition' | 'warning') => {
	if (!el) return;
	const stop = () => {
		if (timerRef === 'recognition' && recognitionScrollTimer) {
			clearInterval(recognitionScrollTimer);
			recognitionScrollTimer = null;
		}
		if (timerRef === 'warning' && warningScrollTimer) {
			clearInterval(warningScrollTimer);
			warningScrollTimer = null;
		}
	};
	stop();
	if (el.scrollHeight <= el.clientHeight + 4) return;
	const timer = setInterval(() => {
		if (!el) return;
		const max = el.scrollHeight - el.clientHeight;
		if (max <= 0) return;
		if (el.scrollTop >= max - 2) el.scrollTop = 0;
		else el.scrollTop += 1;
	}, 48);
	if (timerRef === 'recognition') recognitionScrollTimer = timer;
	else warningScrollTimer = timer;
};

const setupFeedScroll = () => {
	nextTick(() => {
		startFeedAutoScroll(recognitionScrollRef.value, 'recognition');
		startFeedAutoScroll(warningScrollRef.value, 'warning');
	});
};

const enterFullscreen = () => {
	isFullscreen.value = true;
	document.body.classList.add('console-fs-active');
	nextTick(() => resizeCharts());
};

const exitFullscreen = () => {
	isFullscreen.value = false;
	document.body.classList.remove('console-fs-active');
	nextTick(() => resizeCharts());
};

const loadDashboard = async () => {
	loading.value = true;
	try {
		const res: any = await fetchEmotionDashboard({
			statDate: statDate.value,
			trendDays,
			feedLimit,
		});
		const data = (res?.data ?? res) as EmotionDashboardData;
		applyDashboard(data);
		await nextTick();
		renderCharts();
		setupFeedScroll();
	} catch (e) {
		console.error('控制台数据加载失败', e);
	} finally {
		loading.value = false;
	}
};

const startPolling = () => {
	stopPolling();
	pollTimer = setInterval(() => {
		if (!loading.value) loadDashboard();
	}, POLL_MS);
};

const stopPolling = () => {
	if (pollTimer) {
		clearInterval(pollTimer);
		pollTimer = null;
	}
};

const disposeCharts = () => {
	distributionChart?.dispose();
	recognitionTrendChart?.dispose();
	warningTrendChart?.dispose();
	distributionChart = null;
	recognitionTrendChart = null;
	warningTrendChart = null;
};

watch(
	() => [recognitionFeed.value.length, warningFeed.value.length],
	() => setupFeedScroll()
);

onBeforeRouteLeave(() => {
	if (isFullscreen.value) exitFullscreen();
});

onMounted(() => {
	loadDashboard();
	startPolling();
	window.addEventListener('resize', resizeCharts);
});

onUnmounted(() => {
	if (isFullscreen.value) {
		isFullscreen.value = false;
		document.body.classList.remove('console-fs-active');
	}
	stopPolling();
	if (recognitionScrollTimer) clearInterval(recognitionScrollTimer);
	if (warningScrollTimer) clearInterval(warningScrollTimer);
	window.removeEventListener('resize', resizeCharts);
	disposeCharts();
});
</script>

<style scoped lang="scss">
.console-page-root.layout-padding.console-page {
	background: #000;
	min-height: calc(100vh - 84px);

	:deep(.layout-padding-view) {
		background: #000 !important;
	}
}

.console-fs-overlay {
	position: fixed;
	inset: 0;
	z-index: 9999998;
	margin: 0 !important;
	padding: 0 !important;
	width: 100vw;
	height: 100vh;
	min-height: 100vh;
	overflow: hidden;
	background: #000;

	.layout-padding-auto,
	.layout-padding-view {
		margin: 0 !important;
		padding: 0 !important;
		height: 100%;
		min-height: 100vh;
		border-radius: 0;
		background: #000 !important;
	}

	.console-shell {
		min-height: 100vh;
		padding: 56px 20px 20px;
		border-radius: 0;
		box-shadow: none;
	}
}

.console-fs-exit {
	position: fixed;
	top: 20px;
	right: 24px;
	z-index: 9999999;
	pointer-events: auto;
	padding: 8px 22px;
	border: 1px solid rgba(255, 255, 255, 0.35);
	border-radius: 8px;
	background: rgba(30, 30, 30, 0.92);
	color: #fff;
	font-size: 14px;
	font-weight: 600;
	cursor: pointer;
	transition: background 0.2s, border-color 0.2s;

	&:hover {
		background: rgba(50, 50, 50, 0.95);
		border-color: rgba(255, 255, 255, 0.55);
	}
}

.console-shell {
	min-height: calc(100vh - 120px);
	padding: 16px 18px 24px;
	border-radius: 12px;
	background: #000;
	color: #e8e8e8;
	box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.06);
}

.console-shell--locked {
	pointer-events: none;
	user-select: none;
}

.console-header {
	display: flex;
	flex-wrap: wrap;
	align-items: flex-end;
	justify-content: space-between;
	gap: 16px;
	margin-bottom: 18px;
	padding-bottom: 16px;
	border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.console-title {
	margin: 0;
	font-size: 24px;
	font-weight: 700;
	letter-spacing: 1px;
	color: #f5f5f5;
}

.console-subtitle {
	margin: 6px 0 0;
	font-size: 13px;
	color: #9ca3af;
}

.console-header-right {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 10px;
}

.console-stat-date {
	font-size: 13px;
	color: #a3a3a3;
}

.console-date-picker {
	width: 150px;
}

.console-poll-tip {
	font-size: 12px;
	color: #737373;
}

.console-fs-overlay .console-poll-tip {
	display: none;
}

.console-kpi-grid {
	display: grid;
	grid-template-columns: repeat(5, minmax(0, 1fr));
	gap: 12px;
	margin-bottom: 14px;
}

.kpi-card {
	display: flex;
	flex-direction: column;
	align-items: flex-start;
	padding: 16px 18px;
	border-radius: 10px;
	background: rgba(255, 255, 255, 0.03);
	border: 1px solid rgba(255, 255, 255, 0.1);
	box-shadow: none;
}

.kpi-label {
	font-size: clamp(16px, 1.15vw, 20px);
	font-weight: 700;
	line-height: 1.35;
	letter-spacing: 0.03em;
}

.kpi-value {
	margin-top: 10px;
	font-size: 28px;
	font-weight: 700;
	line-height: 1.1;
	font-variant-numeric: tabular-nums;
}

.console-text-gradient {
	display: inline-block;
	background: linear-gradient(90deg, #34d399, #38bdf8, #a78bfa, #fbbf24, #34d399);
	background-size: 300% 100%;
	-webkit-background-clip: text;
	background-clip: text;
	color: transparent;
	animation: console-text-gradient 5s linear infinite;
}

.kpi-card .console-text-gradient {
	display: block;
	width: fit-content;
	max-width: 100%;
}

@keyframes console-text-gradient {
	0% {
		background-position: 0% 50%;
	}
	100% {
		background-position: 300% 50%;
	}
}

.kpi-desc {
	margin-top: 6px;
	font-size: 11px;
}

.kpi-desc--emerald {
	color: #6ee7b7;
}

.kpi-desc--sky {
	color: #7dd3fc;
}

.kpi-desc--violet {
	color: #c4b5fd;
}

.kpi-desc--amber {
	color: #fcd34d;
}

.kpi-desc--rose {
	color: #fda4af;
}

.console-main-grid {
	display: grid;
	grid-template-columns: minmax(240px, 1fr) minmax(280px, 1.2fr) minmax(240px, 1fr);
	gap: 12px;
	margin-bottom: 12px;
	min-height: 320px;
}

.console-trend-grid {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 12px;
}

.panel {
	display: flex;
	flex-direction: column;
	min-height: 0;
	border-radius: 10px;
	background: rgba(255, 255, 255, 0.02);
	border: 1px solid rgba(255, 255, 255, 0.1);
	overflow: hidden;
}

.panel-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 10px;
	padding: 14px 16px;
	border-bottom: 1px solid rgba(255, 255, 255, 0.08);
	background: rgba(255, 255, 255, 0.03);
}

.panel-title {
	font-size: clamp(16px, 1.15vw, 20px);
	font-weight: 700;
	line-height: 1.35;
	letter-spacing: 0.03em;
}

.panel-badge {
	padding: 2px 8px;
	border-radius: 999px;
	font-size: 11px;
	background: rgba(54, 207, 201, 0.15);
	color: #5cdbd3;
}

.panel-badge--warn {
	background: rgba(255, 120, 117, 0.15);
	color: #ff9c6e;
}

.feed-scroll {
	flex: 1;
	overflow-y: auto;
	padding: 8px 10px;
	max-height: 280px;
	scrollbar-width: thin;
	scrollbar-color: rgba(94, 234, 212, 0.35) transparent;
}

.feed-empty {
	padding: 48px 12px;
	text-align: center;
	font-size: 13px;
	color: #737373;
}

.feed-item {
	padding: 10px 12px;
	margin-bottom: 8px;
	border-radius: 8px;
	background: rgba(255, 255, 255, 0.03);
	border: 1px solid rgba(255, 255, 255, 0.08);
}

.feed-item--warn {
	border-color: rgba(255, 120, 117, 0.18);
	background: rgba(255, 120, 117, 0.06);
}

.feed-item-top {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 8px;
}

.feed-name {
	font-size: 14px;
	font-weight: 600;
	color: #f5f5f5;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.feed-emotion {
	flex-shrink: 0;
	padding: 2px 8px;
	border-radius: 999px;
	font-size: 11px;
	background: rgba(105, 192, 255, 0.15);
	color: #69c0ff;
}

.feed-emotion--happy {
	background: rgba(149, 222, 100, 0.15);
	color: #95de64;
}
.feed-emotion--sad {
	background: rgba(179, 127, 235, 0.15);
	color: #b37feb;
}
.feed-emotion--angry {
	background: rgba(255, 120, 117, 0.15);
	color: #ff7875;
}
.feed-emotion--fear {
	background: rgba(255, 204, 128, 0.15);
	color: #ffcc80;
}
.feed-emotion--surprise {
	background: rgba(255, 214, 102, 0.15);
	color: #ffd666;
}
.feed-emotion--disgust {
	background: rgba(215, 204, 200, 0.15);
	color: #d7ccc8;
}
.feed-emotion--neutral {
	background: rgba(105, 192, 255, 0.15);
	color: #69c0ff;
}

.feed-item-desc {
	margin-top: 6px;
	font-size: 12px;
	line-height: 1.45;
	color: #a3a3a3;
	display: -webkit-box;
	-webkit-line-clamp: 2;
	-webkit-box-orient: vertical;
	overflow: hidden;
}

.feed-item-meta {
	display: flex;
	justify-content: space-between;
	gap: 8px;
	margin-top: 6px;
	font-size: 11px;
	color: #737373;
}

.warn-tag {
	flex-shrink: 0;
	padding: 2px 8px;
	border-radius: 999px;
	font-size: 11px;
}

.warn-tag--warning {
	background: rgba(255, 214, 102, 0.15);
	color: #ffd666;
}

.warn-tag--abnormal {
	background: rgba(255, 120, 117, 0.18);
	color: #ff7875;
}

.chart-box {
	flex: 1;
	min-height: 260px;
	width: 100%;
}

.chart-box--trend {
	min-height: 240px;
}

@media (max-width: 1400px) {
	.console-kpi-grid {
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}
	.console-main-grid {
		grid-template-columns: 1fr;
	}
}

@media (max-width: 900px) {
	.console-kpi-grid,
	.console-trend-grid {
		grid-template-columns: 1fr;
	}
}
</style>

<style lang="scss">
body.console-fs-active {
	overflow: hidden;
}
</style>
