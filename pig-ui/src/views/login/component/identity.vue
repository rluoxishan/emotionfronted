<template>
  <el-form size="large" class="login-content-form" ref="loginFormRef" :rules="loginRules" :model="state.ruleForm" @keyup.enter="onSignIn">
    <el-form-item class="login-animation1" prop="phone">
      <el-input text placeholder="请输入手机号" v-model="state.ruleForm.phone" clearable autocomplete="off">
        <template #prefix>
          <i class="iconfont icon-dianhua el-input__icon phone-icon"></i>
        </template>
      </el-input>
    </el-form-item>
    <el-form-item class="login-animation2" prop="password">
      <el-input
        :type="state.isShowPassword ? 'text' : 'password'"
        placeholder="请输入密码"
        v-model="state.ruleForm.password"
        autocomplete="off"
      >
        <template #prefix>
          <el-icon class="el-input__icon pwd-icon">
            <ele-Unlock />
          </el-icon>
        </template>
        <template #suffix>
          <i
            class="iconfont el-input__icon login-content-password"
            :class="state.isShowPassword ? 'icon-yincangmima' : 'icon-xianshimima'"
            @click="state.isShowPassword = !state.isShowPassword"
          />
        </template>
      </el-input>
    </el-form-item>
    <el-form-item class="login-animation2" prop="identity">
      <!-- 用两个按钮替代下拉：教师 / 管理员 -->
      <div class="identity-toggle">
        <button
          v-for="item in identityOptions"
          :key="item.value"
          type="button"
          class="identity-btn"
          :class="{ active: state.ruleForm.identity === item.value }"
          @click="state.ruleForm.identity = item.value"
        >
          <span class="identity-icon" aria-hidden>
            <svg v-if="item.value === 'teacher'" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden>
              <path d="M4 7c0-.55.45-1 1-1h14c.55 0 1 .45 1 1v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7z" fill="currentColor" opacity="0.12"/>
              <path d="M7 10h10v2H7v-2z" fill="currentColor"/>
              <path d="M7 13h6v2H7v-2z" fill="currentColor" opacity="0.9"/>
            </svg>
            <svg v-else viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden>
              <path d="M12 2l3 4h-6l3-4z" fill="currentColor" opacity="0.12"/>
              <path d="M5 8v6c0 4 7 6 7 6s7-2 7-6V8l-7 3-7-3z" fill="currentColor"/>
            </svg>
          </span>
          <span class="identity-label">{{ item.label }}</span>
        </button>
      </div>
    </el-form-item>
    <!-- 前端图片验证码 -->
    <el-form-item class="login-animation3" prop="captcha">
      <div style="display:flex;align-items:center;gap:12px;">
  <el-input v-model="state.ruleForm.captcha" placeholder="请输入验证码" clearable autocomplete="off" style="flex:1">
          <template #prefix>
            <i class="iconfont icon-yanzhengma el-input__icon"></i>
          </template>
        </el-input>
        <canvas ref="captchaCanvas" width="120" height="40" style="border-radius:6px;cursor:pointer;border:1px solid rgba(0,0,0,0.06);" @click="refreshCaptcha" title="点击刷新验证码"></canvas>
      </div>
    </el-form-item>
    <el-form-item class="login-animation4">
      <el-button type="primary" class="login-content-submit" :loading="loading" @click="onSignIn">
        <span>登录</span>
      </el-button>
    </el-form-item>
  </el-form>
</template>

<script setup lang="ts" name="identityLogin">
import { useI18n } from 'vue-i18n';
import { useUserInfo } from '/@/stores/userInfo';
import { rule } from '/@/utils/validate';

const { t } = useI18n();
const emit = defineEmits(['signInSuccess']);
const loginFormRef = ref();
const loading = ref(false);

const state = reactive({
  isShowPassword: false,
  ruleForm: {
    phone: '',
    password: '',
    identity: 'admin',
    captcha: '',
    clientId: import.meta.env.VITE_CUSTOM_LOGIN_CLIENT_ID || 'app',
    clientSecret: import.meta.env.VITE_CUSTOM_LOGIN_CLIENT_SECRET || 'app',
  },
});

const identityOptions = computed(() => {
  const optionValue = import.meta.env.VITE_IDENTITY_OPTIONS || 'teacher,admin';
  return optionValue.split(',').map((item: string) => {
    const value = item.trim();
    let label = value;
    if (value === 'teacher') label = '教师';
    else if (value === 'admin') label = '管理员';
    return { label, value };
  });
});

const loginRules = reactive({
  phone: [{ validator: rule.overLength, trigger: 'blur' }, { required: true, trigger: 'blur', validator: rule.validatePhone }],
  password: [{ validator: rule.overLength, trigger: 'blur' }, { required: true, trigger: 'blur', message: t('identity.passwordPlaceholder') }],
  identity: [{ required: true, trigger: 'change', message: t('identity.selectPlaceholder') }],
  captcha: [
    {
      required: true,
      trigger: 'blur',
      validator: (r: any, v: string, cb: any) => {
        if (!v || !v.trim()) return cb(new Error(t('identity.captchaPlaceholder') || '请输入验证码'));
        if ((v || '').toLowerCase() !== (currentCaptcha.value || '').toLowerCase()) return cb(new Error('验证码不正确'));
        return cb();
      },
    },
  ],
});

