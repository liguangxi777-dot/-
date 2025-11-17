<template>
  <Teleport to="body">
    <Transition
      name="follower-pointer"
      @before-enter="onBeforeEnter"
      @after-leave="onAfterLeave"
    >
      <div
        v-if="isVisible"
        ref="followerElement"
        class="following-pointer-container"
        :class="[
          containerClass,
          `theme-${theme}`,
          `size-${size}`,
          { 'is-following': isFollowing }
        ]"
        :style="containerStyle"
        @mouseenter="handlePointerMouseEnter"
        @mouseleave="handlePointerMouseLeave"
        role="tooltip"
        :aria-label="ariaLabel"
      >
        <!-- 跟随内容主体 -->
        <div class="follower-content-wrapper">
          <!-- 基础信息区域 -->
          <div class="follower-header" v-if="showHeader">
            <!-- 状态徽章 -->
            <div class="status-badge" :class="statusClass"
                 :style="{ backgroundColor: statusColor }">
              {{ statusText }}
            </div>

            <!-- 优先级指示器 -->
            <div class="priority-indicator" :class="priorityClass"
                 v-if="hasPriority">
              <component :is="priorityIcon" class="priority-icon" />
              {{ priorityText }}
            </div>
          </div>

          <!-- 标题区域 -->
          <div class="follower-title-section" v-if="title">
            <h3 class="follower-title" :title="title">{{ title }}</h3>
          </div>

          <!-- 扩展信息区域 -->
          <div class="follower-extension" v-if="showExtension">
            <!-- 项目信息 -->
            <div class="meta-row" v-if="projectName">
              <span class="meta-label">📁 项目</span>
              <span class="meta-value project-name">{{ projectName }}</span>
            </div>

            <!-- 截止日期 -->
            <div class="meta-row" v-if="dueDate">
              <span class="meta-label">📅 截止</span>
              <span class="meta-value due-date"
                    :class="dueDateClass">{{ formattedDueDate }}</span>
            </div>

            <!-- 关键标签 -->
            <div class="tags-section" v-if="tags.length">
              <span class="meta-label">🏷️ 标签</span>
              <div class="tags-container">
                <span
                  v-for="(tag, index) in visibleTags"
                  :key="index"
                  class="tag-item"
                  :style="{ backgroundColor: getTagColor(tag) }"
                >{{ tag }}</span>
                <span v-if="hasMoreTags" class="tag-more"
                >+{{ remainingTags }}</span>
              </div>
            </div>
          </div>

          <!-- 详细信息区域 -->
          <div class="follower-details" v-if="showDetails">
            <!-- 任务描述预览 -->
            <div class="description-section" v-if="description">
              <div class="meta-label">📝 描述</div>
              <div class="description-text"
                   v-html="formattedDescription"
                   :title="description"
              ></div>
            </div>

            <!-- 进度指示器 -->
            <div class="progress-section" v-if="showProgress">
              <div class="meta-label">📊 进度</div>
              <div class="progress-wrapper">
                <div class="progress-bar"
                      :style="{ width: progressPercentage + '%' }"
                ></div>
                <span class="progress-text">{{ progressText }}</span>
              </div>
            </div>
          </div>

        <!-- 操作区域 -->
        <div class="follower-actions" v-if="showActions">
          <button
            class="quick-action-btn primary"
            @click="handleQuickAction"
            :disabled="isProcessing"
          >
            <span class="btn-text">{{ quickActionText }}</span>
          </button>

          <button
            class="quick-action-btn secondary"
            @click="handleSecondaryAction"
            :disabled="isProcessing"
          >
            <span class="btn-text">{{ secondaryActionText }}</span>
          </button>
        </div>
      </div>

      <!-- 装饰效果 -->
      <div class="follower-effects" v-if="showDecorativeEffects">
        <div class="effect-ring effect-ring-1"></div>
        <div class="effect-ring effect-ring-2"></div>
        <div class="effect-glow"></div>
    </div>
    </div>
  </Transition>
</Teleport>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { TASK_STATUS, TASK_PRIORITY } from '../../utils/constants'
import { formatDate } from '../../utils/helpers'

