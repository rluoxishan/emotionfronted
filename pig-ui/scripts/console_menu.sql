-- =============================================================================
-- 控制台菜单（情绪管理大屏）
-- 页面：pig-ui/src/views/admin/console/index.vue
-- 接口：GET /admin/student/emotion/dashboard
-- 权限：emotion_record_view 或 record_emotion_view（与接口 @PreAuthorize 一致）
--
-- 若已在 route.ts dynamicRoutes 中静态注册，可不执行本脚本；
-- 生产环境建议走 sys_menu + 角色授权，便于排序与权限控制。
-- =============================================================================

-- SELECT menu_id, name, path FROM sys_menu WHERE path LIKE '%console%';

/*
INSERT INTO sys_menu (
	menu_id, name, en_name, permission, parent_id, icon, path, component,
	menu_type, sort_order, visible, keep_alive, embedded, del_flag, create_time, update_time
) VALUES (
	888810,
	N'控制台',
	'console',
	NULL,
	0,
	'iconfont icon-shuju',
	'/admin/console/index',
	'admin/console/index',
	'0',
	5,
	'1',
	'1',
	'0',
	'0',
	NOW(),
	NOW()
);

INSERT INTO sys_role_menu (role_id, menu_id) VALUES (1, 888810);
*/
