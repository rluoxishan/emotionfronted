import { RouteRecordRaw } from 'vue-router';
import pinia from '/@/stores/index';
import { useUserInfo } from '/@/stores/userInfo';
import { useRequestOldRoutes } from '/@/stores/requestOldRoutes';
import { Session } from '/@/utils/storage';
import { NextLoading } from '/@/utils/loading';
import { baseRoutes, notFoundAndNoPower, dynamicRoutes } from '/@/router/route';
import { formatTwoStageRoutes, formatFlatteningRoutes, router } from '/@/router/index';
import { useRoutesList } from '/@/stores/routesList';
import { useTagsViewRoutes } from '/@/stores/tagsViewRoutes';
import { useMenuApi } from '/@/api/admin/menu';

// 后端控制路由

// 引入 api 请求接口
const menuApi = useMenuApi();

/**
 * 后端菜单 path 与 `src/views` 下实际文件名不一致时，映射到 glob 可解析的路径（无首 `/`）。
 * 例如库表配的是 `/admin/custom-user/student`，页面在 `views/admin/user/student.vue`。
 */
const BACKEND_PATH_TO_VIEW: Record<string, string> = {
	'admin/custom-user/student': 'admin/user/student',
	'admin/custom-user/teacher': 'admin/user/teacher',
	'admin/custom-user/admin': 'admin/user/admin',
	/** 菜单常用 kebab-case，实现统一放在 `views/admin/schoolOrg` */
	'admin/school-org/index': 'admin/schoolOrg/index',
	/** 识别记录管理：兼容菜单误配到接口 path（带 /page） */
	'admin/record/face': 'admin/record/face',
	'admin/record/face/index': 'admin/record/face',
	'admin/record/face/page': 'admin/record/face',
	'admin/record/emotion': 'admin/record/emotion',
	'admin/record/emotion/index': 'admin/record/emotion',
	'admin/record/emotion/page': 'admin/record/emotion',
	'admin/student/emotion': 'admin/student/emotion',
	'admin/student/emotion/index': 'admin/student/emotion',
	'admin/student/emotion/page': 'admin/student/emotion',
	'admin/console/index': 'admin/console/index',
	'admin/student/emotion/dashboard': 'admin/console/index',
};

function resolveViewPathForGlob(pathNoLeadingSlash: string): string {
	const key = String(pathNoLeadingSlash || '')
		.replace(/\\/g, '/')
		.replace(/^\/+/, '');
	const mapped = BACKEND_PATH_TO_VIEW[key];
	return mapped != null ? mapped : key;
}

function extractMenuRoutesFromResponse(res: any): any[] {
	if (Array.isArray(res)) return res;
	let d = res?.data;
	// 兼容菜单接口 R 双层：{ code, data: { data: [...] } }
	if (d && typeof d === 'object' && !Array.isArray(d) && Array.isArray(d.data)) {
		d = d.data;
	}
	if (Array.isArray(d)) return d;
	if (Array.isArray(d?.data)) return d.data;
	if (Array.isArray(d?.records)) return d.records;
	if (Array.isArray(d?.list)) return d.list;
	if (Array.isArray(res?.records)) return res.records;
	return [];
}

/** 权限表 visible=0 等表示已废弃，不再参与动态路由与侧栏 */
function isMenuNodeDiscarded(n: any): boolean {
	if (n == null || typeof n !== 'object') return true;
	if (n.visible === false || String(n.visible ?? '') === '0') return true;
	const mv = n.meta?.visible;
	if (mv === false || String(mv ?? '') === '0') return true;
	return false;
}

/** 避免 children:null、数组含 null 导致 flatten / children[0] 报错 */
function sanitizeMenuTree(nodes: any[] | undefined): any[] {
	if (!Array.isArray(nodes)) return [];
	return nodes
		.filter((n) => n != null && typeof n === 'object' && !isMenuNodeDiscarded(n))
		.map((n) => {
			const rawCh = n.children;
			const children = Array.isArray(rawCh) ? sanitizeMenuTree(rawCh) : [];
			return { ...n, children };
		})
		.filter((n) => {
			const hasKids = Array.isArray(n.children) && n.children.length > 0;
			const p = n.path;
			const pathStr = p != null ? String(p).trim() : '';
			if (hasKids) return true;
			if (pathStr.startsWith('http')) return true;
			// 叶子且无 path：多为「按钮/权限占位」菜单，不参与路由
			return pathStr !== '';
		});
}

