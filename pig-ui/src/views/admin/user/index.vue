<template>
	<div class="layout-padding">
		<div class="layout-padding-auto layout-padding-view">
			<!-- 搜索区域卡片 -->
			<div v-show="showSearch" class="search-block">
				<el-form ref="queryRef" :inline="true" :model="state.queryForm" @keyup.enter="getDataList" class="search-form">
					<el-form-item v-if="!routeScopedUserType" :label="$t('customUser.userType')" prop="userType">
						<el-select
							v-model="state.queryForm.userType"
							clearable
							class="w100"
							:placeholder="$t('customUser.userTypeTip')"
						>
							<el-option v-for="item in custom_user_type" :key="item.value" :label="item.label" :value="item.value" />
						</el-select>
					</el-form-item>
					
					<el-form-item :label="$t('customUser.accountOrPhone')" prop="accountOrPhone">
						<!-- 增加输入框宽度以容纳 13 位账号 -->
						<el-input v-model="state.queryForm.accountOrPhone" :placeholder="$t('customUser.accountOrPhoneTip')" clearable class="w240" />
					</el-form-item>
<!-- 学工号与性别对调：先显示学工号，再昵称，再性别 -->
					<el-form-item :label="$t('customUser.workCode')" prop="workCode">
						<el-input v-model="state.queryForm.workCode" :placeholder="$t('customUser.queryWorkCodeTip')" clearable class="w120" @keyup.enter="getDataList" />
					</el-form-item>

					<el-form-item :label="$t('customUser.realName')" prop="realName">
						<el-input v-model="state.queryForm.realName" :placeholder="$t('customUser.realNameTip')" clearable class="w180" />
					</el-form-item>


					


					<el-form-item :label="$t('sysuser.nickname')" prop="nickname">
						<el-input v-model="state.queryForm.nickname" :placeholder="$t('customUser.queryNicknameTip')" clearable class="w120" @keyup.enter="getDataList" />
					</el-form-item>


					<el-form-item :label="$t('customUser.gender')" prop="gender">
						<div class="gender-buttons">
							<button type="button" class="gender-btn male" :class="{ active: state.queryForm.gender === maleValue }" @click="toggleGender(maleValue)">{{ maleLabel }}</button>
							<button type="button" class="gender-btn female" :class="{ active: state.queryForm.gender === femaleValue }" @click="toggleGender(femaleValue)">{{ femaleLabel }}</button>
						</div>
					</el-form-item>


					<el-form-item :label="$t('customUser.status')" prop="status">
						<div class="status-toggle">
							<button type="button" class="status-btn" :class="{ active: state.queryForm.status === normalValue }" @click="toggleStatus(normalValue)">
								<i class="dot" :class="{ 'dot-active-normal': state.queryForm.status === normalValue }"></i>
								<span class="status-label">{{ normalLabel }}</span>
							</button>
							<button type="button" class="status-btn" :class="{ active: state.queryForm.status === disabledValue }" @click="toggleStatus(disabledValue)">
								<i class="dot" :class="{ 'dot-active-disabled': state.queryForm.status === disabledValue }"></i>
								<span class="status-label">{{ disabledLabel }}</span>
							</button>
						</div>
					</el-form-item>

					
					<div class="query-line-break"></div>
					<el-form-item :label="$t('customUser.lblCollege')" prop="studentCollegeId">
						<el-select
							v-model="state.queryForm.studentCollegeId"
							clearable
							filterable
							remote
							class="w150"
							:placeholder="$t('customUser.queryCollegeTip')"
							:remote-method="remoteQueryCollege"
							:loading="qCollegeLoading"
							@visible-change="(v: boolean) => v && remoteQueryCollege('')"
							@change="onQueryCollegeChange"
						>
							<el-option v-for="o in qCollegeOptions" :key="o.value" :label="o.label" :value="o.value" />
						</el-select>
					</el-form-item>
					<!-- 只显示学院作为组织归属筛选 -->
					<el-form-item>
						<el-button icon="Search" type="primary" @click="getDataList">{{ $t('common.queryBtn') }}</el-button>
						<el-button icon="Refresh" @click="resetQuery">{{ $t('common.resetBtn') }}</el-button>
					</el-form-item>
				</el-form>
				<!-- 操作/右侧工具行：把删除按钮靠近新增按钮 -->
				<div class="search-toolbar mb8" style="width:100%">
					<div>
						<el-button v-auth="'custom_user_add'" icon="folder-add" type="primary" @click="userDialogRef.openDialog()">
							{{ $t('common.addBtn') }}
						</el-button>
						<el-button
							plain
							v-auth="'custom_user_del'"
							:disabled="multiple"
							class="ml10"
							icon="Delete"
							type="primary"
							@click="handleDelete(selectObjs)"
						>
							{{ $t('common.delBtn') }}
						</el-button>
					</div>
					<right-toolbar v-model:showSearch="showSearch" @queryTable="getDataList" class="ml10 mr20" style="float: right" />
				</div>
			</div>
			<!-- end search-block -->
			<el-table
				v-loading="state.loading"
				:data="state.dataList"
				@selection-change="handleSelectionChange"
				border
				:cell-style="tableStyle.cellStyle"
				:header-cell-style="tableStyle.headerCellStyle"
				table-layout="fixed"
			>
				<el-table-column :selectable="handleSelectable" type="selection" width="40" />
				<el-table-column :label="$t('sysuser.index')" type="index" width="50" fixed="left" />
				<el-table-column :label="$t('customUser.loginAccount')" prop="loginAccount" fixed="left" show-overflow-tooltip width="160" />
				<!-- 学号/工号放在前端优先显示 -->
				<el-table-column :label="$t('customUser.codeColumn')" width="120" show-overflow-tooltip>
					<template #default="scope">
						{{ formatCodeCell(scope.row) }}
					</template>
				</el-table-column>
				<el-table-column :label="$t('customUser.realName')" prop="realName" show-overflow-tooltip width="160" />
				<el-table-column :label="$t('sysuser.nickname')" prop="nickname" show-overflow-tooltip width="88" />
				<!-- 隐藏手机号按要求，不再显示 -->
				<el-table-column :label="$t('customUser.userType')" width="100" show-overflow-tooltip>
					<template #default="scope">
						<span :class="['type-tag', userTypeClass(scope.row.userType)]">{{ getUserTypeLabel(scope.row.userType) }}</span>
					</template>
				</el-table-column>
				<el-table-column :label="$t('customUser.status')" width="90" show-overflow-tooltip>
					<template #default="scope">
						<span :class="['status-tag', scope.row.status === 1 ? 'status-normal' : 'status-disabled']">{{ scope.row.status === 1 ? '正常' : '禁用' }}</span>
					</template>
				</el-table-column>
				<el-table-column :label="$t('customUser.orgAffiliation')" width="200" show-overflow-tooltip>
					<template #default="scope">
						<span class="text-sm">{{ formatOrgCell(scope.row) }}</span>
					</template>
				</el-table-column>
				<!-- 创建时间已移除，不在列表显示 -->
				<el-table-column :label="$t('common.action')" width="260" fixed="right">
					<template #default="scope">
						<div class="action-grid">
							<div>
								<el-button v-auth="'custom_user_edit'" size="small" type="primary" icon="edit-pen" @click="userDialogRef.openDialog(scope.row.userId)">
									{{ $t('common.editBtn') }}
								</el-button>
							</div>
							<div>
								<el-button v-auth="'custom_user_edit'" size="small" type="warning" icon="UserFilled" @click="openAssignRoleDialog(scope.row)">
									{{ $t('customUser.assignRoles') }}
								</el-button>
							</div>
							<div>
								<el-button size="small" type="info" icon="view" @click="openDetails(scope.row.userId)">
									{{ $t('common.viewBtn') || '查看详情' }}
								</el-button>
							</div>
							<div>
								<el-tooltip :content="$t('sysuser.deleteDisabledTip')" :disabled="scope.row.loginAccount !== 'admin'" placement="top">
									<el-button
										size="small"
										type="danger"
										icon="delete"
										v-auth="'custom_user_del'"
										:disabled="scope.row.loginAccount === 'admin'"
										@click="handleDelete([scope.row.userId])"
									>
										{{ $t('common.delBtn') }}
									</el-button>
								</el-tooltip>
							</div>
						</div>
					</template>
				</el-table-column>
				<el-table-column :label="$t('customUser.statusSwitch')" width="72" fixed="right">
					<template #default="scope">
						<el-switch
							v-if="scope.row.status === 0 || scope.row.status === 1"
							v-model="scope.row.status"
							:active-value="1"
							:inactive-value="0"
							:disabled="scope.row.loginAccount === 'admin'"
							@change="() => changeStatus(scope.row)"
						/>
						<span v-else>—</span>
					</template>
				</el-table-column>
			</el-table>
			<pagination v-bind="state.pagination" @current-change="currentChangeHandle" @size-change="sizeChangeHandle" />
		</div>

		<user-form ref="userDialogRef" @refresh="getDataList(false)" />
		<el-dialog v-model="roleDialog.visible" :title="$t('customUser.assignRolesTitle')" width="520px" :close-on-click-modal="false" destroy-on-close>
			<el-form label-width="90px">
				<el-form-item :label="$t('customUser.realName')">
					<el-input :model-value="roleDialog.userName" disabled />
				</el-form-item>
				<el-form-item :label="$t('sysuser.role')">
					<el-select
						v-model="roleDialog.selectedRoleIds"
						multiple
						filterable
						clearable
						collapse-tags
						collapse-tags-tooltip
						class="w100"
						:placeholder="$t('customUser.assignRolesPlaceholder')"
						:loading="roleDialog.loading"
					>
						<el-option
							v-for="item in roleDialog.roleOptions"
							:key="item.value"
							:label="item.label"
							:value="item.value"
						/>
					</el-select>
					<div v-if="!roleDialog.loading && roleDialog.roleOptions.length === 0" class="text-info mt6">
						{{ $t('customUser.assignRolesEmpty') }}
					</div>
				</el-form-item>
			</el-form>
			<template #footer>
				<span class="dialog-footer">
					<el-button @click="roleDialog.visible = false">{{ $t('common.cancelButtonText') }}</el-button>
					<el-button type="primary" :loading="roleDialog.saving" @click="submitAssignRoles">
						{{ $t('common.confirmButtonText') }}
					</el-button>
				</span>
			</template>
		</el-dialog>

		<!-- 用户详情弹窗 -->
	<el-dialog v-model="detailsVisible" title="用户详情" width="640px" :close-on-click-modal="false" :destroy-on-close="true" :show-close="true">
			<div v-if="detailsLoading" class="detail-loading"><div class="spinner" /></div>
			<div v-else class="detail-wrap">
				<div class="detail-top">
					<el-image v-if="detailsAvatar" :src="detailsAvatar" fit="cover" class="detail-avatar" :preview-src-list="[detailsAvatar]" />
					<div class="detail-meta">
						<div class="detail-name">{{ detailsData?.base?.realName ?? detailsData?.realName ?? '—' }}</div>
						<div class="detail-sub">{{ $t('customUser.loginAccount') }}：{{ detailsData?.base?.loginAccount ?? detailsData?.loginAccount ?? '—' }}</div>
						<div class="detail-type-status">
							<span :class="['type-tag', userTypeClass(detailsData?.base?.userType ?? detailsData?.userType)]">{{ getUserTypeLabel(detailsData?.base?.userType ?? detailsData?.userType) }}</span>
							<span :class="['status-tag', (detailsData?.base?.status ?? detailsData?.status) === 1 ? 'status-normal' : 'status-disabled']">{{ (detailsData?.base?.status ?? detailsData?.status) === 1 ? '正常' : '禁用' }}</span>
						</div>
					</div>
				</div>
				<el-row :gutter="12" class="detail-grid">
					<el-col :span="12">
						<div class="detail-row"><strong>昵称：</strong>{{ detailsData?.base?.nickname ?? detailsData?.nickname ?? '—' }}</div>
						<div class="detail-row"><strong>学/工号：</strong>{{ formatCodeCell(detailsData?.base || detailsData || {}) }}</div>
						<div class="detail-row"><strong>手机：</strong>{{ detailsData?.base?.phone ?? detailsData?.phone ?? '—' }}</div>
						<div class="detail-row"><strong>邮箱：</strong>{{ detailsData?.base?.email ?? detailsData?.email ?? '—' }}</div>
						<div class="detail-row"><strong>生日：</strong>{{ detailsData?.base?.birthday ?? detailsData?.birthday ?? '—' }}</div>
						<div class="detail-row"><strong>性别：</strong>{{ getGenderLabel(detailsData?.base?.gender ?? detailsData?.gender) }}</div>
						<div class="detail-row" v-if="detailsData?.studentInfo"><strong>学生学号：</strong>{{ detailsData?.studentInfo?.studentCode ?? '—' }}</div>
						<div class="detail-row" v-if="detailsData?.studentInfo"><strong>学生学院：</strong>{{ orgMaps.college[String(detailsData?.studentInfo?.collegeId ?? detailsData?.studentInfo?.studentCollegeId)] ?? (detailsData?.studentInfo?.collegeId ?? detailsData?.studentInfo?.studentCollegeId ?? '—') }}</div>
						<div class="detail-row" v-if="detailsData?.studentInfo"><strong>入学日期：</strong>{{ detailsData?.studentInfo?.enrollmentDate ?? '—' }}</div>
					</el-col>
					<el-col :span="12">
						<div class="detail-row"><strong>组织归属：</strong>{{ formatOrgCell(detailsData?.base || detailsData || {}) }}</div>
						<div class="detail-row" v-if="detailsData?.teacherInfo"><strong>教职工号：</strong>{{ detailsData?.teacherInfo?.teacherCode ?? '—' }}</div>
						<div class="detail-row" v-if="detailsData?.teacherInfo"><strong>教师学院：</strong>{{ orgMaps.college[String(detailsData?.teacherInfo?.collegeId ?? detailsData?.teacherInfo?.teacherCollegeId)] ?? (detailsData?.teacherInfo?.collegeId ?? detailsData?.teacherInfo?.teacherCollegeId ?? '—') }}</div>
						<div class="detail-row" v-if="detailsData?.adminInfo"><strong>管理员类型：</strong>{{ detailsData?.adminInfo?.adminType ?? '—' }}</div>
						<div class="detail-row"><strong>最后登录：</strong>{{ detailsData?.base?.lastLoginTime ?? '—' }}</div>
						<div class="detail-row"><strong>最后登录IP：</strong>{{ detailsData?.base?.lastLoginIp ?? '—' }}</div>
						<div class="detail-row"><strong>创建时间：</strong>{{ detailsData?.base?.createTime ?? '—' }}</div>
						<div class="detail-row"><strong>更新时间：</strong>{{ detailsData?.base?.updateTime ?? '—' }}</div>
					</el-col>
				</el-row>
			</div>

		</el-dialog>
	</div>
