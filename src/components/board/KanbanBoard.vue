<template>
  <div class="kanban-board">
    <div class="board-columns">
      <div
        v-for="column in boardColumns"
        :key="column.id"
        class="kanban-column"
        :class="{ 'drag-over': dragOverColumn === column.id }"
        @dragover.prevent="handleDragOver($event, column.id)"
        @dragleave="handleDragLeave($event, column.id)"
        @drop="handleDrop($event, column.id)"
      >
        <div class="column-header">
          <div class="column-title">
            <span class="column-name" :style="{ color: getColumnColor(column.status) }">{{ column.title }}</span>
            <span class="task-count">{{ column.tasks.length }}</span>
          </div>

          <div class="column-actions">
            <button
              @click="toggleColumnCollapse(column)"
              class="action-btn collapse-btn"
              :class="{ collapsed: isColumnCollapsed(column.id) }"
              :aria-expanded="!isColumnCollapsed(column.id)"
              aria-label="折叠或展开列"
              data-testid="column-collapse"
            >
              <ChevronDownIcon class="action-icon" />
            </button>

            <button
              @click="addNewTaskToColumn(column)"
              class="action-btn add-btn"
              title="在此列添加任务"
              aria-label="在此列添加任务"
              data-testid="column-add-task"
            >
              <PlusIcon class="action-icon" />
            </button>
          </div>
        </div>

        <!-- 任务列表区域 -->
        <div
          v-if="!isColumnCollapsed(column.id)"
          class="column-tasks"
          :class="{ 'drag-active': dragOverColumn === column.id }"
          @dragover.prevent
          @drop="handleDrop($event, column.id)"
        >
          <TransitionGroup
            name="task-move"
            tag="div"
            class="task-list"
            @before-enter="beforeEnter"
            @enter="enter"
            @leave="leave"
          >
            <KanbanTask
              v-for="(task, index) in column.tasks"
              :key="task.id"
              :task="task"
              :column="column"
              :index="index"
              :draggable="true"
              :current-project="currentProject"
              @drag-start="handleDragStart($event, task, column.id)"
              @drag-end="handleDragEnd"
              @task-click="handleTaskClick"
              @task-edit="handleTaskEdit"
              @task-delete="handleTaskDelete"
              @task-complete="handleTaskComplete"
            />
          </TransitionGroup>

          <!-- 快速添加任务表单 -->
          <div v-if="showQuickAdd === column.id" class="quick-add-form">
            <div class="quick-add-input">
              <input
                ref="quickAddInput"
                v-model="quickAddTitle"
                type="text"
                placeholder="输入任务标题..."
                class="quick-title-input"
                @keyup.enter="confirmQuickAdd"
                @keyup.esc="cancelQuickAdd"
              />
            </div>

            <div class="quick-add-actions">
              <button @click="confirmQuickAdd" class="confirm-btn" :disabled="!quickAddTitle.trim()">
                <CheckIcon class="icon" />
                确定
              </button>
              <button @click="cancelQuickAdd" class="cancel-btn">
                <XMarkIcon class="icon" />
                取消
              </button>
            </div>
          </div>

          <!-- 空状态提示 -->
          <div v-if="column.tasks.length === 0" class="column-empty">
            <div class="empty-icon">
              <component :is="getColumnIcon(column.status)" class="empty-icon-svg" />
            </div>
            <p class="empty-text">{{ getColumnEmptyText(column) }}</p>
            <button @click="addNewTaskToColumn(column)" class="empty-action">
              <PlusIcon class="icon" />
              添加{{ column.title }}任务
            </button>
          </div>
        </div>

        <!-- 拖拽区域提示 -->
        <div v-show="dragOverColumn === column.id" class="drop-zone">
          <div class="drop-hint">
            <PlusIcon class="drop-icon" />
            <span class="drop-text">将任务拖拽到此列</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 加载状态 -->
    <div v-if="loading" class="loading-state">
      <div class="loading-spinner"></div>
      <p class="loading-text">正在加载看板数据...</p>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import KanbanTask from './KanbanTask.vue'
