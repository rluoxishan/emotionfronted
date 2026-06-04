<template>
	<div class="school-org-dialog">
		<el-dialog v-model="visible" :title="dialogTitle" width="620px" :close-on-click-modal="false" draggable>
			<div v-if="showDetailHint" class="mb12 text-warning text-sm">{{ $t('schoolOrg.noGetDetailHint') }}</div>
			<el-form ref="formRef" :model="form" :rules="activeRules" label-width="110px" v-loading="loading">
				<!-- 学院 -->
				<template v-if="entity === 'college'">
					<el-form-item :label="$t('schoolOrg.collegeName')" prop="collegeName">
						<el-input v-model="form.collegeName" clearable />
					</el-form-item>
					<el-form-item :label="$t('schoolOrg.collegeCode')" prop="collegeCode">
						<el-input v-model="form.collegeCode" clearable />
					</el-form-item>
					<el-form-item :label="$t('schoolOrg.description')">
						<el-input v-model="form.description" type="textarea" :rows="2" clearable />
					</el-form-item>
					<el-form-item :label="$t('schoolOrg.status')" prop="status">
						<el-select v-model="form.status" class="w100">
							<el-option :label="$t('schoolOrg.statusOk')" :value="1" />
							<el-option v-if="mode === 'edit'" :label="$t('schoolOrg.statusDel')" :value="2" />
						</el-select>
					</el-form-item>
				</template>

				<!-- 专业 -->
				<template v-else-if="entity === 'major'">
					<el-form-item :label="$t('schoolOrg.parentCollege')">
						<el-input :model-value="parentCollegeName" disabled class="w100" />
					</el-form-item>
					<el-form-item :label="$t('schoolOrg.majorName')" prop="majorName">
						<el-input v-model="form.majorName" clearable />
					</el-form-item>
					<el-form-item :label="$t('schoolOrg.majorCode')" prop="majorCode">
						<el-input v-model="form.majorCode" clearable />
					</el-form-item>
					<el-form-item :label="$t('schoolOrg.description')">
						<el-input v-model="form.description" type="textarea" :rows="2" clearable />
					</el-form-item>
					<el-form-item :label="$t('schoolOrg.status')" prop="status">
						<el-select v-model="form.status" class="w100">
							<el-option :label="$t('schoolOrg.statusOk')" :value="1" />
							<el-option v-if="mode === 'edit'" :label="$t('schoolOrg.statusDel')" :value="2" />
						</el-select>
					</el-form-item>
				</template>

				<!-- 年级 -->
				<template v-else-if="entity === 'grade'">
					<el-form-item :label="$t('schoolOrg.gradeName')" prop="gradeName">
						<el-input v-model="form.gradeName" clearable />
					</el-form-item>
					<el-form-item :label="$t('schoolOrg.gradeCode')" prop="gradeCode">
						<el-input v-model="form.gradeCode" clearable />
					</el-form-item>
					<el-form-item :label="$t('schoolOrg.status')" prop="status">
						<el-select v-model="form.status" class="w100">
							<el-option :label="$t('schoolOrg.statusOk')" :value="1" />
							<el-option v-if="mode === 'edit'" :label="$t('schoolOrg.statusDel')" :value="2" />
						</el-select>
					</el-form-item>
				</template>

				<!-- 班级 -->
				<template v-else-if="entity === 'class'">
					<el-form-item :label="$t('schoolOrg.majorId')" prop="majorId">
						<el-select v-model="form.majorId" class="w100" filterable :disabled="lockMajor">
							<el-option v-for="o in majorSelectOptions" :key="o.value" :label="o.label" :value="o.value" />
						</el-select>
					</el-form-item>
					<el-form-item :label="$t('schoolOrg.gradeId')" prop="gradeId">
						<el-select v-model="form.gradeId" class="w100" filterable :disabled="lockGrade">
							<el-option v-for="o in gradeSelectOptions" :key="o.value" :label="o.label" :value="o.value" />
						</el-select>
					</el-form-item>
					<el-form-item :label="$t('schoolOrg.className')" prop="className">
						<el-input v-model="form.className" clearable />
					</el-form-item>
					<el-form-item :label="$t('schoolOrg.classCode')" prop="classCode">
						<el-input v-model="form.classCode" clearable />
					</el-form-item>
					<el-form-item :label="$t('schoolOrg.teacherId')">
						<el-select
							v-model="form.teacherId"
							class="w100"
							filterable
							remote
							clearable
							:loading="teacherLoading"
							:remote-method="remoteTeacher"
							:placeholder="$t('schoolOrg.teacherOptionalPlaceholder')"
							@visible-change="(v: boolean) => v && remoteTeacher('')"
							@change="onClassTeacherSelectChange"
						>
							<el-option v-for="o in teacherOptions" :key="o.value" :label="o.label" :value="o.value" />
						</el-select>
						<div class="text-secondary text-sm mt4">{{ $t('schoolOrg.teacherOptionalHint') }}</div>
					</el-form-item>
					<el-form-item :label="$t('schoolOrg.status')" prop="status">
						<el-select v-model="form.status" class="w100">
							<el-option :label="$t('schoolOrg.statusOk')" :value="1" />
							<el-option v-if="mode === 'edit'" :label="$t('schoolOrg.statusDel')" :value="2" />
						</el-select>
					</el-form-item>
				</template>
			</el-form>
			<template #footer>
				<el-button @click="visible = false">{{ $t('common.cancelButtonText') }}</el-button>
				<el-button type="primary" :disabled="loading" @click="onSubmit">{{ $t('common.confirmButtonText') }}</el-button>
			</template>
		</el-dialog>
	</div>
