<template>
	<div class="layout-padding">
		<div class="layout-padding-auto layout-padding-view">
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
							<el-option label="正常" value="正常" />
							<el-option label="预警" value="预警" />
							<el-option label="异常" value="异常" />
							<el-option label="无" value="无" />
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
					<span>正常 <strong>{{ statusCount.normal }}</strong></span>
					<span>预警 <strong>{{ statusCount.warning }}</strong></span>
					<span>异常 <strong>{{ statusCount.abnormal }}</strong></span>
					<span>无记录 <strong>{{ statusCount.none }}</strong></span>
					<el-button plain icon="Search" @click="showSearch = !showSearch">{{ showSearch ? '收起筛选' : '展开筛选' }}</el-button>
				</div>
			</div>

			<div class="result-block">
				<table class="student-table" aria-label="学生情绪管理列表">
					<thead>
						<tr>
							<th class="select-cell"><input class="row-check" type="checkbox" aria-label="全选" /></th>
							<th class="index-cell">#</th>
							<th>登录账号</th>
							<th>学号</th>
							<th>真实姓名</th>
							<th>性别</th>
							<th>预警理由</th>
							<th>组织归属</th>
							<th>情绪状态</th>
							<th>最近识别时间</th>
							<th>情绪记录查看</th>
						</tr>
					</thead>
					<tbody>
						<template v-for="(student, index) in pagedStudents" :key="student.userId || student.studentCode || index">
							<tr class="user-row">
								<td class="select-cell"><input class="row-check" type="checkbox" :aria-label="`选择${student.realName}`" /></td>
								<td class="index-cell">{{ (pagination.current - 1) * pagination.size + index + 1 }}</td>
								<td :title="student.loginAccount">{{ student.loginAccount }}</td>
								<td :title="student.studentCode">{{ student.studentCode }}</td>
								<td :title="student.realName">{{ student.realName }}</td>
								<td><span :class="['gender-tag', student.gender === '男' ? 'gender-male' : 'gender-female']">{{ student.gender || '无' }}</span></td>
								<td :title="student.warningReason">{{ student.warningReason }}</td>
								<td :title="student.org">{{ student.org }}</td>
								<td><span :class="['status-tag', statusClass(student.emotionStatus)]">{{ student.emotionStatus }}</span></td>
								<td :title="student.lastTime">{{ student.lastTime }}</td>
								<td>
									<button type="button" :class="['view-link', expandedKey === rowKey(student) ? 'expanded' : '']" @click="toggleExpand(student)">
										情绪记录查看
									</button>
								</td>
							</tr>
							<tr v-if="expandedKey === rowKey(student)" class="detail-row">
								<td class="detail-cell" colspan="11">
									<div class="detail-panel">
										<div class="detail-title">
											<div class="detail-title-text">
												<strong>{{ student.realName }}的近期情绪识别记录</strong>
												<span>展示 AI 识别情况与用户自评结果</span>
											</div>
											<div class="record-window-tools">
												<button class="record-nav" type="button" :disabled="recordStart(student) <= 0" @click="moveRecordWindow(student, -1)">‹</button>
												<span class="record-window-count">{{ recordWindowText(student) }}</span>
												<button class="record-nav" type="button" :disabled="recordStart(student) + 6 >= normalizedRecords(student).length" @click="moveRecordWindow(student, 1)">›</button>
											</div>
										</div>
										<div class="records">
											<div v-for="(record, i) in visibleRecords(student)" :key="`${record.time}-${i}`" class="record-card">
												<div class="record-time">{{ record.time }}</div>
												<div class="record-line"><span>AI识别</span><span :class="['emotion-pill', emotionClass(record.ai)]">{{ record.ai }}</span></div>
												<div class="record-line"><span>识别分数</span><strong>{{ record.score }}</strong></div>
												<div class="record-line"><span>用户自评</span><strong>{{ record.self || '无' }}</strong></div>
											</div>
										</div>
									</div>
								</td>
							</tr>
						</template>
					</tbody>
				</table>
				<el-empty v-if="!pagedStudents.length" description="暂无匹配数据" />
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
import { computed, onMounted, reactive, ref } from 'vue';
import { customUserPage } from '/@/api/admin/customUser';
import { emotionRecordPage } from '/@/api/admin/emotionRecord';
import { schoolOrgTree } from '/@/api/admin/schoolOrgManage';