</template>

<script lang="ts" name="systemUser" setup>
import { assignCustomUserRoles, customUserPage, delCustomUser, getCustomUserProfile, getCustomUserRoleIds, patchCustomUserStatus } from '/@/api/admin/customUser';
import { list as listRole } from '/@/api/admin/role';
import { schoolOrgTree, schoolOrgGradeList } from '/@/api/admin/schoolOrgManage';
import { BasicTableProps, useTable } from '/@/hooks/table';
import { useMessage, useMessageBox } from '/@/hooks/message';
import { useDict } from '/@/hooks/dict';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { Session } from '/@/utils/storage';
import { useUserInfo } from '/@/stores/userInfo';
const UserForm = defineAsyncComponent(() => import('./form.vue'));

const { t } = useI18n();
const $t = t;
const route = useRoute();
const { custom_user_type, custom_user_status, gender } = useDict('custom_user_type', 'custom_user_status', 'gender');

/** 子路由 /admin/user/student|teacher|admin 时锁定查询的用户类型 */
function routePathToUserScope(path: string): '' | 'student' | 'teacher' | 'admin' {
	const p = String(path || '').split('?')[0].toLowerCase();
	// 支持后端可能配置为 /admin/custom-user/* 或 /admin/user/* 的两种形式
	if (p.endsWith('/admin/user/student') || p.endsWith('/admin/custom-user/student')) return 'student';
	if (p.endsWith('/admin/user/teacher') || p.endsWith('/admin/custom-user/teacher')) return 'teacher';
	if (p.endsWith('/admin/user/admin') || p.endsWith('/admin/custom-user/admin')) return 'admin';
	return '';
}

