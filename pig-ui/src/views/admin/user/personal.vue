<template>
  <el-drawer
    v-model="visible"
    :title="$t('personal.name')"
    size="46%"
    :append-to-body="true"
    :z-index="4000"
    modal-class="personal-drawer-mask"
    class="personal-drawer-panel"
  >
    <el-tabs class="demo-tabs">
      <el-tab-pane label="基本信息" v-loading="loading">
        <el-form :model="formData" :rules="ruleForm" label-width="100px" class="mt30" ref="formdataRef">
          <el-row :gutter="20">
            <el-col :span="24" class="mb20">
              <el-form-item prop="avatar">
                <ImageUpload v-model="formData.avatar" borderRadius="50%" class="personal-avatar-upload">
                  <template #empty>
                    <el-icon>
                      <Avatar/>
                    </el-icon>
                    <span>请上传头像</span>
                  </template>
                </ImageUpload>
              </el-form-item>
            </el-col>
            <el-col :span="24" class="mb20">
              <el-form-item label="手机" prop="phone">
                <el-input v-model="formData.phone" placeholder="请输入手机" clearable></el-input>
              </el-form-item>
            </el-col>

            <el-col :span="24" class="mb20">
              <el-form-item label="邮箱" prop="email">
                <el-input v-model="formData.email" placeholder="请输入邮箱" clearable></el-input>
              </el-form-item>
            </el-col>
            <el-col :span="24" class="mb20">
              <el-form-item label="姓名" prop="name">
                <el-input v-model="formData.name" placeholder="请输入姓名" clearable></el-input>
              </el-form-item>
            </el-col>
            <el-col :span="24" class="mb20">
              <el-form-item label="昵称" prop="nickname">
                <el-input v-model="formData.nickname" placeholder="请输入昵称" clearable></el-input>
              </el-form-item>
            </el-col>
            <el-col :span="24" class="mb20">
              <el-form-item>
                <el-button type="primary" @click="handleSaveUser"> 更新个人信息</el-button>
              </el-form-item>
            </el-col>
          </el-row>
        </el-form>
      </el-tab-pane>
      <el-tab-pane v-if="profileExtra" label="档案详情">
        <div v-loading="loading" class="mt20">
          <el-descriptions :column="1" border title="档案概要">
            <el-descriptions-item label="用户类型">
              <dict-tag
                v-if="hasDictMatch(profileCustomUserTypeDict, profileExtra.base?.userType)"
                :options="profileCustomUserTypeDict"
                :value="profileExtra.base?.userType"
              />
              <span v-else>{{ dictLabel(profileCustomUserTypeDict, profileExtra.base?.userType) }}</span>
            </el-descriptions-item>
            <el-descriptions-item label="登录账号">{{ profileExtra.base?.loginAccount ?? '—' }}</el-descriptions-item>
            <el-descriptions-item label="状态">
              <dict-tag
                v-if="hasDictMatch(profileStatusDict, profileExtra.base?.status)"
                :options="profileStatusDict"
                :value="profileExtra.base?.status"
              />
              <span v-else>{{ dictLabel(profileStatusDict, profileExtra.base?.status) }}</span>
            </el-descriptions-item>
            <el-descriptions-item label="性别">
              <dict-tag
                v-if="hasDictMatch(profileGenderDict, profileExtra.base?.gender)"
                :options="profileGenderDict"
                :value="profileExtra.base?.gender"
              />
              <span v-else>{{ dictLabel(profileGenderDict, profileExtra.base?.gender) }}</span>
            </el-descriptions-item>
            <el-descriptions-item v-if="profileExtra.base?.lastLoginTime" label="最近登录">{{ profileExtra.base?.lastLoginTime }}</el-descriptions-item>
            <el-descriptions-item label="创建时间">{{ profileExtra.base?.createTime ?? '—' }}</el-descriptions-item>
          </el-descriptions>
          <template v-if="visibleExtEntries(profileExtra.studentInfo).length">
            <div class="mt20 mb8 text-sm text-gray-600">学生信息</div>
            <el-descriptions :column="1" border>
              <el-descriptions-item
                v-for="[key, val] in visibleExtEntries(profileExtra.studentInfo)"
                :key="key"
                :label="formatExtLabel(key)"
              >
                {{ formatExtValue(key, val) }}
              </el-descriptions-item>
            </el-descriptions>
          </template>
          <template v-if="visibleExtEntries(profileExtra.teacherInfo).length">
            <div class="mt20 mb8 text-sm text-gray-600">教师信息</div>
            <el-descriptions :column="1" border>
              <el-descriptions-item
                v-for="[key, val] in visibleExtEntries(profileExtra.teacherInfo)"
                :key="key"
                :label="formatExtLabel(key)"
              >
                {{ formatExtValue(key, val) }}
              </el-descriptions-item>
            </el-descriptions>
          </template>
          <template v-if="profileExtra.adminInfo">
            <div class="mt20 mb8 text-sm text-gray-600">管理员信息</div>
            <el-descriptions :column="1" border>
              <el-descriptions-item label="管理员类型">
                <dict-tag
                  v-if="hasDictMatch(profileCustomUserTypeDict, profileExtra.adminInfo.adminType)"
                  :options="profileCustomUserTypeDict"
                  :value="profileExtra.adminInfo.adminType"
                />
                <span v-else>{{ dictLabel(profileCustomUserTypeDict, profileExtra.adminInfo.adminType) }}</span>
              </el-descriptions-item>
              <el-descriptions-item label="管理范围">{{ profileExtra.adminInfo.manageScope || '—' }}</el-descriptions-item>
              <el-descriptions-item label="状态">
                <dict-tag
                  v-if="hasDictMatch(profileStatusDict, profileExtra.adminInfo.status)"
                  :options="profileStatusDict"
                  :value="profileExtra.adminInfo.status"
                />
                <span v-else>{{ dictLabel(profileStatusDict, profileExtra.adminInfo.status) }}</span>
              </el-descriptions-item>
            </el-descriptions>
          </template>
        </div>
      </el-tab-pane>
      <el-tab-pane label="安全信息">
        <el-form :model="passwordFormData" :rules="passwordRuleForm" label-width="100px" class="mt30"
                 ref="passwordFormdataRef">
          <el-row :gutter="20">
            <el-col :span="24" class="mb20">
              <el-form-item label="原密码" prop="password">
                <el-input v-model="passwordFormData.password" placeholder="请输入密码" clearable
                          type="password"></el-input>
              </el-form-item>
            </el-col>
            <el-col :span="24" class="mb20">
              <el-form-item label="新密码" prop="newpassword1">
                <strength-meter
                    v-model="passwordFormData.newpassword1"
                    :minlength="6"
                    :maxlength="16"
                    placeholder="请输入新密码"
                    @score="passwordScore"
                ></strength-meter>
                <!--									<el-input v-model="passwordFormData.newpassword1" clearable type="password"></el-input>-->
              </el-form-item>
            </el-col>
            <el-col :span="24" class="mb20">
              <el-form-item label="确认密码" prop="newpassword2">
                <strength-meter v-model="passwordFormData.newpassword2" :minlength="6" :maxlength="16"
                                placeholder="请重复密码"></strength-meter>
              </el-form-item>
            </el-col>
            <el-col :span="24" class="mb20">
              <el-form-item>
                <el-button type="primary" @click="handleChangePassword"> 修改密码</el-button>
              </el-form-item>
            </el-col>
          </el-row>
        </el-form>
      </el-tab-pane>
    </el-tabs>
  </el-drawer>
