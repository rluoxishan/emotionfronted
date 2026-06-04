<template>
  <page-meta :page-style="pageOverlayLockStyle" />
  <view class="page-wrap">
    <AppNavBar title="行动" :show-back="false" variant="mint" />
    <view class="date-bar">
      <view class="date-bar-inner">
        <view class="date-arrow" @click="goPrevDay">
          <text class="date-arrow-icon">‹</text>
        </view>
        <view class="date-display" :class="{ 'date-display--open': showCalendarPanel }" @click="toggleCalendarPanel">
          <text class="date-calendar-icon">📅</text>
          <text class="date-text">{{ displayDate }}</text>
          <text class="date-expand-icon">{{ showCalendarPanel ? '▲' : '▼' }}</text>
        </view>
        <view class="date-arrow" @click="goNextDay">
          <text class="date-arrow-icon">›</text>
        </view>
      </view>
      <view class="action-calendar-panel" v-if="showCalendarPanel">
        <view class="action-calendar-head">
          <view class="action-cal-nav" @click="shiftCalendarMonth(-1)">
            <text class="action-cal-nav-icon">‹</text>
          </view>
          <text class="action-cal-month">{{ calendarMonthLabel }}</text>
          <view class="action-cal-nav" @click="shiftCalendarMonth(1)">
            <text class="action-cal-nav-icon">›</text>
          </view>
        </view>
        <view class="action-cal-week">
          <text v-for="w in WEEKDAY_LABELS" :key="w" class="action-cal-week-item">{{ w }}</text>
        </view>
        <view v-if="calendarLoading" class="action-cal-loading">
          <text>加载行动日期…</text>
        </view>
        <view v-else class="action-cal-grid" :style="actionCalendarGridStyle">
          <view
            v-for="(cell, idx) in actionCalendarCells"
            :key="'action-cal-' + idx"
            class="action-cal-cell"
            @click="onCalendarDayTap(cell)"
          >
            <view v-if="!cell.empty" class="action-cal-day" :class="getCalendarDayClass(cell)">
              <text class="action-cal-day-num">{{ cell.date }}</text>
              <text v-if="isCalendarToday(cell.fullDate)" class="action-cal-day-today-tag">今</text>
            </view>
          </view>
        </view>
        <view class="action-cal-legend">
          <view class="action-cal-legend-item">
            <view class="action-cal-dot action-cal-dot--today"></view>
            <text>今日</text>
          </view>
          <view class="action-cal-legend-item">
            <view class="action-cal-dot action-cal-dot--has"></view>
            <text>有行动</text>
          </view>
          <view class="action-cal-legend-item">
            <view class="action-cal-dot action-cal-dot--none"></view>
            <text>无行动</text>
          </view>
        </view>
      </view>
    </view>
    <view class="container">
    <!-- 加载状态 -->
    <view class="loading" v-if="loading">
      <text>加载中...</text>
    </view>

    <!-- 今日行动力卡片 -->
    <view class="card action-card" :class="{ 'action-card--past': isPastDay }" v-else>
      <view class="action-header">
        <view class="action-title">
          <view class="title-icon">✊</view>
          <text class="title-text">{{ dayLabel }}行动力</text>
        </view>
        <view class="action-desc">跟着情绪完成，每一个小行动</view>
        <view class="progress-text">
          {{ dayLabel }}已完成 <text class="complete">{{ completedCount }}</text> / 
          <text class="total">{{ totalCount }}</text> 个小行动
        </view>
      </view>
      <view class="circle-progress">
        <view class="progress-ring" :style="progressRingStyle">
          <view class="progress-value" :class="{ 'progress-value--past': isPastDay }">{{ progressPercent }}%</view>
        </view>
      </view>
    </view>

    <!-- 行动计划卡片（仅当日展示） -->
    <view class="card plan-card" v-if="currentPlan && !loading && !isPastDay">
      <view class="plan-header plan-header-row">
        <view class="plan-title">
          <view class="plan-icon">📅</view>
          <text class="plan-section-title">当前行动计划</text>
        </view>
        <button
          class="btn-mark"
          @click.stop="markCurrentTaskDone"
          :disabled="currentPlan.completed || submitting"
          :class="{'btn-mark-success': markSuccess}"
        >
          {{ currentPlan.completed ? '已完成' : '标记完成' }}
        </button>
      </view>
      <view class="plan-content plan-content-tap" @click="openEditModal(currentPlan)">
        <text class="plan-name">{{ currentPlan.theme }}</text>
        <view class="plan-detail">
          <text>{{ currentPlan.plan }}</text>
        </view>
      </view>
    </view>

    <!-- 我的待完成行动 -->
    <view class="card todo-card" :class="{ 'todo-card--past': isPastDay }" v-if="!loading">
      <view class="todo-header">
        <view class="todo-title-wrap">
          <view class="todo-icon">☑️</view>
          <text class="title-text">我的待完成行动</text>
        </view>
        <text class="todo-count">{{ todoList.length }} 个行动</text>
      </view>
      <view class="todo-list" v-if="todoList.length > 0">
        <view class="todo-item" v-for="(item, index) in todoList" :key="item.task_id || index">
          <view class="todo-main" @click="!isPastDay && openEditModal(item)">
            <image class="todo-type-icon" :src="getActionTypeIcon(item.task_type)" mode="aspectFit" />
            <view class="todo-text">
              <text class="todo-name" :class="{'completed-text': item.completed}">{{ item.theme }}</text>
              <view v-if="item.plan && !planNeedsInnerScroll(item.plan)" class="todo-plan-inline">
                <text class="todo-detail" :class="{'completed-text': item.completed}">{{ item.plan }}</text>
              </view>
              <scroll-view
                v-else-if="item.plan"
                scroll-y
                class="todo-plan-scroll"
                :show-scrollbar="true"
                :style="todoPlanScrollBoxStyle"
              >
                <text class="todo-detail" :class="{'completed-text': item.completed}">{{ item.plan }}</text>
              </scroll-view>
              <text v-if="item.start_time || item.end_time || item.task_type" class="todo-meta" :class="{'completed-text': item.completed}">
                {{ formatTaskMetaLine(item) }}
              </text>
            </view>
          </view>
          <view 
            class="todo-check-btn" 
            :class="{'checked': item.completed}" 
            @click.stop="!isPastDay && toggleTaskStatus(index)"
            :disabled="submitting || isPastDay"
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
    <view class="btn-group" v-if="!loading && !isPastDay">
      <button class="btn-generate" :disabled="aiPlanLoading" @click="generatePlan">
        <text class="btn-icon">✨</text>
        {{ aiPlanLoading ? '生成中…' : '生成行动计划' }}
      </button>
      <button class="btn-add" @click="openAddModal">
        <text class="btn-icon">✚</text>
        添加行动
      </button>
    </view>
    <button
      v-if="!loading && isToday"
      class="btn-copy-history"
      :disabled="copyCommitting"
      @click="openCopyModal"
    >
      <text class="btn-icon">📋</text>
      从历史复制
    </button>

    <!-- 添加行动弹窗 -->
    <view
      class="modal-overlay"
      v-if="taskModalVisible"
      @click="closeTaskModal"
      @touchmove.stop.prevent="blockPageScrollBehindOverlay"
    >
      <view
        class="modal-content"
        @click.stop
        @touchmove.stop.prevent="blockPageScrollBehindOverlay"
      >
        <view class="modal-title">{{ taskModalMode === 'add' ? '添加新行动' : '编辑行动' }}</view>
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
        <view class="form-item">
          <text class="label">开始时间</text>
          <view class="picker-trigger" @click="openPickerSheet('start')">
            <text class="picker-trigger-text">{{ startTimeLabel }}</text>
            <text class="picker-trigger-arrow">›</text>
          </view>
        </view>
        <view class="form-item">
          <text class="label">行动时长</text>
          <view class="picker-trigger" @click="openPickerSheet('duration')">
            <text class="picker-trigger-text">{{ durationLabel }}</text>
            <text class="picker-trigger-arrow">›</text>
          </view>
        </view>
        <view class="form-item">
          <text class="label">行动类型</text>
          <view class="picker-trigger" @click="openPickerSheet('type')">
            <text class="picker-trigger-text" :class="{ 'picker-placeholder': !newTask.task_type }">{{ typeLabel }}</text>
            <text class="picker-trigger-arrow">›</text>
          </view>
        </view>
        <view class="modal-extra-actions" v-if="taskModalMode === 'edit'">
          <button
            class="btn-modal-extra btn-modal-done"
            :disabled="submitting || editTargetCompleted"
            @click="markEditTargetCompleted"
          >
            标记为已完成
          </button>
          <button class="btn-modal-extra btn-modal-delete" :disabled="submitting" @click="confirmDeleteEditTask">
            删除该计划
          </button>
        </view>
        <view class="modal-btn-group">
          <button class="btn-cancel" @click="closeTaskModal">取消</button>
          <button class="btn-save" @click="submitTaskModal" :disabled="submitting">
            {{ submitting ? '保存中...' : '保存' }}
          </button>
        </view>
      </view>
    </view>

    <!-- AI 生成行动建议：多选后应用 -->
    <view
      class="modal-overlay"
      v-if="showAiPlanModal"
      @click="closeAiPlanModal"
      @touchmove.stop.prevent="blockPageScrollBehindOverlay"
    >
      <view
        class="modal-content ai-plan-modal"
        @click.stop
        @touchmove.stop.prevent="blockPageScrollBehindOverlay"
      >
        <view class="modal-title">AI 行动建议</view>
        <view class="ai-plan-tip">请勾选要加入今日行动的建议（最多 {{ MAX_AI_PLAN_SELECT }} 条），再点击「应用计划」</view>
        <view class="ai-plan-loading" v-if="aiPlanLoading && !aiProposals.length">
          <text>正在生成建议…</text>
        </view>
        <scroll-view v-if="aiProposals.length" scroll-y class="ai-plan-scroll">
          <view
            class="ai-plan-item"
            v-for="p in aiProposals"
            :key="'ai-' + p.index"
            @click="toggleAiProposal(p.index)"
          >
            <view class="ai-plan-check" :class="{ checked: isAiProposalSelected(p.index) }">
              <text v-if="isAiProposalSelected(p.index)">✓</text>
            </view>
            <view class="ai-plan-text">
              <text class="ai-plan-name">{{ p.taskName }}</text>
              <text class="ai-plan-detail">{{ p.detail }}</text>
            </view>
          </view>
        </scroll-view>
        <view class="ai-plan-empty" v-else-if="!aiPlanLoading">
          <text>暂无建议，可关闭后重试</text>
        </view>
        <view class="ai-plan-actions">
          <button class="btn-cancel" @click="closeAiPlanModal">取消</button>
          <button
            class="btn-save"
            :disabled="aiSelectedCount === 0 || aiPlanCommitting"
            @click="applyAiPlans"
          >
            {{ aiPlanCommitting ? '提交中…' : '应用计划' }}
          </button>
        </view>
      </view>
    </view>

    <!-- 从历史复制行动 -->
    <view
      class="modal-overlay"
      v-if="showCopyModal"
      @click="closeCopyModal"
      @touchmove.stop.prevent="blockPageScrollBehindOverlay"
    >
      <view
        class="modal-content ai-plan-modal copy-modal"
        @click.stop
        @touchmove.stop.prevent="blockPageScrollBehindOverlay"
      >
        <view class="modal-title">{{ copyModalStep === 'history' ? '选择历史日期' : '选择要复制的行动' }}</view>
        <view class="ai-plan-tip" v-if="copyModalStep === 'history'">
          从以往行动记录中勾选任务，复制到今日计划（状态将重置为待完成）
        </view>
        <view class="ai-plan-tip" v-else>
          来源：{{ formatRecordDateLabel(copySourceRecordDate) }}，已选 {{ copySelectedCount }} 条
        </view>

        <view class="ai-plan-loading" v-if="copyHistoryLoading && copyModalStep === 'history'">
          <text>加载历史记录…</text>
        </view>
        <scroll-view
          v-else-if="copyModalStep === 'history' && copyHistoryRecords.length"
          scroll-y
          class="ai-plan-scroll"
        >
          <view
            class="copy-history-item"
            v-for="rec in copyHistoryRecords"
            :key="rec.id"
            @click="selectCopyHistoryRecord(rec)"
          >
            <view class="copy-history-main">
              <text class="copy-history-date">{{ formatRecordDateLabel(rec.recordDate ?? rec.record_date) }}</text>
              <text class="copy-history-meta">
                {{ rec.totalTasks ?? rec.total_tasks ?? 0 }} 个行动 · 完成 {{ rec.completedTasks ?? rec.completed_tasks ?? 0 }} 个
              </text>
            </view>
            <text class="copy-history-arrow">›</text>
          </view>
        </scroll-view>
        <view class="ai-plan-empty" v-else-if="copyModalStep === 'history' && !copyHistoryLoading">
          <text>暂无可复制的历史行动</text>
        </view>

        <view class="ai-plan-loading" v-if="copyTasksLoading && copyModalStep === 'tasks'">
          <text>加载行动列表…</text>
        </view>
        <scroll-view
          v-else-if="copyModalStep === 'tasks' && copySourceTasks.length"
          scroll-y
          class="ai-plan-scroll"
        >
          <view
            class="ai-plan-item"
            v-for="task in copySourceTasks"
            :key="task.task_id"
            @click="toggleCopyTask(task.task_id)"
          >
            <view class="ai-plan-check" :class="{ checked: isCopyTaskSelected(task.task_id) }">
              <text v-if="isCopyTaskSelected(task.task_id)">✓</text>
            </view>
            <view class="ai-plan-text">
              <text class="ai-plan-name">{{ task.theme }}</text>
              <text v-if="task.plan" class="ai-plan-detail">{{ task.plan }}</text>
              <text v-if="task.start_time || task.end_time || task.task_type" class="copy-task-meta">
                {{ formatTaskMetaLine(task) }}
              </text>
            </view>
          </view>
        </scroll-view>
        <view class="ai-plan-empty" v-else-if="copyModalStep === 'tasks' && !copyTasksLoading">
          <text>该日暂无有效行动</text>
        </view>

        <view class="ai-plan-actions">
          <button class="btn-cancel" @click="copyModalStep === 'tasks' ? backToCopyHistory() : closeCopyModal()">
            {{ copyModalStep === 'tasks' ? '上一步' : '取消' }}
          </button>
          <button
            v-if="copyModalStep === 'tasks'"
            class="btn-save"
            :disabled="copySelectedCount === 0 || copyCommitting"
            @click="submitCopyActions"
          >
            {{ copyCommitting ? '复制中…' : '复制到今日' }}
          </button>
        </view>
      </view>
    </view>
  </view>

  <!-- 轮盘须放在与主内容并列层，避免被卡片 overflow 等影响；高度用 px 便于小程序原生滑动 -->
  <view
    v-if="pickerSheet.visible"
    class="picker-sheet-mask"
  >
    <view
      class="picker-mask-fill"
      @click="closePickerSheet"
      @touchmove.stop.prevent="blockPageScrollBehindOverlay"
    ></view>
    <view class="picker-sheet" @click.stop>
      <view class="picker-sheet-bar">
        <view class="picker-sheet-btn" @click.stop="closePickerSheet">取消</view>
        <view class="picker-sheet-title">{{ pickerSheetTitle }}</view>
        <view class="picker-sheet-btn primary" @click.stop="confirmPickerSheet">确定</view>
      </view>
      <picker-view
        v-if="pickerSheet.mode === 'start'"
        class="picker-view-box"
        :value="tempStartVal"
        @change="onTempStartChange"
        :indicator-style="pickerIndicatorStyle"
      >
        <picker-view-column>
          <view v-for="h in startHourRange" :key="'sh' + h" class="picker-item">{{ pad2(h) }} 时</view>
        </picker-view-column>
        <picker-view-column>
          <view v-for="mi in startMinuteOptions" :key="'sm' + mi" class="picker-item">{{ pad2(mi) }} 分</view>
        </picker-view-column>
      </picker-view>
      <picker-view
        v-if="pickerSheet.mode === 'duration'"
        class="picker-view-box"
        :key="'dur-' + maxDurMinutes"
        :value="tempDurVal"
        @change="onTempDurChange"
        :indicator-style="pickerIndicatorStyle"
      >
        <picker-view-column>
          <view v-for="h in durHourRange" :key="'dh' + h" class="picker-item">{{ h }} 小时</view>
        </picker-view-column>
        <picker-view-column>
          <view v-for="(m, i) in tempDurMinuteOpts" :key="'dm' + i" class="picker-item">{{ m }} 分</view>
        </picker-view-column>
      </picker-view>
      <picker-view
        v-if="pickerSheet.mode === 'type'"
        class="picker-view-box"
        :value="tempTypeVal"
        @change="onTempTypeChange"
        :indicator-style="pickerIndicatorStyle"
      >
        <picker-view-column>
          <view v-for="(label, i) in typePickerLabels" :key="'tp' + i" class="picker-item">{{ label }}</view>
        </picker-view-column>
      </picker-view>
    </view>
  </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { onPullDownRefresh, onLoad } from '@dcloudio/uni-app'
