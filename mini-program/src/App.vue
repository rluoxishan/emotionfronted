<template>
  <view class="app">
    <router-view />
  </view>
</template>

<script>
export default {
  onLaunch: function() {
    console.log('App Launch');
  },
};
</script>

<style>
.app {
  height: 100%;
  font-family: sans-serif;
}
</style>