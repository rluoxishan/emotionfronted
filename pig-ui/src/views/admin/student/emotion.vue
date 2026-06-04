<template>
	<div class="layout-padding">
		<div class="layout-padding-auto layout-padding-view">
			<div v-if="alertStudents.length" class="warning-ribbon" role="status" aria-live="polite">
				<div class="ribbon-badge">!</div>
				<div class="ribbon-track">
					<div class="ribbon-content">
						<button
							v-for="student in alertStudents"
							:key="`ribbon-${rowKey(student)}`"
							type="button"
							class="ribbon-item"
							:title="`点击定位到${student.realName || '该学生'}`"
							@click="jumpToStudentPage(student)"
						>
							{{ student.emotionStatus === '异常' ? '持续预警' : '情绪预警' }}：{{ student.realName || '未命名学生' }}
							{{ student.phone || student.loginAccount || '无手机号' }}，最高占比 {{ topRiskText(student) }}
						</button>
					</div>
				</div>
			</div>
			<div v-show="showSearch" class="search-block">
				<el-form ref="queryRef" :inline="true" :model="queryForm" class="search-form" @keyup.enter="loadStudents">
					<el-form-item label="手机号" prop="accountOrPhone">
						<el-input v-model="queryForm.accountOrPhone" clearable placeholder="请输入手机号" class="query-input-account" />
					</el-form-item>
					<el-form-item label="学号" prop="studentCode">
						<el-input v-model="queryForm.studentCode" clearable placeholder="请输入学号" class="query-input-code" />
					</el-form-item>
					<el-form-item label="真实姓名" prop="realName">
						<el-input v-model="queryForm.realName" clearable placeholder="请输入姓名" class="query-input-name" />
					</el-form-item>
					<el-form-item label="性别" prop="gender">
						<div class="gender-buttons">
							<button type="button" class="gender-btn male" :class="{ active: queryForm.gender === '男' }" @click="toggleGender('男')">男</button>
							<button type="button" class="gender-btn female" :class="{ active: queryForm.gender === '女' }" @click="toggleGender('女')">女</button>
						</div>
					</el-form-item>
					<el-form-item label="情绪状态" prop="emotionStatus">
						<el-select v-model="queryForm.emotionStatus" clearable placeholder="全部" class="query-select">
							<el-option label="预警" value="预警" />
							<el-option label="异常" value="异常" />
						</el-select>
					</el-form-item>
					<div class="query-line-break"></div>
					<el-form-item label="学院" prop="studentCollegeId">
						<el-select
							v-model="queryForm.studentCollegeId"
							clearable
							filterable
							remote
							class="query-input-college"
							placeholder="请选择学院"
							:remote-method="remoteQueryCollege"
							:loading="qCollegeLoading"
							@visible-change="(visible: boolean) => visible && remoteQueryCollege('')"
							@change="onQueryCollegeChange"
						>
							<el-option v-for="option in qCollegeOptions" :key="option.value" :label="option.label" :value="option.value" />
						</el-select>
					</el-form-item>
					<el-form-item label="专业" prop="studentMajorId">
						<el-select
							v-model="queryForm.studentMajorId"
							clearable
							filterable
							remote
							class="query-input-major"
							placeholder="请选择专业"
							:remote-method="remoteQueryMajor"
							:loading="qMajorLoading"
							:disabled="!queryForm.studentCollegeId"
							@visible-change="(visible: boolean) => visible && remoteQueryMajor('')"
							@change="onQueryMajorChange"
						>
							<el-option v-for="option in qMajorOptions" :key="option.value" :label="option.label" :value="option.value" />
						</el-select>
					</el-form-item>
					<el-form-item label="班级" prop="studentClassId">
						<el-select
							v-model="queryForm.studentClassId"
							clearable
							filterable
							remote
							class="query-input-class"
							placeholder="请选择班级"
							:remote-method="remoteQueryClass"
							:loading="qClassLoading"
							:disabled="!queryForm.studentMajorId"
							@visible-change="(visible: boolean) => visible && remoteQueryClass('')"
							@change="onQueryClassChange"
						>
							<el-option v-for="option in qClassOptions" :key="option.value" :label="option.label" :value="option.value" />
						</el-select>
					</el-form-item>
					<div class="query-actions-row">
						<el-button icon="Search" type="primary" class="query-btn-soft" :loading="loading" @click="loadStudents">查询</el-button>
						<el-button icon="Refresh" class="reset-btn-soft" @click="resetQuery">重置</el-button>
					</div>
				</el-form>
			</div>

			<div class="middle-block">
				<span class="result-type-tip">学生情绪管理</span>
				<div class="summary">
					<span>预警 <strong>{{ statusCount.warning }}</strong></span>
					<span>异常 <strong>{{ statusCount.abnormal }}</strong></span>
					<el-button type="primary" plain :loading="loading" :disabled="batchAnalysisRunning" @click="loadStudents">刷新列表</el-button>
					<el-button
						type="primary"
						plain
						:loading="batchAnalysisRunning"
						:disabled="loading"
						@click="runBatchEmotionAnalysis"
					>
						批量补全情绪汇总
					</el-button>
					<el-button plain icon="Search" @click="showSearch = !showSearch">{{ showSearch ? '收起筛选' : '展开筛选' }}</el-button>
				</div>
			</div>

			<div class="result-block">
				<table class="student-table" aria-label="学生情绪管理列表">
					<thead>
						<tr>
							<th class="select-cell"><input class="row-check" type="checkbox" aria-label="全选" /></th>
							<th class="index-cell">#</th>
							<th>姓名</th>
							<th>手机号</th>
							<th>学院</th>
							<th>专业</th>
							<th>抑郁</th>
							<th>焦虑</th>
							<th>暴怒</th>
							<th>厌学</th>
							<th>霸凌</th>
							<th>情绪状态</th>
							<th>最近识别时间</th>
							<th>情绪记录查看</th>
						</tr>
					</thead>
					<tbody>
						<template v-for="(student, index) in pagedStudents" :key="rowKey(student) || index">
							<tr
								:data-row-key="rowKey(student)"
								:class="['user-row', rowStatusClass(student.emotionStatus), { 'row-jump-highlight': jumpHighlightKey === rowKey(student) }]"
							>
								<td class="select-cell"><input class="row-check" type="checkbox" :aria-label="`选择${student.realName}`" /></td>
								<td class="index-cell">{{ (pagination.current - 1) * pagination.size + index + 1 }}</td>
								<td :title="student.realName">{{ student.realName }}</td>
								<td :title="student.phone || student.loginAccount">{{ student.phone || student.loginAccount || '—' }}</td>
								<td :title="studentCollegeName(student)">{{ studentCollegeName(student) || '—' }}</td>
								<td :title="studentMajorName(student)">{{ studentMajorName(student) || '—' }}</td>
								<td><span :class="['risk-value', { 'risk-value--top': isTopRiskValue(student, 'depression') }]">{{ formatRiskPercent(student.riskRatios.depression) }}</span></td>
								<td><span :class="['risk-value', { 'risk-value--top': isTopRiskValue(student, 'anxiety') }]">{{ formatRiskPercent(student.riskRatios.anxiety) }}</span></td>
								<td><span :class="['risk-value', { 'risk-value--top': isTopRiskValue(student, 'rage') }]">{{ formatRiskPercent(student.riskRatios.rage) }}</span></td>
								<td><span :class="['risk-value', { 'risk-value--top': isTopRiskValue(student, 'schoolWeariness') }]">{{ formatRiskPercent(student.riskRatios.schoolWeariness) }}</span></td>
								<td><span :class="['risk-value', { 'risk-value--top': isTopRiskValue(student, 'bullying') }]">{{ formatRiskPercent(student.riskRatios.bullying) }}</span></td>
								<td><span :class="['status-tag', statusClass(student.emotionStatus)]">{{ student.emotionStatus }}</span></td>
								<td :title="student.lastTime">{{ student.lastTime }}</td>
								<td>
									<button
										type="button"
										:class="['view-link', expandedKey === rowKey(student) ? 'expanded' : '', !emotionApiUserId(student) ? 'view-link--no-uid' : '']"
										:title="emotionApiUserId(student) ? '' : '当前行缺少用户主键（userId），无法请求情绪流水；请展开查看说明或联系后端在汇总 VO 中返回 user_base 主键'"
										@click="toggleExpand(student)"
									>
										情绪记录查看
									</button>
								</td>
							</tr>
							<tr v-if="expandedKey === rowKey(student)" :class="['detail-row', rowStatusClass(student.emotionStatus)]">
								<td class="detail-cell" colspan="14">
									<div class="detail-panel emotion-expand-panel">
										<div class="detail-title">
											<div class="detail-title-text">
												<strong>{{ student.realName || '—' }}的近期情绪识别记录</strong>
											</div>
											<div class="record-window-tools">
												<el-button
													type="primary"
													link
													size="small"
													:loading="!!statusRefreshByKey[rowKey(student)]"
													@click="refreshStudentEmotionStatus(student)"
												>
													刷新汇总状态
												</el-button>
												<button
													class="record-nav"
													type="button"
													:disabled="emotionCardWindowStart(student) <= 0 || !!emotionTableState[rowKey(student)]?.loading"
													@click="moveEmotionCardWindow(student, -1)"
												>
													‹
												</button>
												<span class="record-window-count">{{ emotionCardWindowText(student) }}</span>
												<button
													class="record-nav"
													type="button"
													:disabled="
														emotionCardWindowStart(student) + EMOTION_CARD_WINDOW >= emotionCardWindowListLength(student) ||
														!!emotionTableState[rowKey(student)]?.loading
													"
													@click="moveEmotionCardWindow(student, 1)"
												>
													›
												</button>
											</div>
										</div>
										<p v-if="emotionTableState[rowKey(student)]?.error" class="record-fetch-error">
											{{ emotionTableState[rowKey(student)]?.error }}
										</p>
										<div v-loading="!!emotionTableState[rowKey(student)]?.loading" class="emotion-cards-shell">
											<template
												v-if="
													!emotionTableState[rowKey(student)]?.loading &&
													!emotionTableState[rowKey(student)]?.error &&
													visibleEmotionCards(student).length === 0
												"
											>
												<div class="emotion-inline-empty">
													<el-empty description="暂无情绪识别记录" :image-size="56" />
												</div>
											</template>
											<div v-else-if="!emotionTableState[rowKey(student)]?.error" class="emotion-cards-row">
												<div class="records records--scroll">
													<div
														v-for="(record, i) in visibleEmotionCards(student)"
														:key="`${record.time}-${i}-${record.rawType ?? ''}`"
														class="record-card"
													>
														<div class="record-card-head">
															<span class="record-time">{{ formatCardTime(record.time) }}</span>
															<span :class="['emotion-pill emotion-pill--single', emotionClass(record.ai)]">{{ record.ai }}</span>
														</div>
														<div class="record-line"><span>识别分数</span><strong>{{ record.score }}</strong></div>
														<div class="record-line"><span>用户自评</span><strong>{{ record.self || '无' }}</strong></div>
													</div>
												</div>
												<button
													type="button"
													class="emotion-cards-fab"
													:disabled="
														emotionCardWindowStart(student) + EMOTION_CARD_WINDOW >= emotionCardWindowListLength(student) ||
														!!emotionTableState[rowKey(student)]?.loading
													"
													aria-label="后一页识别记录"
													@click="moveEmotionCardWindow(student, 1)"
												>
													›
												</button>
											</div>
										</div>
									</div>
								</td>
							</tr>
						</template>
					</tbody>
				</table>
				<el-empty v-if="!pagedStudents.length" description="当前暂无情绪预警或持续预警学生" />
				<div class="result-pagination">
					<el-pagination
						v-model:current-page="pagination.current"
						v-model:page-size="pagination.size"
						:page-sizes="[5, 10, 20, 50]"
						:total="filteredStudents.length"
						layout="total, sizes, prev, pager, next, jumper"
					/>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts" name="studentEmotionManage">
