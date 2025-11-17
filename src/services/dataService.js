import { reactive, computed, toRef } from 'vue'
import { useLocalStorage, useAutoSave } from '../composables/useLocalStorage'
import { generateUniqueId, deepClone, formatDate } from '../utils/helpers'
import { STORAGE_KEY, TASK_STATUS, TASK_PRIORITY, DEFAULT_COLUMNS } from '../utils/constants'
import { TaskValidator, ProjectValidator, CompositeValidator } from '../utils/validators'

/**
 * 数据服务类
 * 负责任务和项目数据的CRUD操作，数据验证，以及与其他组件的数据同步
 */

class DataService {
  constructor() {
    this.storage = useLocalStorage()
    this.listeners = new Map()
    this.data = reactive({
      tasks: [],
      projects: [],
      settings: {
        theme: 'light',
        language: 'zh-CN',
        autoSave: true,
        defaultTaskStatus: TASK_STATUS.TODO.key,
        defaultTaskPriority: TASK_PRIORITY.MEDIUM.key
      },
      version: '1.0'
    })

    // 初始化数据
    this.initializeData()

    // 如果启用了自动保存，设置自动保存
    if (this.data.settings.autoSave) {
      useAutoSave(this.data, 1000)
    }
  }

  /**
   * 初始化数据
   * 从本地存储加载数据或创建默认数据
   */
  initializeData() {
    try {
      const savedData = this.storage.getItem(STORAGE_KEY, null)

      if (savedData && typeof savedData === 'object') {
        // 验证并合并保存的数据
        this.data.tasks = Array.isArray(savedData.tasks) ? savedData.tasks : []
        this.data.projects = Array.isArray(savedData.projects) ? savedData.projects : []
        this.data.settings = { ...this.data.settings, ...(savedData.settings || {}) }
        this.data.version = savedData.version || '1.0'
      } else {
        // 创建默认数据
        this.createDefaultData()
      }

      // 数据验证和清理
      this.validateAndCleanupData()
    } catch (error) {
      console.error('数据初始化失败:', error)
      this.createDefaultData()
    }
  }

  /**
   * 创建默认数据
   */
  createDefaultData() {
    // 创建默认项目
    const defaultProject = {
      id: generateUniqueId(),
      name: '我的第一个项目',
      description: '开始使用看板管理您的任务',
      columns: DEFAULT_COLUMNS.map(col => ({
        ...col,
        id: generateUniqueId()
      })),
      createdAt: formatDate(new Date()),
      updatedAt: formatDate(new Date())
    }

    this.data.projects = [defaultProject]

    // 创建示例任务
    const sampleTasks = [
      {
        id: generateUniqueId(),
        title: '学习如何使用看板',
        description: '拖拽任务卡片到不同列中来更新任务状态',
        status: TASK_STATUS.TODO.key,
        priority: TASK_PRIORITY.HIGH.key,
        dueDate: null,
        tags: ['学习', '新手'],
        projectId: defaultProject.id,
        createdAt: formatDate(new Date()),
        updatedAt: formatDate(new Date())
      },
      {
        id: generateUniqueId(),
        title: '添加更多任务',
        description: '点击"新建任务"按钮来创建新任务',
        status: TASK_STATUS.IN_PROGRESS.key,
        priority: TASK_PRIORITY.MEDIUM.key,
        dueDate: null,
        tags: ['操作'],
        projectId: defaultProject.id,
        createdAt: formatDate(new Date()),
        updatedAt: formatDate(new Date())
      }
    ]

    this.data.tasks = sampleTasks
  }

  /**
   * 验证并清理数据
   */
  validateAndCleanupData() {
    // 清理无效任务
    this.data.tasks = this.data.tasks.filter(task => {
      const validation = TaskValidator.validateTask(task)
      return validation.isValid
    })

    // 清理无效项目
    this.data.projects = this.data.projects.filter(project => {
      const validation = ProjectValidator.validateProject(project)
      return validation.isValid
    })

    // 处理项目关联
    this.validateProjectRelationships()
  }