</template>

<script lang="ts" setup name="schoolOrgForm">
import { useI18n } from 'vue-i18n';
import { useMessage } from '/@/hooks/message';
import { rule } from '/@/utils/validate';
import type { FormRules } from 'element-plus';
import {
	addClass,
	addCollege,
	addGrade,
	addMajor,
	getSchoolClass,
	schoolOrgGradeList,
	schoolOrgTree,
	updateClass,
	updateCollege,
	updateGrade,
	updateMajor,
} from '/@/api/admin/schoolOrgManage';
import { customUserPage, getCustomUserDetails, getCustomUserProfile } from '/@/api/admin/customUser';

type OrgEntity = 'college' | 'major' | 'grade' | 'class';

const emit = defineEmits(['refresh']);
const { t } = useI18n();

const formRef = ref();
const visible = ref(false);
const loading = ref(false);
const mode = ref<'add' | 'edit'>('add');
const entity = ref<OrgEntity>('college');
const treeRow = ref<any>(null);
const treeData = ref<any[]>([]);
const showDetailHint = ref(false);

const lockMajor = ref(false);
const lockGrade = ref(false);
/** 无整棵树时，展示上级学院名称（新增专业） */
const contextParentLabel = ref('');
const teacherOptions = ref<{ label: string; value: number; isTeacherInfoId?: boolean }[]>([]);
/** 班主任下拉若选的是教师用户列表，值为 userId；保存前需解析为 teacher_info.id */
const classTeacherIdFromUserPick = ref(false);
const teacherLoading = ref(false);
const majorOptsBoost = ref<{ label: string; value: number }[]>([]);
const gradeOptsBoost = ref<{ label: string; value: number }[]>([]);

const nodeMap = computed(() => {
	const m: Record<string, any> = {};
	const walk = (nodes: any[]) => {
		for (const n of nodes || []) {
			m[n.id] = n;
			if (n.children?.length) walk(n.children);
		}
	};
	walk(treeData.value);
	return m;
});

const parentCollegeName = computed(() => {
	if (entity.value !== 'major') return '';
	if (contextParentLabel.value) return contextParentLabel.value;
	const cid = form.collegeId;
	const p = Object.values(nodeMap.value).find((n: any) => n.type === 'college' && Number(n.refId ?? n.id) === Number(cid));
	return p?.name ?? (cid != null && cid !== undefined ? String(cid) : '—');
});

/** 学院下的专业：仅展示专业名称（不把学院与专业拼成一条） */
const majorSelectOptions = computed(() => {
	const out: { label: string; value: number }[] = [];
	const seenMid = new Set<number>();
	const dfs = (nodes: any[]) => {
		for (const n of nodes || []) {
			if (n.type === 'major') {
				const mid = Number(n.refId ?? n.id);
				if (!Number.isFinite(mid) || seenMid.has(mid)) continue;
				seenMid.add(mid);
				const lab = String(n.name || '').trim();
				out.push({ label: lab || String(mid), value: mid });
			}
			if (n.children?.length) dfs(n.children);
		}
	};
	dfs(treeData.value);
	const seen = new Set(out.map((o) => o.value));
	for (const o of majorOptsBoost.value) {
		if (!seen.has(o.value)) out.push(o);
	}
	return out;
});

