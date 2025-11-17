<template>
  <div class="main-layout" :class="{ 'sidebar-collapsed': !sidebarExpanded, 'drawer-mode': drawerMode }">
    <!-- 顶部导航栏 -->
    <header class="header" v-if="$slots.header">
      <slot name="header" />
    </header>

    <!-- 主体内容区域 -->
    <div class="main-container">
      <aside class="sidebar" v-if="$slots.sidebar">
        <div class="sidebar-content">
          <slot name="sidebar" />
        </div>
      </aside>

      <!-- 主内容区域 -->
      <main class="main-content">
        <div class="content-wrapper">
          <slot name="main" />
        </div>
      </main>
      
    </div>
  </div>
</template>

<script setup>
const { sidebarExpanded, drawerMode } = defineProps({
  sidebarExpanded: {
    type: Boolean,
    default: true
  },
  drawerMode: {
    type: Boolean,
    default: false
  }
})
const emit = defineEmits(['close-sidebar','open-sidebar'])
</script>

<style scoped>
.main-layout {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: linear-gradient(135deg, #f2f2f7 0%, #ffffff 100%);
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', sans-serif;
}

.header {
  flex-shrink: 0;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(20px);
  border-bottom: 1px solid rgba(229, 229, 234, 0.5);
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
  z-index: 100;
}

.main-container {
  flex: 1;
  display: flex;
  overflow: hidden;
  min-height: 0;
}

.sidebar {
  width: 300px;
  flex-shrink: 0;
  background: rgba(255, 255, 255, 0.8);
  backdrop-filter: blur(20px);
  border-right: 1px solid rgba(229, 229, 234, 0.5);
  overflow-y: auto;
  overflow-x: hidden;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.sidebar-content {
  padding: 1.5rem;
  height: 100%;
}

.main-content {
  flex: 1;
  overflow: hidden;
  position: relative;
}

.content-wrapper {
  height: 100%;
  overflow: hidden;
}

/* 滚动条样式 */
.sidebar::-webkit-scrollbar {
  width: 4px;
}

.sidebar::-webkit-scrollbar-track {
  background: transparent;
}

.sidebar::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.1);
  border-radius: 2px;
}

.sidebar::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 0, 0, 0.2);
}

.main-content::-webkit-scrollbar {
  width: 6px;
}

.main-content::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.05);
  border-radius: 3px;
}

.main-content::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.1);
  border-radius: 3px;
}

.main-content::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 0, 0, 0.2);
}

/* 侧边栏收起状态 */
.main-layout.sidebar-collapsed .sidebar {
  width: 0;
  opacity: 0;
  pointer-events: none;
}

.main-layout.drawer-mode .main-container {
  position: relative;
}

.main-layout.drawer-mode .sidebar {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 320px;
  box-shadow: 0 20px 40px rgba(0,0,0,0.12);
  transform: translateX(-100%);
  opacity: 0;
  pointer-events: none;
  border-right: none;
  border: 1px solid rgba(229,229,234,0.5);
  z-index: 1001;
}

.main-layout.drawer-mode:not(.sidebar-collapsed) .sidebar {
  transform: translateX(0);
  opacity: 1;
  pointer-events: auto;
}

.sidebar-backdrop {
  position: absolute;
  inset: 0;
  background: rgba(0,0,0,0.25);
  backdrop-filter: blur(2px);
  z-index: 1000;
}

/* 响应式设计 */
@media (max-width: 1024px) {
  .sidebar {
    width: 250px;
  }
}

@media (max-width: 768px) {
  .main-container {
    flex-direction: column;
  }

  .sidebar {
    width: 100%;
    height: 300px;
    border-right: none;
    border-bottom: 1px solid rgba(229, 229, 234, 0.5);
  }

  .sidebar-content {
    padding: 1rem;
  }

  .main-layout.sidebar-collapsed .sidebar {
    height: 0;
    border-bottom: none;
  }

  .main-content {
    flex: 1;
  }
}

/* 动画效果 */
.sidebar {
  transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1),
              opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

/* 响应触摸优化 */
@media (hover: none) and (pointer: coarse) {
  .sidebar {
    scrollbar-width: thin;
    scrollbar-color: rgba(0, 0, 0, 0.3) transparent;
  }

  .sidebar::-webkit-scrollbar {
    width: 3px;
  }

  .content-wrapper {
    -webkit-overflow-scrolling: touch;
    overscroll-behavior: contain;
  }
}
</style>
