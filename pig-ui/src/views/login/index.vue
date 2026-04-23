
<template>
		<div class="login-page">
			<div class="login-bg" />
			<div class="login-center">
				<div class="login-card">
					<div class="card-left">
						<!-- 左侧插画：请将你的插画文件放到 src/assets/login/illustration.png 或覆盖项目中已有的插画文件 -->
						<img :src="illustration" alt="illustration" class="left-illustration" />
					</div>
					<div class="card-right">
						<div class="card-inner">
							<div class="login-title">情绪管理后台登录</div>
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
// 默认插画路径，建议将你提供的插画复制为此文件
import illustration from '/@/assets/login/login_int.png';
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

<style scoped lang="scss">
.login-page{
	min-height:100vh;
	background: #FFF5EB; /* 奶油浅米色背景 */
	/* 主题颜色变量：主色与深色备用以及 rgb 用于 outline */
	--login-primary: #E8B88A;
	--login-primary-dark: #d68f63;
	--login-primary-rgb: 232,184,138;
	display:flex;
	align-items:center;
	justify-content:center;
}
.login-center{ width:100%; display:flex; align-items:center; justify-content:center; padding:48px 20px; }
.login-card{
	width:980px;
	max-width:calc(100% - 40px);
	display:flex;
	border-radius:20px;
	overflow:hidden;
	box-shadow: 0 12px 40px rgba(20,20,20,0.06);
	background: rgba(255,255,255,0.84);
	backdrop-filter: blur(8px) saturate(1.03);
	-webkit-backdrop-filter: blur(8px) saturate(1.03);
}
.card-left{ flex:1.05; display:flex; align-items:center; justify-content:center; padding:28px; background:transparent; }
.left-illustration{ width:100%; height:100%; max-width:520px; object-fit:contain; border-radius:12px; }
.card-right{ flex:0.9; display:flex; align-items:center; justify-content:center; padding:36px 40px; }
.card-inner{ width:100%; max-width:360px; }
.login-title{ font-size:22px; font-weight:700; margin-bottom:18px; color: #2b2b2b; }
.login-slogan{ margin-top:14px; color:#8b8b8b; font-size:13px; text-align:center }

/* Responsive: stack vertically on small screens */
@media (max-width: 880px){
	.login-card{ flex-direction:column; width:92%; }
	.card-left{ padding:18px }
	.left-illustration{ max-width:420px }
	.card-right{ padding:20px }
}

</style>