const gradeOptionsExtra = ref<{ label: string; value: number }[]>([]);

async function loadGradesWhenNoTree() {
	if (treeData.value?.length) {
		gradeOptionsExtra.value = [];
		return;
	}
	try {
		const res = await schoolOrgGradeList();
		const rows = Array.isArray(res?.data) ? res.data : [];
		gradeOptionsExtra.value = rows.map((r: any) => ({
			value: Number(r.id ?? r.gradeId),
			label: String(r.gradeName ?? r.name ?? r.id ?? ''),
		}));
	} catch {
		gradeOptionsExtra.value = [];
	}
}

function collectAllGradeOptionsFromTree(nodes: any[]): { label: string; value: number }[] {
	const out: { label: string; value: number }[] = [];
	const seen = new Set<number>();
	const dfs = (arr: any[]) => {
		for (const n of arr || []) {
			if (n.type === 'grade') {
				const gid = Number(n.refId ?? n.id);
				if (!Number.isFinite(gid) || seen.has(gid)) continue;
				seen.add(gid);
				const lab = String(n.name || '').trim();
				out.push({ label: lab || String(gid), value: gid });
			}
			if (n.children?.length) dfs(n.children);
		}
	};
	dfs(nodes);
	return out;
}

/** 仅收集某专业下的年级（班级：专业已定时，年级只罗列该专业下的节点） */
function collectGradesUnderMajorTree(nodes: any[], targetMajorId: number): { label: string; value: number }[] {
	const out: { label: string; value: number }[] = [];
	const seen = new Set<number>();
	const walk = (arr: any[], underTargetMajor: boolean) => {
		for (const n of arr || []) {
			if (n.type === 'major') {
				const mid = Number(n.refId ?? n.id);
				const under = underTargetMajor || Number(mid) === Number(targetMajorId);
				walk(n.children || [], under);
			} else if (n.type === 'grade' && underTargetMajor) {
				const gid = Number(n.refId ?? n.id);
				if (Number.isFinite(gid) && !seen.has(gid)) {
					seen.add(gid);
					const lab = String(n.name || '').trim();
					out.push({ label: lab || String(gid), value: gid });
				}
				walk(n.children || [], underTargetMajor);
			} else if (n.type === 'college') {
				walk(n.children || [], false);
			} else if (n.children?.length) {
				walk(n.children || [], underTargetMajor);
			}
		}
	};
	walk(nodes, false);
	return out;
}

function labelForMajorId(mid: number | undefined): string | undefined {
	if (mid == null || !Number.isFinite(Number(mid))) return undefined;
	for (const n of Object.values(nodeMap.value) as any[]) {
		if (n?.type === 'major' && Number(n.refId ?? n.id) === Number(mid)) {
			const lab = String(n.name || '').trim();
			return lab || undefined;
		}
	}
	return undefined;
}

function labelForGradeId(gid: number | undefined): string | undefined {
	if (gid == null || !Number.isFinite(Number(gid))) return undefined;
	for (const n of Object.values(nodeMap.value) as any[]) {
		if (n?.type === 'grade' && Number(n.refId ?? n.id) === Number(gid)) {
			const lab = String(n.name || '').trim();
			return lab || undefined;
		}
	}
	return undefined;
}

/** 年级下拉：只展示年级名称；班级且已选专业时仅列出该专业下的年级 */
const gradeSelectOptions = computed(() => {
	let base: { label: string; value: number }[];
	if (!treeData.value?.length) {
		base = [...gradeOptionsExtra.value];
	} else if (entity.value === 'class' && form.majorId != null && Number.isFinite(Number(form.majorId))) {
		base = collectGradesUnderMajorTree(treeData.value, Number(form.majorId));
		if (!base.length) {
			base = collectAllGradeOptionsFromTree(treeData.value);
		}
	} else {
		base = collectAllGradeOptionsFromTree(treeData.value);
	}
	const seen = new Set(base.map((o) => o.value));
	for (const o of gradeOptsBoost.value) {
		if (!seen.has(o.value)) base.push(o);
	}
	return base;
});

