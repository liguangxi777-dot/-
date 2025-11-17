<template>
  <div
    class="kanban-column"
    :class="{
      'drag-over': isDragOver,
      'collapsed': isCollapsed
    }"
    @dragover.prevent="handleDragOver"
    @dragleave="handleDragLeave"
    @drop="handleDrop"
  >
    <div class="column-header">
      <div class="column-info"
        @click="toggleCollapse"
        role="button"
        :aria-expanded="!isCollapsed"
        :aria-label="`展开/收起${column.title}`"
      >
        <div class="column-indicator"
          :style="{ backgroundColor: columnColor }"
        ></div>

        <div class="column-title">
          <span class="column-name"
            :style="{ color: columnColor }"
          >{{ column.title }}</span>
          <span class="task-count" :class="{ 'pulse': hasNewTasks }">{{ filteredTasks.length }}</span>
        </div>
        <ChevronDownIcon
          class="collapse-icon"
          :class="{ 'collapsed': isCollapsed }"
        />
      </div>

      <div class="column-actions">
        <input
          v-if="isEditingTitle"
          v-model="editedTitle"
          ref="titleInput"
          type="text"
          class="title-input"
          @keyup.enter="saveTitleEdit"
          @keyup.esc="cancelTitleEdit"
          @blur="saveTitleEdit"
        />

        <button
          v-if="!isEditingTitle"
          @click="handleEditTitle"
          class="action-btn edit-btn"
          title="编辑列标题"
          :class="{ 'active': editingColumn === column.id }"
        >
          <PencilIcon class="action-icon" />
        </button>

        <button
          @click="handleAddTask"
          class="action-btn add-btn"
          title="在此列添加任务"
          :class="{ 'active': showQuickAdd }"
        >
          <PlusIcon class="action-icon" />
        </button>

        <button
          @click="showMoreMenu = !showMoreMenu"
          class="action-btn more-btn"
          title="更多操作"
          :class="{ 'active': showMoreMenu }"
        >
          <EllipsisVerticalIcon class="action-icon" />
        </button>
      </div>
    </div>

    <!-- 更多操作菜单 -->
    <Teleport to="body">
      <Transition name="fade">
        <div
          v-if="showMoreMenu"
          ref="menuContainer"
          class="more-menu"
          :style="menuPosition"
        >
          <div class="menu-header">
            <span class="menu-title">{{ column.title }}</span>
            <button @click="showMoreMenu = false" class="close-btn">
              <XMarkIcon class="close-icon" />
            </button>
          </div>

          <div class="menu-content">
            <button @click="handleSortTasks('priority')" class="menu-item">
              <ArrowUpIcon class="menu-icon" /> 按优先级排序
            </button>
            <button @click="handleSortTasks('dueDate')" class="menu-item">
              <CalendarDaysIcon class="menu-icon" /> 按日期排序
            </button>
            <button @click="handleSortTasks('alphabet')" class="menu-item">
              <Bars3Icon class="menu-icon" /> 按标题排序
            </button>

            <div class="menu-divider"></div>

            <button @click="handleFilterByPriority('high')" class="menu-item"
              :class="{ 'active': columnFilter.priority === 'high' }"
            >
              <FlagIcon class="menu-icon" /> 只看高优先级
            </button>
            <button @click="handleFilterByPriority('medium')" class="menu-item"
              :class="{ 'active': columnFilter.priority === 'medium' }"
            >
              <MinusIcon class="menu-icon" /> 只看中优先级
            </button>
            <button @click="handleFilterByPriority('low')" class="menu-item"
              :class="{ 'active': columnFilter.priority === 'low' }"
            >
              <AdjustmentsVerticalIcon class="menu-icon" /> 只看低优先级
            </button>

            <button @click="handleClearFilter" class="menu-item clear"
              v-if="columnFilter.priority"
            >
              <FunnelIcon class="menu-icon" /> 清除筛选
            </button>

            <div class="menu-divider"></div>

            <button @click="handleDuplicateColumn" class="menu-item"
            >
              <DocumentDuplicateIcon class="menu-icon" /> 复制此列
            </button>
            <button @click="handleClearColumn" class="menu-item danger"
            >
              <TrashIcon class="menu-icon" /> 清空任务
            </button>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- 收起状态显示 -->
    <div v-if="isCollapsed" class="collapsed-info">
      <div class="collapsed-tasks"
        title="点击查看摘要"
        @click.stop="showTaskSummary = !showTaskSummary"
      >
        <div
          v-for="(task, index) in filteredTasks.slice(0, 3)"
          :key="task.id"
          class="collapsed-task-indicator"
          :class="{
            'overdue': isTaskOverdue(task),
            'today': isTaskDueToday(task),
            'completed': task.status === 'done',
            'high': task.priority === 'high',
            'medium': task.priority === 'medium',
            'low': task.priority === 'low'
          }"
          :title="task.title"
        >
          {{ task.title.charAt(0) }}
        </div>
        <div v-if="filteredTasks.length > 3" class="more-tasks"
        >+{{ filteredTasks.length - 3 }}</div>
      </div>
    </div>

    <!-- 任务列表 -->
    <div v-else class="column-tasks"
      @dragover.prevent="handleDragOver"
      @dragenter="handleDragEnter"
      @dragover="handleDragOver"
      @drop="handleDrop"
    >
      <div class="column-content">
        <TransitionGroup
          name="task-move"
          tag="div"
          class="task-list"
          @before-enter="beforeTaskEnter"
          @enter="taskEnter"
          @leave="taskLeave"
        >
          <KanbanTask
            v-for="(task, index) in sortedTasks"
            :key="task.id"
            :task="task"
            :column="column"
            :index="index"
            :draggable="true"
            @drag-start="handleTaskDragStart"
            @drag-end="handleTaskDragEnd"
            @task-click="handleTaskClick"
            @task-edit="handleTaskEdit"
            @task-delete="handleTaskDelete"
            @task-move="handleTaskMove"
          />
        </TransitionGroup>

        <!-- 快速添加区域 -->
        <div v-if="showQuickAdd" class="quick-add-section"
          @click="focusQuickAddInput"
        >
          <div class="quick-add-form"
          >
            <input
              v-model="quickAddTitle"
              ref="quickAddInput"
              type="text"
              class="quick-add-input"
              placeholder="输入任务标题，按Enter添加..."
              @keyup.enter="handleQuickAddSubmit"
              @keyup.esc="cancelQuickAdd"
              @blur="handleQuickAddBlur"
            />

            <div class="quick-add-actions"
            >
              <button @click="handleQuickAddSubmit" class="quick-add-btn"
                :disabled="!quickAddTitle.trim()"
              >
                <CheckIcon class="icon" />
              </button>
              <button @click="cancelQuickAdd" class="quick-cancel-btn"
              >
                <XMarkIcon class="icon" />
              </button>
            </div>
          </div>
        </div>

        <!-- 拖拽提示 -->
        <div v-if="isDragOver" class="column-drop-zone"
          @dragover.prevent="handleDragOver"
          @drop="handleDrop"
        >
          <div class="drop-hint"
          >
            <HandRaisedIcon class="drop-icon" />
            <span class="drop-text">释放到 {{ column.title }}</span>
            <ArrowDownIcon class="drop-arrow" />
          </div>
        </div>
      </div>
    </div>

    <!-- 展开/收起状态切换平滑过渡 -->
    <Transition name="collapse">
      <div v-if="isCollapsed" class="column-summary"
        @click="toggleCollapse"
        title="展开列"
      >
        <div class="summary-stats">
          <span class="stat-item overdue"
            v-if="overdueTasksCount > 0"
            title="逾期任务"
          >{{ overdueTasksCount }}</span>
          <span class="stat-item due-today"
            v-if="dueTodayTasksCount > 0"
            title="今日到期"
          >{{ dueTodayTasksCount }}</span>
          <span class="stat-item completed"
            v-if="completedTasksCount > 0"
            title="已完成任务"
          >{{ completedTasksCount }}</span>
          <span class="stat-item total"
            title="总任务数"
          >{{ filteredTasks.length }}</span>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, onMounted, onUnmounted, inject } from 'vue'
