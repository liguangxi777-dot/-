
<template>
  <div
    class="kanban-task"
    :data-task-id="task.id"
    :class="{
      'task-completed': isCompleted,
      'task-overdue': isOverdue,
      'task-today': isDueToday,
      'drag-active': isDragging
    }"
    :draggable="draggable"
    @dragstart="handleDragStart"
    @dragend="handleDragEnd"
    @dragover.prevent
    @drop="handleTaskDrop"
    @click="handleClick"
    @dblclick="handleDoubleClick"
    @mouseenter="handleMouseEnter"
    @mouseleave="handleMouseLeave"
    @mousemove="followingPointerState.throttledMove"
  >
    <div class="task-content">
      <!-- 任务头部：优先级指示器和完成按钮 -->
      <div class="task-header">
        <div class="task-priority"
          :class="'priority-' + task.priority"
          title="优先级"
          @click.stop="togglePriority"
        >
          <div class="priority-indicator"></div>
        </div>

        <button
          class="task-complete-btn"
          :class="{ completed: task.status === 'done' }"
          title="标记完成"
          @click.stop="toggleComplete"
        >
          <component :is="task.status === 'done' ? CheckCircleIcon : MinusCircleIcon"
            class="complete-icon"
          />
        </button>
      </div>

      <!-- 任务主体内容 -->
      <div class="task-main">
        <div class="task-title"
          :class="{ completed: task.status === 'done' }"
          @pointerdown="handleTitlePointerDown"
          @pointermove="handleTitlePointerMove"
          @pointerup="handleTitlePointerUp"
        >
          {{ task.title }}
        </div>

        <div v-if="task.description" class="task-description"
          :class="{ completed: task.status === 'done' }"
        >
          {{ truncatedDescription }}
        </div>

        <div v-if="task.tags && task.tags.length > 0" class="task-tags">
          <span
            v-for="tag in visibleTags"
            :key="tag"
            class="task-tag"
            :style="getTagStyle(tag)"
            @click.stop="handleTagClick(tag)"
          >
            {{ tag }}
          </span>
          <span
            v-if="hasMoreTags"
            class="tag-overflow"
            @click.stop="showAllTags.value = !showAllTags.value"
          >
            +{{ moreTagsCount }}
          </span>
        </div>
      </div>

      <!-- 任务底部：日期和操作 -->
      <div class="task-footer">
        <div v-if="task.dueDate" class="task-due-date"
          :class="dueDateClass"
          @click.stop
        >
          <component :is="getDueDateIcon" class="due-date-icon" />
          <span class="due-date-text">{{ formatDueDate }}</span>
          <span v-if="dueDateTooltip" class="due-date-tooltip">{{ dueDateTooltip }}</span>
        </div>

        <div class="task-meta">
          <span class="task-created">{{ formatCreatedDate }}</span>
          <span v-if="task.updatedAt !== task.createdAt" class="task-updated">(已修改)</span>
        </div>

        <div class="task-actions"
          v-if="showActions"
