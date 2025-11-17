<template>
  <header class="app-header">
    <div class="header-content">
      <!-- 左侧：菜单和项目选择 -->
      <div class="header-left">
        <button @click="toggleMenu" class="menu-button" aria-label="切换菜单">
          <component :is="isMenuOpen ? XMarkIcon : Bars3Icon" class="menu-icon" @click.stop="toggleMenu" />
        </button>

        <div class="project-selector">
          <div class="current-project">
            <div class="project-icon" :style="{ backgroundColor: getProjectColor(currentProject?.name) }">
              {{ getProjectInitials(currentProject?.name) }}
            </div>
          </div>

          <div v-if="projects.length > 1" class="project-dropdown">
            <select
              :value="currentProject?.id"
              @change="handleProjectChange"
              class="project-select"
            >
              <option v-for="project in projects" :key="project.id" :value="project.id">
                {{ project.name }}
              </option>
            </select>
            <ChevronDownIcon class="dropdown-icon" />
          </div>

          
        </div>
      </div>

      <!-- 中间：搜索框 -->
      

      <!-- 右侧：操作按钮 -->
      <div class="header-right">
        <div class="action-buttons">
          
          <button @click="showImportModal" class="action-button" aria-label="导入数据">
            <ArrowUpTrayIcon class="button-icon" />
          </button>
          <button @click="showExportModal" class="action-button" aria-label="导出数据">
            <ArrowDownTrayIcon class="button-icon" />
          </button>
          <button @click="showSettingsModal" class="action-button" aria-label="设置">
            <Cog6ToothIcon class="button-icon" />
          </button>
        </div>

        <div class="user-profile">
          <div class="user-avatar">
            {{ userInitials }}
          </div>
        </div>
      </div>
    </div>

    
  </header>
</template>

<script setup>
import { ref, computed, inject } from 'vue'
import {
  Bars3Icon,
  XMarkIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  ArrowUpTrayIcon,
  ArrowDownTrayIcon,
  Cog6ToothIcon,
  ChevronDownIcon
} from '@heroicons/vue/24/outline'