const emptyForm = () => ({
	id: undefined as number | undefined,
	collegeName: '',
	collegeCode: '',
	description: '',
	status: 1,
	collegeId: undefined as number | undefined,
	majorName: '',
	majorCode: '',
	gradeName: '',
	gradeCode: '',
	className: '',
	classCode: '',
	majorId: undefined as number | undefined,
	gradeId: undefined as number | undefined,
	teacherId: undefined as number | undefined,
});

const form = reactive(emptyForm());

watch(
	() => form.majorId,
	() => {
		if (!visible.value || entity.value !== 'class') return;
		nextTick(() => {
			if (form.gradeId == null) return;
			if (!gradeSelectOptions.value.some((o) => o.value === form.gradeId)) {
				form.gradeId = undefined;
			}
		});
	},
);

const dialogTitle = computed(() => {
	const pre = mode.value === 'edit' ? t('common.editBtn') : t('common.addBtn');
	const map = {
		college: t('schoolOrg.typeCollege'),
		major: t('schoolOrg.typeMajor'),
		grade: t('schoolOrg.typeGrade'),
		class: t('schoolOrg.typeClass'),
	};
	return `${pre} ${map[entity.value]}`;
});

const activeRules = computed<FormRules>(() => {
	const commonLen = { validator: rule.overLength, trigger: 'blur' };
	if (entity.value === 'college') {
		return {
			collegeName: [{ required: true, message: t('schoolOrg.collegeName'), trigger: 'blur' }, commonLen],
			collegeCode: [commonLen],
			status: [{ required: true, message: t('schoolOrg.status'), trigger: 'change' }],
		};
	}
	if (entity.value === 'major') {
		return {
			majorName: [{ required: true, message: t('schoolOrg.majorName'), trigger: 'blur' }, commonLen],
			majorCode: [commonLen],
			collegeId: [{ required: true, message: t('schoolOrg.collegeId'), trigger: 'change' }],
			status: [{ required: true, message: t('schoolOrg.status'), trigger: 'change' }],
		};
	}
	if (entity.value === 'grade') {
		return {
			gradeName: [{ required: true, message: t('schoolOrg.gradeName'), trigger: 'blur' }, commonLen],
			gradeCode: [commonLen],
			status: [{ required: true, message: t('schoolOrg.status'), trigger: 'change' }],
		};
	}
	return {
		className: [{ required: true, message: t('schoolOrg.className'), trigger: 'blur' }, commonLen],
		classCode: [commonLen],
		majorId: [{ required: true, message: t('schoolOrg.majorId'), trigger: 'change' }],
		gradeId: [{ required: true, message: t('schoolOrg.gradeId'), trigger: 'change' }],
		status: [{ required: true, message: t('schoolOrg.status'), trigger: 'change' }],
	};
});

function resetFormState() {
	Object.assign(form, emptyForm());
	showDetailHint.value = false;
	lockMajor.value = false;
	lockGrade.value = false;
	contextParentLabel.value = '';
	gradeOptionsExtra.value = [];
	teacherOptions.value = [];
	classTeacherIdFromUserPick.value = false;
	majorOptsBoost.value = [];
	gradeOptsBoost.value = [];
}

async function ensureOrgTreeData() {
	if (treeData.value?.length) return;
	try {
		const res = await schoolOrgTree({});
		treeData.value = Array.isArray(res?.data) ? res.data : [];
	} catch {
		treeData.value = [];
	}
	await loadGradesWhenNoTree();
}

function pushTeacherOption(id: number, label: string, isTeacherInfoId = false) {
	if (!Number.isFinite(id) || id <= 0) return;
	if (!teacherOptions.value.some((o) => o.value === id)) {
		teacherOptions.value = [{ label, value: id, isTeacherInfoId }, ...teacherOptions.value];
	}
}

function pickTeacherInfoIdFromListRow(r: any): number | undefined {
	const v = r?.teacherInfoId ?? r?.teacher_info_id ?? r?.teacherRecordId;
	const n = Number(v);
	return Number.isFinite(n) && n > 0 ? n : undefined;
}

function onClassTeacherSelectChange(val: number | undefined) {
	if (val == null || val === undefined) {
		classTeacherIdFromUserPick.value = false;
		return;
	}
	const opt = teacherOptions.value.find((o) => o.value === val);
	classTeacherIdFromUserPick.value = !opt?.isTeacherInfoId;
}