import type { FormInstance } from 'element-plus';
import { computed, nextTick, onMounted, reactive, ref } from 'vue';
import { emotionRecordPageByUser, postStudentEmotionBatchAnalysis, studentEmotionStatusByStudent, studentEmotionStatusPage } from '/@/api/admin/emotionRecord';
import { schoolOrgTree } from '/@/api/admin/schoolOrgManage';
import { useMessage, useMessageBox } from '/@/hooks/message';

type EmotionRecord = {
	time: string;
	ai: string;
	score: number | string;
	self: string;
	rawType?: string;
};

/** 与 GET student-emotion-status 返回的 AdminStudentEmotionStatusVO 对齐 */
type StudentEmotionStatusRow = {
	id?: number | string;
	studentId?: number | string;
	userId?: string | number;
	emotionStatus?: number | null;
	abnormalInfo?: string | null;
	checkTime?: string | null;
	checkType?: string | null;
	remark?: string | null;
	createTime?: string | null;
	updateTime?: string | null;
	phone?: string | null;
	studentCode?: string | null;
	gender?: number | null;
	genderText?: string | null;
	orgFullText?: string | null;
	realName?: string | null;
};

type RiskRatios = {
	depression: number | null;
	anxiety: number | null;
	rage: number | null;
	schoolWeariness: number | null;
	bullying: number | null;
};

const EMPTY_RISK_RATIOS: RiskRatios = {
	depression: null,
	anxiety: null,
	rage: null,
	schoolWeariness: null,
	bullying: null,
};

/** 与 pig-upms `EmotionStudentStatusAnalysisService` 写入 remark 的格式一致 */
const REMARK_RISK_SPECS: { key: keyof RiskRatios; label: string }[] = [
	{ key: 'depression', label: '抑郁' },
	{ key: 'anxiety', label: '焦虑' },
	{ key: 'rage', label: '暴怒' },
	{ key: 'schoolWeariness', label: '厌学' },
	{ key: 'bullying', label: '霸凌' },
];

type StudentRow = {
	userId?: string | number;
	studentInfoId?: number;
	loginAccount: string;
	studentCode: string;
	realName: string;
	gender: string;
	phone: string;
	warningReason: string;
	org: string;
	studentCollegeId?: number | string;
	studentMajorId?: number | string;
	studentClassId?: number | string;
	emotionStatus: '正常' | '预警' | '异常' | '无';
	riskRatios: RiskRatios;
	lastTime: string;
	statusRow?: StudentEmotionStatusRow | null;
};

type OrgOption = {
	value: number;
	label: string;
};

const queryRef = ref<FormInstance>();
const showSearch = ref(true);
const loading = ref(false);
const batchAnalysisRunning = ref(false);
const expandedKey = ref('');
const jumpHighlightKey = ref('');
/** 展开区内横向卡片窗口起点（每次最多展示 6 张卡片） */
const recordWindowStarts = reactive<Record<string, number>>({});
const EMOTION_CARD_WINDOW = 6;
const EMOTION_FETCH_PAGE_SIZE = 200;
const emotionTableState = reactive<
	Record<
		string,
		{
			loading: boolean;
			error: string;
			cardRecords: EmotionRecord[];
			total: number;
		}
	>
>({});
const statusRefreshByKey = reactive<Record<string, boolean>>({});

const queryForm = reactive({
	accountOrPhone: '',
	studentCode: '',
	realName: '',
	gender: '',
	emotionStatus: '',
	studentCollegeId: undefined as number | undefined,
	studentMajorId: undefined as number | undefined,
	studentClassId: undefined as number | undefined,
});

const pagination = reactive({
	current: 1,
	size: 10,
});

const students = ref<StudentRow[]>([]);
const qCollegeLoading = ref(false);
const qMajorLoading = ref(false);
const qClassLoading = ref(false);
const qCollegeOptions = ref<OrgOption[]>([]);
const qMajorOptions = ref<OrgOption[]>([]);
const qClassOptions = ref<OrgOption[]>([]);

const orgMaps = reactive({
	college: {} as Record<string, string>,
	major: {} as Record<string, string>,
	clazz: {} as Record<string, string>,
});