// 属性和事件
const props = defineProps({
  currentProject: {
    type: Object,
    default: null
  },
  projects: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits([
  'project-change',
  'search',
  'new-task',
  'import-data',
  'export-data',
  'settings',
  'menu-toggle'
])

const dataService = inject('dataService')

// 状态
const isMenuOpen = ref(false)
const searchText = ref('')

// 用户信息
const userName = ref('用户')
const userRole = ref('项目管理员')
const userInitials = computed(() => {
  const initials = userName.value
    .split(' ')
    .map(word => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
  return initials || '用'
})

// 项目选择
const handleProjectChange = (event) => {
  const projectId = event.target.value
  const project = props.projects.find(p => String(p.id) === String(projectId))
  if (project) {
    emit('project-change', project)
  }
}

const selectProject = (project) => {
  emit('project-change', project)
  isMenuOpen.value = false
}

// 搜索功能
const handleSearch = debounce(() => {
  emit('search', searchText.value.trim())
}, 300)

const clearSearch = () => {
  searchText.value = ''
  emit('search', '')
}

// 事件处理
const toggleMenu = () => {
  isMenuOpen.value = !isMenuOpen.value
  emit('menu-toggle', isMenuOpen.value)
}

const showNewTaskModal = () => {
  emit('new-task')
}

const showImportModal = () => {
  emit('import-data')
}

const showExportModal = () => {
  emit('export-data')
}

const showSettingsModal = () => {
  emit('settings')
}

const createNewProject = () => {
  const name = window.prompt('输入项目名称', '新项目')
  if (!name) return
  const description = window.prompt('输入项目描述', '') || ''
  const result = dataService.createProject({ name, description })
  if (result && result.success) {
    emit('project-change', result.project)
    isMenuOpen.value = false
  } else {
    alert((result && result.error) || '创建项目失败')
  }
}

// 项目名称处理
const getProjectColor = (name) => {
  const colors = ['#007AFF', '#34C759', '#FF9500', '#FF3B30', '#AF52DE', '#5856D6']
  let hash = 0
  for (let i = 0; i < (name || '').length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  return colors[Math.abs(hash) % colors.length]
}

const getProjectInitials = (name) => {
  const safeName = (name || '项目').toString().trim()
  if (!safeName) return '项'
  return safeName
    .split(/\s+/)
    .filter(Boolean)
    .map(word => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || '项'
}

const getProjectTaskCount = (projectId) => {
  if (!dataService) return 0
  return dataService.getTasksByProject(projectId).length
}

// 防抖函数
function debounce(func, wait) {
  let timeout
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout)
      func(...args)
    }
    clearTimeout(timeout)
    timeout = setTimeout(later, wait)
  }
}
</script>

<style scoped>
.app-header {
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(20px);
  border-bottom: 1px solid rgba(229, 229, 234, 0.5);
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
  position: sticky;
  top: 0;
  z-index: 1000;
}

.header-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.5rem 0.75rem;
  max-width: 1280px;
  margin: 0 auto;
}

.header-left,
.header-center,
.header-right {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.header-left {
  flex: 1;
  justify-content: flex-start;
}

.header-center {
  flex: 2;
  justify-content: center;
}

.header-right {
  flex: 1;
  justify-content: flex-end;
}

.menu-button {
  background: none;
  border: none;
  padding: 0.5rem;
  border-radius: 12px;
  color: #1d1d1f;
  cursor: pointer;
  transition: all 0.2s ease;
}

.menu-button:hover {
  background: rgba(0, 0, 0, 0.05);
}

.menu-icon {
  width: 1.5rem;
  height: 1.5rem;
}

.project-selector {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.current-project {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.project-icon {
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  color: white;
  font-size: 1rem;
  flex-shrink: 0;
}

.project-info {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
}

.project-name {
  font-size: 1.125rem;
  font-weight: 600;
  color: #1d1d1f;
  margin: 0;
}

.project-subtitle {
  font-size: 0.875rem;
  color: #86868b;
  margin: 0;
}

.project-dropdown {
  position: relative;
}

.project-select {
  background: #f2f2f7;
  border: 1px solid #e5e5ea;
  border-radius: 12px;
  padding: 0.5rem 2rem 0.5rem 1rem;
  font-size: 0.875rem;
  color: #1d1d1f;
  cursor: pointer;
  outline: none;
  transition: all 0.2s ease;
  appearance: none;
}

.project-select:hover {
  background: #e8e8ed;
}

.project-select:focus {
  border-color: #007AFF;
  box-shadow: 0 0 0 3px rgba(0, 122, 255, 0.1);
}

.dropdown-icon {
  position: absolute;
  right: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  width: 1rem;
  height: 1rem;
  color: #86868b;
  pointer-events: none;
}

.search-container {
  position: relative;
  width: 100%;
  max-width: 400px;
}

.search-icon {
  position: absolute;
  left: 1rem;
  top: 50%;
  transform: translateY(-50%);
  width: 1.25rem;
  height: 1.25rem;
  color: #86868b;
  pointer-events: none;
}

.search-input {
  width: 100%;
  padding: 0.75rem 1rem 0.75rem 3rem;
  background: #f2f2f7;
  border: 1px solid #e5e5ea;
  border-radius: 12px;
  font-size: 1rem;
  color: #1d1d1f;
  outline: none;
  transition: all 0.2s ease;
}

.search-input:focus {
  border-color: #007AFF;
  background: white;
  box-shadow: 0 0 0 3px rgba(0, 122, 255, 0.1);
}

.clear-button {
  position: absolute;
  right: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  background: none;
  border: none;
  padding: 0.5rem;
  border-radius: 8px;
  color: #86868b;
  cursor: pointer;
  transition: all 0.2s ease;
}

.clear-button:hover {
  background: rgba(0, 0, 0, 0.05);
  color: #1d1d1f;
}

.clear-icon {
  width: 1rem;
  height: 1rem;
}

.action-buttons {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.action-button {
  background: none;
  border: 1px solid #e5e5ea;
  padding: 0.75rem;
  border-radius: 12px;
  color: #1d1d1f;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.action-button:hover {
  background: rgba(0, 0, 0, 0.05);
  border-color: #d2d2d7;
}

.action-button.primary {
  background: linear-gradient(135deg, #007AFF 0%, #0051D5 100%);
  color: white;
  border: none;
  padding: 0.5rem 0.9rem;
  gap: 0.4rem;
  box-shadow: 0 2px 10px rgba(0, 122, 255, 0.3);
  border-radius: 10px;
  min-width: 96px;
}

.action-button.primary:hover {
  background: linear-gradient(135deg, #0051D5 0%, #003D99 100%);
  transform: translateY(-1px);
  box-shadow: 0 4px 20px rgba(0, 122, 255, 0.4);
}

.action-button.outline {
  border: 2px solid #007AFF;
  color: #007AFF;
  background: transparent;
}

.action-button.outline:hover {
  background: rgba(0, 122, 255, 0.1);
}

.button-icon {
  width: 1rem;
  height: 1rem;
}

.button-text {
  font-weight: 500;
  font-size: 0.8125rem;
  white-space: nowrap;
}

.user-profile {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding-left: 1rem;
  border-left: 1px solid #e5e5ea;
}

.user-info {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.125rem;
}

.user-name {
  font-size: 0.875rem;
  font-weight: 600;
  color: #1d1d1f;
  margin: 0;
}

.user-role {
  font-size: 0.75rem;
  color: #86868b;
  margin: 0;
}

.user-avatar {
  width: 2rem;
  height: 2rem;
  border-radius: 50%;
  background: linear-gradient(135deg, #007AFF 0%, #0051D5 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-weight: 600;
  font-size: 0.875rem;
  flex-shrink: 0;
}

/* 移动端菜单 */
.mobile-menu-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
  z-index: 1000;
  display: none;
}

.mobile-menu {
  position: absolute;
  top: 0;
  left: 0;
  width: 85%;
  max-width: 320px;
  height: 100%;
  background: white;
  border-radius: 0 24px 24px 0;
  display: flex;
  flex-direction: column;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
}

.mobile-menu-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 1.5rem;
  border-bottom: 1px solid #f2f2f7;
}

.mobile-menu-title {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 600;
  color: #1d1d1f;
}

.close-button {
  background: none;
  border: none;
  padding: 0.75rem;
  border-radius: 12px;
  color: #86868b;
  cursor: pointer;
  transition: all 0.2s ease;
}

.close-button:hover {
  background: #f2f2f7;
  color: #1d1d1f;
}

.close-icon {
  width: 1.25rem;
  height: 1.25rem;
}

.mobile-menu-content {
  flex: 1;
  overflow-y: auto;
  padding: 1rem;
}

.mobile-project-item {
  background: none;
  border: none;
  padding: 1rem;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  gap: 1rem;
  text-align: left;
  width: 100%;
}

.mobile-project-item:hover {
  background: #f2f2f7;
}

.mobile-project-item.active {
  background: rgba(0, 122, 255, 0.1);
  color: #007AFF;
}

.project-icon-small {
  width: 2rem;
  height: 2rem;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  color: white;
  font-size: 0.875rem;
  flex-shrink: 0;
}

.mobile-project-item .project-name {
  font-size: 1rem;
  font-weight: 500;
  color: #1d1d1f;
  margin-bottom: 0.125rem;
}

.mobile-project-item .task-count {
  font-size: 0.875rem;
  color: #86868b;
}

.mobile-menu-actions {
  padding: 1rem;
  border-top: 1px solid #f2f2f7;
}

/* 移动端增强 */
.mobile-menu-overlay {
  display: block;
}

/* 动画效果 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* 响应式设计 */
@media (max-width: 1024px) {
  .header-content {
    padding: 1rem 1.5rem;
  }

  .header-center {
    order: -1;
    flex: 1;
    min-width: 0;
  }

  .header-left {
    order: 0;
  }

  .header-right {
    order: 1;
  }
}

@media (max-width: 768px) {
  .header-content {
    padding: 1rem;
    flex-direction: column;
    gap: 1rem;
  }

  .header-left,
  .header-center,
  .header-right {
    order: initial;
    width: 100%;
    justify-content: center;
  }

  .search-container {
    max-width: none;
  }

  .user-role {
    display: none;
  }

  .action-buttons {
    gap: 0.25rem;
  }

  .action-button.secondary .button-text {
    display: none;
  }
}

@media (max-width: 480px) {
  .project-subtitle {
    display: none;
  }

  .user-info {
    display: none;
  }
}
</style>

<style>
@media (min-width: 769px) {
  .mobile-menu-overlay {
    display: none !important;
  }
}
</style>