</template>

<script setup lang="ts" name="personal">
import {useUserInfo} from '/@/stores/userInfo';
import {editInfo, getObj, password, UnbindingUser} from '/@/api/admin/user';
import {getCustomUserProfile} from '/@/api/admin/customUser';
import {getDicts} from '/@/api/admin/dict';
import {useMessage} from '/@/hooks/message';
import {dict as dictPinia} from '/@/stores/dict';
import {rule} from '/@/utils/validate';
import other from '/@/utils/other';
import {Session} from '/@/utils/storage';
import {useI18n} from 'vue-i18n';

const {t} = useI18n();

/**
 * 档案展示用字典：打开抽屉时 await 拉取（同 UPMS GET /admin/dict/type/{dictType}，对应 sys_dict.dictType）
 * 与业务库 sys_dict_item 中配置的 dict_type 一致
 */
type ProfileDictOption = {label: string; value: string; elTagType?: string; elTagClass?: string};
const profileGenderDict = ref<ProfileDictOption[]>([]);
const profileStatusDict = ref<ProfileDictOption[]>([]);
/** 用户类型 + 管理员类型等业务枚举（userType 文本、adminType 数值在同一字典中配置不同项即可） */
const profileCustomUserTypeDict = ref<ProfileDictOption[]>([]);