/**
 * 侧栏 SvgIcon 对 iconfont 的约定与 `route.ts` 一致：阿里图标应为 `iconfont icon-xxx` 双 class。
 * 接口里若只写 `icon-bell`、`icon-user`（你这份 JSON 里「识别记录管理」子项），会渲染成
 * `<i class="icon-bell">` 而缺少 `iconfont` 基类，字族不生效，看起来像没有图标。
 * 「字段管理」是 `iconfont icon-fuwenben`，能正常显示。
 */
function normalizeSideBarIconClass(raw: string): string {
	// 库表/复制粘贴里常见多余空格、全角空白，先压成单空格；否则 `iconfont  icon-xxx` 会匹配失败
	const s0 = String(raw ?? '')
		.trim()
		.replace(/\s+/g, ' ')
		.replace(/[\u200B-\u200D\uFEFF]/g, '');
	if (!s0) return '';
	// 图片/静态路径：侧栏用 SvgIcon 的 img 分支，不要补 iconfont
	if (s0.startsWith('http://') || s0.startsWith('https://') || s0.startsWith('//')) return s0;
	if (s0.startsWith('data:image')) return s0;
	if (s0.startsWith('/assets/') || s0.startsWith('/static/') || s0.startsWith('/@')) return s0;
	if (s0.startsWith('/src') || s0.match(/^\/[^/]+\.(png|jpe?g|gif|webp|svg)(\?.*)?$/i)) return s0;
	if (s0.startsWith('ele-')) return s0;
	if (s0.startsWith('local-')) return s0;
	if (s0.startsWith('fa ') || s0.startsWith('fa-')) return s0;
	// 已与「字段管理」一致
	if (s0.startsWith('iconfont ')) return s0;
	// 仅 `icon-xxx` 时补全基类
	if (s0.startsWith('icon-')) {
		return `iconfont ${s0}`;
	}
	return s0;
}

/** 后端菜单常在顶层带 name/icon，侧栏需 meta.title / meta.icon */
function normalizeBackendRouteMetaTree(nodes: any[] | undefined): void {
	if (!Array.isArray(nodes)) return;
	for (const item of nodes) {
		const prev = item.meta && typeof item.meta === 'object' ? { ...item.meta } : {};
		const title = prev.title ?? item.name ?? item.menuName ?? item.title ?? item.label ?? '';
		const titleStr = String(title);
		// 与「字段管理」等菜单一样：以库表/接口配置的 icon 为最高优先；兼容 icon 在 meta 根、menuIcon 等不同字段
		const strIcon = (v: unknown): string => {
			if (v == null) return '';
			const s = String(v).trim();
			if (s === '' || s === 'null' || s === 'undefined') return '';
			return s;
		};
		const anyItem = item as Record<string, unknown>;
		const iconFromMenu =
			strIcon(prev.icon) ||
			strIcon(anyItem.icon) ||
			strIcon(anyItem.menuIcon) ||
			strIcon(anyItem.menu_icon) ||
			strIcon(anyItem.meta && typeof anyItem.meta === 'object' ? (anyItem.meta as { icon?: unknown }).icon : '');
		// 无 icon 时：path/标题 命中「识别记录」相关才用语义兜底，避免覆盖你在库中配置的与字段管理相同的 icon
		const p = String(item.path ?? '')
			.toLowerCase()
			.replace(/\\/g, '/');
		const isRecordAdminPath =
			p.startsWith('/admin/record') || p.startsWith('admin/record/') || p === 'admin/record' || p.includes('/admin/record/');
		const isRecordByTitle = /识别记录|人脸识别记录|情绪识别记录/.test(titleStr);
		const iconRaw = iconFromMenu || (isRecordAdminPath || isRecordByTitle ? 'iconfont icon-rizhi' : '');
		const icon = normalizeSideBarIconClass(iconRaw);
		const enName = prev.enName ?? item.enName;
		const hideByFlag =
			prev.isHide === true ||
			item.hidden === true ||
			item.isHide === true ||
			item.visible === false ||
			String(item.visible ?? '') === '0';
		item.meta = {
			...prev,
			title: String(title),
			icon: String(icon || ''),
			...(enName != null && String(enName) !== '' ? { enName: String(enName) } : {}),
			isHide: !!hideByFlag,
			isKeepAlive: prev.isKeepAlive !== false && item.noCache !== true,
			isLink: prev.isLink ?? item.isLink ?? '',
			isIframe: prev.isIframe ?? item.isIframe ?? false,
		};
		normalizeBackendRouteMetaTree(item.children);
	}
}

