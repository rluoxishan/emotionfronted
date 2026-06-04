<template>
	<div class="layout-padding">
		<div class="layout-padding-auto layout-padding-view school-org-layout">
			<el-container class="school-org-container">
				<!-- 左侧：学院 -->
				<el-aside width="300px" class="school-org-aside pr12">
					<div class="pane-title">{{ $t('schoolOrg.paneCollege') }}</div>
					<div class="mb8 flex gap8">
						<el-input v-model="collegeQuery.name" clearable :placeholder="$t('schoolOrg.searchCollege')" @keyup.enter="reloadColleges" />
						<el-button icon="Search" type="primary" @click="reloadColleges">{{ $t('common.queryBtn') }}</el-button>
					</div>
					<div class="mb8">
						<el-button type="primary" icon="folder-add" v-auth="'school_org_add'" @click="onAddCollege">{{ $t('schoolOrg.addCollege') }}</el-button>
						<el-button icon="Plus" v-auth="'school_org_add'" @click="onAddGrade">{{ $t('schoolOrg.addGrade') }}</el-button>
					</div>
					<el-table
						ref="collegeTableRef"
						:data="collegeList"
						v-loading="collegeLoading"
						highlight-current-row
						border
						height="calc(100vh - 280px)"
						min-height="320"
						:row-key="collegeRowKey"
						@current-change="onCollegeCurrentChange"
						:cell-style="cellStyle"
						:header-cell-style="headerStyle"
					>
						<el-table-column :label="$t('schoolOrg.collegeName')" min-width="96" show-overflow-tooltip>
							<template #default="{ row }">{{ displayCollegeName(row) }}</template>
						</el-table-column>
						<el-table-column :label="$t('schoolOrg.colCode')" width="56" show-overflow-tooltip>
							<template #default="{ row }">{{ displayCollegeCode(row) }}</template>
						</el-table-column>
						<el-table-column :label="$t('common.action')" width="84" fixed="right" align="center">
							<template #default="{ row }">
								<el-button text type="primary" icon="edit-pen" v-auth="'school_org_edit'" @click.stop="onEditCollege(row)" />
								<el-button text type="primary" icon="delete" v-auth="'school_org_del'" @click.stop="onDeleteCollege(row)" />
							</template>
						</el-table-column>
					</el-table>
					<el-pagination
						class="mt8 justify-center"
						v-model:current-page="collegePage.current"
						v-model:page-size="collegePage.size"
						:total="collegePage.total"
						:page-sizes="[10, 20, 50]"
						small
						layout="total, sizes, prev, pager, next"
						@current-change="loadColleges"
						@size-change="onCollegeSizeChange"
					/>
				</el-aside>

				<el-main class="school-org-main pl12 pt0 pb0">
					<!-- 右上：专业 -->
					<div class="major-block">
						<div class="pane-title flex justify-between align-center">
							<span>{{ $t('schoolOrg.paneMajor') }}</span>
							<span v-if="selectedCollege" class="text-sm text-secondary font-normal"> {{ $t('schoolOrg.currentCollege') }}：{{ displayCollegeName(selectedCollege) }} </span>
						</div>
						<template v-if="selectedCollege">
							<div class="mb8 query-row">
								<el-input v-model="majorQuery.name" clearable :placeholder="$t('schoolOrg.searchMajor')" @keyup.enter="reloadMajors" />
								<el-button icon="Search" type="primary" @click="reloadMajors">{{ $t('common.queryBtn') }}</el-button>
								<el-button type="primary" icon="folder-add" v-auth="'school_org_add'" @click="onAddMajor">{{ $t('schoolOrg.addMajor') }}</el-button>
							</div>
							<el-table
								ref="majorTableRef"
								:data="majorList"
								v-loading="majorLoading"
								highlight-current-row
								border
								height="28vh"
								min-height="200"
								:row-key="majorRowKey"
								@current-change="onMajorCurrentChange"
								:cell-style="cellStyle"
								:header-cell-style="headerStyle"
							>
								<el-table-column :label="$t('schoolOrg.majorName')" min-width="120" show-overflow-tooltip>
									<template #default="{ row }">{{ displayMajorName(row) }}</template>
								</el-table-column>
								<el-table-column :label="$t('schoolOrg.colCode')" width="88" show-overflow-tooltip>
									<template #default="{ row }">{{ displayMajorCode(row) }}</template>
								</el-table-column>
								<el-table-column :label="$t('common.action')" width="120" fixed="right" align="center">
									<template #default="{ row }">
										<el-button text type="primary" icon="edit-pen" v-auth="'school_org_edit'" @click.stop="onEditMajor(row)" />
										<el-button text type="primary" icon="delete" v-auth="'school_org_del'" @click.stop="onDeleteMajor(row)" />
									</template>
								</el-table-column>
							</el-table>
							<el-pagination
								class="mt8 justify-center"
								v-model:current-page="majorPage.current"
								v-model:page-size="majorPage.size"
								:total="majorPage.total"
								:page-sizes="[10, 20, 50]"
								small
								layout="total, sizes, prev, pager, next"
								@current-change="loadMajors"
								@size-change="onMajorSizeChange"
							/>
						</template>
						<el-empty v-else :description="$t('schoolOrg.hintSelectCollege')" />
					</div>

					<!-- 右下：班级 -->
					<div class="class-block mt12">
						<div class="pane-title flex justify-between align-center">
							<span>{{ $t('schoolOrg.paneClass') }}</span>
							<span v-if="selectedMajor" class="text-sm text-secondary font-normal">
								{{ $t('schoolOrg.currentMajor') }}：{{ displayMajorName(selectedMajor) }}
							</span>
						</div>
						<template v-if="selectedMajor">
							<div class="mb8 flex gap8 flex-wrap">
								<el-input v-model="classQuery.name" clearable :placeholder="$t('schoolOrg.searchClass')" @keyup.enter="reloadClasses" />
								<el-button icon="Search" type="primary" @click="reloadClasses">{{ $t('common.queryBtn') }}</el-button>
								<el-button type="primary" icon="folder-add" v-auth="'school_org_add'" @click="onAddClass">{{ $t('schoolOrg.addClass') }}</el-button>
							</div>
							<el-table :data="classList" v-loading="classLoading" border height="24vh" min-height="160" :cell-style="cellStyle" :header-cell-style="headerStyle">
								<el-table-column :label="$t('schoolOrg.className')" min-width="120" show-overflow-tooltip>
									<template #default="{ row }">{{ row.className ?? row.name }}</template>
								</el-table-column>
								<el-table-column :label="$t('schoolOrg.colCode')" width="88" show-overflow-tooltip>
									<template #default="{ row }">{{ displayClassCode(row) }}</template>
								</el-table-column>
								<el-table-column :label="$t('schoolOrg.gradeId')" width="120" show-overflow-tooltip align="center">
									<template #default="{ row }">
										{{ displayGradeName(row) }}<span v-if="displayGradeCode(row)">({{ displayGradeCode(row) }})</span>
									</template>
								</el-table-column>
								<el-table-column :label="$t('schoolOrg.teacherId')" width="120" show-overflow-tooltip align="center">
									<template #default="{ row }">
										{{ displayTeacherCell(row) }}
									</template>
								</el-table-column>
								<el-table-column :label="$t('common.action')" width="176" fixed="right" align="center">
									<template #default="{ row }">
										<el-button text type="primary" icon="edit-pen" v-auth="'school_org_edit'" @click="onEditClass(row)" />
										<el-button text type="primary" icon="UserFilled" v-auth="'school_org_edit'" @click="openHeadmasterDialog(row)">
											{{ $t('schoolOrg.headmasterAssignBtn') }}
										</el-button>
										<el-button text type="primary" icon="delete" v-auth="'school_org_del'" @click="onDeleteClass(row)" />
									</template>
								</el-table-column>
							</el-table>
							<el-pagination
								class="mt8 justify-center"
								v-model:current-page="classPage.current"
								v-model:page-size="classPage.size"
								:total="classPage.total"
								:page-sizes="[10, 20, 50]"
								small
								layout="total, sizes, prev, pager, next"
								@current-change="loadClasses"
								@size-change="onClassSizeChange"
							/>
						</template>
						<el-empty v-else :description="selectedCollege ? $t('schoolOrg.hintSelectMajor') : $t('schoolOrg.hintSelectCollege')" />
					</div>
				</el-main>
			</el-container>

			<school-org-form ref="orgFormRef" @refresh="onFormRefresh" />

			<el-dialog
				v-model="headmasterDlg.visible"
				:title="$t('schoolOrg.headmasterAssignTitle')"
				width="480px"
				:close-on-click-modal="false"
				destroy-on-close
				draggable
			>
				<div class="mb10 text-secondary text-sm">{{ headmasterDlg.className }}</div>
				<el-select
					v-model="headmasterDlg.teacherUserId"
					class="w100"
					filterable
					remote
					clearable
					:loading="hmTeacherLoading"
					:remote-method="remoteHmTeacher"
					:placeholder="$t('schoolOrg.teacherSelectTip')"
					@visible-change="(v: boolean) => v && remoteHmTeacher('')"
				>
					<el-option v-for="o in hmTeacherOptions" :key="o.value" :label="o.label" :value="o.value" />
				</el-select>
				<div class="text-secondary text-sm mt10">{{ $t('schoolOrg.headmasterAssignTip') }}</div>
				<div v-if="headmasterDlg.collegeId" class="text-secondary text-sm mt6">{{ $t('schoolOrg.headmasterCollegeFilterTip') }}</div>
				<template #footer>
					<el-button @click="headmasterDlg.visible = false">{{ $t('common.cancelButtonText') }}</el-button>
					<el-button type="primary" :loading="headmasterDlg.saving" @click="submitHeadmasterAssign">
						{{ $t('common.confirmButtonText') }}
					</el-button>
				</template>
			</el-dialog>
		</div>
	</div>