@mouseleave="showActions.value = false"
        >
          <button
            class="action-btn edit-btn"
            title="编辑任务"
            @click.stop="handleEdit"
          >
            <PencilIcon class="action-icon" />
          </button>

          <button
            class="action-btn delete-btn"
            title="删除任务"
            @click.stop="handleDelete"
          >
            <TrashIcon class="action-icon" />
          </button>

          <button
            v-if="task.status !== 'done'"
            class="action-btn move-btn"
            title="移动到其他列"
            @click.stop="showMoveMenu.value = !showMoveMenu.value"
          >
            <ArrowRightIcon class="action-icon" />
          </button>

          <!-- 移动到其他列的菜单 -->
          <div v-if="showMoveMenu" class="move-menu"
            @click.stop
          >
            <div class="move-menu-header">
              移动到：
              <button @click="showMoveMenu.value = false" class="close-btn">
                <XMarkIcon class="close-icon" />
              </button>
            </div>

            <div class="move-menu-content">
              <button
                v-for="column in availableColumns"
                :key="column.id"
                class="move-option"
                @click="moveToColumn(column)"
              >
                <span class="column-icon"
                  :style="{ backgroundColor: getColumnColor(column) }"
                >
                  {{ column.title.charAt(0) }}
                </span>
                {{ column.title }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 任务拖拽时的手柄 -->
    <div v-if="draggable"
      class="drag-handle"
      title="拖拽任务"
      @mousedown.prevent
      draggable="false"
    >
      <div class="handle-dots">
        <span class="handle-dot"></span>
        <span class="handle-dot"></span>
        <span class="handle-dot"></span>
      </div>
    </div>

    <!-- 拖拽时的视觉反馈 -->
    <div v-if="isDragging" class="drag-overlay"
      :style="{ opacity: dragOpacity }"
    >
      <div class="drag-feedback">
        <ArrowRightIcon class="drag-arrow" />
        <span class="drag-text">拖拽中...</span>
      </div>
    </div>
  </div>

  <!-- 跟随指针组件 -->
  <FollowingPointer
    v-if="followerVisible && followingPointerState.currentPosition.x > 0"
    :visible="followerVisible"
    :is-following="followingPointerState.isFollowing"
    :mouse-x="followingPointerState.currentPosition.x"
    :mouse-y="followingPointerState.currentPosition.y"
    :card-width="280"
    :card-height="200"
    :title="task.title"
    :description="task.description"
    :project-name="currentProject?.name"
    :due-date="task.dueDate"
    :status="task.status"
    :priority="task.priority"
    :tags="task.tags || []"
    :show-header="true"
    :show-extension="true"
    :show-details="true"
    :show-actions="false"
    theme="auto"
    size="medium"
    aria-label="任务详细信息跟随提示"
    @quick-action="handleQuickAction"
    @secondary-action="handleSecondaryAction"
  />
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useFollowingPointer } from '../../composables/useFollowingPointer'
import FollowingPointer from './FollowingPointer.vue'
import {
  CheckCircleIcon,
  MinusCircleIcon,
  PencilIcon,
  TrashIcon,
  ArrowRightIcon,
  XMarkIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  FlagIcon,
  CalendarDaysIcon
} from '@heroicons/vue/24/outline'
// Use MinusCircleIcon as the incomplete state icon to replace CircleIcon
import {
  formatDate, getDaysUntilDeadline, generateRandomColor
} from '../../utils/helpers'
import { TASK_STATUS, TASK_PRIORITY } from '../../utils/constants'
import { format } from 'date-fns'
import { zhCN } from 'date-fns/locale'

// 属性定义
const props = defineProps({
  task: {
    type: Object,
    required: true
  },
  column: {
    type: Object,
    required: true
  },
  index: {
    type: Number,
    default: 0
  },
  draggable: {
    type: Boolean,
    default: false
  },
  currentProject: {
    type: Object,
    default: null
  }
})

// 事件定义
const emit = defineEmits([
  'drag-start',
  'drag-end',
  'task-click',
  'task-edit',
  'task-delete',
  'task-complete',
  'task-move'
])

// 状态管理
const isDragging = ref(false)
const showActions = ref(false)
const showMoveMenu = ref(false)
const showAllTags = ref(false)
const hasLongPress = ref(false)

// 跟随指针状态
const followerVisible = ref(false)
const followerMousePos = ref({ x: 0, y: 0 })
const followerElementSize = ref({ width: 0, height: 0 })

// 跟随指针组合式
const followingPointerState = useFollowingPointer({
  springForce: 0.12,
  offsetX: -10,
  offsetY: -10,
  animationDuration: 250,
  respectReducedMotion: true
})

// 统计数据
const pointerStats = ref({
  startTime: 0,
  startX: 0,
  startY: 0,
  hasMoved: false
})

