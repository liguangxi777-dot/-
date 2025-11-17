<template>
  <!-- 引导页：极光背景 -->
  <AuroraBackgroundDemo
    v-if="!showMainApp"
    @action-click="handleAuroraAction"
  />
  <!-- 主应用界面 -->
  <div v-else class="aurora-app-overlay">
    <MainLayout :sidebarExpanded="showSidebar" :drawerMode="true" @close-sidebar="showSidebar=false" @open-sidebar="showSidebar=true">
      <!-- 顶部导航栏 -->
      <template #header>
        <AppHeader
          :current-project="currentProject"
          :projects="projects"
          @project-change="handleProjectChange"
          @menu-toggle="toggleSidebar"
          @search="handleHeaderSearch"
          @new-task="handleHeaderNewTask"
          @import-data="handleImportData"
          @export-data="handleExportData"
          @settings="handleOpenSettings"
        />
      </template>

      <!-- 侧边栏统计面板 -->
      <template #sidebar>
        <StatisticsPanel
          :stats="taskStats"
          :project-stats="projectStats"
        />
      </template>

      <!-- 主内容区域 - 看板 -->
      <template #main>
        <div class="main-content">
          <!-- 看板头部操作栏 -->
          <div class="board-header">
            <div class="board-actions">
              <h2 class="board-title">
                任务
                <span class="task-count">({{ tasks.length }} 个任务)</span>
              </h2>
              <div class="action-buttons">
                <button @click="showNewTaskModal = true" class="apple-button">
                  <component :is="PlusIcon" class="icon" />
                  新建任务
                </button>
                <button @click="showSearch = !showSearch" class="apple-button secondary">
                  <component :is="MagnifyingGlassIcon" class="icon" />
                  搜索
                </button>
                <button @click="showFilter = !showFilter" class="apple-button secondary">
                  <component :is="FunnelIcon" class="icon" />
                  筛选
                </button>
              </div>
            </div>

            <!-- 搜索和筛选区域 -->
            <div v-show="showSearch || showFilter" class="search-filter-area">
              <div v-if="showSearch" class="search-box">
                <component :is="MagnifyingGlassIcon" class="search-icon" />
                <input
                  v-model="searchTerm"
                  type="text"
                  placeholder="搜索任务标题、描述或标签..."
                  class="apple-input search-input"
                />
              </div>
              <div v-if="showFilter" class="filter-area">
                <select v-model="filterStatus" class="apple-input">
                  <option value="all">所有状态</option>
                  <option :value="TASK_STATUS.TODO.key">{{ TASK_STATUS.TODO.name }}</option>
                  <option :value="TASK_STATUS.IN_PROGRESS.key">{{ TASK_STATUS.IN_PROGRESS.name }}</option>
                  <option :value="TASK_STATUS.DONE.key">{{ TASK_STATUS.DONE.name }}</option>
                </select>
                <select v-model="filterPriority" class="apple-input">
                  <option value="all">所有优先级</option>
                  <option :value="TASK_PRIORITY.HIGH.key">{{ TASK_PRIORITY.HIGH.name }}</option>
                  <option :value="TASK_PRIORITY.MEDIUM.key">{{ TASK_PRIORITY.MEDIUM.name }}</option>
                  <option :value="TASK_PRIORITY.LOW.key">{{ TASK_PRIORITY.LOW.name }}</option>
                  <option :value="TASK_PRIORITY.URGENT.key">{{ TASK_PRIORITY.URGENT.name }}</option>
                </select>
              </div>
            </div>
          </div>

          <!-- 看板区域 -->
          <div class="kanban-container">
            <KanbanBoard
              :tasks="filteredTasks"
              :current-project="currentProject"
              @task-move="handleTaskMove"
              @task-click="handleTaskClick"
              @task-edit="handleTaskEdit"
              @task-complete="handleTaskComplete"
              @task-delete="handleTaskDelete"
            />
          </div>

          <!-- 空状态 -->
          <EmptyState
            v-if="!tasksLoading && filteredTasks.length === 0"
            :is-searching="searchTerm || filterStatus !== 'all' || filterPriority !== 'all'"
            @create-task="showNewTaskModal = true"
          />
        </div>
      </template>
    </MainLayout>

    <!-- 新建/编辑任务模态框 -->
    <TaskModal
      v-if="showNewTaskModal || editingTask"
      :task="editingTask"
      :projects="projects"
      :current-project="currentProject"
      @save="handleSaveTask"
      @close="handleCloseModal"
    />

    <!-- 隐藏的文件输入用于导入数据 -->
    <input
      ref="importFileInput"
      type="file"
      accept="application/json"
      style="display:none"
      @change="onImportFileChange"
    />

    <!-- 简易设置面板 -->
    <div v-if="showSettingsModal" style="position:fixed;inset:0;background:rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;z-index:2000">
      <div style="background:#fff;border-radius:12px;padding:16px;min-width:320px;border:1px solid #e5e5ea">
        <h3 style="margin:0 0 12px 0">设置</h3>
        <div style="display:flex;flex-direction:column;gap:8px">
          <label style="display:flex;justify-content:space-between;align-items:center">
            <span>主题</span>
            <select v-model="localSettings.theme" class="apple-input">
              <option value="light">浅色</option>
              <option value="dark">深色</option>
            </select>
          </label>
          <label style="display:flex;justify-content:space-between;align-items:center">
            <span>自动保存</span>
            <input type="checkbox" v-model="localSettings.autoSave" />
          </label>
          <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px">
            <button class="apple-button secondary" @click="showSettingsModal=false">取消</button>
            <button class="apple-button" @click="handleSaveSettings">保存</button>
          </div>
        </div>
      </div>
    </div>
    <div v-if="toastShown" class="toast" role="status" aria-live="polite">{{ toastMessage }}</div>
  </div>
  </template>

