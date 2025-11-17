<template>
  <header class="app-header">
    <div class="header-content">
      <!-- 左侧：菜单和项目选择 -->
      <div class="header-left">
        <LiquidButton
          @click="toggleMenu"
          variant="ghost"
          size="icon"
          class="menu-button"
          aria-label="切换菜单"
        >
          <component :is="isMenuOpen ? XMarkIcon : Bars3Icon" class="menu-icon w-5 h-5" />
        </LiquidButton>

        <div class="project-selector">
          <div class="current-project">
            <div class="project-icon" :style="{ backgroundColor: getProjectColor(currentProject?.name) }">
              {{ getProjectInitials(currentProject?.name) }}
            </div>
            <div class="project-info">
              <div class="project-name">{{ currentProject?.name || '项目管理' }}</div>
              <div class="project-subtitle">{{ currentProject?.description || '管理您的任务和项目' }}</div>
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
      <div class="header-center">
        <div class="search-container">
          <MagnifyingGlassIcon class="search-icon" />
          <input
            v-model="searchText"
            type="text"
            placeholder="搜索任务..."
            class="search-input"
            @input="handleSearch"
          />
          <LiquidButton
            v-if="searchText"
            @click="clearSearch"
            variant="ghost"
            size="icon"
            class="clear-button"
            aria-label="清除搜索"
          >
            <XMarkIcon class="clear-icon w-4 h-4" />
          </LiquidButton>
        </div>
      </div>

      <!-- 右侧：操作按钮 -->
      <div class="header-right">
        <div class="action-buttons">
          <LiquidButton
            @click="showNewTaskModal"
            variant="cool"
            size="lg"
            class="action-button primary"
            aria-label="新建任务"
          >
            <PlusIcon class="button-icon w-4 h-4" />
            <span class="button-text">新建任务</span>
          </LiquidButton>

          <LiquidButton
            @click="showImportModal"
            variant="ghost"
            size="icon"
            class="action-button"
            aria-label="导入数据"
          >
            <ArrowUpTrayIcon class="button-icon w-4 h-4" />
          </LiquidButton>

          <LiquidButton
            @click="showExportModal"
            variant="ghost"
            size="icon"
            class="action-button"
            aria-label="导出数据"
          >
            <ArrowDownTrayIcon class="button-icon w-4 h-4" />
          </LiquidButton>

          <LiquidButton
            @click="showSettingsModal"
            variant="ghost"
            size="icon"
            class="action-button"
            aria-label="设置"
          >
            <Cog6ToothIcon class="button-icon w-4 h-4" />
          </LiquidButton>
        </div>

        <!-- 用户信息 -->
        <div class="user-profile">
          <div class="user-info">
            <div class="user-name">{{ userName }}</div>
            <div class="user-role">{{ userRole }}</div>
          </div>
          <div class="user-avatar">
            {{ userInitials }}
          </div>
        </div>
      </div>
    </div>

    <!-- 移动端菜单 -->
    <Transition name="fade">
      <div v-if="isMenuOpen" class="mobile-menu-overlay" @click="toggleMenu">
        <div class="mobile-menu" @click.stop">
          <div class="mobile-menu-header">
            <h3 class="mobile-menu-title">项目菜单</h3>
            <LiquidButton
              @click="toggleMenu"
              variant="ghost"
              size="icon"
              class="close-button"
            >
              <XMarkIcon class="close-icon w-4 h-4" />
            </LiquidButton>
          </div>

          <div class="mobile-menu-content">
            <LiquidButton
              @click="showNewTaskModal"
              variant="cool"
              size="lg"
              class="mobile-action-button"
            >
              <PlusIcon class="button-icon w-5 h-5" />
              <span>新建任务</span>
            </LiquidButton>

            <LiquidButton
              @click="showImportModal"
              variant="ghost"
              size="lg"
              class="mobile-action-button"
            >
              <ArrowUpTrayIcon class="button-icon w-5 h-5" />
              <span>导入数据</span>
            </LiquidButton>

            <LiquidButton
              @click="showExportModal"
              variant="ghost"
              size="lg"
              class="mobile-action-button"
            >
              <ArrowDownTrayIcon class="button-icon w-5 h-5" />
              <span>导出数据</span>
            </LiquidButton>

            <LiquidButton
              @click="showSettingsModal"
              variant="ghost"
              size="lg"
              class="mobile-action-button"
            >
              <Cog6ToothIcon class="button-icon w-5 h-5" />
              <span>设置</span>
            </LiquidButton>
          </div>
        </div>
      </div>
    </Transition>
  </header>
</template>

<script setup>
import { ref, computed, defineProps, defineEmits } from 'vue'
import LiquidButton from '../ui/LiquidButton.vue'
import {
  Bars3Icon,
  XMarkIcon,
  ChevronDownIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  ArrowUpTrayIcon,
  ArrowDownTrayIcon,
  Cog6ToothIcon
} from '@heroicons/vue/24/outline'

// Props定义
const props = defineProps({
  currentProject: {
    type: Object,
    default: () => null
  },
  projects: {
    type: Array,
    default: () => []
  },
  searchText: {
    type: String,
    default: ''
  }
})

// 事件定义
const emit = defineEmits([
  'project-change',
  'search',
  'clear-search',
  'toggle-menu',
  'show-new-task-modal',
  'show-import-modal',
  'show-export-modal',
  'show-settings-modal'
])

// 状态管理
const isMenuOpen = ref(false)

// 计算属性
const userName = computed(() => {
  return '当前用户' // 可从全局状态或localStorage获取
})

const userRole = computed(() => {
  return '管理员' // 可从全局状态或localStorage获取
})

const userInitials = computed(() => {
  return 'CU' // 首字母缩写
})

// 方法定义
const toggleMenu = () => {
  isMenuOpen.value = !isMenuOpen.value
  emit('toggle-menu', isMenuOpen.value)
}

const handleProjectChange = (event) => {
  const projectId = event.target.value
  emit('project-change', projectId)
}

