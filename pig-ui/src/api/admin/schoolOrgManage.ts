import request from '/@/utils/request';

/** pig-boot: `/admin/school-org`；直连 UPMS 无 /admin 时请改 VITE 代理或此处前缀 */
const BASE = '/admin/school-org';

/** 组织树（keyword 可选模糊过滤） */
export const schoolOrgTree = (params?: { keyword?: string }) => {
	return request({
		url: `${BASE}/tree`,
		method: 'get',
		params,
	});
};

/**
 * 与 schoolOrg.ts 中 /admin/college/page 等并列的 school-org 分页（若后端仅在 /admin/school-org 暴露分页，可只用下列接口）
 */
export const schoolOrgCollegePage = (params?: Record<string, any>) =>
	request({ url: `${BASE}/college/page`, method: 'get', params: { current: 1, size: 10, ...params } });
export const schoolOrgMajorPage = (params?: Record<string, any>) =>
	request({ url: `${BASE}/major/page`, method: 'get', params: { current: 1, size: 10, ...params } });
export const schoolOrgClassPage = (params?: Record<string, any>) =>
	request({ url: `${BASE}/class/page`, method: 'get', params: { current: 1, size: 10, ...params } });
export const schoolOrgGradePage = (params?: Record<string, any>) =>
	request({ url: `${BASE}/grade/page`, method: 'get', params: { current: 1, size: 200, ...params } });
export const schoolOrgGradeList = (params?: Record<string, any>) =>
	request({ url: `${BASE}/grade/list`, method: 'get', params });

/** 以下为可选详情接口：若后端未实现，编辑时仅用树节点字段兜底 */
export const getSchoolCollege = (id: number) =>
	request({
		url: `${BASE}/college/${id}`,
		method: 'get',
	});

export const getSchoolMajor = (id: number) =>
	request({
		url: `${BASE}/major/${id}`,
		method: 'get',
	});

export const getSchoolGrade = (id: number) =>
	request({
		url: `${BASE}/grade/${id}`,
		method: 'get',
	});

export const getSchoolClass = (id: number) =>
	request({
		url: `${BASE}/class/${id}`,
		method: 'get',
	});

/** 学院 */
export const addCollege = (data: Record<string, unknown>) =>
	request({ url: `${BASE}/college`, method: 'post', data });
export const updateCollege = (data: Record<string, unknown>) =>
	request({ url: `${BASE}/college`, method: 'put', data });
export const deleteCollege = (id: number) => request({ url: `${BASE}/college/${id}`, method: 'delete' });

/** 专业 */
export const addMajor = (data: Record<string, unknown>) =>
	request({ url: `${BASE}/major`, method: 'post', data });
export const updateMajor = (data: Record<string, unknown>) =>
	request({ url: `${BASE}/major`, method: 'put', data });
export const deleteMajor = (id: number) => request({ url: `${BASE}/major/${id}`, method: 'delete' });

/** 年级 */
export const addGrade = (data: Record<string, unknown>) =>
	request({ url: `${BASE}/grade`, method: 'post', data });
export const updateGrade = (data: Record<string, unknown>) =>
	request({ url: `${BASE}/grade`, method: 'put', data });
export const deleteGrade = (id: number) => request({ url: `${BASE}/grade/${id}`, method: 'delete' });

/** 班级 */
export const addClass = (data: Record<string, unknown>) =>
	request({ url: `${BASE}/class`, method: 'post', data });
export const updateClass = (data: Record<string, unknown>) =>
	request({ url: `${BASE}/class`, method: 'put', data });
export const deleteClass = (id: number) => request({ url: `${BASE}/class/${id}`, method: 'delete' });

/** 指派/取消班主任（teacherUserId 为 user_base.id，省略或 null 为取消） */
export const putClassHeadmaster = (data: { classId: number; teacherUserId: number | null | undefined }) =>
	request({ url: `${BASE}/class/headmaster`, method: 'put', data });

/** 当前用户任班主任的班级列表 */
export const listHeadmasterMineClasses = () =>
	request({ url: `${BASE}/class/headmaster/mine`, method: 'get' });

/** 指定教师（user_base.id）担任班主任的班级 */
export const listHeadmasterClassesByTeacher = (teacherUserId: number | string) =>
	request({ url: `${BASE}/class/headmaster/by-teacher`, method: 'get', params: { teacherUserId } });

/** 某学院下可指派班主任的班级候选项 */
export const listClassHeadmasterCandidates = (collegeId: number | string) =>
	request({ url: `${BASE}/class/headmaster/candidates`, method: 'get', params: { collegeId } });

/** 专业下班级列表（含班主任：headmasterUserId、headmasterName、teacherId） */
export type ClassInfoListVO = {
	id?: number | string;
	className?: string;
	classCode?: string;
	majorId?: number | string;
	gradeId?: number | string;
	status?: number;
	/** teacher_info.id */
	teacherId?: number | string;
	/** user_base.id，指派接口 teacherUserId 用此字段 */
	headmasterUserId?: number | string | null;
	headmasterName?: string | null;
	headmasterLoginAccount?: string | null;
};

export const listSchoolClasses = (params: { majorId: number | string; keyword?: string }) =>
	request({ url: `${BASE}/class/list`, method: 'get', params });
