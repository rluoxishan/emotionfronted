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
						<el-input v-model="state.queryForm.accountOrPhone" :placeholder="$t('customUser.accountOrPhoneTip')" clearable class="query-input-account" />
					</el-form-item>
<!-- 学工号与性别对调：先显示学工号，再性别 -->
					<el-form-item :label="$t('customUser.workCode')" prop="workCode">
						<el-input v-model="state.queryForm.workCode" :placeholder="$t('customUser.queryWorkCodeTip')" clearable class="query-input-code" @keyup.enter="getDataList" />
					</el-form-item>

					<el-form-item :label="$t('customUser.realName')" prop="realName">
						<el-input v-model="state.queryForm.realName" :placeholder="$t('customUser.realNameTip')" clearable class="query-input-name" />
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
							<button type="button" class="status-btn" :class="{ active: state.queryForm.status === warningValue }" @click="toggleStatus(warningValue)">
								<i class="dot" :class="{ 'dot-active-warning': state.queryForm.status === warningValue }"></i>
								<span class="status-label">{{ warningLabel }}</span>
							</button>
						</div>
					</el-form-item>

					
					<div class="query-line-break"></div>
					<el-form-item
						v-if="showOrgSearchFilters"
						:label="$t('customUser.lblCollege')"
						prop="studentCollegeId"
					>
						<el-select
							v-model="state.queryForm.studentCollegeId"
							clearable
							filterable
							remote
							class="query-input-college"
							:placeholder="$t('customUser.queryCollegeTip')"
							:remote-method="remoteQueryCollege"
							:loading="qCollegeLoading"
							@visible-change="(v: boolean) => v && remoteQueryCollege('')"
							@change="onQueryCollegeChange"
						>
							<el-option v-for="o in qCollegeOptions" :key="o.value" :label="o.label" :value="o.value" />
						</el-select>
					</el-form-item>
					<el-form-item
						v-if="showOrgSearchFilters && (routeScopedUserType === 'student' || !routeScopedUserType)"
						:label="$t('customUser.majorId')"
						prop="studentMajorId"
					>
						<el-select
							v-model="state.queryForm.studentMajorId"
							clearable
							filterable
							remote
							class="query-input-major"
							:placeholder="$t('customUser.queryMajorTip')"
							:remote-method="remoteQueryMajor"
							:loading="qMajorLoading"
							:disabled="!state.queryForm.studentCollegeId"
							@visible-change="(v: boolean) => v && remoteQueryMajor('')"
							@change="onQueryMajorChange"
						>
							<el-option v-for="o in qMajorOptions" :key="o.value" :label="o.label" :value="o.value" />
						</el-select>
					</el-form-item>
					<el-form-item
						v-if="showOrgSearchFilters && (routeScopedUserType === 'student' || !routeScopedUserType)"
						:label="$t('customUser.classId')"
						prop="studentClassId"
					>
						<el-select
							v-model="state.queryForm.studentClassId"
							clearable
							filterable
							remote
							class="query-input-class"
							:placeholder="$t('customUser.queryClassTip')"
							:remote-method="remoteQueryClass"
							:loading="qClassLoading"
							:disabled="!state.queryForm.studentMajorId"
							@visible-change="(v: boolean) => v && remoteQueryClass('')"
						>
							<el-option v-for="o in qClassOptions" :key="o.value" :label="o.label" :value="o.value" />
						</el-select>
					</el-form-item>
					<!-- 只显示学院作为组织归属筛选 -->
					<div class="query-actions-row">
						<el-button icon="Search" type="primary" class="query-btn-soft" @click="getDataList">{{ $t('common.queryBtn') }}</el-button>
						<el-button icon="Refresh" class="reset-btn-soft" @click="resetQuery">{{ $t('common.resetBtn') }}</el-button>
					</div>
				</el-form>
			</div>
			<!-- end search-block -->
			<div class="middle-block">
				<span class="result-type-tip">{{ currentPageTypeLabel }}</span>
				<div class="middle-actions">
					<el-button v-auth="'custom_user_add'" icon="folder-add" type="primary" class="add-btn-soft" @click="userDialogRef.openDialog()">
						{{ $t('common.addBtn') }}
					</el-button>
					<el-button icon="Upload" type="primary" plain class="ml10 import-btn-soft" @click="openImportDialog">
						导入
					</el-button>
					<el-button icon="Download" plain class="ml10 export-btn-soft" @click="handleExport">
						导出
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
			</div>
			<div class="result-block">
				<el-table
					v-loading="state.loading"
					:data="state.dataList"
					:row-class-name="tableRowClassName"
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
				<!-- 隐藏手机号按要求，不再显示 -->
				<el-table-column :label="$t('customUser.status')" width="90" show-overflow-tooltip>
					<template #default="scope">
						<span :class="['status-tag', `status-${resolveStatusMeta(scope.row.status).key}`]">{{ resolveStatusMeta(scope.row.status).label }}</span>
					</template>
				</el-table-column>
				<el-table-column :label="$t('customUser.orgAffiliation')" min-width="240" show-overflow-tooltip>
					<template #default="scope">
						<span class="text-sm org-cell-text">{{ formatOrgCell(scope.row) }}</span>
					</template>
				</el-table-column>
				<!-- 创建时间已移除，不在列表显示 -->
				<el-table-column :label="$t('common.action')" width="300" fixed="right">
					<template #default="scope">
						<div class="action-grid">
							<div>
								<el-button size="small" type="primary" icon="view" @click="userDialogRef.openViewDialog(scope.row.userId)">
									详情/修改
								</el-button>
							</div>
							<div>
								<el-button v-auth="'custom_user_edit'" size="small" type="warning" icon="UserFilled" @click="openAssignRoleDialog(scope.row)">
									{{ $t('customUser.assignRoles') }}
								</el-button>
							</div>
							<div v-if="isTeacherRow(scope.row)">
								<el-button
									v-auth="'school_org_edit'"
									size="small"
									type="success"
									icon="School"
									@click="openAssignRoleDialog(scope.row, 'classes')"
								>
									{{ $t('customUser.headmasterClasses') }}
								</el-button>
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
				<el-table-column :label="$t('common.delBtn')" width="96" fixed="right">
					<template #default="scope">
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
					</template>
				</el-table-column>
				</el-table>
				<div class="result-pagination">
					<pagination v-bind="state.pagination" @current-change="currentChangeHandle" @size-change="sizeChangeHandle" />
				</div>
			</div>
		</div>

		<user-form ref="userDialogRef" @refresh="getDataList(false)" />

		<el-dialog v-model="importDialog.visible" title="批量导入用户" width="720px" :close-on-click-modal="false" destroy-on-close>
			<div class="import-grid">
				<div class="import-left">
					<div class="import-section-title">1）上传 Excel（与 zip 至少选一）</div>
					<el-upload
						:limit="1"
						:auto-upload="false"
						:show-file-list="true"
						accept=".xlsx"
						:on-change="onExcelChange"
						:on-remove="onExcelRemove"
						drag
					>
						<el-icon class="el-icon--upload"><UploadFilled /></el-icon>
						<div class="el-upload__text">将 .xlsx 拖到这里，或 <em>点击选择</em></div>
					</el-upload>
				</div>
				<div class="import-right">
					<div class="import-section-title">2）上传人脸照片 Zip（可选）</div>
					<el-upload
						:limit="1"
						:auto-upload="false"
						:show-file-list="true"
						accept=".zip"
						:on-change="onZipChange"
						:on-remove="onZipRemove"
						drag
					>
						<el-icon class="el-icon--upload"><UploadFilled /></el-icon>
						<div class="el-upload__text">将 .zip 拖到这里，或 <em>点击选择</em></div>
					</el-upload>
					<div class="import-switches">
						<el-switch v-model="importDialog.strictFaceMatch" />
						<span class="import-switch-label">严格匹配（zip 存在时，手机号找不到人脸则该行失败回滚）</span>
					</div>
					<div class="import-switches">
						<el-switch v-model="importDialog.dryRun" />
						<span class="import-switch-label">仅校验（dryRun，不落库不上传）</span>
					</div>
				</div>
			</div>

			<el-divider class="import-divider">导入要求（请按此准备文件）</el-divider>
			<div class="import-tips">
				<div class="tip-title">接口与参数</div>
				<div class="tip-line">- POST /admin/custom-user/import（multipart/form-data）</div>
				<div class="tip-line">- 表单字段：excel（.xlsx）、facesZip（.zip），至少传一个；仅 zip 时按手机号更新已存在用户人脸</div>
				<div class="tip-line">- Query：strictFaceMatch（默认 true）、dryRun（默认 false）</div>

				<div class="tip-title mt10">Excel 表头（第一行必须为英文列名）</div>
				<div class="tip-line">- 基础：userType, phone, password, realName, nickname, gender, birthday, status</div>
				<div class="tip-line">- 学生：collegeId, majorId, gradeId, enrollmentDate, classId, advisorId, studentCode</div>
				<div class="tip-line">- 教师：collegeId, position, teacherCode</div>
				<div class="tip-line">- 管理员：adminType, manageScope</div>

				<div class="tip-title mt10">zip 人脸命名规则（按手机号匹配）</div>
				<div class="tip-line">- 文件名：{phone}.jpg|jpeg|png|webp（允许有目录，按文件名最后一段匹配）</div>
				<div class="tip-line">- 同手机号多张：当前取第一张</div>
			</div>

			<template #footer>
				<span class="dialog-footer">
					<el-button :disabled="importDialog.uploading" @click="importDialog.visible = false">取消</el-button>
					<el-button type="primary" :loading="importDialog.uploading" @click="submitImport">开始导入</el-button>
				</span>
			</template>
		</el-dialog>

		<el-dialog
			v-model="importResultDialog.visible"
			:title="importResultDialog.title"
			width="640px"
			:close-on-click-modal="false"
			destroy-on-close
			class="import-result-dialog"
		>
			<div v-if="importResultDialog.summaryText" class="import-result-summary">{{ importResultDialog.summaryText }}</div>
			<el-alert
				v-if="!importResultDialog.failures.length && importResultDialog.failed > 0"
				type="warning"
				:closable="false"
				show-icon
				class="mb12"
				title="后端未返回逐行失败明细，请根据 Excel 与接口文档核对，或查看服务端日志。"
			/>
			<el-scrollbar v-else max-height="440px" class="import-fail-scrollbar">
				<ul class="import-fail-list">
					<li v-for="(item, idx) in importResultDialog.failures" :key="idx" class="import-fail-item">
						<div class="import-fail-head">
							<span class="import-fail-row">{{ item.rowLabel }}</span>
							<el-tag v-if="item.field" size="small" type="danger" effect="plain" class="import-fail-field">{{ item.field }}</el-tag>
						</div>
						<div class="import-fail-reason">{{ item.reason }}</div>
					</li>
				</ul>
			</el-scrollbar>
			<template #footer>
				<el-button type="primary" @click="closeImportResultDialog">知道了</el-button>
			</template>
		</el-dialog>

		<el-dialog
			v-model="roleDialog.visible"
			:title="roleDialog.showHeadmasterTab ? $t('customUser.headmasterDialogTitle') : $t('customUser.assignRolesTitle')"
			:width="roleDialog.showHeadmasterTab ? '720px' : '520px'"
			:close-on-click-modal="false"
			destroy-on-close
		>
			<el-form label-width="90px">
				<el-form-item :label="$t('customUser.realName')">
					<el-input :model-value="roleDialog.userName" disabled />
				</el-form-item>
				<el-tabs v-if="roleDialog.showHeadmasterTab" v-model="roleDialog.activeTab">
					<el-tab-pane :label="$t('customUser.headmasterTabRoles')" name="roles">
						<el-form-item :label="$t('sysuser.role')" label-width="90px" class="mt8">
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
								<el-option v-for="item in roleDialog.roleOptions" :key="item.value" :label="item.label" :value="item.value" />
							</el-select>
						</el-form-item>
					</el-tab-pane>
					<el-tab-pane :label="$t('customUser.headmasterTabClasses')" name="classes">
						<el-alert type="info" :closable="false" show-icon class="mb12">
							{{ $t('customUser.headmasterTabClassesHint') }}
						</el-alert>
						<div v-if="roleDialog.headmasterLoading" class="text-secondary text-sm">加载中…</div>
						<el-alert v-else-if="!roleDialog.teacherCollegeId" type="warning" :closable="false" show-icon>
							{{ $t('customUser.headmasterNoCollege') }}
						</el-alert>
						<el-alert v-else-if="!roleDialog.classCandidates.length" type="warning" :closable="false" show-icon>
							{{ $t('customUser.headmasterNoCandidates') }}
						</el-alert>
						<el-checkbox-group v-else v-model="roleDialog.selectedClassIds" class="headmaster-class-list">
							<el-checkbox v-for="c in roleDialog.classCandidates" :key="c.classId" :value="c.classId" class="headmaster-class-item">
								{{ c.className }}<span v-if="c.majorName" class="text-secondary">（{{ c.majorName }}）</span>
								<span
									v-if="c.headmasterName && c.headmasterUserId !== roleDialog.userId"
									class="text-secondary"
								>
									 · {{ c.headmasterName }}
								</span>
							</el-checkbox>
						</el-checkbox-group>
					</el-tab-pane>
				</el-tabs>
				<template v-else>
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
							<el-option v-for="item in roleDialog.roleOptions" :key="item.value" :label="item.label" :value="item.value" />
						</el-select>
						<div v-if="!roleDialog.loading && roleDialog.roleOptions.length === 0" class="text-info mt6">
							{{ $t('customUser.assignRolesEmpty') }}
						</div>
					</el-form-item>
				</template>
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
	</div>
