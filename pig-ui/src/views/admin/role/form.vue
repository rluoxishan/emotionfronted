<template>
  <el-dialog :close-on-click-modal="false" :title="form.roleId ? $t('common.editBtn') : $t('common.addBtn')" width="600"
             draggable v-model="visible">
    <el-form :model="form" :rules="dataRules" label-width="90px" ref="dataFormRef" v-loading="loading">
      <el-form-item v-if="!form.roleId" :label="$t('sysrole.createMode')" prop="createMode">
        <el-radio-group v-model="form.createMode" @change="onCreateModeChange">
          <el-radio value="normal">{{ $t('sysrole.modeNormal') }}</el-radio>
          <el-radio value="scoped">{{ $t('sysrole.modeScoped') }}</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item :label="$t('sysrole.roleName')" prop="roleName">
        <el-input :placeholder="$t('sysrole.please_enter_a_role_name')" clearable v-model="form.roleName"></el-input>
      </el-form-item>
      <el-form-item v-if="showRoleCode" :label="$t('sysrole.roleCode')" prop="roleCode">
        <el-input
            :placeholder="$t('sysrole.please_enter_the_role_Code')"
            :disabled="form.roleId !== ''"
            clearable
            v-model="form.roleCode"
        ></el-input>
      </el-form-item>
      <el-form-item :label="$t('sysrole.roleDesc')" prop="roleDesc">
        <el-input
            :placeholder="$t('sysrole.please_enter_the_role_description')"
            maxlength="150"
            rows="3"
            type="textarea"
            v-model="form.roleDesc"
        ></el-input>
      </el-form-item>
      <template v-if="showScopedFields">
        <el-form-item :label="$t('sysrole.targetUserType')" prop="targetUserType">
          <el-select v-model="form.targetUserType" class="w100">
            <el-option :label="$t('sysrole.targetTeacher')" value="teacher" />
            <el-option :label="$t('sysrole.targetAdmin')" value="admin" />
          </el-select>
        </el-form-item>
        <el-form-item :label="$t('sysrole.scopeType')" prop="scopeType">
          <el-select v-model="form.scopeType" class="w100" @change="onScopeTypeChange">
            <el-option v-for="item in orgScopeTypeOptions" :key="String(item.value)" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="needScopeRef" :label="scopeRefLabel" prop="scopeRefId">
          <el-select v-model="form.scopeRefId" clearable filterable class="w100" :placeholder="$t('sysrole.scopeRefTip')">
            <el-option v-for="item in scopeRefOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-alert
          v-if="isHeadmasterScopeType"
          type="warning"
          :closable="false"
          show-icon
          class="mt8"
        >
          {{ $t('sysrole.headmasterScopeHint') }}
        </el-alert>
      </template>
    </el-form>
    <template #footer>
			<span class="dialog-footer">
				<el-button @click="visible = false">{{ $t('common.cancelButtonText') }}</el-button>
				<el-button @click="onSubmit" type="primary" :disabled="loading">{{ $t('common.confirmButtonText') }}</el-button>
			</span>
    </template>
  </el-dialog>
</template>

<script lang="ts" name="systemRoleDialog" setup>
import {rule} from '/@/utils/validate';
import {useMessage} from '/@/hooks/message';
import {addObj, addObjWithScope, getObj, getObjDetails, permissionUpd, putObj, validateRoleCode, validateRoleName} from '/@/api/admin/role';
import { schoolOrgTree } from '/@/api/admin/schoolOrgManage';
import { pageList as menuTreeList } from '/@/api/admin/menu';
import { useDict } from '/@/hooks/dict';
import { mergeCustomUserViewIntoCheckedMenuIds } from '/@/constants/roleMenuIds';
import {useI18n} from 'vue-i18n';

// 定义子组件向父组件传值/事件
const emit = defineEmits(['refresh']);

const {t} = useI18n();
const { org_scope_type } = useDict('org_scope_type');

/**
 * 查看范围：优先用字典 org_scope_type。若后端尚未同步「班主任」项，前端兜底补一条，避免下拉里缺项。
 */
const orgScopeTypeOptions = computed(() => {
	const arr = org_scope_type.value;
	const list = Array.isArray(arr) ? arr.map((i: any) => ({ ...i })) : [];
	const hasHeadmaster = list.some((i: any) => String(i?.value ?? '').toUpperCase() === 'HEADMASTER');
	if (!hasHeadmaster) {
		list.push({ label: t('sysrole.scopeHeadmaster'), value: 'HEADMASTER' });
	}
	return list;
});