async function resolveClassTeacherFkId(): Promise<number | null> {
	const v = form.teacherId;
	if (v == null || v === '' || !Number.isFinite(Number(v)) || Number(v) <= 0) return null;
	if (!classTeacherIdFromUserPick.value) return Number(v);
	try {
		const det: any = await getCustomUserDetails(v);
		const ti = det?.data?.teacherInfo ?? det?.data?.teacher_info;
		const id = Number(ti?.id ?? ti?.teacherInfoId ?? ti?.teacher_info_id);
		if (Number.isFinite(id) && id > 0) return id;
		useMessage().warning(t('schoolOrg.classTeacherNoTeacherInfo'));
		return null;
	} catch {
		useMessage().warning(t('schoolOrg.classTeacherResolveFail'));
		return null;
	}
}

function resolveMajorCollegeId(majorId: number | undefined): number | undefined {
	if (majorId == null || !Number.isFinite(Number(majorId))) return undefined;
	for (const n of Object.values(nodeMap.value) as any[]) {
		if (n?.type !== 'major' || Number(n.refId ?? n.id) !== Number(majorId)) continue;
		if (n.collegeId != null && n.collegeId !== '') return Number(n.collegeId);
		const p = nodeMap.value[n.parentId];
		if (p?.type === 'college') return Number(p.refId ?? p.id);
	}
	return undefined;
}

const remoteTeacher = async (query: string) => {
	teacherLoading.value = true;
	try {
		const params: Record<string, any> = {
			userType: 'teacher',
			current: 1,
			size: 30,
			realName: query || undefined,
		};
		if (entity.value === 'class') {
			const collegeId = resolveMajorCollegeId(form.majorId);
			if (collegeId != null && Number.isFinite(collegeId)) {
				params.teacherCollegeId = collegeId;
			}
		}
		const res: any = await customUserPage(params);
		const rows = Array.isArray(res?.data?.records) ? res.data.records : [];
		teacherOptions.value = rows.map((r: any) => {
			const tiId = pickTeacherInfoIdFromListRow(r);
			const uid = Number(r.userId ?? r.id);
			const name = String(r.realName ?? r.nickname ?? r.loginAccount ?? uid);
			const acc = r.loginAccount ? ` / ${r.loginAccount}` : '';
			const value = tiId != null ? tiId : uid;
			const isTeacherInfoId = tiId != null;
			return { value, label: `${name}${acc}`, isTeacherInfoId };
		}).filter((o: { value: number }) => Number.isFinite(o.value));
	} catch {
		teacherOptions.value = [];
	} finally {
		teacherLoading.value = false;
	}
}

function applyTreeFallback() {
	const row = treeRow.value;
	if (!row) return;
	const map = nodeMap.value;
	const rowId = row.refId ?? row.id;
	if (entity.value === 'college') {
		form.id = Number.isFinite(Number(rowId)) ? Number(rowId) : (rowId as number);
		form.collegeName = row.collegeName ?? row.name ?? '';
		form.collegeCode = row.collegeCode ?? row.code ?? '';
		form.description = row.description ?? '';
		form.status = row.status ?? 1;
	}
	if (entity.value === 'major') {
		form.id = Number.isFinite(Number(rowId)) ? Number(rowId) : (rowId as number);
		form.majorName = row.majorName ?? row.name ?? '';
		form.majorCode = row.majorCode ?? row.code ?? '';
		form.description = row.description ?? row.majorDescription ?? '';
		const p = map[row.parentId];
		const cid = row.collegeId ?? (p?.type === 'college' ? Number(p.refId ?? p.id) : undefined);
		form.collegeId = cid != null ? Number(cid) : undefined;
		form.status = row.status ?? 1;
	}
	if (entity.value === 'grade') {
		form.id = Number.isFinite(Number(rowId)) ? Number(rowId) : (rowId as number);
		form.gradeName = row.gradeName ?? row.name ?? '';
		form.gradeCode = row.gradeCode ?? row.code ?? '';
		form.status = row.status ?? 1;
	}
	if (entity.value === 'class') {
		form.id = Number.isFinite(Number(rowId)) ? Number(rowId) : (rowId as number);
		form.className = row.className ?? row.name ?? '';
		form.classCode = row.classCode ?? row.code ?? '';
		form.status = row.status ?? 1;
		form.majorId = row.majorId != null && row.majorId !== '' ? Number(row.majorId) : form.majorId;
		form.gradeId = row.gradeId != null && row.gradeId !== '' ? Number(row.gradeId) : form.gradeId;
		const rawTid = row.teacherId ?? row.teacher_id ?? row.teacherInfoId ?? row.teacher_info_id;
		const tid = rawTid != null && rawTid !== '' ? Number(rawTid) : NaN;
		form.teacherId = Number.isFinite(tid) && tid > 0 ? tid : undefined;
		classTeacherIdFromUserPick.value = false;
		const p = map[row.parentId];
		if (p?.type === 'grade') {
			if (form.gradeId == null || form.gradeId === undefined) form.gradeId = Number(p.refId ?? p.id);
			const m = map[p.parentId];
			if ((form.majorId == null || form.majorId === undefined) && m?.type === 'major') {
				form.majorId = Number(m.refId ?? m.id);
			}
		} else if (p?.type === 'major' && (form.majorId == null || form.majorId === undefined)) {
			form.majorId = Number(p.refId ?? p.id);
		}
	}
}

