<template>
  <div
    class="kanban-task"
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

        <LiquidButton
          variant="cool"
          size="icon"
          class="task-complete-btn"
          :class="{ completed: task.status === 'done' }"
          title="标记完成"
          @click.stop="toggleComplete"
        >
          <component :is="task.status === 'done' ? CheckCircleIcon : MinusCircleIcon"
            class="complete-icon w-5 h-5"
          />
        </LiquidButton>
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
          <LiquidButton
            class="action-btn edit-btn"
            variant="ghost"
            size="icon"
            title="编辑任务"
            @click.stop="handleEdit"
          >
            <PencilIcon class="action-icon w-4 h-4" />
          </LiquidButton>

          <LiquidButton
            class="action-btn delete-btn"
            variant="destructive"
            size="icon"
            title="删除任务"
            @click.stop="handleDelete"
          >
            <TrashIcon class="action-icon w-4 h-4" />
          </LiquidButton>

          <LiquidButton
            v-if="task.status !== 'done'"
            class="action-btn move-btn"
            variant="secondary"
            size="icon"
            title="移动到其他列"
            @click.stop="showMoveMenu.value = !showMoveMenu.value"
          >
            <ArrowRightIcon class="action-icon w-4 h-4" />
          </LiquidButton>

          <!-- 移动到其他列的菜单 -->
          <div v-if="showMoveMenu" class="move-menu"
            @click.stop
          >
            <div class="move-menu-header">
              移动到：
              <LiquidButton
                @click="showMoveMenu.value = false"
                variant="ghost"
                size="icon"
                class="close-btn"
              >
                <XMarkIcon class="close-icon w-4 h-4" />
              </LiquidButton>
            </div>

            <div class="move-menu-content">
              <LiquidButton
                v-for="column in availableColumns"
                :key="column.id"
                class="move-option"
                variant="ghost"
                @click="moveToColumn(column)"
              >
                <span class="column-icon"
                  :style="{ backgroundColor: getColumnColor(column) }"
                >
                  {{ column.title.charAt(0) }}
                </span>
                {{ column.title }}
              </LiquidButton>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import LiquidButton from '../ui/LiquidButton.vue'
import {
  CheckCircleIcon,
  MinusCircleIcon,
  PencilIcon,
  TrashIcon,
  ArrowRightIcon,
  XMarkIcon,
  CalendarDaysIcon,
  ClockIcon,
  ExclamationCircleIcon
} from '@heroicons/vue/24/outline'

// Props定义
const props = defineProps({
  task: {
    type: Object,
    required: true,
    default: () => ({})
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
    default: true
  }
})

// 事件定义
const emit = defineEmits([
  'drag-start',
  'drag-end',
  'task-click',
  'task-edit',
  'task-delete',
  'task-complete'
])

// 状态管理
const isDragging = ref(false)
const dragOffset = ref({ x: 0, y: 0 })
const showActions = ref(false)
const showMoveMenu = ref(false)
const showAllTags = ref(false)
const showFakeAnimation = ref(false)
const isPressed = ref(false)
const isHovered = ref(false)
const pointerStartTime = ref(0)
const pointerStartPos = ref({ x: 0, y: 0 })

// 计算属性
const isCompleted = computed(() => props.task.status === 'done')

const isOverdue = computed(() => {
  if (!props.task.dueDate) return false
  const dueDate = new Date(props.task.dueDate)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return dueDate < today
})

const isDueToday = computed(() => {
  if (!props.task.dueDate) return false
  const dueDate = new Date(props.task.dueDate)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)
  return dueDate >= today && dueDate < tomorrow
})

const truncatedDescription = computed(() => {
  if (!props.task.description) return ''
  const maxLength = 100
  return props.task.description.length > maxLength
    ? props.task.description.substring(0, maxLength) + '...'
    : props.task.description
})

const visibleTags = computed(() => {
  const maxTags = 3
  return showAllTags.value ? props.task.tags : props.task.tags?.slice(0, maxTags) || []
})

const hasMoreTags = computed(() => {
  const maxTags = 3
  return !showAllTags.value && props.task.tags?.length > maxTags
})

const moreTagsCount = computed(() => {
  const maxTags = 3
  return props.task.tags?.length - maxTags || 0
})

const formatDueDate = computed(() => {
  if (!props.task.dueDate) return ''
  const date = new Date(props.task.dueDate)
  const now = new Date()
  const diffTime = date - now
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

  if (diffDays === 0) return '今天'
  if (diffDays === 1) return '明天'
  if (diffDays === -1) return '昨天'
  if (diffDays > 0) return `${diffDays}天后`
  return `${Math.abs(diffDays)}天前`
})