const routeScopedUserType = computed(() => routePathToUserScope(route.path));

const userDialogRef = ref();
const queryRef = ref();
const showSearch = ref(true);
const selectObjs = ref([]) as any;
const multiple = ref(true);
const roleDialog = reactive({
	visible: false,
	loading: false,
	saving: false,
	userId: '' as string | number | '',
	userName: '',
	selectedRoleIds: [] as string[],
	roleOptions: [] as { label: string; value: string }[],
});

const orgMaps = reactive({
	college: {} as Record<string, string>,
	major: {} as Record<string, string>,
	grade: {} as Record<string, string>,
	clazz: {} as Record<string, string>,
});
const treeIndex = reactive({
	colleges: [] as { value: number; label: string }[],
	majors: [] as { value: number; label: string }[],
	classes: [] as { value: number; label: string }[],
	majorsByCollege: {} as Record<string, { value: number, label: string }[]>,
	classesByMajor: {} as Record<string, { value: number, label: string }[]>,
});

const qCollegeOptions = ref<{ label: string; value: number }[]>([]);
const qMajorOptions = ref<{ label: string; value: number }[]>([]);
const qClassOptions = ref<{ label: string; value: number }[]>([]);
const qCollegeLoading = ref(false);
const qMajorLoading = ref(false);
const qClassLoading = ref(false);
const dataScope = reactive({
	ready: false,
	loading: false,
	enabled: false,
	classId: undefined as number | undefined,
	majorId: undefined as number | undefined,
	collegeId: undefined as number | undefined,
	/** 专业负责人教师：仅有学院维度时，列表只显示本院学生，不含其他教师 */
	collegeStudentsOnly: false,
});