type EmotionRecord = {
	time: string;
	ai: string;
	score: number | string;
	self: string;
	rawType?: string;
};

type StudentRow = {
	userId?: string | number;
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
	lastTime: string;
	records: EmotionRecord[];
};

type OrgOption = {
	value: number;
	label: string;
};

const queryRef = ref<FormInstance>();
const showSearch = ref(true);
const loading = ref(false);
const expandedKey = ref('');
const recordWindowStarts = reactive<Record<string, number>>({});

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

const emotionLabelMap: Record<string, string> = {
	angry: '愤怒',
	disgust: '厌恶',
	fear: '恐惧',
	happy: '开心',
	neutral: '平静',
	sad: '难过',
	surprise: '惊喜',
};

const negativeEmotionSet = new Set(['angry', 'disgust', 'fear', 'sad']);

const sampleStudents: StudentRow[] = [
	{
		loginAccount: '17034642999',
		studentCode: '2024010101',
		realName: '张明',
		gender: '男',
		phone: '17034642999',
		warningReason: '近期未发现预警',
		org: '信息工程学院 / 软件工程 / 2401班',
		studentCollegeId: 1001,
		studentMajorId: 2001,
		studentClassId: 3001,
		emotionStatus: '正常',
		lastTime: '2026-05-04 09:18',
		records: [
			{ time: '2026-05-04 09:18', ai: '平静', score: 86, self: '正常', rawType: 'neutral' },
			{ time: '2026-05-03 18:22', ai: '开心', score: 91, self: '轻松', rawType: 'happy' },
			{ time: '2026-05-02 08:47', ai: '平静', score: 83, self: '无', rawType: 'neutral' },
			{ time: '2026-05-01 20:04', ai: '平静', score: 80, self: '正常', rawType: 'neutral' },
			{ time: '2026-04-30 09:12', ai: '开心', score: 88, self: '良好', rawType: 'happy' },
			{ time: '2026-04-29 17:36', ai: '平静', score: 79, self: '无', rawType: 'neutral' },
			{ time: '2026-04-28 20:10', ai: '平静', score: 84, self: '正常', rawType: 'neutral' },
		],
	},
	{
		loginAccount: '17034642008',
		studentCode: '2024010108',
		realName: '李欣',
		gender: '女',
		phone: '17034642008',
		warningReason: '最近一次 AI 识别为难过，分数 77',
		org: '信息工程学院 / 软件工程 / 2401班',
		studentCollegeId: 1001,
		studentMajorId: 2001,
		studentClassId: 3001,
		emotionStatus: '预警',
		lastTime: '2026-05-04 08:55',
		records: [
			{ time: '2026-05-04 08:55', ai: '难过', score: 77, self: '压力较大', rawType: 'sad' },
			{ time: '2026-05-03 19:10', ai: '平静', score: 68, self: '无', rawType: 'neutral' },
			{ time: '2026-05-02 21:31', ai: '难过', score: 72, self: '疲惫', rawType: 'sad' },
			{ time: '2026-05-01 17:06', ai: '平静', score: 79, self: '正常', rawType: 'neutral' },
			{ time: '2026-04-30 12:18', ai: '开心', score: 85, self: '还好', rawType: 'happy' },
			{ time: '2026-04-29 08:20', ai: '平静', score: 75, self: '无', rawType: 'neutral' },
		],
	},
	{
		loginAccount: '17034643112',
		studentCode: '2024020312',
		realName: '王一凡',
		gender: '男',
		phone: '17034643112',
		warningReason: '连续出现预警情绪，最近一次为愤怒',
		org: '心理学院 / 应用心理 / 2403班',
		studentCollegeId: 1002,
		studentMajorId: 2002,
		studentClassId: 3002,
		emotionStatus: '异常',
		lastTime: '2026-05-04 10:12',
		records: [
			{ time: '2026-05-04 10:12', ai: '愤怒', score: 82, self: '烦躁', rawType: 'angry' },
			{ time: '2026-05-03 16:48', ai: '难过', score: 79, self: '低落', rawType: 'sad' },
			{ time: '2026-05-02 22:19', ai: '难过', score: 81, self: '无', rawType: 'sad' },
			{ time: '2026-05-01 20:44', ai: '愤怒', score: 76, self: '压力大', rawType: 'angry' },
			{ time: '2026-04-30 18:04', ai: '恐惧', score: 70, self: '紧张', rawType: 'fear' },
			{ time: '2026-04-29 21:30', ai: '难过', score: 73, self: '疲惫', rawType: 'sad' },
			{ time: '2026-04-28 19:24', ai: '平静', score: 65, self: '无', rawType: 'neutral' },
		],
	},
	{
		loginAccount: '17034643005',
		studentCode: '2024030205',
		realName: '陈雨',
		gender: '女',
		phone: '17034643005',
		warningReason: '暂无情绪识别记录',
		org: '外国语学院 / 英语 / 2402班',
		studentCollegeId: 1003,
		studentMajorId: 2003,
		studentClassId: 3003,
		emotionStatus: '无',
		lastTime: '无',
		records: [],
	},
	{
		loginAccount: '17034642116',
		studentCode: '2024010216',
		realName: '赵然',
		gender: '男',
		phone: '17034642116',
		warningReason: '近期未发现预警',
		org: '信息工程学院 / 数据科学 / 2402班',
		studentCollegeId: 1001,
		studentMajorId: 2004,
		studentClassId: 3004,
		emotionStatus: '正常',
		lastTime: '2026-05-04 07:52',
		records: [
			{ time: '2026-05-04 07:52', ai: '开心', score: 88, self: '良好', rawType: 'happy' },
			{ time: '2026-05-03 13:20', ai: '平静', score: 84, self: '无', rawType: 'neutral' },
			{ time: '2026-05-02 18:58', ai: '平静', score: 81, self: '正常', rawType: 'neutral' },
			{ time: '2026-05-01 11:40', ai: '开心', score: 90, self: '开心', rawType: 'happy' },
			{ time: '2026-04-30 22:06', ai: '平静', score: 77, self: '无', rawType: 'neutral' },
			{ time: '2026-04-29 09:16', ai: '平静', score: 82, self: '正常', rawType: 'neutral' },
		],
	},
];