// Props 定义
const props = defineProps({
  // 控制属性
  visible: { type: Boolean, default: false },
  isFollowing: { type: Boolean, default: false },

  // 位置属性
  mouseX: { type: Number, default: 0 },
  mouseY: { type: Number, default: 0 },
  cardWidth: { type: Number, default: 0 },
  cardHeight: { type: Number, default: 0 },

  // 文案内容
  title: { type: String, default: '' },
  description: { type: String, default: '' },
  projectName: { type: String, default: '' },
  dueDate: { type: [String, Date], default: null },
  status: { type: String, default: '' },
  priority: { type: String, default: '' },
  tags: { type: Array, default: () => [] },
  progress: { type: Number, default: 0 },

  // 显示控制
  showHeader: { type: Boolean, default: true },
  showExtension: { type: Boolean, default: true },
  showDetails: { type: Boolean, default: false },
  showActions: { type: Boolean, default: false },
  showDecorativeEffects: { type: Boolean, default: true },
  maxDescriptionLength: { type: Number, default: 120 },
  maxTagsVisible: { type: Number, default: 3 },

  // 样式配置
  theme: {
    type: String,
    default: 'auto',
    validator: value => ['auto', 'light', 'dark', 'system'].includes(value)
  },
  size: {
    type: String,
    default: 'medium',
    validator: value => ['small', 'medium', 'large'].includes(value)
  },

  // 操作配置
  quickActionText: { type: String, default: '查看详情' },
  secondaryActionText: { type: String, default: '标记完成' },

  // 性能配置
  springForce: { type: Number, default: 0.12 },
  offsetX: { type: Number, default: -10 },
  offsetY: { type: Number, default: -10 },
  animationDuration: { type: Number, default: 300 },

  // 可访问性
  ariaLabel: { type: String, default: '任务详情跟随提示' }
})

// 事件定义
const emit = defineEmits([
  'update:visible',
  'quick-action',
  'secondary-action',
  'mouse-enter',
  'mouse-leave'
])

// 状态管理
const followerElement = ref(null)
const isProcessing = ref(false)

// 计算属性
const containerClass = computed(() => ({
  'mini': props.size === 'small',
  'compact': props.size === 'medium',
  'expanded': props.size === 'large'
}))

const containerStyle = computed(() => ({
  transform: `translate3d(${props.mouseX + props.offsetX}px, ${props.mouseY + props.offsetY}px, 0)`,
  transition: props.isFollowing
    ? `transform ${props.animationDuration}ms cubic-bezier(0.4, 0, 0.2, 1)`
    : 'none'
}))

// 主题检测
const isDark = computed(() => {
  if (props.theme === 'auto' || props.theme === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches
  }
  return props.theme === 'dark'
})

// 状态相关计算
const statusClass = computed(() => `status-${props.status}`)
const statusText = computed(() => {
  const statusMap = {
    'todo': '待办',
    'inProgress': '进行中',
    'done': '已完成'
  }
  return statusMap[props.status] || '未知'
})

const statusColor = computed(() => {
  const statusColors = {
    'todo': TASK_STATUS.TODO.textColor,
    'inProgress': TASK_STATUS.IN_PROGRESS.textColor,
    'done': TASK_STATUS.DONE.textColor
  }
  return statusColors[props.status] || '#4A5568'
})

// 优先级相关计算
const priorityClass = computed(() => `priority-${props.priority}`)
const priorityText = computed(() => {
  const priorityMap = {
    'urgent': '紧急',
    'high': '高',
    'medium': '中',
    'low': '低'
  }
  return priorityMap[props.priority] || '中'
})

const priorityIcon = computed(() => {
  const iconMap = {
    'urgent': '⏫',
    'high': '⬆',
    'medium': '➖',
    'low': '⬇'
  }
  return iconMap[props.priority] || '➖'
})

const hasPriority = computed(() => props.priority && props.priority !== 'medium')

// 日期相关计算
const dueDateClass = computed(() => props.isOverdue ? 'overdue' : 'normal')
const formattedDueDate = computed(() => formatFollowerDueDate(props.dueDate))
const isOverdue = computed(() => isDateOverdue(props.dueDate))