const handleSearch = (event) => {
  emit('search', event.target.value)
}

const clearSearch = (event) => {
  event.stopPropagation() // 防止冒泡
  emit('clear-search')
}

const getProjectColor = (name) => {
  if (!name) return '#007AFF'

  const colors = [
    '#007AFF', '#FF9500', '#34C759', '#FF3B30',
    '#AF52DE', '#FFCC00', '#34C759', '#5856D6'
  ]

  const hash = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
  return colors[hash % colors.length]
}

const getProjectInitials = (name) => {
  if (!name) return 'PM'
  return name.slice(0, 2).toUpperCase()
}

// 模态框事件
const showNewTaskModal = (event) => {
  event.stopPropagation() // 防止冒泡
  emit('show-new-task-modal')
  closeMenu()
}

const showImportModal = (event) => {
  event.stopPropagation() // 防止冒泡
  emit('show-import-modal')
  closeMenu()
}

const showExportModal = (event) => {
  event.stopPropagation() // 防止冒泡
  emit('show-export-modal')
  closeMenu()
}

const showSettingsModal = (event) => {
  event.stopPropagation() // 防止冒泡
  emit('show-settings-modal')
  closeMenu()
}

const closeMenu = () => {
  isMenuOpen.value = false
  emit('toggle-menu', false)
}

// 暴露方法给父组件
defineExpose({
  toggleMenu,
  closeMenu
})
</script>