import AppNavBar from '@/components/AppNavBar.vue'
import { get, post, patch, LLM_REQUEST_TIMEOUT_MS } from '../../utils/api.js'

/** 与 Swagger 一致：PATCH 修改单条行动内容；完整路径须含 /student */
const URL_TASK_UPDATE = '/student/daily-actions/me/task/content'

/** 当天最后一分钟（含）23:59，与开始+时长约束一致 */
const DAY_END_MIN = 23 * 60 + 59
/** 开始时间「分」列：0–59，与接口时间一致回显 */
const START_MINUTE_OPTIONS = Array.from({ length: 60 }, (_, i) => i)

/** 小程序 picker-view 行高/指示器用 px，与条目高度一致才易滑动 */
const pickerIndicatorStyle = 'height: 44px;'

/** 遮罩拦截 touchmove，避免穿透到底层页面滚动 */
const blockPageScrollBehindOverlay = () => {}

const TASK_TYPE_LABELS = ['无', '健身训练型', '竞技运动型', '日常活动型', '康复拉伸型', '身心放松型', '睡眠调理型', '其他类型']
const TASK_TYPE_VALUES = ['', '健身训练型', '竞技运动型', '日常活动型', '康复拉伸型', '身心放松型', '睡眠调理型', '其他类型']