const treeIndex = reactive({
	colleges: [] as OrgOption[],
	majorsByCollege: {} as Record<string, OrgOption[]>,
	classesByMajor: {} as Record<string, OrgOption[]>,
});

const negativeEmotionSet = new Set(['angry', 'disgust', 'fear', 'sad']);
const warningStatusSet = new Set<StudentRow['emotionStatus']>(['预警', '异常']);

const warningStudents = computed(() => students.value.filter((student) => warningStatusSet.has(student.emotionStatus)));

const filteredStudents = computed(() => {
	const collegeLabel =
		queryForm.studentCollegeId != null ? String(orgMaps.college[String(queryForm.studentCollegeId)] ?? '').trim() : '';
	const majorLabel = queryForm.studentMajorId != null ? String(orgMaps.major[String(queryForm.studentMajorId)] ?? '').trim() : '';
	const classLabel = queryForm.studentClassId != null ? String(orgMaps.clazz[String(queryForm.studentClassId)] ?? '').trim() : '';

	return warningStudents.value.filter((student) => {
		const accountOrPhone = queryForm.accountOrPhone.trim();
		const matchAccountOrPhone = !accountOrPhone || student.loginAccount.includes(accountOrPhone) || student.phone.includes(accountOrPhone);
		const orgHaystack = String(student.statusRow?.orgFullText ?? student.org ?? '').trim();
		const orgOk =
			(!collegeLabel || orgHaystack.includes(collegeLabel)) &&
			(!majorLabel || orgHaystack.includes(majorLabel)) &&
			(!classLabel || orgHaystack.includes(classLabel));
		return (
			matchAccountOrPhone &&
			(!queryForm.studentCode || student.studentCode.includes(queryForm.studentCode.trim())) &&
			(!queryForm.realName || student.realName.includes(queryForm.realName.trim())) &&
			(!queryForm.gender || student.gender === queryForm.gender) &&
			orgOk &&
			(!queryForm.emotionStatus || student.emotionStatus === queryForm.emotionStatus)
		);
	});
});

const pagedStudents = computed(() => {
	const start = (pagination.current - 1) * pagination.size;
	return filteredStudents.value.slice(start, start + pagination.size);
});

const statusCount = computed(() => {
	return filteredStudents.value.reduce(
		(acc, student) => {
			if (student.emotionStatus === '预警') acc.warning += 1;
			if (student.emotionStatus === '异常') acc.abnormal += 1;
			return acc;
		},
		{ warning: 0, abnormal: 0 }
	);
});

const alertStudents = computed(() => warningStudents.value);

const rowKey = (student: StudentRow) =>
	String(student.statusRow?.id ?? student.studentInfoId ?? student.userId ?? student.studentCode ?? student.phone ?? '');

/** 与 GET /admin/record/emotion/user/{id}/page 的路径参数一致：user_base / 系统用户主键（兼容蛇形、嵌套） */
function pickEmotionApiUserId(raw: any): string | number | undefined {
	if (!raw || typeof raw !== 'object') return undefined;
	const candidates = [
		raw.userId,
		raw.user_id,
		raw.sysUserId,
		raw.sys_user_id,
		raw.userBaseId,
		raw.user_base_id,
		raw.loginUserId,
		raw.login_user_id,
		raw.user?.id,
		raw.userBase?.id,
		raw.user_base?.id,
	];
	for (const v of candidates) {
		if (v === undefined || v === null) continue;
		if (typeof v === 'string' && !String(v).trim()) continue;
		return v as string | number;
	}
	return undefined;
}

function emotionApiUserId(student: StudentRow): string | number | undefined {
	const direct = pickEmotionApiUserId({ userId: student.userId });
	if (direct !== undefined) return direct;
	return pickEmotionApiUserId(student.statusRow as any);
}

/** 原生 title / 悬浮提示用：完整组织链（筛选仍用 VO 的 orgFullText） */
function orgFullTextFor(student: StudentRow): string {
	return String(student.statusRow?.orgFullText ?? '').trim() || student.org || '';
}

function orgPartsFor(student: StudentRow): string[] {
	return orgFullTextFor(student)
		.split(/\s*[·/]\s*/)
		.map((part) => part.trim())
		.filter(Boolean);
}

function studentCollegeName(student: StudentRow): string {
	return orgPartsFor(student)[0] || '';
}

function studentMajorName(student: StudentRow): string {
	return orgPartsFor(student)[1] || '';
}

const riskLabelMap: Record<keyof RiskRatios, string> = {
	depression: '抑郁',
	anxiety: '焦虑',
	rage: '暴怒',
	schoolWeariness: '厌学',
	bullying: '霸凌',
};

function formatRiskPercent(value: number | null | undefined): string {
	if (value === null || value === undefined) return '—';
	return `${value}%`;
}

function topRiskKeys(student: StudentRow): Set<keyof RiskRatios> {
	const entries = (Object.entries(student.riskRatios) as [keyof RiskRatios, number | null][])
		.filter((entry): entry is [keyof RiskRatios, number] => entry[1] !== null && entry[1] !== undefined);
	if (!entries.length) return new Set();
	const max = Math.max(...entries.map(([, value]) => value));
	return new Set(entries.filter(([, value]) => value === max).map(([key]) => key));
}

function isTopRiskValue(student: StudentRow, key: keyof RiskRatios): boolean {
	return topRiskKeys(student).has(key);
}

function topRiskText(student: StudentRow): string {
	const entries = (Object.entries(student.riskRatios) as [keyof RiskRatios, number | null][])
		.filter((entry): entry is [keyof RiskRatios, number] => entry[1] !== null && entry[1] !== undefined)
		.sort((a, b) => b[1] - a[1]);
	if (!entries.length) return '—';
	const [key, value] = entries[0];
	return `${riskLabelMap[key]} ${value}%`;
}

function clearQueryFieldsForLocate() {
	queryForm.accountOrPhone = '';
	queryForm.studentCode = '';
	queryForm.realName = '';
	queryForm.gender = '';
	queryForm.emotionStatus = '';
	queryForm.studentCollegeId = undefined;
	queryForm.studentMajorId = undefined;
	queryForm.studentClassId = undefined;
	qMajorOptions.value = [];
	qClassOptions.value = [];
}

async function jumpToStudentPage(student: StudentRow) {
	const key = rowKey(student);
	let targetIndex = filteredStudents.value.findIndex((item) => rowKey(item) === key);
	if (targetIndex < 0) {
		clearQueryFieldsForLocate();
		targetIndex = filteredStudents.value.findIndex((item) => rowKey(item) === key);
	}
	if (targetIndex < 0) {
		useMessage().warning('未在当前列表中找到该学生');
		return;
	}

	pagination.current = Math.floor(targetIndex / pagination.size) + 1;
	expandedKey.value = '';
	jumpHighlightKey.value = key;
	await nextTick();

	const rows = Array.from(document.querySelectorAll<HTMLElement>('.student-table tbody tr.user-row'));
	const targetRow = rows.find((row) => row.getAttribute('data-row-key') === key);
	targetRow?.scrollIntoView({ behavior: 'smooth', block: 'center' });

	window.setTimeout(() => {
		if (jumpHighlightKey.value === key) jumpHighlightKey.value = '';
	}, 1800);
}

const toggleGender = (gender: string) => {
	queryForm.gender = queryForm.gender === gender ? '' : gender;
	pagination.current = 1;
};

const containsIgnoreCase = (source: string, query: string) => source.toLowerCase().includes(query.toLowerCase());

const toId = (...values: any[]) => {
	for (const value of values) {
		if (value === undefined || value === null || value === '') continue;
		const id = Number(value);
		if (Number.isFinite(id)) return id;
	}
	return undefined;
};

const pushUniqueOption = (list: OrgOption[], option: OrgOption) => {
	if (!Number.isFinite(option.value) || !option.label) return;
	if (!list.some((item) => item.value === option.value)) list.push(option);
};

