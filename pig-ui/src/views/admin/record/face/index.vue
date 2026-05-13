<template>
	<div class="layout-padding">
		<div class="layout-padding-auto layout-padding-view">
			<div v-show="showSearch" class="search-block">
				<el-form ref="queryRef" :inline="true" :model="state.queryForm" @keyup.enter="getDataList" class="search-form">
					<el-form-item label="识别结果" prop="recognitionResult">
						<el-select v-model="state.queryForm.recognitionResult" clearable class="w100" placeholder="全部">
							<el-option label="通过" value="PASSED" />
							<el-option label="失败" value="FAILED" />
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
				<span class="result-type-tip">人脸识别记录管理</span>
				<div class="middle-actions">
					<el-button plain icon="Search" @click="showSearch = !showSearch">{{ showSearch ? '收起筛选' : '展开筛选' }}</el-button>
				</div>
			</div>

			<div class="result-block">
				<el-table v-loading="state.loading" :data="state.dataList" border :cell-style="tableStyle.cellStyle" :header-cell-style="tableStyle.headerCellStyle" table-layout="fixed">
					<el-table-column label="手机号" prop="phone" width="130" fixed="left" show-overflow-tooltip />
					<el-table-column label="姓名" prop="realName" width="110" fixed="left" show-overflow-tooltip />
					<el-table-column label="识别时间" prop="recognitionTime" width="180" show-overflow-tooltip />
					<el-table-column label="场景" prop="recognitionScene" width="120" show-overflow-tooltip />
					<el-table-column label="设备" prop="recognitionDevice" width="120" show-overflow-tooltip />
					<el-table-column label="相似度" prop="similarityScore" width="100" />
					<el-table-column label="结果" width="100">
						<template #default="scope">
							<span :class="['status-tag', scope.row.recognitionResult === 'PASSED' ? 'status-normal' : 'status-disabled']">
								{{ scope.row.recognitionResult === 'PASSED' ? '通过' : '失败' }}
							</span>
						</template>
					</el-table-column>
					<el-table-column label="失败原因" prop="failureReason" min-width="180" show-overflow-tooltip />
					<el-table-column label="探测照" width="120">
						<template #default="scope">
							<el-image
								v-if="scope.row.faceImageUrl"
								:src="scope.row.faceImageUrl"
								:preview-src-list="[scope.row.faceImageUrl]"
								:preview-teleported="true"
								:z-index="5001"
								fit="cover"
								class="thumb"
							/>
							<span v-else>—</span>
						</template>
					</el-table-column>
					<el-table-column label="创建时间" prop="createTime" width="180" show-overflow-tooltip />
				</el-table>
				<div class="result-pagination">
					<pagination v-bind="state.pagination" @current-change="currentChangeHandle" @size-change="sizeChangeHandle" />
				</div>
			</div>
		</div>
	</div>
</template>

<script lang="ts" name="faceRecordManage" setup>
import type { FormInstance } from 'element-plus';
import { reactive, ref } from 'vue';
import { BasicTableProps, useTable } from '/@/hooks/table';
import { faceRecordPage } from '/@/api/admin/emotionRecord';

const queryRef = ref<FormInstance>();
const showSearch = ref(true);
const defaultTime = [new Date(2000, 1, 1, 0, 0, 0), new Date(2000, 1, 1, 23, 59, 59)];

const pageList = async (params: Record<string, any>) => {
	const p: Record<string, any> = { ...params };
	const range = p.timeRange;
	delete p.timeRange;
	if (Array.isArray(range) && range.length === 2) {
		p.startTime = range[0];
		p.endTime = range[1];
	}
	const res: any = await faceRecordPage(p);
	// 兼容后端 records 结构：{ phone/realName/userId, record: {...} }
	const records = res?.data?.records;
	if (Array.isArray(records)) {
		res.data.records = records.map((it: any) => ({ ...(it || {}), ...((it && it.record) || {}) }));
	}
	return res;
};

const state: BasicTableProps = reactive<BasicTableProps>({
	queryForm: {
		recognitionResult: '',
		phone: '',
		timeRange: [] as string[] | [],
	},
	pageList,
});

const { getDataList, currentChangeHandle, sizeChangeHandle, tableStyle } = useTable(state);

const resetQuery = () => {
	queryRef.value?.resetFields();
	state.queryForm.recognitionResult = '';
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
		/* 勿用 overflow:hidden，否则部分环境下图片预览会仍按表格区裁剪/叠在格线下面 */
		overflow: visible;
	}
	.result-pagination { padding: 12px; background: transparent; }

	.status-tag {
		display: inline-block;
		padding: 2px 8px;
		border-radius: 12px;
		font-size: 12px;
		color: #fff;
	}
	.status-normal { background: #73c98d; }
	.status-disabled { background: #f2a7a7; }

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