import KanbanTask from './KanbanTask.vue'
import {
  ChevronDownIcon,
  PlusIcon,
  PencilIcon,
  EllipsisVerticalIcon,
  ArrowUpIcon,
  CalendarDaysIcon,
  Bars3Icon,
  FlagIcon,
  MinusIcon,
  AdjustmentsVerticalIcon,
  FunnelIcon,
  DocumentDuplicateIcon,
  TrashIcon,
  XMarkIcon,
  HandRaisedIcon,
  ArrowDownIcon
} from '@heroicons/vue/24/outline'
import {
  CheckIcon
} from '@heroicons/vue/24/solid'

// 属性和事件
const props = defineProps({
  column: {
    type: Object,
    required: true
  },
  tasks: {
    type: Array,
    default: () => []
  },
  editingColumn: {
    type: String,
    default: null
  }
})

const emit = defineEmits([
  'task-click',
  'task-edit',
  'task-delete',
  'task-move',
  'column-update',
  'column-drop',
  'add-task'
])

// 依赖注入
const dataService = inject('dataService')

// 状态管理
const isCollapsed = ref(props.column.collapsed || false)
const isEditingTitle = ref(false)
const editedTitle = ref('')
const showQuickAdd = ref(false)
const showMoreMenu = ref(false)
const quickAddTitle = ref('')
const hasNewTasks = ref(false)
const isDragOver = ref(false)