const dueDateClass = computed(() => {
  if (isCompleted.value) return 'due-completed'
  if (isDueToday.value) return 'due-today'
  if (isOverdue.value) return 'due-overdue'
  return 'due-normal'
})

const dueDateTooltip = computed(() => {
  if (!props.task.dueDate) return ''
  const dueDate = new Date(props.task.dueDate)
  return formatDate(dueDate)
})

const getDueDateIcon = computed(() => {
  if (isCompleted.value) return CheckCircleIcon
  if (isOverdue.value) return ExclamationCircleIcon
  if (isDueToday.value) return ClockIcon
  return CalendarDaysIcon
})

const formatCreatedDate = computed(() => {
  if (!props.task.createdAt) return ''
  const createdDate = new Date(props.task.createdAt)
  const now = new Date()
  const diffTime = now - createdDate
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))

  if (diffDays === 0) {
    const diffHours = Math.floor(diffTime / (1000 * 60 * 60))
    if (diffHours === 0) {
      const diffMinutes = Math.floor(diffTime / (1000 * 60))
      return diffMinutes <= 0 ? '刚刚' : `${diffMinutes}分钟前`
    }
    return `${diffHours}小时前`
  }
  if (diffDays === 1) return '昨天'
  if (diffDays < 7) return `${diffDays}天前`
  return formatDate(createdDate)
})

const availableColumns = computed(() => {
  const allColumns = [
    { id: 'todo', title: '待办', status: 'todo', color: '#007AFF' },
    { id: 'inProgress', title: '进行中', status: 'inProgress', color: '#FF9500' },
    { id: 'done', title: '已完成', status: 'done', color: '#34C759' }
  ]
  return allColumns.filter(col => col.status !== props.task.status)
})

// 辅助函数
const formatDate = (date) => {
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })
}

const getTagStyle = (tag) => {
  const hash = tag.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
  const hue = hash % 360
  const saturation = 30 + (hash % 20)
  const lightness = 45 + (hash % 15)

  return {
    backgroundColor: `hsl(${hue}, ${saturation}%, 95%)`,
    color: `hsl(${hue}, ${saturation}%, ${lightness}%)`,
    borderColor: `hsl(${hue}, ${saturation}%, 90%)`
  }
}

const getColumnColor = (column) => {
  switch (column.status) {
    case 'todo': return '#007AFF'
    case 'inProgress': return '#FF9500'
    case 'done': return '#34C759'
    default: return '#8E8E93'
  }
}

// 事件处理函数定义
const handleClick = () => {
  emit('task-click', props.task)
}

const handleEdit = () => {
  emit('task-edit', props.task)
  showActions.value = false
  showMoveMenu.value = false
}

const handleDelete = () => {
  emit('task-delete', props.task)
  showActions.value = false
  showMoveMenu.value = false
}

const handleComplete = () => {
  emit('task-complete', props.task)
}

const toggleComplete = () => {
  const newStatus = props.task.status === 'done' ? 'todo' : 'done'
  emit('task-complete', { ...props.task, status: newStatus })
}

const togglePriority = () => {
  const priorities = ['low', 'medium', 'high']
  const currentIndex = priorities.indexOf(props.task.priority)
  const newPriority = priorities[(currentIndex + 1) % priorities.length]
  emit('task-edit', { ...props.task, priority: newPriority })
}

const moveToColumn = (targetColumn) => {
  emit('task-complete', {
    ...props.task,
    status: targetColumn.status,
    updatedAt: new Date().toISOString()
  })
  showMoveMenu.value = false
  showActions.value = false
}

const handleTagClick = (tag) => {
  // 触发筛选按标签的事件（需要在父组件中处理）
  emit('filter-by-tag', tag)
}

// 拖拽处理
const handleDragStart = (event) => {
  if (!props.draggable || event.button !== 0) return

  isDragging.value = true
  emit('drag-start', { event, task: props.task, column: props.column })

  // 添加拖拽视觉效果
  const dragImage = event.target.cloneNode(true)
  dragImage.style.opacity = '0.8'
  dragImage.style.transform = 'scale(1.05)'
  dragImage.classList.add('dragging')
  document.body.appendChild(dragImage)
  event.dataTransfer.setDragImage(dragImage, 0, 0)

  setTimeout(() => {
    if (dragImage.parentNode) {
      document.body.removeChild(dragImage)
    }
  }, 0)
}

const handleDragEnd = (event) => {
  isDragging.value = false
  emit('drag-end')
}

const handleTaskDrop = (event) => {
  event.preventDefault()
  event.stopPropagation()
}

// 鼠标指针处理
const handleTitlePointerDown = (event) => {
  pointerStartTime.value = Date.now()
  pointerStartPos.value = { x: event.clientX, y: event.clientY }
  isPressed.value = true
}