const DICT_TYPE_GENDER = 'gender';
const DICT_TYPE_STATUS = 'custom_user_status';
const DICT_TYPE_CUSTOM_USER_TYPE = 'custom_user_type';

const mapDictRowsToOptions = (resp: any): ProfileDictOption[] => {
	const rows = resp?.data;
	const list = Array.isArray(rows) ? rows : [];
	return list.map((p: any) => ({
		label: String(p.label ?? ''),
		value: String(p.value ?? p.itemValue ?? p.dictValue ?? ''),
		elTagType: p.listClass,
		elTagClass: p.cssClass,
	}));
};

const loadProfileDicts = async () => {
	const loadOne = async (dictType: string, target: typeof profileGenderDict) => {
		const hit = dictPinia().getDict(dictType);
		if (Array.isArray(hit) && hit.length > 0) {
			target.value = hit as ProfileDictOption[];
			return;
		}
		try {
			const resp = await getDicts(dictType);
			const opts = mapDictRowsToOptions(resp);
			target.value = opts;
			dictPinia().setDict(dictType, opts);
		} catch {
			target.value = [];
		}
	};
	await Promise.all([
		loadOne(DICT_TYPE_GENDER, profileGenderDict),
		loadOne(DICT_TYPE_STATUS, profileStatusDict),
		loadOne(DICT_TYPE_CUSTOM_USER_TYPE, profileCustomUserTypeDict),
	]);
};

const PROFILE_HIDDEN_KEYS = new Set([
	'id',
	'userId',
	'createBy',
	'updateBy',
	'createTime',
	'updateTime',
	'password',
]);

const dictLabel = (options: {label: string; value: string}[] | undefined, val: unknown) => {
	if (val === null || val === undefined || val === '') return '—';
	const s = String(val);
	const item = (options ?? []).find((o) => String(o.value) === s);
	return item?.label ?? s;
};

const hasDictMatch = (options: {label: string; value: string}[] | undefined, val: unknown) => {
	if (val === null || val === undefined || val === '') return false;
	const s = String(val);
	return (options ?? []).some((o) => String(o.value) === s);
};

const visibleExtEntries = (obj: Record<string, unknown> | null | undefined): [string, unknown][] => {
	if (!obj || typeof obj !== 'object') return [];
	return Object.entries(obj).filter(([k]) => !PROFILE_HIDDEN_KEYS.has(k));
};

const formatExtLabel = (key: string) => {
	const map: Record<string, string> = {
		status: '状态',
		gender: '性别',
		adminType: '管理员类型',
		userType: '用户类型',
	};
	return map[key] ?? key;
};

const formatExtValue = (key: string, val: unknown) => {
	if (key === 'status') {
		return dictLabel(profileStatusDict.value, val);
	}
	if (key === 'gender') {
		return dictLabel(profileGenderDict.value, val);
	}
	if (key === 'adminType' || key === 'userType') {
		return dictLabel(profileCustomUserTypeDict.value, val);
	}
	if (val === null || val === undefined || val === '') return '—';
	return String(val);
};

const ImageUpload = defineAsyncComponent(() => import('/@/components/Upload/Image.vue'));
const StrengthMeter = defineAsyncComponent(() => import('/@/components/StrengthMeter/index.vue'));

const visible = ref(false);
/** CustomUserProfileVO，仅 getProfile 成功时有值 */
const profileExtra = ref<any>(null);

// 定义变量内容
const formData = ref({
  userId: '',
  username: '',
  name: '',
  email: '',
  avatar: '',
  nickname: '',
  phone: ('' as string) || undefined,
});

