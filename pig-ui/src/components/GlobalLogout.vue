<template>
  <teleport to="body">
    <div class="global-logout" @click.stop>
      <el-button class="global-logout-btn" @click="onLogout">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <path d="M16 17L21 12L16 7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M21 12H9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M5 19H8C8.53043 19 9.03914 18.7893 9.41421 18.4142C9.78929 18.0391 10 17.5304 10 17V7C10 6.46957 9.78929 5.96086 9.41421 5.58579C9.03914 5.21071 8.53043 5 8 5H5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span>退出</span>
      </el-button>
    </div>
  </teleport>
</template>

<script setup lang="ts">
import { ElMessageBox } from 'element-plus';
import { logout } from '/@/api/login';
import { Session } from '/@/utils/storage';

const onLogout = async () => {
  try {
    await ElMessageBox.confirm('确定要退出登录吗？', '提示', { confirmButtonText: '确定', cancelButtonText: '取消' });
    try {
      await logout();
    } catch {
      /* ignore */
    }
    Session.clear();
    window.location.reload();
  } catch {
    // cancel
  }
};
</script>

<style scoped lang="scss">
.global-logout {
  position: fixed;
  right: 18px;
  top: 12px;
  z-index: 99999;
}
.global-logout-btn {
  display:flex;align-items:center;gap:8px;padding:8px 12px;border-radius:14px;background:linear-gradient(90deg, rgba(255,123,107,0.12), rgba(95,179,198,0.06));border:1px solid rgba(33,74,80,0.08);color:rgba(33,74,80,0.95);
}
.global-logout-btn svg { color: #ff7b6b; }
</style>
