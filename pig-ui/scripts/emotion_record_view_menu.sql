-- =============================================================================
-- 权限标识：emotion_record_view
-- 与 pig-upms-biz 中「情绪识别记录」「学生情绪汇总」等接口的
--   @HasPermission("emotion_record_view") / @PreAuthorize 一致。
--
-- 现象：GET /admin/record/emotion/page、
--       GET /admin/student/emotion/student-emotion-status/page
--       返回 {"code":1,"msg":"不允许访问"} 时，多为当前登录用户 JWT 的
--       authorities 中不包含字符串 emotion_record_view。
--
-- 处理：在 sys_menu 增加一条「按钮」类型菜单（menu_type = '1'），permission 填
--       emotion_record_view；在「角色管理」里给角色勾选该按钮并保存；
--       退出重新登录（或清缓存）以换新 Token。
--
-- 【常见误区】已在 sys_menu 里配置了 emotion_record_view 仍「不允许访问」
-- 1）permission 写在「菜单/目录」行上（menu_type='0'），而当前 Pig 版本只在 JWT 里
--    收集「按钮」权限（menu_type='1'）→ Token 里没有 emotion_record_view。
--    处理：在「学生情绪管理」下再建一条类型=按钮 的子项，permission 仍填
--    emotion_record_view（或让后端改为同时识别菜单级 permission）。
-- 2）菜单里有 permission，但 sys_role_menu 未关联当前角色 → 同样进不了 Token。
--    处理：角色管理里展开树，勾选该菜单/按钮节点后保存。
-- 3）「查看情绪识别记录」若 permission 为 record_emotion_view，与 emotion_record_view
--    是两条不同权限；接口若写的是 emotion_record_view，仅勾 97 行不够。
-- 4）改完库务必重新登录；可用 jwt.io 看 access_token 里 authorities 是否含目标字符串。
-- =============================================================================

-- 1）查是否已有（有则只做角色关联即可）
-- SELECT menu_id, name, permission, parent_id FROM sys_menu WHERE permission = 'emotion_record_view';

-- 2）查父菜单：建议挂在「识别记录管理」或「学生情绪管理」对应菜单下（parent_id 填其父 menu_id）
-- SELECT menu_id, name, path FROM sys_menu WHERE path LIKE '%emotion%' OR name LIKE '%情绪%';

-- 3）插入按钮菜单（请按库表结构调整列名；menu_id 请改为全局未占用的 ID）
/*
INSERT INTO sys_menu (
	menu_id,
	name,
	en_name,
	permission,
	parent_id,
	icon,
	path,
	component,
	menu_type,
	sort_order,
	visible,
	keep_alive,
	embedded,
	del_flag,
	create_time,
	update_time
) VALUES (
	888801,
	N'情绪识别记录查看',
	'emotion record view',
	'emotion_record_view',
	1000,
	NULL,
	NULL,
	NULL,
	'1',
	90,
	'0',
	'0',
	'0',
	'0',
	NOW(),
	NOW()
);
*/

-- 4）给管理员角色授权（role_id、menu_id 按实际修改）
/*
INSERT INTO sys_role_menu (role_id, menu_id) VALUES (1, 888801);
*/