</template>

<script setup lang="ts" name="schoolOrgManage">
import {
	schoolOrgTree,
	listSchoolClasses,
	schoolOrgGradeList,
	deleteCollege,
	deleteMajor,
	deleteClass,
	putClassHeadmaster,
} from '/@/api/admin/schoolOrgManage';
import { customUserPage, getCustomUserProfile } from '/@/api/admin/customUser';
import { useMessage, useMessageBox } from '/@/hooks/message';
import { useI18n } from 'vue-i18n';

const SchoolOrgForm = defineAsyncComponent(() => import('./form.vue'));

const { t } = useI18n();

const orgFormRef = ref();
const collegeTableRef = ref();
const majorTableRef = ref();

const headmasterDlg = reactive({
	visible: false,
	classId: 0,
	className: '',
	collegeId: undefined as number | undefined,
	teacherUserId: undefined as number | undefined,
	saving: false,
});
const hmTeacherOptions = ref<{ label: string; value: number }[]>([]);
const hmTeacherLoading = ref(false);

function openHeadmasterDialog(row: any) {
	const id = Number(row.id ?? row.classId ?? row.refId);
	if (!Number.isFinite(id) || id <= 0) return;
	headmasterDlg.classId = id;
	headmasterDlg.className = String(row.className ?? row.name ?? '');
	headmasterDlg.collegeId = selectedCollege.value ? collegeIdOf(selectedCollege.value) : undefined;
	const hmUid = readHeadmasterUserId(row);
	headmasterDlg.teacherUserId = hmUid > 0 ? hmUid : undefined;
	headmasterDlg.visible = true;
	nextTick(async () => {
		ensureHmTeacherOption(row);
		await remoteHmTeacher('');
		ensureHmTeacherOption(row);
	});
}