// 计算属性
const isCompleted = computed(() => props.task.status === 'done')

const isOverdue = computed(() => {
  if (!props.task.dueDate) return false
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const dueDate = new Date(props.task.dueDate)
  return dueDate < today && !isCompleted.value
})

const isDueToday = computed(() => {
  if (!props.task.dueDate) return false
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const dueDate = new Date(props.task.dueDate)
  if (dueDate < today) return false
  return dueDate.toDateString() === today.toDateString()
})

const truncatedDescription = computed(() => {
  const desc = props.task.description
  if (!desc) return ''
  return desc.length > 100 ? desc.substring(0, 100) + '...' : desc
})

const visibleTags = computed(() => {
  const tags = props.task.tags || []
  if (showAllTags.value) return tags
  return tags.slice(0, 3)
})

const hasMoreTags = computed(() => {
  const tags = props.task.tags || []
  return tags.length > 3 && !showAllTags.value
})

const moreTagsCount = computed(() => {
  const tags = props.task.tags || []
  return Math.max(0, tags.length - 3)
})

const formatDueDate = computed(() => {
  if (!props.task.dueDate) return ''
  return format(new Date(props.task.dueDate), 'MM月dd日', { locale: zhCN })
})

const dueDateTooltip = computed(() => {
  if (!props.task.dueDate) return ''
  const result = getDaysUntilDeadline(props.task.dueDate)
  return result ? result.text : ''
})

const dueDateClass = computed(() => {
  let classes = ['due-date']

  if (isOverdue.value) {
    classes.push('overdue')
  } else if (isDueToday.value) {
    classes.push('today')
  }

  return classes.join(' ')
})

const getDueDateIcon = computed(() => {
  if (isOverdue.value) return ExclamationTriangleIcon
  if (isDueToday.value) return FlagIcon
  return CalendarDaysIcon
})

const formatCreatedDate = computed(() => {
  if (!props.task.createdAt) return ''
  const created = new Date(props.task.createdAt)
  return format(created, 'M月d日', { locale: zhCN })
})

const dragOpacity = computed(() => {
  const distance = Math.min(isDragging.value ? 100 : 0, 100)
  return Math.max(0.1, 1 - (distance / 100) * 0.5)
})

const availableColumns = computed(() => {
  // 过滤掉当前列，提供移动选项
  // 这里应该有全局列配置的获取逻辑
  const allColumns = [
    { id: 'todo', title: '待办', status: 'todo' },
    { id: 'inProgress', title: '进行中', status: 'inProgress' },
    { id: 'done', title: '已完成', status: 'done' }
  ]

  return allColumns.filter(col => col.status !== props.task.status)
})

// 方法
function handleDragStart(event) {
  if (hasLongPress.value) return

  isDragging.value = true

  // 添加拖拽效果
  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData('task', JSON.stringify({
    id: props.task.id,
    title: props.task.title,
    status: props.task.status,
    priority: props.task.priority
  }))

  // 添加视觉反馈
  event.target.classList.add('drag-active')

  emit('drag-start', {
    event,
    task: props.task,
    index: props.index
  })
}

function handleDragEnd(event) {
  isDragging.value = false
  event.target.classList.remove('drag-active')

  emit('drag-end', {
    event,
    task: props.task,
    index: props.index
  })
}

function handleTaskDrop(event) {
  // 处理任务间的拖拽
  event.preventDefault()

  try {
    const otherTaskData = JSON.parse(event.dataTransfer.getData('task'))
    if (otherTaskData.id !== props.task.id) {
      // 这里可以处理任务顺序调整
      console.log('重新排序任务:', props.task.title, '和', otherTaskData.title)
    }
  } catch (error) {
    console.error('处理任务拖拽失败:', error)
  }
}

function handleClick(event) {
  if (hasLongPress.value) {
    hasLongPress.value = false
    return
  }

  // 检查是否是动作按钮点击
  const target = event.target
  if (target.closest('.task-actions')) return

  emit('task-click', props.task)
}

