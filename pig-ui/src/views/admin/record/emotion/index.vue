<template>
	<div class="layout-padding">
		<div class="layout-padding-auto layout-padding-view">
			<div v-show="showSearch" class="search-block">
				<el-form ref="queryRef" :inline="true" :model="state.queryForm" @keyup.enter="getDataList" class="search-form">
					<el-form-item label="AI情绪" prop="aiEmotionType">
						<el-select v-model="state.queryForm.aiEmotionType" clearable class="w100" placeholder="全部">
							<el-option v-for="o in emotionOptions" :key="o.value" :label="o.label" :value="o.value" />
						</el-select>
					</el-form-item>
					<el-form-item label="手机号" prop="phone">
						<el-input v-model="state.queryForm.phone" clearable placeholder="精确匹配手机号" class="query-input" />
					</el-form-item>
					<el-form-item label="时间范围" prop="timeRange">
						<el-date-picker
							v-model="state.queryForm.timeRange"
							type="datetimerange"
							range-separator="至"
							start-placeholder="开始时间"
							end-placeholder="结束时间"
							value-format="YYYY-MM-DD HH:mm:ss"
							format="YYYY-MM-DD HH:mm:ss"
							:default-time="defaultTime"
							class="query-datetime"
							clearable
						/>
					</el-form-item>

					<div class="query-actions-row">
						<el-button icon="Search" type="primary" class="query-btn-soft" @click="getDataList">{{ $t('common.queryBtn') }}</el-button>
						<el-button icon="Refresh" class="reset-btn-soft" @click="resetQuery">{{ $t('common.resetBtn') }}</el-button>
					</div>
				</el-form>
			</div>

			<div class="middle-block">
				<span class="result-type-tip">情绪识别记录管理</span>
				<div class="middle-actions">
					<el-button plain icon="Search" @click="showSearch = !showSearch">{{ showSearch ? '收起筛选' : '展开筛选' }}</el-button>
				</div>
			</div>

			<div class="result-block">
				<el-table v-loading="state.loading" :data="state.dataList" border :cell-style="tableStyle.cellStyle" :header-cell-style="tableStyle.headerCellStyle" table-layout="fixed">
					<el-table-column label="手机号" prop="phone" width="130" fixed="left" show-overflow-tooltip />
					<el-table-column label="姓名" prop="realName" width="110" fixed="left" show-overflow-tooltip />
					<el-table-column label="识别时间" prop="judgeTime" width="180" show-overflow-tooltip />
					<el-table-column label="设备" prop="judgeDevice" width="120" show-overflow-tooltip />
					<el-table-column label="AI情绪" width="120">
						<template #default="scope">
							<span :class="['emotion-pill', emotionClass(scope.row.aiEmotionType)]">
								{{ emotionZh(scope.row.aiEmotionType) || '—' }}
							</span>
						</template>
					</el-table-column>
					<el-table-column label="分数" prop="aiEmotionScore" width="90" />
					<el-table-column label="识别照片" width="120">
						<template #default="scope">
							<el-image
								v-if="scope.row.judgeImageUrl"
								:src="scope.row.judgeImageUrl"
								:preview-src-list="[scope.row.judgeImageUrl]"
								:preview-teleported="true"
								:z-index="5001"
								fit="cover"
								class="thumb"
							/>
							<span v-else>—</span>
						</template>
					</el-table-column>
					<el-table-column label="分析" prop="aiAnalysis" min-width="220" show-overflow-tooltip />
					<el-table-column label="创建时间" prop="createTime" width="180" show-overflow-tooltip />
				</el-table>
				<div class="result-pagination">
					<pagination v-bind="state.pagination" @current-change="currentChangeHandle" @size-change="sizeChangeHandle" />
				</div>
			</div>
		</div>
	</div>
</template>

<script lang="ts" name="emotionRecordManage" setup>
import type { FormInstance } from 'element-plus';
import { computed, reactive, ref } from 'vue';
import { BasicTableProps, useTable } from '/@/hooks/table';
import { emotionRecordPage } from '/@/api/admin/emotionRecord';

const queryRef = ref<FormInstance>();
const showSearch = ref(true);
const defaultTime = [new Date(2000, 1, 1, 0, 0, 0), new Date(2000, 1, 1, 23, 59, 59)];

const emotionOptions = computed(() => [
	{ value: 'angry', label: '愤怒' },
	{ value: 'disgust', label: '厌恶' },
	{ value: 'fear', label: '恐惧' },
	{ value: 'happy', label: '开心' },
	{ value: 'neutral', label: '平静' },
	{ value: 'sad', label: '难过' },
	{ value: 'surprise', label: '惊喜' },
]);

const emotionZh = (v: any) => {
	const s = String(v ?? '').trim().toLowerCase();
	const hit = emotionOptions.value.find((o) => o.value === s);
	return hit?.label || '';
};

const emotionClass = (v: any) => {
	const s = String(v ?? '').trim().toLowerCase();
	return s ? `emotion-pill--${s}` : '';
};

