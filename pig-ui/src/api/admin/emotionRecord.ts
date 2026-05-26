import request from '/@/utils/request';

/** 人脸识别记录分页 */
export const faceRecordPage = (params: Record<string, any>) => {
	return request({
		url: '/admin/record/face/page',
		method: 'get',
		params,
	});
};

/** 情绪识别记录分页（全量，慎用） */
export const emotionRecordPage = (params: Record<string, any>) => {
	return request({
		url: '/admin/record/emotion/page',
		method: 'get',
		params,
	});
};

/** 管理端：指定用户情绪识别记录分页（按需加载，与学生档案「查看识别记录」同路径） */
export const emotionRecordPageByUser = (userId: string | number, params?: Record<string, any>) => {
	return request({
		url: `/admin/record/emotion/user/${userId}/page`,
		method: 'get',
		params: { current: 1, size: 50, ...params },
	});
};

/**
 * 管理端：`student_emotion_status` 分页（pig-upms-biz）
 * GET `/admin/student/emotion/student-emotion-status/page`
 * 权限：JWT 需含 `emotion_record_view` 或 `record_emotion_view` 之一（以实际网关配置为准）
 * `records` 项为 `AdminStudentEmotionStatusVO`（汇总字段 + phone、studentCode、gender、genderText、orgFullText 等）
 * Query：`current`、`size`；可选 `studentId`（= student_info.id）、`emotionStatus`（1 正常 / 2 预警 / 3 异常）
 */
export const studentEmotionStatusPage = (params: Record<string, any>) => {
	return request({
		url: '/admin/student/emotion/student-emotion-status/page',
		method: 'get',
		params,
	});
};

/**
 * 按学生查一条汇总：GET `/admin/student/emotion/student-emotion-status/by-student/{studentId}`
 * `studentId` = `student_info.id`（表字段 student_id）；无行时 `data` 为 `null` 且 `code === 0`
 */
export const studentEmotionStatusByStudent = (studentId: string | number) => {
	return request({
		url: `/admin/student/emotion/student-emotion-status/by-student/${studentId}`,
		method: 'get',
	});
};

/**
 * 按汇总表主键：GET `/admin/student/emotion/student-emotion-status/{id}`
 * 不存在时 `data` 多为 `null`（以实际为准）
 */
export const studentEmotionStatusById = (id: string | number) => {
	return request({
		url: `/admin/student/emotion/student-emotion-status/${id}`,
		method: 'get',
	});
};

/** 管理端汇总行 VO：`student_emotion_status` + 手机/学号/性别/组织中文（pig-upms-biz） */
export type AdminStudentEmotionStatusVO = {
	id?: number | string;
	/** = student_info.id */
	studentId?: number | string | null;
	/** user_base.id（来自 student_info.user_id）；为空则无法调情绪识别分页 */
	userId?: string | number | null;
	emotionStatus?: number | null;
	abnormalInfo?: string | null;
	checkTime?: string | null;
	checkType?: string | null;
	remark?: string | null;
	createTime?: string | null;
	updateTime?: string | null;
	phone?: string | null;
	studentCode?: string | null;
	/** user_base.gender：1 男、2 女、0 未知 */
	gender?: number | null;
	genderText?: string | null;
	/** 学院 · 专业 · 年级 · 班级（中文 ·，缺段省略） */
	orgFullText?: string | null;
	/** user_base.real_name */
	realName?: string | null;
};

/** @deprecated 请使用 AdminStudentEmotionStatusVO */
export type StudentEmotionStatusVO = AdminStudentEmotionStatusVO;

/** 管理端：批量分析并回填 `student_emotion_status`（空表首轮补数；见 nextAfterStudentId 循环） */
export type StudentEmotionBatchAnalysisBody = {
	batchSize?: number;
	afterStudentId?: number | null;
	backfillJudgeLimit?: number;
};

export const postStudentEmotionBatchAnalysis = (data?: StudentEmotionBatchAnalysisBody) => {
	return request({
		url: '/admin/student/emotion/analysis',
		method: 'post',
		data: data ?? {},
	});
};