/**
 * 获取目录下的 .vue、.tsx 全部文件
 * @method import.meta.glob
 * @link 参考：https://cn.vitejs.dev/guide/features.html#json
 */
const layouModules: any = import.meta.glob('../layout/routerView/*.{vue,tsx}');
const viewsModules: any = import.meta.glob('../views/**/*.{vue,tsx}');
const dynamicViewsModules: Record<string, Function> = Object.assign({}, { ...layouModules }, { ...viewsModules });

/**
 * 后端控制路由：初始化方法，防止刷新时路由丢失
 * @method NextLoading 界面 loading 动画开始执行
 * @method useUserInfo().setUserInfos() 触发初始化用户信息 pinia
 * @method useRequestOldRoutes().setRequestOldRoutes() 存储接口原始路由（未处理component），根据需求选择使用
 * @method setAddRoute 添加动态路由
 * @method setFilterMenuAndCacheTagsViewRoutes 设置路由到 pinia routesList 中（已处理成多级嵌套路由）及缓存多级嵌套数组处理后的一维数组
 */
export async function initBackEndControlRoutes() {
	// 界面 loading 动画开始执行
	if (window.nextLoading === undefined) NextLoading.start();
	// 无 token：返回 true 表示「无权限/勿跳转」，与 signInSuccess 里 isNoPower 语义一致（避免 false 误去 router.push）
	if (!Session.getToken()) return true;
	// 持久化/脏数据可能导致 routesList 为 null，避免 breadcrumb 等处出现 null[0]
	const routesStore = useRoutesList(pinia);
	if (!Array.isArray(routesStore.routesList)) {
		routesStore.$patch({ routesList: [] });
	}
	// 触发初始化用户信息 pinia
	await useUserInfo().setUserInfos();
	let res: any = { data: [] };
	try {
		res = await getBackEndControlRoutes();
	} catch {
		res = { data: [] };
	}
	const routeMenus = sanitizeMenuTree(extractMenuRoutesFromResponse(res));
	normalizeBackendRouteMetaTree(routeMenus);
	// 无登录权限时，添加判断
	// https://gitee.com/lyt-top/vue-next-admin/issues/I64HVO
	if (routeMenus.length <= 0) return Promise.resolve(true);
	// 存储接口原始路由（未处理component），根据需求选择使用
	useRequestOldRoutes().setRequestOldRoutes(JSON.parse(JSON.stringify(routeMenus)));
	// 处理路由（component），替换 baseRoutes（/@/router/route）第一个顶级 children 的路由
	baseRoutes[0].children = [...dynamicRoutes, ...(await backEndComponent(routeMenus))];
	// 添加动态路由
	await setAddRoute();
	// 设置路由到 pinia routesList 中（已处理成多级嵌套路由）及缓存多级嵌套数组处理后的一维数组
	await setFilterMenuAndCacheTagsViewRoutes();
	return false;
}

/**
 * 设置路由到 pinia routesList 中（已处理成多级嵌套路由）及缓存多级嵌套数组处理后的一维数组
 * @description 用于左侧菜单、横向菜单的显示
 * @description 用于 tagsView、菜单搜索中：未过滤隐藏的(isHide)
 */
export async function setFilterMenuAndCacheTagsViewRoutes() {
	const storesRoutesList = useRoutesList(pinia);
	storesRoutesList.setRoutesList(baseRoutes[0].children as any);
	setCacheTagsViewRoutes();
}

/**
 * 缓存多级嵌套数组处理后的一维数组
 * @description 用于 tagsView、菜单搜索中：未过滤隐藏的(isHide)
 */
export function setCacheTagsViewRoutes() {
	const storesTagsView = useTagsViewRoutes(pinia);
	const flat = formatFlatteningRoutes(baseRoutes);
	const two = flat ? formatTwoStageRoutes(flat) : false;
	const kids = Array.isArray(two) && two[0]?.children != null ? two[0].children : [];
	storesTagsView.setTagsViewRoutes(kids);
}

/**
 * 处理路由格式及添加捕获所有路由或 404 Not found 路由
 * @description 替换 baseRoutes（/@/router/route）第一个顶级 children 的路由
 * @returns 返回替换后的路由数组
 */