async function loadDetail() {
	if (mode.value !== 'edit' || !treeRow.value) return;
	showDetailHint.value = false;
	if (entity.value === 'class') {
		applyTreeFallback();
		const rid = form.id;
		if (!Number.isFinite(Number(rid)) || Number(rid) <= 0) return;
		try {
			const res: any = await getSchoolClass(Number(rid));
			const d = res?.data;
			if (!d || typeof d !== 'object') return;
			if (d.className != null || d.class_name != null) form.className = String(d.className ?? d.class_name ?? '');
			if (d.classCode != null || d.class_code != null) form.classCode = String(d.classCode ?? d.class_code ?? '');
			if (d.majorId != null || d.major_id != null) form.majorId = Number(d.majorId ?? d.major_id);
			if (d.gradeId != null || d.grade_id != null) form.gradeId = Number(d.gradeId ?? d.grade_id);
			const tRaw = d.teacherId ?? d.teacher_id;
			if (tRaw != null && tRaw !== '') {
				const nt = Number(tRaw);
				form.teacherId = Number.isFinite(nt) && nt > 0 ? nt : undefined;
			} else {
				form.teacherId = undefined;
			}
			if (d.status != null) form.status = Number(d.status);
			classTeacherIdFromUserPick.value = false;
			const hmName = d.headmasterName ?? d.headmaster_name;
			const hmAcc = d.headmasterLoginAccount ?? d.headmaster_login_account;
			if (form.teacherId != null && form.teacherId > 0 && hmName) {
				const label = hmAcc ? `${hmName} / ${hmAcc}` : String(hmName);
				pushTeacherOption(form.teacherId, label, true);
			}
		} catch {
			showDetailHint.value = true;
		}
		return;
	}
	applyTreeFallback();
}