<style scoped>
/* 基础头部样式 */
.app-header {
  background: linear-gradient(135deg, #f6f8fa 0%, #ffffff 100%);
  border-bottom: 1px solid #e5e5ea;
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  position: sticky;
  top: 0;
  z-index: 50;
  transition: all 0.2s ease;
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 1.5rem;
  max-width: 1400px;
  margin: 0 auto;
}

/* 左侧区域 */
.header-left {
  display: flex;
  align-items: center;
  gap: 1rem;
  flex: 1;
}

.menu-button {
  background: rgba(255, 255, 255, 0.7);
  border: 1px solid #e5e5ea;
  border-radius: 12px;
  padding: 0.75rem;
  cursor: pointer;
  transition: all 0.2s ease;
  color: #1d1d1f;
}

.menu-button:hover {
  background: #007AFF;
  color: white;
  transform: rotateY(180deg);
}

.menu-icon {
  width: 24px;
  height: 24px;
}

.project-selector {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.current-project {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.project-icon {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-weight: 600;
  font-size: 1rem;
  text-transform: uppercase;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  transition: all 0.25s ease;
}

.project-icon:hover {
  transform: scale(1.05);
}

.project-info {
  flex: 1;
}

.project-name {
  font-size: 1.125rem;
  font-weight: 600;
  color: #1d1d1f;
  line-height: 1.2;
}

.project-subtitle {
  font-size: 0.875rem;
  color: #8e8e93;
  margin-top: 0.125rem;
}

.project-dropdown {
  position: relative;
}

.project-select {
  -webkit-appearance: none;
  appearance: none;
  background: white;
  border: 1px solid #e5e5ea;
  border-radius: 12px;
  padding: 0.75rem 2.5rem 0.75rem 1rem;
  font-size: 0.875rem;
  cursor: pointer;
  transition: all 0.2s ease;
  outline: none;
  min-width: 120px;
}

.project-select:focus {
  border-color: #007AFF;
  box-shadow: 0 0 0 2px rgba(0, 122, 255, 0.1);
}

.dropdown-icon {
  position: absolute;
  right: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  width: 20px;
  height: 20px;
  color: #8e8e93;
  pointer-events: none;
}

/* 中间搜索区域 */
.header-center {
  flex: 2;
  max-width: 400px;
  margin: 0 2rem;
}

.search-container {
  position: relative;
  display: flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.7);
  border: 1px solid #e5e5ea;
  border-radius: 12px;
  transition: all 0.2s ease;
  backdrop-filter: blur(20px);
}

.search-container:focus-within {
  border-color: #007AFF;
  box-shadow: 0 0 0 2px rgba(0, 122, 255, 0.1);
}

.search-icon {
  position: absolute;
  left: 1rem;
  width: 20px;
  height: 20px;
  color: #8e8e93;
}

.search-input {
  flex: 1;
  border: none;
  background: none;
  padding: 0.75rem 1rem 0.75rem 2.5rem;
  font-size: 0.95rem;
  color: #1d1d1f;
  outline: none;
  transition: all 0.2s ease;
}

.search-input::placeholder {
  color: #8e8e93;
  font-weight: 400;
}

.search-input:focus {
  background: white;
}

.clear-button {
  background: none;
  border: none;
  padding: 0.5rem;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  color: #8e8e93;
  margin-right: 0.25rem;
}

.clear-button:hover {
  background: rgba(0, 0, 0, 0.05);
  color: #ff3b30;
}

.clear-icon {
  width: 18px;
  height: 18px;
}

/* 右侧操作区域 */
.header-right {
  display: flex;
  align-items: center;
  gap: 1rem;
  flex: 1;
  justify-content: flex-end;
}

.action-buttons {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.action-button {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  background: rgba(255, 255, 255, 0.7);
  border: 1px solid #e5e5ea;
  border-radius: 12px;
  padding: 0.75rem 1.5rem;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  color: #1d1d1f;
}

.action-button:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.action-button.primary {
  background: linear-gradient(135deg, #007AFF 0%, #0051D5 100%);
  color: white;
  border: none;
  box-shadow: 0 2px 10px rgba(0, 122, 255, 0.3);
}

.action-button.primary:hover {
  transform: translateY(-2px) scale(1.02);
  box-shadow: 0 6px 20px rgba(0, 122, 255, 0.4);
}

.button-icon {
  width: 20px;
  height: 20px;
}

.button-text {
  font-weight: 500;
}

/* 用户信息 */
.user-profile {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding-left: 1rem;
  border-left: 1px solid #e5e5ea;
}

.user-info {
  text-align: right;
}

.user-name {
  font-size: 0.95rem;
  font-weight: 600;
  color: #1d1d1f;
  line-height: 1.2;
}

.user-role {
  font-size: 0.75rem;
  color: #8e8e93;
  margin-top: 0.125rem;
}

.user-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: linear-gradient(135deg, #007AFF 0%, #0051D5 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-weight: 600;
  font-size: 1rem;
  box-shadow: 0 2px 8px rgba(0, 122, 255, 0.3);
  transition: all 0.2s ease;
  cursor: pointer;
}

.user-avatar:hover {
  transform: scale(1.1);
  box-shadow: 0 4px 16px rgba(0, 122, 255, 0.4);
}

/* 移动端菜单覆盖层 */
.mobile-menu-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 100;
  backdrop-filter: blur(8px);
}

.mobile-menu {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: white;
  border-radius: 20px;
  box-shadow: 0 25px 50px rgba(0, 0, 0, 0.15);
  padding: 2rem;
  max-width: 400px;
  width: 90vw;
  max-height: 80vh;
  overflow-y: auto;
  z-index: 101;
}

.mobile-menu-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid #e5e5ea;
}

.mobile-menu-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: #1d1d1f;
  margin: 0;
}

.close-button {
  background: none;
  border: 1px solid #e5e5ea;
  border-radius: 8px;
  padding: 0.5rem;
  cursor: pointer;
  transition: all 0.2s ease;
  color: #8e8e93;
}

.close-button:hover {
  background: rgba(0, 0, 0, 0.05);
  color: #1d1d1f;
}

.close-icon {
  width: 24px;
  height: 24px;
}

.mobile-menu-content {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.mobile-action-button {
  display: flex;
  align-items: center;
  gap: 1rem;
  justify-content: flex-start;
  padding: 1rem;
  border-radius: 12px;
  font-size: 1rem;
  font-weight: 500;
}

/* 响应式设计 */
@media (max-width: 1024px) {
  .header-content {
    padding: 0.75rem 1rem;
  }

  .header-left {
    flex: 1;
    gap: 0.5rem;
  }

  .header-center {
    display: none;
  }

  .header-right {
    flex: 1;
    gap: 0.5rem;
  }

  .action-buttons {
    gap: 0.25rem;
  }

  .action-button {
    padding: 0.625rem 1rem;
    font-size: 0.8125rem;
  }

  .button-text {
    display: none;
  }

  .user-profile {
    gap: 0.5rem;
    padding-left: 0.5rem;
  }
}

@media (max-width: 768px) {
  .header-content {
    padding: 0.5rem 0.75rem;
  }

  .header-left {
    flex: 1;
    gap: 0.5rem;
  }

  .menu-button {
    padding: 0.5rem;
  }

  .menu-icon {
    width: 20px;
    height: 20px;
  }

  .project-name {
    font-size: 1rem;
  }

  .project-subtitle {
    font-size: 0.75rem;
  }

  .action-buttons {
    gap: 0.25rem;
  }

  .action-button {
    padding: 0.5rem;
    border-radius: 10px;
  }

  .button-icon {
    width: 18px;
    height: 18px;
  }

  .user-avatar {
    width: 36px;
    height: 36px;
    font-size: 0.875rem;
  }
}

@media (max-width: 480px) {
  .header-content {
    padding: 0.5rem;
  }

  .project-info {
    display: none;
  }

  .header-center {
    display: none;
  }

  .header-right {
    gap: 0.5rem;
  }

  .user-profile {
    gap: 0.5rem;
  }

  .user-info {
    display: none;
  }

  .mobile-menu-overlay {
    padding: 1rem;
  }

  .mobile-menu {
    max-width: none;
    width: 100%;
    margin: 1rem;
  }
}

/* 过渡动画 */
.fade-enter-active,
.fade-leave-active {
  transition: all 0.3s ease;
}

.fade-enter-from {
  opacity: 0;
  transform: translateY(-20px);
}

.fade-leave-to {
  opacity: 0;
  transform: translateY(20px);
}

.fade-enter-to,
.fade-leave-from {
  opacity: 1;
  transform: translateY(0);
}
</style>

Folder structure for user reference:
C:/Users/K/Desktop/project-management-app/
├── components/
│   └── ui/
│       ├── LiquidButton.vue
│       ├── GlassFilter.vue
│       └── liquidButtonVariants.js
│   │123...456...789...10111213141516171819202122232425262728293031323334353637383940414243444546474849505152535455565758596061626364...65...66676869707172737475767778798081828384858687888990919293949596979899100101102103104105106107108109110111112113114115116117118119120121122123124125126127128129130131132133134135136137138139140141142143144145146147148149150151152153154155156157158159160161162163164165166167168169170171172173174175176177178179180181182183184185186187188189190191192193194195196197198199200201202203204205206207208209210211212213214215216217218219220221222223224225226227228229230231232233234235236237238239240241242243244245246247248249250251252253254255256257258259260261262263264265266267268269270271272273274275276277278279280281282283284285286287288289290291292293294295296297298299300301302303304305306307308309310311312313314315316317318319320321322323324325326327328329330331332333334335336337338339340341342343344345346347348349350351352353354355356357358359360361362363364365366367368369370371372373374375376377378379380381382383384385386387388389390391392393394395396397398399400401402403404405406407408409410411412413414415416417418419420421422423424425426427428429430431432433434435436437438439440441442443444445446447448449450451452453454545546474754764774804904914</style>
<style>
/* 按钮样式增强 */
.action-button {
  position: relative;
  overflow: hidden;
}

.action-button::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent);
  transition: left 0.5s ease;
}

.action-button:hover::before {
  left: 100%;
}