async function ensureOrgTreeLoaded() {
	if (treeIndex.colleges.length) return;
	try {
		const res = await schoolOrgTree({});
		const nodes = Array.isArray(res?.data) ? res.data : [];
		treeIndex.colleges = [];
		treeIndex.majorsByCollege = {};
		treeIndex.classesByMajor = {};
		const walk = (items: any[]) => {
			for (const node of items || []) {
				const id = toId(node?.refId, node?.id);
				const label = String(node?.name ?? '');
				if (id !== undefined && label) {
					if (node?.type === 'college') {
						orgMaps.college[String(id)] = label;
						pushUniqueOption(treeIndex.colleges, { value: id, label });
					}
					if (node?.type === 'major') orgMaps.major[String(id)] = label;
					if (node?.type === 'class') orgMaps.clazz[String(id)] = label;
				}
				if (node?.children?.length) walk(node.children);
			}
		};
		walk(nodes);
		for (const college of nodes) {
			if (college?.type !== 'college') continue;
			const collegeId = toId(college?.refId, college?.id);
			if (collegeId === undefined) continue;
			const majors: OrgOption[] = [];
			for (const major of college.children || []) {
				if (major?.type !== 'major') continue;
				const majorId = toId(major?.refId, major?.id);
				const majorLabel = String(major?.name ?? majorId ?? '');
				if (majorId === undefined || !majorLabel) continue;
				majors.push({ value: majorId, label: majorLabel });
				const classes: OrgOption[] = [];
				const classParents = (major.children || []).flatMap((child: any) => (child?.type === 'class' ? [child] : child?.children || []));
				for (const clazz of classParents) {
						if (clazz?.type !== 'class') continue;
						const classId = toId(clazz?.refId, clazz?.id);
						const classLabel = String(clazz?.name ?? classId ?? '');
						if (classId !== undefined && classLabel) pushUniqueOption(classes, { value: classId, label: classLabel });
				}
				treeIndex.classesByMajor[String(majorId)] = classes;
			}
			treeIndex.majorsByCollege[String(collegeId)] = majors;
		}
	} catch {
		// 组织树加载失败时保持空，不落假数据
	}
}

const remoteQueryCollege = async (query: string) => {
	qCollegeLoading.value = true;
	try {
		await ensureOrgTreeLoaded();
		const q = String(query || '').trim();
		qCollegeOptions.value = q ? treeIndex.colleges.filter((option) => containsIgnoreCase(option.label, q)).slice(0, 200) : treeIndex.colleges.slice(0, 200);
	} finally {
		qCollegeLoading.value = false;
	}
};

const remoteQueryMajor = async (query: string) => {
	qMajorLoading.value = true;
	try {
		await ensureOrgTreeLoaded();
		const base = queryForm.studentCollegeId ? treeIndex.majorsByCollege[String(queryForm.studentCollegeId)] || [] : [];
		const q = String(query || '').trim();
		qMajorOptions.value = q ? base.filter((option) => containsIgnoreCase(option.label, q)).slice(0, 200) : base.slice(0, 200);
	} finally {
		qMajorLoading.value = false;
	}
};

const remoteQueryClass = async (query: string) => {
	qClassLoading.value = true;
	try {
		await ensureOrgTreeLoaded();
		const base = queryForm.studentMajorId ? treeIndex.classesByMajor[String(queryForm.studentMajorId)] || [] : [];
		const q = String(query || '').trim();
		qClassOptions.value = q ? base.filter((option) => containsIgnoreCase(option.label, q)).slice(0, 200) : base.slice(0, 200);
	} finally {
		qClassLoading.value = false;
	}
};

const onQueryCollegeChange = () => {
	queryForm.studentMajorId = undefined;
	queryForm.studentClassId = undefined;
	qMajorOptions.value = [];
	qClassOptions.value = [];
	pagination.current = 1;
};

const onQueryMajorChange = () => {
	queryForm.studentClassId = undefined;
	qClassOptions.value = [];
	pagination.current = 1;
};

const onQueryClassChange = () => {
	pagination.current = 1;
};

const statusClass = (status: string) => {
	if (status === '正常') return 'status-normal';
	if (status === '预警') return 'status-warning';
	if (status === '异常') return 'status-abnormal';
	return 'status-none';
};

/** 整行背景：预警黄 / 异常红（与「情绪状态」列标签一致） */
const rowStatusClass = (status: string) => {
	if (status === '预警') return 'row-warning';
	if (status === '异常') return 'row-abnormal';
	return '';
};

const emotionLabelMap: Record<string, string> = {
	angry: '愤怒',
	disgust: '厌恶',
	fear: '恐惧',
	happy: '开心',
	neutral: '平静',
	sad: '难过',
	surprise: '惊喜',
};

function normalizeEmotionRecord(raw: any): EmotionRecord {
	const row = raw && typeof raw === 'object' && raw.record != null ? raw.record : raw;
	const rawType = String(row?.aiEmotionType ?? row?.emotionType ?? row?.aiEmotion ?? '').toLowerCase();
	return {
		time: String(row?.judgeTime ?? row?.createTime ?? row?.assessTime ?? '无'),
		ai: emotionLabelMap[rawType] ?? String(row?.aiEmotionLabel ?? row?.aiEmotionType ?? '无'),
		score: row?.aiEmotionScore ?? row?.score ?? '无',
		self: String(row?.selfEmotionType ?? row?.selfAssessment ?? row?.selfEmotion ?? row?.userSelfResult ?? '无'),
		rawType,
	};
}

const emotionClass = (ai: string) => {
	const normalized = String(ai || '').toLowerCase();
	if (normalized.includes('开心') || normalized.includes('happy')) return 'emotion-happy';
	if (normalized.includes('难过') || normalized.includes('sad')) return 'emotion-sad';
	if (normalized.includes('愤怒') || normalized.includes('angry')) return 'emotion-angry';
	if (normalized.includes('恐惧') || normalized.includes('fear')) return 'emotion-fear';
	return 'emotion-neutral';
};

function formatCardTime(time: string): string {
	const s = formatDisplayTime(time);
	return s || time || '—';
}

function emotionPanelKey(student: StudentRow) {
	return rowKey(student);
}

function emotionCardWindowListLength(student: StudentRow): number {
	return emotionTableState[emotionPanelKey(student)]?.cardRecords?.length ?? 0;
}

function emotionCardWindowStart(student: StudentRow): number {
	return recordWindowStarts[emotionPanelKey(student)] ?? 0;
}

function visibleEmotionCards(student: StudentRow): EmotionRecord[] {
	const key = emotionPanelKey(student);
	const list = emotionTableState[key]?.cardRecords ?? [];
	const start = recordWindowStarts[key] ?? 0;
	return list.slice(start, start + EMOTION_CARD_WINDOW);
}

function emotionCardWindowText(student: StudentRow): string {
	const key = emotionPanelKey(student);
	const st = emotionTableState[key];
	const list = st?.cardRecords ?? [];
	const total = st && st.total > 0 ? st.total : list.length;
	if (!list.length) return `0 / ${total}`;
	const start = recordWindowStarts[key] ?? 0;
	const end = Math.min(start + EMOTION_CARD_WINDOW, list.length);
	return `${start + 1}-${end} / ${total}`;
}

function moveEmotionCardWindow(student: StudentRow, delta: number) {
	const key = emotionPanelKey(student);
	const list = emotionTableState[key]?.cardRecords ?? [];
	const max = Math.max(0, list.length - EMOTION_CARD_WINDOW);
	const next = Math.min(max, Math.max(0, (recordWindowStarts[key] ?? 0) + delta));
	recordWindowStarts[key] = next;
}

function ensureEmotionTableState(key: string) {
	let s = emotionTableState[key];
	if (!s) {
		s = { loading: false, error: '', cardRecords: [], total: 0 };
		emotionTableState[key] = s;
	}
	return s;
}

