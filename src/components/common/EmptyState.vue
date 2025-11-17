<template>
  <div class="empty-state">
    <div class="empty-icon">
      <component :is="isSearching ? MagnifyingGlassIcon : ClipboardDocumentIcon" class="icon" />
    </div>

    <div class="empty-content">
      <h2 class="empty-title">
        {{ isSearching ? '搜索无结果' : emptyTitle }}
      </h2>

      <p class="empty-description">
        {{ isSearching ? searchDescription : defaultDescription }}
      </p>

      <div v-if="!isSearching" class="empty-actions">
        <button @click="handleCreateTask" class="primary-button">
          <component :is="PlusIcon" class="button-icon" />
          {{ primaryActionText }}
        </button>

        <div class="secondary-actions">
          <button @click="handleImportData" class="secondary-button">
            <component :is="ArrowUpTrayIcon" class="button-icon" />
            导入数据
          </button>

          <button @click="handleGetHelp" class="secondary-button">
            <component :is="QuestionMarkCircleIcon" class="button-icon" />
            获取帮助
          </button>
        </div>
      </div>

      <div v-else class="search-tips">
        <h3 class="tips-title">搜索建议：</h3>
        <ul class="tips-list">
          <li>检查拼写是否正确</li>
          <li>尝试使用不同的关键词</li>
          <li>搜索任务标题、描述或标签</li>
          <li>清除筛选条件再次搜索</li>
        </ul>

        <button @click="handleClearSearch" class="clear-search-button">
          清除搜索条件
        </button>
      </div>
    </div>

    <!-- 装饰性元素 - 增加的渐变背景 -->
    <div class="decorative-elements">
      <div class="decorative-circle circle-1"></div>
      <div class="decorative-circle circle-2"></div>
      <div class="decorative-circle circle-3"></div>
      <div class="decorative-card card-1"></div>
      <div class="decorative-card card-2"></div>
    </div>
  </div>
</template>

<script setup>
import {
  ClipboardDocumentIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  ArrowUpTrayIcon,
  QuestionMarkCircleIcon
} from '@heroicons/vue/24/outline'

