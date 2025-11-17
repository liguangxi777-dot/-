<template>
  <Teleport to="body">
    <Transition name="v">
      <div class="modal-overlay" @click="emit('close')">
        <div class="modal-container" @click.stop">
          <div class="modal-header">
            <h3>{{ isEditing ? '编辑任务' : '新建任务' }}</h3>
            <LiquidButton
              @click="emit('close')"
              variant="ghost"
              size="icon"
              class="close-button"
              aria-label="关闭模态框"
            >
              <XMarkIcon class="w-5 h-5" />
            </LiquidButton>
          </div>

          <div class="modal-body">
            <div class="form-row">
              <label>标题</label>
              <input v-model="form.title" type="text" class="apple-input liquid-input" placeholder="请输入任务标题" />
            </div>

            <div class="form-row">
              <label>描述</label>
              <textarea v-model="form.description" class="apple-input liquid-input" rows="4" placeholder="描述任务细节"></textarea>
            </div>

            <div class="form-grid">
              <div class="form-row">
                <label>状态</label>
                <select v-model="form.status" class="apple-input liquid-input">
                  <option :value="TASK_STATUS.TODO.key">{{ TASK_STATUS.TODO.name }}</option>
                  <option :value="TASK_STATUS.IN_PROGRESS.key">{{ TASK_STATUS.IN_PROGRESS.name }}</option>
                  <option :value="TASK_STATUS.DONE.key">{{ TASK_STATUS.DONE.name }}</option>
                </select>
              </div>

              <div class="form-row">
                <label>优先级</label>
                <select v-model="form.priority" class="apple-input liquid-input">
                  <option :value="TASK_PRIORITY.LOW.key">{{ TASK_PRIORITY.LOW.name }}</option>
                  <option :value="TASK_PRIORITY.MEDIUM.key">{{ TASK_PRIORITY.MEDIUM.name }}</option>
                  <option :value="TASK_PRIORITY.HIGH.key">{{ TASK_PRIORITY.HIGH.name }}</option>
                  <option :value="TASK_PRIORITY.URGENT.key">{{ TASK_PRIORITY.URGENT.name }}</option>
                </select>
              </div>
            </div>

            <div class="form-row">
              <label>项目</label>
              <select v-model="form.projectId" class="apple-input liquid-input">
                <option v-for="p in projects" :key="p.id" :value="p.id">{{ p.name }}</option>
              </select>
            </div>
          </div>

          <div class="modal-footer liquid-footer">
            <LiquidButton
              @click="emit('close')"
              variant="outline"
              size="lg"
              class="apple-button secondary liquid-button"
            >
              <XMarkIcon class="w-4 h-4 mr-2" />
              取消
            </LiquidButton>
            <LiquidButton
              @click="handleSave"
              variant="cool"
              size="lg"
              class="apple-button liquid-button"
              :disabled="!form.title.trim()"
            >
              <CheckIcon class="w-4 h-4 mr-2" />
              保存
            </LiquidButton>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { reactive, computed, Teleport } from 'vue'
import LiquidButton from '../ui/LiquidButton.vue'
import { CheckIcon, XMarkIcon } from '@heroicons/vue/24/outline'
import { TASK_STATUS, TASK_PRIORITY } from '../../utils/constants'

// Props定义
const props = defineProps({
  task: {
    type: Object,
    default: null
  },
  projects: {
    type: Array,
    default: () => []
  },
  currentProject: {
    type: Object,
    default: null
  }
})

// 事件定义
const emit = defineEmits(['save', 'close'])

// 计算属性
const isEditing = computed(() => !!props.task?.id)

// 表单数据
const form = reactive({
  id: props.task?.id || undefined,
  title: props.task?.title || '',
  description: props.task?.description || '',
  status: props.task?.status || TASK_STATUS.TODO.key,
  priority: props.task?.priority || TASK_PRIORITY.MEDIUM.key,
  projectId: props.task?.projectId || props.currentProject?.id || undefined
})