</template>

<script lang="ts" name="systemUser" setup>
import {
	assignCustomUserRoles,
	customUserPage,
	delCustomUser,
	exportCustomUsers,
	getCustomUserDetails,
	getCustomUserRoleIds,
	importCustomUsers,
	patchCustomUserStatus,
} from '/@/api/admin/customUser';
import { list as listRole } from '/@/api/admin/role';
import {
	listClassHeadmasterCandidates,
	listHeadmasterClassesByTeacher,
	putClassHeadmaster,
	schoolOrgTree,
	schoolOrgGradeList,
} from '/@/api/admin/schoolOrgManage';
import { BasicTableProps, useTable } from '/@/hooks/table';
import { useMessage, useMessageBox } from '/@/hooks/message';
import { useDict } from '/@/hooks/dict';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { Session } from '/@/utils/storage';
import { useUserInfo } from '/@/stores/userInfo';
import type { UploadFile } from 'element-plus';
import { UploadFilled } from '@element-plus/icons-vue';
import { handleBlobFile } from '/@/utils/other';
const UserForm = defineAsyncComponent(() => import('./form.vue'));

const { t } = useI18n();
const $t = t;
const route = useRoute();
const { custom_user_type, custom_user_status, gender } = useDict('custom_user_type', 'custom_user_status', 'gender');