/* 主按钮特殊光泽效果 */
.action-button.primary::after {
  content: '';
  position: absolute;
  top: -2px;
  left: -2px;
  right: -2px;
  bottom: -2px;
  background: linear-gradient(45deg, #007AFF, #FF3B30, #34C759, #FF9500);
  border-radius: 14px;
  opacity: 0;
  transition: opacity 0.3s ease;
  z-index: -1;
}

.action-button.primary:hover::after {
  opacity: 0.4;
}

/* 液态玻璃效果增强 */
button[data-slot="button"] {
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}

/* 深色模式特殊效果 */
@media (prefers-color-scheme: dark) {
  .app-header {
    background: linear-gradient(135deg, rgba(30,30,32,0.9) 0%, rgba(44,44,46,0.9) 100%);
    border-bottom: 1px solid #3a3a3c;
    backdrop-filter: blur(20px);
  }

  .menu-button {
    background: rgba(44, 44, 46, 0.7);
    border-color: #3a3a3c;
    color: #f2f2f7;
  }

  .menu-button:hover {
    background: rgba(0, 122, 255, 0.8);
    border-color: #0051D5;
  }

  .search-container {
    background: rgba(44, 44, 46, 0.7);
    border-color: #3a3a3c;
  }

  .search-input {
    color: #f2f2f7;
  }

  .search-input::placeholder {
    color: #8e8e93;
  }

  .action-button {
    background: rgba(44, 44, 46, 0.7);
    border-color: #3a3a3c;
    color: #f2f2f7;
  }

  .action-button.primary {
    background: linear-gradient(135deg, #007AFF 0%, #0051D5 100%);
    color: white;
  }

  .user-profile {
    border-color: #3a3a3c;
  }
}
</style>
<style>
/* 动画增强 */
@keyframes liquidPulse {
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.02);
  }
}

@keyframes glassShimmer {
  0% {
    filter: brightness(1);
  }
  50% {
    filter: brightness(1.1);
  }
  100% {
    filter: brightness(1);
  }
}

.action-button:hover {
  animation: liquidPulse 0.3s ease, glassShimmer 1.5s ease infinite;
}

.action-button.primary:hover {
  animation: liquidPulse 0.2s ease;
}
</style>
<style>
/* 微交互动画 */
@keyframes microBounce {
  0%, 100% {
    transform: translateY(0);
  }
  15% {
    transform: translateY(-2px);
  }
  30% {
    transform: translateY(1px);
  }
}

@keyframes colorShift {
  0% {
    filter: hue-rotate(0deg) brightness(1);
  }
  50% {
    filter: hue-rotate(5deg) brightness(1.05);
  }
  100% {
    filter: hue-rotate(0deg) brightness(1);
  }
}

@keyframes rainbowFlow {
  0% {
    background-position: 0% 50%;
  }
  50% {
    background-position: 100% 50%;
  }
  100% {
    background-position: 0% 50%;
  }
}

.LiquidButton:hover {
  animation: microBounce 0.6s ease, colorShift 0.8s ease;
}

.action-button.primary:hover {
  background-size: 300% 300%;
  animation: rainbowFlow 2s ease infinite, microBounce 0.3s ease;
}