async function remoteHmTeacher(query: string) {
	hmTeacherLoading.value = true;
	try {
		const params: Record<string, any> = {
			userType: 'teacher',
			current: 1,
			size: 40,
			realName: query || undefined,
		};
		if (headmasterDlg.collegeId != null && Number.isFinite(headmasterDlg.collegeId)) {
			params.teacherCollegeId = headmasterDlg.collegeId;
		}
		const res: any = await customUserPage(params);
		const rows = Array.isArray(res?.data?.records) ? res.data.records : [];
		hmTeacherOptions.value = rows
			.map((r: any) => {
				const uid = Number(r.userId ?? r.id);
				const name = String(r.realName ?? r.nickname ?? r.loginAccount ?? uid);
				const acc = r.loginAccount ? ` / ${r.loginAccount}` : '';
				return { value: uid, label: `${name}${acc}` };
			})
			.filter((o: { value: number }) => Number.isFinite(o.value));
	} catch {
		hmTeacherOptions.value = [];
	} finally {
		hmTeacherLoading.value = false;
	}
}

async function submitHeadmasterAssign() {
	headmasterDlg.saving = true;
	try {
		await putClassHeadmaster({
			classId: headmasterDlg.classId,
			teacherUserId: headmasterDlg.teacherUserId ?? null,
		});
		useMessage().success(t('common.optSuccessText'));
		headmasterDlg.visible = false;
		loadClasses();
	} catch (e: any) {
		useMessage().error(e?.msg || e?.message);
	} finally {
		headmasterDlg.saving = false;
	}
}

const cellStyle = () => ({ textAlign: 'center' });
const headerStyle = () => ({
	textAlign: 'center',
	background: 'var(--el-table-row-hover-bg-color)',
	color: 'var(--el-text-color-primary)',
});

function pageSlice<T>(list: T[], current: number, size: number) {
	const start = (current - 1) * size;
	return list.slice(start, start + size);
}

/** schoolOrg 树节点带 children，平铺表格必须去掉，否则 el-table 会展开成树形 */
function stripTreeNodeFields<T extends Record<string, unknown>>(row: T) {
	const { children: _c, hasChildren: _h, ...rest } = row as T & {
		children?: unknown;
		hasChildren?: unknown;
	};
	return rest as T;
}