/** 角色为专业负责人（编码/名称多种后端习惯） */
function isMajorPrincipalRoleCodes(roles: string[]): boolean {
	return roles.some((raw) => {
		const s = String(raw || '').trim();
		if (!s) return false;
		if (s.includes('专业负责人')) return true;
		const u = s.toUpperCase();
		if (u.includes('MAJOR_HEAD') || u.includes('MAJOR_PRINCIPAL') || u.includes('MAJOR_LEADER') || u.includes('MAJOR_DIRECTOR')) return true;
		if (u.includes('ZYFZR')) return true;
		if (u.startsWith('ORG_') && u.includes('MAJOR')) return true;
		return false;
	});
}

const containsIgnoreCase = (src: string, q: string) => src.toLowerCase().includes(q.toLowerCase());

const remoteQueryCollege = async (query: string) => {
	qCollegeLoading.value = true;
	try {
		await ensureOrgTreeLoaded();
		const q = String(query || '').trim();
		qCollegeOptions.value = q ? treeIndex.colleges.filter((o) => containsIgnoreCase(o.label, q)).slice(0, 200) : treeIndex.colleges.slice(0, 200);
	} catch {
		qCollegeOptions.value = [];
	} finally {
		qCollegeLoading.value = false;
	}
};

const remoteQueryMajor = async (query: string) => {
	qMajorLoading.value = true;
	try {
		await ensureOrgTreeLoaded();
		const cid = state.queryForm.studentCollegeId;
		if (cid == null || cid === undefined || cid === '') {
			qMajorOptions.value = [];
			return;
		}
		const base = treeIndex.majorsByCollege[String(cid)] || [];
		const q = String(query || '').trim();
		qMajorOptions.value = q ? base.filter((o) => containsIgnoreCase(o.label, q)).slice(0, 200) : base.slice(0, 200);
	} catch {
		qMajorOptions.value = [];
	} finally {
		qMajorLoading.value = false;
	}
};

const remoteQueryClass = async (query: string) => {
	qClassLoading.value = true;
	try {
		await ensureOrgTreeLoaded();
		const mid = state.queryForm.studentMajorId;
		if (mid == null || mid === undefined || mid === '') {
			qClassOptions.value = [];
			return;
		}
		const base = treeIndex.classesByMajor[String(mid)] || [];
		const q = String(query || '').trim();
		qClassOptions.value = q ? base.filter((o) => containsIgnoreCase(o.label, q)).slice(0, 200) : base.slice(0, 200);
	} catch {
		qClassOptions.value = [];
	} finally {
		qClassLoading.value = false;
	}
};

const onQueryCollegeChange = () => {
	state.queryForm.studentMajorId = undefined;
	state.queryForm.studentClassId = undefined;
	qMajorOptions.value = [];
	qClassOptions.value = [];
};

const onQueryMajorChange = () => {
	state.queryForm.studentClassId = undefined;
	qClassOptions.value = [];
};

const rowStudentCollegeId = (r: any) => r.studentCollegeId ?? r.collegeId;
const rowMajorId = (r: any) => r.majorId ?? r.studentMajorId;
const rowGradeId = (r: any) => r.gradeId ?? r.studentGradeId;
const rowClassId = (r: any) => r.classId ?? r.studentClassId;
const toNum = (v: any): number | undefined => {
	if (v == null || v === '') return undefined;
	const n = Number(v);
	return Number.isFinite(n) ? n : undefined;
};

// 详情弹窗状态
const detailsVisible = ref(false);
const detailsLoading = ref(false);
const detailsData = ref<any>(null);

const openDetails = async (userId: string | number) => {
	if (!userId) return;
	detailsVisible.value = true;
	detailsLoading.value = true;
	detailsData.value = null;
	try {
 		const res: any = await getCustomUserProfile(userId);
		detailsData.value = res?.data || null;
 	} catch (err) {
		// ignore; show empty
 	} finally {
		detailsLoading.value = false;
 	}
};

const getUserTypeLabel = (v: any) => {
 	// 保证 custom_user_type 可被遍历：可能为数组、对象映射或其他数据结构
 	let list: any[] = [];
 	if (Array.isArray(custom_user_type)) list = custom_user_type as any[];
 	else if (custom_user_type && typeof custom_user_type === 'object') list = Object.values(custom_user_type as any);
 	else list = [];

 	const opt = list.find((o: any) => {
 		if (o == null) return false;
 		// 兼容不同字典结构：value/itemValue/dictValue，或直接字符串
 		const key = String(o.value ?? o.itemValue ?? o.dictValue ?? o ?? '');
 		return key !== '' && String(key) === String(v);
 	});
 	if (opt && opt.label) return opt.label;
	// 兜底映射英文类型到中文
	const map: Record<string, string> = { student: '学生', teacher: '教师', admin: '管理员' };
	const s = String(v || '').toLowerCase();
	return map[s] ?? String(v ?? '—');
};

const getGenderLabel = (v: any) => {
	// gender 可能为数字或字符串或字典项
	let list: any[] = [];
	if (Array.isArray(gender)) list = gender as any[];
	else if (gender && typeof gender === 'object') list = Object.values(gender as any);
	else list = [];
	const opt = list.find((o: any) => {
		if (o == null) return false;
		const key = String(o.value ?? o.itemValue ?? o.dictValue ?? o ?? '');
		return key !== '' && String(key) === String(v);
	});
	if (opt && opt.label) return opt.label;
	const map: Record<string, string> = { '1': '男', '2': '女', '男': '男', '女': '女', '0': '男' };
	return map[String(v) ?? ''] ?? (v == null || v === '' ? '—' : String(v));
};

const userTypeClass = (v: any) => {
 	const s = String(v || '').toLowerCase();
 	if (s === 'student') return 'type-student';
 	if (s === 'teacher') return 'type-teacher';
 	return 'type-admin';
};

// --- 性别/状态按钮辅助值与切换函数 ---
// 从字典中尽量找出“男/女”与“正常/禁用”的值与标签，若找不到则回退到常见默认
const findDictOption = (list: any, predicate: (o: any) => boolean) => {
	try {
		if (!list) return null;
		if (Array.isArray(list)) return list.find(predicate) ?? null;
		if (typeof list === 'object') return Object.values(list).find(predicate) ?? null;
	} catch {
		return null;
	}
	return null;
};