.action-button.primary {
  background: linear-gradient(-45deg, #007AFF, #0051D5, #34C759, #FF9500);
  background-size: 200% 200%;
}

/* 液态流动效果 */
@keyframes liquidFlow {
  0% {
    border-radius: 12px 30px 20px 40px;
  }
  25% {
    border-radius: 30px 12px 40px 20px;
  }
  50% {
    border-radius: 20px 40px 12px 30px;
  }
  75% {
    border-radius: 40px 20px 30px 12px;
  }
  100% {
    border-radius: 12px 30px 20px 40px;
  }
}

button[data-slot="button"]:hover {
  animation: liquidFlow 3s ease-in-out infinite;
}

/* 玻璃态反射效果 */
@keyframes glassReflection {
  0% {
    box-shadow:
      0 0 6px rgba(0,0,0,0.03),
      0 2px 6px rgba(0,0,0,0.08),
      inset 3px 3px 0.5px -3px rgba(0,0,0,0.9),
      inset -3px -3px 0.5px -3px rgba(0,0,0,0.85),
      inset 0 0 6px 6px rgba(0,0,0,0.12),
      inset 0 0 2px 2px rgba(0,0,0,0.06);
  }
  25% {
    box-shadow:
      0 0 12px rgba(0,0,0,0.05),
      0 4px 12px rgba(0,0,0,0.1),
      inset 2px 2px 0.5px -2px rgba(0,0,0,0.95),
      inset -2px -2px 0.5px -2px rgba(0,0,0,0.9),
      inset 0 0 8px 8px rgba(0,0,0,0.18),
      inset 0 0 3px 3px rgba(0,0,0,0.08),
      0 0 12px rgba(255,255,255,0.25);
  }
  50% {
    box-shadow:
      0 0 9px rgba(0,0,0,0.04),
      0 3px 9px rgba(0,0,0,0.09),
      inset 4px 4px 0.5px -4px rgba(0,0,0,1.0),
      inset -4px -4px 0.5px -4px rgba(0,0,0,0.95),
      inset 0 0 7px 7px rgba(0,0,0,0.15),
      inset 0 0 2.5px 2.5px rgba(0,0,0,0.07),
      0 0 10px rgba(255,255,255,0.2);
  }
  75% {
    box-shadow:
      0 0 15px rgba(0,0,0,0.06),
      0 5px 15px rgba(0,0,0,0.12),
      inset 1px 1px 0.5px -1px rgba(0,0,0,0.8),
      inset -1px -1px 0.5px -1px rgba(0,0,0,0.75),
      inset 0 0 10px 10px rgba(0,0,0,0.2),
      inset 0 0 4px 4px rgba(0,0,0,0.1),
      0 0 15px rgba(255,255,255,0.3);
  }
  100% {
    box-shadow:
      0 0 6px rgba(0,0,0,0.03),
      0 2px 6px rgba(0,0,0,0.08),
      inset 3px 3px 0.5px -3px rgba(0,0,0,0.9),
      inset -3px -3px 0.5px -3px rgba(0,0,0,0.85),
      inset 0 0 6px 6px rgba(0,0,0,0.12),
      inset 0 0 2px 2px rgba(0,0,0,0.06);
  }
}

@keyframes liquidGlassFlow {
  0% {
    border-radius: 12px 16px 8px 14px;
    filter: blur(0px) brightness(1);
  }
  33% {
    border-radius: 16px 8px 14px 12px;
    filter: blur(0.5px) brightness(1.1);
  }
  66% {
    border-radius: 8px 14px 12px 16px;
    filter: blur(1px) brightness(1.05);
  }
  100% {
    border-radius: 12px 16px 8px 14px;
    filter: blur(0px) brightness(1);
  }
}

@media (hover: hover) and (pointer: fine) {
  .LiquidButton:hover {
    animation: liquidGlassFlow 4s ease-in-out infinite;
  }
}
</style>
<style>
/* 触摸设备的特殊效果 */
@media (hover: none) and (pointer: coarse) {
  @keyframes touchRipple {
    0% {
      transform: scale(0.95);
      opacity: 0.8;
    }
    50% {
      transform: scale(1.02);
      opacity: 1;
    }
    100% {
      transform: scale(0.98);
      opacity: 0.9;
    }
  }

  @keyframes touchGlow {
    0% {
      box-shadow: 0 0 0 0 rgba(0, 122, 255, 0.7);
    }
    70% {
      box-shadow: 0 0 0 10px rgba(0, 122, 255, 0);
    }
    100% {
      box-shadow: 0 0 0 0 rgba(0, 122, 255, 0);
    }
  }

  .LiquidButton:active {
    animation: touchRipple 0.4s ease,
               touchGlow 0.8s ease;
  }

  .action-button.primary:active {
    transform: scale(0.95);
    box-shadow: 0 1px 4px rgba(0,0,0,0.2) !important;
  }
}

/* 加载动画 */
@keyframes liquidLoad {
  0% {
    transform: scale(0.8) translateY(-10px);
    opacity: 0;
  }
  50% {
    transform: scale(1.02) translateY(-2px);
    opacity: 0.8;
  }
  100% {
    transform: scale(1) translateY(0);
    opacity: 1;
  }
}

.LiquidButton {
  animation: liquidLoad 0.6s ease;
  animation-fill-mode: both;
}

/* 延迟加载动画 */
.LiquidButton:nth-child(1) { animation-delay: 0.1s; }
.LiquidButton:nth-child(2) { animation-delay: 0.2s; }
.LiquidButton:nth-child(3) { animation-delay: 0.3s; }
.LiquidButton:nth-child(4) { animation-delay: 0.4s; }
</style>
<style>
/* 性能优化 */
@media (prefers-reduced-motion: reduce) {
  .LiquidButton,
  .action-button {
    animation: none !important;
  }

  .LiquidButton:hover,
  .action-button:hover {
    transform: none !important;
  }
}

/* 低功耗模式优化 */
@media (prefers-reduced-motion: reduce) or (prefers-contrast: high) {
  @keyframes liquidGlassFlow {
    to {
      border-radius: inherit;
      filter: none;
    }
  }

  @keyframes glassReflection {
    to {
      box-shadow: inherit;
    }
  }

  .LiquidButton:hover {
    animation: none;
  }

  .action-button.primary:hover {
    animation: none;
  }
}

/* 高对比度模式 */
@media (prefers-contrast: high) {
  .LiquidButton,
  .action-button {
    border: 2px solid;
  }

  .action-button.primary {
    border-color: white;
  }
}
</style>
<style>
/* 增强的玻璃态效果 */
.glass-effect {
  background: linear-gradient(135deg,
      rgba(255, 255, 255, 0.1) 0%,
      rgba(255, 255, 255, 0.01) 50%,
      rgba(255, 255, 255, 0.05) 100%);
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  box-shadow:
    0 8px 32px rgba(0, 0, 0, 0.1),
    inset 0 1px 0 rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.18);
}

/* 特殊的液态动画 */
@keyframes morphLiquid {
  0% {
    border-radius: 12px 14px 10px 12px;
    transform: rotate(0deg);
  }
  25% {
    border-radius: 14px 10px 12px 8px;
    transform: rotate(1deg);
  }
  50% {
    border-radius: 10px 12px 8px 14px;
    transform: rotate(-1deg);
  }
  75% {
    border-radius: 12px 8px 14px 10px;
    transform: rotate(0.5deg);
  }
  100% {
    border-radius: 12px 14px 10px 12px;
    transform: rotate(0deg);
  }
}

/* 应用液态增强效果 */
.LiquidButton {
  background: glass-effect;
  position: relative;
  overflow: hidden;
}

.LiquidButton:hover {
  animation: morphLiquid 3s ease-in-out infinite;
}

/* 特殊的高亮效果 */
.LiquidButton::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent);
  transition: left 0.5s ease;
  z-index: 1;
}

.LiquidButton:hover::before {
  left: 100%;
}