async function loadTreeFlat() {
	let nodes: any[] = [];
	try {
		const res = await schoolOrgTree({});
		nodes = Array.isArray(res?.data) ? res.data : [];
	} catch {
		nodes = [];
	}
	const colleges: any[] = [];
	const majors: any[] = [];
	const grades: any[] = [];
	const classes: any[] = [];
	const walk = (arr: any[], ctx?: { majorRefId?: number; gradeRefId?: number }) => {
		for (const n of arr || []) {
			if (n.type === 'college') colleges.push(n);
			else if (n.type === 'major') majors.push(n);
			else if (n.type === 'grade') grades.push(n);
			else if (n.type === 'class') {
				classes.push({
					...n,
					majorId: n.majorId ?? ctx?.majorRefId,
					gradeId: n.gradeId ?? ctx?.gradeRefId,
					teacherId: n.teacherId,
					headmasterUserId: n.headmasterUserId,
					headmasterName: n.headmasterName,
				});
			}
			const nextCtx =
				n.type === 'major' ? { ...ctx, majorRefId: n.refId } :
				n.type === 'grade' ? { ...ctx, gradeRefId: n.refId } :
				ctx;
			if (n.children?.length) walk(n.children, nextCtx);
		}
	};
	walk(nodes, {});
	return { colleges, majors, grades, classes };
}

async function refreshTreeCache() {
	const flat = await loadTreeFlat();
	treeCodeMaps.college = {};
	treeCodeMaps.major = {};
	treeCodeMaps.clazz = {};
	treeCodeMaps.grade = {};
	treeCodeMaps.collegeName = {};
	treeCodeMaps.majorName = {};
	treeCodeMaps.className = {};
	treeCodeMaps.gradeName = {};
	for (const c of flat.colleges) {
		const id = Number(c.refId);
		treeCodeMaps.college[id] = String(readCode(c) || '');
		treeCodeMaps.collegeName[id] = String(readName(c) || '');
	}
	for (const m of flat.majors) {
		const id = Number(m.refId);
		treeCodeMaps.major[id] = String(readCode(m) || '');
		treeCodeMaps.majorName[id] = String(readName(m) || '');
	}
	for (const g of flat.grades) {
		const id = Number(g.refId);
		treeCodeMaps.grade[id] = String(readCode(g) || '');
		treeCodeMaps.gradeName[id] = String(readName(g) || '');
	}
	for (const cl of flat.classes) {
		const id = Number(cl.refId);
		treeCodeMaps.clazz[id] = String(readCode(cl) || '');
		treeCodeMaps.className[id] = String(readName(cl) || '');
	}
}

const collegeList = ref<any[]>([]);
const collegeLoading = ref(false);
const collegeQuery = reactive({ name: '' });
const collegePage = reactive({ current: 1, size: 10, total: 0 });
const selectedCollege = ref<any>(null);

const majorList = ref<any[]>([]);
const majorLoading = ref(false);
const majorQuery = reactive({ name: '' });
const majorPage = reactive({ current: 1, size: 10, total: 0 });
const selectedMajor = ref<any>(null);

const classList = ref<any[]>([]);
const classLoading = ref(false);
const classQuery = reactive({ name: '' });
const classPage = reactive({ current: 1, size: 10, total: 0 });
const treeCodeMaps = reactive({
	college: {} as Record<number, string>,
	major: {} as Record<number, string>,
	clazz: {} as Record<number, string>,
	grade: {} as Record<number, string>,
	collegeName: {} as Record<number, string>,
	majorName: {} as Record<number, string>,
	className: {} as Record<number, string>,
	gradeName: {} as Record<number, string>,
});
const gradeMap = reactive({} as Record<number, { name: string; code: string }>);

const collegeRowKey = (row: any) => String(row.id ?? row.collegeId);
const majorRowKey = (row: any) => String(row.id ?? row.majorId);

function displayCollegeName(row: any) {
	return row?.collegeName ?? row?.name ?? '';
}
function displayMajorName(row: any) {
	return row?.majorName ?? row?.name ?? '';
}
function readCode(row: any) {
	return (
		row?.code ??
		row?.collegeCode ??
		row?.majorCode ??
		row?.classCode ??
		row?.gradeCode ??
		row?.college_code ??
		row?.major_code ??
		row?.class_code ??
		row?.grade_code ??
		''
	);
}
function readName(row: any) {
	return (
		row?.name ??
		row?.collegeName ??
		row?.majorName ??
		row?.className ??
		row?.gradeName ??
		row?.college_name ??
		row?.major_name ??
		row?.class_name ??
		row?.grade_name ??
		''
	);
}
function displayCollegeCode(row: any) {
	const id = Number(row?.id ?? row?.collegeId ?? row?.refId);
	return row?.collegeCode ?? row?.college_code ?? row?.code ?? treeCodeMaps.college[id] ?? '';
}
function displayMajorCode(row: any) {
	const id = Number(row?.id ?? row?.majorId ?? row?.refId);
	return row?.majorCode ?? row?.major_code ?? row?.code ?? treeCodeMaps.major[id] ?? '';
}
function displayClassCode(row: any) {
	const id = Number(row?.id ?? row?.classId ?? row?.refId);
	return row?.classCode ?? row?.class_code ?? row?.code ?? treeCodeMaps.clazz[id] ?? '';
}
function displayGradeName(row: any) {
	const gid = Number(row?.gradeId);
	if (!gid) return '';
	return row?.gradeName ?? row?.grade_name ?? gradeMap[gid]?.name ?? treeCodeMaps.gradeName[gid] ?? String(gid);
}
function displayGradeCode(row: any) {
	const gid = Number(row?.gradeId);
	if (!gid) return '';
	return row?.gradeCode ?? row?.grade_code ?? gradeMap[gid]?.code ?? treeCodeMaps.grade[gid] ?? '';
}