  /**
   * 验证项目关联关系
   */
  validateProjectRelationships() {
    const validProjectIds = this.data.projects.map(project => project.id)

    // 清理指向不存在项目的任务
    this.data.tasks = this.data.tasks.filter(task =>
      !task.projectId || validProjectIds.includes(task.projectId)
    )

    // 为没有项目的任务分配默认项目
    const tasksWithoutProject = this.data.tasks.filter(task => !task.projectId)
    if (tasksWithoutProject.length > 0 && this.data.projects.length > 0) {
      const defaultProjectId = this.data.projects[0].id
      tasksWithoutProject.forEach(task => {
        task.projectId = defaultProjectId
      })
    }
  }

  // ========== 任务管理相关方法 ==========

  /**
   * 获取所有任务
   */
  getAllTasks() {
    return toRef(this.data, 'tasks')
  }

  /**
   * 获取单个任务
   */
  getTaskById(taskId) {
    return this.data.tasks.find(task => task.id === taskId) || null
  }

  /**
   * 获取项目的任务
   */
  getTasksByProject(projectId, filters = {}) {
    let tasks = this.data.tasks.filter(task => task.projectId === projectId)

    // 应用过滤器
    if (filters.status && filters.status !== 'all') {
      tasks = tasks.filter(task => task.status === filters.status)
    }

    if (filters.priority && filters.priority !== 'all') {
      tasks = tasks.filter(task => task.priority === filters.priority)
    }

    if (filters.searchTerm) {
      const term = filters.searchTerm.toLowerCase()
      tasks = tasks.filter(task =>
        task.title.toLowerCase().includes(term) ||
        task.description.toLowerCase().includes(term) ||
        (task.tags && task.tags.some(tag => tag.toLowerCase().includes(term)))
      )
    }

    return tasks
  }

  /**
   * 创建任务
   */
  createTask(taskData) {
    try {
      const newTask = {
        id: generateUniqueId(),
        title: taskData.title || '',
        description: taskData.description || '',
        status: taskData.status || this.data.settings.defaultTaskStatus,
        priority: taskData.priority || this.data.settings.defaultTaskPriority,
        dueDate: taskData.dueDate || null,
        tags: Array.isArray(taskData.tags) ? taskData.tags : [],
        projectId: taskData.projectId || (this.data.projects[0]?.id || null),
        createdAt: formatDate(new Date()),
        updatedAt: formatDate(new Date())
      }

      // 数据验证
      const validation = TaskValidator.validateTask(newTask)
      if (!validation.isValid) {
        throw new Error(`任务创建失败: ${validation.errors.join(', ')}`)
      }

      this.data.tasks.push(newTask)

      // 触发自定义事件
      this.emitDataChange('taskCreated', newTask)

      return { success: true, task: newTask }
    } catch (error) {
      console.error('创建任务失败:', error)
      return { success: false, error: error.message }
    }
  }

  /**
   * 更新任务
   */
  updateTask(taskId, updates) {
    try {
      const taskIndex = this.data.tasks.findIndex(task => task.id === taskId)
      if (taskIndex === -1) {
        throw new Error(`任务未找到: ${taskId}`)
      }

      const oldTask = { ...this.data.tasks[taskIndex] }

      // 验证更新数据
      const validation = TaskValidator.validateTaskPartial(updates)
      if (!validation.isValid) {
        throw new Error(`任务更新失败: ${validation.errors.join(', ')}`)
      }

      // 应用更新
      const updatedTask = {
        ...oldTask,
        ...updates,
        updatedAt: formatDate(new Date())
      }

      this.data.tasks[taskIndex] = updatedTask

      // 触发自定义事件
      this.emitDataChange('taskUpdated', {
        oldTask,
        newTask: updatedTask
      })

      return { success: true, task: updatedTask }
    } catch (error) {
      console.error('更新任务失败:', error)
      return { success: false, error: error.message }
    }
  }

  /**
   * 删除任务
   */
  deleteTask(taskId) {
    try {
      const taskIndex = this.data.tasks.findIndex(task => task.id === taskId)
      if (taskIndex === -1) {
        throw new Error(`任务未找到: ${taskId}`)
      }

      const [deletedTask] = this.data.tasks.splice(taskIndex, 1)

      // 触发自定义事件
      this.emitDataChange('taskDeleted', deletedTask)

      return { success: true, task: deletedTask }
    } catch (error) {
      console.error('删除任务失败:', error)
      return { success: false, error: error.message }
    }
  }

  /**
   * 批量操作任务
   */
  batchUpdateTaskStatus(taskIds, newStatus) {
    const results = []
    taskIds.forEach(taskId => {
      const result = this.updateTask(taskId, { status: newStatus })
      results.push(result)
    })
    return results
  }