// 按钮点击事件
const handleSave = () => {
  if (!form.title.trim()) {
    alert('请填写任务标题')
    return
  }
  const payload = { ...form }
  if (!isEditing.value) delete payload.id
  emit('save', payload)
}

const handleClose = () => {
  emit('close')
}
</script>

<style scoped>
/* 基础模态框样式 */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  z-index: 1000;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.modal-container {
  background: linear-gradient(135deg, #ffffff 0%, rgba(255,255,255,0.95) 100%);
  border-radius: 20px;
  box-shadow: 0 25px 50px rgba(0, 0, 0, 0.15), 0 8px 32px rgba(0, 0, 0, 0.1);
  max-width: 500px;
  width: 100%;
  max-height: 90vh;
  overflow-y: auto;
  border: 1px solid rgba(229, 229, 234, 0.5);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  position: relative;
  overflow: hidden;
}

/* 模态框头部 */
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.5rem 2rem 1rem;
  border-bottom: 1px solid rgba(229, 229, 234, 0.3);
  background: linear-gradient(135deg, rgba(246,246,246,0.6) 0%, rgba(255,255,255,0.8) 100%);
}

.modal-header h3 {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
  color: #1d1d1f;
}

.close-button {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  padding: 0.25rem;
  border-radius: 50%;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #8e8e93;
  transition: all 0.2s ease;
}

.close-button:hover {
  background: rgba(0, 0, 0, 0.05);
  color: #ff3b30;
}

/* 模态框主体 */
.modal-body {
  padding: 2rem;
}

.form-row {
  margin-bottom: 1.25rem;
}

.form-row label {
  display: block;
  margin-bottom: 0.5rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: #1d1d1f;
}

.form-row:last-child {
  margin-bottom: 0;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

/* 液态输入框样式 */
.apple-input.liquid-input {
  background: rgba(255, 255, 255, 0.7);
  border: 1px solid rgba(229, 229, 234, 0.8);
  border-radius: 12px;
  padding: 0.875rem 1rem;
  font-size: 0.95rem;
  transition: all 0.3s ease;
  outline: none;
  color: #1d1d1f;
  font-family: inherit;
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05);
}

.apple-input.liquid-input::placeholder {
  color: #8e8e93;
  font-weight: 400;
}

.apple-input.liquid-input:focus {
  border-color: #007AFF;
  background: rgba(255, 255, 255, 0.9);
  box-shadow:
    0 0 0 3px rgba(0, 122, 255, 0.1),
    0 4px 12px rgba(0, 122, 255, 0.15);
  transform: translateY(-1px);
}

/* 液态按钮底部 */
.modal-footer.liquid-footer {
  padding: 1.5rem 2rem;
  border-top: 1px solid rgba(229, 229, 234, 0.3);
  background: linear-gradient(135deg, rgba(255,255,255,0.6) 0%, rgba(246,246,246,0.4) 100%);
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}