function readTeacherId(row: any): number {
	const v = row?.teacherId ?? row?.teacher_id ?? row?.teacherInfoId ?? row?.teacher_info_id;
	if (v == null || v === '') return 0;
	const n = Number(v);
	return Number.isFinite(n) && n > 0 ? n : 0;
}

function readTeacherName(row: any): string | undefined {
	const n =
		row?.headmasterName ??
		row?.headmaster_name ??
		row?.teacherName ??
		row?.teacher_name ??
		row?.teacherRealName ??
		row?.realName ??
		row?.advisorName ??
		row?.teacherNickName;
	if (n != null && String(n).trim() !== '') return String(n).trim();
	return undefined;
}

function readHeadmasterUserId(row: any): number {
	const v = row?.headmasterUserId ?? row?.headmaster_user_id;
	if (v == null || v === '') return 0;
	const n = Number(v);
	return Number.isFinite(n) && n > 0 ? n : 0;
}

function displayTeacherCell(row: any) {
	return readTeacherName(row) || '—';
}

function ensureHmTeacherOption(row?: any) {
	const uid = row ? readHeadmasterUserId(row) : headmasterDlg.teacherUserId ?? 0;
	if (!uid || uid <= 0) return;
	const name = row ? readTeacherName(row) : undefined;
	const acc = row?.headmasterLoginAccount ?? row?.headmaster_login_account;
	const label = name ? (acc ? `${name} / ${acc}` : name) : String(uid);
	if (!hmTeacherOptions.value.some((o) => o.value === uid)) {
		hmTeacherOptions.value = [{ value: uid, label }, ...hmTeacherOptions.value];
	}
}

const teacherDisplayNameCache = new Map<number, string>();

async function fillTeacherNamesForRows(rows: any[]) {
	const toFetch = new Set<number>();
	for (const r of rows) {
		if (readTeacherName(r)) continue;
		const uid = readHeadmasterUserId(r);
		if (uid) {
			const cached = teacherDisplayNameCache.get(uid);
			if (cached) {
				r.teacherName = cached;
				r.headmasterName = cached;
				continue;
			}
			toFetch.add(uid);
		}
	}
	await Promise.all(
		[...toFetch].map(async (uid) => {
			try {
				const pr: any = await getCustomUserProfile(uid);
				const b = pr?.data?.base ?? pr?.data;
				const nm = b ? String(b.realName ?? b.nickname ?? b.loginAccount ?? '').trim() : '';
				if (nm) teacherDisplayNameCache.set(uid, nm);
			} catch {
				/* 优先使用 /class/list 或组织树返回的 headmasterName */
			}
		}),
	);
	for (const r of rows) {
		if (readTeacherName(r)) continue;
		const uid = readHeadmasterUserId(r);
		if (uid) {
			const c = teacherDisplayNameCache.get(uid);
			if (c) {
				r.teacherName = c;
				r.headmasterName = c;
			}
		}
	}
}

function mapClassRowFromAny(c: any, mid: number): any | null {
	const base = stripTreeNodeFields(c);
	const id = Number(c.id ?? c.classId ?? c.refId);
	if (!Number.isFinite(id) || id <= 0) return null;
	return {
		...base,
		id,
		classId: id,
		refId: id,
		className: c.className ?? c.class_name ?? c.name,
		classCode: c.classCode ?? c.class_code ?? c.code,
		majorId: c.majorId != null ? Number(c.majorId) : c.major_id != null ? Number(c.major_id) : mid,
		gradeId:
			c.gradeId != null && c.gradeId !== ''
				? Number(c.gradeId)
				: c.grade_id != null && c.grade_id !== ''
					? Number(c.grade_id)
					: undefined,
		teacherId: readTeacherId(c),
		teacherName: readTeacherName(c),
		headmasterUserId: readHeadmasterUserId(c),
		headmasterName: readTeacherName(c),
		headmasterLoginAccount: c.headmasterLoginAccount ?? c.headmaster_login_account,
	};
}