const handleTitlePointerMove = (event) => {
  if (!isPressed.value) return
  const currentPos = { x: event.clientX, y: event.clientY }
  const distance = Math.sqrt(
    Math.pow(currentPos.x - pointerStartPos.value.x, 2) +
    Math.pow(currentPos.y - pointerStartPos.value.y, 2)
  )

  const timeDiff = Date.now() - pointerStartTime.value
  if (distance > 5 || timeDiff > 200) {
    isPressed.value = false
  }
}

const handleTitlePointerUp = (event) => {
  const timeDiff = Date.now() - pointerStartTime.value
  const currentPos = { x: event.clientX, y: event.clientY }
  const distance = Math.sqrt(
    Math.pow(currentPos.x - pointerStartPos.value.x, 2) +
    Math.pow(currentPos.y - pointerStartPos.value.y, 2)
  )

  if (timeDiff < 200 && distance < 5) {
    // 短点击，不触发拖拽
    isPressed.value = false
  }
}

const handleMouseEnter = () => {
  showActions.value = true
  isHovered.value = true
  emit('mouseenter')
}

const handleMouseLeave = () => {
  // 使用延迟来避免快速移动时的闪烁
  setTimeout(() => {
    if (!showMoveMenu.value && !isPressed.value) {
      showActions.value = false
      showMoveMenu.value = false
    }
  }, 150)

  isHovered.value = false
  isPressed.value = false
  emit('mouseleave')
}

const handleDoubleClick = () => {
  isPressed.value = false
  emit('task-edit', props.task)
}

// 生命周期
onMounted(() => {
  // 初始化动画状态
  showFakeAnimation.value = false
})

// 暴露方法给父组件
defineExpose({
  task: props.task,
  isDragging,
  showActions,
  showMoveMenu
})
</script>

<style scoped>
/* 基础样式 */
.kanban-task {
  background: white;
  border: 1px solid #e5e5ea;
  border-radius: 12px;
  padding: 1rem;
  margin: 0.5rem 0;
  cursor: pointer;
  transition: all 0.2s ease;
  position: relative;
  user-select: none;
}

.kanban-task:hover {
  background: #f9f9fb;
  border-color: #d1d1d6;
  transform: translateY(-1px);
  box-shadow: 0 3px 12px rgba(0, 0, 0, 0.08);
}

.kanban-task.drag-active {
  opacity: 0.6;
  transform: scale(0.98) rotate(-1deg);
  cursor: grabbing;
}

/* 任务头部 */
.task-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.75rem;
}

.task-priority {
  cursor: pointer;
  padding: 0.25rem;
  border-radius: 50%;
  transition: all 0.2s ease;
}

.task-priority:hover {
  background: rgba(0, 0, 0, 0.05);
  transform: scale(1.1);
}

.priority-indicator {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  transition: all 0.2s ease;
}

.priority-high .priority-indicator {
  background: #ff3b30;
  box-shadow: 0 0 0 2px rgba(255, 59, 48, 0.2);
}

.priority-medium .priority-indicator {
  background: #ff9500;
  box-shadow: 0 0 0 2px rgba(255, 149, 0, 0.2);
}

.priority-low .priority-indicator {
  background: #34c759;
  box-shadow: 0 0 0 2px rgba(52, 199, 89, 0.2);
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
}

.complete-icon {
  width: 20px;
  height: 20px;
  transition: all 0.2s ease;
}

.task-complete-btn:hover .complete-icon {
  transform: scale(1.1);
}

.task-complete-btn.completed .complete-icon {
  color: #34c759;
}

/* 任务主体 */
.task-title {
  font-size: 0.95rem;
  font-weight: 500;
  color: #1d1d1f;
  margin-bottom: 0.5rem;
  line-height: 1.4;
  transition: all 0.2s ease;
}

.task-title.completed {
  text-decoration: line-through;
  color: #8e8e93;
}

.task-description {
  font-size: 0.85rem;
  color: #8e8e93;
  line-height: 1.4;
  margin-bottom: 0.5rem;
}

/* 任务标签 */
.task-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  margin-bottom: 0.75rem;
}

.task-tag {
  display: inline-flex;
  align-items: center;
  padding: 0.25rem 0.5rem;
  border-radius: 16px;
  font-size: 0.75rem;
  cursor: pointer;
  transition: all 0.2s ease;
  border: 1px solid transparent;
  font-weight: 500;
}

.task-tag:hover {
  transform: scale(1.05);
  filter: brightness(1.1);
}

.tag-overflow {
  display: inline-flex;
  align-items: center;
  padding: 0.25rem 0.5rem;
  background: #f2f2f7;
  color: #86868b;
  border-radius: 16px;
  font-size: 0.75rem;
  cursor: pointer;
  transition: all 0.2s ease;
  font-weight: 500;
}

.tag-overflow:hover {
  background: #e8e8ed;
}