/** 行动类型 → 图标路径映射 */
const ACTION_TYPE_ICON_MAP = {
  '健身训练型': '/static/action/fitness.png',
  '竞技运动型': '/static/action/sports.png',
  '日常活动型': '/static/action/daily.png',
  '康复拉伸型': '/static/action/rehab.png',
  '身心放松型': '/static/action/relax.png',
  '睡眠调理型': '/static/action/sleep.png',
  '其他类型': '/static/action/other.png',
}
const DEFAULT_ACTION_ICON = '/static/action/other.png'

const getActionTypeIcon = (type) => {
  if (!type) return DEFAULT_ACTION_ICON
  return ACTION_TYPE_ICON_MAP[type] || DEFAULT_ACTION_ICON
}

const loading = ref(true)
const submitting = ref(false)
const todoList = ref([])
const completedCount = ref(0)
const totalCount = ref(0)
const markSuccess = ref(false)
/** 添加 / 编辑 共用一个浮窗 */
const taskModalVisible = ref(false)
const taskModalMode = ref('add')
const editingTaskId = ref(null)
const newTask = ref({ theme: '', plan: '', task_type: '' })

/** 开始时间：[小时 0–23, 分钟 0–59] */
const startIdx = ref([9, 30])
/** 行动时长（分钟）；新增默认 ≥5，编辑回显允许与接口一致的更短时长 */
const durTotal = ref(30)

const pickerSheet = ref({ visible: false, mode: 'start' })

/** 与 emotion.deepseek.max-advice-tasks 默认一致，勾选/提交勿超此数 */
const MAX_AI_PLAN_SELECT = 5
const showAiPlanModal = ref(false)
const aiProposals = ref([])
const selectedByIndex = ref({})
const aiPlanLoading = ref(false)
const aiPlanCommitting = ref(false)
/** 与情绪识别锚点一致时可由路由 ?judgeId= 传入 */
const actionPlanJudgeId = ref(null)

const pageOverlayLockStyle = computed(() => {
  if (taskModalVisible.value || pickerSheet.value.visible || showAiPlanModal.value || showCopyModal.value) {
    return 'overflow:hidden;'
  }
  return ''
})

const tempStartVal = ref([0, 0])
const tempDurVal = ref([0, 0])
const tempTypeVal = ref([0])

/** 类型轮盘：若当前 task_type 不在预设列表，插入一项以便回显 */
const typePickerLabels = computed(() => {
  const v = newTask.value.task_type
  if (!v || TASK_TYPE_VALUES.includes(v)) return TASK_TYPE_LABELS
  return ['无', v, ...TASK_TYPE_LABELS.slice(1)]
})

const typePickerValues = computed(() => {
  const v = newTask.value.task_type
  if (!v || TASK_TYPE_VALUES.includes(v)) return TASK_TYPE_VALUES
  return ['', v, ...TASK_TYPE_VALUES.slice(1)]
})

const startHourRange = computed(() => Array.from({ length: 24 }, (_, i) => i))
const startMinuteOptions = computed(() => START_MINUTE_OPTIONS)

const pad2 = (n) => String(n).padStart(2, '0')

/**
 * 从接口时间串取出「时:分:秒…」时钟段，支持：
 * - 2026-05-14 14:00:00
 * - 2026-05-14T14:00:00 / 2026-05-14T14:00:00Z
 * - 14:00:00 / 14:00
 */
const extractClockPart = (raw) => {
  if (raw == null || raw === '') return ''
  let s = typeof raw === 'string' ? raw.trim() : String(raw).trim()
  if (!s) return ''
  if (s.includes('T')) {
    s = (s.split('T')[1] || s).replace(/[Zz]$/, '').replace(/[+\-]\d{2}:?\d{2}$/, '').trim()
  } else {
    const m = /^\d{4}-\d{2}-\d{2}\s+(.+)$/.exec(s)
    if (m) s = m[1].trim()
  }
  return s.replace(/\.\d+/, '').trim()
}

/** 展示用 HH:mm */
const displayHm = (raw) => {
  const t = extractClockPart(raw)
  if (!t) return ''
  return t.length >= 5 ? t.slice(0, 5) : t
}

const formatTaskMetaLine = (item) => {
  const parts = []
  if (item.task_type) parts.push(item.task_type)
  if (item.start_time && item.end_time) {
    parts.push(`${displayHm(item.start_time)}–${displayHm(item.end_time)}`)
  } else if (item.start_time) {
    parts.push(displayHm(item.start_time))
  }
  return parts.join(' · ')
}

/** 列表项「计划」正文：按估算行数决定短文案自适应 / 长文案封顶内滚动（与 .todo-plan-scroll 高度一致） */
const TODO_PLAN_CHARS_PER_LINE_EST = 17
const TODO_PLAN_MAX_LINES_BEFORE_SCROLL = 4
const TODO_PLAN_SCROLL_MAX_RPX = 168

const estimateTodoPlanLines = (plan) => {
  if (plan == null || String(plan).trim() === '') return 0
  const rawLines = String(plan).split(/\r?\n/)
  let n = 0
  for (const line of rawLines) {
    n += line.length === 0 ? 1 : Math.ceil(line.length / TODO_PLAN_CHARS_PER_LINE_EST)
  }
  return Math.max(1, n)
}

/** 超过约 TODO_PLAN_MAX_LINES_BEFORE_SCROLL 行则用 scroll-view 封顶滚动 */
const planNeedsInnerScroll = (plan) => estimateTodoPlanLines(plan) > TODO_PLAN_MAX_LINES_BEFORE_SCROLL

/** scroll-view 须显式高度（rpx） */
const todoPlanScrollBoxStyle = { height: `${TODO_PLAN_SCROLL_MAX_RPX}rpx` }

/** 将接口时间解析为当天从 0 点起的分钟数；无法解析时返回 null */
const parseHHmmToMinutes = (raw) => {
  const t = extractClockPart(raw)
  if (!t) return null
  const segs = t.split(':')
  if (segs.length < 2) return null
  const hh = parseInt(segs[0], 10)
  const mm = parseInt(segs[1], 10)
  if (Number.isNaN(hh) || Number.isNaN(mm)) return null
  const total = hh * 60 + mm
  return Math.min(DAY_END_MIN, Math.max(0, total))
}

/** 当天 0 点起的总分钟 -> [时, 分] 与接口一致 */
const totalMinutesToStartTuple = (totalM) => {
  const t = Math.min(DAY_END_MIN, Math.max(0, totalM))
  return [Math.floor(t / 60), t % 60]
}

// ===== 日期切换 =====
const selectedDate = ref(getTodayStr())

function getTodayStr() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const displayDate = computed(() => {
  const d = selectedDate.value
  const today = getTodayStr()
  if (d === today) return `今天 ${d}`
  const parts = d.split('-')
  return `${parts[0]}年${parseInt(parts[1])}月${parseInt(parts[2])}日`
})

