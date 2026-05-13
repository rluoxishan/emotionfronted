<template>
	<div class="h100" v-show="!isTagsViewCurrenFull">
		<el-aside class="layout-aside" :class="setCollapseStyle">
			<Logo v-if="setShowLogo" />
			<el-scrollbar class="flex-auto" ref="layoutAsideScrollbarRef" @mouseenter="onAsideEnterLeave(true)" @mouseleave="onAsideEnterLeave(false)">
				<Vertical :menuList="state.menuList" />
			</el-scrollbar>

			<!-- 左侧底部账户面板 -->
			<div class="layout-aside-account" @mouseenter="onAsideEnterLeave(true)" @mouseleave="onAsideEnterLeave(false)">
				<div class="account-summary" @click="accountOpen = !accountOpen">
					<img :src="userInfos.user?.avatar || userInfos.photo || ''" class="account-avatar" />
					<div class="account-name" v-if="!themeConfig.isCollapse">{{ userInfos.user?.username || userInfos.userName || '—' }}</div>
					<i class="iconfont icon-xiala" style="margin-left:auto" />
				</div>
				<div class="account-actions" v-show="accountOpen">
					<el-button type="text" class="w-full" @click="openPersonal">个人中心</el-button>
					<el-button type="text" class="w-full" @click="onLogout">退出登录</el-button>
				</div>
				<!-- 个人信息抽屉（复用原有 personal.vue） -->
				<PersonalDrawer ref="personalDrawerRef" />
			</div>
		</el-aside>
	</div>
</template>

<script setup lang="ts" name="layoutAside">
import { defineAsyncComponent, reactive, computed, watch, onBeforeMount, ref, nextTick } from 'vue';
import { storeToRefs } from 'pinia';
import pinia from '/@/stores/index';
import { useRoutesList } from '/@/stores/routesList';
import { useThemeConfig } from '/@/stores/themeConfig';
import { useTagsViewRoutes } from '/@/stores/tagsViewRoutes';
import mittBus from '/@/utils/mitt';
import { useI18n } from 'vue-i18n';
import { useUserInfo } from '/@/stores/userInfo';
import { ElMessageBox } from 'element-plus';
import { logout } from '/@/api/login';

// 引入组件
const Logo = defineAsyncComponent(() => import('/@/layout/logo/index.vue'));
const Vertical = defineAsyncComponent(() => import('/@/layout/navMenu/vertical.vue'));
const PersonalDrawer = defineAsyncComponent(() => import('/@/views/admin/user/personal.vue'));
const { locale } = useI18n();
// 定义变量内容
const layoutAsideScrollbarRef = ref();
const stores = useRoutesList();
const storesThemeConfig = useThemeConfig();
const storesTagsViewRoutes = useTagsViewRoutes();
const { routesList } = storeToRefs(stores);
const { themeConfig } = storeToRefs(storesThemeConfig);
const { isTagsViewCurrenFull } = storeToRefs(storesTagsViewRoutes);
const state = reactive<AsideState>({
	menuList: [],
	clientWidth: 0,
});

// 侧边栏底部账户面板
const accountOpen = ref(false);
const personalDrawerRef = ref();
const userStore = useUserInfo();
const { userInfos } = storeToRefs(userStore);

const openPersonal = () => {
	personalDrawerRef.value?.open?.();
	accountOpen.value = false;
};

const onLogout = () => {
	ElMessageBox({
		title: '提示',
		message: '确定要退出登录吗？',
		showCancelButton: true,
		confirmButtonText: '退出',
		cancelButtonText: '取消',
	})
		.then(async () => {
			try {
				await logout();
			} finally {
				// 清除会话并重载
				const { Session } = await import('/@/utils/storage');
				Session.clear();
				window.location.reload();
			}
		})
		.catch(() => {});
};

