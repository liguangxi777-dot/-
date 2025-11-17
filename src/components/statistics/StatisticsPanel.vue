<template>
  <div class="statistics-panel">
    <div class="panel-header">
      <h2 class="panel-title">📊 统计面板</h2>
      <button @click="togglePanel" class="toggle-button" :class="{ 'is-expanded': isExpanded }">
        <ChevronRightIcon class="toggle-icon" />
      </button>
    </div>

    <div v-show="isExpanded" class="panel-content">
      <!-- 任务统计 -->
      <section class="stats-section">
        <h3 class="section-title">任务概览</h3>
        <div class="stats-grid">
          <div class="stat-card total">
            <div class="stat-icon">📋</div>
            <div class="stat-content">
              <div class="stat-number">{{ stats.total }}</div>
              <div class="stat-label">总任务</div>
            </div>
          </div>

          <div class="stat-card completed">
            <div class="stat-icon">✅</div>
            <div class="stat-content">
              <div class="stat-number">{{ stats.completed }}</div>
              <div class="stat-label">已完成</div>
            </div>
          </div>

          <div class="stat-card progress">
            <div class="stat-icon">🔄</div>
            <div class="stat-content">
              <div class="stat-number">{{ stats.inProgress }}</div>
              <div class="stat-label">进行中</div>
            </div>
          </div>

          <div class="stat-card pending">
            <div class="stat-icon">⏰</div>
            <div class="stat-content">
              <div class="stat-number">{{ stats.todo }}</div>
              <div class="stat-label">待办</div>
            </div>
          </div>
        </div>
      </section>

      <!-- 完成度指标 -->
      <section class="stats-section">
        <h3 class="section-title">完成进度</h3>
        <div class="completion-widget">
          <div class="completion-circle">
            <div class="circle-progress" :style="{ background: `conic-gradient(#007AFF 0deg, #007AFF ${completionAngle}deg, #e5e5ea ${completionAngle}deg, #e5e5ea 360deg)` }">
              <div class="circle-inner">
                <div class="completion-percentage">{{ stats.completionRate }}%</div>
                <div class="completion-text">完成率</div>
              </div>
            </div>
          </div>
        </div>

        <div class="completion-details">
          <div class="completion-item">
            <span class="completion-label">已完成任务</span>
            <span class="completion-value completed">{{ stats.completed }}</span>
          </div>
          <div class="completion-item">
            <span class="completion-label">剩余任务</span>
            <span class="completion-value remaining">{{ stats.todo + stats.inProgress }}</span>
          </div>
          <div class="completion-item">
            <span class="completion-label">总任务数</span>
            <span class="completion-value total">{{ stats.total }}</span>
          </div>
        </div>
      </section>

      <!-- 优先级分布 -->
      <section class="stats-section">
        <h3 class="section-title">优先级分布</h3>
        <div class="priority-distribution">
          <div class="priority-item"
            @click="filterByPriority('high')"
            :class="{ active: activeFilter === 'high' }">
            <div class="priority-indicator high"></div>
            <div class="priority-info">
              <div class="priority-count">{{ stats.priority?.high || 0 }}</div>
              <div class="priority-label">高优先级</div>
            </div>
          </div>

          <div class="priority-item"
            @click="filterByPriority('medium')"
            :class="{ active: activeFilter === 'medium' }">
            <div class="priority-indicator medium"></div>
            <div class="priority-info">
              <div class="priority-count">{{ stats.priority?.medium || 0 }}</div>
              <div class="priority-label">中优先级</div>
            </div>
          </div>

          <div class="priority-item"
            @click="filterByPriority('low')"
            :class="{ active: activeFilter === 'low' }">
            <div class="priority-indicator low"></div>
            <div class="priority-info">
              <div class="priority-count">{{ stats.priority?.low || 0 }}</div>
              <div class="priority-label">低优先级</div>
            </div>
          </div>
        </div>
      </section>

      <!-- 项目统计 -->
      <section v-if="projectStats" class="stats-section">
        <h3 class="section-title">项目概览</h3>
        <div class="project-stats">
          <div class="project-stat-item">
            <div class="project-stat-number">{{ projectStats.total }}</div>
            <div class="project-stat-label">总项目</div>
          </div>
          <div class="project-stat-item">
            <div class="project-stat-number accent">{{ projectStats.active }}</div>
            <div class="project-stat-label">活跃项目</div>
          </div>
          <div class="project-stat-item">
            <div class="project-stat-number warning">{{ projectStats.empty }}</div>
            <div class="project-stat-label">空项目</div>
          </div>
        </div>
      </section>

      <!-- 今日提醒 -->
      <section v-if="todayStats" class="stats-section">
        <h3 class="section-title">今日提醒</h3>
        <div v-if="todayOverdue > 0" class="today-alert overdue">
          <ExclamationTriangleIcon class="alert-icon" />
          <span class="alert-text">{{ todayOverdue }} 个任务已逾期</span>
        </div>
        <div v-if="todayDue > 0" class="today-alert due">
          <ClockIcon class="alert-icon" />
          <span class="alert-text">{{ todayDue }} 个任务今天截止</span>
        </div>
        <div v-if="todayOverdue === 0 && todayDue === 0" class="today-alert success">
          <CheckCircleIcon class="alert-icon" />
          <span class="alert-text">今日无紧急任务</span>
        </div>
      </section>

      <!-- 快捷操作 -->
      <section class="stats-section">
        <h3 class="section-title">快捷操作</h3>
        <div class="quick-actions">
          <button @click="clearCompleted" class="action-btn clear"
            :disabled="stats.completed === 0"
          >
            <TrashIcon class="btn-icon" />
            清理已完成
          </button>
          <button @click="archiveOldTasks" class="action-btn archive"
          >
            <ArchiveBoxIcon class="btn-icon" />
            归档旧任务
          </button>
          <button @click="exportData" class="action-btn export"
          >
            <ArrowDownTrayIcon class="btn-icon" />
            导出数据
          </button>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import {
  ChevronRightIcon,
  ExclamationTriangleIcon,
  ClockIcon,
  CheckCircleIcon,
  TrashIcon,
  ArchiveBoxIcon,
  ArrowDownTrayIcon
} from '@heroicons/vue/24/outline'
import { useDataService } from '../../services/dataService'
import { formatDate, getDaysUntilDeadline } from '../../utils/helpers'

