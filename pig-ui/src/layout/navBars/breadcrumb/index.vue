<template>
  <div class="layout-navbars-breadcrumb-index">
    <div class="nav-left">
      <Logo />
      <div class="brand">
        <svg viewBox="0 0 24 24" class="heart" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.3-7.1C-0.3 9.7 3.1 4 8.6 6.1 10 6.8 12 9 12 9s2-2.2 3.4-2.9C20.9 4 24.3 9.7 21.3 13.9 19.5 16.4 12 21 12 21z"></path></svg>
        <span class="brand-title">情绪管理</span>
      </div>
    </div>

    <div class="nav-center">
      <div class="greeting">Hi {{ username }}，你好～</div>
    </div>

    <div class="nav-right">
      <User />
    </div>
  </div>
</template>

<script setup lang="ts" name="layoutBreadcrumbIndex">
import { computed } from 'vue';
import { useUserInfo } from '/@/stores/userInfo';

// 引入组件
const User = defineAsyncComponent(() => import('/@/layout/navBars/breadcrumb/user.vue'));
const Logo = defineAsyncComponent(() => import('/@/layout/logo/index.vue'));

const stores = useUserInfo();
const userInfos = storeToRefs(stores).userInfos;

const username = computed(() => {
  return userInfos.value?.user?.username || '管理员';
});
</script>

<style scoped lang="scss">
.layout-navbars-breadcrumb-index {
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 16px;
  background: linear-gradient(180deg, #f6fbfc 0%, #eaf6f8 100%);
  color: rgba(31,57,64,0.95);
  border-bottom: 1px solid rgba(31,57,64,0.06);
}
.nav-left { display:flex; align-items:center; gap:12px; }
.brand { display:flex; align-items:center; gap:8px; }
.brand .heart { width:20px; height:20px; fill: #ff7b6b; }
.brand-title { font-weight:600; color: #214a50; }
.nav-center { flex:1; display:flex; justify-content:center; }
.greeting { color: rgba(33,74,80,0.9); font-size:14px; }
.nav-right { display:flex; align-items:center; }
</style>