const passwordFormData = reactive({
  password: '',
  newpassword1: '',
  newpassword2: '',
});

const formdataRef = ref();
const passwordFormdataRef = ref();

const ruleForm = reactive({
  phone: [
    {required: true, message: '手机号不能为空', trigger: 'blur'},
    {validator: rule.validatePhone, trigger: 'blur'},
  ],
  nickname: [{validator: rule.overLength, trigger: 'blur'},{required: true, message: '昵称不能为空', trigger: 'blur'}],
  email: [{validator: rule.overLength, trigger: 'blur'},{required: true, message: '邮箱不能为空', trigger: 'blur'}],
  name: [{validator: rule.overLength, trigger: 'blur'},{required: true, message: '姓名不能为空', trigger: 'blur'}],
});
const validatorPassword2 = (rule: any, value: any, callback: any) => {
  if (value !== passwordFormData.newpassword1) {
    callback(new Error(t('personal.passwordRule')));
  } else {
    callback();
  }
};
const validatorScore = (rule: any, value: any, callback: any) => {
  if (score.value <= 1) {
    callback(new Error(t('personal.passwordScore')));
  } else {
    callback();
  }
};

const passwordRuleForm = reactive({
  password: [{validator: rule.overLength, trigger: 'blur'},{required: true, message: '密码不能为空', trigger: 'blur'}],
  newpassword1: [
    {
      min: 6,
      max: 20,
      message: '用户密码长度必须介于 6 和 20 之间',
      trigger: 'blur',
    },
    {validator: validatorScore, trigger: 'blur'},
  ],
  newpassword2: [
    {
      min: 6,
      max: 20,
      message: '用户密码长度必须介于 6 和 20 之间',
      trigger: 'blur',
    },
    {validator: validatorPassword2, trigger: 'blur'},
  ],
});

const score = ref(0);

const passwordScore = (e: any) => {
  score.value = e;
};

const handleChangePassword = () => {
  passwordFormdataRef.value.validate((valid: boolean) => {
    if (!valid) {
      return false;
    }
    password(passwordFormData)
        .then(() => {
          useMessage().success('修改成功');
          // 需要重新登录
          // 清除缓存/token等
          Session.clear();
          // 使用 reload 时，不需要调用 resetRoute() 重置路由
          window.location.reload();
        })
        .catch((err) => {
          useMessage().error(err.msg);
        });
  });
};

// 保存用户
const handleSaveUser = () => {
  formdataRef.value.validate((valid: boolean) => {
    if (!valid) {
      return false;
    }

    if (formData.value.phone && formData.value.phone.indexOf('*') >= 0) {
      formData.value.phone = undefined;
    }

    editInfo(formData.value)
        .then(() => {
          useMessage().success('修改成功');
          // 更新上下文的 user信息
          useUserInfo().setUserInfos();
        })
        .catch((err) => {
          useMessage().error(err.msg);
        });
  });
};

const open = () => {
  visible.value = true;
  const data = useUserInfo().userInfos;
  const uid = data.user?.userId ?? Session.get('userId');
  initUserInfo(uid);
};

const loading = ref(false);
const initUserInfo = async (userId: any) => {
  const uid = userId ?? Session.get('userId');
  if (uid == null || uid === '') {
    useMessage().warning('无法获取用户 ID，请重新登录');
    return;
  }
  loading.value = true;
  profileExtra.value = null;
  try {
    const [res] = await Promise.all([getCustomUserProfile(uid), loadProfileDicts()]);
    const d = res.data;
    profileExtra.value = d;
    const b = d.base;
    formData.value = {
      userId: String(b.id),
      username: b.loginAccount ?? '',
      name: b.realName ?? '',
      email: b.email ?? '',
      avatar: b.avatarUrl ?? '',
      nickname: b.nickname ?? '',
      phone: b.phone ?? '',
    };
  } catch {
    try {
      const res = await getObj(String(uid));
      formData.value = res.data;
    } catch (err: any) {
      useMessage().error(err?.msg || '加载用户信息失败');
    }
  } finally {
    loading.value = false;
  }
};

// 暴露变量
defineExpose({
  open,
});
</script>

<style scoped lang="scss">
@import '/@/theme/mixins/index.scss';

