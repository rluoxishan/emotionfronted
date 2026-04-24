<template>
	<div class="system-user-dialog-container">
		<el-dialog :close-on-click-modal="false" :title="dialogTitle" draggable v-model="visible" width="800px" class="user-detail-dialog">
			<template v-if="isViewMode">
				<div v-loading="loading" class="detail-wrap">
					<div class="detail-top">
						<el-image v-if="viewAvatar" :src="viewAvatar" fit="cover" class="form-avatar" />
						<div v-else class="no-face-box">暂无人脸信息</div>
						<div class="detail-meta">
							<div class="detail-name">
								{{ dataForm.realName || '—' }}
								<span class="detail-identity">（{{ getUserTypeLabel(dataForm.userType) }}身份）</span>
							</div>
							<div class="detail-sub">
								{{ $t('customUser.loginAccount') }}：{{ dataForm.loginAccount || '—' }}
								<span :class="['detail-account-status', accountStatusClass]">（账号{{ getStatusLabel(dataForm.status) }}）</span>
							</div>
						</div>
						<div class="detail-actions">
							<el-button
								type="primary"
								plain
								class="emotion-record-btn"
								:disabled="!dataForm.id"
								@click="openEmotionRecordDialog"
							>
								查看情绪识别记录
							</el-button>
						</div>
					</div>
					<div class="detail-block">
						<div class="section-title">基础信息</div>
						<el-row :gutter="12">
							<el-col :span="12">
								<div class="detail-row"><strong>真实姓名：</strong>{{ dataForm.realName || '—' }}</div>
							</el-col>
							<el-col :span="12">
								<div class="detail-row"><strong>性别：</strong>{{ getGenderLabel(dataForm.gender) }}</div>
							</el-col>
						</el-row>
						<el-row :gutter="12">
							<el-col :span="12">
								<div class="detail-row"><strong>昵称：</strong>{{ dataForm.nickname || '—' }}</div>
							</el-col>
							<el-col :span="12">
								<div class="detail-row"><strong>生日：</strong>{{ dataForm.birthday || '—' }}</div>
							</el-col>
						</el-row>
					</div>

					<div class="detail-block">
						<div class="section-title">扩展信息</div>
						<el-row :gutter="12">
							<el-col :span="12">
								<div class="detail-row"><strong>邮箱：</strong>{{ dataForm.email || '—' }}</div>
							</el-col>
							<el-col :span="12">
								<div class="detail-row"><strong>最后登录：</strong>{{ profileData?.base?.lastLoginTime ?? '—' }}</div>
								<div class="detail-row"><strong>最后登录IP：</strong>{{ profileData?.base?.lastLoginIp ?? '—' }}</div>
								<div class="detail-row"><strong>创建时间：</strong>{{ profileData?.base?.createTime ?? '—' }}</div>
								<div class="detail-row"><strong>更新时间：</strong>{{ profileData?.base?.updateTime ?? '—' }}</div>
							</el-col>
						</el-row>
					</div>

					<template v-if="dataForm.userType === 'student'">
						<div class="detail-block">
							<div class="section-title">{{ $t('customUser.sectionStudent') }}</div>
							<el-row :gutter="12">
								<el-col :span="12">
									<div class="detail-row"><strong>学生学号：</strong>{{ dataForm.studentCode || '—' }}</div>
									<div class="detail-row"><strong>学院：</strong>{{ collegeLabel(dataForm.collegeId) }}</div>
									<div class="detail-row"><strong>专业：</strong>{{ majorLabel(dataForm.majorId) }}</div>
								</el-col>
								<el-col :span="12">
									<div class="detail-row"><strong>年级：</strong>{{ gradeLabel(dataForm.gradeId) }}</div>
									<div class="detail-row"><strong>班级：</strong>{{ classLabel(dataForm.classId) }}</div>
									<div class="detail-row"><strong>入学日期：</strong>{{ dataForm.enrollmentDate || '—' }}</div>
								</el-col>
							</el-row>
						</div>
					</template>

					<template v-if="dataForm.userType === 'teacher'">
						<div class="detail-block">
							<div class="section-title">{{ $t('customUser.sectionTeacher') }}</div>
							<el-row :gutter="12">
								<el-col :span="12">
									<div class="detail-row"><strong>教职工号：</strong>{{ dataForm.teacherCode || '—' }}</div>
								</el-col>
								<el-col :span="12">
									<div class="detail-row"><strong>教师学院：</strong>{{ collegeLabel(dataForm.teacherCollegeId) }}</div>
									<div class="detail-row"><strong>职称：</strong>{{ teacherTitleLabel(dataForm.position) }}</div>
								</el-col>
							</el-row>
						</div>
					</template>

					<template v-if="dataForm.userType === 'admin'">
						<div class="detail-block">
							<div class="section-title">{{ $t('customUser.sectionAdmin') }}</div>
							<el-row :gutter="12">
								<el-col :span="12">
									<div class="detail-row"><strong>管理员工号：</strong>{{ dataForm.teacherCode || '—' }}</div>
									<div class="detail-row"><strong>管理员类型：</strong>{{ adminTypeLabel(dataForm.adminType) }}</div>
								</el-col>
								<el-col :span="12">
									<div class="detail-row"><strong>管理范围：</strong>{{ dataForm.manageScope || '—' }}</div>
								</el-col>
							</el-row>
						</div>
					</template>
				</div>
			</template>

			<template v-else>
				<el-form :model="dataForm" :rules="dataRules" label-width="100px" ref="dataFormRef" v-loading="loading">
				<el-row :gutter="20">
					<el-col :span="24" class="mb16">
						<el-form-item :label="$t('customUser.userType')" prop="userType">
							<el-radio-group v-model="dataForm.userType" :disabled="!!dataForm.id" @change="onUserTypeChange">
								<el-radio v-if="showStudentTypeRadio" border :value="'student'">{{ $t('customUser.typeStudent') }}</el-radio>
								<el-radio v-if="showTeacherTypeRadio" border :value="'teacher'">{{ $t('customUser.typeTeacher') }}</el-radio>
								<el-radio v-if="showAdminTypeRadio" border :value="'admin'">{{ $t('customUser.typeAdmin') }}</el-radio>
							</el-radio-group>
						</el-form-item>
					</el-col>
					<!-- 头像预览与修改（人脸展示优先使用 faceUrl，兼容 avatarUrl） -->
					<el-col :span="24" class="mb16">
						<div style="display:flex;align-items:center;gap:12px">
							<el-image
								v-if="localFacePreview || dataForm.faceUrl || dataForm.avatarUrl"
								:src="localFacePreview || dataForm.faceUrl || dataForm.avatarUrl"
								fit="cover"
								class="form-avatar"
								style="width:84px;height:84px;border-radius:6px"
							/>
							<div v-else class="no-face-box">暂无人脸信息</div>
							<div>
								<el-button type="primary" class="face-action-btn" :loading="faceUploading" :disabled="faceUploading" @click="triggerAvatarInput">上传人脸信息</el-button>
								<div class="mt6 text-muted">（选择本地图片仅用于预览，保存后需后端上传）</div>
							</div>
							<input ref="avatarInput" type="file" accept="image/*" style="display:none" @change="onAvatarSelected" />
						</div>
					</el-col>
					<el-col v-if="!dataForm.id" :span="24" class="mb16">
						<el-form-item :label="$t('sysuser.password')" prop="password">
							<el-input
								v-model="dataForm.password"
								clearable
								type="password"
								show-password
								:placeholder="dataForm.id ? $t('customUser.passwordPlaceholderEdit') : $t('customUser.passwordPlaceholderAdd')"
							/>
						</el-form-item>
					</el-col>

					<el-col :span="24" class="section-gap">
						<div class="section-title">基础信息</div>
					</el-col>
					<el-col :span="12" class="mb16">
						<el-form-item :label="dataForm.id ? $t('customUser.accountOrPhone') : $t('customUser.phoneAsLogin')" prop="phone">
							<el-input v-model="dataForm.phone" clearable :placeholder="$t('customUser.phoneInputTip')" />
						</el-form-item>
					</el-col>
					<el-col :span="12" class="mb16">
						<el-form-item :label="$t('customUser.realName')" prop="realName">
							<el-input v-model="dataForm.realName" clearable />
						</el-form-item>
					</el-col>
					<el-col :span="12" class="mb16">
						<el-form-item :label="$t('sysuser.nickname')" prop="nickname">
							<el-input v-model="dataForm.nickname" clearable />
						</el-form-item>
					</el-col>
					<el-col :span="12" class="mb16">
						<el-form-item :label="$t('customUser.gender')" prop="gender">
							<el-select v-model="dataForm.gender" class="w100" clearable>
								<el-option v-for="item in gender" :key="item.value" :label="item.label" :value="Number(item.value)" />
							</el-select>
						</el-form-item>
					</el-col>

					<el-col :span="24" class="section-gap">
						<div class="section-title">扩展信息</div>
					</el-col>
					<el-col :span="12" class="mb16">
						<el-form-item :label="$t('sysuser.email')" prop="email">
							<el-input v-model="dataForm.email" clearable />
						</el-form-item>
					</el-col>
					<el-col :span="12" class="mb16">
						<el-form-item :label="$t('customUser.birthday')" prop="birthday">
							<el-date-picker v-model="dataForm.birthday" class="w100" type="date" value-format="YYYY-MM-DD" />
						</el-form-item>
					</el-col>
					<el-col :span="12" class="mb16">
						<el-form-item :label="$t('customUser.status')" prop="status">
							<el-select v-model="dataForm.status" class="w100">
								<el-option v-for="item in custom_user_status" :key="item.value" :label="item.label" :value="Number(item.value)" />
							</el-select>
						</el-form-item>
					</el-col>
				</el-row>

				<template v-if="dataForm.userType === 'student'">
					<div class="section-title">{{ $t('customUser.sectionStudent') }}</div>
					<el-row :gutter="20">
						<el-col :span="12" class="mb16">
							<el-form-item :label="$t('customUser.studentCode')" prop="studentCode">
								<el-input
									v-model="dataForm.studentCode"
									:disabled="!dataForm.id"
									:placeholder="!dataForm.id ? '后端自动生成（可选）' : ''"
									:class="{ 'auto-gray-input': !dataForm.id }"
									clearable
								/>
							</el-form-item>
						</el-col>
						<el-col :span="12" class="mb16">
							<el-form-item :label="$t('customUser.collegeId')" prop="collegeId">
								<el-select
									v-model="dataForm.collegeId"
									filterable
									remote
									clearable
									class="w100"
									:loading="collegeLoading"
									:remote-method="remoteCollege"
									:placeholder="$t('customUser.queryCollegeTip')"
									@visible-change="(v: boolean) => v && remoteCollege('')"
									@change="onStudentCollegeChange"
								>
									<el-option v-for="o in collegeOptions" :key="o.value" :label="o.label" :value="o.value" />
								</el-select>
							</el-form-item>
						</el-col>
						<el-col :span="12" class="mb16">
							<el-form-item :label="$t('customUser.majorId')" prop="majorId">
								<el-select
									v-model="dataForm.majorId"
									filterable
									remote
									clearable
									class="w100"
									:disabled="!dataForm.collegeId"
									:loading="majorLoading"
									:remote-method="remoteMajor"
									:placeholder="$t('customUser.queryMajorTip')"
									@visible-change="(v: boolean) => v && remoteMajor('')"
									@change="onStudentMajorChange"
								>
									<el-option v-for="o in majorOptions" :key="o.value" :label="o.label" :value="o.value" />
								</el-select>
							</el-form-item>
						</el-col>
						<el-col :span="12" class="mb16">
							<el-form-item :label="$t('customUser.gradeId')" prop="gradeId">
								<el-select
									v-model="dataForm.gradeId"
									filterable
									remote
									clearable
									class="w100"
									:disabled="!dataForm.majorId"
									:loading="gradeLoading"
									:remote-method="remoteGrade"
									:placeholder="$t('customUser.gradeId')"
									@visible-change="(v: boolean) => v && remoteGrade('')"
								>
									<el-option v-for="o in gradeOptions" :key="o.value" :label="o.label" :value="o.value" />
								</el-select>
							</el-form-item>
						</el-col>
						<el-col :span="12" class="mb16">
							<el-form-item :label="$t('customUser.classId')" prop="classId">
								<el-select
									v-model="dataForm.classId"
									filterable
									remote
									clearable
									class="w100"
									:disabled="!dataForm.majorId"
									:loading="classLoading"
									:remote-method="remoteClass"
									:placeholder="$t('customUser.queryClassTip')"
									@visible-change="(v: boolean) => v && remoteClass('')"
								>
									<el-option v-for="o in classOptions" :key="o.value" :label="o.label" :value="o.value" />
								</el-select>
							</el-form-item>
						</el-col>
						<el-col :span="12" class="mb16">
							<el-form-item :label="$t('customUser.advisorId')" prop="advisorId">
								<el-input-number v-model="dataForm.advisorId" class="w100" :controls="false" />
							</el-form-item>
						</el-col>
						<el-col :span="12" class="mb16">
							<el-form-item :label="$t('customUser.enrollmentDate')" prop="enrollmentDate">
								<el-date-picker v-model="dataForm.enrollmentDate" class="w100" type="date" value-format="YYYY-MM-DD" />
							</el-form-item>
						</el-col>
					</el-row>
				</template>

				<template v-if="dataForm.userType === 'teacher'">
					<div class="section-title">{{ $t('customUser.sectionTeacher') }}</div>
					<el-row :gutter="20">
						<el-col :span="12" class="mb16">
							<el-form-item :label="$t('customUser.teacherCode')" prop="teacherCode">
								<el-input
									v-model="dataForm.teacherCode"
									:disabled="!dataForm.id"
									:placeholder="!dataForm.id ? '后端自动生成（可选）' : ''"
									:class="{ 'auto-gray-input': !dataForm.id }"
									clearable
								/>
							</el-form-item>
						</el-col>
						<el-col :span="12" class="mb16">
							<el-form-item :label="$t('customUser.teacherCollegeId')" prop="teacherCollegeId">
								<el-select
									v-model="dataForm.teacherCollegeId"
									filterable
									remote
									clearable
									class="w100"
									:loading="teachCollegeLoading"
									:remote-method="remoteTeacherCollege"
									:placeholder="$t('customUser.queryCollegeTip')"
									@visible-change="(v: boolean) => v && remoteTeacherCollege('')"
								>
									<el-option v-for="o in teachCollegeOptions" :key="o.value" :label="o.label" :value="o.value" />
								</el-select>
							</el-form-item>
						</el-col>
						<el-col :span="12" class="mb16">
							<el-form-item :label="$t('customUser.position')" prop="position">
								<el-select v-model="dataForm.position" class="w100" clearable :placeholder="$t('customUser.teacherTitleTip')">
									<el-option v-for="item in teacher_title" :key="item.value" :label="item.label" :value="String(item.value)" />
								</el-select>
							</el-form-item>
						</el-col>
					</el-row>
				</template>

				<template v-if="dataForm.userType === 'admin'">
					<div class="section-title">{{ $t('customUser.sectionAdmin') }}</div>
					<el-row :gutter="20">
						<el-col :span="12" class="mb16">
							<el-form-item :label="$t('customUser.adminEmployeeCode')" prop="teacherCode">
								<el-input
									v-model="dataForm.teacherCode"
									:disabled="!dataForm.id"
									:placeholder="!dataForm.id ? '后端自动生成（可选）' : ''"
									:class="{ 'auto-gray-input': !dataForm.id }"
									clearable
								/>
							</el-form-item>
						</el-col>
						<el-col :span="12" class="mb16">
							<el-form-item :label="$t('customUser.adminType')" prop="adminType">
								<el-select v-model="dataForm.adminType" class="w100" clearable>
									<el-option v-for="item in adminTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
								</el-select>
							</el-form-item>
						</el-col>
						<el-col :span="12" class="mb16">
							<el-form-item :label="$t('customUser.manageScope')" prop="manageScope">
								<el-input v-model="dataForm.manageScope" clearable />
							</el-form-item>
						</el-col>
					</el-row>
				</template>
				</el-form>
			</template>

			<el-dialog
				v-model="emotionDialog.visible"
				append-to-body
				class="user-emotion-records-pop"
				title="情绪识别记录"
				width="82%"
				top="6vh"
				:close-on-click-modal="false"
				destroy-on-close
			>
				<div class="user-emotion-records-pop__inner">
					<el-table
						v-loading="emotionDialog.loading"
						:data="emotionDialog.records"
						border
						stripe
						table-layout="fixed"
						:height="EMOTION_TABLE_BODY_HEIGHT"
						class="user-emotion-records-table"
					>
						<el-table-column label="识别时间" prop="judgeTime" min-width="168" show-overflow-tooltip />
						<el-table-column label="设备" prop="judgeDevice" min-width="100" show-overflow-tooltip />
						<el-table-column label="AI情绪" min-width="108">
							<template #default="scope">
								<span class="emotion-pill">{{ emotionTypeZh(scope.row.aiEmotionType) || '—' }}</span>
							</template>
						</el-table-column>
						<el-table-column label="分数" prop="aiEmotionScore" width="72" align="right" />
						<el-table-column label="识别照片" width="108" align="center">
							<template #default="scope">
								<el-image
									v-if="emotionRowImageUrl(scope.row)"
									:src="emotionRowImageUrl(scope.row)"
									:preview-src-list="emotionRowPreviewList(scope.row)"
									:preview-teleported="true"
									:z-index="5001"
									fit="cover"
									class="thumb"
								/>
								<span v-else>—</span>
							</template>
						</el-table-column>
						<el-table-column label="分析" prop="aiAnalysis" min-width="200" show-overflow-tooltip />
					</el-table>
					<div class="user-emotion-records-pop__page">
						<pagination
							:current="emotionDialog.pagination.current"
							:size="emotionDialog.pagination.size"
							:total="emotionDialog.pagination.total"
							@current-change="emotionPageChange"
							@size-change="emotionSizeChange"
						/>
					</div>
				</div>
			</el-dialog>
			<template #footer>
				<span class="dialog-footer">
					<el-button @click="handleCancel">返回</el-button>
					<el-button v-if="isViewMode && dataForm.id" v-auth="'custom_user_edit'" type="primary" :disabled="loading" @click="switchToEdit">
						编辑
					</el-button>
					<el-button v-if="!isViewMode && dataForm.id" v-auth="'custom_user_edit'" plain type="warning" :disabled="loading" @click="handleResetPwd">
						{{ $t('customUser.resetPwd') }}
					</el-button>
					<el-button v-if="!isViewMode" type="primary" :disabled="loading" @click="onSubmit">{{ $t('common.confirmButtonText') }}</el-button>
				</span>
			</template>
		</el-dialog>
	</div>