// 列过滤状态
const columnFilter = ref({
  priority: null,
  sortBy: null,
  sortOrder: 'asc'
})

// 计算属性
const columnColor = computed(() => {
  const statusColors = {
    todo: '#007AFF',
    inProgress: '#FF9500',
    done: '#34C759'
  }
  return statusColors[props.column.status] || '#007AFF'
})

const filteredTasks = computed(() => {
  let tasks = [...props.tasks]

  // 应用优先级筛选
  if (columnFilter.value.priority) {
    tasks = tasks.filter(task => task.priority === columnFilter.value.priority)
  }

  return tasks
})

const sortedTasks = computed(() => {
  const tasks = [...filteredTasks.value]
  const { sortBy, sortOrder } = columnFilter.value

  if (!sortBy) return tasks

  tasks.sort((a, b) => {
    let aValue = a[sortBy]
    let bValue = b[sortBy]

    // 处理日期字段
    if (sortBy === 'dueDate' || sortBy === 'createdAt' || sortBy === 'updatedAt') {
      aValue = aValue ? new Date(aValue) : new Date(0)
      bValue = bValue ? new Date(bValue) : new Date(0)
    }

    // 处理优先级字段
    if (sortBy === 'priority') {
      const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 }
      aValue = priorityOrder[aValue] || 0
      bValue = priorityOrder[bValue] || 0
    }

    // 处理标题字段
    if (sortBy === 'title') {
      aValue = aValue.toLowerCase()
      bValue = bValue.toLowerCase()
    }

    // 比较和排序
    let result = 0
    if (aValue < bValue) result = -1
    if (aValue > bValue) result = 1

    return sortOrder === 'desc' ? -result : result
  })

  return tasks
})

const completedTasksCount = computed(() => {
  return filteredTasks.value.filter(task => task.status === 'done').length
})

const overdueTasksCount = computed(() => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return filteredTasks.value.filter(task => {
    if (!task.dueDate || task.status === 'done') return false
    const dueDate = new Date(task.dueDate)
    return dueDate < today
  }).length
})

const dueTodayTasksCount = computed(() => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return filteredTasks.value.filter(task => {
    const dueDate = new Date(task.dueDate)
    return dueDate.getTime() === today.getTime() && task.status !== 'done'
  }).length
})

const menuPosition = computed(() => {
  // 计算菜单位置，避免超出屏幕边界
  if (!showMoreMenu.value) return {}

  return {
    top: '100%',
    left: '0',
    'z-index': 1000
  }
})

// 方法
function toggleCollapse() {
  isCollapsed.value = !isCollapsed.value

  // 更新列配置
  emit('column-update', {
    ...props.column,
    collapsed: isCollapsed.value
  })

  // 如果是移动端，自动聚焦到首个任务
  if (window.innerWidth <= 768 && !isCollapsed.value) {
    nextTick(() => {
      const firstTask = document.querySelector('.kanban-task')
      firstTask?.focus()
    })
  }
}

function handleEditTitle() {
  isEditingTitle.value = true
  editedTitle.value = props.column.title

  nextTick(() => {
    const input = document.querySelector('.title-input')
    if (input) {
      input.focus()
      input.select()
    }
  })

  // 通知父组件
  emit('column-update', { ...props.column, isEditing: true })
}

function saveTitleEdit() {
  if (editedTitle.value.trim() !== props.column.title) {
    // 保存新的列标题
    emit('column-update', {
      ...props.column,
      title: editedTitle.value.trim()
    })
  }
  isEditingTitle.value = false
}

function cancelTitleEdit() {
  isEditingTitle.value = false
  editedTitle.value = props.column.title
}

function handleAddTask() {
  showQuickAdd.value = true
  quickAddTitle.value = ''

  nextTick(() => {
    const input = document.querySelector('.quick-add-input')
    if (input) {
      input.focus()
    }
  })
}

function handleQuickAddSubmit() {
  if (!quickAddTitle.value.trim()) return

  const taskData = {
    title: quickAddTitle.value.trim(),
    description: '',
    priority: 'medium',
    status: props.column.status,
    dueDate: null,
    tags: []
  }

  emit('add-task', { task: taskData, column: props.column })

  // 添加新任务时的视觉反馈
  hasNewTasks.value = true
  setTimeout(() => {
    hasNewTasks.value = false
  }, 2000)

  cancelQuickAdd()
}

