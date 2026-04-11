-- ---------------------------------------------------------------------------
-- 自定义用户：分类型「管理」菜单（与前端 roleMenuIds 常量、后端 saveRoleMenus 约定对齐）
-- 执行前请将 @parent_menu_id 替换为「用户管理」或「自定义用户」父菜单的 menu_id。
-- 若库中已存在相同 menu_id，请勿重复插入，仅作环境初始化参考。
-- ---------------------------------------------------------------------------

-- 11901：自定义用户查看（custom_user_view）— 一般由既有脚本维护，此处仅作文档引用
-- INSERT ... 11901 ...

-- 11915：学生管理入口（示例 permission，请与后端 Controller 上实际权限标识一致）
-- INSERT INTO sys_menu (menu_id, name, permission, parent_id, path, component, menu_type, sort_order, icon, del_flag)
-- VALUES (11915, '学生用户管理', 'custom_user_student_mgmt', @parent_menu_id, NULL, NULL, '1', 15, NULL, '0');

-- 11916：教师管理入口
-- INSERT INTO sys_menu (menu_id, name, permission, parent_id, path, component, menu_type, sort_order, icon, del_flag)
-- VALUES (11916, '教师用户管理', 'custom_user_teacher_mgmt', @parent_menu_id, NULL, NULL, '1', 16, NULL, '0');

-- 11917：管理员管理入口
-- INSERT INTO sys_menu (menu_id, name, permission, parent_id, path, component, menu_type, sort_order, icon, del_flag)
-- VALUES (11917, '管理员用户管理', 'custom_user_admin_mgmt', @parent_menu_id, NULL, NULL, '1', 17, NULL, '0');