const filteredStudents = computed(() => {
	return students.value.filter((student) => {
		const accountOrPhone = queryForm.accountOrPhone.trim();
		const matchAccountOrPhone = !accountOrPhone || student.loginAccount.includes(accountOrPhone);
		return (
			matchAccountOrPhone &&
			(!queryForm.studentCode || student.studentCode.includes(queryForm.studentCode.trim())) &&
			(!queryForm.realName || student.realName.includes(queryForm.realName.trim())) &&
			(!queryForm.gender || student.gender === queryForm.gender) &&
			(!queryForm.studentCollegeId || String(student.studentCollegeId ?? '') === String(queryForm.studentCollegeId)) &&
			(!queryForm.studentMajorId || String(student.studentMajorId ?? '') === String(queryForm.studentMajorId)) &&
			(!queryForm.studentClassId || String(student.studentClassId ?? '') === String(queryForm.studentClassId)) &&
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
			if (student.emotionStatus === '正常') acc.normal += 1;
			if (student.emotionStatus === '预警') acc.warning += 1;
			if (student.emotionStatus === '异常') acc.abnormal += 1;
			if (student.emotionStatus === '无') acc.none += 1;
			return acc;
		},
		{ normal: 0, warning: 0, abnormal: 0, none: 0 }
	);
});

const rowKey = (student: StudentRow) => String(student.userId ?? student.studentCode ?? student.phone ?? student.loginAccount);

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

const seedSampleOrgOptions = () => {
	pushUniqueOption(treeIndex.colleges, { value: 1001, label: '信息工程学院' });
	pushUniqueOption(treeIndex.colleges, { value: 1002, label: '心理学院' });
	pushUniqueOption(treeIndex.colleges, { value: 1003, label: '外国语学院' });
	treeIndex.majorsByCollege['1001'] = [
		{ value: 2001, label: '软件工程' },
		{ value: 2004, label: '数据科学' },
	];
	treeIndex.majorsByCollege['1002'] = [{ value: 2002, label: '应用心理' }];
	treeIndex.majorsByCollege['1003'] = [{ value: 2003, label: '英语' }];
	treeIndex.classesByMajor['2001'] = [{ value: 3001, label: '2401班' }];
	treeIndex.classesByMajor['2002'] = [{ value: 3002, label: '2403班' }];
	treeIndex.classesByMajor['2003'] = [{ value: 3003, label: '2402班' }];
	treeIndex.classesByMajor['2004'] = [{ value: 3004, label: '2402班' }];
	treeIndex.colleges.forEach((item) => (orgMaps.college[String(item.value)] = item.label));
	Object.values(treeIndex.majorsByCollege).flat().forEach((item) => (orgMaps.major[String(item.value)] = item.label));
	Object.values(treeIndex.classesByMajor).flat().forEach((item) => (orgMaps.clazz[String(item.value)] = item.label));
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
		if (!treeIndex.colleges.length) seedSampleOrgOptions();
	} catch {
		seedSampleOrgOptions();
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

const emotionClass = (ai: string) => {
	const normalized = String(ai || '').toLowerCase();
	if (normalized.includes('开心') || normalized.includes('happy')) return 'emotion-happy';
	if (normalized.includes('难过') || normalized.includes('sad')) return 'emotion-sad';
	if (normalized.includes('愤怒') || normalized.includes('angry')) return 'emotion-angry';
	if (normalized.includes('恐惧') || normalized.includes('fear')) return 'emotion-fear';
	return 'emotion-neutral';
};

const recordStart = (student: StudentRow) => recordWindowStarts[rowKey(student)] ?? 0;

const normalizedRecords = (student: StudentRow) => {
	return student.records.length
		? student.records
		: [{ time: '暂无近期情绪识别记录', ai: '无', score: '无', self: '无', rawType: '' }];
};

const visibleRecords = (student: StudentRow) => {
	const records = normalizedRecords(student);
	return records.slice(recordStart(student), recordStart(student) + 6);
};

const recordWindowText = (student: StudentRow) => {
	const total = normalizedRecords(student).length;
	const start = recordStart(student) + 1;
	const end = Math.min(recordStart(student) + 6, total);
	return `${start}-${end} / ${total}`;
};

const moveRecordWindow = (student: StudentRow, delta: number) => {
	const key = rowKey(student);
	const max = Math.max(0, normalizedRecords(student).length - 6);
	const next = Math.min(max, Math.max(0, recordStart(student) + delta));
	recordWindowStarts[key] = next;
};

const toggleExpand = (student: StudentRow) => {
	const key = rowKey(student);
	expandedKey.value = expandedKey.value === key ? '' : key;
	if (expandedKey.value) recordWindowStarts[key] = recordWindowStarts[key] ?? 0;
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

const normalizeEmotionRecord = (record: any): EmotionRecord => {
	const rawType = String(record.aiEmotionType ?? record.emotionType ?? record.aiEmotion ?? '').toLowerCase();
	return {
		time: String(record.judgeTime ?? record.createTime ?? record.assessTime ?? '无'),
		ai: emotionLabelMap[rawType] ?? String(record.aiEmotionLabel ?? record.aiEmotionType ?? '无'),
		score: record.aiEmotionScore ?? record.score ?? '无',
		self: String(record.selfEmotionType ?? record.selfAssessment ?? record.selfEmotion ?? record.userSelfResult ?? '无'),
		rawType,
	};
};

const formatOrgName = (row: any, studentCollegeId?: number, studentMajorId?: number, studentClassId?: number) => {
	const fromRow = row.orgAffiliation ?? row.orgName ?? row.deptName;
	if (fromRow) return String(fromRow);
	const parts = [
		studentCollegeId !== undefined ? orgMaps.college[String(studentCollegeId)] ?? row.collegeName : row.collegeName,
		studentMajorId !== undefined ? orgMaps.major[String(studentMajorId)] ?? row.majorName : row.majorName,
		studentClassId !== undefined ? orgMaps.clazz[String(studentClassId)] ?? row.className : row.className,
	].filter(Boolean);
	return parts.length ? parts.join(' / ') : '组织未配置';
};

const normalizeStudent = (row: any, allRecords: any[]): StudentRow => {
	const userId = row.userId ?? row.id;
	const phone = String(row.phone ?? row.mobile ?? row.loginAccount ?? row.username ?? '');
	const studentCode = String(row.studentCode ?? row.workCode ?? '');
	const studentCollegeId = toId(row.studentCollegeId, row.collegeId, row.student?.collegeId);
	const studentMajorId = toId(row.studentMajorId, row.majorId, row.student?.majorId);
	const studentClassId = toId(row.studentClassId, row.classId, row.student?.classId);
	const records = allRecords
		.filter((item) => {
			const r = item?.record ?? item;
			return (
				String(item.userId ?? r.userId ?? '') === String(userId ?? '') ||
				(phone && String(item.phone ?? r.phone ?? '') === phone) ||
				(studentCode && String(item.studentCode ?? item.workCode ?? '') === studentCode)
			);
		})
		.map((item) => normalizeEmotionRecord(item?.record ?? item))
		.sort((a, b) => String(b.time).localeCompare(String(a.time)));
	const emotionStatus = getEmotionStatus(records);
	return {
		userId,
		loginAccount: phone,
		studentCode,
		realName: String(row.realName ?? row.name ?? row.nickname ?? ''),
		gender: String(row.genderLabel ?? row.genderName ?? (String(row.gender) === '1' ? '男' : String(row.gender) === '2' ? '女' : row.gender ?? '')),
		phone,
		warningReason: getWarningReason(records, emotionStatus),
		org: formatOrgName(row, studentCollegeId, studentMajorId, studentClassId),
		studentCollegeId,
		studentMajorId,
		studentClassId,
		emotionStatus,
		lastTime: records[0]?.time ?? '无',
		records,
	};
};

async function loadStudents() {
	loading.value = true;
	try {
		await ensureOrgTreeLoaded();
		const [userRes, recordRes] = await Promise.all([
			customUserPage({ userType: 'student', current: 1, size: 200 }),
			emotionRecordPage({ current: 1, size: 500 }),
		]);
		const userRows = Array.isArray(userRes?.data?.records) ? userRes.data.records : [];
		const recordRows = Array.isArray(recordRes?.data?.records) ? recordRes.data.records : [];
		students.value = userRows.length ? userRows.map((row: any) => normalizeStudent(row, recordRows)) : sampleStudents;
	} catch {
		students.value = sampleStudents;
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
	min-width: 1120px;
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
	width: 150px;
}
.student-table th:nth-child(4),
.student-table td:nth-child(4) {
	width: 130px;
}
.student-table th:nth-child(5),
.student-table td:nth-child(5) {
	width: 120px;
}
.student-table th:nth-child(6),
.student-table td:nth-child(6) {
	width: 88px;
}
.student-table th:nth-child(7),
.student-table td:nth-child(7) {
	width: 220px;
}
.student-table th:nth-child(9),
.student-table td:nth-child(9) {
	width: 110px;
}
.student-table th:nth-child(10),
.student-table td:nth-child(10) {
	width: 150px;
}
.student-table th:nth-child(11),
.student-table td:nth-child(11) {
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
tbody tr.user-row:nth-child(4n + 1) td {
	background: #fffdf8;
}
tbody tr.user-row:hover td {
	background: #dbeafe;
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
	color: #c47a19;
	background: rgba(245, 158, 11, 0.16);
	border-color: rgba(245, 158, 11, 0.26);
}
.status-abnormal {
	color: #c2415b;
	background: rgba(244, 63, 94, 0.13);
	border-color: rgba(244, 63, 94, 0.24);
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
.detail-cell {
	padding: 0 !important;
	background: #f8fbff !important;
}
.detail-panel {
	padding: 14px;
	border-top: 1px solid #dbe7fb;
	background: linear-gradient(180deg, #f8fbff 0%, #fffdf8 100%);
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
.detail-title span,
.record-window-count {
	color: #64748b;
	font-size: 12px;
	font-weight: 400;
}
.record-window-tools {
	display: inline-flex;
	align-items: center;
	gap: 8px;
	flex: 0 0 auto;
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
.records {
	display: grid;
	grid-template-columns: repeat(6, minmax(132px, 1fr));
	gap: 10px;
}
.record-card {
	border: 1px solid #e5edf8;
	border-radius: 8px;
	background: #fff;
	padding: 10px;
	min-width: 0;
}
.record-time {
	margin-bottom: 8px;
	color: #64748b;
	font-size: 12px;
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
	.records {
		grid-template-columns: repeat(3, minmax(150px, 1fr));
	}
}
@media (max-width: 760px) {
	.detail-title {
		align-items: flex-start;
		flex-direction: column;
	}
	.records {
		grid-template-columns: 1fr;
	}
	.query-actions-row {
		margin-left: 0;
		width: 100%;
	}
}
</style>