function handleDoubleClick() {
  emit('task-edit', props.task)
}

function handleMouseEnter() {
  showActions.value = true

  // 启动跟随指针
  if (followingPointerState.startFollowing && !isDragging.value) {
    followerVisible.value = true
    const taskElement = document.querySelector(`.kanban-task[data-task-id="${props.task.id}"]`)
    if (taskElement) {
      const rect = taskElement.getBoundingClientRect()
      followerElementSize.value = { width: rect.width, height: rect.height }
      followingPointerState.startFollowing()
    }
  }
}

function handleMouseLeave() {
  showActions.value = false
  showMoveMenu.value = false

  // 停止跟随指针
  if (followingPointerState.stopFollowing && !isDragging.value) {
    followerVisible.value = false
    followingPointerState.stopFollowing()
  }
}

function handleTitlePointerDown(event) {
  hasLongPress.value = false
  pointerStats.value = {
    startTime: Date.now(),
    startX: event.clientX,
    startY: event.clientY,
    hasMoved: false
  }
}

function handleTitlePointerMove(event) {
  if (!pointerStats.value.hasMoved) {
    const deltaX = Math.abs(event.clientX - pointerStats.value.startX)
    const deltaY = Math.abs(event.clientY - pointerStats.value.startY)

    if (deltaX > 10 || deltaY > 10) {
      pointerStats.value.hasMoved = true
    }
  }
}

function handleTitlePointerUp(event) {
  const pressDuration = Date.now() - pointerStats.value.startTime
  const hasMoved = pointerStats.value.hasMoved

  // 检测长按（500ms以上且没有移动）
  if (pressDuration > 500 && !hasMoved) {
    hasLongPress.value = true
    event.preventDefault()
showActions.value = true
  }
}

function handleEdit() {
  emit('task-edit', props.task)
showActions.value = false
}

function handleDelete() {
  emit('task-delete', props.task)
showActions.value = false
}

function togglePriority() {
  // 切换优先级：低 -> 中 -> 高 -> 紧急 -> 低
  const priorities = ['low', 'medium', 'high', 'urgent']
  const currentIndex = priorities.indexOf(props.task.priority)
  const newIndex = (currentIndex + 1) % priorities.length
  const newPriority = priorities[newIndex]

  emit('task-edit', {
    ...props.task,
    priority: newPriority
  })
}

function toggleComplete() {
  const newStatus = props.task.status === 'done' ? 'todo' : 'done'

  emit('task-complete', {
    ...props.task,
    status: newStatus,
    completedAt: newStatus === 'done' ? new Date().toISOString() : null
  })
}

function handleTagClick(tag) {
  // 这里可以实现标签筛选功能
  console.log('点击标签:', tag)
}

function moveToColumn(targetColumn) {
  emit('task-move', {
    task: props.task,
    newStatus: targetColumn.status,
    targetColumn: targetColumn.id
  })

showMoveMenu.value = false
}

// 跟随指针事件处理
function handleQuickAction(actionData) {
  console.log('快速操作触发了：', actionData)
  // 可以在这里打开任务详情或执行其他操作
  emit('task-edit', props.task)
}

function handleSecondaryAction(actionData) {
  console.log('次要操作触发了：', actionData)
  // 切换任务状态
  toggleComplete()
}

function getTagStyle(tag) {
  // 根据标签生成随机颜色
  const colors = [
    'bg-red-100 text-red-800',
    'bg-blue-100 text-blue-800',
    'bg-green-100 text-green-800',
    'bg-yellow-100 text-yellow-800',
    'bg-purple-100 text-purple-800',
    'bg-pink-100 text-pink-800',
    'bg-indigo-100 text-indigo-800',
    'bg-orange-100 text-orange-800',
    'bg-cyan-100 text-cyan-800',
    'bg-emerald-100 text-emerald-800'
  ]

  const hashCode = tag.split('').reduce((acc, char) => {
    return char.charCodeAt(0) + ((acc << 5) - acc)
  }, 0)

  const colorIndex = Math.abs(hashCode) % colors.length
  return colors[colorIndex]
}