function handleQuickAddBlur(event) {
  // 延迟处理，避免点击其他按钮时意外取消
  setTimeout(() => {
    if (document.activeElement?.closest('.quick-add-actions')) return
    cancelQuickAdd()
  }, 150)
}

function cancelQuickAdd() {
  showQuickAdd.value = false
  quickAddTitle.value = ''
}

function focusQuickAddInput() {
  const input = document.querySelector('.quick-add-input')
  if (input) {
    input.focus()
  }
}

// 拖拽处理
function handleDragOver(event) {
  if (!draggedTask.value) return

  event.preventDefault()
  isDragOver.value = true

  // 自动展开收起的列
  if (isCollapsed.value) {
    toggleCollapse()
  }
}

function handleDragEnter(event) {
  isDragOver.value = true
}

function handleDragLeave(event) {
  // 只有当鼠标真正离开列区域时才清除拖拽状态
  const rect = event.currentTarget.getBoundingClientRect()
  const x = event.clientX
  const y = event.clientY
  const buffer = 20

  if (x < rect.left - buffer || x > rect.right + buffer || y < rect.top - buffer || y > rect.bottom + buffer) {
    isDragOver.value = false
  }
}

function handleDrop(event) {
  isDragOver.value = false
  emit('column-drop', { event, targetColumn: props.column })
}

// 任务事件处理
function handleTaskDragStart(payload) {
  draggedTask.value = payload.task
  emit('drag-start', { ...payload, column: props.column })
}

function handleTaskDragEnd(payload) {
  draggedTask.value = null
  emit('drag-end', { ...payload, column: props.column })
}

function handleTaskClick(task) {
  emit('task-click', task)
}

function handleTaskEdit(task) {
  emit('task-edit', task)
}

function handleTaskDelete(task) {
  emit('task-delete', task)
}

function handleTaskMove(payload) {
  emit('task-move', {
    ...payload,
    sourceColumn: props.column,
    targetColumn: props.column
  })
}

// 列操作
function handleSortTasks(sortBy) {
  const newSortOrder = columnFilter.value.sortBy === sortBy && columnFilter.value.sortOrder === 'asc' > 'desc' : 'asc'

  columnFilter.value.sortBy = sortBy
  columnFilter.value.sortOrder = newSortOrder

  // 关闭更多菜单
  showMoreMenu.value = false

  // 添加视觉反馈
  hasNewTasks.value = true
  setTimeout(() => {
    hasNewTasks.value = false
  }, 1000)
}

function handleFilterByPriority(priority) {
  columnFilter.value.priority = columnFilter.value.priority === priority ? null : priority
  showMoreMenu.value = false
}

function handleClearFilter() {
  columnFilter.value.priority = null
  showMoreMenu.value = false
}

function handleDuplicateColumn() {
  // 复制列的操作
  emit('column-update', {
    ...props.column,
    id: generateUniqueId(), // 需要工具函数生成新ID
    title: `${props.column.title} (副本)`
  })
  showMoreMenu.value = false
}

function handleClearColumn() {
  if (confirm(`确定要清空"${props.column.title}"中的所有任务吗？此操作不可恢复。`)) {
    // 清空任务逻辑
    // 这里需要调用数据服务删除所有任务
  }
  showMoreMenu.value = false
}

// 工具函数
function isTaskOverdue(task) {
  if (!task.dueDate || task.status === 'done') return false
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const dueDate = new Date(task.dueDate)
  return dueDate < today
}

function isTaskDueToday(task) {
  if (!task.dueDate) return false
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const dueDate = new Date(task.dueDate)
  return dueDate.getTime() === today.getTime() && task.status !== 'done'
}

function generateUniqueId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2)
}

// 动画效果
function beforeTaskEnter(el) {
  el.style.opacity = '0'
  el.style.transform = 'translateY(20px)'
}

function taskEnter(el, done) {
  el.offsetHeight
  el.style.transition = 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
  el.style.opacity = '1'
  el.style.transform = 'translateY(0)'
  setTimeout(done, 300)
}

function taskLeave(el, done) {
  el.style.transition = 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
  el.style.opacity = '0'
  el.style.transform = 'translateY(-20px)'
  setTimeout(done, 300)
}

// 全局拖拽状态
const draggedTask = ref(null)

// 处理外部点击
function handleOutsideClick(event) {
  const menu = document.querySelector('.more-menu')
  const button = document.querySelector('.more-btn.active')

  if ((menu && !menu.contains(event.target)) || && (button && !button.contains(event.target))) {
    showMoreMenu.value = false
  }
}