/** 子路由 /admin/user/student|teacher|admin 时锁定查询的用户类型 */
function routePathToUserScope(path: string): '' | 'student' | 'teacher' | 'admin' {
	const p = String(path || '').split('?')[0].toLowerCase();
	// 支持 /admin/custom-user/* 或 /admin/user/*，并兼容后续子路径
	if (/\/admin\/(user|custom-user)\/student(?:\/|$)/.test(p)) return 'student';
	if (/\/admin\/(user|custom-user)\/teacher(?:\/|$)/.test(p)) return 'teacher';
	if (/\/admin\/(user|custom-user)\/admin(?:\/|$)/.test(p)) return 'admin';
	return '';
}

const routeScopedUserType = computed(() => routePathToUserScope(route.path));
const showOrgSearchFilters = computed(() => {
	const scoped = String(routeScopedUserType.value || '').toLowerCase();
	const selected = String(state.queryForm.userType ?? '').toLowerCase();
	const selectedIsAdmin = selected === 'admin' || selected === '3' || selected.includes('admin') || selected.includes('管理员');
	if (scoped === 'admin') return false;
	if (selectedIsAdmin) return false;
	return true;
});

const userDialogRef = ref();
const queryRef = ref();
const showSearch = ref(true);
const selectObjs = ref([]) as any;
const multiple = ref(true);
type HeadmasterClassOption = {
	classId: number;
	className: string;
	majorName?: string;
	headmasterName?: string;
	headmasterUserId?: number;
};