// 属性和事件
const props = defineProps({
  stats: {
    type: Object,
    required: true,
    default: () => ({
      total: 0,
      completed: 0,
      inProgress: 0,
      todo: 0,
      completionRate: 0,
      priority: { high: 0, medium: 0, low: 0 }
    })
  },
  projectStats: {
    type: Object,
    default: null
  }
})

const emit = defineEmits([
  'priority-filter',
  'clear-completed',
  'archive-old',
  'export-data'
])

// 状态
const isExpanded = ref(true)
const activeFilter = ref(null)

// 数据服务
const dataService = useDataService()

// 计算属性
const completionAngle = computed(() => {
  return (props.stats.completionRate / 100) * 360
})

const todayStats = computed(() => {
  if (!dataService) return null

  const tasks = dataService.getAllTasks().value || []
  const today = new Date()

  return tasks.filter(task => {
    if (!task.dueDate) return false

    const dueDate = new Date(task.dueDate)
    const isToday = formatDate(dueDate, 'yyyy-MM-dd') === formatDate(today, 'yyyy-MM-dd')
    const isOverdue = dueDate < today && !isToday && task.status !== 'done'

    return isToday || isOverdue
  })
})

const todayOverdue = computed(() => {
  if (!todayStats.value) return 0
  const today = new Date()
  return todayStats.value.filter(task => {
    const dueDate = new Date(task.dueDate)
    return dueDate < today && task.status !== 'done'
  }).length
})

const todayDue = computed(() => {
  if (!todayStats.value) return 0
  const today = new Date()
  return todayStats.value.filter(task => {
    const dueDate = new Date(task.dueDate)
    return formatDate(dueDate, 'yyyy-MM-dd') === formatDate(today, 'yyyy-MM-dd')
  }).length
})