// 生命周期函数
onMounted(() => {
  document.addEventListener('click', handleOutsideClick)
  document.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  document.removeEventListener('click', handleOutsideClick)
  document.removeEventListener('keydown', handleKeydown)
})

function handleKeydown(event) {
  // ESC 关闭菜单
  if (event.key === 'Escape') {
    showMoreMenu.value = false
    showQuickAdd.value = false
  }

  // Ctrl/Cmd + D 添加任务
  if ((event.ctrlKey || event.metaKey) && event.key === 'd') {
    event.preventDefault()
    handleAddTask()
  }
}
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');

.kanban-column {
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(20px);
  border-radius: 16px;
  border: 1px solid rgba(229, 229, 234, 0.5);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  display: flex;
  flex-direction: column;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  min-width: 280px;
  max-width: 400px;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
}

.kanban-column:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 40px rgba(0, 0, 0, 0.12);
  border-color: rgba(0, 122, 255, 0.3);
}

.kanban-column.drag-over {
  border-color: #007AFF;
  background: rgba(0, 122, 255, 0.05);
  transform: scale(1.02);
}

.kanban-column.collapsed {
  max-width: 80px;
  min-width: 80px;
  border-radius: 12px;
}

.column-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 1.25rem;
  border-bottom: 1px solid rgba(229, 229, 234, 0.5);
  background: rgba(255, 255, 255, 0.7);
  border-radius: 16px 16px 0 0;
  backdrop-filter: blur(20px);
}

.kanban-column.collapsed .column-header {
  border-radius: 12px;
  padding: 0.875rem 1rem;
  writing-mode: vertical-rl;
  text-orientation: mixed;
  flex-direction: column;
  min-height: 200px;
}

.column-info {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  user-select: none;
  cursor: pointer;
  flex: 1;
  min-width: 0;
  transition: all 0.2s ease;
}

.column-info:hover {
  transform: translateX(2px);
}

.kanban-column.collapsed .column-info {
  flex-direction: column;
  writing-mode: vertical-rl;
  text-orientation: mixed;
  gap: 0.5rem;
  padding: 0.5rem 0;
}

.column-indicator {
  width: 4px;
  height: 24px;
  border-radius: 2px;
  flex-shrink: 0;
  transition: all 0.2s ease;
}

.column-info:hover .column-indicator {
  width: 6px;
}

.kanban-column.collapsed .column-indicator {
  width: 24px;
  height: 4px;
  margin-bottom: 0.5rem;
}

.column-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex: 1;
  min-width: 0;
}

.column-name {
  font-size: 1.125rem;
  font-weight: 600;
  margin-right: 0.5rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: all 0.2s ease;
}

.kanban-column.collapsed .column-name {
  writing-mode: vertical-rl;
  text-orientation: mixed;
  margin-right: 0;
  margin-bottom: 0.5rem;
  font-size: 0.875rem;
  max-height: 60px;
}

.task-count {
  background: #f2f2f7;
  color: #86868b;
  font-size: 0.875rem;
  font-weight: 500;
  padding: 0.25rem 0.5rem;
  border-radius: 8px;
  min-width: 1.5rem;
  text-align: center;
  flex-shrink: 0;
  transition: all 0.3s ease;
}

.task-count.pulse {
  animation: pulseCount 0.6s cubic-bezier(0.4, 0, 0.2, 1);
}

@keyframes pulseCount {
  0% { transform: scale(1); }
  30% { transform: scale(1.2); }
  100% { transform: scale(1); }
}

.kanban-column.collapsed .task-count {
  writing-mode: horizontal-tb;
  margin-top: 0.5rem;
  padding: 0.125rem 0.25rem;
  font-size: 0.75rem;
}

.collapse-icon {
  width: 1.125rem;
  height: 1.125rem;
  color: #86868b;
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  flex-shrink: 0;
}

.collapse-icon.collapsed {
  transform: rotate(-90deg);
}

.kanban-column.collapsed .collapse-icon {
  margin-left: 0;
  transform: rotate(90deg);
  margin-top: 0.5rem;
}