const roleDialog = reactive({
	visible: false,
	loading: false,
	saving: false,
	userId: '' as string | number | '',
	userName: '',
	selectedRoleIds: [] as string[],
	roleOptions: [] as { label: string; value: string }[],
	showHeadmasterTab: false,
	activeTab: 'roles' as 'roles' | 'classes',
	teacherCollegeId: undefined as number | undefined,
	headmasterLoading: false,
	classCandidates: [] as HeadmasterClassOption[],
	selectedClassIds: [] as number[],
	initialClassIds: [] as number[],
});

const isTeacherRow = (row: any) => {
	const t = String(row?.userType ?? routeScopedUserType.value ?? '').toLowerCase();
	return t === 'teacher' || t === '2' || t.includes('teacher') || t.includes('教师');
};

const importDialog = reactive({
	visible: false,
	uploading: false,
	excelFile: null as File | null,
	facesZipFile: null as File | null,
	strictFaceMatch: true,
	dryRun: false,
});

type ImportFailRow = { rowLabel: string; field: string; reason: string };

const importResultDialog = reactive({
	visible: false,
	title: '导入失败明细',
	summaryText: '' as string,
	failed: 0,
	failures: [] as ImportFailRow[],
});

/** 从后端失败项中解析「Excel 物理行号」（表头为第 1 行，首条数据多为第 2 行） */
function pickPositiveExcelRow(f: any): number | null {
	const keys = ['rowNum', 'rowIndex', 'lineNum', 'line', 'excelRow', 'sheetRow'];
	for (const k of keys) {
		const n = Number(f?.[k]);
		if (Number.isFinite(n) && n > 0) return Math.trunc(n);
	}
	// `row` 易与列名、其它语义冲突，仅在为正数且 field 未占用「row」作列名时采用
	const rawField = String(f?.field ?? f?.column ?? '').trim().toLowerCase();
	if (rawField !== 'row') {
		const n = Number(f?.row);
		if (Number.isFinite(n) && n > 0) return Math.trunc(n);
	}
	return null;
}

/** 兼容多种后端返回结构，提取逐行失败原因 */
function normalizeImportFailures(raw: any): ImportFailRow[] {
	let root: any = raw;
	if (root?.data && typeof root.data === 'object' && !Array.isArray(root.data) && Array.isArray(root.data.failures)) {
		root = root.data;
	}
	if (root?.data && typeof root.data === 'object' && !Array.isArray(root.data) && Array.isArray(root.data.failures)) {
		root = root.data;
	}
	const list =
		root?.failures ??
		root?.failureList ??
		root?.failureDetails ??
		root?.errorList ??
		root?.errors ??
		(Array.isArray(root) ? root : null);
	if (!Array.isArray(list)) return [];
	return list.map((f: any, i: number) => {
		const excelRow = pickPositiveExcelRow(f);
		const rowLabel = excelRow != null ? `第 ${excelRow} 行` : `第 ${i + 1} 条失败`;
		let field = String(f?.field ?? f?.column ?? f?.fieldName ?? '').trim();
		if (field.toLowerCase() === 'row') field = '';
		const reason = String(f?.reason ?? f?.msg ?? f?.message ?? f?.error ?? f?.errorMsg ?? '失败').trim() || '失败';
		return { rowLabel, field, reason };
	});
}

const closeImportResultDialog = () => {
	importResultDialog.visible = false;
	importResultDialog.failures = [];
	importResultDialog.summaryText = '';
	importResultDialog.failed = 0;
};

const openImportDialog = () => {
	importDialog.visible = true;
	importDialog.uploading = false;
	importDialog.excelFile = null;
	importDialog.facesZipFile = null;
	importDialog.strictFaceMatch = true;
	importDialog.dryRun = false;
};

const onExcelChange = (file: UploadFile) => {
	importDialog.excelFile = (file as any)?.raw || null;
};
const onExcelRemove = () => {
	importDialog.excelFile = null;
};
const onZipChange = (file: UploadFile) => {
	importDialog.facesZipFile = (file as any)?.raw || null;
};
const onZipRemove = () => {
	importDialog.facesZipFile = null;
};

