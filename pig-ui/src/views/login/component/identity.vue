<template>
  <el-form size="large" class="login-content-form" ref="loginFormRef" :rules="loginRules" :model="state.ruleForm" @keyup.enter="onSignIn">
    <el-form-item class="login-animation1" prop="phone">
      <el-input text :placeholder="t('identity.phonePlaceholder')" v-model="state.ruleForm.phone" clearable autocomplete="off">
        <template #prefix>
          <i class="iconfont icon-dianhua el-input__icon"></i>
        </template>
      </el-input>
    </el-form-item>
    <el-form-item class="login-animation2" prop="password">
      <el-input
        :type="state.isShowPassword ? 'text' : 'password'"
  :placeholder="t('identity.passwordPlaceholder')"
        v-model="state.ruleForm.password"
        autocomplete="off"
      >
        <template #prefix>
          <el-icon class="el-input__icon">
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
      <el-select v-model="state.ruleForm.identity" :placeholder="t('identity.selectPlaceholder')" class="w100">
        <el-option v-for="item in identityOptions" :key="item.value" :label="item.label" :value="item.value" />
      </el-select>
    </el-form-item>
    <!-- 前端图片验证码 -->
    <el-form-item class="login-animation3" prop="captcha">
      <div style="display:flex;align-items:center;gap:12px;">
  <el-input v-model="state.ruleForm.captcha" :placeholder="t('identity.captchaPlaceholder') || '验证码'" clearable autocomplete="off" style="flex:1">
          <template #prefix>
            <i class="iconfont icon-yanzhengma el-input__icon"></i>
          </template>
        </el-input>
        <canvas ref="captchaCanvas" width="120" height="40" style="border-radius:6px;cursor:pointer;border:1px solid rgba(0,0,0,0.06);" @click="refreshCaptcha" title="点击刷新验证码"></canvas>
      </div>
    </el-form-item>
    <el-form-item class="login-animation4">
      <el-button type="primary" class="login-content-submit" :loading="loading" @click="onSignIn">
        <span>{{ t('identity.btnText') }}</span>
      </el-button>
    </el-form-item>
    <div class="font12 mt30 login-animation4 login-msg">{{ t('browserMsgText') }}</div>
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
    return { label: value, value };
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
