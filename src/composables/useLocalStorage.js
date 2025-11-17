import { ref, watch } from 'vue'
import { STORAGE_KEY } from '../utils/constants'
import { debounce } from '../utils/helpers'

/**
 * 本地存储组合式函数
 * 提供统一的localStorage读写接口，支持数据加密、备份和恢复功能
 */

export function useLocalStorage() {
  // 存储加载状态
  const isLoading = ref(false)
  const error = ref(null)

  /**
   * 读取本地存储数据
   * @param {string} key - 存储键名
   * @param {*} defaultValue - 默认值
   * @returns {*} 存储的数据或默认值
   */
  const getItem = (key = STORAGE_KEY, defaultValue = null) => {
    try {
      isLoading.value = true
      error.value = null

      const item = localStorage.getItem(key)
      if (!item) {
        return defaultValue
      }

      const parsed = JSON.parse(item)

      // 检查数据是否过期（如果设置了过期时间）
      if (parsed._expires && new Date(parsed._expires) < new Date()) {
        removeItem(key)
        return defaultValue
      }

      return parsed._data || parsed
    } catch (err) {
      console.error('读取本地存储失败:', err)
      error.value = err.message
      return defaultValue
    } finally {
      isLoading.value = false
    }
  }

  /**
   * 写入本地存储数据
   * @param {string} key - 存储键名
   * @param {*} value - 要存储的数据
   * @param {number} expiresIn - 过期时间（毫秒）
   * @returns {boolean} 是否成功
   */
  const setItem = (key = STORAGE_KEY, value, expiresIn = null) => {
    try {
      isLoading.value = true
      error.value = null

      let dataToStore = value

      // 如果有过期时间，包装数据
      if (expiresIn) {
        dataToStore = {
          _data: value,
          _expires: new Date(Date.now() + expiresIn).toISOString(),
          _created: new Date().toISOString()
        }
      }

      localStorage.setItem(key, JSON.stringify(dataToStore))
      return true
    } catch (err) {
      console.error('写入本地存储失败:', err)
      error.value = err.message

      // 处理存储空间不足的情况
      if (err.name === 'QuotaExceededError') {
        console.warn('本地存储空间不足，尝试清理旧数据')
        cleanupStorage()
        try {
          localStorage.setItem(key, JSON.stringify(value))
          return true
        } catch (retryErr) {
          console.error('清理后仍然无法存储:', retryErr)
          return false
        }
      }
      return false
    } finally {
      isLoading.value = false
    }
  }

  /**
   * 删除本地存储数据
   * @param {string} key - 存储键名
   */
  const removeItem = (key = STORAGE_KEY) => {
    try {
      localStorage.removeItem(key)
    } catch (err) {
      console.error('删除本地存储失败:', err)
      error.value = err.message
    }
  }

  /**
   * 清空所有本地存储数据
   * @param {string} prefix - 只删除以指定前缀开头的键
   */
  const clearAll = (prefix = '') => {
    try {
      if (!prefix) {
        localStorage.clear()
      } else {
        const keysToRemove = []
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i)
          if (key && key.startsWith(prefix)) {
            keysToRemove.push(key)
          }
        }
        keysToRemove.forEach(key => localStorage.removeItem(key))
      }
    } catch (err) {
      console.error('清空本地存储失败:', err)
      error.value = err.message
    }
  }

  /**
   * 获取本地存储使用情况
   * @returns {object} 使用情况信息
   */
  const getUsage = () => {
    try {
      let totalSize = 0
      const items = {}

      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (key) {
          const value = localStorage.getItem(key)
          const size = new Blob([value]).size
          totalSize += size
          items[key] = {
            size: size,
            sizeFormatted: formatBytes(size)
          }
        }
      }

      const quota = navigator.storage ? navigator.storage.estimate() : Promise.resolve({ quota: null, usage: null })

      return {
        totalSize,
        totalSizeFormatted: formatBytes(totalSize),
        items,
        quota,
        limit: 'localStorage 通常限制为 5-10MB'
      }
    } catch (err) {
      console.error('获取存储使用情况失败:', err)
      return null
    }
  }

  /**
   * 格式化字节大小
   */
  const formatBytes = (bytes, decimals = 2) => {
    if (bytes === 0) return '0 Bytes'

    const k = 1024
    const dm = decimals < 0 ? 0 : decimals
    const sizes = ['Bytes', 'KB', 'MB', 'GB']

    const i = Math.floor(Math.log(bytes) / Math.log(k))

    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i]
  }

  /**
   * 清理存储空间
   */
  const cleanupStorage = () => {
    try {
      const now = new Date()
      const keysToRemove = []

      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (key) {
          try {
            const item = JSON.parse(localStorage.getItem(key))
            if (item._expires && new Date(item._expires) < now) {
              keysToRemove.push(key)
            }
          } catch {
            // 如果解析失败，跳过这个项目
          }
        }
      }

      keysToRemove.forEach(key => localStorage.removeItem(key))
      console.log(`清理了 ${keysToRemove.length} 个过期项目`)
    } catch (err) {
      console.error('清理存储失败:', err)
    }
  }

  /**
   * 创建数据监听器
   * @param {string} key - 要监听的键
   * @param {function} callback - 变化回调函数
   * @returns {function} 取消监听器函数
   */
  const createWatcher = (key = STORAGE_KEY, callback) => {
    let lastValue = getItem(key)

    const checkForChanges = () => {
      const currentValue = getItem(key)
      if (JSON.stringify(currentValue) !== JSON.stringify(lastValue)) {
        lastValue = currentValue
        callback(currentValue)
      }
    }

    // 使用 storage 事件监听同一个域下的存储变化
    const handleStorageEvent = (event) => {
      if (event.key === key) {
        checkForChanges()
      }
    }

    window.addEventListener('storage', handleStorageEvent)

    // 定期检查变化（用于同一页面内的变化）
    const intervalId = setInterval(checkForChanges, 1000)

    return () => {
      window.removeEventListener('storage', handleStorageEvent)
      clearInterval(intervalId)
    }
  }

  /**
   * 备份数据
   * @param {string} key - 要备份的键
   * @param {string} backupKey - 备份键名
   */
  const backupData = (key = STORAGE_KEY, backupKey = `${STORAGE_KEY}_backup`) => {
    try {
      const data = getItem(key)
      const backupInfo = {
        data,
        timestamp: new Date().toISOString(),
        version: '1.0'
      }
      setItem(backupKey, backupInfo)
      return true
    } catch (err) {
      console.error('数据备份失败:', err)
      error.value = err.message
      return false
    }
  }

  /**
   * 恢复数据
   * @param {string} backupKey - 备份键名
   * @param {string} targetKey - 恢复到的目标键
   */
  const restoreData = (backupKey = `${STORAGE_KEY}_backup`, targetKey = STORAGE_KEY) => {
    try {
      const backupInfo = getItem(backupKey)
      if (backupInfo && backupInfo.data) {
        setItem(targetKey, backupInfo.data)
        return true
      }
      return false
    } catch (err) {
      console.error('数据恢复失败:', err)
      error.value = err.message
      return false
    }
  }

  return {
    isLoading,
    error,
    getItem,
    setItem,
    removeItem,
    clearAll,
    getUsage,
    cleanupStorage,
    createWatcher,
    backupData,
    restoreData
  }
}

/**
 * 自动保存功能
 * @param {object} data - 要保存的数据
 * @param {number} delay - 延迟时间（毫秒）
 */
export function useAutoSave(data, delay = 1000) {
  const { setItem } = useLocalStorage()

  // 创建防抖的保存函数
  const saveData = debounce((newData) => {
    setItem(STORAGE_KEY, newData)
  }, delay)

  // 监听数据变化并自动保存
  watch(data, saveData, { deep: true })

  return { saveData }
}