async function fetchEmotionRecordPage(student: StudentRow) {
	const key = rowKey(student);
	const uid = emotionApiUserId(student);
	const st = ensureEmotionTableState(key);
	if (uid === undefined) {
		st.error =
			'当前行未解析到用户主键 userId（user_base.id），无法请求 GET /admin/record/emotion/user/{id}/page。请确认汇总接口已返回 userId。';
		st.cardRecords = [];
		st.total = 0;
		return;
	}
	st.loading = true;
	st.error = '';
	try {
		const res: any = await emotionRecordPageByUser(uid, {
			current: 1,
			size: EMOTION_FETCH_PAGE_SIZE,
		});
		if (res.code !== 0 && res.code !== 200) {
			st.error = res.msg || '加载失败';
			st.cardRecords = [];
			st.total = 0;
			useMessage().error(st.error);
			return;
		}
		const page = res.data || {};
		const list = Array.isArray(page.records) ? page.records : [];
		const cards = list
			.map((it: any) => normalizeEmotionRecord(it))
			.sort((a, b) => String(b.time).localeCompare(String(a.time)));
		st.cardRecords = cards;
		st.total = Number(page.total ?? cards.length);
	} catch (e: any) {
		st.error = e?.msg || e?.message || '不允许访问';
		st.cardRecords = [];
		st.total = 0;
		useMessage().error(st.error);
	} finally {
		st.loading = false;
	}
}

const toggleExpand = async (student: StudentRow) => {
	const key = rowKey(student);
	if (expandedKey.value === key) {
		expandedKey.value = '';
		delete emotionTableState[key];
		delete recordWindowStarts[key];
		return;
	}
	expandedKey.value = key;
	recordWindowStarts[key] = 0;
	const st = ensureEmotionTableState(key);
	await fetchEmotionRecordPage(student);
};

const getEmotionStatus = (records: EmotionRecord[]): StudentRow['emotionStatus'] => {
	if (!records.length) return '无';
	const warningFlags = records.slice(0, 4).map((record) => {
		const raw = String(record.rawType ?? '').toLowerCase();
		const score = Number(record.score);
		return negativeEmotionSet.has(raw) && (!Number.isFinite(score) || score >= 70);
	});
	if (warningFlags.slice(0, 3).every(Boolean)) return '异常';
	if (warningFlags[0]) return '预警';
	return '正常';
};

const getWarningReason = (records: EmotionRecord[], status: StudentRow['emotionStatus']) => {
	if (status === '无') return '暂无情绪识别记录';
	if (status === '正常') return '近期未发现预警';
	const latest = records[0];
	if (status === '异常') return `连续出现预警情绪，最近一次为${latest?.ai || '异常情绪'}`;
	return `最近一次 AI 识别为${latest?.ai || '异常情绪'}，分数 ${latest?.score ?? '无'}`;
};

/** emotionStatus：1 正常 2 预警 3 异常（与 StudentEmotionStatus 一致） */
const apiEmotionStatusToLabel = (v: unknown): StudentRow['emotionStatus'] | null => {
	if (v === null || v === undefined || v === '') return null;
	const n = Number(v);
	if (n === 1) return '正常';
	if (n === 2) return '预警';
	if (n === 3) return '异常';
	return null;
};

/** abnormalInfo 为占位「暂无AI情绪评估记录」时，列表情绪状态展示为「无」（与后端占位行一致） */
function isNoAiEvaluationPlaceholder(abnormalInfo?: string | null): boolean {
	const compact = String(abnormalInfo ?? '').replace(/\s+/g, '');
	if (!compact) return false;
	return compact.includes('暂无AI情绪评估记录') || compact.toLowerCase().includes('暂无ai情绪评估记录');
}

function resolveEmotionStatusLabel(statusRow: StudentEmotionStatusRow | null | undefined, records: EmotionRecord[]): StudentRow['emotionStatus'] {
	if (statusRow && isNoAiEvaluationPlaceholder(statusRow.abnormalInfo)) return '无';
	const fromApi = statusRow ? apiEmotionStatusToLabel(statusRow.emotionStatus) : null;
	if (fromApi) return fromApi;
	return getEmotionStatus(records);
}

function clampPercent(value: number): number {
	if (!Number.isFinite(value)) return 0;
	return Math.max(0, Math.min(99, Math.round(value)));
}

function pickPercent(...values: unknown[]): number | undefined {
	for (const value of values) {
		if (value === undefined || value === null || value === '') continue;
		const n = Number(value);
		if (!Number.isFinite(n)) continue;
		return clampPercent(n <= 1 ? n * 100 : n);
	}
	return undefined;
}

/** 解析 remark：「抑郁X%、焦虑X%、暴怒X%、厌学X%、霸凌X%」（与 AI 汇总写入格式一致） */
function parseRiskRatiosFromRemark(remark?: string | null): RiskRatios | null {
	const text = String(remark ?? '').trim();
	if (!text) return null;

	const ratios = { ...EMPTY_RISK_RATIOS };
	let matched = 0;
	for (const { key, label } of REMARK_RISK_SPECS) {
		const m = new RegExp(`${label}\\s*(\\d{1,3})\\s*%`).exec(text);
		if (!m) continue;
		ratios[key] = clampPercent(Number(m[1]));
		matched += 1;
	}
	return matched === REMARK_RISK_SPECS.length ? ratios : null;
}

function buildRiskRatiosFromApiFields(raw: any): RiskRatios | null {
	const specs: { key: keyof RiskRatios; values: unknown[] }[] = [
		{ key: 'depression', values: [raw?.depressionRatio, raw?.depressionPercent, raw?.depressionRate] },
		{ key: 'anxiety', values: [raw?.anxietyRatio, raw?.anxietyPercent, raw?.anxietyRate] },
		{ key: 'rage', values: [raw?.rageRatio, raw?.angerRatio, raw?.ragePercent, raw?.angerPercent] },
		{
			key: 'schoolWeariness',
			values: [raw?.schoolWearinessRatio, raw?.wearinessRatio, raw?.schoolWearinessPercent, raw?.wearinessPercent],
		},
		{ key: 'bullying', values: [raw?.bullyingRatio, raw?.bullyingPercent, raw?.bullyingRate] },
	];
	const ratios = { ...EMPTY_RISK_RATIOS };
	let matched = 0;
	for (const { key, values } of specs) {
		const picked = pickPercent(...values);
		if (picked === undefined) continue;
		ratios[key] = picked;
		matched += 1;
	}
	return matched === specs.length ? ratios : null;
}

function deriveRiskRatios(raw: any): RiskRatios {
	return buildRiskRatiosFromApiFields(raw) ?? parseRiskRatiosFromRemark(raw?.remark) ?? { ...EMPTY_RISK_RATIOS };
}

const formatDisplayTime = (v: unknown): string => {
	const s = String(v ?? '').trim();
	if (!s) return '';
	const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:\d{2})/.exec(s);
	if (m) return `${m[1]} ${m[2]}`;
	const m2 = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})/.exec(s);
	if (m2) return `${m2[1]} ${m2[2]}`;
	return s.length > 19 ? s.slice(0, 19) : s;
};

/** `orgFullText`（学院 · 专业 · …）仅展示学院与专业，与列表「组织归属」列一致 */
function formatOrgCollegeMajorOnly(orgFullText: string): string {
	const s = String(orgFullText ?? '').trim();
	if (!s) return '';
	const parts = s
		.split(/\s*·\s*/)
		.map((p) => p.trim())
		.filter(Boolean);
	if (!parts.length) return s;
	if (parts.length <= 2) return parts.join(' · ');
	return `${parts[0]} · ${parts[1]}`;
}

function mapRawToStatusRow(raw: any): StudentEmotionStatusRow | null {
	if (!raw || typeof raw !== 'object') return null;
	return {
		id: raw.id,
		studentId: raw.studentId,
		userId: pickEmotionApiUserId(raw),
		emotionStatus: raw.emotionStatus,
		abnormalInfo: raw.abnormalInfo,
		checkTime: raw.checkTime,
		checkType: raw.checkType,
		remark: raw.remark,
		createTime: raw.createTime,
		updateTime: raw.updateTime,
		phone: raw.phone,
		studentCode: raw.studentCode,
		gender: raw.gender,
		genderText: raw.genderText,
		orgFullText: raw.orgFullText,
		realName: raw.realName,
	};
}