const submitImport = async () => {
	if (!importDialog.excelFile && !importDialog.facesZipFile) {
		useMessage().warning('请至少选择 Excel（.xlsx）或人脸 zip 其中之一');
		return;
	}
	importDialog.uploading = true;
	try {
		const fd = new FormData();
		if (importDialog.excelFile) fd.append('excel', importDialog.excelFile);
		if (importDialog.facesZipFile) fd.append('facesZip', importDialog.facesZipFile);
		const res: any = await importCustomUsers(fd, {
			strictFaceMatch: importDialog.strictFaceMatch,
			dryRun: importDialog.dryRun,
		});
		const data = res?.data ?? res;
		const total = data?.total ?? 0;
		const success = data?.success ?? 0;
		const failed = data?.failed ?? 0;
		const summaryLine = `共 ${total} 行，成功 ${success}，失败 ${failed}`;
		if (failed > 0 && success > 0) {
			useMessage().warning(`导入结束：${summaryLine}`);
		} else if (failed > 0 && success === 0) {
			useMessage().error(`导入失败：${summaryLine}`);
		} else {
			useMessage().success(`导入完成：${summaryLine}`);
		}
		if (failed > 0) {
			const failures = normalizeImportFailures(data).slice(0, 500);
			importResultDialog.title = failed === total ? '导入失败明细' : '部分行导入失败';
			importResultDialog.summaryText = summaryLine;
			importResultDialog.failed = failed;
			importResultDialog.failures = failures;
			importResultDialog.visible = true;
		}
		if (success > 0) {
			importDialog.visible = false;
			getDataList(false);
		}
	} catch (err: any) {
		useMessage().error(err?.msg || '导入失败');
	} finally {
		importDialog.uploading = false;
	}
};

const parseExportErrorMessage = async (err: any): Promise<string> => {
	if (err?.msg) return String(err.msg);
	if (err?.data?.msg) return String(err.data.msg);
	// axios 拦截器可能把 error.response.data 直接 reject 出来；blob 场景下常为 JSON 错误体
	if (err instanceof Blob) {
		try {
			const t = await err.text();
			const j = JSON.parse(t);
			if (j?.msg) return String(j.msg);
			if (j?.message) return String(j.message);
		} catch {
			/* ignore */
		}
		return '导出失败（服务器返回异常，请查看后端日志）';
	}
	return '导出失败';
};

const handleExport = () => {
	if (!selectObjs.value?.length) {
		useMessage().warning('请先勾选需要导出的用户');
		return;
	}
	const raw: Record<string, any> = { ...(state.queryForm as any) };
	if (routeScopedUserType.value) raw.userType = routeScopedUserType.value;
	const q = mapCustomUserQueryToBackend(raw);
	for (const k of Object.keys(q)) {
		if (q[k] === '' || q[k] === null || q[k] === undefined) delete q[k];
	}
	q.userIds = [...selectObjs.value];

	const ts = new Date();
	const yyyy = String(ts.getFullYear());
	const mm = String(ts.getMonth() + 1).padStart(2, '0');
	const dd = String(ts.getDate()).padStart(2, '0');
	const scope = routeScopedUserType.value ? currentPageTypeLabel.value : '用户';
	const fileName = `${scope}导出_${yyyy}${mm}${dd}.xlsx`;

	exportCustomUsers(q)
		.then((blob: any) => handleBlobFile(blob, fileName))
		.catch(async (err: any) => {
			const msg = await parseExportErrorMessage(err);
			useMessage().error(msg);
		});
};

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
const warningOption = computed(
	() => findDictOption(custom_user_status, (o: any) => String(o?.label || '').includes('预警') || String(o?.label || '').includes('关注') || String(o?.value) === '2')
);
const normalValue = computed(() => (normalOption.value ? (normalOption.value.value ?? normalOption.value) : 1));
const disabledValue = computed(() => (disabledOption.value ? (disabledOption.value.value ?? disabledOption.value) : 0));
const warningValue = computed(() => (warningOption.value ? (warningOption.value.value ?? warningOption.value) : 2));
// 强制使用中文标签，避免依赖字典翻译导致显示不一致
const normalLabel = computed(() => '正常');
const disabledLabel = computed(() => '禁用');
const warningLabel = computed(() => '预警');

const resolveStatusMeta = (status: any): { key: 'normal' | 'disabled' | 'warning'; label: string } => {
	const s = String(status ?? '');
	if (s === String(normalValue.value)) return { key: 'normal', label: normalLabel.value };
	if (s === String(disabledValue.value)) return { key: 'disabled', label: disabledLabel.value };
	if (s === String(warningValue.value)) return { key: 'warning', label: warningLabel.value };
	return { key: 'warning', label: warningLabel.value };
};

const toggleStatus = (v: any) => {
	const cur = state.queryForm.status;
	if (String(cur) === String(v)) state.queryForm.status = undefined;
	else state.queryForm.status = Number(v);
	// 立即搜索以应用筛选
	try { getDataList(); } catch { }
};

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