</template>

<script lang="ts" name="systemUserDialog" setup>
import { addCustomUser, getCustomUserDetails, resetCustomUserPassword, updateCustomUser } from '/@/api/admin/customUser';
import { schoolOrgTree, schoolOrgGradeList } from '/@/api/admin/schoolOrgManage';
import { useDict } from '/@/hooks/dict';
import { useUserInfo } from '/@/stores/userInfo';
import { useI18n } from 'vue-i18n';
import { useMessage } from '/@/hooks/message';
import { rule } from '/@/utils/validate';
import { ElMessageBox } from 'element-plus';
import type { FormRules } from 'element-plus';
import request from '/@/utils/request';

const { t } = useI18n();
const emit = defineEmits(['refresh']);

const collectRoleCodes = (): string[] => {
	const store = useUserInfo();
	return (store.userInfos?.roles || [])
		.map((r: any) => {
			if (typeof r === 'string') return r;
			return r?.roleCode || r?.code || r?.name || '';
		})
		.map((c) => String(c || '').trim())
		.filter(Boolean);
};

/** 系统管理员：可新增学生 / 教师 / 管理员 */
const isPlatformAdminUser = (): boolean => {
	const store = useUserInfo();
	const user: any = store.userInfos?.user || {};
	const userType = String(user?.userType ?? user?.type ?? '').toLowerCase();
	if (userType === 'admin' || userType === 'administrator') return true;
	return collectRoleCodes().some((c) => {
		const u = c.toUpperCase();
		return u.includes('ROLE_ADMIN') || u === 'ADMIN' || u === 'SUPER_ADMIN';
	});
};