const dayLabel = computed(() => {
  const d = selectedDate.value
  const today = getTodayStr()
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  const ys = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const ts = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`
  if (d === today) return '今日'
  if (d === yesterday) return '昨日'
  if (d === tomorrow) return '明日'
  return ''
})

const isPastDay = computed(() => {
  return selectedDate.value < getTodayStr()
})

const isToday = computed(() => selectedDate.value === getTodayStr())

const todayDateStr = computed(() => getTodayStr())

const isCalendarToday = (fullDate) => {
  if (!fullDate) return false
  return String(fullDate) === todayDateStr.value
}

const WEEKDAY_LABELS = ['日', '一', '二', '三', '四', '五', '六']
const showCalendarPanel = ref(false)
const calendarLoading = ref(false)
const calendarViewYear = ref(new Date().getFullYear())
const calendarViewMonth = ref(new Date().getMonth())
const actionDatesSet = ref(new Set())

const calendarMonthLabel = computed(() => `${calendarViewYear.value}年${calendarViewMonth.value + 1}月`)

const buildActionCalendarCells = (year, month) => {
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const firstDayOfWeek = new Date(year, month, 1).getDay()
  const cells = []
  for (let i = 0; i < firstDayOfWeek; i++) cells.push({ empty: true })
  for (let d = 1; d <= daysInMonth; d++) {
    const m = String(month + 1).padStart(2, '0')
    const day = String(d).padStart(2, '0')
    cells.push({ empty: false, date: d, fullDate: `${year}-${m}-${day}` })
  }
  return cells
}

const actionCalendarCells = computed(() =>
  buildActionCalendarCells(calendarViewYear.value, calendarViewMonth.value)
)

const actionCalendarRowCount = computed(() => {
  const n = actionCalendarCells.value.length
  return n ? Math.ceil(n / 7) : 6
})

const actionCalendarGridStyle = computed(() => ({
  gridTemplateRows: `repeat(${actionCalendarRowCount.value}, minmax(72rpx, auto))`
}))

const syncActionDateForSelected = () => {
  const d = selectedDate.value
  const next = new Set(actionDatesSet.value)
  if (totalCount.value > 0) next.add(d)
  else next.delete(d)
  actionDatesSet.value = next
}

const fetchActionDatesSet = async () => {
  calendarLoading.value = true
  try {
    const next = new Set()
    let current = 1
    const size = 100
    let hasMore = true
    while (hasMore && current <= 5) {
      const res = await get('/student/daily-actions/me/history', { current, size })
      if (res.code !== 0) break
      const records = unwrapHistoryRecords(res.data)
      records.forEach((rec) => {
        const date = rec.recordDate ?? rec.record_date
        const total = Number(rec.totalTasks ?? rec.total_tasks ?? 0)
        if (date && total > 0) next.add(String(date))
      })
      hasMore = records.length >= size
      current += 1
    }
    if (totalCount.value > 0) next.add(selectedDate.value)
    actionDatesSet.value = next
  } catch (err) {
    console.error('加载行动日期失败：', err)
  } finally {
    calendarLoading.value = false
  }
}

const toggleCalendarPanel = async () => {
  showCalendarPanel.value = !showCalendarPanel.value
  if (showCalendarPanel.value) {
    const parts = selectedDate.value.split('-')
    calendarViewYear.value = Number(parts[0])
    calendarViewMonth.value = Number(parts[1]) - 1
    await fetchActionDatesSet()
  }
}

const shiftCalendarMonth = (delta) => {
  let y = calendarViewYear.value
  let m = calendarViewMonth.value + delta
  if (m < 0) {
    m = 11
    y -= 1
  } else if (m > 11) {
    m = 0
    y += 1
  }
  calendarViewYear.value = y
  calendarViewMonth.value = m
}

const onCalendarDayTap = (cell) => {
  if (!cell || cell.empty || !cell.fullDate) return
  selectedDate.value = cell.fullDate
  showCalendarPanel.value = false
  fetchDailyActions()
}

const getCalendarDayClass = (cell) => {
  if (!cell || cell.empty) return ''
  const today = todayDateStr.value
  const classes = []
  const hasAction = actionDatesSet.value.has(cell.fullDate)
  classes.push(hasAction ? 'action-cal-day--has' : 'action-cal-day--none')
  if (cell.fullDate === selectedDate.value) classes.push('action-cal-day--selected')
  if (cell.fullDate === today) classes.push('action-cal-day--today')
  return classes.join(' ')
}

const formatRecordDateLabel = (dateStr) => {
  if (!dateStr) return ''
  const today = getTodayStr()
  if (dateStr === today) return `今天 ${dateStr}`
  const parts = String(dateStr).split('-')
  if (parts.length !== 3) return dateStr
  return `${parts[0]}年${parseInt(parts[1], 10)}月${parseInt(parts[2], 10)}日`
}

const goPrevDay = () => {
  showCalendarPanel.value = false
  const d = new Date(selectedDate.value)
  d.setDate(d.getDate() - 1)
  selectedDate.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  fetchDailyActions()
}

const goNextDay = () => {
  showCalendarPanel.value = false
  const d = new Date(selectedDate.value)
  d.setDate(d.getDate() + 1)
  selectedDate.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  fetchDailyActions()
}

/** 与接口示例一致：yyyy-MM-dd HH:mm:ss（与 record_date 同一天） */
const formatDateTimeForApi = (totalMin) => {
  const d = selectedDate.value
  const h = Math.floor(totalMin / 60) % 24
  const mi = totalMin % 60
  return `${d} ${pad2(h)}:${pad2(mi)}:00`
}

const startMinutesFromIdx = ([hi, mi]) => hi * 60 + mi

const maxDurFromStartIdx = (idx) => Math.max(0, DAY_END_MIN - startMinutesFromIdx(idx))

const maxDurMinutes = computed(() => maxDurFromStartIdx(startIdx.value))

const minTaskDuration = () => (taskModalMode.value === 'edit' ? 1 : 5)

const durHourRange = computed(() => {
  const max = maxDurMinutes.value
  const mh = Math.floor(max / 60)
  return Array.from({ length: mh + 1 }, (_, i) => i)
})

const minuteOptsForDurHourSlot = (hourSlotIndex) => {
  const hours = durHourRange.value
  const dh = hours[hourSlotIndex] ?? 0
  const max = maxDurMinutes.value
  const minDur = minTaskDuration()
  return Array.from({ length: 60 }, (_, m) => m).filter((m) => {
    const t = dh * 60 + m
    return t >= minDur && t <= max
  })
}

const tempDurMinuteOpts = computed(() => minuteOptsForDurHourSlot(tempDurVal.value[0] ?? 0))

const pickerSheetTitle = computed(() => {
  const m = pickerSheet.value.mode
  if (m === 'start') return '开始时间'
  if (m === 'duration') return '行动时长'
  if (m === 'type') return '行动类型'
  return ''
})

const startTimeLabel = computed(() => {
  const [hi, mi] = startIdx.value
  return `${pad2(hi)}:${pad2(mi)}`
})

const durationLabel = computed(() => {
  const max = maxDurMinutes.value
  const minD = minTaskDuration()
  if (max < minD) return minD === 1 ? '当日可安排时长不足' : '当日剩余不足 5 分钟'
  const d = durTotal.value
  if (d <= 0) return '请选择时长'
  const h = Math.floor(d / 60)
  const m = d % 60
  if (h > 0 && m > 0) return `${h} 小时 ${m} 分钟`
  if (h > 0) return `${h} 小时`
  return `${m} 分钟`
})

const typeLabel = computed(() => {
  const t = newTask.value.task_type
  return t || '无'
})

const progressPercent = computed(() => {
  if (totalCount.value === 0) return 0
  return Math.min(Math.round((completedCount.value / totalCount.value) * 100), 100)
})

const progressRingStyle = computed(() => {
  const percent = progressPercent.value
  if (isPastDay.value) {
    return {
      background: `conic-gradient(#b2bec3 0% ${percent}%, #cfd4d8 ${percent}% ${Math.min(percent + 2, 100)}%, #eceff1 ${Math.min(percent + 2, 100)}% 100%)`
    }
  }
  return {
    background: `conic-gradient(#52c41a 0% ${percent}%, #87e8de ${percent}% ${Math.min(percent + 2, 100)}%, #e6f9f4 ${Math.min(percent + 2, 100)}% 100%)`
  }
})

const currentPlan = computed(() => todoList.value.find((item) => !item.completed) || null)


const editTargetCompleted = computed(() => {
  if (taskModalMode.value !== 'edit' || editingTaskId.value == null) return false
  const t = todoList.value.find((x) => Number(x.task_id) === Number(editingTaskId.value))
  return !!(t && t.completed)
})

const defaultStartIndices = () => {
  const d = new Date()
  const t = Math.min(DAY_END_MIN, d.getHours() * 60 + d.getMinutes())
  return [Math.floor(t / 60), t % 60]
}

const clampDurToDay = () => {
  const max = maxDurMinutes.value
  const minD = minTaskDuration()
  if (durTotal.value > max) durTotal.value = max
  if (max >= minD && durTotal.value < minD) durTotal.value = minD
  if (max < minD) durTotal.value = max
}

const initTempDurationFromCommitted = () => {
  const max = maxDurMinutes.value
  const minD = minTaskDuration()
  let dm = durTotal.value
  if (dm > max) dm = max
  if (max >= minD && dm < minD) dm = minD
  const hours = durHourRange.value
  if (!hours.length) {
    tempDurVal.value = [0, 0]
    return
  }
  const maxH = hours[hours.length - 1]
  let h = Math.min(Math.floor(dm / 60), maxH)
  let rem = dm - h * 60
  const opts = minuteOptsForDurHourSlot(hours.indexOf(h))
  if (!opts.length) {
    tempDurVal.value = [0, 0]
    return
  }
  let bestJ = 0
  let bestDiff = 999
  opts.forEach((mv, j) => {
    const diff = Math.abs(mv - rem)
    if (diff < bestDiff) {
      bestDiff = diff
      bestJ = j
    }
  })
  const hourIdx = hours.indexOf(h)
  tempDurVal.value = [hourIdx >= 0 ? hourIdx : 0, bestJ]
}

const openAddModal = () => {
  taskModalMode.value = 'add'
  editingTaskId.value = null
  startIdx.value = defaultStartIndices()
  durTotal.value = 30
  clampDurToDay()
  newTask.value = { theme: '', plan: '', task_type: '' }
  taskModalVisible.value = true
}

const openEditModal = (item) => {
  if (!item || submitting.value) return
  const tid = Number(item.task_id)
  if (!Number.isFinite(tid) || tid <= 0) {
    uni.showToast({ title: '任务缺少有效 id，无法编辑', icon: 'none' })
    return
  }
  editingTaskId.value = tid
  taskModalMode.value = 'edit'
  newTask.value = {
    theme: item.theme || '',
    plan: item.plan || '',
    task_type: item.task_type != null && item.task_type !== '' ? String(item.task_type) : ''
  }
  const sm = parseHHmmToMinutes(item.start_time)
  if (sm != null) {
    startIdx.value = totalMinutesToStartTuple(sm)
    const em = parseHHmmToMinutes(item.end_time)
    if (em != null && em >= sm) {
      durTotal.value = Math.max(minTaskDuration(), em - sm)
    } else {
      durTotal.value = 30
    }
  } else {
    startIdx.value = defaultStartIndices()
    durTotal.value = 30
  }
  clampDurToDay()
  taskModalVisible.value = true
}