// 设置菜单展开/收起时的宽度
const setCollapseStyle = computed(() => {
	const { layout, isCollapse, menuBar } = themeConfig.value;
	const asideBrTheme = ['#FFFFFF', '#FFF', '#fff', '#ffffff'];
	const asideBrColor = asideBrTheme.includes(menuBar) ? 'layout-el-aside-br-color' : '';
	// 判断是否是手机端
	if (state.clientWidth <= 1000) {
		if (isCollapse) {
			document.body.setAttribute('class', 'el-popup-parent--hidden');
			const asideEle = document.querySelector('.layout-container') as HTMLElement;
			const modeDivs = document.createElement('div');
			modeDivs.setAttribute('class', 'layout-aside-mobile-mode');
			asideEle.appendChild(modeDivs);
			modeDivs.addEventListener('click', closeLayoutAsideMobileMode);
			return [asideBrColor, 'layout-aside-mobile', 'layout-aside-mobile-open'];
		} else {
			// 关闭弹窗
			closeLayoutAsideMobileMode();
			return [asideBrColor, 'layout-aside-mobile', 'layout-aside-mobile-close'];
		}
	} else {
		return [
			asideBrColor,
			layout === 'columns'
				? isCollapse
					? 'layout-aside-pc-1'
					: locale.value === 'en'
					? 'layout-aside-pc-250'
					: 'layout-aside-pc-220'
				: isCollapse
				? 'layout-aside-pc-64'
				: locale.value === 'en'
				? 'layout-aside-pc-250'
				: 'layout-aside-pc-220',
		];
	}
});
// 设置显示/隐藏 logo
const setShowLogo = computed(() => {
	let { layout, isShowLogo } = themeConfig.value;
	return (isShowLogo && layout === 'defaults') || (isShowLogo && layout === 'columns');
});
// 关闭移动端蒙版
const closeLayoutAsideMobileMode = () => {
	const el = document.querySelector('.layout-aside-mobile-mode');
	el?.setAttribute('style', 'animation: error-img-two 0.3s');
	setTimeout(() => {
		el?.parentNode?.removeChild(el);
	}, 300);
	const clientWidth = document.body.clientWidth;
	if (clientWidth < 1000) themeConfig.value.isCollapse = false;
	document.body.setAttribute('class', '');
};
// 设置/过滤路由（非静态路由/是否显示在菜单中）
const setFilterRoutes = () => {
	if (themeConfig.value.layout === 'columns') return false;
	state.menuList = filterRoutesFun(routesList.value);
};
// 路由过滤递归函数
const filterRoutesFun = <T extends RouteItem>(arr: T[]): T[] => {
	if (!Array.isArray(arr)) return [];
	return arr
		.filter((item: T) => !item.meta?.isHide)
		.map((item: T) => {
			item = Object.assign({}, item);
			if (item.children) item.children = filterRoutesFun(item.children);
			return item;
		});
};
// 设置菜单导航是否固定（移动端）
const initMenuFixed = (clientWidth: number) => {
	state.clientWidth = clientWidth;
};
// 鼠标移入、移出
const onAsideEnterLeave = (bool: Boolean) => {
	let { layout } = themeConfig.value;
	if (layout !== 'columns') return false;
	if (!bool) mittBus.emit('restoreDefault');
	stores.setColumnsMenuHover(bool);
};
// 页面加载前
onBeforeMount(() => {
	initMenuFixed(document.body.clientWidth);
	setFilterRoutes();
	// 此界面不需要取消监听(mittBus.off('setSendColumnsChildren))
	// 因为切换布局时有的监听需要使用，取消了监听，某些操作将不生效
	mittBus.on('setSendColumnsChildren', (res: MittMenu) => {
		state.menuList = res.children;
	});
	mittBus.on('setSendClassicChildren', (res: MittMenu) => {
		let { layout, isClassicSplitMenu } = themeConfig.value;
		if (layout === 'classic' && isClassicSplitMenu) {
			state.menuList = [];
			state.menuList = res.children;
		}
	});
	mittBus.on('getBreadcrumbIndexSetFilterRoutes', () => {
		setFilterRoutes();
	});
	mittBus.on('layoutMobileResize', (res: LayoutMobileResize) => {
		initMenuFixed(res.clientWidth);
		closeLayoutAsideMobileMode();
	});
});
// 监听 themeConfig 配置文件的变化，更新菜单 el-scrollbar 的高度
watch(themeConfig.value, (val) => {
	if (val.isShowLogoChange !== val.isShowLogo) {
		if (layoutAsideScrollbarRef.value) layoutAsideScrollbarRef.value.update();
	}
});
// 监听 pinia 值的变化，动态赋值给菜单中
watch(
	pinia.state,
	(val) => {
		let { layout, isClassicSplitMenu } = val.themeConfig.themeConfig;
		if (layout === 'classic' && isClassicSplitMenu) return false;
		setFilterRoutes();
	},
	{
		deep: true,
	}
);
// 路由表（含 meta.icon）更新后重算侧栏；仅 deep watch 全 store 在部分情况下不会随 routesList 替换而刷新
watch(
	() => routesList.value,
	() => {
		setFilterRoutes();
	},
	{ deep: true }
);

</script>

<style scoped lang="scss">
.layout-aside-account {
	padding: 12px;
	border-top: 1px solid rgba(0,0,0,0.04);
	position: relative;
}
.account-summary {
	display:flex;
	align-items:center;
	gap:10px;
	cursor:pointer;
	padding:6px 4px;
}
.account-avatar{
	width:36px;
	height:36px;
	border-radius:6px;
	object-fit:cover;
}
.account-name{
	font-size:13px;
	color:var(--el-text-color-primary);
	font-weight:500;
}
.account-actions{
	position: absolute;
	left: 12px;
	right: 12px;
	bottom: calc(100% - 6px);
	display: flex;
	flex-direction: column;
	gap: 6px;
	padding: 8px;
	border-radius: 10px;
	border: 1px solid #e7edf8;
	background: #ffffff;
	box-shadow: 0 10px 24px rgba(31, 45, 61, 0.14);
	z-index: 20;
	animation: account-pop .16s ease-out;
}
:deep(.account-actions .el-button) {
	justify-content: flex-start;
	margin-left: 0;
}
@keyframes account-pop {
	from { opacity: 0; transform: translateY(6px); }
	to { opacity: 1; transform: translateY(0); }
}
</style>