import {
  ChevronDownIcon,
  PlusIcon,
  ClipboardDocumentListIcon,
  ClipboardDocumentCheckIcon,
  ClipboardDocumentIcon
} from '@heroicons/vue/24/outline'
import {
  CheckIcon,
  XMarkIcon
} from '@heroicons/vue/24/solid'
import { useDataService } from '../../services/dataService'
import { TASK_STATUS } from '../../utils/constants'
import { generateUniqueId } from '../../utils/helpers'

// 属性定义
const props = defineProps({
  tasks: {
    type: Array,
    default: () => []
  },
  currentProject: {
    type: Object,
    default: null
  }
})

// 事件定义
const emit = defineEmits([
  'task-move',
  'task-click',
  'task-edit',
  'task-delete',
  'task-complete'
])

// 状态管理
const loading = ref(false)
const dragOverColumn = ref(null)
const draggedTask = ref(null)
const draggedColumn = ref(null)
const showQuickAdd = ref(null)
const quickAddTitle = ref('')
// 列折叠状态映射（持久于组件内，避免计算属性对象被重建导致状态丢失）
const collapsedColumns = ref({})

// 数据服务
const dataService = useDataService()

// 计算属性 - 看板列
const boardColumns = computed(() => {
  // 如果没有当前项目，使用默认列结构
  const columns = props.currentProject?.columns || getDefaultColumns()

  return columns.map(column => ({
    ...column,
    // 不再依赖列对象上的 collapsed 字段，统一使用 collapsedColumns 管理
    tasks: getTasksByColumn(column)
  }))
})

// 获取默认列
function getDefaultColumns() {
  return [
    { id: 'todo', title: '待办', status: 'todo', order: 0 },
    { id: 'inProgress', title: '进行中', status: 'inProgress', order: 1 },
    { id: 'done', title: '已完成', status: 'done', order: 2 }
  ]
}

// 按列获取任务
function getTasksByColumn(column) {
  return props.tasks.filter(task => task.status === column.status)
}

// 获取列颜色
function getColumnColor(status) {
  const statusConfig = TASK_STATUS[status.toUpperCase()]
  return statusConfig ? statusConfig.textColor : '#1d1d1f'
}

// 获取列图标
function getColumnIcon(status) {
  switch (status) {
    case 'todo':
      return ClipboardDocumentListIcon
    case 'inProgress':
      return ClipboardDocumentCheckIcon
    case 'done':
      return ClipboardDocumentIcon
    default:
      return ClipboardDocumentListIcon
  }
}

// 获取列空文本
function getColumnEmptyText(column) {
  switch (column.status) {
    case 'todo':
      return '暂无待办任务'
    case 'inProgress':
      return '暂无进行中的任务'
    case 'done':
      return '暂无已完成的任务'
    default:
      return `暂无${column.title}任务`
  }
}

// 拖拽处理
function handleDragStart(payload, task, columnId) {
  const { event } = payload || {}
  draggedTask.value = task
  draggedColumn.value = columnId

  if (event && event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', JSON.stringify({
      task,
      sourceColumn: columnId
    }))

    // 添加拖拽视觉效果
    event.target?.classList?.add('drag-active')
    if (event.target && event.target.style) {
      event.target.style.cursor = 'grabbing'
    }
  }
}

function handleDragEnd(event) {
  event.target.classList.remove('drag-active')
  event.target.style.cursor = 'pointer'
  dragOverColumn.value = null
}

function handleDragOver(event, columnId) {
  event.preventDefault()
  dragOverColumn.value = columnId

  // 添加视觉反馈
  const dropZone = event.currentTarget.querySelector('.column-tasks')
  if (dropZone) {
    dropZone.classList.add('drop-zone')
  }
}