.column-actions {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.title-input {
  background: white;
  border: 2px solid #007AFF;
  border-radius: 8px;
  padding: 0.5rem;
  font-size: 1.125rem;
  font-weight: 600;
  color: #1d1d1f;
  outline: none;
  width: 100%;
  margin-right: 0.5rem;
  transition: all 0.2s ease;
  box-shadow: 0 2px 8px rgba(0, 122, 255, 0.2);
}

.title-input:focus {
  border-color: #0051D5;
  box-shadow: 0 4px 16px rgba(0, 122, 255, 0.3);
}

.action-btn {
  background: none;
  border: none;
  padding: 0.5rem;
  border-radius: 8px;
  color: #86868b;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 2.25rem;
  min-height: 2.25rem;
}

.action-btn:hover {
  background: rgba(0, 122, 255, 0.1);
  color: #007AFF;
}

.action-btn.active {
  background: rgba(0, 122, 255, 0.15);
  color: #007AFF;
}

.kanban-column.collapsed .action-btn {
  min-width: 1.75rem;
  min-height: 1.75rem;
  padding: 0.375rem;
}

.collapsed-info {
  padding: 1rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 120px;
}

.collapsed-tasks {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  align-items: center;
  cursor: pointer;
  transition: all 0.2s ease;
  padding: 0.5rem;
  border-radius: 8px;
}

.collapsed-tasks:hover {
  background: rgba(0, 122, 255, 0.05);
}

.collapsed-task-indicator {
  width: 2rem;
  height: 2rem;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.875rem;
  font-weight: 600;
  color: white;
  transition: all 0.2s ease;
  position: relative;
  cursor: default;
  animation: fadeInDown 0.3s ease;
}

@keyframes fadeInDown {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.collapsed-task-indicator.overdue {
  background: linear-gradient(135deg, #FF3B30 0%, #D51700 100%);
}

.collapsed-task-indicator.today {
  background: linear-gradient(135deg, #FF9500 0%, #CC7500 100%);
}

.collapsed-task-indicator.completed {
  background: linear-gradient(135deg, #34C759 0%, #28A745 100%);
}

.collapsed-task-indicator.high {
  background: linear-gradient(135deg, #FF3B30 0%, #D51700 100%);
  box-shadow: 0 2px 8px rgba(255, 59, 48, 0.3);
}

.collapsed-task-indicator.medium {
  background: linear-gradient(135deg, #007AFF 0%, #0051D5 100%);
  box-shadow: 0 2px 8px rgba(0, 122, 255, 0.3);
}

.collapsed-task-indicator.low {
  background: linear-gradient(135deg, #34C759 0%, #28A745 100%);
  box-shadow: 0 2px 8px rgba(52, 199, 89, 0.3);
}

.collapsed-task-indicator::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  border-radius: 50%;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.3) 0%, transparent 100%);
  opacity: 0.5;
}

.more-tasks {
  font-size: 0.75rem;
  color: #86868b;
  font-weight: 500;
  background: #f2f2f7;
  border-radius: 8px;
  padding: 0.125rem 0.375rem;
  min-width: 2rem;
  text-align: center;
}

.column-tasks {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  position: relative;
}

.column-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.task-list {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 0.75rem 0.5rem;
  min-height: 100px;
}

.task-list::-webkit-scrollbar {
  width: 4px;
}

.task-list::-webkit-scrollbar-track {
  background: transparent;
}

.task-list::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.1);
  border-radius: 2px;
}

.task-list::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 0, 0, 0.2);
}

.column-summary {
  padding: 1rem 0.5rem;
  background: rgba(255, 255, 255, 0.5);
  border-radius: 0 0 16px 16px;
  cursor: pointer;
  transition: all 0.2s ease;
  border-top: 1px solid rgba(229, 229, 234, 0.3);
}

.summary-stats {
  display: flex;
  justify-content: space-around;
  align-items: center;
  padding: 0.5rem;
  background: rgba(255, 255, 255, 0.8);
  border-radius: 12px;
  border: 1px solid rgba(229, 229, 234, 0.3);
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.125rem;
  padding: 0.25rem;
  min-width: 2rem;
  font-size: 0.75rem;
  font-weight: 600;
  border-radius: 6px;
  transition: all 0.2s ease;
  cursor: default;
}

.stat-item.overdue { color: #FF3B30; background: rgba(255, 59, 48, 0.1); }
.stat-item.due-today { color: #FF9500; background: rgba(255, 149, 0, 0.1); }
.stat-item.completed { color: #34C759; background: rgba(52, 199, 89, 0.1); }
.stat-item.total { color: #007AFF; background: rgba(0, 122, 255, 0.1); }

.stat-item:hover {
  transform: scale(1.05);
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.1));
}

/* 快速添加区域 */
.quick-add-section {
  padding: 0.75rem 1rem;
  border-top: 1px solid rgba(229, 229, 234, 0.3);
  background: rgba(255, 255, 255, 0.6);
}

.quick-add-form {
  display: flex;
  gap: 0.5rem;
  background: white;
  border: 1px solid #e5e5ea;
  border-radius: 12px;
  padding: 0.75rem;
  transition: all 0.2s ease;
  animation: slideInUp 0.3s ease;
}

.quick-add-form:focus-within {
  border-color: #007AFF;
  box-shadow: 0 0 0 2px rgba(0, 122, 255, 0.1);
}

@keyframes slideInUp {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.quick-add-input {
  flex: 1;
  border: none;
  background: transparent;
  font-size: 0.875rem;
  color: #1d1d1f;
  outline: none;
  min-width: 0;
}

.quick-add-input::placeholder {
  color: #86868b;
}

.quick-add-input:focus {
  outline: none;
}

.quick-add-actions {
  display: flex;
  gap: 0.25rem;
  align-items: center;
}

.quick-add-btn,
.quick-cancel-btn {
  background: none;
  border: none;
  padding: 0.5rem;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 2rem;
  min-height: 2rem;
}

.quick-add-btn {
  background: #007AFF;
  color: white;
}

.quick-add-btn:hover:not(:disabled) {
  background: #0051D5;
  transform: translateY(-1px);
}

.quick-add-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.quick-cancel-btn {
  background: #f2f2f7;
  color: #86868b;
}

.quick-cancel-btn:hover {
  background: #e8e8ed;
  color: #1d1d1f;
}

.quick-add-actions .icon {
  width: 1rem;
  height: 1rem;
}

.column-drop-zone {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 122, 255, 0.05);
  border: 2px dashed #007AFF;
  border-radius: 16px;
  z-index: 10;
  backdrop-filter: blur(2px);
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.drop-hint {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  padding: 1.5rem;
  background: rgba(255, 255, 255, 0.9);
  border-radius: 12px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
  animation: pulseDrop 1.5s ease-in-out infinite;
}

@keyframes pulseDrop {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.02); box-shadow: 0 10px 30px rgba(0, 122, 255, 0.2); }
}

.drop-icon {
  width: 2rem;
  height: 2rem;
  color: #007AFF;
  animation: handWave 1s ease-in-out infinite;
}

@keyframes handWave {
  0%, 100% { transform: rotate(-10deg); }
  50% { transform: rotate(10deg); }
}

.drop-text {
  font-size: 1rem;
  font-weight: 600;
  color: #007AFF;
  text-align: center;
}

.drop-arrow {
  width: 1.5rem;
  height: 1.5rem;
  color: #007AFF;
  animation: bounceDown 1s ease-in-out infinite;
}

@keyframes bounceDown {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(5px); }
}

/* 更多操作菜单 */
.more-menu {
  position: absolute;
  top: 100%;
  right: 0;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(20px);
  border-radius: 12px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.15);
  border: 1px solid rgba(229, 229, 234, 0.5);
  min-width: 200px;
  z-index: 1000;
  overflow: hidden;
  animation: slideInDown 0.2s ease;
}