export function setFilterRouteEnd() {
	const flat = formatFlatteningRoutes(baseRoutes);
	let filterRouteEnd: any = flat ? formatTwoStageRoutes(flat) : false;
	if (!Array.isArray(filterRouteEnd) || !filterRouteEnd[0]) {
		const root = baseRoutes[0];
		return [
			{
				path: '/',
				component: root.component,
				name: root.name,
				redirect: root.redirect,
				meta: root.meta || { isKeepAlive: true },
				children: [...(Array.isArray(root.children) ? root.children : []), ...notFoundAndNoPower],
			},
		];
	}
	filterRouteEnd[0].children = [...(filterRouteEnd[0].children || []), ...notFoundAndNoPower];
	return filterRouteEnd;
}

/**
 * 添加动态路由
 * @method router.addRoute
 * @description 此处循环为 baseRoutes（/@/router/route）第一个顶级 children 的路由一维数组，非多级嵌套
 * @link 参考：https://next.router.vuejs.org/zh/api/#addroute
 */
export async function setAddRoute() {
	await setFilterRouteEnd().forEach((route: RouteRecordRaw) => {
		router.addRoute(route);
	});
}

/**
 * 请求后端路由菜单接口
 * @description isRequestRoutes 为 true，则开启后端控制路由
 * @returns 返回后端路由菜单数据
 */
export function getBackEndControlRoutes() {
	return menuApi.getAdminMenu();
}

/**
 * 重新请求后端路由菜单接口
 * @description 用于菜单管理界面刷新菜单（未进行测试）
 * @description 路径：/src/views/admin/menu/component/addMenu.vue
 */
export async function setBackEndControlRefreshRoutes() {
	await getBackEndControlRoutes();
}

/**
 * 后端路由 component 转换
 * @param routes 后端返回的路由表数组
 * @returns 返回处理成函数后的 component
 */
export function backEndComponent(routes: any) {
	if (!routes || !Array.isArray(routes)) return [];
	return routes.map((item: any) => {
		if (item.path && item.path.startsWith('http')) {
			if (!item.meta) item.meta = {};
			if (item.meta.isIframe) {
				item.component = () => import('/@/layout/routerView/iframes.vue');
			} else {
				item.component = () => import('/@/layout/routerView/link.vue');
			}
			item.path = '/iframes/' + window.btoa(item.path);
		} else {
			const compRaw = item.component != null && String(item.component).trim() !== '' ? String(item.component) : '';
			const pathRaw = item.path != null && String(item.path).trim() !== '' ? String(item.path) : '';
			let pathForView = (compRaw || pathRaw).split('/:')[0].split('?')[0].replace(/^\//, '');
			pathForView = resolveViewPathForGlob(pathForView);
			if (pathForView) {
				const low = pathForView.toLowerCase();
				if (low === 'layout' || low === 'layouts/default' || low === 'layout/index') {
					item.component = () => import('/@/layout/routerView/parent.vue');
				} else {
					const loaded = dynamicImport(dynamicViewsModules, pathForView);
					if (loaded) {
						item.component = loaded;
					} else if (Array.isArray(item.children) && item.children.length > 0) {
						// 目录：path 仅为前缀（如 /admin）或尚未配置 component 时，用父级容器挂子路由
						item.component = () => import('/@/layout/routerView/parent.vue');
					}
				}
			} else if (Array.isArray(item.children) && item.children.length > 0) {
				item.component = () => import('/@/layout/routerView/parent.vue');
			}
		}
		item.children && backEndComponent(item.children);
		const ch = item.children;
		if (Array.isArray(ch) && ch.length > 0 && ch[0] != null) {
			item.redirect = ch[0].path;
		}
		return item;
	});
}

/**
 * 后端路由 component 转换函数
 * @param dynamicViewsModules 获取目录下的 .vue、.tsx 全部文件
 * @param component 当前要处理项 component
 * @returns 返回处理成函数后的 component
 */
export function dynamicImport(dynamicViewsModules: Record<string, Function>, component: string) {
	const keys = Object.keys(dynamicViewsModules);

	const matchKeys = keys.filter((key) => {
		const k = key.replace(/..\/views|../, '');
		return k.startsWith(`${component}.vue`) || k.startsWith(`/${component}.vue`);
	});
	if (matchKeys?.length === 1) {
		const matchKey = matchKeys[0];
		return dynamicViewsModules[matchKey];
	}
	if (matchKeys?.length > 1) {
		return false;
	}
}