/** 字典项 HEADMASTER（班主任）仅作说明：不能走 /role/with-scope */
const isHeadmasterScopeType = computed(() => String(form.scopeType ?? '').toUpperCase() === 'HEADMASTER');

// 定义变量内容
const dataFormRef = ref();
const visible = ref(false);
const loading = ref(false);
const collegeOptions = ref<{ label: string; value: number }[]>([]);
const majorOptions = ref<{ label: string; value: number }[]>([]);
const showRoleCode = computed(() => !!form.roleId || form.createMode === 'normal');
const showScopedFields = computed(() => !form.roleId && form.createMode === 'scoped');
const needScopeRef = computed(() => form.scopeType === 'COLLEGE' || form.scopeType === 'MAJOR');
const scopeRefLabel = computed(() => (form.scopeType === 'MAJOR' ? t('sysrole.scopeRefMajor') : t('sysrole.scopeRefCollege')));
const scopeRefOptions = computed(() => (form.scopeType === 'MAJOR' ? majorOptions.value : collegeOptions.value));

// 提交表单数据
const form = reactive({
  roleId: '',
  createMode: 'normal',
  roleName: '',
  roleCode: '',
  roleDesc: '',
  targetUserType: 'teacher',
  scopeType: 'ALL',
  scopeRefId: undefined as number | undefined,
});

// 定义校验规则
const dataRules = ref({
  createMode: [{ required: true, message: '请选择创建方式', trigger: 'change' }],
  roleName: [
    {required: true, message: '角色名称不能为空', trigger: 'blur'},
    {min: 3, max: 20, message: '长度在 3 到 20 个字符', trigger: 'blur'},
    {
      validator: (rule: any, value: any, callback: any) => {
        validateRoleName(rule, value, callback, form.roleId !== '');
      },
      trigger: 'blur',
    },
  ],
  roleCode: [
    {
      validator: (_rule: any, value: any, callback: any) => {
        if (!showRoleCode.value) return callback();
        if (!value) return callback(new Error('角色标识不能为空'));
        return callback();
      },
      trigger: 'blur',
    },
    {min: 3, max: 20, message: '长度在 3 到 20 个字符', trigger: 'blur'},
    {validator: rule.validatorCapital, trigger: 'blur'},
    {
      validator: (rule: any, value: any, callback: any) => {
        if (!showRoleCode.value) return callback();
        validateRoleCode(rule, value, callback, form.roleId !== '');
      },
      trigger: 'blur',
    },
  ],
  roleDesc: [{max: 128, message: '长度在 128 个字符内', trigger: 'blur'}],
  targetUserType: [{ required: false }],
  scopeType: [
    {
      validator: (_rule: any, value: any, callback: any) => {
        if (!showScopedFields.value) return callback();
        if (!value) return callback(new Error('请选择查看范围'));
        return callback();
      },
      trigger: 'change',
    },
  ],
  scopeRefId: [
    {
      validator: (_rule: any, value: any, callback: any) => {
        if (!showScopedFields.value || !needScopeRef.value) return callback();
        if (value == null || value === '') return callback(new Error('请选择范围对象'));
        return callback();
      },
      trigger: 'change',
    },
  ],
});

const onCreateModeChange = (mode: string) => {
  if (mode === 'scoped') {
    form.roleCode = '';
    form.scopeType = 'ALL';
    form.scopeRefId = undefined;
  }
};

const onScopeTypeChange = () => {
  form.scopeRefId = undefined;
};

const loadOrgOptions = async () => {
  try {
    const res = await schoolOrgTree({});
    const nodes = Array.isArray(res?.data) ? res.data : [];
    const colleges: { label: string; value: number }[] = [];
    const majors: { label: string; value: number }[] = [];
    const walk = (arr: any[]) => {
      for (const n of arr || []) {
        const id = Number(n?.refId ?? n?.id);
        const name = String(n?.name ?? '');
        if (Number.isFinite(id) && name) {
          if (n?.type === 'college') colleges.push({ label: name, value: id });
          if (n?.type === 'major') majors.push({ label: name, value: id });
        }
        if (n?.children?.length) walk(n.children);
      }
    };
    walk(nodes);
    collegeOptions.value = colleges;
    majorOptions.value = majors;
  } catch {
    collegeOptions.value = [];
    majorOptions.value = [];
  }
};

const parseId = (v: any): string => {
  if (v === null || v === undefined) return '';
  return String(v);
};

