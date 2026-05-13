<template>
  <view class="container">
    <!-- 加载状态 -->
    <view class="loading" v-if="loading">
      <text>加载中...</text>
    </view>

    <!-- 今日行动力卡片 -->
    <view class="card action-card" v-else>
      <view class="action-header">
        <view class="action-title">
          <view class="title-icon">✊</view>
          <text class="title-text">今日行动力</text>
        </view>
        <view class="action-desc">跟着情绪完成，每一个小行动</view>
        <view class="progress-text">
          今日已完成 <text class="complete">{{ completedCount }}</text> / 
          <text class="total">{{ totalCount }}</text> 个小行动
        </view>
      </view>
      <view class="circle-progress">
        <view class="progress-ring" :style="progressRingStyle">
          <view class="progress-value">{{ progressPercent }}%</view>
        </view>
      </view>
    </view>

    <!-- 行动计划卡片（只有当有未完成任务时才显示） -->
    <view class="card plan-card" v-if="currentPlan && !loading">
      <button 
        class="btn-mark" 
        @click="markCurrentTaskDone" 
        :disabled="currentPlan.completed || submitting"
        :class="{'btn-mark-success': markSuccess}"
      >
        {{ currentPlan.completed ? '已完成' : '标记完成' }}
      </button>
      <view class="plan-header">
        <view class="plan-title">
          <view class="plan-icon">📅</view>
          <text class="title-text">当前行动计划</text>
        </view>
      </view>
      <view class="plan-content">
        <text class="plan-name">{{ currentPlan.theme }}</text>
        <view class="plan-detail">
          <text>{{ currentPlan.plan }}</text>
        </view>
      </view>
    </view>

    <!-- 我的待完成行动 -->
    <view class="card todo-card" v-if="!loading">
      <view class="todo-header">
        <view class="todo-title-wrap">
          <view class="todo-icon">☑️</view>
          <text class="title-text">我的待完成行动</text>
        </view>
        <text class="todo-count">{{ todoList.length }} 个行动</text>
      </view>
      <view class="todo-list" v-if="todoList.length > 0">
        <view class="todo-item" v-for="(item, index) in todoList" :key="item.task_id || index">
          <view class="todo-info">
            <view class="todo-check-icon" :class="{'checked': item.completed}">
              <text>✓</text>
            </view>
            <view class="todo-text">
              <text class="todo-name" :class="{'completed-text': item.completed}">{{ item.theme }}</text>
              <text class="todo-detail" :class="{'completed-text': item.completed}">{{ item.plan }}</text>
            </view>
          </view>
          <view 
            class="todo-check-btn" 
            :class="{'checked': item.completed}" 
            @click="toggleTaskStatus(index)"
            :disabled="submitting"
          >
            <text v-if="item.completed">✓</text>
          </view>
        </view>
      </view>
      <view class="empty-todo" v-else>
        <text>暂无行动任务，点击下方"添加行动"开始吧～</text>
      </view>
    </view>

    <!-- 底部按钮 -->
    <view class="btn-group" v-if="!loading">
      <button class="btn-generate" @click="generatePlan">
        <text class="btn-icon">✨</text>
        生成行动计划
      </button>
      <button class="btn-add" @click="showAddModal = true">
        <text class="btn-icon">✚</text>
        添加行动
      </button>
    </view>

    <!-- 添加行动弹窗 -->
    <view class="modal-overlay" v-if="showAddModal" @click="closeModal">
      <view class="modal-content" @click.stop>
        <view class="modal-title">添加新行动</view>
        <view class="form-item">
          <text class="label">主题</text>
          <input 
            class="input-theme" 
            v-model="newTask.theme" 
            placeholder="例如：呼吸冥想" 
            maxlength="20"
          />
        </view>
        <view class="form-item">
          <text class="label">计划</text>
          <textarea 
            class="textarea-plan" 
            v-model="newTask.plan" 
            placeholder="描述你的行动计划..." 
            maxlength="200"
          />
        </view>
        <view class="modal-btn-group">
          <button class="btn-cancel" @click="closeModal">取消</button>
          <button class="btn-save" @click="saveNewTask" :disabled="submitting">
            {{ submitting ? '保存中...' : '保存' }}
          </button>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { onPullDownRefresh } from '@dcloudio/uni-app'
import { get, post, patch } from '../../utils/api.js'

const loading = ref(true)
const submitting = ref(false)
const todoList = ref([])
const completedCount = ref(0)
const totalCount = ref(0)
const markSuccess = ref(false)
const showAddModal = ref(false)
const newTask = ref({ theme: '', plan: '' })

// 固定日期
const getCurrentDate = () => '2026-05-11'

