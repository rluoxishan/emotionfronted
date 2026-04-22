
<template>
	<div class="select-none">
		<img :src="bg" class="wave" />
		<div class="flex-c absolute right-5 top-3"></div>
		<div class="login-container">
			<div class="img">
				<img :src="illustration" />
			</div>
					<div class="login-box">
						<div class="card">
							<div class="login-form">
								<div class="login-title">{{ getThemeConfig.globalTitle }}</div>
								<!-- 仅保留身份登录 -->
								<Identity @signInSuccess="signInSuccess" />
							</div>
						</div>
					</div>
		</div>
	</div>
</template>

<script setup lang="ts" name="loginIndex">
import { useThemeConfig } from '/@/stores/themeConfig';
import { NextLoading } from '/@/utils/loading';
import illustration from '/@/assets/login/custom_bg.png';
import bg from '/@/assets/login/bg.png';
import { useI18n } from 'vue-i18n';
import { formatAxis } from '/@/utils/formatTime';
import { useMessage } from '/@/hooks/message';
import { Session } from '/@/utils/storage';
import { initBackEndControlRoutes } from '/@/router/backEnd';
import { baseRoutes } from '/@/router/route';

// 引入组件（仅保留身份登录组件）
const Identity = defineAsyncComponent(() => import('./component/identity.vue'));

// 定义变量内容
const storesThemeConfig = useThemeConfig();
const { themeConfig } = storeToRefs(storesThemeConfig);
const { t } = useI18n();
const route = useRoute();
const router = useRouter();

// 注意：页面仅展示“身份登录”，不使用选项卡或注册入口

// 获取布局配置信息
const getThemeConfig = computed(() => {
	return themeConfig.value;
});

// 登录成功后的跳转处理事件
const signInSuccess = async () => {
	let isNoPower = false;
	try {
		isNoPower = await initBackEndControlRoutes();
	} catch (e: any) {
		useMessage().error(e?.msg || e?.message || '初始化路由失败，请稍后重试');
		NextLoading.done();
		return;
	}
	if (isNoPower) {
		useMessage().warning('抱歉，您没有登录权限');
		Session.clear();
	} else {
		// 初始化登录成功时间问候语
		let currentTimeInfo = formatAxis(new Date());
		// initBackEndControlRoutes 已写入 baseRoutes[0].redirect（教师等门户未挂载 /home，仍为 redirect=/home 会无路由匹配，页面不跳转）
		const layoutRedirect = String(baseRoutes[0]?.redirect || '/');
		const redirectParam = route.query?.redirect ? String(route.query.redirect) : '';
		let query: Record<string, string> = {};
		const rawParams = route.query?.params != null ? String(route.query.params) : '';
		if (rawParams && rawParams !== '{}' && rawParams !== 'undefined') {
			try {
				const p = JSON.parse(rawParams);
				if (p && typeof p === 'object' && !Array.isArray(p)) {
					query = p;
				}
			} catch {
				/* ignore */
			}
		}

		let path = layoutRedirect.startsWith('/') ? layoutRedirect : `/${layoutRedirect}`;
		if (redirectParam && redirectParam !== '/login') {
			if (redirectParam === '/home' && layoutRedirect !== '/home') {
				path = layoutRedirect.startsWith('/') ? layoutRedirect : `/${layoutRedirect}`;
				query = {};
			} else {
				try {
					const resolved = router.resolve({ path: redirectParam, query });
					const hit404 =
						resolved.matched.length === 0 ||
						resolved.matched.some((m) => String(m.name || '').includes('notFound')) ||
						resolved.name === 'staticRoutes.notFound';
					if (!hit404) {
						path = redirectParam.startsWith('/') ? redirectParam : `/${redirectParam}`;
					} else {
						path = layoutRedirect.startsWith('/') ? layoutRedirect : `/${layoutRedirect}`;
						query = {};
					}
				} catch {
					path = layoutRedirect.startsWith('/') ? layoutRedirect : `/${layoutRedirect}`;
					query = {};
				}
			}
		}

		await router.push({ path, query: Object.keys(query).length ? query : undefined });
		const signInText = t('signInText');
		useMessage().success(`${currentTimeInfo}，${signInText}`);
		NextLoading.start();
	}
};

// 页面加载时
onMounted(() => {
	NextLoading.done();
});
</script>