function handleDragLeave(event, columnId) {
  // 只有当鼠标真正离开列区域时才清除拖拽状态
  const rect = event.currentTarget.getBoundingClientRect()
  const x = event.clientX
  const y = event.clientY

  if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
    dragOverColumn.value = null
  }
}

function handleDrop(event, targetColumnId) {
  event.preventDefault()
  dragOverColumn.value = null

  try {
    const data = JSON.parse(event.dataTransfer.getData('text/plain'))
    const { task, sourceColumn } = data

    if (!task || sourceColumn === targetColumnId) {
      return
    }

    // 获取目标列的状态
    const targetColumn = boardColumns.value.find(col => col.id === targetColumnId)
    if (!targetColumn) {
      return
    }

    const newStatus = targetColumn.status

    // 发送事件更新任务状态
    emit('task-move', {
      task,
      newStatus,
      sourceColumn,
      targetColumn: targetColumnId
    })

  } catch (error) {
    console.error('Drop处理失败:', error)
  }
}

// 列操作
function isColumnCollapsed(columnId) {
  return !!collapsedColumns.value[columnId]
}

function toggleColumnCollapse(column) {
  collapsedColumns.value[column.id] = !isColumnCollapsed(column.id)
}

function addNewTaskToColumn(column) {
  // 添加任务前确保该列处于展开状态
  collapsedColumns.value[column.id] = false
  showQuickAdd.value = column.id
  quickAddTitle.value = ''

  // 聚焦输入框
  nextTick(() => {
    const input = document.querySelector('.quick-title-input')
    if (input) {
      input.focus()
    }
  })
}

// 快速添加任务
function confirmQuickAdd() {
  if (!quickAddTitle.value.trim() || !showQuickAdd.value) return

  const column = boardColumns.value.find(col => col.id === showQuickAdd.value)
  if (!column) return

  // 创建新任务
  const taskData = {
    title: quickAddTitle.value.trim(),
    status: column.status,
    projectId: props.currentProject?.id,
    priority: 'medium', // 默认优先级
    description: ''
  }

  const result = dataService.createTask(taskData)
  if (result.success) {
    cancelQuickAdd()
  } else {
    alert('创建任务失败: ' + result.error)
  }
}

function cancelQuickAdd() {
  showQuickAdd.value = null
  quickAddTitle.value = ''
}

// 任务事件处理
function handleTaskClick(task) {
  emit('task-click', task)
}

function handleTaskEdit(task) {
  emit('task-edit', task)
}

function handleTaskDelete(task) {
  if (confirm(`确定要删除任务"${task.title}"吗？`)) {
    emit('task-delete', task)
  }
}

function handleTaskComplete(task) {
  emit('task-complete', task)
}

// 动画效果
function beforeEnter(el) {
  el.style.opacity = '0'
  el.style.transform = 'scale(0.9)'
}

function enter(el, done) {
  el.offsetHeight // 触发重排
  el.style.transition = 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
  el.style.opacity = '1'
  el.style.transform = 'scale(1)'
  setTimeout(done, 300)
}

function leave(el, done) {
  el.style.transition = 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
  el.style.opacity = '0'
  el.style.transform = 'scale(0.9)'
  setTimeout(done, 300)
}
</script>

<style scoped>
.kanban-board {
  height: 100%;
  padding: 1rem;
  background: linear-gradient(135deg, #f6f8fa 0%, #ffffff 100%);
  border-radius: 20px;
  position: relative;
}

.board-columns {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 1.5rem;
  height: 100%;
}

.kanban-column {
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(20px);
  border-radius: 16px;
  border: 1px solid rgba(229, 229, 234, 0.5);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  display: flex;
  flex-direction: column;
  min-width: 280px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
}

.kanban-column:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 40px rgba(0, 0, 0, 0.12);
}

.kanban-column.drag-over {
  border-color: #007AFF;
  background: rgba(0, 122, 255, 0.05);
  transform: scale(1.02);
}