function collegeIdOf(row: any) {
	return row?.id ?? row?.collegeId ?? row?.refId;
}
function majorIdOf(row: any) {
	return row?.id ?? row?.majorId ?? row?.refId;
}

async function loadColleges() {
	collegeLoading.value = true;
	try {
		const flat = await loadTreeFlat();
		let list = flat.colleges.map((c: any) => ({
			id: c.refId,
			collegeId: c.refId,
			refId: c.refId,
			collegeName: c.name,
			collegeCode: c.code,
		}));
		if (collegeQuery.name) {
			const kw = String(collegeQuery.name).toLowerCase();
			list = list.filter((c: any) => String(c.collegeName || '').toLowerCase().includes(kw));
		}
		const total = list.length;
		let records = pageSlice(list, collegePage.current, collegePage.size);
		records = records.map((r: any) => {
			const id = Number(r.id ?? r.collegeId ?? r.refId);
			return {
				...r,
				collegeName: r.collegeName ?? r.college_name ?? treeCodeMaps.collegeName[id] ?? r.name,
				collegeCode: r.collegeCode ?? r.college_code ?? treeCodeMaps.college[id] ?? r.code ?? '',
			};
		});
		collegeList.value = records;
		collegePage.total = total;
		await nextTick();
		if (selectedCollege.value) {
			const id = collegeIdOf(selectedCollege.value);
			const match = records.find((r: any) => collegeIdOf(r) === id);
			if (match) {
				selectedCollege.value = match;
				collegeTableRef.value?.setCurrentRow(match);
			} else {
				selectedCollege.value = null;
				selectedMajor.value = null;
				majorList.value = [];
				classList.value = [];
			}
		}
	} finally {
		collegeLoading.value = false;
	}
}

async function loadGradeMap() {
	try {
		const res = await schoolOrgGradeList();
		const arr = Array.isArray(res?.data) ? res.data : [];
		for (const g of arr) {
			const id = Number(g.id ?? g.gradeId);
			if (!Number.isFinite(id) || !id) continue;
			gradeMap[id] = {
				name: String(g.gradeName ?? g.name ?? id),
				code: String(g.gradeCode ?? g.code ?? ''),
			};
		}
	} catch {
		// 无年级列表接口时仅展示 gradeId
	}
}

function reloadColleges() {
	collegePage.current = 1;
	loadColleges();
}

function onCollegeSizeChange() {
	collegePage.current = 1;
	loadColleges();
}

function onCollegeCurrentChange(row: any | null) {
	selectedCollege.value = row;
	selectedMajor.value = null;
	majorList.value = [];
	classList.value = [];
	majorPage.current = 1;
	classPage.current = 1;
	majorPage.total = 0;
	classPage.total = 0;
	if (row) loadMajors();
}

async function loadMajors() {
	if (!selectedCollege.value) return;
	const cid = collegeIdOf(selectedCollege.value);
	majorLoading.value = true;
	try {
		const flat = await loadTreeFlat();
		let list = flat.majors
			.filter((m: any) => {
				const pid = String(m.parentId || '');
				return pid === `college-${cid}` || Number(m.collegeId) === Number(cid);
			})
			.map((m: any) => {
				const base = stripTreeNodeFields(m);
				return {
					...base,
					id: Number(m.refId ?? m.id),
					majorId: Number(m.refId ?? m.id),
					refId: Number(m.refId ?? m.id),
					majorName: m.name ?? m.majorName,
					majorCode: m.code ?? m.majorCode,
					collegeId: cid,
					description: m.description ?? m.majorDescription ?? '',
				};
			});
		if (majorQuery.name) {
			const kw = String(majorQuery.name).toLowerCase();
			list = list.filter((m: any) => String(m.majorName || '').toLowerCase().includes(kw));
		}
		const total = list.length;
		let records = pageSlice(list, majorPage.current, majorPage.size);
		records = records.map((r: any) => {
			const id = Number(r.id ?? r.majorId ?? r.refId);
			const flatRow = stripTreeNodeFields(r);
			return {
				...flatRow,
				majorName: r.majorName ?? r.major_name ?? treeCodeMaps.majorName[id] ?? r.name,
				majorCode: r.majorCode ?? r.major_code ?? treeCodeMaps.major[id] ?? r.code ?? '',
			};
		});
		majorList.value = records;
		majorPage.total = total;
		await nextTick();
		if (selectedMajor.value) {
			const mid = majorIdOf(selectedMajor.value);
			const match = records.find((r: any) => majorIdOf(r) === mid);
			if (match) {
				selectedMajor.value = match;
				majorTableRef.value?.setCurrentRow(match);
			} else {
				selectedMajor.value = null;
				classList.value = [];
			}
		}
	} finally {
		majorLoading.value = false;
	}
}