<script setup>
import { ref, computed, onMounted, nextTick, defineAsyncComponent } from 'vue'
const AuroraBackgroundDemo = defineAsyncComponent(() => import('./components/ui/AuroraBackgroundDemo.vue'))
import MainLayout from './components/layout/MainLayout.vue'
import AppHeader from './components/common/AppHeader.vue'
import StatisticsPanel from './components/statistics/StatisticsPanel.vue'
import KanbanBoard from './components/board/KanbanBoard.vue'
const TaskModal = defineAsyncComponent(() => import('./components/common/TaskModal.vue'))
import EmptyState from './components/common/EmptyState.vue'
import { useDataService } from './services/dataService'
import { TASK_STATUS, TASK_PRIORITY } from './utils/constants'
import { PlusIcon, MagnifyingGlassIcon, FunnelIcon, ChartBarIcon, UserIcon, Cog6ToothIcon, ArrowLeftOnRectangleIcon } from '@heroicons/vue/24/outline'

// 数据服务
const dataService = useDataService()

// 极光背景状态管理
const showMainApp = ref(false)
const showAurora = ref(true)

// 状态管理
const tasks = ref([])
const projects = ref([])
const currentProject = ref(null)
const tasksLoading = ref(true)
const showSidebar = ref(false)
const showNewTaskModal = ref(false)
const editingTask = ref(null)
const showSearch = ref(false)
const showFilter = ref(false)
const showSettingsModal = ref(false)
const importFileInput = ref(null)
const localSettings = ref({})
const sidebarLinks = [
  { label: 'Dashboard', href: '#', icon: ChartBarIcon },
  { label: 'Profile', href: '#', icon: UserIcon },
  { label: 'Settings', href: '#', icon: Cog6ToothIcon },
  { label: 'Logout', href: '#', icon: ArrowLeftOnRectangleIcon }
]

// 搜索和筛选
const searchTerm = ref('')
const filterStatus = ref('all')
const filterPriority = ref('all')

