<template>
  <view class="page-root">
    <AppNavBar title="欢迎" :show-back="false" variant="cloud" />
    <view class="container">
      <text>{{ message }}</text>
    </view>
  </view>
</template>

<script>
import AppNavBar from '@/components/AppNavBar.vue';

export default {
  components: { AppNavBar },
  data() {
    return {
      message: 'Hello uni-app with Vite!',
    };
  },
};
</script>

<style scoped>
.page-root {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #ededed;
}
.container {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
