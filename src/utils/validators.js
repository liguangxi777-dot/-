import { TASK_STATUS, TASK_PRIORITY } from './constants'

/**
 * 任务数据验证器
 */
export const TaskValidator = {
  /**
   * 验证任务标题
   * @param {string} title - 任务标题
   * @returns {object} 验证结果 { isValid: boolean, error: string }
   */
  validateTitle(title) {
    if (!title || typeof title !== 'string') {
      return { isValid: false, error: '任务标题不能为空' }
    }

    const trimmedTitle = title.trim()
    if (trimmedTitle.length === 0) {
      return { isValid: false, error: '任务标题不能为空' }
    }

    if (trimmedTitle.length > 200) {
      return { isValid: false, error: '任务标题不能超过200个字符' }
    }

    return { isValid: true }
  },

  /**
   * 验证任务描述
   * @param {string} description - 任务描述
   * @returns {object} 验证结果 { isValid: boolean, error: string }
   */
  validateDescription(description) {
    if (!description) {
      return { isValid: true }
    }

    if (typeof description !== 'string') {
      return { isValid: false, error: '任务描述必须是字符串类型' }
    }

    if (description.length > 1000) {
      return { isValid: false, error: '任务描述不能超过1000个字符' }
    }

    return { isValid: true }
  },

  /**
   * 验证任务状态
   * @param {string} status - 任务状态
   * @returns {object} 验证结果 { isValid: boolean, error: string }
   */
  validateStatus(status) {
    if (!status) {
      return { isValid: false, error: '任务状态不能为空' }
    }

    const validStatuses = Object.values(TASK_STATUS).map(s => s.key)
    if (!validStatuses.includes(status)) {
      return { isValid: false, error: `无效的任务状态: ${status}` }
    }

    return { isValid: true }
  },

  /**
   * 验证任务优先级
   * @param {string} priority - 任务优先级
   * @returns {object} 验证结果 { isValid: boolean, error: string }
   */
  validatePriority(priority) {
    if (!priority) {
      return { isValid: false, error: '任务优先级不能为空' }
    }

    const validPriorities = Object.values(TASK_PRIORITY).map(p => p.key)
    if (!validPriorities.includes(priority)) {
      return { isValid: false, error: `无效的任务优先级: ${priority}` }
    }

    return { isValid: true }
  },

  /**
   * 验证截止日期
   * @param {string} dueDate - 截止日期
   * @returns {object} 验证结果 { isValid: boolean, error: string }
   */
  validateDueDate(dueDate) {
    if (!dueDate) {
      return { isValid: true }
    }

    if (typeof dueDate !== 'string') {
      return { isValid: false, error: '截止日期必须是字符串格式' }
    }


    const date = new Date(dueDate)
    if (isNaN(date.getTime())) {
      return { isValid: false, error: '无效的日期格式' }
    }

    // 检查日期是否早于当前时间
    if (date < new Date()) {
      return { isValid: false, error: '截止日期不能早于当前时间' }
    }

    // 检查日期是否在合理的范围内（未来10年内）
    const maxDate = new Date()
    maxDate.setFullYear(maxDate.getFullYear() + 10)
    if (date > maxDate) {
      return { isValid: false, error: '截止日期不能超过10年' }
    }

    return { isValid: true }
  },

  /**
   * 验证标签
   * @param {array} tags - 标签数组
   * @returns {object} 验证结果 { isValid: boolean, error: string }
   */
  validateTags(tags) {
    if (!tags) {
      return { isValid: true }
    }

    if (!Array.isArray(tags)) {
      return { isValid: false, error: '标签必须是数组类型' }
    }

    // 检查标签数量限制（最多20个）
    if (tags.length > 20) {
      return { isValid: false, error: '最多只能添加20个标签' }
    }

    // 检查每个标签的长度和格式
    for (let i = 0; i < tags.length; i++) {
      const tag = tags[i]

      if (typeof tag !== 'string') {
        return { isValid: false, error: `标签 ${i + 1} 必须是字符串类型` }
      }

      const trimmedTag = tag.trim()
      if (trimmedTag.length === 0) {
        return { isValid: false, error: `标签 ${i + 1} 不能为空` }
      }

      if (trimmedTag.length > 50) {
        return { isValid: false, error: `标签 ${i + 1} 不能超过50个字符` }
      }

      // 检查特殊字符
      if (!/^[a-zA-Z0-9\u4e00-\u9fa5\-_\s]+$/.test(trimmedTag)) {
        return { isValid: false, error: `标签 ${i + 1} 包含无效字符` }
      }
    }

    return { isValid: true }
  },

  /**
   * 验证完整的任务数据
   * @param {object} task - 任务对象
   * @returns {object} 验证结果 { isValid: boolean, errors: array }
   */
  validateTask(task) {
    const errors = []

    // 验证标题
    const titleValidation = this.validateTitle(task.title)
    if (!titleValidation.isValid) {
      errors.push(titleValidation.error)
    }

    // 验证描述
    const descriptionValidation = this.validateDescription(task.description)
    if (!descriptionValidation.isValid) {
      errors.push(descriptionValidation.error)
    }

    // 验证状态
    const statusValidation = this.validateStatus(task.status)
    if (!statusValidation.isValid) {
      errors.push(statusValidation.error)
    }

    // 验证优先级
    const priorityValidation = this.validatePriority(task.priority)
    if (!priorityValidation.isValid) {
      errors.push(priorityValidation.error)
    }

    // 验证截止日期
    const dueDateValidation = this.validateDueDate(task.dueDate)
    if (!dueDateValidation.isValid) {
      errors.push(dueDateValidation.error)
    }

    // 验证标签
    const tagsValidation = this.validateTags(task.tags)
    if (!tagsValidation.isValid) {
      errors.push(tagsValidation.error)
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  },

  /**
   * 验证任务部分更新
   * @param {object} updates - 要更新的字段
   * @returns {object} 验证结果 { isValid: boolean, errors: array }
   */
  validateTaskPartial(updates) {
    const errors = []

    if (updates.title !== undefined) {
      const validation = this.validateTitle(updates.title)
      if (!validation.isValid) {
        errors.push(validation.error)
      }
    }

    if (updates.description !== undefined) {
      const validation = this.validateDescription(updates.description)
      if (!validation.isValid) {
        errors.push(validation.error)
      }
    }

    if (updates.status !== undefined) {
      const validation = this.validateStatus(updates.status)
      if (!validation.isValid) {
        errors.push(validation.error)
      }
    }

    if (updates.priority !== undefined) {
      const validation = this.validatePriority(updates.priority)
      if (!validation.isValid) {
        errors.push(validation.error)
      }
    }

    if (updates.dueDate !== undefined) {
      const validation = this.validateDueDate(updates.dueDate)
      if (!validation.isValid) {
        errors.push(validation.error)
      }
    }

    if (updates.tags !== undefined) {
      const validation = this.validateTags(updates.tags)
      if (!validation.isValid) {
        errors.push(validation.error)
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  }
}

/**
 * 项目数据验证器
 */
export const ProjectValidator = {
  /**
   * 验证项目名称
   * @param {string} name - 项目名称
   * @returns {object} 验证结果 { isValid: boolean, error: string }
   */
  validateName(name) {
    if (!name || typeof name !== 'string') {
      return { isValid: false, error: '项目名称不能为空' }
    }

    const trimmedName = name.trim()
    if (trimmedName.length === 0) {
      return { isValid: false, error: '项目名称不能为空' }
    }

    if (trimmedName.length > 100) {
      return { isValid: false, error: '项目名称不能超过100个字符' }
    }

    return { isValid: true }
  },

  /**
   * 验证项目描述
   * @param {string} description - 项目描述
   * @returns {object} 验证结果 { isValid: boolean, error: string }
   */
  validateDescription(description) {
    if (!description) {
      return { isValid: true }
    }

    if (typeof description !== 'string') {
      return { isValid: false, error: '项目描述必须是字符串类型' }
    }

    if (description.length > 500) {
      return { isValid: false, error: '项目描述不能超过500个字符' }
    }

    return { isValid: true }
  },

  /**
   * 验证完整的项目数据
   * @param {object} project - 项目对象
   * @returns {object} 验证结果 { isValid: boolean, errors: array }
   */
  validateProject(project) {
    const errors = []

    // 验证项目名称
    const nameValidation = this.validateName(project.name)
    if (!nameValidation.isValid) {
      errors.push(nameValidation.error)
    }

    // 验证项目描述
    const descriptionValidation = this.validateDescription(project.description)
    if (!descriptionValidation.isValid) {
      errors.push(descriptionValidation.error)
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  }
}

/**
 * 通用验证工具函数
 */
export const CommonValidator = {
  /**
   * 验证邮箱地址
   * @param {string} email - 邮箱地址
   * @returns {object} 验证结果 { isValid: boolean, error: string }
   */
  validateEmail(email) {
    if (!email || typeof email !== 'string') {
      return { isValid: false, error: '邮箱地址不能为空' }
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return { isValid: false, error: '请输入有效的邮箱地址' }
    }

    return { isValid: true }
  },

  /**
   * 验证手机号码
   * @param {string} phoneNumber - 手机号码
   * @returns {object} 验证结果 { isValid: boolean, error: string }
   */
  validatePhoneNumber(phoneNumber) {
    if (!phoneNumber || typeof phoneNumber !== 'string') {
      return { isValid: false, error: '手机号码不能为空' }
    }

    // 中国大陆手机号正则表达式
    const phoneRegex = /^1[3-9]\d{9}$/
    if (!phoneRegex.test(phoneNumber.replace(/\s/g, ''))) {
      return { isValid: false, error: '请输入有效的手机号码' }
    }

    return { isValid: true }
  },

  /**
   * 验证URL地址
   * @param {string} url - URL地址
   * @returns {object} 验证结果 { isValid: boolean, error: string }
   */
  validateUrl(url) {
    if (!url || typeof url !== 'string') {
      return { isValid: false, error: 'URL不能为空' }
    }

    try {
      new URL(url)
      return { isValid: true }
    } catch {
      return { isValid: false, error: '请输入有效的URL地址' }
    }
  },

  /**
   * 验证数字范围
   * @param {number} value - 要验证的数字
   * @param {object} options - 验证选项 { min, max, integer }
   * @returns {object} 验证结果 { isValid: boolean, error: string }
   */
  validateNumber(value, options = {}) {
    const { min, max, integer = false } = options

    if (typeof value !== 'number' || isNaN(value)) {
      return { isValid: false, error: '请输入有效的数字' }
    }

    if (integer && !Number.isInteger(value)) {
      return { isValid: false, error: '请输入整数' }
    }

    if (min !== undefined && value < min) {
      return { isValid: false, error: `数字不能小于 ${min}` }
    }

    if (max !== undefined && value > max) {
      return { isValid: false, error: `数字不能大于 ${max}` }
    }

    return { isValid: true }
  }
}

/**
 * 组合验证器
 * 用于验证复杂的嵌套数据结构
 */
export const CompositeValidator = {
  /**
   * 验证任务数组
   * @param {array} tasks - 任务数组
   * @returns {object} 验证结果 { isValid: boolean, errors: array, taskErrors: array }
   */
  validateTasks(tasks) {
    const taskErrors = []
    let hasError = false

    if (!Array.isArray(tasks)) {
      return {
        isValid: false,
        errors: ['任务数据必须是数组类型'],
        taskErrors: []
      }
    }

    tasks.forEach((task, index) => {
      const validation = TaskValidator.validateTask(task)
      if (!validation.isValid) {
        hasError = true
        taskErrors.push({
          index,
          taskId: task.id,
          errors: validation.errors
        })
      }
    })

    return {
      isValid: !hasError,
      errors: hasError ? [`发现 ${taskErrors.length} 个无效任务`] : [],
      taskErrors
    }
  }
}

/**
 * 在组件中使用验证器的示例
 *
 *
import { TaskValidator } from '@/utils/validators'
import { ref } from 'vue'

export default {
  setup() {
    const formErrors = ref({})

    const validateForm = () => {
      formErrors.value = {}
      const titleValidation = TaskValidator.validateTitle(task.value.title)
      const descriptionValidation = TaskValidator.validateDescription(task.value.description)

      if (!titleValidation.isValid) {
        formErrors.value.title = titleValidation.error
      }

      if (!descriptionValidation.isValid) {
        formErrors.value.description = descriptionValidation.error
      }

      return Object.keys(formErrors.value).length === 0
    }

    return { formErrors, validateForm }
  }
}
 */