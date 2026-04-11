import request from '/@/utils/request';

/**
 * 学校组织：学院 / 专业 / 班级
 * 若与你方 UPMS 路径不一致，只需改下列 path（常见为 MyBatis-Plus 分页：data.records + data.total）
 */
export const schoolCollegePage = (params?: Record<string, any>) => {
	return request({
		url: '/admin/college/page',
		method: 'get',
		params: { current: 1, size: 500, ...params },
	});
};

export const schoolMajorPage = (params?: Record<string, any>) => {
	return request({
		url: '/admin/major/page',
		method: 'get',
		params: { current: 1, size: 500, ...params },
	});
};

export const schoolClassPage = (params?: Record<string, any>) => {
	return request({
		url: '/admin/class/page',
		method: 'get',
		params: { current: 1, size: 500, ...params },
	});
};

/** 年级分页（班级表单选年级；路径不对时请与后端对齐） */
export const schoolGradePage = (params?: Record<string, any>) => {
	return request({
		url: '/admin/grade/page',
		method: 'get',
		params: { current: 1, size: 500, ...params },
	});
};

/** MyBatis-Plus 分页：records + total */
export function unwrapPageData(res: any): { records: any[]; total: number } {
	const d = res?.data;
	if (!d) return { records: [], total: 0 };
	if (Array.isArray(d)) return { records: d, total: d.length };
	return { records: d.records ?? [], total: Number(d.total ?? 0) };
}

/** 统一从 R.data 里取分页列表 */
export function unwrapOrgRecords(res: any): any[] {
	const d = res?.data;
	if (Array.isArray(d)) return d;
	if (d?.records && Array.isArray(d.records)) return d.records;
	return [];
}

export function orgEntityLabel(row: any): string {
	if (!row) return '';
	return String(row.name ?? row.collegeName ?? row.majorName ?? row.className ?? row.title ?? '');
}