// 方法
const togglePanel = () => {
  isExpanded.value = !isExpanded.value
}

const filterByPriority = (priority) => {
  activeFilter.value = activeFilter.value === priority ? null : priority
  emit('priority-filter', activeFilter.value)
}

const clearCompleted = () => {
  if (props.stats.completed > 0) {
    emit('clear-completed')
  }
}

const archiveOldTasks = () => {
  emit('archive-old')
}

const exportData = () => {
  emit('export-data')
}

// 生命周期
onMounted(() => {
  // 默认展开面板
  isExpanded.value = true
})
</script>

<style scoped>
.statistics-panel {
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(20px);
  border-radius: 20px;
  padding: 1.5rem;
  border: 1px solid rgba(229, 229, 234, 0.5);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  transition: all 0.3s ease;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.5rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid #f2f2f7;
}

.panel-title {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 700;
  color: #1d1d1f;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.toggle-button {
  background: none;
  border: none;
  padding: 0.5rem;
  border-radius: 50%;
  cursor: pointer;
  transition: all 0.2s ease;
  color: #86868b;
}

.toggle-button:hover {
  background: #f2f2f7;
  color: #1d1d1f;
}

.toggle-icon {
  width: 1.25rem;
  height: 1.25rem;
  transition: transform 0.2s ease;
}

.toggle-button.is-expanded .toggle-icon {
  transform: rotate(90deg);
}

.stats-section {
  margin-bottom: 2rem;
}

.stats-section:last-child {
  margin-bottom: 0;
}

.section-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: #1d1d1f;
  margin: 0 0 1rem 0;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.stats-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}

.stat-card {
  background: rgba(255, 255, 255, 0.7);
  border-radius: 12px;
  padding: 0.75rem;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  border: 1px solid rgba(229, 229, 234, 0.3);
  transition: all 0.2s ease;
  cursor: pointer;
}

.stat-card:hover {
  background: rgba(255, 255, 255, 0.9);
  transform: translateY(-1px);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.08);
}