@keyframes slideInDown {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.menu-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.75rem 1rem;
  font-size: 0.875rem;
  font-weight: 600;
  color: #1d1d1f;
  border-bottom: 1px solid #f2f2f7;
  background: rgba(255, 255, 255, 0.8);
}

.menu-title {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 160px;
}

.close-btn {
  background: none;
  border: none;
  padding: 0.25rem;
  border-radius: 4px;
  color: #c1c1c1;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 1.5rem;
  min-height: 1.5rem;
}

.close-btn:hover {
  background: #f2f2f7;
  color: #1d1d1f;
}

.close-icon {
  width: 1rem;
  height: 1rem;
}

.menu-content {
  padding: 0.25rem;
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  padding: 0.75rem 1rem;
  border: none;
  background: none;
  font-size: 0.875rem;
  color: #1d1d1f;
  cursor: pointer;
  border-radius: 8px;
  transition: all 0.2s ease;
  text-align: left;
  min-height: 2.5rem;
}

.menu-item:hover {
  background: #f2f2f7;
}

.menu-item.active {
  background: rgba(0, 122, 255, 0.1);
  color: #007AFF;
}

.menu-item.danger:hover {
  background: rgba(255, 59, 48, 0.1);
  color: #FF3B30;
}

.menu-icon {
  width: 1.125rem;
  height: 1.125rem;
  flex-shrink: 0;
}

.menu-divider {
  height: 1px;
  background: #f2f2f7;
  margin: 0.25rem 0;
}

/* 动画过渡 */
.collapse-enter-active,
.collapse-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.collapse-enter-from,
.collapse-leave-to {
  opacity: 0;
  transform: scaleY(0);
}

.task-move-enter-active,
.task-move-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.task-move-enter-from {
  opacity: 0;
  transform: translateY(20px);
}

