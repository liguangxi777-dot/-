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
            <LiquidButton
              @click="toggleColumnCollapse(column)"
              variant="ghost"
              size="icon"
              class="action-btn collapse-btn"
              :class="{ collapsed: isColumnCollapsed(column.id) }"
              title="折叠/展开列"
            >
              <ChevronDownIcon class="w-4 h-4" />
            </LiquidButton>

            <LiquidButton
              @click="addNewTaskToColumn(column)"
              variant="cool"
              size="icon"
              class="action-btn add-btn"
              title="在此列添加任务"
            >
              <PlusIcon class="w-4 h-4" />
            </LiquidButton>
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
              <LiquidButton
                @click="confirmQuickAdd"
                variant="cool"
                size="sm"
                class="confirm-btn"
                :disabled="!quickAddTitle.trim()"
              >
                <CheckIcon class="w-4 h-4 mr-1" />
                确定
              </LiquidButton>
              <LiquidButton
                @click="cancelQuickAdd"
                variant="outline"
                size="sm"
                class="cancel-btn"
              >
                <XMarkIcon class="w-4 h-4 mr-1" />
                取消
              </LiquidButton>
            </div>
          </div>

          <!-- 空状态提示 -->
          <div v-if="column.tasks.length === 0" class="column-empty">
            <div class="empty-icon">
              <component :is="getColumnIcon(column.status)" class="empty-icon-svg" />
            </div>
            <p class="empty-text">{{ getColumnEmptyText(column) }}</p>
            <LiquidButton
              @click="addNewTaskToColumn(column)"
              variant="cool"
              size="default"
              class="empty-action"
            >
              <PlusIcon class="w-4 h-4 mr-1" />
              添加{{ column.title }}任务
            </LiquidButton>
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
import LiquidButton from '../ui/LiquidButton.vue'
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

// 拖拽处理函数和其余组件逻辑
defineExpose({
  boardColumns,
  loading,
  dragOverColumn
})"}  ,