const progressPercent = computed(() => {
  if (totalCount.value === 0) return 0
  return Math.min(Math.round((completedCount.value / totalCount.value) * 100), 100)
})

const progressRingStyle = computed(() => {
  const percent = progressPercent.value
  return {
    background: `conic-gradient(#52c41a 0% ${percent}%, #87e8de ${percent}% ${Math.min(percent + 2, 100)}%, #e6f9f4 ${Math.min(percent + 2, 100)}% 100%)`
  }
})

const currentPlan = computed(() => {
  return todoList.value.find(item => !item.completed) || null
})

// 统一解析列表数据
const parseTaskList = (list) => {
  todoList.value = list.map(item => ({
    task_id: Number(item.task_id),
    theme: item.task_name,
    plan: item.detail,
    completed: item.status === 'completed',
    status: item.status
  }))
  totalCount.value = todoList.value.length
  completedCount.value = todoList.value.filter(x => x.completed).length
}

// 拉取最新列表
const fetchDailyActions = async () => {
  try {
    loading.value = true
    const res = await get('/student/daily-actions/me/actions', {
      recordDate: getCurrentDate()
    })
    if (res.code === 0) {
      parseTaskList(res.data)
    }
  } catch (err) {
    console.error('拉取列表失败：', err)
  } finally {
    loading.value = false
  }
}

// 修改任务状态
const updateTaskStatus = async (task_id, status) => {
  if (submitting.value) return
  submitting.value = true
  try {
    // 严格按你接口传参
    const res = await patch('/student/daily-actions/me/task/status', {
      record_date: getCurrentDate(),
      task_id: Number(task_id),
      status: status
    })
    if (res.code === 0) {
      // 关键：修改完 强制重新拉一遍最新列表
      await fetchDailyActions()
      uni.showToast({ title: '状态已更新', icon: 'success' })
    }
  } catch (err) {
    uni.showToast({ title: '操作失败', icon: 'none' })
    console.error('修改状态报错：', err)
  } finally {
    submitting.value = false
  }
}

// 标记当前完成
const markCurrentTaskDone = async () => {
  if (!currentPlan.value || currentPlan.value.completed) return
  await updateTaskStatus(currentPlan.value.task_id, 'completed')
}

// 切换单个任务状态
const toggleTaskStatus = async (index) => {
  const task = todoList.value[index]
  const newStatus = task.completed ? 'pending' : 'completed'
  await updateTaskStatus(task.task_id, newStatus)
}

// 新增行动
const saveNewTask = async () => {
  if (!newTask.value.theme.trim()) {
    uni.showToast({ title: '请输入主题', icon: 'none' })
    return
  }
  submitting.value = true
  try {
    await post('/student/daily-actions/me/append', {
      recordDate: getCurrentDate(),
      tasks: [{ task_name: newTask.value.theme.trim(), detail: newTask.value.plan.trim() }]
    })
    await fetchDailyActions()
    closeModal()
    uni.showToast({ title: '添加成功', icon: 'success' })
  } catch (err) {
    console.error('新增失败：', err)
  } finally {
    submitting.value = false
  }
}

const generatePlan = () => uni.showToast({ title: '功能开发中', icon: 'none' })

const closeModal = () => {
  showAddModal.value = false
  newTask.value = { theme: '', plan: '' }
}

onMounted(() => {
  fetchDailyActions()
})

onPullDownRefresh(async () => {
  await fetchDailyActions()
  uni.stopPullDownRefresh()
})
</script>

<style scoped>
/* 你的样式完全不变 */
.loading {
  text-align: center;
  padding: 100rpx 0;
  font-size: 30rpx;
  color: #666;
}