/* 任务底部 */
.task-footer {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.task-due-date {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem 0.75rem;
  border-radius: 16px;
  font-size: 0.75rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  position: relative;
}

.due-date-icon {
  width: 14px;
  height: 14px;
}

.due-date-tooltip {
  position: absolute;
  bottom: 100%;
  left: 50%;
  transform: translateX(-50%);
  background: #1d1d1f;
  color: white;
  padding: 0.25rem 0.5rem;
  border-radius: 6px;
  font-size: 0.7rem;
  white-space: nowrap;
  opacity: 0;
  visibility: hidden;
  transition: all 0.2s ease;
  margin-bottom: 0.25rem;
}

.task-due-date:hover .due-date-tooltip {
  opacity: 1;
  visibility: visible;
}

.due-normal {
  background: #f2f2f7;
  color: #86868b;
}

.due-today {
  background: rgba(255, 149, 0, 0.1);
  color: #ff9500;
  border: 1px solid rgba(255, 149, 0, 0.2);
}

.due-overdue {
  background: rgba(255, 59, 48, 0.1);
  color: #ff3b30;
  border: 1px solid rgba(255, 59, 48, 0.2);
}

.due-completed {
  background: rgba(52, 199, 89, 0.1);
  color: #34c759;
  border: 1px solid rgba(52, 199, 89, 0.2);
}

.task-meta {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.75rem;
  color: #86868b;
  font-weight: 400;
}

.task-created, .task-updated {
  font-size: 0.7rem;
}

/* 任务操作区 */
.task-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem;
  margin-top: 1rem;
  background: rgba(245, 245, 247, 0.5);
  border-radius: 12px;
  border: 1px solid rgba(229, 229, 234, 0.3);
}

.action-btn {
  transition: all 0.2s ease;
  border-radius: 8px;
}

.action-icon {
  width: 16px;
  height: 16px;
}

/* 移动菜单 */
.move-menu {
  position: absolute;
  top: 0;
  right: 0;
  background: white;
  border: 1px solid #e5e5ea;
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12);
  padding: 1rem;
  z-index: 100;
  min-width: 200px;
  backdrop-filter: blur(20px);
}

.move-menu-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.75rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid #e5e5ea;
  font-size: 0.875rem;
  font-weight: 500;
  color: #1d1d1f;
}

.move-menu-content {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.move-option {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem;
  border: none;
  background: none;
  cursor: pointer;
  border-radius: 8px;
  transition: all 0.2s ease;
  width: 100%;
  text-align: left;
  font-size: 0.875rem;
  color: #1d1d1f;
}

.move-option:hover {
  background: #f9f9fb;
  transform: translateX(-2px);
}

.column-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  color: white;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .task-actions {
    flex-wrap: wrap;
    justify-content: center;
  }

  .move-menu {
    position: fixed;
    top: 50%;
    left: 1rem;
    right: 1rem;
    transform: translateY(-50%);
    min-width: auto;
    max-height: 70vh;
    overflow-y: auto;
  }
}

/* 深色模式 */
@media (prefers-color-scheme: dark) {
  .kanban-task {
    background: rgba(30, 30, 32, 0.9);
    border-color: #3a3a3c;
    color: #f2f2f7;
  }

  .kanban-task:hover {
    background: rgba(44, 44, 46, 0.9);
    border-color: #48484a;
  }

  .task-title {
    color: #f2f2f7;
  }

  .task-title.completed {
    color: #8e8e93;
  }

  .task-description {
    color: #8e8e93;
  }

  .task-due-date.due-normal {
    background: rgba(58, 58, 60, 0.8);
    color: #b1b1b1;
  }

  .task-meta {
    color: #b1b1b1;
  }

  .task-actions {
    background: rgba(58, 58, 60, 0.3);
    border-color: rgba(84, 84, 86, 0.3);
  }

  .move-menu {
    background: rgba(44, 44, 46, 0.95);
    border-color: #3a3a3c;
    color: #f2f2f7;
  }

  .move-menu-header {
    border-color: #3a3a3c;
    color: #f2f2f7;
  }

  .move-option {
    color: #f2f2f7;
  }

  .move-option:hover {
    background: rgba(58, 58, 60, 0.8);
  }

  .tag-overflow {
    background: #3a3a3c;
    color: #8e8e93;
  }

  .tag-overflow:hover {
    background: #48484a;
  }
}
</style>

<style>
/* 拖拽时的特殊样式 */
.dragging {
  position: fixed !important;
  top: 0;
  left: 0;
  opacity: 0.8;
  z-index: 1000;
  pointer-events: none;
  transform: rotate(-2deg) scale(1.02);
  box-shadow: 0 12px 48px rgba(0, 0, 0, 0.2);
}
</style>