/**
 * ALL 类角色：可新增学生、教师，不可新增管理员（需在平台管理员之后判断）
 * 兼容编码：ALL、ROLE_ALL、ORG_ALL、小写 all 及名称含「全量」
 */
const isAllManagementRole = (): boolean => {
	return collectRoleCodes().some((raw) => {
		const s = String(raw || '').trim();
		if (!s) return false;
		if (s.includes('全量')) return true;
		const u = s.toUpperCase();
		if (u === 'ALL' || u === 'ROLE_ALL' || u === 'ORG_ALL') return true;
		if (s.toLowerCase() === 'all') return true;
		return false;
	});
};

type CreatorUserType = 'student' | 'teacher' | 'admin';

const allowedCreatorUserTypes = computed((): CreatorUserType[] => {
	if (isPlatformAdminUser()) return ['student', 'teacher', 'admin'];
	if (isAllManagementRole()) return ['student', 'teacher'];
	return ['student'];
});

const { gender, custom_user_status, custom_user_type, teacher_title } = useDict(
	'gender',
	'custom_user_status',
	'custom_user_type',
	'teacher_title'
);

const dataFormRef = ref();
const visible = ref(false);
const loading = ref(false);
const faceUploading = ref(false);
const mode = ref<'view' | 'edit'>('edit');
const profileData = ref<any>(null);
const isViewMode = computed(() => mode.value === 'view');
const localFacePreview = ref('');
// 头像文件输入与处理（用于本地预览）
const avatarInput = ref<HTMLInputElement | null>(null);
const triggerAvatarInput = () => {
	try {
		avatarInput.value && avatarInput.value.click();
	} catch {}
};
const onAvatarSelected = (e: Event) => {
	const f = (e.target as HTMLInputElement).files?.[0];
	if (!f) return;
	if (faceUploading.value) return;
	const inputEl = e.target as HTMLInputElement;
	const reader = new FileReader();
	reader.onload = () => {
		// 本地只做预览，不直接写入数据库字段，避免把 base64 超长串提交到 avatar_url/face_url
		localFacePreview.value = String(reader.result || '');
	};
	reader.readAsDataURL(f);
	uploadFaceFile(f)
		.finally(() => {
			// 允许重复选择同一文件时仍触发 change
			inputEl.value = '';
		});
};