.liquid-button {
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

.liquid-button:hover {
  transform: translateY(-2px);
}

.liquid-button:active {
  transform: translateY(0);
}

/* 响应式调整 */
@media (max-width: 768px) {
  .modal-overlay {
    padding: 0.5rem;
  }

  .modal-container {
    max-height: 95vh;
  }

  .modal-header {
    padding: 1rem 1.5rem 0.75rem;
  }

  .modal-body {
    padding: 1.5rem;
  }

  .modal-footer.liquid-footer {
    padding: 1.25rem 1.5rem;
  }

  .form-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 480px) {
  .modal-container {
    border-radius: 16px;
    margin: 0.5rem;
  }

  .modal-header {
    padding: 1rem 1rem 0.75rem;
  }

  .modal-body {
    padding: 1rem;
  }

  .modal-footer.liquid-footer {
    padding: 1rem;
  }
}

/* 深色模式 */
@media (prefers-color-scheme: dark) {
  .modal-overlay {
    background: rgba(0, 0, 0, 0.7);
    backdrop-filter: blur(10px) brightness(0.9);
  }

  .modal-container {
    background: linear-gradient(135deg, rgba(30,30,32,0.95) 0%, rgba(44,44,46,0.9) 100%);
    border-color: rgba(58, 58, 60, 0.5);
    box-shadow: 0 25px 50px rgba(0, 0, 0, 0.4), 0 8px 32px rgba(0, 0, 0, 0.25);
  }

  .modal-header {
    background: linear-gradient(135deg, rgba(44,44,46,0.8) 0%, rgba(58,58,60,0.6) 100%);
    border-color: rgba(58, 58, 60, 0.3);
  }

  .modal-header h3 {
    color: #f2f2f7;
  }

  .apple-input.liquid-input {
    background: rgba(44, 44, 46, 0.8);
    border-color: rgba(58, 58, 60, 0.8);
    color: #f2f2f7;
  }

  .apple-input.liquid-input::placeholder {
    color: #8e8e93;
  }

  .apple-input.liquid-input:focus {
    border-color: #007AFF;
    background: rgba(58, 58, 60, 0.9);
    box-shadow:
      0 0 0 3px rgba(0, 122, 255, 0.2),
      0 4px 12px rgba(0, 122, 255, 0.1);
  }

  .modal-footer.liquid-footer {
    background: linear-gradient(135deg, rgba(44,44,46,0.6) 0%, rgba(58,58,60,0.4) 100%);
    border-color: rgba(58, 58, 60, 0.3);
  }
}

/* 过渡动画 */
.v-enter-active,
.v-leave-active {
  transition: all 0.3s ease;
}

.v-enter-from {
  opacity: 0;
  transform: scale(0.9) translateY(-10px);
}

.v-leave-to {
  opacity: 0;
  transform: scale(0.9) translateY(10px);
}

.v-enter-to,
.v-leave-from {
  opacity: 1;
  transform: scale(1) translateY(0);
}

/* 输入框聚焦时的液态动画 */
@keyframes liquidFocus {
  0% {
    transform: scale(1);
    border-radius: 12px;
  }
  50% {
    transform: scale(1.005);
    border-radius: 14px 16px 12px 10px;
  }
  100% {
    transform: scale(1);
    border-radius: 12px;
  }
}

.apple-input.liquid-input:focus {
  animation: liquidFocus 0.6s ease;
}

/* 按钮点击波纹效果 */
@keyframes ripple {
  0% {
    transform: scale(0.8);
    opacity: 1;
    box-shadow: 0 0 0 0 rgba(0, 122, 255, 0.7);
  }
  40% {
    transform: scale(1.01);
    opacity: 0.8;
    box-shadow: 0 0 0 8px rgba(0, 122, 255, 0);
  }
  70% {
    transform: scale(0.99);
    opacity: 0.6;
    box-shadow: 0 0 0 12px rgba(0, 122, 255, 0);
  }
  100% {
    transform: scale(1);
    opacity: 1;
    box-shadow: 0 0 0 0 rgba(0, 122, 255, 0);
  }
}

.liquid-button:hover {
  animation: ripple 0.4s ease;
}

/* 微交互动画集合 */
@keyframes microLiquid {
  0% {
    transform: translateY(0) rotate(0deg);
  }
  25% {
    transform: translateY(-2px) rotate(0.5deg);
  }
  75% {
    transform: translateY(-1px) rotate(-0.3deg);
  }
  100% {
    transform: translateY(0) rotate(0deg);
  }
}

.liquid-button {
  animation: microLiquid 0.8s ease;
}

/* 性能优化 */
@media (prefers-reduced-motion: reduce) {
  .apple-input.liquid-input:focus,
  .liquid-button:hover {
    animation: none;
  }
}

/* 高对比度模式 */
@media (prefers-contrast: high) {
  .apple-input.liquid-input:focus {
    outline: 2px solid #007AFF;
    outline-offset: 2px;
  }
}
</style>