.personal {
  .personal-user {
    height: 130px;
    display: flex;
    align-items: center;

    .personal-user-left {
      width: 180px;
      height: 130px;
      border-radius: 3px;

      :deep(.el-upload) {
        height: 100%;
      }

      .personal-user-left-upload {
        img {
          width: 100%;
          height: 100%;
          border-radius: 3px;
        }

        &:hover {
          img {
            animation: logoAnimation 0.3s ease-in-out;
          }
        }
      }
    }

    .personal-user-right {
      flex: 1;
      padding: 0 15px;

      .personal-title {
        font-size: 18px;
        @include text-ellipsis(1);
      }

      .personal-item {
        display: flex;
        align-items: center;
        font-size: 13px;

        .personal-item-label {
          color: var(--el-text-color-secondary);
          @include text-ellipsis(1);
        }

        .personal-item-value {
          @include text-ellipsis(1);
        }
      }
    }
  }

  .personal-info {
    .personal-info-more {
      float: right;
      color: var(--el-text-color-secondary);
      font-size: 13px;

      &:hover {
        color: var(--el-color-primary);
        cursor: pointer;
      }
    }

    .personal-info-box {
      height: 130px;
      overflow: hidden;

      .personal-info-ul {
        list-style: none;

        .personal-info-li {
          font-size: 13px;
          padding-bottom: 10px;

          .personal-info-li-title {
            display: inline-block;
            @include text-ellipsis(1);
            color: var(--el-text-color-secondary);
            text-decoration: none;
          }

          & a:hover {
            color: var(--el-color-primary);
            cursor: pointer;
          }
        }
      }
    }
  }

  .personal-recommend-row {
    .personal-recommend-col {
      .personal-recommend {
        position: relative;
        height: 100px;
        border-radius: 3px;
        overflow: hidden;
        cursor: pointer;

        &:hover {
          i {
            right: 0px !important;
            bottom: 0px !important;
            transition: all ease 0.3s;
          }
        }

        i {
          position: absolute;
          right: -10px;
          bottom: -10px;
          font-size: 70px;
          transform: rotate(-30deg);
          transition: all ease 0.3s;
        }

        .personal-recommend-auto {
          padding: 15px;
          position: absolute;
          left: 0;
          top: 5%;
          color: var(--next-color-white);

          .personal-recommend-msg {
            font-size: 12px;
            margin-top: 10px;
          }
        }
      }
    }
  }

  .personal-edit {
    .personal-edit-title {
      position: relative;
      padding-left: 10px;
      color: var(--el-text-color-regular);

      &::after {
        content: '';
        width: 2px;
        height: 10px;
        position: absolute;
        left: 0;
        top: 50%;
        transform: translateY(-50%);
        background: var(--el-color-primary);
      }
    }

    .personal-edit-safe-box {
      border-bottom: 1px solid var(--el-border-color-light, #ebeef5);
      padding: 15px 0;

      .personal-edit-safe-item {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;

        .personal-edit-safe-item-left {
          flex: 1;
          overflow: hidden;

          .personal-edit-safe-item-left-label {
            color: var(--el-text-color-regular);
            margin-bottom: 5px;
          }

          .personal-edit-safe-item-left-value {
            color: var(--el-text-color-secondary);
            @include text-ellipsis(1);
            margin-right: 15px;
          }
        }
      }

      &:last-of-type {
        padding-bottom: 0;
        border-bottom: none;
      }
    }
  }
}

.el-icon.avatar-uploader-icon {
  font-size: 28px;
  color: #8c939d;
  width: 178px;
  height: 178px;
  text-align: center;
}

.avatar {
  width: 178px;
  height: 100%;
}

.item {
  display: flex;
  flex-direction: column;
  justify-content: center;
}
</style>

<style lang="scss">
.personal-drawer-mask {
  background: rgba(17, 24, 39, 0.26) !important;
}
.personal-drawer-panel {
  box-shadow: -12px 0 28px rgba(15, 23, 42, 0.14);
}
/* 个人中心头像仅保留预览与替换，不显示删除入口 */
.personal-avatar-upload .el-upload-list__item-delete {
  display: none !important;
}
</style>