const openPickerSheet = (mode) => {
  pickerSheet.value = { visible: true, mode }
  if (mode === 'start') {
    tempStartVal.value = [...startIdx.value]
  } else if (mode === 'duration') {
    initTempDurationFromCommitted()
  } else if (mode === 'type') {
    const vals = typePickerValues.value
    const v = newTask.value.task_type
    let i = vals.indexOf(v)
    if (i < 0) i = 0
    tempTypeVal.value = [i]
  }
}

const closePickerSheet = () => {
  pickerSheet.value = { ...pickerSheet.value, visible: false }
}

const onTempStartChange = (e) => {
  tempStartVal.value = e.detail.value
}

const onTempDurChange = (e) => {
  const [ch, cm] = e.detail.value
  const opts = minuteOptsForDurHourSlot(ch)
  const cm2 = opts.length ? Math.min(cm, opts.length - 1) : 0
  tempDurVal.value = [ch, cm2]
}

const onTempTypeChange = (e) => {
  tempTypeVal.value = e.detail.value
}

const confirmPickerSheet = () => {
  const mode = pickerSheet.value.mode
  if (mode === 'start') {
    startIdx.value = [...tempStartVal.value]
    clampDurToDay()
  } else if (mode === 'duration') {
    const hours = durHourRange.value
    const hi = tempDurVal.value[0]
    const mi = tempDurVal.value[1]
    const dh = hours[hi] ?? 0
    const opts = minuteOptsForDurHourSlot(hi)
    const m = opts[mi] ?? 0
    durTotal.value = dh * 60 + m
  } else if (mode === 'type') {
    const ti = tempTypeVal.value[0] ?? 0
    const vals = typePickerValues.value
    newTask.value.task_type = vals[ti] ?? ''
  }
  closePickerSheet()
}

const unwrapTaskList = (data) => {
  if (Array.isArray(data)) return data
  if (!data || typeof data !== 'object') return []
  if (Array.isArray(data.tasks)) return data.tasks
  if (Array.isArray(data.list)) return data.list
  if (Array.isArray(data.records)) return data.records
  if (Array.isArray(data.data)) return data.data
  return []
}

const normalizeTaskRow = (raw) => {
  const task_id = Number(raw.task_id ?? raw.taskId ?? raw.id)
  const task_name = raw.task_name ?? raw.taskName ?? ''
  const detail = raw.detail ?? raw.description ?? ''
  const task_type = raw.task_type ?? raw.taskType ?? raw.type ?? ''
  let start_time = raw.start_time ?? raw.startTime ?? raw.begin_time ?? raw.beginTime ?? ''
  let end_time = raw.end_time ?? raw.endTime ?? ''
  if (start_time != null && typeof start_time !== 'string') start_time = String(start_time)
  if (end_time != null && typeof end_time !== 'string') end_time = String(end_time)
  const status = raw.status ?? raw.taskStatus ?? 'pending'
  return {
    task_id,
    theme: task_name,
    plan: detail,
    task_type: task_type != null && task_type !== '' ? String(task_type) : '',
    start_time: start_time || '',
    end_time: end_time || '',
    completed: status === 'completed',
    status
  }
}

const parseTaskList = (data) => {
  const rows = unwrapTaskList(data)
  todoList.value = rows
    .filter((item) => String(item.status ?? item.taskStatus ?? '').toLowerCase() !== 'deleted')
    .map(normalizeTaskRow)
    .filter((row) => Number.isFinite(row.task_id) && row.task_id > 0)
  totalCount.value = todoList.value.length
  completedCount.value = todoList.value.filter((x) => x.completed).length
  syncActionDateForSelected()
}