.container {
  padding: 24rpx;
  background: linear-gradient(180deg, #e6f9f4 0%, #f8fffc 100%);
  min-height: 100vh;
}

.card {
  background: #ffffff;
  border-radius: 24rpx;
  padding: 32rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 6rpx 20rpx rgba(82, 196, 26, 0.08);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
}

.action-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.action-header .action-title {
  display: flex;
  align-items: center;
  margin-bottom: 12rpx;
}

.title-icon {
  width: 64rpx;
  height: 64rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #fff3cd 0%, #ffeaa7 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 34rpx;
  margin-right: 16rpx;
}

.title-text {
  font-size: 38rpx;
  font-weight: 700;
  color: #2d3436;
}

.action-desc {
  font-size: 28rpx;
  color: #636e72;
  margin: 12rpx 0;
  line-height: 1.5;
}

.progress-text {
  font-size: 32rpx;
  margin-top: 18rpx;
  font-weight: 500;
}

.complete {
  color: #27ae60;
  font-weight: 700;
}

.total {
  color: #3498db;
  font-weight: 700;
}

.circle-progress {
  width: 130rpx;
  height: 130rpx;
}

.progress-ring {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.progress-value {
  background: white;
  width: 96rpx;
  height: 96rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 30rpx;
  font-weight: 700;
  color: #27ae60;
}

.plan-card {
  padding-top: 70rpx;
}

.btn-mark {
  position: absolute;
  top: 24rpx;
  right: 24rpx;
  background: #ffffff;
  color: #52c41a;
  border: 2rpx solid #52c41a;
  border-radius: 40rpx;
  padding: 12rpx 28rpx;
  font-size: 26rpx;
}

.btn-mark-success {
  background: #52c41a;
  color: white;
}

.btn-mark:disabled {
  color: #95a5a6;
  border-color: #dfe6e9;
  background: #f8f9fa;
}

.plan-header {
  margin-bottom: 20rpx;
}

.plan-icon {
  width: 64rpx;
  height: 64rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #e6f7ff 0%, #bae7ff 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 34rpx;
  margin-right: 16rpx;
}

.plan-name {
  font-size: 34rpx;
  font-weight: 700;
  color: #2d3436;
  display: block;
  margin-bottom: 16rpx;
}

.plan-detail {
  font-size: 28rpx;
  color: #636e72;
  line-height: 1.7;
}

.todo-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24rpx;
}

.todo-icon {
  width: 64rpx;
  height: 64rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #e6f7ff 0%, #bae7ff 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 34rpx;
  margin-right: 16rpx;
}

.todo-count {
  font-size: 26rpx;
  color: #95a5a6;
}

.todo-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24rpx 0;
  border-bottom: 1rpx solid #f0f5f9;
}

.todo-check-icon {
  width: 52rpx;
  height: 52rpx;
  border-radius: 50%;
  border: 3rpx solid #636e72;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 20rpx;
  color: #636e72;
}

.todo-check-icon.checked {
  background: #d9f7be;
  border-color: #52c41a;
  color: #52c41a;
}

.todo-name {
  font-size: 32rpx;
  color: #2d3436;
  display: block;
}

.todo-detail {
  font-size: 26rpx;
  color: #636e72;
  display: block;
  margin-top: 6rpx;
}

.completed-text {
  color: #b2bec3 !important;
  text-decoration: line-through;
}

.todo-check-btn {
  width: 44rpx;
  height: 44rpx;
  border-radius: 50%;
  border: 3rpx solid #636e72;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #636e72;
}

.todo-check-btn.checked {
  background: #d9f7be;
  border-color: #52c41a;
  color: #52c41a;
}

.empty-todo {
  text-align: center;
  padding: 60rpx 0;
  color: #95a5a6;
  font-size: 28rpx;
}

.btn-group {
  display: flex;
  justify-content: space-between;
  margin-top: 48rpx;
  gap: 24rpx;
}

.btn-generate {
  flex: 1;
  background: #ffffff;
  color: #52c41a;
  border: 2rpx solid #52c41a;
  border-radius: 50rpx;
  padding: 24rpx;
  font-size: 30rpx;
}

.btn-add {
  flex: 1;
  background: #52c41a;
  color: #ffffff;
  border-radius: 50rpx;
  padding: 24rpx;
  font-size: 30rpx;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100vh;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: flex-end;
  z-index: 999;
}

.modal-content {
  background: #ffffff;
  width: 100%;
  border-radius: 32rpx 32rpx 0 0;
  padding: 48rpx 32rpx 60rpx;
}

.modal-title {
  font-size: 36rpx;
  font-weight: 700;
  text-align: center;
  margin-bottom: 36rpx;
}

.form-item {
  margin-bottom: 32rpx;
}

.label {
  font-size: 28rpx;
  margin-bottom: 12rpx;
}

.input-theme {
  width: 100%;
  height: 88rpx;
  border: 2rpx solid #e8f4f8;
  border-radius: 16rpx;
  padding: 0 24rpx;
  font-size: 28rpx;
}

.textarea-plan {
  width: 100%;
  height: 220rpx;
  border: 2rpx solid #e8f4f8;
  border-radius: 16rpx;
  padding: 24rpx;
  font-size: 28rpx;
}

.modal-btn-group {
  display: flex;
  justify-content: space-between;
  margin-top: 48rpx;
  gap: 24rpx;
}

.btn-cancel {
  flex: 1;
  background: #f5f5f5;
  color: #636e72;
  border-radius: 50rpx;
  padding: 24rpx;
  font-size: 30rpx;
}

.btn-save {
  flex: 1;
  background: #52c41a;
  color: #ffffff;
  border-radius: 50rpx;
  padding: 24rpx;
  font-size: 30rpx;
}
</style>