  // ========== 项目管理相关方法 ==========

  /**
   * 获取所有项目
   */
  getAllProjects() {
    return toRef(this.data, 'projects')
  }

  /**
   * 获取单个项目
   */
  getProjectById(projectId) {
    return this.data.projects.find(project => project.id === projectId) || null
  }

  /**
   * 创建项目
   */
  createProject(projectData) {
    try {
      const newProject = {
        id: generateUniqueId(),
        name: projectData.name || '',
        description: projectData.description || '',
        columns: Array.isArray(projectData.columns) && projectData.columns.length > 0
          ? projectData.columns
          : DEFAULT_COLUMNS.map(col => ({ ...col, id: generateUniqueId() })),
        createdAt: formatDate(new Date()),
        updatedAt: formatDate(new Date())
      }

      // 数据验证
      const validation = ProjectValidator.validateProject(newProject)
      if (!validation.isValid) {
        throw new Error(`项目创建失败: ${validation.errors.join(', ')}`)
      }

      this.data.projects.push(newProject)
      this.emitDataChange('projectCreated', newProject)

      return { success: true, project: newProject }
    } catch (error) {
      console.error('创建项目失败:', error)
      return { success: false, error: error.message }
    }
  }

  /**
   * 更新项目
   */
  updateProject(projectId, updates) {
    try {
      const projectIndex = this.data.projects.findIndex(p => p.id === projectId)
      if (projectIndex === -1) {
        throw new Error(`项目未找到: ${projectId}`)
      }

      const oldProject = { ...this.data.projects[projectIndex] }
      const updatedProject = {
        ...oldProject,
        ...updates,
        updatedAt: formatDate(new Date())
      }

      this.data.projects[projectIndex] = updatedProject

      // 触发自定义事件
      this.emitDataChange('projectUpdated', {
        oldProject,
        newProject: updatedProject
      })

      return { success: true, project: updatedProject }
    } catch (error) {
      console.error('更新项目失败:', error)
      return { success: false, error: error.message }
    }
  }

  /**
   * 删除项目
   */
  deleteProject(projectId) {
    try {
      const projectIndex = this.data.projects.findIndex(p => p.id === projectId)
      if (projectIndex === -1) {
        throw new Error(`项目未找到: ${projectId}`)
      }

      // 检查是否有任务关联此项目
      const relatedTasks = this.data.tasks.filter(task => task.projectId === projectId)
      if (relatedTasks.length > 0) {
        throw new Error(`无法删除项目: 还有 ${relatedTasks.length} 个任务关联`)
      }

      const [deletedProject] = this.data.projects.splice(projectIndex, 1)

      this.emitDataChange('projectDeleted', deletedProject)

      return { success: true, project: deletedProject }
    } catch (error) {
      console.error('删除项目失败:', error)
      return { success: false, error: error.message }
    }
  }

  // ========== 设置相关方法 ==========

  /**
   * 获取用户设置
   */
  getSettings() {
    return toRef(this.data, 'settings')
  }

  /**
   * 更新用户设置
   */
  updateSettings(settings) {
    try {
      const oldSettings = { ...this.data.settings }
      this.data.settings = { ...this.data.settings, ...settings }

      // 触发自定义事件
      this.emitDataChange('settingsUpdated', {
        oldSettings,
        newSettings: this.data.settings
      })

      return { success: true, settings: this.data.settings }
    } catch (error) {
      console.error('更新设置失败:', error)
      return { success: false, error: error.message }
    }
  }

  // ========== 数据导出/导入相关方法 ==========

  /**
   * 导出数据
   */
  exportData(format = 'json') {
    try {
      const exportData = {
        version: this.data.version,
        exportDate: formatDate(new Date()),
        tasks: this.data.tasks,
        projects: this.data.projects,
        settings: this.data.settings
      }

      const supportedFormats = ['json', 'csv']
      if (!supportedFormats.includes(format)) {
        throw new Error(`不支持的导出格式: ${format}`)
      }

      // 实际文件下载在调用方处理
      return { success: true, data: exportData, format }
    } catch (error) {
      console.error('数据导出失败:', error)
      return { success: false, error: error.message }
    }
  }