// 标签相关计算
const visibleTags = computed(() => props.tags.slice(0, props.maxTagsVisible))
const hasMoreTags = computed(() => props.tags.length > props.maxTagsVisible)
const remainingTags = computed(() => props.tags.length - props.maxTagsVisible)

// 描述相关计算
const formattedDescription = computed(() => formatDescription(props.description, props.maxDescriptionLength))

// 进度相关计算
const progressPercentage = computed(() => Math.max(0, Math.min(100, props.progress)))
const progressText = computed(() => `${progressPercentage.value}%`)

// 显示控制计算
const showExtension = computed(() =>
  props.projectName || props.dueDate || props.tags.length > 0
)
const showDetails = computed(() =>
  props.description || props.progress > 0
)
const isVisible = computed(() =>
  props.visible
)

/**
 * 方法：状态处理
 */
function onBeforeEnter() {
  emit('update:visible', true)
}

function onAfterLeave() {
  isProcessing.value = false
}

function handlePointerMouseEnter() {
  emit('mouse-enter')
}

function handlePointerMouseLeave() {
  emit('mouse-leave')
}

function handleQuickAction() {
  if (isProcessing.value) return
  isProcessing.value = true

  emit('quick-action', {
    title: props.title,
    id: 'task-id',
    status: props.status,
    priority: props.priority
  })

  // 重置处理状态
  setTimeout(() => {
    isProcessing.value = false
  }, 500)
}

function handleSecondaryAction() {
  if (isProcessing.value) return
  isProcessing.value = true

  emit('secondary-action', {
    title: props.title,
    currentStatus: props.status,
    targetStatus: props.status === 'todo' ? 'inProgress' : 'done'
  })

  // 重置处理状态
  setTimeout(() => {
    isProcessing.value = false
  }, 500)
}

/**
 * 工具方法
 */
function formatFollowerDueDate(dateStr, currentDate = new Date()) {
  if (!dateStr) return null

  try {
    const targetDate = new Date(dateStr)
    const diffTime = targetDate - currentDate
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

    if (diffDays < 0) return '已逾期'
    if (diffDays === 0) return '今天截止'
    if (diffDays === 1) return '明天截止'
    if (diffDays <= 7) return `${diffDays}天后截止`
    if (diffDays <= 30) return `${Math.ceil(diffDays / 7)}周后截止`

    return targetDate.toLocaleDateString('zh-CN', {
      month: 'numeric',
      day: 'numeric'
    })
  } catch {
    return null
  }
}

function isDateOverdue(dateStr, currentDate = new Date()) {
  if (!dateStr) return false
  try {
    return new Date(dateStr) < currentDate
  } catch {
    return false
  }
}

function formatDescription(desc, maxLength = 120) {
  if (!desc) return ''

  const stripped = desc.replace(/\u003c[^\u003e]*\u003e/g, '')
  if (stripped.length <= maxLength) return stripped

  return stripped.substring(0, maxLength).trim() + '...'
}

function getTagColor(tag, index = 0) {
  const colors = [
    '#61DAFB', '#764ABC', '#06B6D4', '#84CC16', '#F59E0B',
    '#10B981', '#3B82F6', '#A78BFA', '#4ADE80', '#FBBF24'
  ]
  return colors[index % colors.length]
}

/**
 * 生命周期
 */
onMounted(async () => {
  await nextTick()
  console.log('FollowingPointer组件已挂载')
})
</script>

<style scoped>
/* 基础容器样式 */
.following-pointer-container {
  position: fixed;
  pointer-events: none;
  z-index: 9999;
  opacity: 1;
  visibility: visible;

  /* 硬件加速渲染 */
  will-change: transform, opacity;
  backface-visibility: hidden;
  perspective: 1000px;

  /* 毛玻璃效果基础 */
  background: rgba(255, 255, 255, 0.98);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(229, 229, 234, 0.5);
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12);

  /* 尺寸约束 */
  max-width: 420px;
  min-width: 280px;
  width: auto;

  /* 重置鼠标事件 */
  user-select: none;
  -webkit-user-select: none;

  /* 性能优化 */
  contain: layout style paint;
}