const uploadFaceFile = async (file: File) => {
	faceUploading.value = true;
	try {
		const fd = new FormData();
		fd.append('file', file);
		const res: any = await request({
			url: '/admin/sys-file/upload',
			method: 'post',
			params: { folder: 'face_source' },
			data: fd,
			headers: { 'Content-Type': 'multipart/form-data' },
		});
		const url = String(res?.data?.url || '').trim();
		if (!url) {
			useMessage().error('上传成功但未返回人脸URL');
			return;
		}
		dataForm.faceUrl = url;
		// 兼容仍依赖 avatarUrl 的回显或历史逻辑
		dataForm.avatarUrl = url;
		useMessage().success('人脸信息上传成功');
	} catch (err: any) {
		useMessage().error(err?.msg || err?.message || '上传人脸信息失败');
	} finally {
		faceUploading.value = false;
	}
};

const collegeOptions = ref<{ label: string; value: number }[]>([]);
const majorOptions = ref<{ label: string; value: number }[]>([]);
const gradeOptions = ref<{ label: string; value: number }[]>([]);
const classOptions = ref<{ label: string; value: number }[]>([]);
const teachCollegeOptions = ref<{ label: string; value: number }[]>([]);
const collegeLoading = ref(false);
const majorLoading = ref(false);
const gradeLoading = ref(false);
const classLoading = ref(false);
const teachCollegeLoading = ref(false);
const orgTreeLoaded = ref(false);
const treeMajorByCollege = reactive({} as Record<string, { label: string; value: number }[]>);
const treeClassByMajor = reactive({} as Record<string, { label: string; value: number }[]>);
const treeCollege = ref<{ label: string; value: number }[]>([]);
const treeMajorAll = ref<{ label: string; value: number }[]>([]);
const treeGradeAll = ref<{ label: string; value: number }[]>([]);
const treeClassAll = ref<{ label: string; value: number }[]>([]);

const containsIgnoreCase = (src: string, q: string) => src.toLowerCase().includes(q.toLowerCase());
const filterOpts = (opts: { label: string; value: number }[], query: string) => {
	const q = String(query || '').trim();
	return q ? opts.filter((o) => containsIgnoreCase(o.label, q)).slice(0, 200) : opts.slice(0, 200);
};

const ensureOrgTreeLoaded = async () => {
	if (orgTreeLoaded.value) return;
	const res = await schoolOrgTree({});
	const nodes = Array.isArray(res?.data) ? res.data : [];
	treeCollege.value = [];
	treeMajorAll.value = [];
	treeGradeAll.value = [];
	treeClassAll.value = [];
	Object.keys(treeMajorByCollege).forEach((k) => delete treeMajorByCollege[k]);
	Object.keys(treeClassByMajor).forEach((k) => delete treeClassByMajor[k]);
	const walkCollege = (arr: any[]) => {
		for (const c of arr || []) {
			if (c?.type !== 'college') continue;
			const cid = Number(c.refId ?? c.id);
			if (!Number.isFinite(cid)) continue;
			const cname = String(c.name ?? cid);
			treeCollege.value.push({ value: cid, label: cname });
			const majorOpts: { label: string; value: number }[] = [];
			for (const m of c.children || []) {
				if (m?.type !== 'major') continue;
				const mid = Number(m.refId ?? m.id);
				if (!Number.isFinite(mid)) continue;
				const mname = String(m.name ?? mid);
				const mOpt = { value: mid, label: mname };
				majorOpts.push(mOpt);
				treeMajorAll.value.push(mOpt);
				const classOpts: { label: string; value: number }[] = [];
				for (const g of m.children || []) {
					if (g?.type !== 'grade') continue;
					for (const cl of g.children || []) {
						if (cl?.type !== 'class') continue;
						const classId = Number(cl.refId ?? cl.id);
						if (!Number.isFinite(classId)) continue;
						const cOpt = { value: classId, label: String(cl.name ?? classId) };
						classOpts.push(cOpt);
						treeClassAll.value.push(cOpt);
					}
				}
				treeClassByMajor[String(mid)] = classOpts;
			}
			treeMajorByCollege[String(cid)] = majorOpts;
		}
	};
	walkCollege(nodes);
	await loadGradeOptionsFromApi();
	if (!treeGradeAll.value.length) {
		fillUniqueGradesFromTreeFallback(nodes);
	}
	orgTreeLoaded.value = true;
};

/** 年级下拉以年级表 grade/list 为准（按 id 去重），避免组织树按专业重复挂年级导致选项重复 */
const loadGradeOptionsFromApi = async () => {
	try {
		const res = await schoolOrgGradeList();
		const rows = Array.isArray(res?.data) ? res.data : [];
		const byId = new Map<number, { value: number; label: string }>();
		for (const g of rows) {
			const id = Number(g?.id ?? g?.gradeId);
			if (!Number.isFinite(id)) continue;
			const label = String(g?.gradeName ?? g?.name ?? id);
			byId.set(id, { value: id, label });
		}
		treeGradeAll.value = Array.from(byId.values()).sort((a, b) =>
			a.label.localeCompare(b.label, 'zh-CN', { numeric: true })
		);
	} catch {
		treeGradeAll.value = [];
	}
};

/** 年级表不可用时，从组织树收集年级节点并按 id 去重兜底 */
const fillUniqueGradesFromTreeFallback = (nodes: any[]) => {
	const byId = new Map<number, string>();
	const walk = (arr: any[]) => {
		for (const n of arr || []) {
			if (n?.type === 'grade') {
				const gid = Number(n.refId ?? n.id);
				if (Number.isFinite(gid) && !byId.has(gid)) byId.set(gid, String(n.name ?? gid));
			}
			if (n?.children?.length) walk(n.children);
		}
	};
	walk(nodes);
	treeGradeAll.value = Array.from(byId.entries())
		.map(([value, label]) => ({ value, label }))
		.sort((a, b) => a.label.localeCompare(b.label, 'zh-CN', { numeric: true }));
};

const pushIfMissing = (opts: { label: string; value: number }[], id: number | undefined, label: string) => {
	if (id == null || id === undefined) return;
	if (!opts.some((o) => o.value === id)) opts.push({ value: id, label });
};
const toNumOrUndef = (v: any): number | undefined => {
	if (v == null || v === '') return undefined;
	const n = Number(v);
	return Number.isFinite(n) ? n : undefined;
};

const normalizeDateText = (v: any): string | undefined => {
	if (v == null || v === '') return undefined;
	const s = String(v).trim();
	if (!s) return undefined;
	// date-picker 的 value-format 为 YYYY-MM-DD，后端若返回 datetime 需截断日期部分
	const m = s.match(/^(\d{4}-\d{2}-\d{2})/);
	return m ? m[1] : s;
};

