/**

 * 将单一的「自定义用户列表」菜单项展开为：学生 / 教师 / 管理员 / 全部 四个子路由（与后端菜单 11915–11917 语义对齐）。

 * 仅在节点为叶子且 path 为 /admin/user/index 时处理；若后端已配置子菜单则不动。

 */



const CUSTOM_USER_LIST_PATH = '/admin/user/index';



function normPath(p: unknown): string {

	let s = String(p ?? '')

		.replace(/\\/g, '/')

		.replace(/\/+$/, '');

	if (s && !s.startsWith('/')) s = `/${s}`;

	return s;

}



function isCustomUserListLeaf(n: any): boolean {

	if (!n || Array.isArray(n.children) && n.children.length > 0) return false;

	const p = normPath(n.path).toLowerCase();

	const target = CUSTOM_USER_LIST_PATH.toLowerCase();

	return p === target || p.endsWith('/admin/user/index');

}



function wrapCustomUserManagementGroup(leaf: any): any {

	const meta = { ...(leaf.meta || {}) };

	const icon = meta.icon || 'iconfont icon-yonghu';

	const keepAlive = meta.isKeepAlive !== false;

	const baseMeta = {

		...meta,

		icon,

		isHide: false,

		isKeepAlive: keepAlive,

		isLink: meta.isLink ?? '',

	};

	return {

		...leaf,

		path: '/admin/user',

		name: leaf.name || 'customUserManagement',

		component: undefined,

		meta: {

			...baseMeta,

			title: meta.title || '用户管理',

		},

		redirect: '/admin/user/student',

		children: [

			{

				path: '/admin/user/student',

				name: 'customUserStudent',

				meta: { ...baseMeta, title: '学生用户管理' },

			},

			{

				path: '/admin/user/teacher',

				name: 'customUserTeacher',

				meta: { ...baseMeta, title: '教师用户管理' },

			},

			{

				path: '/admin/user/admin',

				name: 'customUserAdminList',

				meta: { ...baseMeta, title: '管理员用户管理' },

			},

			{

				...leaf,

				path: CUSTOM_USER_LIST_PATH,

				name: 'customUserAll',

				meta: {

					...baseMeta,

					title: '全部用户',

				},

				children: [],

			},

		],

	};

}



function replaceCustomUserLeaf(nodes: any[]): boolean {

	for (let i = 0; i < nodes.length; i++) {

		const n = nodes[i];

		if (isCustomUserListLeaf(n)) {

			nodes[i] = wrapCustomUserManagementGroup(n);

			return true;

		}

		if (Array.isArray(n.children) && n.children.length && replaceCustomUserLeaf(n.children)) return true;

	}

	return false;

}



/** 深拷贝后注入，避免污染接口原始数据 */

export function injectCustomUserManagementMenus(nodes: any[] | undefined): any[] {

	if (!Array.isArray(nodes) || !nodes.length) return nodes || [];

	const cloned = JSON.parse(JSON.stringify(nodes));

	replaceCustomUserLeaf(cloned);

	return cloned;

}



/** 门户兜底菜单：与 inject 后结构一致 */

export function buildScopedCustomUserFallbackLeaf(): any {

	return wrapCustomUserManagementGroup({

		name: 'customUserMgmtFallback',

		path: CUSTOM_USER_LIST_PATH,

		meta: {

			title: '用户管理',

			icon: 'iconfont icon-yonghu',

			isHide: false,

			isKeepAlive: true,

			isLink: '',

		},

	});

}