const maleOption = computed(() => findDictOption(gender, (o: any) => String(o?.label || '').includes('男') || String(o?.label || '').toLowerCase().includes('male') || String(o?.value) === '1' || String(o?.value) === '0'));
const femaleOption = computed(() => findDictOption(gender, (o: any) => String(o?.label || '').includes('女') || String(o?.label || '').toLowerCase().includes('female') || String(o?.value) === '2'));

const maleValue = computed(() => (maleOption.value ? (maleOption.value.value ?? maleOption.value) : 1));
const femaleValue = computed(() => (femaleOption.value ? (femaleOption.value.value ?? femaleOption.value) : 2));
const maleLabel = computed(() => (maleOption.value ? (maleOption.value.label ?? String(maleOption.value)) : '男'));
const femaleLabel = computed(() => (femaleOption.value ? (femaleOption.value.label ?? String(femaleOption.value)) : '女'));

const toggleGender = (v: any) => {
	const cur = state.queryForm.gender;
	if (String(cur) === String(v)) state.queryForm.gender = '';
	else state.queryForm.gender = v;
	// 立即搜索以应用筛选
	try { getDataList(); } catch { /* getDataList 在声明后可用，忽略可能的时序 */ }
};

// 状态（正常 / 禁用）
const normalOption = computed(() => findDictOption(custom_user_status, (o: any) => String(o?.label || '').includes('正') || String(o?.label || '').includes('正常') || String(o?.value) === '1'));
const disabledOption = computed(() => findDictOption(custom_user_status, (o: any) => String(o?.label || '').includes('禁') || String(o?.value) === '0' || String(o?.value) === '2'));
const normalValue = computed(() => (normalOption.value ? (normalOption.value.value ?? normalOption.value) : 1));
const disabledValue = computed(() => (disabledOption.value ? (disabledOption.value.value ?? disabledOption.value) : 0));
// 强制使用中文标签，避免依赖字典翻译导致显示不一致
const normalLabel = computed(() => '正常');
const disabledLabel = computed(() => '禁用');

const toggleStatus = (v: any) => {
	const cur = state.queryForm.status;
	if (String(cur) === String(v)) state.queryForm.status = undefined;
	else state.queryForm.status = Number(v);
	// 立即搜索以应用筛选
	try { getDataList(); } catch { }
};

// 详情弹窗头像地址
const detailsAvatar = computed(() => {
	const d = detailsData.value || {};
	return (
		d?.base?.faceUrl || d?.faceUrl || d?.base?.avatarUrl || d?.avatarUrl || d?.studentInfo?.faceUrl || ''
	);
});

const detailsOrg = computed(() => {
	const d = detailsData.value || {};
	const base = d?.base || d || {};
	const org = formatOrgCell(base);
	if (org && org !== '—') return org;
	const s = d?.studentInfo || {};
	if (s?.collegeId) return orgMaps.college[String(s.collegeId)] ?? String(s.collegeId);
	const t = d?.teacherInfo || {};
	const tc = t?.teacherCollegeId ?? t?.collegeId;
	if (tc) return orgMaps.college[String(tc)] ?? String(tc);
	return '—';
});

async function ensureDataScopeLoaded() {
	if (dataScope.ready || dataScope.loading) return;
	dataScope.loading = true;
	try {
		dataScope.collegeStudentsOnly = false;
		const store = useUserInfo();
		const user: any = store.userInfos?.user || {};
		const userType = String(user?.userType ?? user?.type ?? '').toLowerCase();
		const roles = (store.userInfos?.roles || []).map((r: any) => {
			if (typeof r === 'string') return r;
			return r?.roleCode || r?.code || r?.name || '';
		});
		const isAdmin =
			userType === 'admin' ||
			userType === 'administrator' ||
			roles.some((c: string) => {
				const cc = String(c || '').toUpperCase();
				return cc.includes('ROLE_ADMIN') || cc === 'ADMIN' || cc === 'SUPER_ADMIN';
			});
		if (isAdmin) {
			dataScope.enabled = false;
			return;
		}

		const uid = Session.get('userId') ?? user?.userId ?? user?.id;
		if (uid == null || uid === '') {
			dataScope.enabled = false;
			return;
		}
		const res: any = await getCustomUserProfile(uid);
		const d = res?.data || {};
		const s = d?.studentInfo || {};
		const t = d?.teacherInfo || {};
		const b = d?.base || d || {};

		// 可见范围优先级：班级 > 专业 > 学院
		dataScope.classId = toNum(s.classId ?? b.classId ?? b.studentClassId);
		dataScope.majorId = toNum(s.majorId ?? b.majorId ?? b.studentMajorId ?? t.majorId ?? t.scopeMajorId);
		dataScope.collegeId = toNum(
			t.teacherCollegeId ?? t.collegeId ?? s.collegeId ?? b.teacherCollegeId ?? b.collegeId ?? b.studentCollegeId
		);
		dataScope.enabled = dataScope.classId != null || dataScope.majorId != null || dataScope.collegeId != null;
		const activeCollegeOnly =
			dataScope.collegeId != null && dataScope.majorId == null && dataScope.classId == null;
		dataScope.collegeStudentsOnly =
			userType === 'teacher' && isMajorPrincipalRoleCodes(roles) && activeCollegeOnly;
	} catch {
		dataScope.enabled = false;
		dataScope.collegeStudentsOnly = false;
	} finally {
		dataScope.ready = true;
		dataScope.loading = false;
	}
}

function applyDataScopeFilter(rows: any[]) {
	if (!dataScope.enabled) return rows;
	const classScope = dataScope.classId;
	const majorScope = dataScope.majorId;
	const collegeScope = dataScope.collegeId;
	return rows.filter((r: any) => {
		const rowUserType = String(r?.userType ?? '').toLowerCase();
		const rowClass = toNum(rowClassId(r));
		const rowMajor = toNum(rowMajorId(r));
		const rowCollege = toNum(rowStudentCollegeId(r) ?? r.teacherCollegeId ?? r.collegeId);
		if (classScope != null) return rowClass === classScope;
		if (majorScope != null) {
			// 专业负责人：仅查看本专业学生，教师不在其管理范围内
			if (rowUserType === 'teacher') return false;
			return rowMajor === majorScope;
		}
		if (collegeScope != null) {
			if (dataScope.collegeStudentsOnly) {
				if (rowUserType !== 'student') return false;
				const studentCollege = toNum(rowStudentCollegeId(r));
				return studentCollege === collegeScope;
			}
			return rowCollege === collegeScope;
		}
		return true;
	});
}