function getColumnColor(column) {
  const statusColor = {
    todo: '#007AFF',
    inProgress: '#FF9500',
    done: '#34C759'
  }
  return statusColor[column.status] || '#007AFF'
}

// 鼠标事件监听
function setupEventListeners() {
  const taskElement = document.querySelector('.kanban-task:hover')
  if (taskElement) {
    taskElement.addEventListener('mouseup', handleMouseleaveTimeout)

    // 添加触摸支持
    taskElement.addEventListener('touchstart', handleTouchStart, { passive: false })
    taskElement.addEventListener('touchend', handleTouchEnd, { passive: false })
  }
}

function handleMouseleaveTimeout() {
  // 延迟隐藏动作菜单，允许点击
  setTimeout(() => {
showActions.value = false
  }, 300)
}

function handleTouchStart(event) {
  if (event.touches.length !== 1) return

  const touch = event.touches[0]
  pointerStats.value = {
    startTime: Date.now(),
    startX: touch.clientX,
    startY: touch.clientY,
    hasMoved: false
  }
}

function handleTouchEnd(event) {
  const pressDuration = Date.now() - pointerStats.value.startTime
  const hasMoved = pointerStats.value.hasMoved

  if (pressDuration > 500 && !hasMoved) {
    // 长按时触发的触摸结束
    event.preventDefault()
showActions.value = true
  }
}

// 生命周期的回调
onMounted(() => {
  setupEventListeners()
})

onUnmounted(() => {
  // 清理事件监听器
  document.removeEventListener('mouseup', handleMouseleaveTimeout)
  document.removeEventListener('touchstart', handleTouchStart)
  document.removeEventListener('touchend', handleTouchEnd)
})
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');

.kanban-task {
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(20px);
  border-radius: 12px;
  border: 1px solid rgba(229, 229, 234, 0.5);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  margin-bottom: 0.75rem;
  padding: 1rem;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  min-height: 4rem;
  touch-action: manipulation;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  user-select: none;
}

.kanban-task:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  border-color: rgba(0, 122, 255, 0.3);
}

.kanban-task.drag-active {
  opacity: 0.8;
  transform: rotate(2deg) scale(1.02);
  cursor: grabbing;
  box-shadow: 0 16px 48px rgba(0, 122, 255, 0.2);
  z-index: 1000;
}

.kanban-task.task-completed {
  background: rgba(52, 199, 89, 0.05);
  border-color: rgba(52, 199, 89, 0.2);
}

.kanban-task.task-completed:hover {
  border-color: rgba(52, 199, 89, 0.4);
}

.kanban-task.task-overdue .task-due-date {
  animation: pulseWarning 2s ease-in-out infinite;
}

.kanban-task.task-today .task-due-date {
  animation: pulseInfo 3s ease-in-out infinite;
}

@keyframes pulseWarning {
  0%, 100% { background: rgba(255, 59, 48, 0.1); }
  50% { background: rgba(255, 59, 48, 0.2); transform: scale(1.02); }
}

@keyframes pulseInfo {
  0%, 100% { background: rgba(255, 149, 0, 0.1); }
  50% { background: rgba(255, 149, 0, 0.15); }
}

.task-content {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  position: relative;
}

.task-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.task-priority {
  width: 4px;
  height: 100%;
  border-radius: 2px;
  position: absolute;
  left: -1px;
  top: 0;
  cursor: pointer;
  transition: all 0.2s ease;
}