const onSignIn = async () => {
  const valid = await loginFormRef.value.validate().catch(() => {});
  if (!valid) return false;

  loading.value = true;
  try {
    await useUserInfo().loginByIdentity(state.ruleForm);
    emit('signInSuccess');
  } catch {
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  if (identityOptions.value.length > 0) {
    const hasAdmin = identityOptions.value.some((item: { label: string; value: string }) => item.value === 'admin');
    state.ruleForm.identity = hasAdmin ? 'admin' : identityOptions.value[0].value;
  }
  // 初始化验证码
  drawCaptcha();
});

// --- 验证码逻辑（前端生成，仅作防刷，非安全认证）
const captchaCanvas = ref<HTMLCanvasElement | null>(null);
const currentCaptcha = ref('');

function randomCode(len = 4) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let res = '';
  for (let i = 0; i < len; i++) res += chars.charAt(Math.floor(Math.random() * chars.length));
  return res;
}

function drawCaptcha() {
  const canvas = captchaCanvas.value as HTMLCanvasElement | null;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  // 背景
  ctx.clearRect(0, 0, w, h);
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#f6f8ff');
  g.addColorStop(1, '#eef6ff');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // 生成文本
  const code = randomCode(4);
  currentCaptcha.value = code;
  // 绘制字符
  for (let i = 0; i < code.length; i++) {
    const txt = code.charAt(i);
    const fontSize = Math.floor(h / 2) + Math.floor(Math.random() * 6);
    ctx.font = `${fontSize}px sans-serif`;
    ctx.fillStyle = `rgb(${50 + Math.floor(Math.random() * 100)}, ${50 + Math.floor(Math.random() * 100)}, ${50 + Math.floor(Math.random() * 100)})`;
    const x = 10 + i * (w - 20) / code.length + Math.random() * 6;
    const y = h / 2 + Math.random() * 10;
    const deg = (Math.random() - 0.5) * 0.5;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(deg);
    ctx.fillText(txt, 0, 0);
    ctx.restore();
  }
  // 干扰线
  for (let i = 0; i < 4; i++) {
    ctx.strokeStyle = `rgba(${50 + Math.floor(Math.random() * 100)},${50 + Math.floor(Math.random() * 100)},${50 + Math.floor(Math.random() * 100)},0.6)`;
    ctx.beginPath();
    ctx.moveTo(Math.random() * w, Math.random() * h);
    ctx.lineTo(Math.random() * w, Math.random() * h);
    ctx.stroke();
  }
}

function refreshCaptcha() {
  drawCaptcha();
}
</script>

<style scoped lang="scss">
.identity-toggle{
  display:flex;
  gap:6px;
  width:100%;
  /* 半透明毛玻璃容器：更扁平、左右拉长，外框颜色接近背景米色 */
  background: rgba(255,255,255,0.06);
  -webkit-backdrop-filter: blur(6px) saturate(1.02);
  backdrop-filter: blur(6px) saturate(1.02);
  padding:3px; /* 更小的容器内边距，整体更扁 */
  border-radius:26px; /* 与登录按钮圆角接近 */
  border: 1px solid rgba(255,245,235,0.6); /* 近似主背景色的线条 */
  box-shadow: 0 6px 16px rgba(16,24,32,0.04), inset 0 1px 0 rgba(255,255,255,0.28);
  align-items:center;
}
.identity-btn{
  flex:1;
  padding:0 16px; /* 左右内边距加宽，顶部底部收紧使组件更扁平 */
  min-height:44px; /* 与登录按钮接近的高度 */
  height:44px;
  border-radius:20px;
  background: rgba(255,255,255,0.04);
  border: none;
  color: #6b5447;
  cursor:pointer;
  font-weight:700;
  font-size:14px;
  transition: transform .12s ease, box-shadow .12s ease, background .12s ease;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  backdrop-filter: none;
}
.identity-btn:first-child{ border-top-right-radius:0; border-bottom-right-radius:0; }
.identity-btn:last-child{ border-top-left-radius:0; border-bottom-left-radius:0; }
.identity-btn:hover{
  transform: translateY(-3px);
  box-shadow: 0 8px 20px rgba(16,24,32,0.06);
}
.identity-btn.active{
  background: linear-gradient(90deg, var(--login-primary), var(--login-primary-dark));
  color: #5a3b2a;
  box-shadow: 0 10px 28px rgba(216,157,111,0.14);
}

/* focus / accessibility */
.identity-btn:focus,
.identity-btn:focus-visible{
  outline: none;
  box-shadow: 0 0 0 4px rgba(var(--login-primary-rgb), 0.16), 0 10px 28px rgba(216,157,111,0.08);
}

.login-content-form{ /* 调整表单背景/间距以匹配整体风格 */
  .el-input__inner{ background: transparent !important; border: none !important; border-bottom: 1px solid rgba(120,100,90,0.12) !important; padding-left: 36px !important; padding-right: 12px !important; border-radius: 0 !important; }
  .el-input__icon{ font-size:20px; color: rgba(142,112,92,0.9); }
  .login-content-submit{ border-radius:26px; background: linear-gradient(90deg,var(--login-primary),var(--login-primary-dark)); border:none; color:#fff; padding:12px 18px }
  .login-content-submit:focus, .login-content-submit:focus-visible{ outline:none; box-shadow:0 0 0 4px rgba(var(--login-primary-rgb),0.16); }
  .identity-icon{ display:inline-flex; width:12px; height:12px; margin-right:6px; color: rgba(120,86,62,0.95); }
  .identity-icon svg{ width:12px; height:12px; display:block }
}
</style>