/** 与列表请求 customUserPage 一致：将查询表单映射为后端 CustomUserPageQuery 可绑定的字段 */
function mapCustomUserQueryToBackend(params: Record<string, any>) {
	const p = { ...params };
	if (p.workCode) {
		const codeKeyword = String(p.workCode).trim();
		p.code = codeKeyword;
		p.keyword = codeKeyword;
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
	return p;
}

const pageListWithOrg = async (params: any) => {
	await ensureDataScopeLoaded();
	const rawCurrent = Number(params.current ?? 1);
	const rawSize = Number(params.size ?? 10);
	const selectedCollege = params.studentCollegeId;
	const selectedMajor = params.studentMajorId;
	const selectedClass = params.studentClassId;
	const extraFilters = {
		gender: params.gender,
		status: params.status,
		workCode: params.workCode,
	};
	const p = mapCustomUserQueryToBackend(params);

	const needOrgFilter =
		(selectedCollege != null && selectedCollege !== '') ||
		(selectedMajor != null && selectedMajor !== '') ||
		(selectedClass != null && selectedClass !== '');
	const needWorkCodeFilter = !!String(extraFilters.workCode || '').trim();
	const needFrontFilter = needOrgFilter || dataScope.enabled || needWorkCodeFilter;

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

/** 学院/专业/班级走前端筛选时，性别/学工号/状态在后端可能未生效，这里再滤一层 */
const applyExtraQueryFilters = (
	rows: any[],
	filters: { gender?: any; status?: any; workCode?: string }
) => {
	let list = rows;
	const g = filters.gender;
	if (g !== '' && g != null && g !== undefined) {
		list = list.filter((r) => String(r.gender ?? '') === String(g));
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

const loadHeadmasterClassPanel = async (userId: string | number) => {
	roleDialog.headmasterLoading = true;
	roleDialog.teacherCollegeId = undefined;
	roleDialog.classCandidates = [];
	roleDialog.selectedClassIds = [];
	roleDialog.initialClassIds = [];
	try {
		const detailRes: any = await getCustomUserDetails(userId);
		const d = detailRes?.data ?? {};
		const ti = d.teacherInfo ?? d.teacher ?? {};
		const collegeId = Number(ti.collegeId ?? d.collegeId ?? d.teacherCollegeId);
		if (!Number.isFinite(collegeId) || collegeId <= 0) {
			return;
		}
		roleDialog.teacherCollegeId = collegeId;
		const [candRes, mineRes]: any = await Promise.all([
			listClassHeadmasterCandidates(collegeId),
			listHeadmasterClassesByTeacher(userId),
		]);
		const cands = Array.isArray(candRes?.data) ? candRes.data : [];
		roleDialog.classCandidates = cands
			.map((c: any) => ({
				classId: Number(c.classId ?? c.id),
				className: String(c.className ?? c.name ?? ''),
				majorName: c.majorName ? String(c.majorName) : '',
				headmasterName: c.headmasterName ? String(c.headmasterName) : undefined,
				headmasterUserId:
					c.headmasterUserId != null && c.headmasterUserId !== '' ? Number(c.headmasterUserId) : undefined,
			}))
			.filter((c: HeadmasterClassOption) => Number.isFinite(c.classId) && c.classId > 0);
		const mine = Array.isArray(mineRes?.data) ? mineRes.data : [];
		const ids = mine
			.map((c: any) => Number(c.id ?? c.classId))
			.filter((id: number) => Number.isFinite(id) && id > 0);
		roleDialog.initialClassIds = [...ids];
		roleDialog.selectedClassIds = [...ids];
	} catch (err: any) {
		useMessage().error(err?.msg || '加载班主任班级失败');
	} finally {
		roleDialog.headmasterLoading = false;
	}
};

const openAssignRoleDialog = async (row: any, initialTab: 'roles' | 'classes' = 'roles') => {
	roleDialog.visible = true;
	roleDialog.loading = true;
	roleDialog.showHeadmasterTab = isTeacherRow(row);
	roleDialog.activeTab = roleDialog.showHeadmasterTab && initialTab === 'classes' ? 'classes' : 'roles';
	roleDialog.userId = row.userId;
	roleDialog.userName = row.realName || row.nickname || row.loginAccount || String(row.userId);
	roleDialog.selectedRoleIds = [];
	try {
		const tasks: Promise<any>[] = [listRole(), getCustomUserRoleIds(row.userId)];
		if (roleDialog.showHeadmasterTab) {
			roleDialog.headmasterLoading = true;
		}
		const results = await Promise.all(tasks);
		const rolesRes = results[0];
		const assignedRes = results[1];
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
		roleDialog.selectedRoleIds = ids.map((v: any) => String(v ?? '').trim()).filter((v: string) => !!v);
		if (roleDialog.showHeadmasterTab) {
			await loadHeadmasterClassPanel(row.userId);
		}
	} catch (err: any) {
		useMessage().error(err?.msg || '加载失败');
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
		if (roleDialog.showHeadmasterTab && roleDialog.teacherCollegeId) {
			const uid = roleDialog.userId;
			const selected = new Set(roleDialog.selectedClassIds);
			const initial = new Set(roleDialog.initialClassIds);
			for (const cid of initial) {
				if (!selected.has(cid)) {
					await putClassHeadmaster({ classId: cid, teacherUserId: null });
				}
			}
			for (const cid of selected) {
				if (!initial.has(cid)) {
					await putClassHeadmaster({ classId: cid, teacherUserId: uid });
				}
			}
		}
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

const tableRowClassName = ({ row }: { row: any }) => {
	const g = String(row?.gender ?? '').trim().toLowerCase();
	if (g === '2' || g === '女' || g === 'female' || g === 'f') return 'custom-user-row-female';
	if (g === '1' || g === '0' || g === '男' || g === 'male' || g === 'm') return 'custom-user-row-male';
	return '';
};

const currentPageTypeLabel = computed(() => {
	const scoped = String(routeScopedUserType.value || '').toLowerCase();
	if (scoped === 'student') return '学生';
	if (scoped === 'teacher') return '教师';
	if (scoped === 'admin') return '管理员';
	return '用户管理';
});

</script>

<style scoped>
	.query-line-break {
		width: 100%;
		height: 0;
	}

	/* 状态与类型样式 */
	.status-tag {
		display: inline-block;
		padding: 2px 9px;
		border-radius: 12px;
		font-size: 12px;
		border: 1px solid transparent;
	}
	.status-normal { color: #2e7d32; background: #e8f5e9; border-color: #c8e6c9; } /* 柔薄荷绿 */
	.status-disabled { color: #c62828; background: #ffebee; border-color: #ffcdd2; } /* 柔珊瑚粉 */
	.status-warning { color: #e1822f; background: #fff3e0; border-color: #ffe0b2; } /* 预警/关注 */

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
	.search-block {
		border: 1px solid #f3e6ca;
		padding: 14px 14px 10px;
		border-radius: 10px;
		margin-bottom: 12px;
		background: linear-gradient(180deg, #fffef9 0%, #fffbf3 100%);
		box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
	}
	.result-block {
		border: 1px solid #f2e7ce;
		border-radius: 10px;
		padding: 0;
		background: #fffcf5;
		box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
		overflow: hidden;
	}
	.middle-block {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: nowrap;
		gap: 12px;
		margin-bottom: 10px;
		padding: 8px 12px;
		border: 1px solid #f2e7ce;
		border-radius: 10px;
		background: #fffdf6;
		box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
	}
	.middle-actions {
		display: inline-flex;
		align-items: center;
		flex: 0 0 auto;
		white-space: nowrap;
	}
	.import-btn-soft {
		border-color: rgba(77, 150, 255, 0.35);
		color: #2d7cff;
		background: rgba(77, 150, 255, 0.06);
	}
	.import-btn-soft:hover,
	.import-btn-soft:focus {
		background: rgba(77, 150, 255, 0.12);
		border-color: rgba(77, 150, 255, 0.55);
	}
	.export-btn-soft {
		border-color: rgba(120, 120, 120, 0.25);
		color: #4a4a4a;
		background: rgba(120, 120, 120, 0.06);
	}
	.export-btn-soft:hover,
	.export-btn-soft:focus {
		background: rgba(120, 120, 120, 0.12);
		border-color: rgba(120, 120, 120, 0.35);
	}

	.import-grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 14px;
	}
	.import-section-title {
		font-size: 14px;
		font-weight: 700;
		color: #2b2b2b;
		margin-bottom: 8px;
	}
	.import-switches {
		display: flex;
		align-items: center;
		gap: 10px;
		margin-top: 10px;
	}
	.import-switch-label {
		font-size: 12px;
		color: #666;
	}
	.import-divider {
		margin: 16px 0 10px;
	}
	.import-tips {
		background: linear-gradient(180deg, rgba(250, 252, 255, 0.9), rgba(248, 250, 255, 0.9));
		border: 1px solid rgba(77, 150, 255, 0.18);
		border-radius: 10px;
		padding: 12px 14px;
	}
	.tip-title {
		font-weight: 700;
		color: #2b2b2b;
		margin: 6px 0;
	}
	.tip-line {
		font-size: 12px;
		color: #555;
		line-height: 1.7;
		white-space: pre-wrap;
	}
	.mt10 {
		margin-top: 10px;
	}

	.import-result-summary {
		font-size: 14px;
		color: #303133;
		margin-bottom: 12px;
		padding: 10px 12px;
		background: #fef0f0;
		border: 1px solid #fde2e2;
		border-radius: 8px;
	}
	.import-fail-scrollbar {
		border: 1px solid #ebeef5;
		border-radius: 8px;
	}
	.import-fail-list {
		list-style: none;
		margin: 0;
		padding: 8px 0;
	}
	.import-fail-item {
		padding: 10px 14px;
		border-bottom: 1px solid #f0f0f0;
	}
	.import-fail-item:last-child {
		border-bottom: none;
	}
	.import-fail-head {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-bottom: 6px;
	}
	.import-fail-row {
		font-weight: 600;
		color: #c45656;
		font-size: 13px;
	}
	.import-fail-reason {
		font-size: 13px;
		color: #606266;
		line-height: 1.55;
		word-break: break-word;
	}
	.mb12 {
		margin-bottom: 12px;
	}

	.result-type-tip {
		display: inline-flex;
		align-items: center;
		flex: 0 0 auto;
		padding: 6px 12px;
		border-radius: 6px;
		font-size: 14px;
		font-weight: 600;
		color: #9b7241;
		background: #fff7e8;
		border: 1px solid #f2e2bf;
	}
	.result-block :deep(.el-table) {
		width: 100%;
		background: #fffcf5;
	}
	.result-block :deep(.el-table__inner-wrapper)::before {
		height: 0;
	}
	.result-block :deep(.el-table th.el-table__cell) {
		background: #fff8ea;
	}
	.result-pagination {
		padding: 12px;
		background: #fffcf5;
	}
	.search-form {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
	}
	.search-form .el-form-item { margin-right: 12px }
	.search-form :deep(.el-form-item__content) {
		min-height: 32px;
		display: inline-flex;
		align-items: center;
	}
	.search-form .query-actions-row {
		display: flex;
		margin-left: auto;
		flex: 0 0 auto;
		white-space: nowrap;
		gap: 10px;
	}
	.query-btn-soft {
		background: linear-gradient(180deg, #6f95ea, #5f86df);
		border: 1px solid #5f86df;
		color: #f7fbff;
		box-shadow: 0 3px 10px rgba(95, 134, 223, 0.24);
	}
	.query-btn-soft:hover,
	.query-btn-soft:focus {
		background: linear-gradient(180deg, #7ea1ef, #6d93e6);
		border-color: #6d93e6;
		color: #ffffff;
	}
	.reset-btn-soft {
		border-color: #cfdaef;
		color: #4a6282;
		background: #f5f9ff;
	}
	.reset-btn-soft:hover,
	.reset-btn-soft:focus {
		border-color: #bfd0ef;
		color: #3f5978;
		background: #edf4ff;
	}
	.add-btn-soft {
		background: linear-gradient(180deg, #87a8ee, #789ae6);
		border: 1px solid #789ae6;
		color: #f8fbff;
		box-shadow: 0 3px 10px rgba(120, 154, 230, 0.22);
	}
	.add-btn-soft:hover,
	.add-btn-soft:focus {
		background: linear-gradient(180deg, #94b2f1, #84a6ea);
		border-color: #84a6ea;
		color: #ffffff;
	}
	.radio-group .el-radio-button { margin-right: 6px }
	.query-input-account { width: 180px; }
	.query-input-code { width: 130px; }
	.query-input-name { width: 120px; }
	.query-input-college { width: 150px; }
	.query-input-major { width: 150px; }
	.query-input-class { width: 150px; }

	/* 操作按钮 2x2 网格 */
	.action-grid { display: grid; grid-template-columns: repeat(2, auto); gap: 8px; align-items: center }
	.action-grid > div { display: flex }
	.action-grid .el-button {
		min-width: 86px;
		padding-left: 8px;
		padding-right: 8px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
	}

	.result-block :deep(.el-table th.el-table__cell),
	.result-block :deep(.el-table td.el-table__cell),
	.result-block :deep(.el-table .cell) {
		font-family: "PingFang SC", "Microsoft YaHei UI", "Noto Sans SC", sans-serif;
	}
	.result-block :deep(.el-table .el-table__cell) {
		padding-top: 11px;
		padding-bottom: 11px;
	}
	.result-block :deep(.el-table__body tr:nth-child(2n) td.el-table__cell) {
		background: #f5f5f5;
	}
	.result-block :deep(.el-table__body tr:hover > td.el-table__cell) {
		background: #dbeafe !important;
		transition: background-color 0.12s ease;
	}
	.org-cell-text {
		font-family: "Source Han Sans SC", "PingFang SC", "Microsoft YaHei UI", sans-serif;
		letter-spacing: 0.2px;
	}
	.result-block :deep(.el-table th.el-table__cell) {
		font-weight: 600;
	}

	/* 性别按钮样式 */
	.gender-buttons { display:flex; gap:8px; height:32px; align-items:center }
	.gender-btn { border:1px solid #e6e6e6; background:#fff; padding:4px 10px; border-radius:6px; cursor:pointer; color:#333 }
	.gender-btn.male { color: #2d8cf0 }
	.gender-btn.female { color: #ff6fa6 }
	.gender-btn.active.male { background:#2d8cf0; color:#fff; border-color:transparent }
	.gender-btn.active.female { background:#ff6fa6; color:#fff; border-color:transparent }

	/* 状态点击切换 */
	.status-toggle { display:flex; gap:10px; align-items:center; height:32px }
	.status-btn { display:flex; align-items:center; gap:8px; border:0; background:transparent; padding:4px 6px; cursor:pointer }
	.status-btn .dot { width:14px; height:14px; border-radius:50%; border:1px solid #ccc; display:inline-block }
	.dot-active-normal { background: #81c784; border-color: #81c784 }
	.dot-active-disabled { background: #ef9a9a; border-color: #ef9a9a }
	.dot-active-warning { background: #ffb74d; border-color: #ffb74d }
	.status-label { font-size:13px; color:#333 }

	:deep(.el-table .custom-user-row-male td.el-table__cell) {
		background: #f9fcff !important;
	}
	:deep(.el-table .custom-user-row-female td.el-table__cell) {
		background: #fffafc !important;
	}
	:deep(.el-table .custom-user-row-male:hover td.el-table__cell) {
		background: #cfe3ff !important;
	}
	:deep(.el-table .custom-user-row-female:hover td.el-table__cell) {
		background: #bfdbfe !important;
	}
	.headmaster-class-list {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		max-height: 320px;
		overflow-y: auto;
	}
	.headmaster-class-item {
		margin: 4px 0;
	}
</style>