function normalizeStudentFromStatusVo(raw: any): StudentRow {
	const statusRow = mapRawToStatusRow(raw);
	const records: EmotionRecord[] = [];
	const emotionStatus = resolveEmotionStatusLabel(statusRow, records);
	let warningReason = String(statusRow?.remark ?? statusRow?.abnormalInfo ?? '').trim();
	if (!warningReason) warningReason = getWarningReason(records, emotionStatus);
	const lastTime = formatDisplayTime(statusRow?.checkTime) || '无';
	const sid = toId(raw.studentId);
	const genderStr =
		String(statusRow?.genderText ?? '').trim() ||
		(Number(raw.gender) === 1 ? '男' : Number(raw.gender) === 2 ? '女' : Number(raw.gender) === 0 ? '未知' : '');

	return {
		userId: pickEmotionApiUserId(raw) ?? undefined,
		studentInfoId: sid,
		loginAccount: String(raw.phone ?? ''),
		studentCode: String(raw.studentCode ?? ''),
		realName: String(raw.realName ?? raw.name ?? raw.nickname ?? ''),
		gender: genderStr || '未知',
		phone: String(raw.phone ?? ''),
		warningReason,
		org: formatOrgCollegeMajorOnly(String(raw.orgFullText ?? '')),
		studentCollegeId: undefined,
		studentMajorId: undefined,
		studentClassId: undefined,
		emotionStatus,
		riskRatios: deriveRiskRatios(raw),
		lastTime,
		statusRow,
	};
}

function applyStatusVoToRow(target: StudentRow, raw: any, statusRow: StudentEmotionStatusRow | null) {
	if (raw && typeof raw === 'object') {
		if (raw.phone != null) target.phone = String(raw.phone);
		target.loginAccount = String(raw.phone ?? target.loginAccount ?? '');
		if (raw.studentCode != null) target.studentCode = String(raw.studentCode);
		const gn = String(raw.genderText ?? '').trim();
		target.gender =
			gn || (Number(raw.gender) === 1 ? '男' : Number(raw.gender) === 2 ? '女' : Number(raw.gender) === 0 ? '未知' : target.gender);
		if (raw.orgFullText != null) target.org = formatOrgCollegeMajorOnly(String(raw.orgFullText));
		const rn = String(raw.realName ?? raw.name ?? raw.nickname ?? '').trim();
		if (rn) target.realName = rn;
		const uid = pickEmotionApiUserId(raw);
		if (uid !== undefined) target.userId = uid;
	}
	target.statusRow = statusRow;
	const noRecords: EmotionRecord[] = [];
	target.emotionStatus = resolveEmotionStatusLabel(statusRow, noRecords);
	target.warningReason =
		String(statusRow?.remark ?? statusRow?.abnormalInfo ?? '').trim() || getWarningReason(noRecords, target.emotionStatus);
	target.riskRatios = deriveRiskRatios(raw);
	target.lastTime = formatDisplayTime(statusRow?.checkTime) || '无';
}

function emotionStatusToApiFilter(): number | undefined {
	const em = String(queryForm.emotionStatus || '').trim();
	if (em === '正常') return 1;
	if (em === '预警') return 2;
	if (em === '异常') return 3;
	return undefined;
}

/** GET …/by-student/{studentId}，刷新当前行汇总展示 */
async function refreshStudentEmotionStatus(student: StudentRow) {
	const key = rowKey(student);
	const sid = student.studentInfoId;
	if (sid == null || sid === undefined) {
		useMessage().warning('该学生缺少 student_info.id，无法调用 by-student 接口');
		return;
	}
	statusRefreshByKey[key] = true;
	try {
		const res: any = await studentEmotionStatusByStudent(sid);
		if (res.code !== 0 && res.code !== 200) {
			useMessage().error(res.msg || '查询失败');
			return;
		}
		const idx = students.value.findIndex((s) => rowKey(s) === key);
		if (idx < 0) return;
		const u = students.value[idx];
		if (res.data) {
			const statusRow = mapRawToStatusRow(res.data);
			applyStatusVoToRow(u, res.data, statusRow);
			useMessage().success('已刷新该生汇总状态');
		} else {
			useMessage().success('该生暂无汇总行');
		}
	} catch (e: any) {
		useMessage().error(e?.msg || e?.message || '请求失败');
	} finally {
		statusRefreshByKey[key] = false;
	}
}

async function runBatchEmotionAnalysis() {
	try {
		await useMessageBox().confirm(
			'将连续调用 POST /admin/student/emotion/analysis，按批写入 student_emotion_status（含无识别记录时的占位行）。学生较多时会自动多批请求，耗时可能较长，请勿关闭页面。'
		);
	} catch {
		return;
	}
	batchAnalysisRunning.value = true;
	let after: number | null = null;
	let batch = 0;
	let sumBackfilled = 0;
	let sumSteady = 0;
	let sumFailed = 0;
	try {
		while (true) {
			batch += 1;
			const body: Record<string, any> = {};
			if (after != null && Number.isFinite(after)) {
				body.afterStudentId = after;
			}
			const res: any = await postStudentEmotionBatchAnalysis(body);
			if (res.code !== 0 && res.code !== 200) {
				useMessage().error(res.msg || '批量分析失败');
				break;
			}
			const d = res.data || {};
			sumBackfilled += Number(d.backfilled ?? 0);
			sumSteady += Number(d.steadyUpdated ?? 0);
			sumFailed += Number(d.failed ?? 0);

			const next = d.nextAfterStudentId;
			if (next == null || next === '' || next === undefined) {
				useMessage().success(
					`批量分析完成，共 ${batch} 批。累计：回填 ${sumBackfilled}，稳态 ${sumSteady}，失败 ${sumFailed}（各批之和，仅供参考）`
				);
				break;
			}
			const n = Number(next);
			if (!Number.isFinite(n)) {
				useMessage().success(`批量分析完成（${batch} 批）。累计：回填 ${sumBackfilled}，稳态 ${sumSteady}，失败 ${sumFailed}`);
				break;
			}
			after = n;
			if (batch >= 500) {
				useMessage().warning('已执行 500 批，为防止异常死循环已停止。可联系后端检查 nextAfterStudentId。');
				break;
			}
		}
	} catch (e: any) {
		useMessage().error(e?.msg || e?.message || '请求失败');
	} finally {
		batchAnalysisRunning.value = false;
		await loadStudents();
	}
}

async function loadStudents() {
	loading.value = true;
	try {
		await ensureOrgTreeLoaded();
		Object.keys(emotionTableState).forEach((k) => delete emotionTableState[k]);
		Object.keys(statusRefreshByKey).forEach((k) => delete statusRefreshByKey[k]);

		const statusParams: Record<string, any> = { current: 1, size: 2000 };
		const es = emotionStatusToApiFilter();
		if (es !== undefined) statusParams.emotionStatus = es;

		const statusRes = await studentEmotionStatusPage(statusParams).catch((err: any) => {
			console.warn('[学生情绪管理] GET /admin/student/emotion/student-emotion-status/page 失败', err);
			return null;
		});
		let statusRows: any[] = [];
		if (statusRes != null && (statusRes.code === 0 || statusRes.code === 200)) {
			const d = (statusRes as any)?.data;
			statusRows = Array.isArray(d?.records) ? d.records : [];
		}
		if (!statusRows.length) {
			useMessage().warning('暂无汇总数据');
		}
		students.value = statusRows.map((raw: any) => normalizeStudentFromStatusVo(raw));
	} catch (e: any) {
		students.value = [];
		useMessage().error(e?.msg || e?.message || '加载失败');
	} finally {
		pagination.current = 1;
		expandedKey.value = '';
		loading.value = false;
	}
}

function resetQuery() {
	queryRef.value?.resetFields();
	queryForm.accountOrPhone = '';
	queryForm.studentCode = '';
	queryForm.realName = '';
	queryForm.gender = '';
	queryForm.emotionStatus = '';
	queryForm.studentCollegeId = undefined;
	queryForm.studentMajorId = undefined;
	queryForm.studentClassId = undefined;
	qMajorOptions.value = [];
	qClassOptions.value = [];
	pagination.current = 1;
	loadStudents();
}

