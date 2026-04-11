<template>
  <el-form size="large" class="login-content-form" ref="loginFormRef" :rules="loginRules" :model="state.ruleForm" @keyup.enter="onSignIn">
    <el-form-item class="login-animation1" prop="phone">
      <el-input text :placeholder="$t('identity.phonePlaceholder')" v-model="state.ruleForm.phone" clearable autocomplete="off">
        <template #prefix>
          <i class="iconfont icon-dianhua el-input__icon"></i>
        </template>
      </el-input>
    </el-form-item>
    <el-form-item class="login-animation2" prop="password">
      <el-input
        :type="state.isShowPassword ? 'text' : 'password'"
        :placeholder="$t('identity.passwordPlaceholder')"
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
      <el-select v-model="state.ruleForm.identity" :placeholder="$t('identity.selectPlaceholder')" class="w100">
        <el-option v-for="item in identityOptions" :key="item.value" :label="item.label" :value="item.value" />
      </el-select>
    </el-form-item>
    <el-form-item class="login-animation4">
      <el-button type="primary" class="login-content-submit" :loading="loading" @click="onSignIn">
        <span>{{ $t('identity.btnText') }}</span>
      </el-button>
    </el-form-item>
    <div class="font12 mt30 login-animation4 login-msg">{{ $t('browserMsgText') }}</div>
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
});
</script>