const fetchDailyActions = async () => {
  try {
    loading.value = true
    const res = await get('/student/daily-actions/me/actions', {
      recordDate: selectedDate.value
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

const updateTaskStatus = async (task_id, status) => {
  if (submitting.value) return
  submitting.value = true
  try {
    const res = await patch('/student/daily-actions/me/task/status', {
      record_date: selectedDate.value,
      task_id: Number(task_id),
      status: status
    })
    if (res.code === 0) {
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

const markCurrentTaskDone = async () => {
  if (!currentPlan.value || currentPlan.value.completed) return
  await updateTaskStatus(currentPlan.value.task_id, 'completed')
}

const toggleTaskStatus = async (index) => {
  const task = todoList.value[index]
  const newStatus = task.completed ? 'pending' : 'completed'
  await updateTaskStatus(task.task_id, newStatus)
}

const buildValidatedTaskPayload = () => {
  if (!newTask.value.theme.trim()) {
    uni.showToast({ title: '请输入主题', icon: 'none' })
    return null
  }
  const sm = startMinutesFromIdx(startIdx.value)
  const max = maxDurFromStartIdx(startIdx.value)
  const minD = minTaskDuration()
  if (max < minD) {
    uni.showToast({
      title: minD === 1 ? '开始时间过晚，当天已无可安排时长' : '开始时间过晚，当天已无法安排至少 5 分钟',
      icon: 'none'
    })
    return null
  }
  if (durTotal.value < minD) {
    uni.showToast({ title: minD === 1 ? '时长至少 1 分钟' : '行动时长至少 5 分钟', icon: 'none' })
    return null
  }
  if (durTotal.value > max) {
    uni.showToast({ title: '结束时间不能超出当天', icon: 'none' })
    return null
  }
  const em = sm + durTotal.value
  if (em > DAY_END_MIN) {
    uni.showToast({ title: '结束时间不能超出当天', icon: 'none' })
    return null
  }
  const task = {
    task_name: newTask.value.theme.trim(),
    detail: newTask.value.plan.trim(),
    start_time: formatDateTimeForApi(sm),
    end_time: formatDateTimeForApi(em)
  }
  if (newTask.value.task_type) {
    task.task_type = newTask.value.task_type
  }
  return task
}

const submitTaskModal = async () => {
  const task = buildValidatedTaskPayload()
  if (!task) return
  submitting.value = true
  try {
    if (taskModalMode.value === 'add') {
      const res = await post('/student/daily-actions/me/append', {
        record_date: selectedDate.value,
        tasks: [task]
      })
      if (res.code === 0) {
        await fetchDailyActions()
        closeTaskModal()
        uni.showToast({ title: '添加成功', icon: 'success' })
      } else {
        uni.showToast({ title: res.msg || '添加失败', icon: 'none' })
      }
    } else {
      const tid = Number(editingTaskId.value)
      if (!Number.isFinite(tid) || tid <= 0) {
        uni.showToast({ title: '无效的任务 id', icon: 'none' })
        submitting.value = false
        return
      }
      const body = {
        record_date: selectedDate.value,
        task_id: tid,
        task_name: task.task_name,
        detail: task.detail,
        start_time: task.start_time,
        end_time: task.end_time,
        task_type: newTask.value.task_type || ''
      }
      const res = await patch(URL_TASK_UPDATE, body)
      if (res.code === 0) {
        await fetchDailyActions()
        closeTaskModal()
        uni.showToast({ title: '已保存', icon: 'success' })
      } else {
        uni.showToast({ title: res.msg || '保存失败', icon: 'none' })
      }
    }
  } catch (err) {
    console.error('保存行动失败：', err)
    uni.showToast({ title: '请求失败', icon: 'none' })
  } finally {
    submitting.value = false
  }
}

const markEditTargetCompleted = async () => {
  if (!editingTaskId.value || submitting.value) return
  if (editTargetCompleted.value) {
    uni.showToast({ title: '该任务已完成', icon: 'none' })
    return
  }
  await updateTaskStatus(editingTaskId.value, 'completed')
  closeTaskModal()
}

const confirmDeleteEditTask = () => {
  if (!editingTaskId.value || submitting.value) return
  uni.showModal({
    title: '删除计划',
    content: '确定删除该行动计划？',
    success: async (res) => {
      if (res.confirm) await deleteEditTask()
    }
  })
}

const deleteEditTask = async () => {
  if (!editingTaskId.value) return
  submitting.value = true
  try {
    const res = await patch('/student/daily-actions/me/task/status', {
      record_date: selectedDate.value,
      task_id: editingTaskId.value,
      status: 'deleted'
    })
    if (res.code === 0) {
      uni.showToast({ title: '已删除', icon: 'success' })
      closeTaskModal()
      await fetchDailyActions()
    } else {
      uni.showToast({ title: res.msg || '删除失败', icon: 'none' })
    }
  } catch (err) {
    console.error('删除失败：', err)
    uni.showToast({ title: '删除失败', icon: 'none' })
  } finally {
    submitting.value = false
  }
}

const closeTaskModal = () => {
  taskModalVisible.value = false
  taskModalMode.value = 'add'
  editingTaskId.value = null
  pickerSheet.value = { visible: false, mode: 'start' }
  newTask.value = { theme: '', plan: '', task_type: '' }
}

const buildActionPlanUrl = () => {
  const base = '/student/emotion/action-plan'
  const jid = actionPlanJudgeId.value
  if (jid != null && jid !== '' && Number.isFinite(Number(jid))) {
    return `${base}?judgeId=${encodeURIComponent(Number(jid))}`
  }
  return base
}

const isAiProposalSelected = (index) => !!selectedByIndex.value[index]

const aiSelectedCount = computed(() =>
  aiProposals.value.reduce((n, p) => n + (selectedByIndex.value[p.index] ? 1 : 0), 0)
)

const closeAiPlanModal = () => {
  showAiPlanModal.value = false
  aiProposals.value = []
  selectedByIndex.value = {}
}

const toggleAiProposal = (index) => {
  const cur = !!selectedByIndex.value[index]
  if (!cur) {
    if (aiSelectedCount.value >= MAX_AI_PLAN_SELECT) {
      uni.showToast({ title: `最多选择 ${MAX_AI_PLAN_SELECT} 条`, icon: 'none' })
      return
    }
    selectedByIndex.value = { ...selectedByIndex.value, [index]: true }
  } else {
    const next = { ...selectedByIndex.value }
    delete next[index]
    selectedByIndex.value = next
  }
}

const generatePlan = async () => {
  if (aiPlanLoading.value) return
  aiPlanLoading.value = true
  selectedByIndex.value = {}
  aiProposals.value = []
  showAiPlanModal.value = true
  try {
    const res = await post(buildActionPlanUrl(), {}, {}, undefined, LLM_REQUEST_TIMEOUT_MS)
    if (!showAiPlanModal.value) return
    if (res.code === 0) {
      const list = Array.isArray(res.data) ? res.data : []
      aiProposals.value = list
      if (!list.length) {
        uni.showToast({ title: '暂无行动建议', icon: 'none' })
      }
    } else {
      showAiPlanModal.value = false
      uni.showToast({ title: res.msg || '生成失败', icon: 'none' })
    }
  } catch (err) {
    console.error('生成行动建议失败：', err)
    showAiPlanModal.value = false
    uni.showToast({ title: '请求失败', icon: 'none' })
  } finally {
    aiPlanLoading.value = false
  }
}

const showCopyModal = ref(false)
const copyModalStep = ref('history')
const copyHistoryLoading = ref(false)
const copyTasksLoading = ref(false)
const copyCommitting = ref(false)
const copyHistoryRecords = ref([])
const copySourceRecordId = ref(null)
const copySourceRecordDate = ref('')
const copySourceTasks = ref([])
const copySelectedTaskIds = ref({})

const isCopyTaskSelected = (taskId) => !!copySelectedTaskIds.value[Number(taskId)]

const copySelectedCount = computed(() =>
  Object.keys(copySelectedTaskIds.value).reduce(
    (n, k) => n + (copySelectedTaskIds.value[k] ? 1 : 0),
    0
  )
)

const closeCopyModal = () => {
  showCopyModal.value = false
  copyModalStep.value = 'history'
  copyHistoryRecords.value = []
  copySourceRecordId.value = null
  copySourceRecordDate.value = ''
  copySourceTasks.value = []
  copySelectedTaskIds.value = {}
  copyHistoryLoading.value = false
  copyTasksLoading.value = false
}

const backToCopyHistory = () => {
  copyModalStep.value = 'history'
  copySourceRecordId.value = null
  copySourceRecordDate.value = ''
  copySourceTasks.value = []
  copySelectedTaskIds.value = {}
}

const unwrapHistoryRecords = (data) => {
  if (!data || typeof data !== 'object') return []
  if (Array.isArray(data.records)) return data.records
  return unwrapTaskList(data)
}

const fetchCopyHistory = async () => {
  copyHistoryLoading.value = true
  copyHistoryRecords.value = []
  try {
    const res = await get('/student/daily-actions/me/history', { current: 1, size: 20 })
    if (!showCopyModal.value) return
    if (res.code === 0) {
      const today = getTodayStr()
      copyHistoryRecords.value = unwrapHistoryRecords(res.data).filter((rec) => {
        const d = rec.recordDate ?? rec.record_date ?? ''
        const total = Number(rec.totalTasks ?? rec.total_tasks ?? 0)
        return d && d < today && total > 0
      })
    } else {
      uni.showToast({ title: res.msg || '加载历史失败', icon: 'none' })
    }
  } catch (err) {
    console.error('加载行动历史失败：', err)
    uni.showToast({ title: '请求失败', icon: 'none' })
  } finally {
    copyHistoryLoading.value = false
  }
}

const openCopyModal = async () => {
  if (copyCommitting.value) return
  showCopyModal.value = true
  copyModalStep.value = 'history'
  copySourceRecordId.value = null
  copySourceRecordDate.value = ''
  copySourceTasks.value = []
  copySelectedTaskIds.value = {}
  await fetchCopyHistory()
}

const selectCopyHistoryRecord = async (rec) => {
  const id = Number(rec.id)
  const date = rec.recordDate ?? rec.record_date ?? ''
  if (!Number.isFinite(id) || id <= 0 || !date) {
    uni.showToast({ title: '无效的历史记录', icon: 'none' })
    return
  }
  copySourceRecordId.value = id
  copySourceRecordDate.value = date
  copySelectedTaskIds.value = {}
  copyModalStep.value = 'tasks'
  copyTasksLoading.value = true
  copySourceTasks.value = []
  try {
    const res = await get('/student/daily-actions/me/actions', { recordDate: date })
    if (!showCopyModal.value || copyModalStep.value !== 'tasks') return
    if (res.code === 0) {
      const rows = unwrapTaskList(res.data)
      copySourceTasks.value = rows
        .filter((item) => {
          const status = String(item.status ?? item.taskStatus ?? '').toLowerCase()
          const name = String(item.task_name ?? item.taskName ?? '').trim()
          return status !== 'deleted' && name
        })
        .map(normalizeTaskRow)
        .filter((row) => Number.isFinite(row.task_id) && row.task_id > 0)
      if (!copySourceTasks.value.length) {
        uni.showToast({ title: '该日暂无可复制行动', icon: 'none' })
      }
    } else {
      uni.showToast({ title: res.msg || '加载行动失败', icon: 'none' })
      backToCopyHistory()
    }
  } catch (err) {
    console.error('加载源日行动失败：', err)
    uni.showToast({ title: '请求失败', icon: 'none' })
    backToCopyHistory()
  } finally {
    copyTasksLoading.value = false
  }
}

const toggleCopyTask = (taskId) => {
  const tid = Number(taskId)
  if (!Number.isFinite(tid) || tid <= 0) return
  if (copySelectedTaskIds.value[tid]) {
    const next = { ...copySelectedTaskIds.value }
    delete next[tid]
    copySelectedTaskIds.value = next
  } else {
    copySelectedTaskIds.value = { ...copySelectedTaskIds.value, [tid]: true }
  }
}

const submitCopyActions = async () => {
  const task_id_list = Object.keys(copySelectedTaskIds.value)
    .filter((k) => copySelectedTaskIds.value[k])
    .map((k) => Number(k))
    .filter((id) => Number.isFinite(id) && id > 0)
  if (!task_id_list.length) {
    uni.showToast({ title: '请至少选择一条行动', icon: 'none' })
    return
  }
  if (!copySourceRecordId.value || copyCommitting.value) return
  copyCommitting.value = true
  try {
    const res = await post('/student/daily-actions/me/copy', {
      source_record_id: Number(copySourceRecordId.value),
      target_record_date: getTodayStr(),
      task_id_list
    })
    if (res.code === 0) {
      uni.showToast({ title: '已复制到今日', icon: 'success' })
      closeCopyModal()
      await fetchDailyActions()
    } else {
      uni.showToast({ title: res.msg || '复制失败', icon: 'none' })
    }
  } catch (err) {
    console.error('复制行动失败：', err)
    uni.showToast({ title: '请求失败', icon: 'none' })
  } finally {
    copyCommitting.value = false
  }
}

const applyAiPlans = async () => {
  const tasks = [...aiProposals.value]
    .filter((p) => selectedByIndex.value[p.index])
    .sort((a, b) => a.index - b.index)
    .map((p) => ({
      task_name: String(p.taskName ?? '').trim(),
      detail: String(p.detail ?? '').trim(),
      task_type: p.taskType || 'emotion_advice'
    }))
    .filter((t) => t.task_name)

  if (!tasks.length) {
    uni.showToast({ title: '请至少选择一条行动建议', icon: 'none' })
    return
  }
  if (tasks.length > MAX_AI_PLAN_SELECT) {
    uni.showToast({ title: `最多提交 ${MAX_AI_PLAN_SELECT} 条`, icon: 'none' })
    return
  }
  if (aiPlanCommitting.value) return
  aiPlanCommitting.value = true
  try {
    const res = await post('/student/emotion/action-plan/commit', { tasks }, {}, undefined, LLM_REQUEST_TIMEOUT_MS)
    if (res.code === 0) {
      uni.showToast({ title: '已应用计划', icon: 'success' })
      closeAiPlanModal()
      await fetchDailyActions()
    } else {
      uni.showToast({ title: res.msg || '应用失败', icon: 'none' })
    }
  } catch (err) {
    console.error('应用行动建议失败：', err)
    uni.showToast({ title: '请求失败', icon: 'none' })
  } finally {
    aiPlanCommitting.value = false
  }
}

onLoad((options) => {
  const raw = options?.judgeId
  if (raw != null && raw !== '') {
    const n = Number(raw)
    actionPlanJudgeId.value = Number.isFinite(n) ? n : null
  } else {
    actionPlanJudgeId.value = null
  }
})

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

.page-wrap {
  min-height: 100vh;
  position: relative;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}

.container {
  padding: 24rpx;
  background: linear-gradient(180deg, #e6f9f4 0%, #f8fffc 100%);
  flex: 1;
  min-height: 0;
  box-sizing: border-box;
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
  column-gap: 32rpx;
  padding: 32rpx 28rpx;
  box-sizing: border-box;
}

.action-header {
  flex: 1;
  min-width: 0;
  max-width: none;
}

.action-card--past {
  box-shadow: 0 6rpx 20rpx rgba(0, 0, 0, 0.04);
}

.action-card--past .title-text,
.action-card--past .action-desc,
.action-card--past .progress-text {
  color: #95a5a6;
}

.action-card--past .complete,
.action-card--past .total {
  color: #b2bec3;
}

.action-card--past .title-icon {
  background: linear-gradient(135deg, #f0f0f0 0%, #e0e0e0 100%);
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
  flex-shrink: 0;
  width: 136rpx;
  height: 136rpx;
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
  width: 98rpx;
  height: 98rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 30rpx;
  font-weight: 700;
  color: #27ae60;
}

.progress-value--past {
  color: #95a5a6;
}

.plan-card {
  padding: 28rpx 32rpx 32rpx;
}

.plan-header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
  margin-bottom: 20rpx;
}

.plan-title {
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
}

.plan-section-title {
  font-size: 28rpx;
  font-weight: 600;
  color: #636e72;
}

.btn-mark {
  position: static;
  flex-shrink: 0;
  background: #ffffff;
  color: #52c41a;
  border: 2rpx solid #52c41a;
  border-radius: 40rpx;
  padding: 10rpx 24rpx;
  font-size: 24rpx;
  line-height: 1.3;
  margin: 0;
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
  width: 56rpx;
  height: 56rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #e6f7ff 0%, #bae7ff 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 30rpx;
  margin-right: 12rpx;
  flex-shrink: 0;
}

.plan-name {
  font-size: 38rpx;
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

.plan-content-tap:active {
  opacity: 0.88;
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

.todo-card--past {
  box-shadow: 0 6rpx 20rpx rgba(0, 0, 0, 0.04);
}

.todo-card--past .title-text,
.todo-card--past .todo-count {
  color: #b2bec3;
}

.todo-card--past .todo-icon {
  background: linear-gradient(135deg, #f0f0f0 0%, #e8e8e8 100%);
}

.todo-card--past .todo-name,
.todo-card--past .todo-detail,
.todo-card--past .todo-meta,
.todo-card--past .completed-text {
  color: #b2bec3 !important;
  text-decoration: none;
}

.todo-card--past .todo-check-icon,
.todo-card--past .todo-check-btn {
  border-color: #dfe6e9;
  color: #c8c8c8;
}

.todo-card--past .todo-check-btn.checked {
  background: #f0f2f5;
  border-color: #c8c8c8;
  color: #95a5a6;
}

.todo-item {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 24rpx 0;
  border-bottom: 1rpx solid #d0d8dd;
}

.todo-main {
  display: flex;
  flex: 1;
  align-items: flex-start;
  min-width: 0;
  max-width: 100%;
  padding-right: 12rpx;
  box-sizing: border-box;
}

.todo-type-icon {
  flex-shrink: 0;
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  margin-right: 16rpx;
  margin-top: 2rpx;
  box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.08);
  border: 2rpx solid rgba(0,0,0,0.06);
}

.todo-text {
  flex: 1;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
}

.todo-name {
  font-size: 32rpx;
  color: #2d3436;
  display: block;
  word-break: break-word;
  overflow-wrap: anywhere;
}

/** 短计划：随内容增高，无固定框 */
.todo-plan-inline {
  width: 100%;
  margin-top: 8rpx;
  box-sizing: border-box;
}

/** 长计划：高度封顶，与 todoPlanScrollBoxStyle 一致，内部滚动 */
.todo-plan-scroll {
  width: 100%;
  margin-top: 8rpx;
  box-sizing: border-box;
}

.todo-detail {
  font-size: 26rpx;
  color: #636e72;
  display: block;
  line-height: 1.45;
  white-space: pre-wrap;
  word-break: break-word;
  overflow-wrap: anywhere;
}

.completed-text {
  color: #b2bec3 !important;
  text-decoration: line-through;
}

.todo-check-btn {
  flex-shrink: 0;
  width: 44rpx;
  height: 44rpx;
  border-radius: 50%;
  border: 3rpx solid #636e72;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 6rpx;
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
  justify-content: center;
  align-items: stretch;
  margin-top: 40rpx;
  gap: 20rpx;
  flex-wrap: nowrap;
}

.btn-generate {
  flex: 1;
  max-width: 320rpx;
  min-height: 76rpx;
  line-height: 1.35;
  background: #ffffff;
  color: #52c41a;
  border: 2rpx solid #52c41a;
  border-radius: 38rpx;
  padding: 14rpx 20rpx;
  font-size: 27rpx;
}

.btn-add {
  flex: 1;
  max-width: 320rpx;
  min-height: 76rpx;
  line-height: 1.35;
  background: #7ed693;
  color: #ffffff;
  border: none;
  border-radius: 38rpx;
  padding: 14rpx 20rpx;
  font-size: 27rpx;
  box-shadow: 0 4rpx 12rpx rgba(82, 196, 26, 0.18);
}

.btn-generate .btn-icon,
.btn-add .btn-icon {
  font-size: 26rpx;
  margin-right: 6rpx;
}

.btn-generate[disabled] {
  opacity: 0.55;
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
  padding: 36rpx 32rpx 48rpx;
}

.modal-title {
  font-size: 36rpx;
  font-weight: 700;
  text-align: center;
  margin-bottom: 28rpx;
}

.form-item {
  margin-bottom: 22rpx;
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
  height: 120rpx;
  min-height: 120rpx;
  border: 2rpx solid #e8f4f8;
  border-radius: 16rpx;
  padding: 16rpx 20rpx;
  font-size: 28rpx;
  box-sizing: border-box;
}

.modal-btn-group {
  display: flex;
  justify-content: space-between;
  margin-top: 28rpx;
  gap: 24rpx;
}

.modal-extra-actions {
  display: flex;
  gap: 20rpx;
  margin-top: 8rpx;
}

.btn-modal-extra {
  flex: 1;
  font-size: 26rpx;
  padding: 20rpx 12rpx;
  border-radius: 12rpx;
  line-height: 1.3;
}

.btn-modal-done {
  background: #f6ffed;
  color: #389e0d;
  border: 2rpx solid #b7eb8f;
}

.btn-modal-delete {
  background: #fff2f0;
  color: #cf1322;
  border: 2rpx solid #ffccc7;
}

.btn-modal-extra:disabled {
  opacity: 0.5;
}

.btn-cancel {
  flex: 1;
  margin: 0;
  background: #f5f5f5;
  color: #636e72;
  border-radius: 36rpx;
  padding: 0 28rpx;
  height: 72rpx;
  min-height: 72rpx;
  line-height: 72rpx;
  font-size: 28rpx;
  font-weight: 500;
  box-sizing: border-box;
}

.btn-cancel::after {
  border: none;
}

.btn-save {
  flex: 1;
  margin: 0;
  background: #52c41a;
  color: #ffffff;
  border-radius: 36rpx;
  padding: 0 28rpx;
  height: 72rpx;
  min-height: 72rpx;
  line-height: 72rpx;
  font-size: 28rpx;
  font-weight: 500;
  box-sizing: border-box;
}

.btn-save::after {
  border: none;
}

.btn-save[disabled] {
  opacity: 0.55;
}

.picker-trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 88rpx;
  padding: 0 24rpx;
  border: 2rpx solid #e8f4f8;
  border-radius: 16rpx;
  background: #fafcfd;
}

.picker-trigger-text {
  font-size: 28rpx;
  color: #2d3436;
}

.picker-placeholder {
  color: #95a5a6;
}

.picker-trigger-arrow {
  font-size: 36rpx;
  color: #b2bec3;
  font-weight: 300;
}

.picker-sheet-mask {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.45);
  z-index: 10000;
  display: flex;
  flex-direction: column;
}

.picker-mask-fill {
  flex: 1;
  width: 100%;
  min-height: 0;
}

.picker-sheet {
  flex-shrink: 0;
  background: #fff;
  border-radius: 24rpx 24rpx 0 0;
  padding-bottom: env(safe-area-inset-bottom);
}

.picker-sheet-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 28rpx;
  border-bottom: 1rpx solid #f0f0f0;
}

.picker-sheet-title {
  font-size: 30rpx;
  font-weight: 600;
  color: #2d3436;
  display: flex;
  align-items: center;
  justify-content: center;
}

.picker-sheet-btn {
  font-size: 28rpx;
  color: #636e72;
  padding: 8rpx 12rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.picker-sheet-btn.primary {
  color: #52c41a;
  font-weight: 600;
}

.picker-view-box {
  width: 100%;
  height: 240px;
}

.picker-item {
  height: 44px;
  line-height: 44px;
  text-align: center;
  font-size: 16px;
  color: #2d3436;
  box-sizing: border-box;
}

.todo-meta {
  display: block;
  font-size: 24rpx;
  color: #74b9ff;
  margin-top: 8rpx;
}

.ai-plan-modal {
  max-height: 78vh;
  display: flex;
  flex-direction: column;
  width: 100%;
  box-sizing: border-box;
}

.ai-plan-tip {
  font-size: 26rpx;
  color: #636e72;
  line-height: 1.45;
  margin-bottom: 20rpx;
}

.ai-plan-loading {
  padding: 48rpx 0;
  text-align: center;
  font-size: 28rpx;
  color: #95a5a6;
}

.ai-plan-scroll {
  flex: 1;
  min-height: 120rpx;
  max-height: 46vh;
  margin-bottom: 16rpx;
}

.ai-plan-item {
  display: flex;
  align-items: flex-start;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #d0d8dd;
}

.ai-plan-check {
  width: 44rpx;
  height: 44rpx;
  border-radius: 8rpx;
  border: 2rpx solid #b2bec3;
  margin-right: 20rpx;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26rpx;
  color: #fff;
  margin-top: 4rpx;
}

.ai-plan-check.checked {
  background: #52c41a;
  border-color: #52c41a;
}

.ai-plan-text {
  flex: 1;
  min-width: 0;
}

.ai-plan-name {
  display: block;
  font-size: 30rpx;
  font-weight: 600;
  color: #2d3436;
}

.ai-plan-detail {
  display: block;
  font-size: 26rpx;
  color: #636e72;
  margin-top: 8rpx;
  line-height: 1.4;
}

.ai-plan-empty {
  padding: 40rpx 0;
  text-align: center;
  font-size: 28rpx;
  color: #95a5a6;
}

.ai-plan-actions {
  display: flex;
  gap: 24rpx;
  margin-top: 8rpx;
  padding-top: 8rpx;
}

.btn-copy-history {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  max-width: 660rpx;
  margin: 20rpx auto 0;
  min-height: 76rpx;
  line-height: 1.35;
  background: #ffffff;
  color: #3498db;
  border: 2rpx solid #91d5ff;
  border-radius: 38rpx;
  padding: 14rpx 20rpx;
  font-size: 27rpx;
  box-sizing: border-box;
}

.btn-copy-history .btn-icon {
  font-size: 26rpx;
  margin-right: 6rpx;
}

.btn-copy-history[disabled] {
  opacity: 0.55;
}

.copy-history-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24rpx 0;
  border-bottom: 1rpx solid #d0d8dd;
}

.copy-history-main {
  flex: 1;
  min-width: 0;
}

.copy-history-date {
  display: block;
  font-size: 30rpx;
  font-weight: 600;
  color: #2d3436;
}

.copy-history-meta {
  display: block;
  font-size: 26rpx;
  color: #636e72;
  margin-top: 8rpx;
}

.copy-history-arrow {
  font-size: 36rpx;
  color: #b2bec3;
  margin-left: 16rpx;
  flex-shrink: 0;
}

.copy-task-meta {
  display: block;
  font-size: 24rpx;
  color: #74b9ff;
  margin-top: 8rpx;
}

/* ===== 日期切换栏 ===== */
.date-bar {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  padding: 20rpx 24rpx 0;
  background: linear-gradient(180deg, #e6f9f4 0%, #f0faf6 100%);
}

.date-bar-inner {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16rpx;
}

.date-arrow {
  width: 56rpx;
  height: 56rpx;
  border-radius: 50%;
  background: #ffffff;
  border: 2rpx solid rgba(82, 196, 26, 0.25);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.06);
  flex-shrink: 0;
}

.date-arrow:active {
  background: #f0faf0;
  transform: scale(0.95);
}

.date-arrow-icon {
  font-size: 36rpx;
  font-weight: 700;
  color: #52c41a;
  line-height: 1;
}

.date-display {
  display: flex;
  align-items: center;
  gap: 10rpx;
  background: #ffffff;
  border-radius: 36rpx;
  padding: 14rpx 28rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.05);
  min-width: 0;
}

.date-display--open {
  box-shadow: 0 2rpx 16rpx rgba(82, 196, 26, 0.16);
  border: 2rpx solid rgba(82, 196, 26, 0.22);
}

.date-calendar-icon {
  font-size: 32rpx;
  flex-shrink: 0;
}

.date-text {
  font-size: 30rpx;
  font-weight: 600;
  color: #2d3436;
  white-space: nowrap;
}

.date-expand-icon {
  font-size: 20rpx;
  color: #95a5a6;
  margin-left: 4rpx;
  flex-shrink: 0;
}

.action-calendar-panel {
  margin-top: 16rpx;
  margin-bottom: 8rpx;
  background: #ffffff;
  border-radius: 24rpx;
  padding: 20rpx 18rpx 16rpx;
  box-shadow: 0 4rpx 16rpx rgba(82, 196, 26, 0.08);
}

.action-calendar-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16rpx;
  padding: 0 8rpx;
}

.action-cal-month {
  font-size: 30rpx;
  font-weight: 700;
  color: #2d3436;
}

.action-cal-nav {
  width: 52rpx;
  height: 52rpx;
  border-radius: 50%;
  background: #f8fffc;
  border: 2rpx solid rgba(82, 196, 26, 0.18);
  display: flex;
  align-items: center;
  justify-content: center;
}

.action-cal-nav-icon {
  font-size: 32rpx;
  color: #52c41a;
  font-weight: 700;
  line-height: 1;
}

.action-cal-week {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  margin-bottom: 8rpx;
}

.action-cal-week-item {
  text-align: center;
  font-size: 24rpx;
  color: #95a5a6;
  font-weight: 600;
}

.action-cal-loading {
  text-align: center;
  padding: 32rpx 0;
  font-size: 26rpx;
  color: #95a5a6;
}

.action-cal-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  column-gap: 6rpx;
  row-gap: 8rpx;
}

.action-cal-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 72rpx;
}

.action-cal-day {
  width: 64rpx;
  min-height: 64rpx;
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  padding: 4rpx 0;
}

.action-cal-day-num {
  font-size: 28rpx;
  font-weight: 600;
  line-height: 1;
}

.action-cal-day--has .action-cal-day-num {
  color: #389e0d;
}

.action-cal-day--has {
  background: rgba(82, 196, 26, 0.14);
}

.action-cal-day--none .action-cal-day-num {
  color: #bdc3c7;
}

.action-cal-day--selected {
  box-shadow: 0 0 0 3rpx rgba(82, 196, 26, 0.55);
}

.action-cal-day--selected.action-cal-day--has {
  background: rgba(82, 196, 26, 0.28);
}

.action-cal-day--selected.action-cal-day--none {
  background: #f5f5f5;
}

.action-cal-day--selected.action-cal-day--none .action-cal-day-num {
  color: #636e72;
}

.action-cal-day--today {
  box-shadow: 0 0 0 2rpx #52c41a;
}

.action-cal-day--today.action-cal-day--has {
  background: rgba(82, 196, 26, 0.28);
}

.action-cal-day--today.action-cal-day--none {
  background: rgba(82, 196, 26, 0.16);
}

.action-cal-day--today.action-cal-day--none .action-cal-day-num {
  color: #389e0d;
}

.action-cal-day--today .action-cal-day-num {
  font-weight: 700;
}

.action-cal-day--today.action-cal-day--selected {
  box-shadow: 0 0 0 3rpx rgba(39, 174, 96, 0.85);
  background: rgba(82, 196, 26, 0.38);
}

.action-cal-day-today-tag {
  display: block;
  font-size: 18rpx;
  color: #27ae60;
  font-weight: 700;
  line-height: 1;
  margin-top: 2rpx;
  height: 18rpx;
  overflow: hidden;
}

.action-cal-day:not(.action-cal-day--today) .action-cal-day-today-tag {
  display: none;
}

.action-cal-legend {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20rpx;
  flex-wrap: wrap;
  margin-top: 14rpx;
  padding-top: 12rpx;
  border-top: 1rpx solid #f0f5f9;
}

.action-cal-legend-item {
  display: flex;
  align-items: center;
  gap: 8rpx;
  font-size: 22rpx;
  color: #95a5a6;
}

.action-cal-dot {
  width: 18rpx;
  height: 18rpx;
  border-radius: 50%;
}

.action-cal-dot--has {
  background: rgba(82, 196, 26, 0.45);
}

.action-cal-dot--today {
  background: transparent;
  box-shadow: 0 0 0 2rpx #52c41a;
}

.action-cal-dot--none {
  background: #dfe6e9;
}
</style>