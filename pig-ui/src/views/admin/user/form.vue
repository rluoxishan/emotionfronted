<template>
	<div class="system-user-dialog-container">
		<el-dialog :close-on-click-modal="false" :title="dataForm.id ? $t('common.editBtn') : $t('common.addBtn')" draggable v-model="visible" width="800px">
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
					<!-- 头像预览与修改（不改变其他表单字段，仅提供本地预览并设置 avatarUrl） -->
					<el-col :span="24" class="mb16">
						<div style="display:flex;align-items:center;gap:12px">
							<el-image v-if="dataForm.avatarUrl || dataForm.faceUrl" :src="dataForm.avatarUrl || dataForm.faceUrl" fit="cover" class="form-avatar" style="width:84px;height:84px;border-radius:6px" />
							<div>
								<el-button size="small" @click="triggerAvatarInput">修改头像</el-button>
								<div class="mt6 text-muted">（选择本地图片仅用于预览，保存后需后端上传）</div>
							</div>
							<input ref="avatarInput" type="file" accept="image/*" style="display:none" @change="onAvatarSelected" />
						</div>
					</el-col>
					<el-col v-if="dataForm.id" :span="12" class="mb16">
						<el-form-item :label="$t('customUser.loginAccount')">
							<el-input v-model="dataForm.loginAccount" disabled />
						</el-form-item>
					</el-col>
					<el-col :span="dataForm.id ? 12 : 24" class="mb16">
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
					<el-col :span="12" class="mb16">
						<el-form-item :label="$t('sysuser.nickname')" prop="nickname">
							<el-input v-model="dataForm.nickname" clearable />
						</el-form-item>
					</el-col>
					<el-col :span="12" class="mb16">
						<el-form-item :label="$t('customUser.realName')" prop="realName">
							<el-input v-model="dataForm.realName" clearable />
						</el-form-item>
					</el-col>
					<el-col :span="12" class="mb16">
						<el-form-item :label="$t('customUser.gender')" prop="gender">
							<el-select v-model="dataForm.gender" class="w100" clearable>
								<el-option v-for="item in gender" :key="item.value" :label="item.label" :value="Number(item.value)" />
							</el-select>
						</el-form-item>
					</el-col>
					<el-col :span="12" class="mb16">
						<el-form-item :label="dataForm.id ? $t('sysuser.phone') : $t('customUser.phoneAsLogin')" prop="phone">
							<el-input v-model="dataForm.phone" clearable :placeholder="$t('customUser.phoneInputTip')" />
						</el-form-item>
					</el-col>
					<el-col :span="12" class="mb16">
						<el-form-item :label="$t('sysuser.email')" prop="email">
							<el-input v-model="dataForm.email" clearable />
						</el-form-item>
					</el-col>
					<el-col :span="12" class="mb16">
						<el-form-item :label="$t('customUser.avatarUrl')" prop="avatarUrl">
							<el-input v-model="dataForm.avatarUrl" clearable />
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
					<el-divider content-position="left">{{ $t('customUser.sectionStudent') }}</el-divider>
					<el-row :gutter="20">
						<el-col :span="12" class="mb16">
							<el-form-item :label="$t('customUser.studentCode')" prop="studentCode">
								<el-input v-model="dataForm.studentCode" clearable />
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
					<el-divider content-position="left">{{ $t('customUser.sectionTeacher') }}</el-divider>
					<el-row :gutter="20">
						<el-col :span="12" class="mb16">
							<el-form-item :label="$t('customUser.teacherCode')" prop="teacherCode">
								<el-input v-model="dataForm.teacherCode" clearable />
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
					<el-divider content-position="left">{{ $t('customUser.sectionAdmin') }}</el-divider>
					<el-row :gutter="20">
						<el-col :span="12" class="mb16">
							<el-form-item :label="$t('customUser.adminEmployeeCode')" prop="teacherCode">
								<el-input v-model="dataForm.teacherCode" clearable />
							</el-form-item>
						</el-col>
						<el-col :span="12" class="mb16">
							<el-form-item :label="$t('customUser.adminType')" prop="adminType">
								<el-select v-model="dataForm.adminType" class="w100" clearable>
									<el-option v-for="item in custom_user_type" :key="item.value" :label="item.label" :value="Number(item.value)" />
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
			<template #footer>
				<span class="dialog-footer">
					<el-button @click="visible = false">{{ $t('common.cancelButtonText') }}</el-button>
					<el-button v-if="dataForm.id" v-auth="'custom_user_edit'" plain type="warning" :disabled="loading" @click="handleResetPwd">
						{{ $t('customUser.resetPwd') }}
					</el-button>
					<el-button type="primary" :disabled="loading" @click="onSubmit">{{ $t('common.confirmButtonText') }}</el-button>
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
	const reader = new FileReader();
	reader.onload = () => {
		// 将 preview data URL 放入 avatarUrl 字段做预览，实际保存时后端上传逻辑可再补充
		(dataForm as any).avatarUrl = String(reader.result || '');
	};
	reader.readAsDataURL(f);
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
	dataForm.avatarUrl = b.avatarUrl ?? '';
	dataForm.birthday = b.birthday ?? '';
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
		dataForm.enrollmentDate = s.enrollmentDate ?? '';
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
	const o: Record<string, any> = {
		loginAccount: dataForm.phone,
		password: dataForm.password,
		nickname: dataForm.nickname,
		realName: dataForm.realName,
		gender: dataForm.gender,
		phone: dataForm.phone,
		email: dataForm.email,
		avatarUrl: dataForm.avatarUrl || '',
		birthday: dataForm.birthday || null,
		userType: dataForm.userType,
		status: dataForm.status,
	};
	if (dataForm.userType === 'student') {
		Object.assign(o, {
			studentCode: dataForm.studentCode || null,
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
			teacherCode: dataForm.teacherCode || null,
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
			teacherCode: dataForm.teacherCode || null,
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
		avatarUrl: dataForm.avatarUrl || '',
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
	resetForm();
	clearOrgOptions();
	await nextTick();
	dataFormRef.value?.resetFields();
	if (id) {
		try {
			loading.value = true;
			const res = await getCustomUserDetails(id);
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
});
</script>

<style scoped>
 .form-avatar { width:84px; height:84px; border-radius:6px; background:#f5f5f5 }
 .mt6 { margin-top:6px }
 .text-muted { color:#8b8b8b; font-size:12px }
</style>
