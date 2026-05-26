<template>
  <view class="app-nav-root" :class="'app-nav-root--' + variant">
    <view class="app-nav__status" :style="{ height: statusH + 'px' }" />
    <view class="app-nav__bar" :style="{ height: navRowH + 'px' }">
      <view class="app-nav__side app-nav__side--left" :style="{ width: sideSlotW + 'px' }">
        <view
          v-if="showBack"
          class="app-nav__back"
          hover-class="app-nav__back--hover"
          @click="goBack"
        >
          <text class="app-nav__back-icon">‹</text>
        </view>
      </view>
      <view class="app-nav__title-wrap">
        <text class="app-nav__title">{{ title }}</text>
      </view>
      <view class="app-nav__side app-nav__side--right" :style="{ width: sideSlotW + 'px' }" />
    </view>
    <view class="app-nav__hairline" />
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue';

const props = defineProps({
  /** 页面标题（居中、大号加粗） */
  title: { type: String, default: '' },
  /** Tab 根页为 false；子页为 true 显示返回 */
  showBack: { type: Boolean, default: true },
  /** mint=青绿系；cloud=浅灰云；plain=浅白 */
  variant: { type: String, default: 'mint' },
});

const statusH = ref(20);
const navRowH = ref(44);
/** 与微信小程序胶囊对称，保证标题视觉居中 */
const sideSlotW = ref(96);

onMounted(() => {
  try {
    const sys = uni.getSystemInfoSync();
    statusH.value = sys.statusBarHeight ?? 20;
    const mb = uni.getMenuButtonBoundingClientRect?.();
    if (mb && mb.width != null && mb.top != null) {
      const gap = mb.top - statusH.value;
      navRowH.value = Math.ceil((mb.height ?? 32) + Math.max(0, gap) * 2);
      const w = sys.windowWidth ?? 375;
      sideSlotW.value = Math.ceil(Math.max(88, w - mb.left + 4));
    }
  } catch {
    /* 非微信环境 */
  }
});

const goBack = () => {
  uni.navigateBack({
    fail: () => {
      uni.switchTab({ url: '/pages/index/capture' });
    },
  });
};
</script>

<style scoped>
.app-nav-root {
  flex-shrink: 0;
  width: 100%;
  position: relative;
  z-index: 100;
}

.app-nav__status {
  width: 100%;
}

.app-nav__bar {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  box-sizing: border-box;
}

.app-nav__side {
  flex-shrink: 0;
  height: 100%;
  display: flex;
  align-items: center;
  box-sizing: border-box;
}

.app-nav__side--left {
  padding-left: 8rpx;
  justify-content: flex-start;
}

.app-nav__side--right {
  justify-content: flex-end;
}

.app-nav__back {
  min-width: 72rpx;
  height: 64rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-left: 4rpx;
}

.app-nav__back--hover {
  opacity: 0.65;
}

.app-nav__back-icon {
  font-size: 52rpx;
  font-weight: 300;
  color: #0f3d34;
  line-height: 1;
  margin-top: -4rpx;
}

.app-nav__title-wrap {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 8rpx;
}

.app-nav__title {
  font-size: 40rpx;
  font-weight: 700;
  letter-spacing: 2rpx;
  color: #0a2620;
  text-align: center;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-shadow: 0 1rpx 0 rgba(255, 255, 255, 0.55), 0 2rpx 8rpx rgba(15, 118, 110, 0.08);
}

.app-nav__hairline {
  height: 1rpx;
  width: 100%;
  opacity: 0.35;
}

.app-nav-root--mint {
  background: linear-gradient(180deg, #f2fdf9 0%, #dff5ef 55%, #d8f0ea 100%);
}

.app-nav-root--mint .app-nav__hairline {
  background: linear-gradient(90deg, transparent, rgba(15, 90, 78, 0.2), transparent);
}

.app-nav-root--cloud {
  background: linear-gradient(180deg, #f7f7f8 0%, #eceef0 100%);
}

.app-nav-root--cloud .app-nav__title {
  color: #1a1d22;
  text-shadow: 0 1rpx 0 rgba(255, 255, 255, 0.7);
}

.app-nav-root--cloud .app-nav__back-icon {
  color: #1a1d22;
}

.app-nav-root--cloud .app-nav__hairline {
  background: linear-gradient(90deg, transparent, rgba(0, 0, 0, 0.12), transparent);
}

.app-nav-root--plain {
  background: linear-gradient(180deg, #ffffff 0%, #f3f6f5 100%);
}

.app-nav-root--plain .app-nav__title {
  color: #14221f;
}

.app-nav-root--plain .app-nav__back-icon {
  color: #14221f;
}

.app-nav-root--plain .app-nav__hairline {
  background: rgba(0, 0, 0, 0.06);
}
</style>