async function ensureOrgTreeLoaded() {
	if (Object.keys(orgMaps.college).length || Object.keys(orgMaps.major).length || Object.keys(orgMaps.clazz).length) return;
	try {
		const res = await schoolOrgTree({});
		const nodes = Array.isArray(res?.data) ? res.data : [];
		treeIndex.colleges = [];
		treeIndex.majors = [];
		treeIndex.classes = [];
		treeIndex.majorsByCollege = {};
		treeIndex.classesByMajor = {};
		const walk = (arr: any[]) => {
			for (const n of arr || []) {
				const id = n?.refId ?? n?.id;
				const name = String(n?.name ?? '');
				if (id != null && name) {
					const k = String(id);
					if (n?.type === 'college') {
						orgMaps.college[k] = name;
						treeIndex.colleges.push({ value: Number(id), label: name });
					} else if (n?.type === 'major') {
						orgMaps.major[k] = name;
						treeIndex.majors.push({ value: Number(id), label: name });
					} else if (n?.type === 'grade') {
						orgMaps.grade[k] = name;
					} else if (n?.type === 'class') {
						orgMaps.clazz[k] = name;
						treeIndex.classes.push({ value: Number(id), label: name });
					}
				}
				if (n?.children?.length) walk(n.children);
			}
		};
		walk(nodes);
		const walkByCollege = (arr: any[]) => {
			for (const c of arr || []) {
				if (c?.type !== 'college') continue;
				const cid = String(c?.refId ?? c?.id);
				const majors: { value: number; label: string }[] = [];
				for (const m of c.children || []) {
					if (m?.type !== 'major') continue;
					const mid = Number(m?.refId ?? m?.id);
					const mLabel = String(m?.name ?? mid);
					if (Number.isFinite(mid)) {
						majors.push({ value: mid, label: mLabel });
					}
					const clazz: { value: number; label: string }[] = [];
					for (const g of m.children || []) {
						if (g?.type !== 'grade') continue;
						for (const cl of g.children || []) {
							if (cl?.type !== 'class') continue;
							const classId = Number(cl?.refId ?? cl?.id);
							const classLabel = String(cl?.name ?? classId);
							if (Number.isFinite(classId)) {
								clazz.push({ value: classId, label: classLabel });
							}
						}
					}
					treeIndex.classesByMajor[String(mid)] = clazz;
				}
				treeIndex.majorsByCollege[cid] = majors;
			}
		};
		walkByCollege(nodes);
	} catch {
		// tree 不可用时保留数字 ID 展示
	}
}

async function mergeOrgLabels(records: any[]) {
	if (!records.length) return;
	await ensureOrgTreeLoaded();
	const needGrade = new Set<string>();
	for (const r of records) {
		const gid = rowGradeId(r);
		if (gid != null && gid !== '' && !orgMaps.grade[String(gid)]) {
			needGrade.add(String(gid));
		}
	}
	if (!needGrade.size) return;
	try {
		const res = await schoolOrgGradeList();
		const rows = Array.isArray(res?.data) ? res.data : [];
		for (const g of rows) {
			const id = g?.id ?? g?.gradeId;
			if (id == null || id === '') continue;
			const name = String(g?.gradeName ?? g?.name ?? id);
			orgMaps.grade[String(id)] = name;
		}
	} catch {
		// ignore
	}
}

const pageListWithOrg = async (params: any) => {
	await ensureDataScopeLoaded();
	const p = { ...params };
	const rawCurrent = Number(p.current ?? 1);
	const rawSize = Number(p.size ?? 10);
	const selectedCollege = p.studentCollegeId;
	const selectedMajor = p.studentMajorId;
	const selectedClass = p.studentClassId;
	const extraFilters = {
		gender: p.gender,
		nickname: p.nickname,
		status: p.status,
		workCode: p.workCode,
	};
	if (p.workCode) {
		p.code = String(p.workCode).trim();
	}
	delete p.workCode;
	if (p.accountOrPhone) {
		const keyword = String(p.accountOrPhone).trim();
		// 纯数字且长度>=3时按手机号模糊查，否则按登录账号查
		if (/^\d{3,}$/.test(keyword)) {
			p.phone = keyword;
		} else {
			p.loginAccount = keyword;
		}
	}
	delete p.accountOrPhone;
	// 学院/专业/班级使用前端统一筛选（学院同时匹配学生与教师）
	delete p.studentCollegeId;
	delete p.studentMajorId;
	delete p.studentClassId;
	delete p.collegeId;
	delete p.majorId;
	delete p.classId;

	const needOrgFilter =
		(selectedCollege != null && selectedCollege !== '') ||
		(selectedMajor != null && selectedMajor !== '') ||
		(selectedClass != null && selectedClass !== '');
	const needFrontFilter = needOrgFilter || dataScope.enabled;

	let res: any;
	if (needFrontFilter) {
		res = await customUserPage({ ...p, current: 1, size: 1000 });
		let allRecords = Array.isArray(res?.data?.records) ? res.data.records : [];
		allRecords = applyExtraQueryFilters(allRecords, extraFilters);
		allRecords = applyDataScopeFilter(allRecords);
	let filtered = allRecords.filter((r: any) => {
			const passCollege =
				selectedCollege == null || selectedCollege === '' ?
					true
				:	String(rowStudentCollegeId(r) ?? '') === String(selectedCollege) || String(r.teacherCollegeId ?? '') === String(selectedCollege);
			const passMajor = selectedMajor == null || selectedMajor === '' ? true : String(rowMajorId(r) ?? '') === String(selectedMajor);
			const passClass = selectedClass == null || selectedClass === '' ? true : String(rowClassId(r) ?? '') === String(selectedClass);
			return passCollege && passMajor && passClass;
		});

			// 若父路由限定了 userType（student/teacher/admin），前端再次过滤以确保页面仅显示对应类型
			const routeScope = String(routeScopedUserType.value || '').toLowerCase();
			if (routeScope) {
				filtered = filtered.filter((r: any) => String(r?.userType || '').toLowerCase() === routeScope);
			}
		const start = (rawCurrent - 1) * rawSize;
		const end = start + rawSize;
		res = {
			...res,
			data: {
				...(res?.data || {}),
				current: rawCurrent,
				size: rawSize,
				total: filtered.length,
				records: filtered.slice(start, end),
			},
		};
	} else {
		res = await customUserPage(p);
	}
	const records = res?.data?.records ?? [];
	await mergeOrgLabels(records);
	return res;
};