.column-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 1.25rem;
  border-bottom: 1px solid rgba(229, 229, 234, 0.5);
  background: rgba(255, 255, 255, 0.85);
  border-radius: 16px 16px 0 0;
  backdrop-filter: blur(20px);
  position: sticky;
  top: 0;
  z-index: 5;
}

.column-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.column-name {
  font-size: 1.125rem;
  font-weight: 600;
  color: #1d1d1f;
  margin-right: 0.5rem;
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
}

.column-actions {
  display: flex;
  gap: 0.5rem;
}

.action-btn {
  background: none;
  border: 1px solid #e5e5ea;
  padding: 0.5rem;
  border-radius: 8px;
  color: #86868b;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.action-btn:hover {
  background: rgba(0, 122, 255, 0.1);
  border-color: #007AFF;
  color: #007AFF;
}

.collapse-btn.collapsed .action-icon {
  transform: rotate(-90deg);
}

.action-icon {
  width: 1.125rem;
  height: 1.125rem;
  transition: transform 0.2s ease;
}

.column-tasks {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 0.75rem;
  min-height: 12rem;
  position: relative;
  transition: all 0.3s ease;
  scroll-padding-top: 64px;
}

.column-tasks.collapsed {
  display: none;
}

.task-list {
  min-height: 100%;
  position: relative;
}

.task-list.drag-active {
  background: rgba(0, 122, 255, 0.05);
  border-radius: 8px;
}

.column-empty {
  height: 12rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 2rem;
  border-radius: 12px;
  background: rgba(246, 246, 246, 0.5);
  border: 2px dashed #e5e5ea;
  margin: 1rem 0;
  transition: all 0.3s ease;
  cursor: pointer;
}

.column-empty:hover {
  background: rgba(246, 246, 246, 0.8);
  border-color: #007AFF;
  transform: translateY(-1px);
}

.empty-icon {
  margin-bottom: 1rem;
}

.empty-icon-svg {
  width: 2.5rem;
  height: 2.5rem;
  color: #d2d2d7;
  opacity: 0.6;
}

.empty-text {
  color: #86868b;
  font-size: 0.875rem;
  margin: 0 0 1rem 0;
  max-width: 200px;
  line-height: 1.4;
}

.empty-action {
  background: rgba(0, 122, 255, 0.1);
  color: #007AFF;
  border: 1px solid rgba(0, 122, 255, 0.2);
  padding: 0.5rem 1rem;
  border-radius: 8px;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.empty-action:hover {
  background: rgba(0, 122, 255, 0.2);
  transform: translateY(-1px);
}

.empty-action .icon {
  width: 1rem;
  height: 1rem;
}

/* 快速添加表单样式 */
.quick-add-form {
  background: white;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  border: 1px solid #e5e5ea;
  padding: 1rem;
  margin: 0.5rem 0;
  animation: slideInDown 0.3s ease;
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

.quick-add-input {
  margin-bottom: 0.75rem;
}

.quick-title-input {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #e5e5ea;
  border-radius: 8px;
  font-size: 0.875rem;
  outline: none;
  transition: border-color 0.2s ease;
}

.quick-title-input:focus {
  border-color: #007AFF;
  box-shadow: 0 0 0 2px rgba(0, 122, 255, 0.1);
}

.quick-add-actions {
  display: flex;
  gap: 0.5rem;
  justify-content: flex-end;
}

.confirm-btn,
.cancel-btn {
  padding: 0.5rem 0.75rem;
  border-radius: 8px;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  gap: 0.25rem;
  border: none;
}

.confirm-btn {
  background: #007AFF;
  color: white;
}

.confirm-btn:hover:not(:disabled) {
  background: #0051D5;
}

.confirm-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.cancel-btn {
  background: #f2f2f7;
  color: #86868b;
}

.cancel-btn:hover {
  background: #e8e8ed;
  color: #1d1d1f;
}

.quick-add-actions .icon {
  width: 1rem;
  height: 1rem;
}

/* 拖拽区域提示 */
.drop-zone {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 122, 255, 0.1);
  border: 2px dashed #007AFF;
  border-radius: 8px;
  z-index: 10;
  backdrop-filter: blur(2px);
}

.drop-hint {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 1rem;
  background: rgba(255, 255, 255, 0.9);
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.8; transform: scale(1.02); }
}