const openDialog = (opts: {
	mode: 'add' | 'edit';
	entity: OrgEntity;
	row?: any;
	tree?: any[];
	/** 新增专业时所属学院 refId */
	collegeId?: number;
	/** 新增专业时上级学院名称（无树时） */
	contextLabel?: string;
	/** 新增班级预置 */
	majorId?: number;
	gradeId?: number;
}) => {
	visible.value = true;
	mode.value = opts.mode;
	entity.value = opts.entity;
	treeData.value = opts.tree ?? [];
	treeRow.value = opts.row ?? null;
	resetFormState();
	contextParentLabel.value = opts.contextLabel ?? '';
	nextTick(async () => {
		formRef.value?.clearValidate();
		await ensureOrgTreeData();
		if (opts.mode === 'add') {
			form.status = 1;
			if (opts.entity === 'class') {
				form.teacherId = undefined;
				await remoteTeacher('');
			}
			if (opts.entity === 'major' && opts.collegeId != null) {
				form.collegeId = Number(opts.collegeId);
			}
			if (opts.entity === 'class') {
				if (opts.majorId != null) {
					form.majorId = Number(opts.majorId);
					lockMajor.value = true;
				}
				if (opts.gradeId != null) {
					form.gradeId = Number(opts.gradeId);
					lockGrade.value = true;
				}
				await loadGradesWhenNoTree();
			}
		} else {
			await loadDetail();
			if (opts.entity === 'class') {
				await loadGradesWhenNoTree();
				await remoteTeacher('');
				if (form.teacherId != null && form.teacherId > 0) {
					const hmName = opts.row?.headmasterName ?? opts.row?.headmaster_name;
					const hmAcc = opts.row?.headmasterLoginAccount ?? opts.row?.headmaster_login_account;
					if (hmName) {
						const label = hmAcc ? `${hmName} / ${hmAcc}` : String(hmName);
						pushTeacherOption(form.teacherId, label, true);
					} else {
						const hmUid = Number(opts.row?.headmasterUserId ?? opts.row?.headmaster_user_id);
						if (Number.isFinite(hmUid) && hmUid > 0) {
							try {
								const pr = await getCustomUserProfile(hmUid);
								const b = pr?.data?.base ?? pr?.data;
								if (b) {
									const name = String(b.realName ?? b.nickname ?? b.loginAccount ?? hmUid);
									pushTeacherOption(form.teacherId, `${name}${b.loginAccount ? ` / ${b.loginAccount}` : ''}`, true);
								}
							} catch {
								pushTeacherOption(form.teacherId, String(form.teacherId), true);
							}
						}
					}
				}
				majorOptsBoost.value = [];
				gradeOptsBoost.value = [];
				if (form.majorId != null && !majorSelectOptions.value.some((o) => o.value === form.majorId)) {
					const row = treeRow.value;
					majorOptsBoost.value.push({
						label:
							(row?.majorName != null && String(row.majorName).trim() !== '' ? String(row.majorName) : null) ??
							labelForMajorId(form.majorId) ??
							`${t('schoolOrg.majorId')} #${form.majorId}`,
						value: form.majorId,
					});
				}
				if (form.gradeId != null && !gradeSelectOptions.value.some((o) => o.value === form.gradeId)) {
					const gl = gradeOptionsExtra.value.find((o) => o.value === form.gradeId);
					const row = treeRow.value;
					gradeOptsBoost.value.push({
						label:
							gl?.label ??
							(row?.gradeName != null && String(row.gradeName).trim() !== '' ? String(row.gradeName) : null) ??
							labelForGradeId(form.gradeId) ??
							`${t('schoolOrg.gradeId')} #${form.gradeId}`,
						value: form.gradeId,
					});
				}
			}
		}
	});
};

const onSubmit = async () => {
	const valid = await formRef.value?.validate().catch(() => false);
	if (!valid) return;
	loading.value = true;
	try {
		if (entity.value === 'college') {
			const body: Record<string, unknown> = {
				collegeName: form.collegeName,
				collegeCode: form.collegeCode || '',
				description: form.description || '',
				status: form.status,
			};
			if (mode.value === 'edit') body.id = form.id ?? treeRow.value?.refId ?? treeRow.value?.id;
			mode.value === 'add' ? await addCollege(body) : await updateCollege(body);
		} else if (entity.value === 'major') {
			const body: Record<string, unknown> = {
				collegeId: form.collegeId,
				majorName: form.majorName,
				majorCode: form.majorCode || '',
				description: form.description || '',
				status: form.status,
			};
			if (mode.value === 'edit') body.id = form.id ?? treeRow.value?.refId ?? treeRow.value?.id;
			mode.value === 'add' ? await addMajor(body) : await updateMajor(body);
		} else if (entity.value === 'grade') {
			const body: Record<string, unknown> = {
				gradeName: form.gradeName,
				gradeCode: form.gradeCode || '',
				status: form.status,
			};
			if (mode.value === 'edit') body.id = form.id ?? treeRow.value?.refId ?? treeRow.value?.id;
			mode.value === 'add' ? await addGrade(body) : await updateGrade(body);
		} else {
			const teacherId = await resolveClassTeacherFkId();
			const body: Record<string, unknown> = {
				className: form.className,
				majorId: form.majorId,
				gradeId: form.gradeId,
				teacherId,
				status: form.status,
			};
			// 避免“仅修改班级名称”时把 classCode 覆盖成空串触发唯一键冲突
			if (mode.value === 'add' || (form.classCode != null && String(form.classCode).trim() !== '')) {
				body.classCode = String(form.classCode || '').trim();
			}
			if (mode.value === 'edit') body.id = form.id ?? treeRow.value?.refId ?? treeRow.value?.id;
			mode.value === 'add' ? await addClass(body) : await updateClass(body);
		}
		useMessage().success(t(mode.value === 'add' ? 'common.addSuccessText' : 'common.editSuccessText'));
		visible.value = false;
		emit('refresh');
	} catch (e: any) {
		useMessage().error(e?.msg || e?.message || String(e));
	} finally {
		loading.value = false;
	}
};

defineExpose({ openDialog });
</script>

<style scoped>
.text-warning {
	color: var(--el-color-warning);
}
</style>