function reloadMajors() {
	majorPage.current = 1;
	loadMajors();
}

function onMajorSizeChange() {
	majorPage.current = 1;
	loadMajors();
}

function onMajorCurrentChange(row: any | null) {
	selectedMajor.value = row;
	classList.value = [];
	classPage.current = 1;
	classPage.total = 0;
	if (row) loadClasses();
}

async function loadClasses() {
	if (!selectedMajor.value) return;
	const mid = majorIdOf(selectedMajor.value);
	classLoading.value = true;
	try {
		let list: any[] = [];
		try {
			const res: any = await listSchoolClasses({
				majorId: mid,
				keyword: classQuery.name || undefined,
			});
			const records = Array.isArray(res?.data) ? res.data : [];
			if (records.length) {
				list = records.map((c: any) => mapClassRowFromAny(c, mid)).filter(Boolean);
			}
		} catch {
			/* 接口失败时走树 */
		}
		if (!list.length) {
			const flat = await loadTreeFlat();
			list = flat.classes
				.filter((c: any) => {
					const pid = String(c.parentId || '');
					return pid === `major-${mid}` || Number(c.majorId) === Number(mid);
				})
				.map((c: any) =>
					mapClassRowFromAny(
						{
							...c,
							id: c.refId ?? c.id,
							className: c.name ?? c.className,
							classCode: c.code ?? c.classCode,
							majorId: c.majorId ?? mid,
							gradeId: c.gradeId,
						},
						mid,
					),
				)
				.filter(Boolean);
		}
		if (classQuery.name && list.length) {
			const kw = String(classQuery.name).toLowerCase();
			list = list.filter((c: any) => String(c.className || c.name || '').toLowerCase().includes(kw));
		}
		const total = list.length;
		let records = pageSlice(list, classPage.current, classPage.size);
		records = records.map((r: any) => {
			const id = Number(r.id ?? r.classId ?? r.refId);
			const flatRow = stripTreeNodeFields(r);
			return {
				...flatRow,
				className: r.className ?? r.class_name ?? treeCodeMaps.className[id] ?? r.name,
				classCode: r.classCode ?? r.class_code ?? treeCodeMaps.clazz[id] ?? r.code ?? '',
				teacherId: readTeacherId(r),
				teacherName: readTeacherName(r),
				headmasterUserId: readHeadmasterUserId(r),
				headmasterName: readTeacherName(r),
				headmasterLoginAccount: r.headmasterLoginAccount ?? r.headmaster_login_account,
			};
		});
		await fillTeacherNamesForRows(records);
		classList.value = records;
		classPage.total = total;
	} finally {
		classLoading.value = false;
	}
}

function reloadClasses() {
	classPage.current = 1;
	loadClasses();
}

function onClassSizeChange() {
	classPage.current = 1;
	loadClasses();
}

function onFormRefresh() {
	refreshTreeCache().finally(() => {
		loadColleges();
		if (selectedCollege.value) loadMajors();
		if (selectedMajor.value) loadClasses();
	});
}

function treeRowCollege(row: any) {
	const id = collegeIdOf(row);
	return {
		type: 'college',
		refId: id,
		id: `college-${id}`,
		name: displayCollegeName(row),
		collegeName: row.collegeName,
		collegeCode: row.collegeCode ?? row.code,
		parentId: '0',
	};
}

function treeRowMajor(row: any) {
	const id = majorIdOf(row);
	const cid = selectedCollege.value ? collegeIdOf(selectedCollege.value) : row.collegeId;
	return {
		...row,
		type: 'major',
		refId: id,
		id: `major-${id}`,
		name: displayMajorName(row),
		majorName: row.majorName,
		majorCode: row.majorCode ?? row.code,
		description: row.description ?? row.majorDescription ?? '',
		collegeId: cid,
		parentId: cid != null ? `college-${cid}` : '0',
	};
}

function treeRowClass(row: any) {
	const id = Number(row.id ?? row.classId ?? row.refId);
	const mid = selectedMajor.value ? majorIdOf(selectedMajor.value) : row.majorId;
	const tid = readTeacherId(row);
	const hmUid = readHeadmasterUserId(row);
	const hmName = readTeacherName(row);
	return {
		...row,
		type: 'class',
		refId: id,
		id: `class-${id}`,
		name: row.className ?? row.name,
		className: row.className,
		classCode: row.classCode ?? row.code,
		majorId: mid != null ? Number(mid) : row.majorId != null ? Number(row.majorId) : undefined,
		gradeId: row.gradeId != null ? Number(row.gradeId) : undefined,
		teacherId: tid,
		teacher_id: tid || row.teacher_id,
		headmasterUserId: hmUid || undefined,
		headmasterName: hmName,
		headmasterLoginAccount: row?.headmasterLoginAccount ?? row?.headmaster_login_account,
		teacherName: hmName,
		teacher_name: hmName,
	};
}