.drop-icon {
  width: 2rem;
  height: 2rem;
  color: #007AFF;
}

.drop-text {
  font-size: 1rem;
  font-weight: 600;
  color: #007AFF;
  text-align: center;
}

.loading-state {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
}

.loading-spinner {
  width: 2.5rem;
  height: 2.5rem;
  border: 3px solid rgba(0, 122, 255, 0.1);
  border-top: 3px solid #007AFF;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.loading-text {
  color: #86868b;
  font-size: 1rem;
  font-weight: 500;
}

/* 任务移动动画 */
.task-move-enter-active,
.task-move-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.task-move-enter-from {
  opacity: 0;
  transform: scale(0.9) translateY(-10px);
}

.task-move-leave-to {
  opacity: 0;
  transform: scale(0.9) translateY(10px);
}

.task-move-move {
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

/* 自定义滚动条 */
.column-tasks::-webkit-scrollbar {
  width: 4px;
}

.column-tasks::-webkit-scrollbar-track {
  background: transparent;
}

.column-tasks::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.1);
  border-radius: 2px;
}

.column-tasks::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 0, 0, 0.2);
}

/* 响应式设计 */
@media (max-width: 1200px) {
  .board-columns {
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  }
}

@media (max-width: 768px) {
  .kanban-board {
    padding: 0.5rem;
  }

  .board-columns {
    grid-template-columns: 1fr;
    gap: 1rem;
  }

  .column-header {
    padding: 0.75rem 1rem;
  }

  .column-tasks {
    padding: 0.5rem;
  }

  .stat-card {
    padding: 1rem;
  }
}

@media (max-width: 480px) {
  .board-columns {
    gap: 0.75rem;
  }

  .column-header {
    flex-direction: column;
    gap: 0.75rem;
    align-items: stretch;
  }

  .column-actions {
    justify-content: center;
  }

  .quick-add-form {
    margin: 0.25rem 0;
    padding: 0.75rem;
  }
}

/* 深色模式支持 */
@media (prefers-color-scheme: dark) {
  .kanban-board {
    background: linear-gradient(135deg, #1c1c1e 0%, #2c2c2e 100%);
  }

  .kanban-column {
    background: rgba(30, 30, 32, 0.9);
    border-color: #3a3a3c;
  }

  .task-list.drag-active {
    background: rgba(0, 122, 255, 0.08);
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
    border-color: #3a3a3c;
    color: #b1b1b1;
  }

  .empty-icon-svg {
    color: #5a5a5d;
  }

  .empty-text {
    color: #b1b1b1;
  }

  .quick-add-form {
    background: #3a3a3c;
    border-color: #5a5a5d;
  }

  .quick-title-input {
    background: #3a3a3c;
    border-color: #5a5a5d;
    color: #f2f2f7;
  }

  .cancel-btn {
    background: #3a3a3c;
    color: #b1b1b1;
  }

  .drop-zone {
    background: rgba(0, 122, 255, 0.05);
    border-color: #007AFF;
  }

  .drop-hint {
    background: rgba(44, 44, 46, 0.95);
  }

  .drop-text {
    color: #007AFF;
  }
}
</style>

<style>
/* 拖拽增强 */
.drag-active * {
  pointer-events: none;
}

/* 拖拽时的滚动增强 */
.board-columns {
  overflow-x: auto;
  padding-bottom: 1rem;
}

@media (hover: none) and (pointer: coarse) {
  .kanban-column {
    user-select: none;
    touch-action: pan-y pinch-zoom;
  }

  .column-tasks {
    -webkit-overflow-scrolling: touch;
    overscroll-behavior: contain;
  }

  .column-empty {
    min-height: 6rem;
  }
}
</style>
