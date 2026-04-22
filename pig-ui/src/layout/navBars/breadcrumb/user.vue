<template>
	<div class="layout-navbars-breadcrumb-user pr15">
		<div class="user-area">
			<el-dropdown @command="onHandleCommandClick" :show-timeout="70" :hide-timeout="50">
				<template #reference>
					<div class="user-reference">
						<el-avatar :size="36" :src="avatar" />
						<span class="user-name">{{ username }}</span>
						<el-icon class="el-icon--right"><ele-ArrowDown /></el-icon>
					</div>
				</template>
				<el-dropdown-menu>
					<el-dropdown-item command="personal">个人中心</el-dropdown-item>
					<el-dropdown-item divided command="logOut">退出登录</el-dropdown-item>
				</el-dropdown-menu>
			</el-dropdown>

					<el-button class="logout-btn" @click="onLogout">
				<svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
					<path d="M16 17L21 12L16 7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
					<path d="M21 12H9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
					<path d="M5 19H8C8.53043 19 9.03914 18.7893 9.41421 18.4142C9.78929 18.0391 10 17.5304 10 17V7C10 6.46957 9.78929 5.96086 9.41421 5.58579C9.03914 5.21071 8.53043 5 8 5H5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
				</svg>
				<span class="logout-text">退出</span>
			</el-button>
		</div>

		<personal-drawer ref="personalDrawerRef"></personal-drawer>
	</div>
</template>

<script setup lang="ts">
import { ElMessageBox } from 'element-plus';
import { useUserInfo } from '/@/stores/userInfo';
import { logout } from '/@/api/login';
import { Session } from '/@/utils/storage';
import mittBus from '/@/utils/mitt';

// 引入个人抽屉组件并准备引用
const PersonalDrawer = defineAsyncComponent(() => import('/@/views/admin/user/personal.vue'));
const personalDrawerRef = ref();

const stores = useUserInfo();
const { userInfos } = storeToRefs(stores);
const username = computed(() => userInfos.value?.user?.username || '管理员');
const avatar = computed(() => {
	const a = userInfos.value?.user?.avatar || '';
	const base = import.meta.env.VITE_API_URL || '';
	if (!a) return '';
	if (/^(https?:)?\/\//.test(a) || a.startsWith('data:')) return a;
	return `${base}${a}`;
});

// 打开个人中心：使用抽屉而不是路由跳转
const onHandleCommandClick = async (cmd: string) => {
	if (cmd === 'personal') {
		personalDrawerRef.value?.open?.();
	} else if (cmd === 'logOut') {
		await onLogout();
	}
};

// 监听侧栏或其他触发打开个人抽屉的事件
(mittBus as any).on('openPersonalDrawer', () => {
	personalDrawerRef.value?.open?.();
});

const onLogout = async () => {
	try {
		await ElMessageBox.confirm('确定要退出登录吗？', '提示', { confirmButtonText: '确定', cancelButtonText: '取消' });
		try {
			await logout();
		} catch {
			/* 忽略 logout 接口错误，仍然清除本地状态 */
		}
		Session.clear();
		window.location.reload();
	} catch {
		// 取消退出
	}
};
</script>

<style scoped lang="scss">
.layout-navbars-breadcrumb-user {
	display: flex;
	align-items: center;
	justify-content: flex-end;
	height: 56px;
	position: relative;

	.user-area {
		display:flex;align-items:center;gap:8px;
	}

	.user-reference {
		display:flex;align-items:center;gap:8px;cursor:pointer;color:rgba(33,74,80,0.95);
	}

	.user-name { font-weight:600;color:rgba(33,74,80,0.9);margin-left:4px; }


		.logout-btn {
			display:flex;
			align-items:center;
			gap:8px;
			padding:8px 12px;
			border-radius:14px;
			background:linear-gradient(90deg, rgba(255,123,107,0.16), rgba(95,179,198,0.08));
			border:1px solid rgba(33,74,80,0.08);
			color:rgba(33,74,80,0.95);
			position: fixed;
			right: 18px;
			top: 12px;
			z-index: 3000;
		}
		.logout-btn svg { color: #ff7b6b; }
		.logout-text { font-weight:600;font-size:13px;color:rgba(33,74,80,0.95); }
}
</style>