const pageList = async (params: Record<string, any>) => {
	const p: Record<string, any> = { ...params };
	const range = p.timeRange;
	delete p.timeRange;
	if (Array.isArray(range) && range.length === 2) {
		p.startTime = range[0];
		p.endTime = range[1];
	}
	const res: any = await emotionRecordPage(p);
	// 兼容后端 records 结构：{ phone/realName/userId, record: {...} }
	const records = res?.data?.records;
	if (Array.isArray(records)) {
		res.data.records = records.map((it: any) => ({ ...(it || {}), ...((it && it.record) || {}) }));
	}
	return res;
};

const state: BasicTableProps = reactive<BasicTableProps>({
	queryForm: {
		aiEmotionType: '',
		phone: '',
		timeRange: [] as string[] | [],
	},
	pageList,
});

const { getDataList, currentChangeHandle, sizeChangeHandle, tableStyle } = useTable(state);

const resetQuery = () => {
	queryRef.value?.resetFields();
	state.queryForm.aiEmotionType = '';
	state.queryForm.phone = '';
	state.queryForm.timeRange = [];
	getDataList();
};
</script>

<style scoped>
	.search-block {
		border: 1px solid #f3e6ca;
		padding: 14px 14px 10px;
		border-radius: 10px;
		margin-bottom: 12px;
		background: linear-gradient(180deg, #fffef9 0%, #fffbf3 100%);
		box-shadow: 0 6px 16px rgba(186, 147, 73, 0.1);
	}
	.search-form {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
	}
	.search-form .el-form-item { margin-right: 12px }
	.query-actions-row {
		display: flex;
		margin-left: auto;
		gap: 10px;
		white-space: nowrap;
		align-items: center;
	}
	.query-input { width: 190px; }
	.query-datetime { width: 380px; }

	.middle-block {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: nowrap;
		gap: 12px;
		margin-bottom: 10px;
		padding: 8px 12px;
		border: 1px solid #f2e7ce;
		border-radius: 10px;
		background: #fffdf6;
		box-shadow: 0 2px 8px rgba(180, 141, 67, 0.06);
	}
	.result-type-tip {
		display: inline-flex;
		align-items: center;
		flex: 0 0 auto;
		padding: 6px 12px;
		border-radius: 6px;
		font-size: 14px;
		font-weight: 600;
		color: #9b7241;
		background: #fff7e8;
		border: 1px solid #f2e2bf;
	}
	.middle-actions { white-space: nowrap; }

	.result-block {
		border: 1px solid #eef3fb;
		border-radius: 10px;
		padding: 0;
		background: linear-gradient(180deg, #f7fbff 0%, #fdfcff 100%);
		box-shadow: 0 10px 22px rgba(31, 45, 61, 0.1);
		overflow: visible;
	}
	.result-pagination { padding: 12px; background: transparent; }

	.emotion-pill {
		display: inline-flex;
		align-items: center;
		padding: 3px 10px;
		border-radius: 999px;
		background: rgba(148, 163, 184, 0.18);
		border: 1px solid rgba(148, 163, 184, 0.28);
		color: #334155;
		font-size: 12px;
		font-weight: 700;
	}
	/* 情绪标签淡色系：不做深色，保证易读 */
	.emotion-pill--happy { background: rgba(250, 204, 21, 0.18); border-color: rgba(250, 204, 21, 0.30); color: #8a5a00; }
	.emotion-pill--surprise { background: rgba(251, 146, 60, 0.16); border-color: rgba(251, 146, 60, 0.28); color: #9a3412; }
	.emotion-pill--angry { background: rgba(248, 113, 113, 0.16); border-color: rgba(248, 113, 113, 0.28); color: #9f1239; }
	.emotion-pill--sad { background: rgba(96, 165, 250, 0.16); border-color: rgba(96, 165, 250, 0.28); color: #1d4ed8; }
	.emotion-pill--fear { background: rgba(167, 139, 250, 0.16); border-color: rgba(167, 139, 250, 0.28); color: #6d28d9; }
	.emotion-pill--disgust { background: rgba(74, 222, 128, 0.16); border-color: rgba(74, 222, 128, 0.28); color: #166534; }
	.emotion-pill--neutral { background: rgba(148, 163, 184, 0.18); border-color: rgba(148, 163, 184, 0.30); color: #475569; }

	.thumb {
		width: 44px;
		height: 44px;
		border-radius: 8px;
		border: 1px solid rgba(0, 0, 0, 0.06);
		background: #fff;
	}

	.query-btn-soft {
		background: rgba(77, 150, 255, 0.12);
		border-color: rgba(77, 150, 255, 0.28);
		color: #1f5fff;
	}
	.query-btn-soft:hover,
	.query-btn-soft:focus { background: rgba(77, 150, 255, 0.18); border-color: rgba(77, 150, 255, 0.4); }
	.reset-btn-soft {
		background: rgba(120, 120, 120, 0.06);
		border-color: rgba(120, 120, 120, 0.18);
		color: #4a4a4a;
	}
	.reset-btn-soft:hover,
	.reset-btn-soft:focus { background: rgba(120, 120, 120, 0.1); border-color: rgba(120, 120, 120, 0.26); }
</style>