.task-priority.priority-high {
  background: linear-gradient(180deg, #FF3B30 0%, #D51700 100%);
}

.task-priority.priority-medium {
  background: linear-gradient(180deg, #007AFF 0%, #0051D5 100%);
}

.task-priority.priority-low {
  background: linear-gradient(180deg, #34C759 0%, #28A745 100%);
}

.task-priority.priority-urgent {
  background: linear-gradient(180deg, #E60012 0%, #B0000A 100%);
  animation: pulseWarning 1.8s ease-in-out infinite;
}

.task-priority:hover {
  transform: translateX(-1px);
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2));
}

.priority-indicator {
  width: 4px;
  height: 100%;
  border-radius: 2px;
}

.task-complete-btn {
  background: none;
  border: none;
  padding: 0.25rem;
  border-radius: 50%;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  align-self: flex-start;
}

.task-complete-btn:hover {
  background: rgba(0, 122, 255, 0.1);
}

.task-complete-btn.completed .complete-icon {
  color: #34C759;
  filter: drop-shadow(0 2px 4px rgba(52, 199, 89, 0.3));
}

.complete-icon {
  width: 1.25rem;
  height: 1.25rem;
  color: #c1c1c1;
  transition: all 0.2s ease;
}

.task-main {
  flex: 1;
  min-width: 0;
  padding-left: 0.5rem;
}

.task-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: #1d1d1f;
  margin-bottom: 0.375rem;
  line-height: 1.3;
  word-wrap: break-word;
  transition: all 0.2s ease;
  cursor: grab;
  user-select: text;
  -webkit-user-select: text;
}

.task-title:hover {
  color: #007AFF;
}

.task-title.completed {
  text-decoration: line-through;
  color: #86868b;
  opacity: 0.8;
}

.task-title.completed:hover {
  color: #34C759;
}

.task-description {
  font-size: 0.875rem;
  color: #86868b;
  line-height: 1.4;
  margin-bottom: 0.75rem;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-wrap: break-word;
  transition: all 0.2s ease;
}

.task-description.completed {
  color: #b1b1b1;
}

.task-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  margin-bottom: 0.75rem;
}

.task-tag {
  padding: 0.25rem 0.5rem;
  border-radius: 6px;
  font-size: 0.75rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  border: 1px solid rgba(0, 0, 0, 0.1);
}

.task-tag:hover {
  transform: translateY(-1px);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15);
  filter: brightness(0.95);
}

.tag-overflow {
  padding: 0.25rem 0.5rem;
  border-radius: 6px;
  background: #f2f2f7;
  color: #86868b;
  font-size: 0.75rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  border: 1px solid #e5e5ea;
}

.tag-overflow:hover {
  background: #e8e8ed;
  color: #1d1d1f;
}

.task-footer {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
  padding-left: 0.5rem;
  margin-top: auto;
}

.task-due-date {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.375rem 0.625rem;
  border-radius: 8px;
  font-size: 0.75rem;
  font-weight: 500;
  transition: all 0.2s ease;
  cursor: pointer;
  position: relative;
}

.task-due-date.overdue {
  background: rgba(255, 59, 48, 0.1);
  color: #FF3B30;
  border: 1px solid rgba(255, 59, 48, 0.2);
}

.task-due-date.today {
  background: rgba(255, 149, 0, 0.1);
  color: #FF9500;
  border: 1px solid rgba(255, 149, 0, 0.2);
}

.task-due-date:not(.overdue):not(.today) {
  background: rgba(142, 142, 147, 0.1);
  color: #86868b;
  border: 1px solid transparent;
}

.task-due-date:hover .due-date-tooltip {
  opacity: 1;
  transform: translateY(0);
}

.due-date-icon {
  width: 0.875rem;
  height: 0.875rem;
}

.due-date-tooltip {
  position: absolute;
  bottom: 100%;
  left: 50%;
  transform: translateX(-50%) translateY(5px);
  background: rgba(0, 0, 0, 0.9);
  color: white;
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  font-size: 0.75rem;
  white-space: nowrap;
  opacity: 0;
  transition: all 0.2s ease;
  pointer-events: none;
  z-index: 10;
}