const dictLabelByValue = (source: any, value: any, fallback = '—') => {
	if (value == null || value === '') return fallback;
	const arr = Array.isArray(source) ? source : Object.values(source || {});
	const val = String(value).trim().toLowerCase();
	const hit = arr.find((o: any) => {
		const cands = [o?.value, o?.itemValue, o?.dictValue, o?.val, o]
			.filter((x) => x !== undefined && x !== null)
			.map((x) => String(x).trim().toLowerCase());
		return cands.includes(val);
	});
	return hit?.label ?? String(value);
};
const getGenderLabel = (v: any) => {
	const m: Record<string, string> = { '1': '男', '0': '男', male: '男', m: '男', '2': '女', female: '女', f: '女', 男: '男', 女: '女' };
	const key = String(v ?? '').trim().toLowerCase();
	if (m[key]) return m[key];
	return dictLabelByValue(gender, v, '—');
};
const getUserTypeLabel = (v: any) => {
	const key = String(v ?? '').trim().toLowerCase();
	if (key === 'student') return '学生';
	if (key === 'teacher') return '教师';
	if (key === 'admin' || key === 'administrator') return '管理员';
	const byDict = dictLabelByValue(custom_user_type, v, '');
	return byDict || '—';
};
const getStatusLabel = (v: any) => {
	const key = String(v ?? '').trim();
	if (key === '1') return '正常';
	if (key === '0' || key === '2') return '禁用';
	const hit = dictLabelByValue(custom_user_status, v, '');
	if (hit && hit !== key) return hit;
	return '—';
};
const collegeLabel = (id: number | undefined) => treeCollege.value.find((o) => o.value === id)?.label ?? (id == null ? '—' : String(id));
const majorLabel = (id: number | undefined) => treeMajorAll.value.find((o) => o.value === id)?.label ?? (id == null ? '—' : String(id));
const gradeLabel = (id: number | undefined) => treeGradeAll.value.find((o) => o.value === id)?.label ?? (id == null ? '—' : String(id));
const classLabel = (id: number | undefined) => treeClassAll.value.find((o) => o.value === id)?.label ?? (id == null ? '—' : String(id));
const teacherTitleLabel = (v: any) => dictLabelByValue(teacher_title, v, '—');
const adminTypeOptions = computed(() => [
	{ value: 1, label: '一级管理员' },
	{ value: 2, label: '二级管理员' },
	{ value: 3, label: '三级管理员' },
]);
const adminTypeLabel = (v: any) => {
	const n = Number(v);
	const hit = adminTypeOptions.value.find((o) => o.value === n);
	return hit?.label ?? (v == null || v === '' ? '—' : String(v));
};
const viewAvatar = computed(() => {
	const d = profileData.value || {};
	return d?.base?.faceUrl || d?.faceUrl || d?.base?.avatarUrl || d?.avatarUrl || '';
});
const normalizedUrl = (v: any): string => {
	const s = String(v ?? '').trim();
	if (!s || s.startsWith('data:')) return '';
	return s;
};
const dialogTitle = computed(() => {
	if (isViewMode.value) return '用户详情';
	return dataForm.id ? '编辑' : t('common.addBtn');
});
const accountStatusClass = computed(() => {
	const key = String(dataForm.status ?? '').trim();
	if (key === '1') return 'is-normal';
	if (key === '0' || key === '2') return 'is-disabled';
	return '';
});

const remoteCollege = async (query: string) => {
	collegeLoading.value = true;
	try {
		await ensureOrgTreeLoaded();
		collegeOptions.value = filterOpts(treeCollege.value, query);
	} finally {
		collegeLoading.value = false;
	}
};

const remoteMajor = async (query: string) => {
	majorLoading.value = true;
	try {
		await ensureOrgTreeLoaded();
		const base = dataForm.collegeId != null ? treeMajorByCollege[String(dataForm.collegeId)] || [] : [];
		majorOptions.value = filterOpts(base, query);
	} finally {
		majorLoading.value = false;
	}
};

const remoteClass = async (query: string) => {
	classLoading.value = true;
	try {
		await ensureOrgTreeLoaded();
		const base = dataForm.majorId != null ? treeClassByMajor[String(dataForm.majorId)] || [] : [];
		classOptions.value = filterOpts(base, query);
	} finally {
		classLoading.value = false;
	}
};

const remoteGrade = async (query: string) => {
	gradeLoading.value = true;
	try {
		await ensureOrgTreeLoaded();
		gradeOptions.value = filterOpts(treeGradeAll.value, query);
	} finally {
		gradeLoading.value = false;
	}
};

const remoteTeacherCollege = async (query: string) => {
	teachCollegeLoading.value = true;
	try {
		await ensureOrgTreeLoaded();
		teachCollegeOptions.value = filterOpts(treeCollege.value, query);
	} finally {
		teachCollegeLoading.value = false;
	}
};

const onStudentCollegeChange = () => {
	dataForm.majorId = undefined;
	dataForm.gradeId = undefined;
	dataForm.classId = undefined;
	majorOptions.value = [];
	gradeOptions.value = [];
	classOptions.value = [];
};

const onStudentMajorChange = () => {
	dataForm.gradeId = undefined;
	dataForm.classId = undefined;
	gradeOptions.value = [];
	classOptions.value = [];
};

const emptyForm = () => ({
	id: '' as string | number | '',
	loginAccount: '',
	password: '' as string | undefined,
	nickname: '',
	realName: '',
	gender: undefined as number | undefined,
	phone: '',
	email: '',
	avatarUrl: '',
	faceUrl: '',
	birthday: '' as string | undefined,
	userType: 'student' as 'student' | 'teacher' | 'admin',
	status: 1 as number,
	studentCode: '',
	collegeId: undefined as number | undefined,
	majorId: undefined as number | undefined,
	gradeId: undefined as number | undefined,
	classId: undefined as number | undefined,
	advisorId: undefined as number | undefined,
	enrollmentDate: '' as string | undefined,
	teacherCode: '',
	teacherCollegeId: undefined as number | undefined,
	position: '',
	adminType: undefined as number | undefined,
	manageScope: '',
});

const dataForm = reactive(emptyForm());

const emotionDialog = reactive({
	visible: false,
	loading: false,
	records: [] as any[],
	pagination: {
		current: 1,
		size: 10,
		total: 0,
	},
});

const emotionTypeZh = (v: any): string => {
	const s = String(v ?? '').trim().toLowerCase();
	const map: Record<string, string> = {
		angry: '愤怒',
		disgust: '厌恶',
		fear: '恐惧',
		happy: '开心',
		neutral: '平静',
		sad: '难过',
		surprise: '惊喜',
	};
	return map[s] || (s ? String(v) : '');
};

/** 弹窗内表格主体高度（略小、内部滚动，避免弹窗占屏过大） */
const EMOTION_TABLE_BODY_HEIGHT = 400;

const emotionRowImageUrl = (row: any) => String(row?.judgeImageUrl || row?.faceImageUrl || '');
const emotionRowPreviewList = (row: any) => {
	const u = emotionRowImageUrl(row);
	return u ? [u] : [];
};

