// 应用配置常量
export const APP_NAME = '项目管理'
export const APP_VERSION = '1.0.0'
export const STORAGE_KEY = 'project-management-data'

// 任务状态配置 - 匹配苹果风格和简繁中文
export const TASK_STATUS = {
  TODO: {
    key: 'todo',
    name: '待办',
    nameCn: '待办',
    nameTw: '待辦',
    color: 'bg-apple-blue',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    textColor: 'text-blue-700'
  },
  IN_PROGRESS: {
    key: 'inProgress',
    name: '进行中',
    nameCn: '进行中',
    nameTw: '進行中',
    color: 'bg-apple-orange',
    bgColor: 'bg-orange-50',
    borderColor: 'border-orange-200',
    textColor: 'text-orange-700'
  },
  DONE: {
    key: 'done',
    name: '已完成',
    nameCn: '已完成',
    nameTw: '已完成',
    color: 'bg-apple-green',
    bgColor: 'bg-green-50',
    borderColor: 'border-green-200',
    textColor: 'text-green-700'
  }
}

// 任务优先级配置
export const TASK_PRIORITY = {
  LOW: {
    key: 'low',
    name: '低优先级',
    nameCn: '低优先级',
    nameTw: '低優先級',
    color: 'bg-apple-gray',
    textColor: 'text-gray-600',
    icon: '⬇'
  },
  MEDIUM: {
    key: 'medium',
    name: '中优先级',
    nameCn: '中优先级',
    nameTw: '中優先級',
    color: 'bg-apple-blue',
    textColor: 'text-blue-600',
    icon: '➖'
  },
  HIGH: {
    key: 'high',
    name: '高优先级',
    nameCn: '高优先级',
    nameTw: '高優先級',
    color: 'bg-apple-red',
    textColor: 'text-red-600',
    icon: '⬆'
  },
  URGENT: {
    key: 'urgent',
    name: '紧急',
    nameCn: '紧急',
    nameTw: '緊急',
    color: 'bg-apple-red',
    textColor: 'text-red-700',
    icon: '⏫'
  }
}

// 本地存储配置
export const STORAGE_CONFIG = {
  expires: 30 * 24 * 60 * 60 * 1000, // 30天
  backupCount: 5 // 备份数量限制
}

// 动画配置
export const ANIMATION_CONFIG = {
  duration: 300,
  easing: 'cubic-bezier(0.4, 0, 0.2, 1)'
}

// 响应式断点
export const BREAKPOINTS = {
  MOBILE: 768,
  TABLET: 1024,
  DESKTOP: 1200
}

// 默认看板列配置
export const DEFAULT_COLUMNS = [
  { id: 'todo', title: '待办', status: 'todo', order: 0 },
  { id: 'inProgress', title: '进行中', status: 'inProgress', order: 1 },
  { id: 'done', title: '已完成', status: 'done', order: 2 }
]

// 键盘快捷键
export const KEYBOARD_SHORTCUTS = {
  NEW_TASK: ['Ctrl+N', 'Cmd+N'],
  DELETE_TASK: ['Delete', 'Backspace'],
  SEARCH: ['Ctrl+F', 'Cmd+F'],
  SAVE: ['Ctrl+S', 'Cmd+S']
}