.task-meta {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  color: #86868b;
  font-size: 0.75rem;
}

.task-created,
.task-updated {
  white-space: nowrap;
}

.task-updated {
  color: #b1b1b1;
}

.task-actions {
  display: flex;
  align-items: center;
  gap: 0.125rem;
  margin-left: auto;
}

.action-btn {
  background: none;
  border: none;
  padding: 0.375rem;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #86868b;
}

.action-btn:hover {
  background: rgba(0, 0, 0, 0.05);
  transform: translateY(-1px);
}

.action-btn.edit-btn:hover {
  background: rgba(0, 122, 255, 0.1);
  color: #007AFF;
}

.action-btn.delete-btn:hover {
  background: rgba(255, 59, 48, 0.1);
  color: #FF3B30;
}

.action-btn.move-btn:hover {
  background: rgba(255, 149, 0, 0.1);
  color: #FF9500;
}

.action-icon {
  width: 1rem;
  height: 1rem;
}

/* 动作按钮悬停显示的移动菜单 */
.move-menu {
  position: absolute;
  top: 100%;
  right: 0;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(20px);
  border-radius: 12px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.15);
  border: 1px solid rgba(229, 229, 234, 0.5);
  min-width: 160px;
  z-index: 20;
  overflow: hidden;
  animation: slideInRight 0.2s ease;
}

@keyframes slideInRight {
  from {
    opacity: 0;
    transform: translateX(10px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.move-menu-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.75rem;
  font-size: 0.875rem;
  font-weight: 600;
  color: #1d1d1f;
  border-bottom: 1px solid #f2f2f7;
}

.close-btn {
  background: none;
  border: none;
  padding: 0.125rem;
  border-radius: 4px;
  color: #c1c1c1;
  cursor: pointer;
  transition: all 0.2s ease;
}

.close-btn:hover {
  background: #f2f2f7;
  color: #1d1d1f;
}

.close-icon {
  width: 1rem;
  height: 1rem;
}

.move-menu-content {
  padding: 0.5rem;
}

.move-option {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  width: 100%;
  padding: 0.75rem;
  border: none;
  background: none;
  font-size: 0.875rem;
  cursor: pointer;
  border-radius: 8px;
  transition: all 0.2s ease;
  color: #1d1d1f;
  text-align: left;
}

.move-option:hover {
  background: #f2f2f7;
}

.column-icon {
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 0.75rem;
  font-weight: 600;
}

/* 拖拽手柄 */
.drag-handle {
  position: absolute;
  left: 0.5rem;
  top: 50%;
  transform: translateY(-50%);
  opacity: 0;
  cursor: grab;
  user-select: none;
  -webkit-user-select: none;
  transition: opacity 0.2s ease;
  z-index: 1;
}

.kanban-task:hover .drag-handle {
  opacity: 0.6;
}

.drag-handle:active {
  cursor: grabbing;
}

.handle-dots {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.handle-dot {
  width: 3px;
  height: 3px;
  background: #86868b;
  border-radius: 50%;
}

/* 拖拽覆盖层 */
.drag-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(135deg, rgba(0, 122, 255, 0.1) 0%, rgba(0, 122, 255, 0.05) 100%);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(1px);
  z-index: 5;
  transition: opacity 0.3s ease;
}

.drag-feedback {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 1rem;
  background: rgba(255, 255, 255, 0.9);
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  animation: pulseDrag 1s ease-in-out infinite;
}

@keyframes pulseDrag {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
}

.drag-arrow {
  width: 1.5rem;
  height: 1.5rem;
  color: #007AFF;
  animation: bounceArrow 1s ease-in-out infinite;
}

@keyframes bounceArrow {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-5px); }
}

.drag-text {
  font-size: 0.875rem;
  font-weight: 500;
  color: #007AFF;
  text-align: center;
}