const fetchEmotionRecords = async () => {
	if (!dataForm.id) return;
	emotionDialog.loading = true;
	try {
		const res: any = await request({
			// 管理端通过网关访问：需要 /admin 前缀
			url: `/admin/record/emotion/user/${dataForm.id}/page`,
			method: 'get',
			params: {
				current: emotionDialog.pagination.current,
				size: emotionDialog.pagination.size,
			},
		});
		const page = res?.data || {};
		emotionDialog.records = Array.isArray(page.records) ? page.records : [];
		emotionDialog.pagination.total = Number(page.total || 0);
	} catch (err: any) {
		emotionDialog.records = [];
		emotionDialog.pagination.total = 0;
		useMessage().error(err?.msg || '不允许访问情绪识别记录');
	} finally {
		emotionDialog.loading = false;
	}
};

const openEmotionRecordDialog = async () => {
	emotionDialog.visible = true;
	emotionDialog.pagination.current = 1;
	await fetchEmotionRecords();
};

const emotionPageChange = async (cur: number) => {
	emotionDialog.pagination.current = cur;
	await fetchEmotionRecords();
};
const emotionSizeChange = async (size: number) => {
	emotionDialog.pagination.size = size;
	emotionDialog.pagination.current = 1;
	await fetchEmotionRecords();
};

const showStudentTypeRadio = computed(
	() => !!dataForm.id || allowedCreatorUserTypes.value.includes('student')
);
const showTeacherTypeRadio = computed(
	() => !!dataForm.id || allowedCreatorUserTypes.value.includes('teacher')
);
const showAdminTypeRadio = computed(() => !!dataForm.id || allowedCreatorUserTypes.value.includes('admin'));

watch(
	() => dataForm.phone,
	(v) => {
		if (!dataForm.id) dataForm.loginAccount = v || '';
	}
);

const dataRules = computed<FormRules>(() => {
	const pwdRule =
		dataForm.id ?
			[{ validator: rule.overLength, trigger: 'blur' }]
		:	[
				{ validator: rule.overLength, trigger: 'blur' },
				{ required: true, message: t('customUser.passwordRequired'), trigger: 'blur' },
				{ min: 6, max: 20, message: t('customUser.passwordLen'), trigger: 'blur' },
			];
	return {
		userType: [{ required: true, message: t('customUser.userTypeRequired'), trigger: 'change' }],
		password: pwdRule as any,
		realName: [
			{ required: true, message: t('customUser.realNameRequired'), trigger: 'blur' },
			{ validator: rule.overLength, trigger: 'blur' },
		],
		phone: [
			{ required: true, message: t('customUser.phoneRequired'), trigger: 'blur' },
			{ validator: rule.validatePhone, trigger: 'blur' },
		],
		email: [{ validator: rule.overLength, trigger: 'blur' }, { type: 'email', message: t('customUser.emailInvalid'), trigger: ['blur', 'change'] }],
		status: [{ required: true, message: t('customUser.statusRequired'), trigger: 'change' }],
	};
});

const resetForm = () => {
	Object.assign(dataForm, emptyForm());
	localFacePreview.value = '';
};

const clearOrgOptions = () => {
	collegeOptions.value = [];
	majorOptions.value = [];
	gradeOptions.value = [];
	classOptions.value = [];
	teachCollegeOptions.value = [];
};

const onUserTypeChange = () => {
	dataForm.studentCode = '';
	dataForm.collegeId = undefined;
	dataForm.majorId = undefined;
	dataForm.gradeId = undefined;
	dataForm.classId = undefined;
	dataForm.advisorId = undefined;
	dataForm.enrollmentDate = undefined;
	dataForm.teacherCode = '';
	dataForm.teacherCollegeId = undefined;
	dataForm.position = '';
	dataForm.adminType = undefined;
	dataForm.manageScope = '';
	clearOrgOptions();
	// 新增管理员时默认一级
	if (!dataForm.id && dataForm.userType === 'admin') {
		dataForm.adminType = 1;
	}
};

const hydrateOrgSelectLabels = async () => {
	try {
		await ensureOrgTreeLoaded();
		await loadGradeOptionsFromApi();
		if (dataForm.collegeId != null) {
			const cLabel = treeCollege.value.find((o) => o.value === dataForm.collegeId)?.label ?? String(dataForm.collegeId);
			collegeOptions.value = filterOpts(treeCollege.value, '');
			pushIfMissing(collegeOptions.value, dataForm.collegeId, cLabel);
		}
		if (dataForm.majorId != null) {
			const mBase = dataForm.collegeId != null ? treeMajorByCollege[String(dataForm.collegeId)] || [] : [];
			const mLabel =
				mBase.find((o) => o.value === dataForm.majorId)?.label ??
				treeMajorAll.value.find((o) => o.value === dataForm.majorId)?.label ??
				String(dataForm.majorId);
			majorOptions.value = filterOpts(mBase, '');
			pushIfMissing(majorOptions.value, dataForm.majorId, mLabel);
		}
		if (dataForm.classId != null) {
			const cBase = dataForm.majorId != null ? treeClassByMajor[String(dataForm.majorId)] || [] : [];
			const cLabel =
				cBase.find((o) => o.value === dataForm.classId)?.label ??
				treeClassAll.value.find((o) => o.value === dataForm.classId)?.label ??
				String(dataForm.classId);
			classOptions.value = filterOpts(cBase, '');
			pushIfMissing(classOptions.value, dataForm.classId, cLabel);
		}
		if (dataForm.gradeId != null) {
			const gLabel = treeGradeAll.value.find((o) => o.value === dataForm.gradeId)?.label ?? String(dataForm.gradeId);
			gradeOptions.value = filterOpts(treeGradeAll.value, '');
			pushIfMissing(gradeOptions.value, dataForm.gradeId, gLabel);
		}
		if (dataForm.teacherCollegeId != null) {
			const tLabel = treeCollege.value.find((o) => o.value === dataForm.teacherCollegeId)?.label ?? String(dataForm.teacherCollegeId);
			teachCollegeOptions.value = filterOpts(treeCollege.value, '');
			pushIfMissing(teachCollegeOptions.value, dataForm.teacherCollegeId, tLabel);
		}
	} catch {
		// 组织接口异常时仍可保存 ID
	}
};

const mapProfileToForm = (p: any) => {
	resetForm();
	clearOrgOptions();
	const b = p.base;
	dataForm.id = b.id;
	dataForm.loginAccount = b.loginAccount;
	dataForm.nickname = b.nickname ?? '';
	dataForm.realName = b.realName ?? '';
	dataForm.gender = b.gender;
	dataForm.phone = b.phone ?? '';
	dataForm.email = b.email ?? '';
	dataForm.faceUrl = b.faceUrl ?? p.faceUrl ?? '';
	dataForm.avatarUrl = b.avatarUrl ?? '';
	if (!dataForm.faceUrl && dataForm.avatarUrl) dataForm.faceUrl = dataForm.avatarUrl;
	dataForm.birthday = normalizeDateText(b.birthday ?? p.birthday ?? p.studentInfo?.birthday ?? p.teacherInfo?.birthday);
	dataForm.userType = b.userType;
	dataForm.status = b.status;
	dataForm.password = '******';
	dataForm.teacherCode = b.teacherCode ?? '';

	const s = p.studentInfo;
	if (s) {
		dataForm.studentCode = s.studentCode ?? '';
		dataForm.collegeId = toNumOrUndef(s.collegeId);
		dataForm.majorId = toNumOrUndef(s.majorId);
		dataForm.gradeId = toNumOrUndef(s.gradeId);
		dataForm.classId = toNumOrUndef(s.classId);
		dataForm.advisorId = toNumOrUndef(s.advisorId);
		dataForm.enrollmentDate = normalizeDateText(s.enrollmentDate);
	}
	const te = p.teacherInfo;
	if (te) {
		dataForm.teacherCode = te.teacherCode ?? '';
		dataForm.teacherCollegeId = toNumOrUndef(te.teacherCollegeId ?? te.collegeId);
		dataForm.position = te.position ?? '';
	}
	const a = p.adminInfo;
	if (a) {
		dataForm.adminType = toNumOrUndef(a.adminType);
		dataForm.manageScope = a.manageScope ?? '';
	}
	if (b.userType === 'student') {
		dataForm.teacherCode = '';
	}
};