const formatOrgCell = (r: any) => {
	if (!r) return '—';
	if (r.userType === 'student') {
		const parts: string[] = [];
		const sc = rowStudentCollegeId(r);
		const sm = rowMajorId(r);
		const sg = rowGradeId(r);
		const scl = rowClassId(r);
		if (sc != null && sc !== '') {
			const k = String(sc);
			parts.push(orgMaps.college[k] ?? k);
		}
		if (sm != null && sm !== '') {
			const k = String(sm);
			parts.push(orgMaps.major[k] ?? k);
		}
		if (sg != null && sg !== '') {
			const k = String(sg);
			parts.push(orgMaps.grade[k] ?? k);
		}
		if (scl != null && scl !== '') {
			const k = String(scl);
			parts.push(orgMaps.clazz[k] ?? k);
		}
		return parts.length ? parts.join(' ') : '—';
	}
	if (r.userType === 'teacher') {
		if (r.teacherCollegeId != null && r.teacherCollegeId !== '') {
			const k = String(r.teacherCollegeId);
			return orgMaps.college[k] ?? k;
		}
		return '—';
	}
	return '—';
};

const formatCodeCell = (r: any) => {
	if (!r) return '—';
	if (r.userType === 'student') return r.studentCode || '—';
	if (r.userType === 'teacher') return r.teacherCode || '—';
	if (r.userType === 'admin') return r.teacherCode || r.studentCode || '—';
	return '—';
};

/** 学院/专业/班级走前端筛选时，性别/昵称/学工号/状态在后端可能未生效，这里再滤一层 */
const applyExtraQueryFilters = (
	rows: any[],
	filters: { gender?: any; nickname?: string; status?: any; workCode?: string }
) => {
	let list = rows;
	const g = filters.gender;
	if (g !== '' && g != null && g !== undefined) {
		list = list.filter((r) => String(r.gender ?? '') === String(g));
	}
	const nick = String(filters.nickname || '').trim();
	if (nick) {
		list = list.filter((r) => String(r.nickname || '').includes(nick));
	}
	const st = filters.status;
	if (st !== '' && st != null && st !== undefined) {
		list = list.filter((r) => String(r.status ?? '') === String(st));
	}
	const wc = String(filters.workCode || '').trim();
	if (wc) {
		const q = wc.toLowerCase();
		list = list.filter((r) => {
			const sc = String(r.studentCode || '').toLowerCase();
			const tc = String(r.teacherCode || '').toLowerCase();
			return sc.includes(q) || tc.includes(q);
		});
	}
	return list;
};

const state: BasicTableProps = reactive<BasicTableProps>({
	queryForm: {
		userType: '',
		accountOrPhone: '',
		realName: '',
		gender: '' as string | number | '',
		nickname: '',
		workCode: '',
		status: undefined as number | undefined,
		studentCollegeId: undefined as number | undefined,
		studentMajorId: undefined as number | undefined,
		studentGradeId: undefined as number | undefined,
		studentClassId: undefined as number | undefined,
		teacherCollegeId: undefined as number | undefined,
	},
	pageList: pageListWithOrg,
});

const { getDataList, currentChangeHandle, sizeChangeHandle, tableStyle } = useTable(state);

watch(
	() => route.path,
	() => {
		const sc = routeScopedUserType.value;
		if (sc) state.queryForm.userType = sc;
		else state.queryForm.userType = '';
		getDataList();
	},
	{ immediate: true },
);

const resetQuery = () => {
	queryRef.value?.resetFields();
	state.queryForm.gender = '';
	state.queryForm.nickname = '';
	state.queryForm.workCode = '';
	state.queryForm.status = undefined;
	state.queryForm.studentCollegeId = undefined;
	state.queryForm.studentMajorId = undefined;
	state.queryForm.studentGradeId = undefined;
	state.queryForm.studentClassId = undefined;
	state.queryForm.teacherCollegeId = undefined;
	state.queryForm.accountOrPhone = '';
	const sc = routeScopedUserType.value;
	state.queryForm.userType = sc || '';
	qCollegeOptions.value = [];
	qMajorOptions.value = [];
	qClassOptions.value = [];
	getDataList();
};

const handleSelectable = (row: any) => {
	return row.loginAccount !== 'admin';
};

const handleSelectionChange = (objs: { userId: string }[]) => {
	selectObjs.value = objs.map(({ userId }) => userId);
	multiple.value = !objs.length;
};

const handleDelete = async (ids: (string | number)[]) => {
	try {
		await useMessageBox().confirm(t('common.delConfirmText'));
	} catch {
		return;
	}
	try {
		await delCustomUser(ids);
		getDataList();
		useMessage().success(t('common.delSuccessText'));
	} catch (err: any) {
		useMessage().error(err.msg);
	}
};

const openAssignRoleDialog = async (row: any) => {
	roleDialog.visible = true;
	roleDialog.loading = true;
	roleDialog.userId = row.userId;
	roleDialog.userName = row.realName || row.nickname || row.loginAccount || String(row.userId);
	roleDialog.selectedRoleIds = [];
	try {
		const [rolesRes, assignedRes]: any = await Promise.all([listRole(), getCustomUserRoleIds(row.userId)]);
		const roleRows = Array.isArray(rolesRes?.data) ? rolesRes.data : [];
		roleDialog.roleOptions = roleRows
			.map((r: any) => {
				const id = String(r.roleId ?? r.id ?? '').trim();
				if (!id) return null;
				const roleName = String(r.roleName ?? r.name ?? id);
				const roleCode = String(r.roleCode ?? r.code ?? '');
				return { value: id, label: roleCode ? `${roleName} (${roleCode})` : roleName };
			})
			.filter(Boolean) as { label: string; value: string }[];
		const ids = Array.isArray(assignedRes?.data) ? assignedRes.data : [];
		roleDialog.selectedRoleIds = ids
			.map((v: any) => String(v ?? '').trim())
			.filter((v: string) => !!v);
	} catch (err: any) {
		useMessage().error(err?.msg || '加载角色失败');
		roleDialog.visible = false;
	} finally {
		roleDialog.loading = false;
	}
};