/* 深色模式适配 */
.following-pointer-container.theme-dark {
  background: rgba(30, 30, 32, 0.98);
  border: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
}

/* 系统主题检测 */
@media (prefers-color-scheme: dark) {
  .following-pointer-container.theme-system {
    background: rgba(30, 30, 32, 0.98);
    border: 1px solid rgba(255, 255, 255, 0.1);
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  }
}

/* 尺寸变体 */
.following-pointer-container.mini {
  padding: 0.5rem;
  max-width: 280px;
  min-width: 240px;
}

.following-pointer-container.compact {
  padding: 0.75rem;
  max-width: 350px;
  min-width: 280px;
}

.following-pointer-container.expanded {
  padding: 1rem;
  max-width: 420px;
  min-width: 320px;
}

/* 内容包装 */
.follower-content-wrapper {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  position: relative;
  z-index: 2;
}

/* 头部区域 */
.follower-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}

/* 状态徽章 */
.status-badge {
  padding: 0.25rem 0.5rem;
  border-radius: 20px;
  font-size: 0.75rem;
  font-weight: 500;
  color: white;
  text-align: center;
  min-width: 60px;
}

.status-badge.status-todo { background: #3182CE; }
.status-badge.status-inProgress { background: #DD6B20; }
.status-badge.status-done { background: #38A169; }

/* 优先级指示器 */
.priority-indicator {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem 0.5rem;
  border-radius: 8px;
  font-size: 0.75rem;
  font-weight: 500;
  background: rgba(0, 0, 0, 0.05);
  border: 1px solid rgba(0, 0, 0, 0.1);
}

.priority-indicator.priority-urgent { color: #E53E3E; border-color: #FEB2B2; }
.priority-indicator.priority-high { color: #DD6B20; border-color: #FBD38D; }
.priority-indicator.priority-medium { color: #3182CE; border-color: #90CDF4; }
.priority-indicator.priority-low { color: #38A169; border-color: #9AE6B4; }

.priority-icon {
  font-size: 0.875rem;
  line-height: 1;
}

/* 标题区域 */
.follower-title-section {
  margin: 0;
  padding: 0;
}

.follower-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: #2D3748;
  margin: 0;
  padding: 0;
  line-height: 1.4;
  word-wrap: break-word;
  overflow-wrap: break-word;
}

.theme-dark .follower-title {
  color: #F7FAFC;
}

/* 扩展区域 */
.follower-extension {
  border-top: 1px solid rgba(0, 0, 0, 0.08);
  padding-top: 0.75rem;
}

.theme-dark .follower-extension {
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.meta-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.25rem 0;
}

.meta-label {
  font-size: 0.8rem;
  color: #718096;
  min-width: 40px;
  font-weight: 500;
}

.theme-dark .meta-label {
  color: #A0AEC0;
}

.meta-value {
  font-size: 0.875rem;
  color: #2D3748;
  font-weight: 500;
  word-break: break-word;
}

.theme-dark .meta-value {
  color: #E2E8F0;
}

.meta-value.project-name {
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.meta-value.due-date.overdue {
  color: #E53E3E;
  font-weight: 600;
}

.meta-value.due-date.normal {
  color: #38A169;
}

/* 标签样式 */
.tags-section {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
}

.tags-container {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  max-width: 180px;
}

.tag-item {
  padding: 0.125rem 0.375rem;
  border-radius: 12px;
  font-size: 0.7rem;
  font-weight: 500;
  color: white;
  max-width: 80px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tag-more {
  padding: 0.125rem 0.375rem;
  border-radius: 12px;
  font-size: 0.7rem;
  color: #718096;
  background: rgba(0, 0, 0, 0.05);
}

/* 详细区域 */
.follower-details {
  border-top: 1px solid rgba(0, 0, 0, 0.06);
  padding-top: 0.75rem;
}

.theme-dark .follower-details {
  border-top: 1px solid rgba(255, 255, 255, 0.06);
}

.description-section .meta-label {
  margin-bottom: 0.375rem;
}

.description-text {
  font-size: 0.875rem;
  color: #4A5568;
  line-height: 1.5;
  white-space: pre-wrap;
}

.theme-dark .description-text {
  color: #CBD5E0;
}

.progress-section .meta-label {
  margin-bottom: 0.375rem;
}

.progress-wrapper {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.progress-bar {
  flex: 1;
  height: 6px;
  background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
  border-radius: 3px;
  transition: width 0.3s ease;
  min-width: 40px;
}

.progress-text {
  font-size: 0.8rem;
  color: #667eea;
  font-weight: 500;
  min-width: 35px;
}

/* 动作区域 */
.follower-actions {
  display: flex;
  gap: 0.5rem;
  padding-top: 0.5rem;
  margin-top: 0.5rem;
  border-top: 1px solid rgba(0, 0, 0, 0.04);
}

.theme-dark .follower-actions {
  border-top: 1px solid rgba(255, 255, 255, 0.04);
}

.quick-action-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.5rem 0.75rem;
  border: none;
  border-radius: 8px;
  font-size: 0.8rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  min-width: 80px;

  /* 性能优化 */
  will-change: transform;
  transform: translateZ(0);
}

.quick-action-btn:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.quick-action-btn.primary {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.3);
}

.quick-action-btn.primary:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.quick-action-btn.secondary {
  background: rgba(0, 0, 0, 0.05);
  color: #4A5568;
  border: 1px solid rgba(0, 0, 0, 0.1);
}

.theme-dark .quick-action-btn.secondary {
  background: rgba(255, 255, 255, 0.05);
  color: #E2E8F0;
  border-color: rgba(255, 255, 255, 0.1);
}

.quick-action-btn.secondary:hover:not(:disabled) {
  background: rgba(0, 0, 0, 0.1);
  transform: translateY(-1px);
}

.btn-text {
  position: relative;
  z-index: 2;
}

/* 装饰效果 */
.follower-effects {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 1;
}

.effect-ring {
  position: absolute;
  border: 2px solid rgba(102, 126, 234, 0.4);
  border-radius: 50%;
  animation: breathe 2s infinite ease-in-out;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.effect-ring-1 {
  top: -4px;
  left: -4px;
  right: -4px;
  bottom: -4px;
  animation-delay: 0s;
}

.effect-ring-2 {
  top: -8px;
  left: -8px;
  right: -8px;
  bottom: -8px;
  animation-delay: 0.5s;
}

.follower-pointer-container.is-following .effect-ring {
  opacity: 1;
}

.effect-glow {
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  background: radial-gradient(
    circle,
    rgba(102, 126, 234, 0.15) 0%,
    transparent 70%
  );
  opacity: 0;
  transition: opacity 0.3s ease;
  animation: rotate 8s linear infinite;
}

.is-following .effect-glow {
  opacity: 1;
}

@keyframes breathe {
  0%, 100% {
    transform: scale(1);
    opacity: 0.6;
  }
  50% {
    transform: scale(1.1);
    opacity: 0.2;
  }
}

@keyframes rotate {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* 进出动画 */
.follower-pointer-enter-active {
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

.follower-pointer-leave-active {
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
}

.follower-pointer-enter-from {
  opacity: 0;
  transform: scale(0.9);
}

.follower-pointer-leave-to {
  opacity: 0;
  transform: scale(0.9);
}

/* 性能调节 - 减少运动偏好 */
@media (prefers-reduced-motion: reduce) {
  .following-pointer-container,
  .quick-action-btn,
  .effect-ring,
  .effect-glow,
  .progress-bar {
    transition: none !important;
    animation: none !important;
  }

  .progress-bar {
    transition: width 0.1s linear;
  }
}

/* 响应式适配 */
@media (max-width: 768px) {
  .following-pointer-container {
    max-width: 320px;
    min-width: 260px;
  }

  .follower-content-wrapper {
    gap: 0.5rem;
  }

  .follower-title {
    font-size: 1rem;
  }

  .meta-label,
  .meta-value {
    font-size: 0.8rem;
  }
}
</style>