  /**
   * 导入数据
   */
  importData(importData) {
    try {
      // 验证导入数据的结构
      if (typeof importData !== 'object' || !importData.tasks || !importData.projects) {
        throw new Error('导入数据格式无效')
      }

      // 数据验证
      const taskValidation = CompositeValidator.validateTasks(importData.tasks)
      if (!taskValidation.isValid) {
        throw new Error(`任务数据验证失败: ${taskValidation.errors.join(', ')}`)
      }

      // 创建导入映射（防止ID冲突）
      const taskIdMap = new Map()
      const projectIdMap = new Map()

      // 导入项目
      const importedProjects = (importData.projects || []).map(project => {
        const newId = generateUniqueId()
        projectIdMap.set(project.id, newId)
        return {
          ...project,
          id: newId,
          createdAt: formatDate(new Date()),
          updatedAt: formatDate(new Date())
        }
      })

      // 导入任务
      const importedTasks = (importData.tasks || []).map(task => {
        const newId = generateUniqueId()
        taskIdMap.set(task.id, newId)
        return {
          ...task,
          id: newId,
          projectId: task.projectId ? (projectIdMap.get(task.projectId) || null) : null,
          createdAt: formatDate(new Date()),
          updatedAt: formatDate(new Date())
        }
      })

      // 合并数据
      this.data.projects = [...this.data.projects, ...importedProjects]
      this.data.tasks = [...this.data.tasks, ...importedTasks]

      // 触发自定义事件
      this.emitDataChange('dataImported', {
        importedProjects: importedProjects.length,
        importedTasks: importedTasks.length
      })

      return { success: true, importedProjects, importedTasks }
    } catch (error) {
      console.error('数据导入失败:', error)
      return { success: false, error: error.message }
    }
  }

  // ========== 事件系统 ==========

  /**
   * 数据变更事件监听
   */
  // 事件系统在主构造函数中初始化（this.listeners = new Map()）

  /**
   * 添加事件监听器
   */
  addEventListener(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set())
    }
    this.listeners.get(event).add(callback)
  }

  /**
   * 移除事件监听器
   */
  removeEventListener(event, callback) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).delete(callback)
    }
  }

  /**
   * 触发事件
   */
  emitDataChange(event, data) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach(callback => {
        try {
          callback(data)
        } catch (error) {
          console.error(`事件处理错误 [${event}]:`, error)
        }
      })
    }
  }

  // ========== 计算属性 ==========

  /**
   * 任务统计信息
   */
  getTaskStats() {
    return computed(() => {
      const tasks = this.data.tasks
      const total = tasks.length
      const completed = tasks.filter(task => task.status === TASK_STATUS.DONE.key).length
      const inProgress = tasks.filter(task => task.status === TASK_STATUS.IN_PROGRESS.key).length
      const todo = tasks.filter(task => task.status === TASK_STATUS.TODO.key).length

      const priority = {
        high: tasks.filter(task => task.priority === TASK_PRIORITY.HIGH.key).length,
        medium: tasks.filter(task => task.priority === TASK_PRIORITY.MEDIUM.key).length,
        low: tasks.filter(task => task.priority === TASK_PRIORITY.LOW.key).length
      }

      return {
        total,
        completed,
        inProgress,
        todo,
        completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
        priority
      }
    })
  }

  /**
   * 项目统计信息
   */
  getProjectStats() {
    return computed(() => {
      const projects = this.data.projects
      return {
        total: projects.length,
        active: projects.filter(p => this.data.tasks.some(t => t.projectId === p.id)).length,
        empty: projects.filter(p => !this.data.tasks.some(t => t.projectId === p.id)).length
      }
    })
  }
}

// 创建全局数据服务实例
export const dataService = new DataService()

/**
 * 数据服务组合式函数
 * 在Vue组件中使用数据服务
 */
export function useDataService() {
  return dataService
}

/**
 * 在组件中使用数据服务的示例
 *
 *
import { useDataService } from '@/services/dataService'
import { ref, onMounted } from 'vue'

export default {
  setup() {
    const dataService = useDataService()
    const tasks = ref([])

    onMounted(() => {
      // 监听数据变化
      dataService.addEventListener('taskCreated', () => {
        tasks.value = dataService.getAllTasks()
      })

      // 获取初始数据
      tasks.value = dataService.getAllTasks()
    })

    const createNewTask = async (taskData) => {
      const result = await dataService.createTask(taskData)
      return result
    }

    return {
      tasks,
      createNewTask
    }
  }
}
 */