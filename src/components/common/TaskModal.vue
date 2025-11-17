<template>
  <Teleport to="body">
    <Transition name="v">
      <div class="modal-overlay" @click="emit('close')">
        <div class="modal-container" @click.stop>
          <div class="modal-header">
            <h3>{{ isEditing ? '编辑任务' : '新建任务' }}</h3>
            <button class="close-button" @click="emit('close')">×</button>
          </div>

          <div class="modal-body">
            <div class="form-row">
              <label>标题</label>
              <input v-model="form.title" type="text" class="apple-input" placeholder="请输入任务标题" />
            </div>

            <div class="form-row">
              <label>描述</label>
              <textarea v-model="form.description" class="apple-input" rows="4" placeholder="描述任务细节"></textarea>
            </div>

            <div class="form-grid">
              <div class="form-row">
                <label>状态</label>
                <select v-model="form.status" class="apple-input">
                  <option :value="TASK_STATUS.TODO.key">{{ TASK_STATUS.TODO.name }}</option>
                  <option :value="TASK_STATUS.IN_PROGRESS.key">{{ TASK_STATUS.IN_PROGRESS.name }}</option>
                  <option :value="TASK_STATUS.DONE.key">{{ TASK_STATUS.DONE.name }}</option>
                </select>
              </div>

              <div class="form-row">
                <label>优先级</label>
                <select v-model="form.priority" class="apple-input">
                  <option :value="TASK_PRIORITY.LOW.key">{{ TASK_PRIORITY.LOW.name }}</option>
                  <option :value="TASK_PRIORITY.MEDIUM.key">{{ TASK_PRIORITY.MEDIUM.name }}</option>
                  <option :value="TASK_PRIORITY.HIGH.key">{{ TASK_PRIORITY.HIGH.name }}</option>
                  <option :value="TASK_PRIORITY.URGENT.key">{{ TASK_PRIORITY.URGENT.name }}</option>
                </select>
              </div>
            </div>

            <div class="form-row">
              <label>截止时间</label>
              <input v-model="form.dueDate" type="datetime-local" class="apple-input" />
            </div>

            <div class="form-row">
              <label>项目</label>
              <select v-model="form.projectId" class="apple-input">
                <option v-for="p in projects" :key="p.id" :value="p.id">{{ p.name }}</option>
              </select>
            </div>
          </div>

          <div class="modal-footer">
            <button class="apple-button secondary" @click="emit('close')">取消</button>
            <button class="apple-button" @click="onSave">保存</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { reactive, computed, Teleport } from 'vue'
import { TASK_STATUS, TASK_PRIORITY } from '../../utils/constants'

const props = defineProps({
  task: { type: Object, default: null },
  projects: { type: Array, default: () => [] },
  currentProject: { type: Object, default: null }
})

const emit = defineEmits(['save', 'close'])

const isEditing = computed(() => !!props.task?.id)

const form = reactive({
  id: props.task?.id || undefined,
  title: props.task?.title || '',
  description: props.task?.description || '',
  status: props.task?.status || TASK_STATUS.TODO.key,
  priority: props.task?.priority || TASK_PRIORITY.MEDIUM.key,
  projectId: props.task?.projectId || props.currentProject?.id || undefined,
  dueDate: props.task?.dueDate ? new Date(props.task.dueDate).toISOString().slice(0,16) : ''
})

function onSave() {
  if (!form.title.trim()) {
    alert('请填写任务标题')
    return
  }
  const payload = { ...form }
  if (payload.dueDate) payload.dueDate = new Date(payload.dueDate).toISOString()
  if (!isEditing.value) delete payload.id
  emit('save', payload)
}
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
}

.modal-container {
  width: 100%;
  max-width: 640px;
  background: white;
  border-radius: 16px;
  box-shadow: 0 20px 80px rgba(0,0,0,0.2);
  overflow: hidden;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 1.25rem;
  border-bottom: 1px solid #f2f2f7;
}

.modal-body {
  padding: 1rem 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  padding: 1rem 1.25rem;
  border-top: 1px solid #f2f2f7;
}

.form-row { display: flex; flex-direction: column; gap: 0.5rem; }
.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }

.close-button {
  background: none;
  border: none;
  font-size: 1.25rem;
  cursor: pointer;
}
</style>
