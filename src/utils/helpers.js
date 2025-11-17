import { format, formatDistanceToNow, differenceInDays, isToday, isTomorrow, isYesterday } from 'date-fns'
import { zhCN } from 'date-fns/locale'

/**
 * 生成唯一ID
 */
export function generateUniqueId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2)
}

/**
 * 格式化日期
 */
export function formatDate(date, formatStr = 'yyyy-MM-dd') {
  if (!date) return ''
  try {
    return format(new Date(date), formatStr, { locale: zhCN })
  } catch (error) {
    console.error('日期格式化错误:', error)
    return ''
  }
}

/**
 * 获取相对时间
 */
export function formatRelativeTime(date) {
  if (!date) return ''
  try {
    return formatDistanceToNow(new Date(date), {
      addSuffix: true,
      locale: zhCN
    })
  } catch (error) {
    console.error('相对时间格式化错误:', error)
    return ''
  }
}

/**
 * 获取剩余天数（用于截止日期）
 */
export function getDaysUntilDeadline(date) {
  if (!date) return null
  try {
    const days = differenceInDays(new Date(date), new Date())
    if (days < 0) return { text: `已逾期 ${Math.abs(days)} 天`, critical: true }
    if (days === 0) return { text: '今天截止', critical: true }
    if (days === 1) return { text: '明天截止', warning: true }
    if (days <= 3) return { text: `${days} 天后截止`, warning: true }
    return { text: `${days} 天后截止` }
  } catch (error) {
    console.error('计算剩余天数错误:', error)
    return null
  }
}

/**
 * 深拷贝对象
 */
export function deepClone(obj) {
  if (obj === null || typeof obj !== 'object') return obj
  if (obj instanceof Date) return new Date(obj.getTime())
  if (obj instanceof Array) return obj.map(item => deepClone(item))
  if (typeof obj === 'object') {
    const cloned = {}
    Object.keys(obj).forEach(key => {
      cloned[key] = deepClone(obj[key])
    })
    return cloned
  }
  return obj
}

/**
 * 防抖函数
 */
export function debounce(func, wait) {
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

/**
 * 节流函数
 */
export function throttle(func, limit) {
  let inThrottle
  return function(...args) {
    if (!inThrottle) {
      func.apply(this, args)
      inThrottle = true
      setTimeout(() => inThrottle = false, limit)
    }
  }
}

/**
 * 随机颜色生成（用于标签）
 */
export function generateRandomColor() {
  const colors = [
    'bg-red-100 text-red-800',
    'bg-blue-100 text-blue-800',
    'bg-green-100 text-green-800',
    'bg-yellow-100 text-yellow-800',
    'bg-purple-100 text-purple-800',
    'bg-pink-100 text-pink-800',
    'bg-indigo-100 text-indigo-800',
    'bg-orange-100 text-orange-800'
  ]
  return colors[Math.floor(Math.random() * colors.length)]
}

/**
 * 验证任务数据
 */
export function validateTask(task) {
  const errors = []

  if (!task.title || task.title.trim().length === 0) {
    errors.push('任务标题不能为空')
  }

  if (task.title && task.title.length > 200) {
    errors.push('任务标题不能超过200个字符')
  }

  if (task.description && task.description.length > 1000) {
    errors.push('任务描述不能超过1000个字符')
  }

  if (task.dueDate && new Date(task.dueDate) < new Date()) {
    errors.push('截止日期不能早于当前时间')
  }

  return errors
}

/**
 * 验证项目数据
 */
export function validateProject(project) {
  const errors = []

  if (!project.name || project.name.trim().length === 0) {
    errors.push('项目名称不能为空')
  }

  if (project.name && project.name.length > 100) {
    errors.push('项目名称不能超过100个字符')
  }

  if (project.description && project.description.length > 500) {
    errors.push('项目描述不能超过500个字符')
  }

  return errors
}

/**
 * 任务搜索过滤
 */
export function filterTasks(tasks, searchTerm, filters = {}) {
  if (!Array.isArray(tasks)) return []

  let filteredTasks = [...tasks]

  // 搜索过滤
  if (searchTerm && searchTerm.trim()) {
    const term = searchTerm.toLowerCase().trim()
    filteredTasks = filteredTasks.filter(task =>
      task.title.toLowerCase().includes(term) ||
      task.description.toLowerCase().includes(term) ||
      (task.tags && task.tags.some(tag => tag.toLowerCase().includes(term)))
    )
  }

  // 状态过滤
  if (filters.status && filters.status !== 'all') {
    filteredTasks = filteredTasks.filter(task => task.status === filters.status)
  }

  // 优先级过滤
  if (filters.priority && filters.priority !== 'all') {
    filteredTasks = filteredTasks.filter(task => task.priority === filters.priority)
  }

  // 标签过滤
  if (filters.tags && filters.tags.length > 0) {
    filteredTasks = filteredTasks.filter(task =>
      task.tags && filters.tags.some(tag => task.tags.includes(tag))
    )
  }

  // 截止日期过滤
  if (filters.dueDate) {
    const filterDate = new Date(filters.dueDate)
    filteredTasks = filteredTasks.filter(task => {
      if (!task.dueDate) return false
      const taskDate = new Date(task.dueDate)
      return format(taskDate, 'yyyy-MM-dd') === format(filterDate, 'yyyy-MM-dd')
    })
  }

  return filteredTasks
}

/**
 * 任务排序
 */
export function sortTasks(tasks, sortBy = 'createdAt', sortOrder = 'desc') {
  if (!Array.isArray(tasks)) return []

  const sortedTasks = [...tasks]

  sortedTasks.sort((a, b) => {
    let aValue = a[sortBy]
    let bValue = b[sortBy]

    if (sortBy === 'createdAt' || sortBy === 'updatedAt' || sortBy === 'dueDate') {
      aValue = new Date(aValue || 0)
      bValue = new Date(bValue || 0)
    }

    if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1
    if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1
    return 0
  })

  return sortedTasks
}

/**
 * 导出数据格式化
 */
export function formatExportData(data, format = 'json') {
  switch (format) {
    case 'json':
      return JSON.stringify(data, null, 2)
    case 'csv':
      return convertToCSV(data)
    default:
      return JSON.stringify(data, null, 2)
  }
}

/**
 * JSON转CSV格式
 */
function convertToCSV(data) {
  if (!Array.isArray(data)) return ''

  const headers = Object.keys(data[0] || {})
  const csvContent = [
    headers.join(','),
    ...data.map(row => headers.map(header => {
      const value = row[header]
      return typeof value === 'string' && value.includes(',')
        ? `"${value}"`
        : value
    }).join(','))
  ].join('\n')

  return csvContent
}

/**
 * 数据备份名称生成
 */
export function generateBackupName() {
  const now = new Date()
  const timestamp = format(now, 'yyyy-MM-dd_HH-mm-ss')
  return `backup_${timestamp}.json`
}

/**
 * 文件下载
 */
export function downloadFile(content, filename, mimeType = 'application/json') {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/**
 * 导入文件读取
 */
export function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => resolve(e.target.result)
    reader.onerror = reject
    reader.readAsText(file)
  })
}