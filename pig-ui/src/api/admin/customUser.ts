import request from '/@/utils/request';

/** GET 档案/详情（数据一致） */
export const getCustomUserProfile = (userId: string | number) => {
	return request({
		url: `/admin/custom-user/profile/${userId}`,
		method: 'get',
	});
};

export const getCustomUserDetails = (userId: string | number) => {
	return request({
		url: `/admin/custom-user/details/${userId}`,
		method: 'get',
	});
};

/** 分页列表 */
export const customUserPage = (params: Record<string, any>) => {
	return request({
		url: '/admin/custom-user/page',
		method: 'get',
		params,
	});
};

/** 新增 */
export const addCustomUser = (data: Record<string, any>) => {
	return request({
		url: '/admin/custom-user',
		method: 'post',
		data,
	});
};

/** 修改 */
export const updateCustomUser = (data: Record<string, any>) => {
	return request({
		url: '/admin/custom-user',
		method: 'put',
		data,
	});
};

/** 修改状态（仅 0 / 1） */
export const patchCustomUserStatus = (data: { userId: string | number; status: number }) => {
	return request({
		url: '/admin/custom-user/status',
		method: 'patch',
		data,
	});
};

/** 软删除，请求体为 ID 数组 */
export const delCustomUser = (ids: (string | number)[]) => {
	return request({
		url: '/admin/custom-user',
		method: 'delete',
		data: ids,
	});
};

/** 重置密码 */
export const resetCustomUserPassword = (data: { userId: string | number; newPassword: string }) => {
	return request({
		url: '/admin/custom-user/password/reset',
		method: 'post',
		data,
	});
};

/** 查询用户已分配角色 ID */
export const getCustomUserRoleIds = (userId: string | number) => {
	return request({
		url: `/admin/custom-user/roles/${userId}`,
		method: 'get',
	});
};

/** 分配用户角色（覆盖式） */
export const assignCustomUserRoles = (data: { userId: string | number; roleIds: string[] }) => {
	return request({
		url: '/admin/custom-user/roles',
		method: 'put',
		data,
	});
};

/** 批量导入（excel、facesZip 至少传一个；仅 zip 时更新已存在用户人脸） */
export const importCustomUsers = (
	formData: FormData,
	params?: { strictFaceMatch?: boolean; dryRun?: boolean }
) => {
	return request({
		url: '/admin/custom-user/import',
		method: 'post',
		data: formData,
		params,
		// 勿手动写 multipart/form-data：缺少 boundary 时服务端无法解析；交给 axios 自动带 boundary
	});
};

/** 按筛选条件导出（返回 Excel blob） */
export const exportCustomUsers = (params: Record<string, any>) => {
	return request({
		url: '/admin/custom-user/export',
		method: 'get',
		params,
		responseType: 'blob',
	});
};