const buildCreateBody = () => {
	const genAutoCode = (prefix: 'S' | 'T') => {
		const year = String(new Date().getFullYear());
		const seq = String(Date.now()).slice(-6);
		return `${prefix}${year}${seq}`;
	};
	const finalStudentCode = String(dataForm.studentCode || '').trim() || genAutoCode('S');
	const finalTeacherCode = String(dataForm.teacherCode || '').trim() || genAutoCode('T');

	const o: Record<string, any> = {
		loginAccount: dataForm.phone,
		password: dataForm.password,
		nickname: dataForm.nickname,
		realName: dataForm.realName,
		gender: dataForm.gender,
		phone: dataForm.phone,
		email: dataForm.email,
		avatarUrl: normalizedUrl(dataForm.avatarUrl),
		faceUrl: normalizedUrl(dataForm.faceUrl) || normalizedUrl(dataForm.avatarUrl),
		birthday: dataForm.birthday || null,
		userType: dataForm.userType,
		status: dataForm.status,
	};
	if (dataForm.userType === 'student') {
		Object.assign(o, {
			studentCode: finalStudentCode,
			collegeId: dataForm.collegeId ?? null,
			majorId: dataForm.majorId ?? null,
			gradeId: dataForm.gradeId ?? null,
			classId: dataForm.classId ?? null,
			advisorId: dataForm.advisorId ?? null,
			enrollmentDate: dataForm.enrollmentDate || null,
			teacherCode: null,
			position: null,
			adminType: null,
			manageScope: null,
		});
	} else if (dataForm.userType === 'teacher') {
		Object.assign(o, {
			teacherCode: finalTeacherCode,
			teacherCollegeId: dataForm.teacherCollegeId ?? null,
			collegeId: dataForm.teacherCollegeId ?? null,
			position: dataForm.position || null,
			studentCode: null,
			majorId: null,
			gradeId: null,
			classId: null,
			advisorId: null,
			enrollmentDate: null,
			adminType: null,
			manageScope: null,
		});
	} else {
		Object.assign(o, {
			adminType: dataForm.adminType ?? null,
			manageScope: dataForm.manageScope || null,
			teacherCode: finalTeacherCode,
			studentCode: null,
			collegeId: null,
			majorId: null,
			gradeId: null,
			classId: null,
			advisorId: null,
			enrollmentDate: null,
			teacherCollegeId: null,
			position: null,
		});
	}
	return o;
};

const buildUpdateBody = () => {
	const collegeIdForPayload =
		dataForm.userType === 'teacher' ? dataForm.teacherCollegeId
		: dataForm.userType === 'student' ? dataForm.collegeId
		: undefined;
	const o: Record<string, any> = {
		id: dataForm.id,
		nickname: dataForm.nickname,
		realName: dataForm.realName,
		gender: dataForm.gender,
		phone: dataForm.phone,
		email: dataForm.email,
		avatarUrl: normalizedUrl(dataForm.avatarUrl),
		faceUrl: normalizedUrl(dataForm.faceUrl) || normalizedUrl(dataForm.avatarUrl),
		birthday: dataForm.birthday || null,
		status: dataForm.status,
		studentCode: dataForm.studentCode || null,
		collegeId: collegeIdForPayload ?? null,
		majorId: dataForm.majorId ?? null,
		gradeId: dataForm.gradeId ?? null,
		classId: dataForm.classId ?? null,
		advisorId: dataForm.advisorId ?? null,
		enrollmentDate: dataForm.enrollmentDate || null,
		teacherCode: dataForm.teacherCode || null,
		teacherCollegeId: dataForm.teacherCollegeId ?? null,
		position: dataForm.position || null,
		adminType: dataForm.adminType ?? null,
		manageScope: dataForm.manageScope || null,
	};
	if (dataForm.password && !String(dataForm.password).includes('*')) {
		o.password = dataForm.password;
	} else {
		o.password = '';
	}
	return o;
};

const openDialog = async (id?: string | number) => {
	visible.value = true;
	mode.value = 'edit';
	profileData.value = null;
	resetForm();
	clearOrgOptions();
	await nextTick();
	dataFormRef.value?.resetFields();
	if (id) {
		try {
			loading.value = true;
			const res = await getCustomUserDetails(id);
			profileData.value = res?.data || null;
			mapProfileToForm(res.data);
			await hydrateOrgSelectLabels();
		} catch (err: any) {
			useMessage().error(err.msg || '加载失败');
		} finally {
			loading.value = false;
		}
	} else {
		dataForm.loginAccount = '';
		const allow = allowedCreatorUserTypes.value;
		const ut = dataForm.userType as CreatorUserType;
		if (!allow.includes(ut)) {
			dataForm.userType = allow[0] ?? 'student';
			onUserTypeChange();
		}
	}
};

const openViewDialog = async (id: string | number) => {
	if (!id) return;
	visible.value = true;
	mode.value = 'view';
	profileData.value = null;
	resetForm();
	clearOrgOptions();
	await nextTick();
	try {
		loading.value = true;
		const res = await getCustomUserDetails(id);
		profileData.value = res?.data || null;
		mapProfileToForm(res.data);
		await hydrateOrgSelectLabels();
	} catch (err: any) {
		useMessage().error(err.msg || '加载失败');
	} finally {
		loading.value = false;
	}
};

const switchToEdit = async () => {
	mode.value = 'edit';
	await nextTick();
	await hydrateOrgSelectLabels();
};

const handleCancel = () => {
	if (!isViewMode.value && dataForm.id) {
		mode.value = 'view';
		return;
	}
	visible.value = false;
};

const onSubmit = async () => {
	if (!dataForm.id) {
		const allow = allowedCreatorUserTypes.value;
		const ut = dataForm.userType as CreatorUserType;
		if (!allow.includes(ut)) {
			dataForm.userType = allow[0] ?? 'student';
			onUserTypeChange();
		}
	}
	const valid = await dataFormRef.value?.validate().catch(() => false);
	if (!valid) return;
	try {
		loading.value = true;
		if (dataForm.id) {
			const body = buildUpdateBody();
			if (dataForm.phone?.includes('*')) delete body.phone;
			await updateCustomUser(body);
			useMessage().success(t('common.editSuccessText'));
		} else {
			await addCustomUser(buildCreateBody());
			useMessage().success(t('common.addSuccessText'));
		}
		visible.value = false;
		emit('refresh');
	} catch (error: any) {
		useMessage().error(error.msg || error.message);
	} finally {
		loading.value = false;
	}
};

