/**
 * 自定义用户相关菜单 ID（与后端 saveRoleMenus 约定一致）
 * - 勾选任一「分类型管理」时须同时勾选「查看」，仅影响列表查询能力（custom_user_view）
 */
export const MENU_ID_CUSTOM_USER_VIEW = 11901;

export const MENU_IDS_CUSTOM_USER_TYPE_MANAGEMENT = [11915, 11916, 11917] as const;

export function hasAnyCustomUserTypeManagementMenu(ids: readonly (string | number | undefined | null)[]): boolean {
	const set = new Set(ids.filter((x) => x != null && x !== '').map(String));
	return MENU_IDS_CUSTOM_USER_TYPE_MANAGEMENT.some((id) => set.has(String(id)));
}

/** 若包含任一分类型管理菜单，则并入查看菜单 ID（去重） */
export function mergeCustomUserViewIntoCheckedMenuIds(ids: readonly (string | number)[]): string[] {
	const s = new Set(ids.map(String));
	if (hasAnyCustomUserTypeManagementMenu(Array.from(s))) {
		s.add(String(MENU_ID_CUSTOM_USER_VIEW));
	}
	return Array.from(s);
}