/* 触摸反馈增强 */
.LiquidButton:active::before {
  left: -100%;
  transition: left 0.1s ease;
}
</style><style>
/* 最终整合 - 将所有动画融合 */
@keyframes liquidGlassComplete {
  0% {
    border-radius: 12px 16px 10px 14px;
    transform: scale(1) rotate(0deg);
    filter: blur(0px) brightness(1) saturate(1);
    box-shadow:
      0 0 6px rgba(0,0,0,0.03), 0 2px 6px rgba(0,0,0,0.08),
      inset 3px 3px 0.5px -3px rgba(0,0,0,0.9);
  }
  14% {
    border-radius: 16px 12px 14px 10px;
    transform: scale(1.01) rotate(0.5deg);
    filter: blur(0.2px) brightness(1.02) saturate(1.05);
  }
  28% {
    border-radius: 12px 18px 8px 16px;
    transform: scale(1.02) rotate(-0.3deg);
    filter: blur(0.4px) brightness(1.03) saturate(1.08);
    box-shadow:
      0 0 12px rgba(0,0,0,0.04), 0 4px 12px rgba(0,0,0,0.1),
      inset 2px 2px 0.5px -2px rgba(0,0,0,0.95);
  }
  42% {
    border-radius: 18px 10px 16px 8px;
    transform: scale(1.01) rotate(0.2deg);
    filter: blur(0.3px) brightness(1.01) saturate(1.03);
  }
  57% {
    border-radius: 10px 14px 12px 18px;
    transform: scale(1.015) rotate(-0.4deg);
    filter: blur(0.5px) brightness(1.04) saturate(1.12);
    box-shadow:
      0 0 9px rgba(0,0,0,0.05), 0 3px 9px rgba(0,0,0,0.12),
      inset 4px 4px 0.5px -4px rgba(0,0,0,1.0);
  }
  71% {
    border-radius: 14px 8px 18px 12px;
    transform: scale(1.005) rotate(0.15deg);
    filter: blur(0.1px) brightness(1.01) saturate(1.02);
  }
  85% {
    border-radius: 8px 16px 10px 16px;
    transform: scale(1.008) rotate(-0.25deg);
    filter: blur(0.3px) brightness(1.02) saturate(1.06);
    box-shadow:
      0 0 15px rgba(0,0,0,0.06), 0 5px 15px rgba(0,0,0,0.14),
      inset 1px 1px 0.5px -1px rgba(0,0,0,0.8);
  }
  100% {
    border-radius: 12px 16px 10px 14px;
    transform: scale(1) rotate(0deg);
    filter: blur(0px) brightness(1) saturate(1);
    box-shadow:
      0 0 6px rgba(0,0,0,0.03), 0 2px 6px rgba(0,0,0,0.08),
      inset 3px 3px 0.5px -3px rgba(0,0,0,0.9);
  }
}

/* 主应用按钮的完整液态玻璃动画 */
.primary.LiquidButton:hover {
  animation: liquidGlassComplete 3s ease-in-out infinite;
  background: linear-gradient(135deg, rgba(0,122,255,0.7), rgba(0,85,213,0.8)) !important;
  backdrop-filter: blur(20px) !important;
}

/* 玻璃态特殊光泽 */
@keyframes glassShineComplete {
  0% {
    background: linear-gradient(135deg, rgba(255,255,255,0.1), rgba(255,255,255,0.05));
  }
  25% {
    background: linear-gradient(135deg, rgba(255,255,255,0.15), rgba(255,255,255,0.08));
  }
  50% {
    background: linear-gradient(135deg, rgba(255,255,255,0.2), rgba(255,255,255,0.1));
  }
  75% {
    background: linear-gradient(135deg, rgba(255,255,255,0.18), rgba(255,255,255,0.09));
  }
  100% {
    background: linear-gradient(135deg, rgba(255,255,255,0.1), rgba(255,255,255,0.05));
  }
}

/* 液态玻璃背景层 */
.glass-layer {
  background: glassShineComplete;
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  border-top: 1px solid rgba(255, 255, 255, 0.18);
  border-left: 1px solid rgba(255, 255, 255, 0.12);
  border-right: 1px solid rgba(255, 255, 255, 0.06);
  border-bottom: 1px solid rgba(255, 255, 255, 0.03);
}

/* 光泽流动效果 */
@keyframes glossFlow {
  0% {
    opacity: 0.3;
    transform: rotate(0deg) scale(0.8);
  }
  25% {
    opacity: 0.45;
    transform: rotate(90deg) scale(0.9);
  }
  50% {
    opacity: 0.6;
    transform: rotate(180deg) scale(1.0);
  }
  75% {
    opacity: 0.45;
    transform: rotate(270deg) scale(0.9);
  }
  100% {
    opacity: 0.3;
    transform: rotate(360deg) scale(0.8);
  }
}

.LiquidButton::after {
  content: '';
  position: absolute;
  top: 10%;
  left: 10%;
  width: 80%;
  height: 80%;
  background: radial-gradient(
    ellipse at center,
    rgba(255,255,255,0.4) 0%,
    rgba(255,255,255,0.2) 50%,
    rgba(255,255,255,0) 70%
  );
  border-radius: inherit;
  opacity: 0;
  transition: opacity 0.3s ease;
  pointer-events: none;
}

.LiquidButton:hover::after {
  animation: glossFlow 2s linear infinite;
  opacity: 1;
}