onMounted(loadStudents);
</script>

<style scoped>
.warning-ribbon {
	display: flex;
	align-items: center;
	gap: 10px;
	margin-bottom: 12px;
	padding: 10px 12px;
	border: 1px solid #f8c471;
	border-radius: 10px;
	background: linear-gradient(90deg, #fff7e6 0%, #fffdf6 48%, #fff1f2 100%);
	box-shadow: 0 6px 16px rgba(245, 158, 11, 0.16);
	overflow: hidden;
}
.ribbon-badge {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	flex: 0 0 24px;
	width: 24px;
	height: 24px;
	border-radius: 50%;
	background: #ef4444;
	color: #fff;
	font-size: 14px;
	font-weight: 800;
}
.ribbon-track {
	flex: 1;
	min-width: 0;
	overflow: hidden;
}
.ribbon-content {
	display: inline-flex;
	align-items: center;
	gap: 34px;
	min-width: max-content;
	padding-left: 100%;
	color: #8a3b12;
	font-size: 13px;
	font-weight: 700;
	white-space: nowrap;
	animation: ribbon-slide 24s linear infinite;
}
.ribbon-item {
	display: inline-flex;
	align-items: center;
	padding: 0;
	border: 0;
	background: transparent;
	color: inherit;
	font: inherit;
	font-weight: inherit;
	white-space: nowrap;
	cursor: pointer;
}
.ribbon-item:hover {
	color: #b91c1c;
	text-decoration: underline;
}
@keyframes ribbon-slide {
	0% {
		transform: translateX(0);
	}
	100% {
		transform: translateX(-100%);
	}
}
.search-block {
	border: 1px solid #f3e6ca;
	padding: 14px 14px 10px;
	border-radius: 10px;
	margin-bottom: 12px;
	background: linear-gradient(180deg, #fffef9 0%, #fffbf3 100%);
	box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
}
.search-form {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
}
.search-form .el-form-item {
	margin-right: 12px;
}
.query-actions-row {
	display: flex;
	margin-left: auto;
	gap: 10px;
	white-space: nowrap;
	align-items: center;
}
.query-line-break {
	flex-basis: 100%;
	height: 0;
}
.query-input-account {
	width: 180px;
}
.query-input-code {
	width: 140px;
}
.query-input-name,
.query-select {
	width: 120px;
}
.query-input-college,
.query-input-major,
.query-input-class {
	width: 150px;
}
.gender-buttons {
	display: flex;
	align-items: center;
	gap: 8px;
	height: 32px;
}
.gender-btn {
	border: 1px solid #e6e6e6;
	background: #fff;
	padding: 4px 10px;
	border-radius: 6px;
	cursor: pointer;
	color: #333;
}
.gender-btn.male {
	color: #2d8cf0;
}
.gender-btn.female {
	color: #ff6fa6;
}
.gender-btn.active.male {
	background: #2d8cf0;
	color: #fff;
	border-color: transparent;
}
.gender-btn.active.female {
	background: #ff6fa6;
	color: #fff;
	border-color: transparent;
}
.middle-block {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 12px;
	margin-bottom: 10px;
	padding: 8px 12px;
	border: 1px solid #f2e7ce;
	border-radius: 10px;
	background: #fffdf6;
	box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
}
.result-type-tip {
	display: inline-flex;
	align-items: center;
	padding: 6px 12px;
	border-radius: 6px;
	font-size: 14px;
	font-weight: 700;
	color: #9b7241;
	background: #fff7e8;
	border: 1px solid #f2e2bf;
}
.summary {
	display: flex;
	align-items: center;
	gap: 10px;
	flex-wrap: wrap;
	color: #6b7280;
	font-size: 13px;
}
.summary strong {
	color: #334155;
}
.result-block {
	border: 1px solid #f2e7ce;
	border-radius: 10px;
	background: #fffcf5;
	box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
	overflow: auto;
}
.student-table {
	width: 100%;
	min-width: 1310px;
	border-collapse: collapse;
	table-layout: fixed;
	background: #fffcf5;
}
.student-table th,
.student-table td {
	border-bottom: 1px solid #ebeef5;
	border-right: 1px solid #ebeef5;
	padding: 11px 10px;
	text-align: left;
	vertical-align: middle;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}
.student-table th {
	background: #fff8ea;
	color: #4b5563;
	font-weight: 700;
}
.student-table th:last-child,
.student-table td:last-child {
	border-right: 0;
}
.student-table td.cell-reason {
	white-space: normal;
	vertical-align: top;
}
.student-table td.cell-reason .cell-reason__text {
	display: -webkit-box;
	-webkit-box-orient: vertical;
	-webkit-line-clamp: 3;
	overflow: hidden;
	line-height: 1.45;
	max-height: calc(1.45em * 3 + 2px);
	cursor: default;
}
.student-table td.cell-org {
	cursor: default;
}
.student-table th:nth-child(1),
.student-table td:nth-child(1) {
	width: 40px;
}
.student-table th:nth-child(2),
.student-table td:nth-child(2) {
	width: 44px;
}
.student-table th:nth-child(3),
.student-table td:nth-child(3) {
	width: 112px;
}
.student-table th:nth-child(4),
.student-table td:nth-child(4) {
	width: 138px;
}
.student-table th:nth-child(5),
.student-table td:nth-child(5) {
	width: 170px;
}
.student-table th:nth-child(6),
.student-table td:nth-child(6) {
	width: 160px;
}
.student-table th:nth-child(7),
.student-table td:nth-child(7) {
	width: 64px;
	text-align: center;
}
.student-table th:nth-child(8),
.student-table td:nth-child(8) {
	width: 64px;
	text-align: center;
}
.student-table th:nth-child(9),
.student-table td:nth-child(9) {
	width: 64px;
	text-align: center;
}
.student-table th:nth-child(10),
.student-table td:nth-child(10) {
	width: 64px;
	text-align: center;
}
.student-table th:nth-child(11),
.student-table td:nth-child(11) {
	width: 64px;
	text-align: center;
}
.student-table th:nth-child(12),
.student-table td:nth-child(12) {
	width: 104px;
}
.student-table th:nth-child(13),
.student-table td:nth-child(13) {
	width: 150px;
}
.student-table th:nth-child(14),
.student-table td:nth-child(14) {
	width: 150px;
}
.select-cell,
.index-cell {
	text-align: center !important;
}
th.select-cell,
td.select-cell {
	padding: 0 !important;
	overflow: visible !important;
	text-overflow: clip !important;
}
.row-check {
	width: 13px;
	height: 13px;
	border: 1px solid #dcdfe6;
	border-radius: 2px;
	background: #fff;
	appearance: none;
	display: inline-block;
	vertical-align: middle;
	padding: 0;
}
.risk-value {
	font-size: 13px;
	font-weight: 700;
	color: #475569;
}
.risk-value--top {
	color: #dc2626;
	font-size: 16px;
	font-weight: 800;
}
tbody tr.user-row:nth-child(4n + 1):not(.row-warning):not(.row-abnormal) td {
	background: #fffdf8;
}
tbody tr.user-row:hover:not(.row-warning):not(.row-abnormal) td {
	background: #dbeafe;
}
/* 预警：整行琥珀黄底 + 左侧色条 */
tbody tr.user-row.row-warning td {
	background: linear-gradient(180deg, #fffbeb 0%, #fef3c7 100%) !important;
	border-bottom-color: #fcd34d !important;
}
tbody tr.user-row.row-warning td:first-of-type {
	box-shadow: inset 4px 0 0 0 #f59e0b;
}
tbody tr.user-row.row-warning:hover td {
	background: linear-gradient(180deg, #fef9c3 0%, #fde68a 100%) !important;
}
/* 异常：整行浅红底 + 左侧色条 */
tbody tr.user-row.row-abnormal td {
	background: linear-gradient(180deg, #fef2f2 0%, #fee2e2 100%) !important;
	border-bottom-color: #fca5a5 !important;
}
tbody tr.user-row.row-abnormal td:first-of-type {
	box-shadow: inset 4px 0 0 0 #dc2626;
}
tbody tr.user-row.row-abnormal:hover td {
	background: linear-gradient(180deg, #fee2e2 0%, #fecaca 100%) !important;
}
tbody tr.user-row.row-jump-highlight td {
	box-shadow: inset 0 2px 0 rgba(37, 99, 235, 0.95), inset 0 -2px 0 rgba(37, 99, 235, 0.95);
	animation: row-jump-pulse 1.6s ease-in-out 1;
}
tbody tr.user-row.row-jump-highlight td:first-of-type {
	box-shadow: inset 4px 0 0 0 #2563eb, inset 0 2px 0 rgba(37, 99, 235, 0.95), inset 0 -2px 0 rgba(37, 99, 235, 0.95);
}
@keyframes row-jump-pulse {
	0%,
	100% {
		filter: none;
	}
	45% {
		filter: brightness(1.08);
	}
}
.status-tag,
.gender-tag,
.emotion-pill {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	min-width: 48px;
	height: 24px;
	padding: 0 9px;
	border-radius: 999px;
	font-size: 12px;
	font-weight: 700;
	border: 1px solid transparent;
}
.status-normal {
	color: #31795a;
	background: rgba(49, 121, 90, 0.12);
	border-color: rgba(49, 121, 90, 0.22);
}
.status-warning {
	color: #92400e;
	background: #fef08a;
	border-color: #f59e0b;
	font-weight: 800;
}
.status-abnormal {
	color: #991b1b;
	background: #fecaca;
	border-color: #ef4444;
	font-weight: 800;
}
.status-none {
	color: #64748b;
	background: rgba(148, 163, 184, 0.16);
	border-color: rgba(148, 163, 184, 0.25);
}
.gender-male {
	color: #2d78d6;
	background: #eef6ff;
	border-color: #d8eaff;
}
.gender-female {
	color: #c44d83;
	background: #fff0f7;
	border-color: #f8d5e7;
}
.view-link {
	border: 0;
	background: transparent;
	color: #315fd5;
	font: inherit;
	font-weight: 700;
	cursor: pointer;
}
.view-link::before {
	content: "+";
	display: inline-block;
	width: 16px;
	color: #5f86df;
}
.view-link.expanded::before {
	content: "-";
}
.view-link--no-uid {
	color: #94a3b8;
}
.view-link--no-uid::before {
	color: #cbd5e1;
}
.detail-cell {
	padding: 0 !important;
	background: #f8fbff !important;
}
tbody tr.detail-row.row-warning .detail-cell {
	background: #fffbeb !important;
}
tbody tr.detail-row.row-abnormal .detail-cell {
	background: #fef2f2 !important;
}
.detail-panel {
	padding: 14px;
	border-top: 1px solid #dbe7fb;
	background: linear-gradient(180deg, #f8fbff 0%, #fffdf8 100%);
}
tbody tr.detail-row.row-warning .detail-panel {
	border-top-color: #fbbf24;
	background: linear-gradient(180deg, #fffbeb 0%, #f8fbff 100%);
}
tbody tr.detail-row.row-abnormal .detail-panel {
	border-top-color: #f87171;
	background: linear-gradient(180deg, #fef2f2 0%, #f8fbff 100%);
}
.detail-title {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 12px;
	margin-bottom: 10px;
	color: #334155;
}
.detail-title-text {
	display: flex;
	flex-direction: column;
	gap: 4px;
	min-width: 0;
}
.detail-title span {
	color: #64748b;
	font-size: 12px;
	font-weight: 400;
}
.record-window-count {
	color: #64748b;
	font-size: 12px;
	font-weight: 600;
	white-space: nowrap;
}
.status-meta {
	display: block;
	margin-top: 2px;
	color: #64748b;
	font-size: 12px;
}
.record-window-tools {
	display: inline-flex;
	align-items: center;
	gap: 8px;
	flex: 0 0 auto;
}
.record-fetch-error {
	margin: 0 0 10px;
	color: #c2415b;
	font-size: 13px;
}
.emotion-expand-panel {
	border-radius: 10px;
}
.emotion-cards-shell {
	min-height: 120px;
	position: relative;
}
.emotion-inline-empty {
	padding: 16px 0 8px;
}
.emotion-cards-row {
	display: flex;
	align-items: stretch;
	gap: 10px;
}
.emotion-cards-row .records {
	flex: 1;
	min-width: 0;
}
.emotion-cards-fab {
	flex: 0 0 40px;
	align-self: center;
	width: 40px;
	height: 44px;
	border-radius: 10px;
	border: 1px solid #d8e2f1;
	background: linear-gradient(180deg, #fff, #f3f7ff);
	color: #315fd5;
	font-size: 22px;
	line-height: 1;
	cursor: pointer;
	box-shadow: 0 2px 8px rgba(49, 95, 213, 0.12);
}
.emotion-cards-fab:disabled {
	opacity: 0.45;
	cursor: not-allowed;
}
.record-nav {
	width: 30px;
	height: 28px;
	border: 1px solid #d8e2f1;
	border-radius: 4px;
	background: #fff;
	color: #315fd5;
	font: inherit;
	font-size: 18px;
	line-height: 1;
	cursor: pointer;
}
.record-nav:disabled {
	color: #b7c3d4;
	background: #f8fafc;
	cursor: not-allowed;
}
.records--scroll {
	min-height: 100px;
}
.records {
	display: grid;
	grid-template-columns: repeat(6, minmax(132px, 1fr));
	gap: 10px;
}
.record-card {
	border: 1px solid #e5edf8;
	border-radius: 10px;
	background: #fff;
	padding: 10px 10px 12px;
	min-width: 0;
	box-shadow: 0 1px 3px rgba(15, 23, 42, 0.06);
}
.record-card-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 8px;
	margin-bottom: 10px;
}
.record-card-head .emotion-pill--single {
	flex-shrink: 0;
	max-width: 48%;
	justify-content: flex-end;
}
.record-time {
	color: #64748b;
	font-size: 12px;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}
.record-line {
	display: flex;
	justify-content: space-between;
	gap: 8px;
	margin-top: 7px;
	color: #475569;
	font-size: 13px;
}
.record-line strong {
	color: #1f2937;
	font-weight: 700;
}
.emotion-pill {
	display: inline-flex;
	align-items: center;
	padding: 2px 8px;
	border-radius: 999px;
	font-size: 12px;
	font-weight: 700;
	border: 1px solid transparent;
}
.emotion-happy {
	color: #8a5a00;
	background: rgba(250, 204, 21, 0.18);
	border-color: rgba(250, 204, 21, 0.3);
}
.emotion-neutral {
	color: #475569;
	background: rgba(148, 163, 184, 0.18);
	border-color: rgba(148, 163, 184, 0.3);
}
.emotion-sad {
	color: #1d4ed8;
	background: rgba(96, 165, 250, 0.16);
	border-color: rgba(96, 165, 250, 0.28);
}
.emotion-angry,
.emotion-fear {
	color: #9f1239;
	background: rgba(248, 113, 113, 0.16);
	border-color: rgba(248, 113, 113, 0.28);
}
.result-pagination {
	padding: 12px;
	background: #fffcf5;
	display: flex;
	justify-content: flex-end;
}
.query-btn-soft {
	background: linear-gradient(180deg, #6f95ea, #5f86df);
	border: 1px solid #5f86df;
	color: #f7fbff;
	box-shadow: 0 3px 10px rgba(95, 134, 223, 0.24);
}
.reset-btn-soft {
	border-color: #cfdaef;
	color: #4a6282;
	background: #f5f9ff;
}
@media (max-width: 1100px) {
	.emotion-cards-row .records {
		grid-template-columns: repeat(3, minmax(140px, 1fr));
	}
}
@media (max-width: 760px) {
	.detail-title {
		align-items: flex-start;
		flex-direction: column;
	}
	.emotion-cards-row .records {
		grid-template-columns: 1fr;
	}
	.query-actions-row {
		margin-left: 0;
		width: 100%;
	}
}
</style>