const handleResetPwd = async () => {
	if (!dataForm.id) return;
	try {
		const { value } = await ElMessageBox.prompt(t('customUser.resetPwdTip'), t('customUser.resetPwd'), {
			confirmButtonText: t('common.confirmButtonText'),
			cancelButtonText: t('common.cancelButtonText'),
			inputType: 'password',
			inputPlaceholder: t('customUser.newPwdPlaceholder'),
		});
		if (!value) {
			useMessage().warning(t('customUser.newPwdRequired'));
			return;
		}
		await resetCustomUserPassword({ userId: dataForm.id, newPassword: value });
		useMessage().success(t('common.optSuccessText'));
	} catch (e: any) {
		if (e !== 'cancel') useMessage().error(e?.msg || String(e));
	}
};

defineExpose({
	openDialog,
	openViewDialog,
});
</script>

<style scoped>
 .form-avatar { width:84px; height:84px; border-radius:6px; background:#f5f5f5 }
 .mt6 { margin-top:6px }
 .text-muted { color:#8b8b8b; font-size:12px }
 .section-gap { margin-top: 6px; }
 .section-title {
	font-size: 15px;
	font-weight: 700;
	color: #303133;
	padding-left: 10px;
	border-left: 4px solid #409eff;
	margin: 4px 0 10px;
	line-height: 1.2;
 }
 .detail-wrap {
	padding: 10px 8px;
	border-radius: 10px;
	background: linear-gradient(180deg, #f7fbff 0%, #fdfcff 100%);
	border: 1px solid #eef3fb;
 }
 .detail-block {
	border: 1px solid #e6edf8;
	border-radius: 10px;
	background: #ffffff;
	padding: 12px 14px;
	margin-top: 14px;
	box-shadow: 0 10px 22px rgba(31, 45, 61, 0.10);
	position: relative;
}
.detail-block::before {
	content: '';
	position: absolute;
	left: 0;
	top: 0;
	width: 4px;
	height: 100%;
	border-radius: 10px 0 0 10px;
	background: linear-gradient(180deg, #8bb7ff 0%, #d6e6ff 100%);
 }
 .detail-top { display:flex; gap:12px; align-items:center; margin-bottom:12px }
 .detail-actions { margin-left:auto; display:flex; align-items:center; justify-content:flex-end; white-space:nowrap }
 .emotion-record-btn {
	border-color: rgba(77, 150, 255, 0.35);
	color: #2d7cff;
	background: rgba(77, 150, 255, 0.06);
 }
 .emotion-record-btn:hover,
 .emotion-record-btn:focus {
	background: rgba(77, 150, 255, 0.12);
	border-color: rgba(77, 150, 255, 0.55);
 }
 .thumb {
	width: 44px;
	height: 44px;
	border-radius: 8px;
	border: 1px solid rgba(0, 0, 0, 0.06);
	background: #fff;
 }
 .emotion-pill {
	display: inline-flex;
	align-items: center;
	padding: 3px 10px;
	border-radius: 999px;
	background: rgba(77, 150, 255, 0.12);
	border: 1px solid rgba(77, 150, 255, 0.25);
	color: #1f5fff;
	font-size: 12px;
	font-weight: 700;
 }
 .detail-meta { display:flex; flex-direction:column }
 .detail-name { font-size:20px; font-weight:700; color:#1f2d3d; letter-spacing:0.3px }
 .detail-identity { font-size: 16px; font-weight: 700; color: #2d5cf6; margin-left: 8px; }
 .detail-sub { color:#4b5563; margin-top:8px; font-size:14px; font-weight:500 }
 .detail-account-status { margin-left:6px; font-weight:600 }
 .detail-account-status.is-normal { color:#409eff; }
 .detail-account-status.is-disabled { color:#f2a7a7; }
 .detail-row { margin: 6px 0; }
 :deep(.user-detail-dialog .el-dialog__title) {
	font-size: 20px;
	font-weight: 700;
	color: #1f2d3d;
 }
 :deep(.user-emotion-records-pop.el-dialog) {
	max-width: min(800px, 90vw);
	width: min(800px, 82vw) !important;
	margin: 0 auto 5vh;
	border-radius: 12px;
	overflow: hidden;
	box-shadow: 0 12px 40px rgba(31, 45, 61, 0.14);
 }
 :deep(.user-emotion-records-pop .el-dialog__header) {
	margin: 0;
	padding: 12px 16px;
	background: linear-gradient(100deg, #e8f1ff 0%, #f0f4ff 45%, #f5f0ff 100%);
	border-bottom: 1px solid rgba(100, 140, 200, 0.22);
 }
 :deep(.user-emotion-records-pop .el-dialog__title) {
	font-size: 16px;
	font-weight: 700;
	color: #1e3a5f;
	letter-spacing: 0.02em;
 }
 :deep(.user-emotion-records-pop .el-dialog__headerbtn) {
	top: 12px;
 }
 :deep(.user-emotion-records-pop .el-dialog__body) {
	padding: 0;
	background: linear-gradient(180deg, #f3f7fd 0%, #f9f6fc 50%, #fafbfd 100%);
 }
 .user-emotion-records-pop__inner {
	display: flex;
	flex-direction: column;
	gap: 0;
	padding: 12px 12px 10px;
 }
 .user-emotion-records-table {
	width: 100%;
	border-radius: 8px;
	overflow: hidden;
	box-shadow: 0 1px 0 rgba(255, 255, 255, 0.9) inset;
 }
 :deep(.user-emotion-records-table.el-table) {
	--el-table-border-color: #e0e6f0;
	--el-table-header-bg-color: #eef3fb;
	--el-table-tr-bg-color: #ffffff;
 }
 :deep(.user-emotion-records-table .el-table__header th) {
	font-weight: 600;
	color: #334155;
 }
 .user-emotion-records-pop__page {
	margin-top: 10px;
	padding: 6px 4px 2px;
	background: rgba(255, 255, 255, 0.55);
	border-radius: 8px;
	border: 1px solid rgba(200, 210, 230, 0.35);
 }
 :deep(.el-form-item__label) {
	font-weight: 600;
	color: #374151;
 }
 :deep(.el-radio-group) {
	font-size: 15px;
 }
 :deep(.el-radio.is-bordered) {
	font-weight: 600;
	border-color: #dbe7ff;
 }
 :deep(.el-radio.is-bordered.is-checked) {
	background: #f0f6ff;
	border-color: #8bb7ff;
 }
.face-action-btn {
	height: 38px;
	padding: 0 18px;
	font-size: 14px;
	font-weight: 700;
	border-radius: 8px;
	box-shadow: 0 7px 16px rgba(64, 158, 255, 0.30);
}
.no-face-box {
	width: 84px;
	height: 84px;
	border-radius: 6px;
	border: 1px dashed #d9dfe8;
	background: #f7f9fc;
	color: #8a94a6;
	font-size: 12px;
	display: flex;
	align-items: center;
	justify-content: center;
	text-align: center;
	padding: 6px;
	line-height: 1.3;
}
.auto-gray-input :deep(.el-input__wrapper),
:deep(.auto-gray-input .el-input__wrapper) {
	background: #f5f7fa !important;
	box-shadow: 0 0 0 1px #e4e7ed inset !important;
}
:deep(.auto-gray-input .el-input__inner) {
	color: #909399;
}
 :deep(.user-detail-dialog .el-dialog__body) {
	background: linear-gradient(180deg, #f5f9ff 0%, #fcfbff 100%);
	padding-top: 14px;
	padding-bottom: 14px;
 }
</style>