const onAddCollege = () => orgFormRef.value.openDialog({ mode: 'add', entity: 'college', tree: [] });
const onAddGrade = () => orgFormRef.value.openDialog({ mode: 'add', entity: 'grade', tree: [] });

const onEditCollege = (row: any) =>
	orgFormRef.value.openDialog({ mode: 'edit', entity: 'college', row: treeRowCollege(row), tree: [] });

const onAddMajor = () => {
	if (!selectedCollege.value) return;
	const c = selectedCollege.value;
	orgFormRef.value.openDialog({
		mode: 'add',
		entity: 'major',
		collegeId: collegeIdOf(c),
		contextLabel: displayCollegeName(c),
		tree: [],
	});
};

const onEditMajor = (row: any) =>
	orgFormRef.value.openDialog({ mode: 'edit', entity: 'major', row: treeRowMajor(row), tree: [] });

const onAddClass = () => {
	if (!selectedMajor.value) return;
	orgFormRef.value.openDialog({
		mode: 'add',
		entity: 'class',
		majorId: majorIdOf(selectedMajor.value),
		tree: [],
	});
};

const onEditClass = (row: any) =>
	orgFormRef.value.openDialog({ mode: 'edit', entity: 'class', row: treeRowClass(row), tree: [] });

const onDeleteCollege = async (row: any) => {
	try {
		await useMessageBox().confirm(t('common.delConfirmText'));
		await deleteCollege(collegeIdOf(row));
		useMessage().success(t('common.delSuccessText'));
		if (selectedCollege.value && collegeIdOf(selectedCollege.value) === collegeIdOf(row)) {
			selectedCollege.value = null;
			selectedMajor.value = null;
			majorList.value = [];
			classList.value = [];
		}
		loadColleges();
	} catch (e: any) {
		if (e !== 'cancel') useMessage().error(e?.msg || e?.message);
	}
};

const onDeleteMajor = async (row: any) => {
	try {
		await useMessageBox().confirm(t('common.delConfirmText'));
		await deleteMajor(majorIdOf(row));
		useMessage().success(t('common.delSuccessText'));
		if (selectedMajor.value && majorIdOf(selectedMajor.value) === majorIdOf(row)) {
			selectedMajor.value = null;
			classList.value = [];
		}
		loadMajors();
	} catch (e: any) {
		if (e !== 'cancel') useMessage().error(e?.msg || e?.message);
	}
};

const onDeleteClass = async (row: any) => {
	try {
		await useMessageBox().confirm(t('common.delConfirmText'));
		await deleteClass(row.id ?? row.classId ?? row.refId);
		useMessage().success(t('common.delSuccessText'));
		loadClasses();
	} catch (e: any) {
		if (e !== 'cancel') useMessage().error(e?.msg || e?.message);
	}
};

onMounted(async () => {
	try {
		await refreshTreeCache();
	} catch {
		// tree 接口短暂不可用时不阻断页面渲染
	}
	try {
		await loadGradeMap();
	} catch {
		// ignore
	}
	loadColleges();
});

onActivated(() => {
	collegeLoading.value = false;
	majorLoading.value = false;
	classLoading.value = false;
	loadColleges();
	if (selectedCollege.value) loadMajors();
	if (selectedMajor.value) loadClasses();
});
</script>

<style scoped lang="scss">
.school-org-layout .school-org-container {
	min-height: calc(100vh - 120px);
	align-items: stretch;
}
.school-org-aside {
	border-right: 1px solid var(--el-border-color-lighter);
	padding-right: 8px;
	overflow: hidden;
}
.pane-title {
	font-weight: 600;
	margin-bottom: 10px;
	font-size: 14px;
	color: var(--el-text-color-primary);
}
.school-org-main {
	display: flex;
	flex-direction: column;
	min-height: 0;
	min-width: 0;
}
.major-block,
.class-block {
	min-width: 0;
}
.text-secondary {
	color: var(--el-text-color-secondary);
}
.flex {
	display: flex;
}
.gap8 {
	gap: 8px;
}
.query-row {
	display: flex;
	gap: 8px;
	align-items: center;
	flex-wrap: nowrap;
}
.query-row :deep(.el-input) {
	width: 140px;
	flex: 0 0 140px;
}
.justify-between {
	justify-content: space-between;
}
.align-center {
	align-items: center;
}
.justify-center {
	justify-content: center;
}
.font-normal {
	font-weight: normal;
}
:deep(.el-pagination) {
	display: flex;
	flex-wrap: wrap;
	justify-content: center;
}
</style>