defineProps({
  isSearching: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits([
  'create-task',
  'import-data',
  'get-help',
  'clear-search'
])

// 数据
const emptyTitle = '开始使用看板管理任务'
const defaultDescription = '创建一个任务来开始您的项目管理之旅。您可以添加、编辑、删除任务，并通过拖拽来更新任务状态。'
const searchDescription = '没有找到匹配的任务。请尝试不同的搜索词或清除筛选条件。'
const primaryActionText = '创建第一个任务'

// 方法
const handleCreateTask = () => {
  emit('create-task')
}

const handleImportData = () => {
  emit('import-data')
}

const handleGetHelp = () => {
  emit('get-help')
}

const handleClearSearch = () => {
  emit('clear-search')
}
</script>

<style scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 60vh;
  padding: 2rem;
  position: relative;
  text-align: center;
  background: linear-gradient(135deg, #fbfbfd 0%, #f2f2f7 100%);
  border-radius: 24px;
  margin: 2rem;
  overflow: hidden;
  border: 1px solid rgba(229, 229, 234, 0.5);
}

.empty-icon {
  margin-bottom: 2rem;
  animation: float 3s ease-in-out infinite;
  background: linear-gradient(135deg, rgba(0, 122, 255, 0.1) 0%, rgba(0, 122, 255, 0.05) 100%);
  border-radius: 50%;
  padding: 2rem;
  border: 2px solid rgba(0, 122, 255, 0.1);
}

.empty-icon .icon {
  width: 4rem;
  height: 4rem;
  color: #007AFF;
  filter: drop-shadow(0 4px 8px rgba(0, 122, 255, 0.3));
  transition: all 0.3s ease;
}

.empty-icon:hover .icon {
  transform: scale(1.1);
  filter: drop-shadow(0 8px 16px rgba(0, 122, 255, 0.4));
}

.empty-content {
  max-width: 480px;
  z-index: 1;
  position: relative;
}

.empty-title {
  font-size: 2.5rem;
  font-weight: 700;
  color: #1d1d1f;
  margin: 0 0 1rem 0;
  background: linear-gradient(135deg, #1d1d1f 0%, #007AFF 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.empty-description {
  font-size: 1.125rem;
  color: #86868b;
  line-height: 1.6;
  margin-bottom: 2rem;
  max-width: 480px;
}

.empty-actions {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  align-items: center;
}

.primary-button {
  background: linear-gradient(135deg, #007AFF 0%, #0051D5 100%);
  color: white;
  border: none;
  padding: 1rem 2rem;
  border-radius: 16px;
  font-size: 1.125rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  box-shadow: 0 8px 24px rgba(0, 122, 255, 0.3);
  transform: translateY(0);
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
}

.primary-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 32px rgba(0, 122, 255, 0.4);
}

.primary-button:active {
  transform: translateY(0);
}

.secondary-actions {
  display: flex;
  gap: 1rem;
  justify-content: center;
}

.secondary-button {
  background: rgba(255, 255, 255, 0.8);
  color: #1d1d1f;
  border: 1px solid rgba(229, 229, 234, 0.5);
  padding: 0.75rem 1.5rem;
  border-radius: 12px;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  backdrop-filter: blur(10px);
}

.secondary-button:hover {
  background: white;
  transform: translateY(-1px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
  border-color: #007AFF;
}

.button-icon {
  width: 1.25rem;
  height: 1.25rem;
}

.search-tips {
  text-align: left;
  background: rgba(255, 255, 255, 0.5);
  border-radius: 16px;
  padding: 1.5rem;
  border: 1px solid rgba(229, 229, 234, 0.3);
  backdrop-filter: blur(10px);
}

.tips-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: #1d1d1f;
  margin: 0 0 1rem 0;
}

.tips-list {
  margin: 0 0 1rem 0;
  padding-left: 1.5rem;
  color: #86868b;
}

.tips-list li {
  margin-bottom: 0.5rem;
  line-height: 1.5;
}

.clear-search-button {
  background: #f2f2f7;
  color: #007AFF;
  border: none;
  padding: 0.75rem 1.5rem;
  border-radius: 12px;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  display: block;
  margin: 1rem auto 0;
  width: fit-content;
}

.clear-search-button:hover {
  background: #e8e8ed;
  transform: translateY(-1px);
}

/* 装饰性元素 */
.decorative-elements {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 0;
}

.decorative-circle {
  position: absolute;
  border-radius: 50%;
  background: linear-gradient(135deg, rgba(0, 122, 255, 0.05) 0%, rgba(0, 122, 255, 0.02) 100%);
  animation: float 6s ease-in-out infinite;
  border: 1px solid rgba(0, 122, 255, 0.1);
}

.circle-1 {
  width: 200px;
  height: 200px;
  top: 10%;
  left: 5%;
  animation-delay: 0s;
}

.circle-2 {
  width: 150px;
  height: 150px;
  top: 60%;
  right: 10%;
  animation-delay: -2s;
}

.circle-3 {
  width: 100px;
  height: 100px;
  bottom: 20%;
  left: 70%;
  animation-delay: -4s;
}

.decorative-card {
  position: absolute;
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  border-radius: 16px;
  border: 1px solid rgba(229, 229, 234, 0.3);
  animation: float 8s ease-in-out infinite;
}

.card-1 {
  width: 120px;
  height: 80px;
  top: 30%;
  right: 5%;
  animation-delay: -1s;
}

.card-2 {
  width: 80px;
  height: 120px;
  bottom: 10%;
  left: 8%;
  animation-delay: -3s;
}

/* 动画关键帧 */
@keyframes float {
  0%, 100% {
    transform: translateY(0px) rotate(0deg);
  }
  25% {
    transform: translateY(-20px) rotate(1deg);
  }
  50% {
    transform: translateY(0px) rotate(-1deg);
  }
  75% {
    transform: translateY(-10px) rotate(0.5deg);
  }
}

@media (max-width: 768px) {
  .empty-state {
    margin: 1rem;
    padding: 1.5rem;
    border-radius: 20px;
  }

  .empty-title {
    font-size: 2rem;
  }

  .empty-description {
    font-size: 1rem;
  }

  .primary-button {
    font-size: 1rem;
    padding: 0.875rem 1.75rem;
  }

  .secondary-actions {
    flex-direction: column;
  }

  .secondary-button {
    width: 100%;
    justify-content: center;
  }

  .circle-1 { width: 120px; height: 120px; }
  .circle-2 { width: 80px; height: 80px; }
  .circle-3 { width: 60px; height: 60px; }
  .card-1 { width: 80px; height: 60px; }
  .card-2 { width: 60px; height: 80px; }
}

@media (prefers-color-scheme: dark) {
  .empty-state {
    background: linear-gradient(135deg, #1c1c1e 0%, #2c2c2e 100%);
    border-color: #3a3a3c;
  }

  .empty-icon {
    background: rgba(0, 122, 255, 0.1);
    border-color: rgba(0, 122, 255, 0.2);
  }

  .empty-description {
    color: #999999;
  }

  .secondary-button {
    background: rgba(255, 255, 255, 0.05);
    border-color: #3a3a3c;
    color: #ffffff;
  }

  .search-tips {
    background: rgba(255, 255, 255, 0.1);
    border-color: #3a3a3c;
  }

  .clear-search-button {
    background: #3a3a3c;
    color: #007AFF;
  }
}
</style>