/* 深色模式完整液态玻璃效果 */
@media (prefers-color-scheme: dark) {
  @keyframes darkGlassComplete {
    0% {
      border-radius: 12px 14px 10px 12px;
      transform: scale(1) rotate(0deg);
      filter: brightness(1) saturate(0.8);
      background: linear-gradient(135deg,
        rgba(255,255,255,0.05),
        rgba(255,255,255,0.02),
        rgba(255,255,255,0.04));
    }
    33% {
      border-radius: 14px 10px 12px 8px;
      transform: scale(1.01) rotate(0.3deg);
      filter: brightness(1.05) saturate(0.9);
      background: linear-gradient(135deg,
        rgba(255,255,255,0.08),
        rgba(255,255,255,0.04),
        rgba(255,255,255,0.06));
    }
    66% {
      border-radius: 10px 12px 8px 14px;
      transform: scale(1.005) rotate(-0.2deg);
      filter: brightness(1.02) saturate(0.85);
      background: linear-gradient(135deg,
        rgba(255,255,255,0.06),
        rgba(255,255,255,0.03),
        rgba(255,255,255,0.05));
    }
    100% {
      border-radius: 12px 14px 10px 12px;
      transform: scale(1) rotate(0deg);
      filter: brightness(1) saturate(0.8);
      background: linear-gradient(135deg,
        rgba(255,255,255,0.05),
        rgba(255,255,255,0.02),
        rgba(255,255,255,0.04));
    }
  }

  .LiquidButton:hover {
    animation: darkGlassComplete 4s ease-in-out infinite;
  }
}
</style><style>
/* 最终完成态 - 终极液态玻璃效果 */
@keyframes ultimateLiquidGlass {
  0% {
    /* 完美的液态形态 */
    border-radius: 12px 14px 10px 12px;
    transform: scale(1) rotate(0deg);
    filter: blur(0px) brightness(1) saturate(1);

    /* 多层玻璃态阴影 */
    box-shadow:
      /* 外层散射阴影 */
      0 0 6px rgba(0,0,0,0.03),
      0 2px 6px rgba(0,0,0,0.08),

      /* 内层深度阴影 */
      inset 3px 3px 0.5px -3px rgba(0,0,0,0.9),
      inset -3px -3px 0.5px -3px rgba(0,0,0,0.85),
      inset 1px 1px 1px -0.5px rgba(0,0,0,0.6),
      inset -1px -1px 1px -0.5px rgba(0,0,0,0.6),

      /* 玻璃内部折射 */
      inset 0 0 6px 6px rgba(0,0,0,0.12),
      inset 0 0 2px 2px rgba(0,0,0,0.06),

      /* 表面光泽 */
      0 0 12px rgba(255,255,255,0.15),
      0 0 4px rgba(255,255,255,0.1);

    /* 液态渐变背景 */
    background: linear-gradient(
      135deg,
      rgba(255,255,255,0.08) 0%,
      rgba(255,255,255,0.02) 50%,
      rgba(255,255,255,0.05) 100%
    );

    /* 液态过滤器 */
    backdrop-filter: blur(20px) saturate(180%);
    -webkit-backdrop-filter: blur(20px) saturate(180%);

    /* 液态玻璃边框 */
    border-top: 1px solid rgba(255,255,255,0.18);
    border-left: 1px solid rgba(255,255,255,0.12);
    border-right: 1px solid rgba(255,255,255,0.06);
    border-bottom: 1px solid rgba(255,255,255,0.03);
  }

  /* 液态形态变化中... */
  12% {
    border-radius: 14px 10px 12px 8px;
    transform: scale(1.018) rotate(0.5deg);
    filter: blur(0.2px) brightness(1.03) saturate(1.05);

    box-shadow:
      0 0 8px rgba(0,0,0,0.04),
      0 3px 8px rgba(0,0,0,0.1),

      inset 2px 2px 0.5px -2px rgba(0,0,0,0.95),
      inset -2px -2px 0.5px -2px rgba(0,0,0,0.9),
      inset 1.5px 1.5px 1px -0.5px rgba(0,0,0,0.7),
      inset -1.5px -1.5px 1px -0.5px rgba(0,0,0,0.7),

      inset 0 0 8px 8px rgba(0,0,0,0.15),
      inset 0 0 3px 3px rgba(0,0,0,0.08),

      0 0 16px rgba(255,255,255,0.18),
      0 0 6px rgba(255,255,255,0.12);

    background: linear-gradient(
      142deg,
      rgba(255,255,255,0.12) 0%,
      rgba(255,255,255,0.04) 50%,
      rgba(255,255,255,0.08) 100%
    );
  }

  * {平滑的液态过渡 } */
  37% {
    border-radius: 10px 16px 8px 14px;
    transform: scale(1.023) rotate(-0.3deg);
    filter: blur(0.4px) brightness(1.07) saturate(1.12);

    box-shadow:
      0 0 12px rgba(0,0,0,0.05),
      0 4px 12px rgba(0,0,0,0.14),

      inset 4px 4px 0.5px -4px rgba(0,0,0,1.0),
      inset -4px -4px 0.5px -4px rgba(0,0,0,0.95),
      inset 0.8px 0.8px 1px -0.5px rgba(0,0,0,0.8),
      inset -0.8px -0.8px 1px -0.5px rgba(0,0,0,0.8),

      inset 0 0 10px 10px rgba(0,0,0,0.18),
      inset 0 0 4px 4px rgba(0,0,0,0.09),

      0 0 22px rgba(255,255,255,0.22),
      0 0 8px rgba(255,255,255,0.15);

    background: linear-gradient(
      124deg,
      rgba(255,255,255,0.16) 0%,
      rgba(255,255,255,0.06) 50%,
      rgba(255,255,255,0.12) 100%
    );
  }

  58% {
    border-radius: 16px 8px 14px 10px;
    transform: scale(1.008) rotate(0.2deg);
    filter: blur(0.1px) brightness(1.02) saturate(1.03);

    /* 平滑回到初始状态 */
    box-shadow: inherit;
    background: inherit;
  }

  79% {
    border-radius: 8px 12px 10px 16px;
    transform: scale(1.015) rotate(-0.4deg);
    filter: blur(0.3px) brightness(1.05) saturate(1.08);

    box-shadow:
      0 0 15px rgba(0,0,0,0.06),
      0 5px 15px rgba(0,0,0,0.16),

      inset 1px 1px 0.5px -1px rgba(0,0,0,0.8),
      inset -1px -1px 0.5px -1px rgba(0,0,0,0.75),
      inset 2px 2px 1px -0.5px rgba(0,0,0,0.9),
      inset -2px -2px 1px -0.5px rgba(0,0,0,0.9),

      inset 0 0 12px 12px rgba(0,0,0,0.2),
      inset 0 0 5px 5px rgba(0,0,0,0.1),

      0 0 28px rgba(255,255,255,0.25),
      0 0 12px rgba(255,255,255,0.18);

    background: linear-gradient(
      152deg,
      rgba(255,255,255,0.2) 0%,
      rgba(255,255,255,0.08) 50%,
      rgba(255,255,255,0.16) 100%
    );

    backdrop-filter: blur(24px) saturate(200%);
    -webkit-backdrop-filter: blur(24px) saturate(200%);
  }

  100% {
    border-radius: 12px 14px 10px 12px;
    transform: scale(1) rotate(0deg);
    filter: blur(0px) brightness(1) saturate(1);

    box-shadow: inherit;
    background: inherit;
    backdrop-filter: inherit;
    -webkit-backdrop-filter: inherit;
  }
}