// 计算属性 - 统计数据
const taskStats = computed(() => {
  const total = tasks.value.length
  const completed = tasks.value.filter(t => t.status === TASK_STATUS.DONE.key).length
  const inProgress = tasks.value.filter(t => t.status === TASK_STATUS.IN_PROGRESS.key).length
  const todo = tasks.value.filter(t => t.status === TASK_STATUS.TODO.key).length

  // 优先级分布统计
  const counts = tasks.value.reduce((acc, t) => {
    const key = t.priority || 'medium'
    acc[key] = (acc[key] || 0) + 1
    return acc
  }, {})

  return {
    total,
    completed,
    inProgress,
    todo,
    completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
    priority: {
      high: counts['high'] || 0,
      medium: counts['medium'] || 0,
      low: counts['low'] || 0,
      urgent: counts['urgent'] || 0
    }
  }
})

const projectStats = computed(() => {
  return {
    total: projects.value.length,
    active: projects.value.filter(p => tasks.value.some(t => t.projectId === p.id)).length,
    empty: projects.value.filter(p => !tasks.value.some(t => t.projectId === p.id)).length
  }
})

// 过滤后的任务
const filteredTasks = computed(() => {
  let filtered = tasks.value

  // 搜索过滤
  if (searchTerm.value) {
    const term = searchTerm.value.toLowerCase()
    filtered = filtered.filter(task =>
      task.title.toLowerCase().includes(term) ||
      task.description.toLowerCase().includes(term) ||
      (task.tags && task.tags.some(tag => tag.toLowerCase().includes(term)))
    )
  }

  // 状态过滤
  if (filterStatus.value !== 'all') {
    filtered = filtered.filter(task => task.status === filterStatus.value)
  }

  // 优先级过滤
  if (filterPriority.value !== 'all') {
    filtered = filtered.filter(task => task.priority === filterPriority.value)
  }

  // 按当前项目过滤
  if (currentProject.value) {
    filtered = filtered.filter(task => task.projectId === currentProject.value.id)
  }

  return filtered
})

// 事件处理函数
const handleProjectChange = (project) => {
  currentProject.value = project
  loadTasks()
}

const toggleSidebar = (open) => {
  if (typeof open === 'boolean') {
    showSidebar.value = open
  } else {
    showSidebar.value = !showSidebar.value
  }
}

// 顶部搜索栏回调，将查询词同步到本页的搜索条件
const handleHeaderSearch = (query) => {
  searchTerm.value = query || ''
}

// 顶部“新建任务”按钮
const handleHeaderNewTask = () => {
  showNewTaskModal.value = true
}

// 顶部“导出数据”按钮
const toastShown = ref(false)
const toastMessage = ref('')
const toastType = ref('info')
const showToast = (msg, type = 'info') => {
  toastMessage.value = msg
  toastType.value = type
  toastShown.value = true
  setTimeout(() => { toastShown.value = false }, 2500)
}