.task-move-leave-to {
  opacity: 0;
  transform: translateY(-20px);
}

.task-move-move {
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (max-width: 768px) {
  .kanban-column {
    min-width: auto;
    width: 100%;
    max-width: none;
  }

  .kanban-column.collapsed {
    max-width: 100%;
    min-width: auto;
    border-radius: 16px;
  }

  .kanban-column.collapsed .column-header {
    flex-direction: row;
    min-height: auto;
    writing-mode: horizontal-tb;
    padding: 1rem 1.25rem;
  }

  .kanban-column.collapsed .column-info {
    flex-direction: row;
    writing-mode: horizontal-tb;
    gap: 0.75rem;
  }

  .kanban-column.collapsed .column-indicator {
    width: 4px;
    height: 24px;
    margin-bottom: 0;
  }

  .kanban-column.collapsed .column-name {
    writing-mode: horizontal-tb;
    margin-right: 0.5rem;
    margin-bottom: 0;
    font-size: 1.125rem;
    max-height: none;
  }
}

@media (max-width: 480px) {
  .column-header {
    padding: 0.875rem 1rem;
    gap: 0.5rem;
  }

  .column-name {
    font-size: 1rem;
  }

  .action-btn {
    min-width: 2rem;
    min-height: 2rem;
    padding: 0.375rem;
  }

  .title-input {
    font-size: 1rem;
    padding: 0.375rem;
  }
}

/* 暗色模式支持 */
@media (prefers-color-scheme: dark) {
  .kanban-column {
    background: rgba(30, 30, 32, 0.9);
    border-color: #3a3a3c;
  }

  .kanban-column:hover {
    border-color: rgba(0, 122, 255, 0.4);
  }

  .column-header {
    background: rgba(30, 30, 32, 0.7);
    border-color: #3a3a3c;
  }

  .task-count {
    background: #3a3a3c;
    color: #b1b1b1;
  }

  .action-btn {
    color: #b1b1b1;
  }

  .action-btn:hover {
    background: rgba(255, 255, 255, 0.05);
  }

  .action-btn.active {
    background: rgba(0, 122, 255, 0.15);
    color: #007AFF;
  }

  .title-input {
    background: #2c2c2e;
    border-color: #5a5a5d;
    color: #f2f2f7;
  }

  .quick-add-form {
    background: #3a3a3c;
    border-color: #5a5a5d;
  }

  .quick-add-input {
    background: transparent;
    color: #f2f2f7;
  }

  .quick-add-input::placeholder {
    color: #999999;
  }

  .quick-add-input:focus {
    outline: none;
  }

  .quick-cancel-btn {
    background: #3a3a3c;
    color: #b1b1b1;
  }

  .column-summary {
    background: rgba(30, 30, 32, 0.7);
  }

  .summary-stats {
    background: rgba(44, 44, 46, 0.8);
    border-color: #3a3a3c;
  }

  .stat-item.total {
    background: rgba(0, 122, 255, 0.1) !important;
    color: #007AFF !important;
  }

  .stat-item.overdue {
    background: rgba(255, 59, 48, 0.1) !important;
    color: #FF3B30 !important;
  }

  .stat-item.due-today {
    background: rgba(255, 149, 0, 0.1) !important;
    color: #FF9500 !important;
  }

  .stat-item.completed {
    background: rgba(52, 199, 89, 0.1) !important;
    color: #34C759 !important;
  }

  .more-tasks {
    background: #3a3a3c;
    color: #b1b1b1;
  }

  .collapsed-tasks:hover {
    background: rgba(0, 122, 255, 0.05);
  }

  .more-menu {
    background: rgba(44, 44, 46, 0.95);
    border-color: #3a3a3c;
  }

  .menu-header {
    background: rgba(30, 30, 32, 0.8);
    border-color: #3a3a3c;
    color: #f2f2f7;
  }

  .menu-content {
    background: rgba(44, 44, 46, 0.8);
  }

  .menu-item {
    color: #f2f2f7;
  }

  .menu-item:hover {
    background: #3a3a3c;
  }

  .menu-item.active {
    background: rgba(0, 122, 255, 0.1);
    color: #007AFF;
  }

  .menu-item.danger:hover {
    background: rgba(255, 59, 48, 0.1);
    color: #FF3B30;
  }

  .menu-divider {
    background: #3a3a3c;
  }

  .drop-zone {
    background: rgba(0, 122, 255, 0.03);
    border-color: #007AFF;
  }

  .drop-hint {
    background: rgba(44, 44, 46, 0.9);
  }

  .drop-text {
    color: #007AFF;
  }
}
</style>