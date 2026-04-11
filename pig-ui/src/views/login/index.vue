<template>
	<div class="select-none">
		<img :src="bg" class="wave" />
		<div class="flex-c absolute right-5 top-3"></div>
		<div class="login-container">
			<div class="img">
				<img :src="illustration" />
			</div>
			<div class="login-box">
				<div class="login-form">
					<div class="login-title">{{ getThemeConfig.globalTitle }}</div>
					<el-tabs v-model="tabsActiveName">
						<!-- 用户名密码登录 -->
						<el-tab-pane :label="$t('label.one1')" name="account">
							<Password @signInSuccess="signInSuccess" />
						</el-tab-pane>
						<!-- 手机号登录 -->
						<el-tab-pane :label="$t('label.two2')" name="mobile">
							<Mobile @signInSuccess="signInSuccess" />
						</el-tab-pane>
						<!-- 身份登录 -->
						<el-tab-pane :label="$t('label.identity')" name="identity">
							<Identity @signInSuccess="signInSuccess" />
						</el-tab-pane>
						<!-- 注册 -->
						<el-tab-pane :label="$t('label.register')" name="register" v-if="registerEnable">
							<Register @afterSuccess="tabsActiveName = 'account'" />
						</el-tab-pane>
					</el-tabs>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts" name="loginIndex">
import { useThemeConfig } from '/@/stores/themeConfig';
import { NextLoading } from '/@/utils/loading';
import illustration from '/@/assets/login/login_bg.svg';
import bg from '/@/assets/login/bg.png';
import miniQr from '/@/assets/login/mini_qr.png';
import { useI18n } from 'vue-i18n';
import { formatAxis } from '/@/utils/formatTime';
import { useMessage } from '/@/hooks/message';
import { Session } from '/@/utils/storage';
import { initBackEndControlRoutes } from '/@/router/backEnd';
import { baseRoutes } from '/@/router/route';

// 引入组件
const Password = defineAsyncComponent(() => import('./component/password.vue'));
const Mobile = defineAsyncComponent(() => import('./component/mobile.vue'));
const Identity = defineAsyncComponent(() => import('./component/identity.vue'));
const Register = defineAsyncComponent(() => import('./component/register.vue'));

// 定义变量内容
const storesThemeConfig = useThemeConfig();
const { themeConfig } = storeToRefs(storesThemeConfig);
const { t } = useI18n();
const route = useRoute();
const router = useRouter();

// 是否开启注册
const registerEnable = ref(import.meta.env.VITE_REGISTER_ENABLE === 'true');

// 默认选择账号密码登录方式
const tabsActiveName = ref('account');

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