.stat-card.total .stat-icon { color: #007AFF; }
.stat-card.completed .stat-icon { color: #34C759; }
.stat-card.progress .stat-icon { color: #FF9500; }
.stat-card.pending .stat-icon { color: #FF3B30; }

.stat-icon {
  font-size: 1.25rem;
  flex-shrink: 0;
}

.stat-content {
  flex: 1;
}

.stat-number {
  font-size: 1.25rem;
  font-weight: 700;
  color: #1d1d1f;
  line-height: 1;
  margin-bottom: 0.125rem;
}

.stat-label {
  font-size: 0.75rem;
  color: #86868b;
  font-weight: 500;
}

.completion-widget {
  display: flex;
  justify-content: center;
  margin-bottom: 1rem;
}

.completion-circle {
  position: relative;
  width: 120px;
  height: 120px;
}

.circle-progress {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  transition: all 0.5s cubic-bezier(0.4, 0, 0.2, 1);
}

.circle-inner {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: white;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-shadow: inset 0 2px 8px rgba(0, 0, 0, 0.1);
}

.completion-percentage {
  font-size: 1.5rem;
  font-weight: 700;
  color: #007AFF;
  line-height: 1;
}

.completion-text {
  font-size: 0.75rem;
  color: #86868b;
  margin-top: 0.25rem;
}

.completion-details {
  background: rgba(255, 255, 255, 0.5);
  border-radius: 12px;
  padding: 1rem;
}

.completion-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.5rem 0;
  border-bottom: 1px solid #f2f2f7;
}

.completion-item:last-child {
  border-bottom: none;
}

.completion-label {
  font-size: 0.875rem;
  color: #86868b;
}

.completion-value {
  font-size: 1rem;
  font-weight: 600;
  color: #1d1d1f;
}

.completion-value.completed {
  color: #34C759;
}

.completion-value.remaining {
  color: #FF9500;
}

.completion-value.total {
  color: #007AFF;
}

.priority-distribution {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.priority-item {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem;
  background: rgba(255, 255, 255, 0.5);
  border-radius: 12px;
  border: 1px solid rgba(229, 229, 234, 0.3);
  cursor: pointer;
  transition: all 0.2s ease;
}

.priority-item:hover {
  background: rgba(255, 255, 255, 0.8);
  transform: translateY(-1px);
}

.priority-item.active {
  background: rgba(0, 122, 255, 0.1);
  border-color: #007AFF;
}

.priority-indicator {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  flex-shrink: 0;
}

.priority-indicator.high {
  background: #FF3B30;
}

.priority-indicator.medium {
  background: #007AFF;
}

.priority-indicator.low {
  background: #34C759;
}

.priority-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex: 1;
}

.priority-count {
  font-size: 1.5rem;
  font-weight: 700;
  color: #1d1d1f;
}

.priority-label {
  font-size: 0.875rem;
  color: #86868b;
  margin-top: 0.125rem;
}

.project-stats {
  display: flex;
  gap: 1rem;
}

.project-stat-item {
  flex: 1;
  text-align: center;
  padding: 1.5rem;
  background: rgba(255, 255, 255, 0.5);
  border-radius: 12px;
  transition: all 0.2s ease;
}

.project-stat-item:hover {
  background: rgba(255, 255, 255, 0.8);
  transform: translateY(-2px);
}

.project-stat-number {
  font-size: 2rem;
  font-weight: 700;
  color: #1d1d1f;
  line-height: 1;
  margin-bottom: 0.25rem;
}

.project-stat-number.accent {
  color: #007AFF;
}

.project-stat-number.warning {
  color: #FF9500;
}

.project-stat-label {
  font-size: 0.875rem;
  color: #86868b;
  font-weight: 500;
}

/* 今日提醒 */
.today-alert {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 1rem;
  border-radius: 12px;
  margin-bottom: 0.75rem;
  border: 1px solid rgba(0, 0, 0, 0.05);
}

.today-alert.overdue {
  background: rgba(255, 59, 48, 0.1);
  border-color: rgba(255, 59, 48, 0.2);
}

.today-alert.due {
  background: rgba(255, 149, 0, 0.1);
  border-color: rgba(255, 149, 0, 0.2);
}

.today-alert.success {
  background: rgba(52, 199, 89, 0.1);
  border-color: rgba(52, 199, 89, 0.2);
}

.alert-icon {
  width: 1.25rem;
  height: 1.25rem;
  flex-shrink: 0;
}

.today-alert.overdue .alert-icon { color: #FF3B30; }
.today-alert.due .alert-icon { color: #FF9500; }
.today-alert.success .alert-icon { color: #34C759; }

.alert-text {
  font-size: 0.875rem;
  font-weight: 500;
}

.today-alert.overdue .alert-text { color: #FF3B30; }
.today-alert.due .alert-text { color: #FF9500; }
.today-alert.success .alert-text { color: #34C759; }

.quick-actions {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem 0.75rem;
  border: 1px solid #e5e5ea;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.5);
  color: #1d1d1f;
  font-size: 0.8125rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.action-btn:hover {
  background: rgba(255, 255, 255, 0.8);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.action-btn:active {
  transform: translateY(0);
}

.action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.action-btn.clear:hover { border-color: #FF3B30; color: #FF3B30; }
.action-btn.archive:hover { border-color: #FF9500; color: #FF9500; }
.action-btn.export:hover { border-color: #34C759; color: #34C759; }

.btn-icon {
  width: 0.875rem;
  height: 0.875rem;
}

@media (max-width: 768px) {
  .statistics-panel {
    padding: 1rem;
  }

  .panel-title {
    font-size: 1.25rem;
  }

  .stats-grid {
    grid-template-columns: 1fr;
  }

  .project-stats {
    flex-direction: column;
  }

  .completion-circle {
    width: 100px;
    height: 100px;
  }
}
</style>