const submitAssignRoles = async () => {
	if (!roleDialog.userId) return;
	roleDialog.saving = true;
	try {
		await assignCustomUserRoles({
			userId: roleDialog.userId,
			roleIds: roleDialog.selectedRoleIds,
		});
		useMessage().success(t('common.optSuccessText'));
		roleDialog.visible = false;
	} catch (err: any) {
		useMessage().error(err?.msg || '保存失败');
	} finally {
		roleDialog.saving = false;
	}
};

const changeStatus = async (row: any) => {
	try {
		await patchCustomUserStatus({ userId: row.userId, status: row.status });
		useMessage().success(t('common.optSuccessText'));
	} catch (err: any) {
		useMessage().error(err.msg);
		getDataList(false);
	}
};

</script>

<style scoped>
	.query-line-break {
		width: 100%;
		height: 0;
	}

	/* 状态与类型样式 */
	.status-tag {
		display: inline-block;
		padding: 2px 8px;
		border-radius: 12px;
		font-size: 12px;
		color: #fff;
	}
	.status-normal { background: #28a745; } /* 绿色-正常 */
	.status-disabled { background: #e55353; } /* 红色-禁用 */

	.type-tag { display:inline-block; padding:2px 8px; border-radius:10px; color:#fff; font-size:12px }
	.type-student { background: #2d8cf0 } /* 学生-蓝 */
	.type-teacher { background: #ff8c42 } /* 教师-橙 */
	.type-admin { background: #7c4dff } /* 管理员-紫 */

	/* 详情弹窗 */
	.detail-row { margin: 6px 0; }
	.detail-json { max-height: 220px; overflow: auto; background:#f7f7f7; padding:10px; border-radius:4px; margin-top:12px }

	/* 按钮样式增强 */
	.el-table .el-button {
	  border-radius: 6px;
	  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.06);
	  padding: 4px 10px;
	  font-weight: 500;
	}
	.el-table .el-button[type='primary'] { background-image: linear-gradient(180deg,#4f90ff,#2d8cf0); border: none; }
	.el-table .el-button[type='warning'] { background-image: linear-gradient(180deg,#ffb74d,#ff8c42); border: none; color: #fff }
	.el-table .el-button[type='info'] { background-image: linear-gradient(180deg,#6fc1ff,#3aa0ff); border: none; color: #fff }
	.el-table .el-button[type='danger'] { background-image: linear-gradient(180deg,#ff8080,#e55353); border: none; color: #fff }
	.el-table .el-button .el-icon { margin-right: 6px }

	/* 操作按钮组 */
	.action-btns { display: flex; gap: 8px; align-items: center; }
	.action-btns .el-button { min-width: 86px; display: inline-flex; align-items: center; justify-content: center; }
	.action-btns .el-button[type='primary'] { padding: 6px 12px }
	.action-btns .el-button[type='warning'] { padding: 6px 12px }
	.action-btns .el-button[type='info'] { padding: 6px 12px }
	.action-btns .el-button[type='danger'] { padding: 6px 12px }

	/* 搜索区样式 */
	.search-block { border: 1px solid #f0f0f0; padding: 12px; border-radius: 8px; margin-bottom: 12px; background: #fff }
	.search-form .el-form-item { margin-right: 12px }
	.search-toolbar { display: flex; align-items: center; justify-content: space-between }
	.radio-group .el-radio-button { margin-right: 6px }

	/* 操作按钮 2x2 网格 */
	.action-grid { display: grid; grid-template-columns: repeat(2, auto); gap: 8px; align-items: center }
	.action-grid > div { display: flex }
	.action-grid .el-button { min-width: 88px; display: inline-flex; align-items: center; justify-content: center }

	/* 性别按钮样式 */
	.gender-buttons { display:flex; gap:8px }
	.gender-btn { border:1px solid #e6e6e6; background:#fff; padding:4px 10px; border-radius:6px; cursor:pointer; color:#333 }
	.gender-btn.male { color: #2d8cf0 }
	.gender-btn.female { color: #ff6fa6 }
	.gender-btn.active.male { background:#2d8cf0; color:#fff; border-color:transparent }
	.gender-btn.active.female { background:#ff6fa6; color:#fff; border-color:transparent }

	/* 状态点击切换 */
	.status-toggle { display:flex; gap:10px; align-items:center }
	.status-btn { display:flex; align-items:center; gap:8px; border:0; background:transparent; padding:4px 6px; cursor:pointer }
	.status-btn .dot { width:14px; height:14px; border-radius:50%; border:1px solid #ccc; display:inline-block }
	.dot-active-normal { background: #28a745; border-color: #28a745 }
	.dot-active-disabled { background: #e55353; border-color: #e55353 }
	.status-label { font-size:13px; color:#333 }

	/* 详情弹窗 */
	.detail-loading { display:flex; align-items:center; justify-content:center; min-height:160px }
	.spinner { width:36px; height:36px; border-radius:50%; border:4px solid rgba(0,0,0,0.08); border-top-color:#2d8cf0; animation: spin 1s linear infinite }
	@keyframes spin { to { transform: rotate(360deg) } }
	.detail-wrap { padding: 6px 2px }
	.detail-top { display:flex; gap:12px; align-items:center; margin-bottom:12px }
	.detail-avatar { width:84px; height:84px; border-radius:8px; background:#f5f5f5 }
	.detail-meta { display:flex; flex-direction:column }
	.detail-name { font-size:18px; font-weight:600 }
	.detail-sub { color:#666; margin-top:6px }
	.detail-type-status { margin-top:8px; display:flex; gap:8px; align-items:center }
	.detail-grid .detail-row { margin-bottom:8px }
</style>