/* 触摸设备优化 */
@media (hover: none) and (pointer: coarse) {
  .task-actions {
    display: flex !important;
    opacity: 0.8;
  }

  .kanban-task:active {
    transform: scale(0.98);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }

  .drag-handle {
    opacity: 0.4;
  }
}

/* 响应式设计 */
@media (max-width: 768px) {
  .kanban-task {
    padding: 0.875rem;
    margin-bottom: 0.5rem;
    border-radius: 10px;
  }

  .task-title {
    font-size: 1rem;
  }

  .task-actions {
    position: static;
    opacity: 0.6;
  }

  .move-menu {
    width: 100%;
    min-width: auto;
  }
}

@media (max-width: 480px) {
  .task-description {
    font-size: 0.8125rem;
  }

  .task-tags {
    gap: 0.25rem;
  }

  .task-tag {
    padding: 0.1875rem 0.375rem;
    font-size: 0.6875rem;
  }
}

/* 深色模式支持 */
@media (prefers-color-scheme: dark) {
  .kanban-task {
    background: rgba(30, 30, 32, 0.95);
    border-color: #3a3a3c;
  }

  .kanban-task:hover {
    border-color: rgba(0, 122, 255, 0.4);
  }

  .kanban-task.task-completed {
    background: rgba(52, 199, 89, 0.08);
    border-color: rgba(52, 199, 89, 0.2);
  }

  .task-title {
    color: #f2f2f7;
  }

  .task-title.completed {
    color: #b1b1b1;
  }

  .task-title:hover {
    color: #007AFF;
  }

  .task-title.completed:hover {
    color: #34C759;
  }

  .task-description {
    color: #b1b1b1;
  }

  .task-description.completed {
    color: #999999;
  }

  .task-tag {
    border-color: rgba(255, 255, 255, 0.1);
  }

  .tag-overflow {
    background: #3a3a3c;
    border-color: #5a5a5d;
    color: #b1b1b1;
  }

  .task-meta {
    color: #b1b1b1;
  }

  .task-updated {
    color: #999999;
  }

  .move-menu {
    background: rgba(44, 44, 46, 0.95);
    border-color: #3a3a3c;
  }

  .move-menu-header {
    color: #f2f2f7;
    border-color: #3a3a3c;
  }

  .move-option {
    color: #f2f2f7;
  }

  .move-option:hover {
    background: #3a3a3c;
  }

  .quick-add-form {
    background: #3a3a3c;
    border-color: #5a5a5d;
  }

  .quick-title-input {
    background: #2c2c2e;
    border-color: #5a5a5d;
    color: #f2f2f7;
  }

  .cancel-btn {
    background: #3a3a3c;
    color: #b1b1b1;
  }

  .action-btn:hover {
    background: rgba(255, 255, 255, 0.05);
  }

  .empty-icon-svg {
    color: #5a5a5d;
  }

  .empty-text {
    color: #b1b1b1;
  }

  .drag-feedback {
    background: rgba(44, 44, 46, 0.9);
  }
}
</style>

<style>
/* 全局样式 - 任务拖拽增强 */
.drag-active {
  z-index: 999;
}

/* 快速删除确认 */
.task-shaking {
  animation: shake 0.5s ease-in-out;
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  10%, 30%, 50%, 70%, 90% { transform: translateX(-2px); }
  20%, 40%, 60%, 80% { transform: translateX(2px); }
}

/* 任务完成动画 */
.task-completing {
  animation: completeAnimation 0.5s ease-out;
}

@keyframes completeAnimation {
  0% {
    transform: scale(1);
    background: rgba(255, 255, 255, 0.95);
  }
  50% {
    transform: scale(1.05);
    background: rgba(52, 199, 89, 0.2);
  }
  100% {
    transform: scale(1);
    background: rgba(52, 199, 89, 0.05);
  }
}
</style>