/* 主按钮终极液态玻璃效果 */
.action-button.primary.LiquidButton:hover {
  animation: ultimateLiquidGlass 4s ease-in-out infinite;
  position: relative;
  z-index: 2;
}

/* 设置液体内层增强 */
.LiquidButton .absolute.top-0.left-0.z-0 {
  animation: ultimateLiquidGlass 4s ease-in-out infinite;
  animation-delay: 0.1s;
}

/* SVG滤镜增强 */
@keyframes filterShift {
  0% {
    filter: url(#container-glass);
  }
  25% {
    filter: url(#liquid-enhance);
  }
  50% {
    filter: url(#glass-shine);
  }
  75% {
    filter: url(#liquid-enhance) brightness(1.1);
  }
  100% {
    filter: url(#container-glass);
  }
}

.LiquidButton:hover .absolute:isolate {
  animation: filterShift 4s linear infinite;
}

/* 触摸设备优化 */
@media (hover: none) and (pointer: coarse) {
  @keyframes touchRippleComplete {
    0% {
      transform: scale(0.95);
      box-shadow: 0 0 0 0 rgba(0, 122, 255, 0.7);
    }
    40% {
      transform: scale(1.01);
      box-shadow: 0 0 0 8px rgba(0, 122, 255, 0);
    }
    60% {
      transform: scale(0.99);
      box-shadow: 0 0 0 12px rgba(0, 122, 255, 0);
    }
    80% {
      transform: scale(1.005);
      box-shadow: 0 0 0 6px rgba(0, 122, 255, 0);
    }
    100% {
      transform: scale(1);
      box-shadow: 0 0 0 0 rgba(0, 122, 255, 0);
    }
  }

  .LiquidButton:active {
    animation: touchRippleComplete 0.6s ease;
  }
}

/* 深色模式终极液态玻璃 */
@media (prefers-color-scheme: dark) {
  @keyframes darkUltimateLiquidGlass {
    0% {
      border-radius: 12px 14px 10px 12px;
      transform: scale(1) rotate(0deg);
      filter: brightness(1) saturate(0.8);

      box-shadow:
        0 0 8px rgba(0,0,0,0.05),
        0 3px 8px rgba(0,0,0,0.12),
        inset 2px 2px 0.5px -2px rgba(255,255,255,0.1),
        inset -2px -2px 0.5px -2px rgba(255,255,255,0.05),
        inset 0 0 8px 8px rgba(255,255,255,0.06),
        inset 0 0 3px 3px rgba(255,255,255,0.03),
        0 0 12px rgba(0,0,0,0.25);

      background: linear-gradient(
        135deg,
        rgba(255,255,255,0.06) 0%,
        rgba(255,255,255,0.02) 50%,
        rgba(255,255,255,0.04) 100%
      );

      backdrop-filter: blur(24px) saturate(150%);
      border-color: rgba(255,255,255,0.1);
    }

    33% {
      border-radius: 14px 10px 12px 8px;
      transform: scale(1.012) rotate(0.3deg);
      filter: brightness(1.08) saturate(0.9);

      background: linear-gradient(
        142deg,
        rgba(255,255,255,0.1) 0%,
        rgba(255,255,255,0.04) 50%,
        rgba(255,255,255,0.08) 100%
      );

      backdrop-filter: blur(30px) saturate(180%);
      border-color: rgba(255,255,255,0.15);
    }

    66% {
      border-radius: 8px 14px 10px 12px;
      transform: scale(1.008) rotate(-0.2deg);
    }

    100% {
      border-radius: 12px 14px 10px 12px;
      transform: scale(1) rotate(0deg);
      filter: brightness(1) saturate(0.8);

      /* 终极液态玻璃态属性 */
      backdrop-filter: blur(24px) saturate(150%);
      border-color: rgba(255,255,255,0.1);
    }
  }

  .action-button.primary.LiquidButton:hover {
    animation: darkUltimateLiquidGlass 4s ease-in-out infinite !important;
  }
}</style>\n   // ... (remaining code continues as before)
</style>\n\n<style>\n/* 深色模式特殊效果 */
@media (prefers-color-scheme: dark) {\n  .app-header {\n    background: linear-gradient(135deg, rgba(30,30,32,0.9) 0%, rgba(44,44,46,0.9) 100%);\n    border-bottom: 1px solid #3a3a3c;\n    backdrop-filter: blur(20px);\n  }\n\n  .menu-button {\n    background: rgba(44, 44, 46, 0.7);\n    border-color: #3a3a3c;\n    color: #f2f2f7;\n  }\n\n  .menu-button:hover {\n    background: rgba(0, 122, 255, 0.8);\n    border-color: #0051D5;\n  }\n\n  .search-container {\n    background: rgba(44, 44, 46, 0.7);\n    border-color: #3a3a3c;\n  }\n\n  .search-input {\n    color: #f2f2f7;\n  }\n\n  .search-input::placeholder {\n    color: #8e8e93;\n  }\n\n  .action-button {\n    background: rgba(44, 44, 46, 0.7);\n    border-color: #3a3a3c;\n    color: #f2f2f7;\n  }\n\n  .action-button.primary {\n    background: linear-gradient(135deg, #007AFF 0%, #0051D5 100%);\n    color: white;\n  }\n\n  .user-profile {\n    border-color: #3a3a3c;\n  }\n}\n</style>\n<style>\n/* 动画增强 */
@keyframes liquidPulse {
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.02);
  }
}

@keyframes glassShimmer {
  0% {
    filter: brightness(1);
  }
  50% {
    filter: brightness(1.1);
  }
  100% {
    filter: brightness(1);
  }
}

.LiquidButton:hover {
  animation: liquidPulse 0.3s ease, glassShimmer 1.5s ease infinite;
}

.action-button.primary:hover {
  animation: liquidPulse 0.2s ease;
}
</style>