const handleExportData = () => {
  const result = dataService.exportData('json')
  if (!result.success) {
    showToast(result.error || '导出失败', 'error')
    return
  }
  const fileName = `project-data-${new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')}.json`
  const blob = new Blob([JSON.stringify(result.data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

// 顶部“导入数据”按钮
const handleImportData = () => {
  importFileInput.value?.click()
}

const onImportFileChange = async (e) => {
  const file = e.target.files?.[0]
  if (!file) return
  try {
    const text = await file.text()
    const json = JSON.parse(text)
    const result = dataService.importData(json)
    if (result.success) {
      showToast(`导入成功：项目 ${result.importedProjects.length}，任务 ${result.importedTasks.length}`, 'success')
      loadProjects()
      loadTasks()
    } else {
      showToast(result.error || '导入失败', 'error')
    }
  } catch (err) {
    showToast('导入文件解析失败：' + err.message, 'error')
  } finally {
    e.target.value = ''
  }
}

// 顶部“设置”按钮
const settingsRef = dataService.getSettings()
const handleOpenSettings = () => {
  localSettings.value = { ...settingsRef.value }
  showSettingsModal.value = true
}

const handleSaveSettings = () => {
  const result = dataService.updateSettings(localSettings.value)
  if (!result.success) {
    showToast(result.error || '保存设置失败', 'error')
    return
  }
  showSettingsModal.value = false
}

const handleTaskClick = (task) => {
  editingTask.value = task
}

// 任务编辑（来自任务卡右下角“编辑”或双击标题）
const handleTaskEdit = (task) => {
  editingTask.value = task
}

const handleTaskMove = ({ task, newStatus }) => {
  const result = dataService.updateTask(task.id, { status: newStatus })
  if (result.success) {
    // 任务状态已更新，数据服务会自动保存
    console.log('任务状态已更新:', result.task.title, newStatus)
  } else {
    console.error('更新任务状态失败:', result.error)
  }
}

const handleTaskDelete = (task) => {
  const result = dataService.deleteTask(task.id)
  if (result.success) {
    console.log('任务已删除:', result.task.title)
  } else {
    console.error('删除任务失败:', result.error)
  }
}

// 切换完成状态（来自任务卡右下角“完成”或勾选图标）
const handleTaskComplete = (updatedTask) => {
  const payload = {
    status: updatedTask.status,
    completedAt: updatedTask.completedAt ?? null
  }

  const result = dataService.updateTask(updatedTask.id, payload)
  if (result.success) {
    console.log('任务完成状态已更新:', result.task.title, result.task.status)
  } else {
    console.error('更新任务完成状态失败:', result.error)
  }
}

const handleSaveTask = (taskData) => {
  let result

  if (taskData.id) {
    // 编辑现有任务
    result = dataService.updateTask(taskData.id, taskData)
  } else {
    // 创建新任务
    result = dataService.createTask({
      ...taskData,
      projectId: currentProject.value?.id
    })
  }

  if (result.success) {
    handleCloseModal()
  } else {
    showToast(result.error, 'error')
  }
}

const handleCloseModal = () => {
  showNewTaskModal.value = false
  editingTask.value = null
}

// 极光背景事件处理
const handleAuroraAction = (event) => {
  console.log('极光背景按钮被点击:', event)
  // 用户点击极光背景上的按钮后，显示主应用
  showMainApp.value = true
  // 加载项目与任务，并建立数据变更监听
  loadProjects()
  loadTasks()
  setupDataChangeListeners()
}

const loadTasks = () => {
  tasksLoading.value = true

  if (currentProject.value) {
    tasks.value = dataService.getTasksByProject(currentProject.value.id)
  } else {
    tasks.value = dataService.getAllTasks().value || []
  }

  tasksLoading.value = false
}

const loadProjects = () => {
  projects.value = dataService.getAllProjects().value || []

  // 设置默认项目或所有项目
  if (projects.value.length > 0) {
    currentProject.value = projects.value[0]
  }
}

// 数据变化监听
const setupDataChangeListeners = () => {
  dataService.addEventListener('taskCreated', loadTasks)
  dataService.addEventListener('taskUpdated', loadTasks)
  dataService.addEventListener('taskDeleted', loadTasks)
  dataService.addEventListener('projectCreated', loadProjects)
  dataService.addEventListener('projectUpdated', loadProjects)
  dataService.addEventListener('projectDeleted', () => {
    loadProjects()
    loadTasks()
  })
}

// 生命周期
onMounted(async () => {
  // 小延迟确保动画组件渲染完成
  await nextTick()

  // 自动在极光背景和主应用之间切换
  // 可以设置是否显示极光背景作为引导页
  const enableAuroraIntro = true

  if (enableAuroraIntro) {
    // 默认显示极光背景，用户点击按钮后进入主应用
    console.log('极光背景效果已加载，点击体验按钮进入项目管理界面')
  } else {
    // 跳过极光引导，直接显示主应用
    showMainApp.value = true
    // 加载数据
    loadProjects()
    loadTasks()
    setupDataChangeListeners()
  }
})
</script>

<style scoped>
/* 极光背景应用容器 */
.aurora-app-overlay {
  position: relative;
  z-index: 10;
  backdrop-filter: blur(1px);
  background: rgba(255, 255, 255, 0.98);
  border-radius: 16px;
  margin: 1rem auto;
  max-width: 1280px;
  height: calc(100vh - 2rem);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  overflow: hidden;
}

.toast {
  position: fixed;
  right: 16px;
  bottom: 16px;
  background: rgba(0, 0, 0, 0.8);
  color: #fff;
  padding: 12px 16px;
  border-radius: 12px;
  z-index: 3000;
}

/* 适配暗黑模式 */
@media (prefers-color-scheme: dark) {
  .aurora-app-overlay {
    background: rgba(30, 30, 32, 0.98);
    border: 1px solid rgba(255, 255, 255, 0.1);
  }
}

.main-content {
  height: 100%;
  display: grid;
  grid-template-rows: auto 1fr;
  padding: 1rem;
}

.board-header {
  margin-bottom: 2rem;
  position: sticky;
  top: 0;
  z-index: 20;
  background: inherit;
}

.board-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.board-title {
  font-size: 2rem;
  font-weight: 700;
  color: #1d1d1f;
  margin: 0;
  display: flex;
  align-items: baseline;
}

.task-count {
  font-size: 1rem;
  color: #86868b;
  margin-left: 0.5rem;
  font-weight: 400;
}

.action-buttons {
  display: flex;
  gap: 1rem;
  align-items: center;
}

.apple-button {
  background: linear-gradient(135deg, #007AFF 0%, #0051D5 100%);
  border: none;
  border-radius: 12px;
  padding: 12px 24px;
  font-weight: 500;
  color: white;
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: 0 2px 10px rgba(0, 122, 255, 0.3);
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.apple-button:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 20px rgba(0, 122, 255, 0.4);
}

.apple-button.secondary {
  background: #f2f2f7;
  color: #1d1d1f;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.apple-button.secondary:hover {
  background: #e8e8ed;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15);
}

.icon {
  width: 1.25rem;
  height: 1.25rem;
}

.search-filter-area {
  display: flex;
  gap: 1rem;
  align-items: center;
  background: rgba(255, 255, 255, 0.8);
  padding: 1rem;
  border-radius: 16px;
  border: 1px solid rgba(229, 229, 234, 0.5);
  margin-bottom: 1rem;
}

.search-box {
  position: relative;
  flex: 1;
}

.search-icon {
  position: absolute;
  left: 1rem;
  top: 50%;
  transform: translateY(-50%);
  width: 1.25rem;
  height: 1.25rem;
  color: #86868b;
}

.search-input {
  padding-left: 3rem;
  width: 100%;
}

.filter-area {
  display: flex;
  gap: 0.5rem;
}

.kanban-container {
  flex: 1;
  overflow: hidden;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.8);
  border: 1px solid rgba(229, 229, 234, 0.5);
}

@media (max-width: 768px) {
  .main-content {
    padding: 0.5rem;
  }

  .board-actions {
    flex-direction: column;
    align-items: stretch;
    gap: 1rem;
  }

  .action-buttons {
    justify-content: center;
    flex-wrap: wrap;
  }

  .board-title {
    font-size: 1.75rem;
    text-align: center;
  }

  .search-filter-area {
    flex-direction: column;
  }

  .filter-area {
    width: 100%;
    justify-content: space-between;
  }
}
</style>

<style>
/* 全局覆盖modal样式 */
.v-enter-active, .v-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.v-enter-from {
  opacity: 0;
  transform: scale(0.9);
}

.v-leave-to {
  opacity: 0;
  transform: scale(0.9);
}

.v-enter-to, .v-leave-from {
  opacity: 1;
  transform: scale(1);
}
</style>