const nodeText = (node: any): string => {
  return String(node?.name ?? node?.label ?? '').toLowerCase();
};

const nodePerm = (node: any): string => {
  return String(node?.permission ?? node?.perms ?? node?.code ?? '').toLowerCase();
};

const nodePath = (node: any): string => {
  return String(node?.path ?? node?.component ?? '').toLowerCase();
};

const isUserMenuNode = (node: any): boolean => {
  const txt = nodeText(node);
  const perm = nodePerm(node);
  const path = nodePath(node);
  return txt.includes('用户管理') || perm.includes('sys_user') || path.includes('/user');
};

const isOrgMenuNode = (node: any): boolean => {
  const txt = nodeText(node);
  const perm = nodePerm(node);
  const path = nodePath(node);
  return txt.includes('组织管理') || perm.includes('school_org') || path.includes('school-org') || path.includes('school_org');
};

const collectSubtreeIds = (node: any, bucket: Set<string>) => {
  const id = parseId(node?.id);
  if (id) bucket.add(id);
  const children = Array.isArray(node?.children) ? node.children : [];
  for (const child of children) {
    collectSubtreeIds(child, bucket);
  }
};

const pickDefaultScopedMenuIds = (tree: any[]): string[] => {
  const ids = new Set<string>();
  const walk = (nodes: any[]) => {
    for (const node of nodes || []) {
      if (isUserMenuNode(node) || isOrgMenuNode(node)) {
        collectSubtreeIds(node, ids);
      }
      if (Array.isArray(node?.children) && node.children.length) {
        walk(node.children);
      }
    }
  };
  walk(tree || []);
  return Array.from(ids);
};

const assignDefaultScopedPermissions = async (roleName: string) => {
  const roleRes: any = await getObjDetails({ roleName });
  const roleInfo = roleRes?.data;
  const roleId = parseId(roleInfo?.roleId ?? roleInfo?.id);
  if (!roleId) {
    throw new Error('创建成功但未获取到角色ID');
  }

  const menuRes: any = await menuTreeList();
  const tree = Array.isArray(menuRes?.data) ? menuRes.data : [];
  const menuIds = pickDefaultScopedMenuIds(tree);
  if (!menuIds.length) {
    throw new Error('未匹配到“用户管理/组织管理”菜单，请检查菜单名称或权限标识');
  }
  await permissionUpd(roleId, mergeCustomUserViewIntoCheckedMenuIds(menuIds).join(','));
};

// 打开弹窗
const openDialog = (id: string) => {
  visible.value = true;
  form.roleId = '';
  form.createMode = 'normal';
  form.targetUserType = 'teacher';
  form.scopeType = 'ALL';
  form.scopeRefId = undefined;

  nextTick(() => {
    dataFormRef.value.resetFields();
  });

  // 获取角色信息
  if (id) {
    form.roleId = id;
    getRoleData(id);
  } else {
    loadOrgOptions();
  }
};

// 提交
const onSubmit = async () => {
  const valid = await dataFormRef.value.validate().catch(() => {
  });
  if (!valid) return false;

  try {
    loading.value = true;
    if (form.roleId) {
      await putObj(form);
    } else if (form.createMode === 'scoped') {
      if (String(form.scopeType ?? '').toUpperCase() === 'HEADMASTER') {
        useMessage().error(t('sysrole.headmasterNotViaScoped'));
        return;
      }
      await addObjWithScope({
        roleName: form.roleName,
        roleDesc: form.roleDesc || '',
        scopeType: form.scopeType,
        scopeRefId: form.scopeType === 'ALL' ? null : form.scopeRefId,
      });
      try {
        await assignDefaultScopedPermissions(form.roleName);
      } catch (e: any) {
        useMessage().warning(e?.message || '角色创建成功，但自动授权失败，请手动授权');
      }
    } else {
      await addObj({
        roleName: form.roleName,
        roleCode: form.roleCode,
        roleDesc: form.roleDesc,
      });
    }
    useMessage().success(t(form.roleId ? 'common.editSuccessText' : 'common.addSuccessText'));
    visible.value = false;
    emit('refresh');
  } catch (err: any) {
    useMessage().error(err.msg);
  } finally {
    loading.value = false;
  }
};

// 初始化角色数据
const getRoleData = (id: string) => {
  // 获取部门数据
  getObj(id).then((res: any) => {
    Object.assign(form, res.data);
  });
};

// 暴露变量
defineExpose({
  openDialog,
});
</script>
