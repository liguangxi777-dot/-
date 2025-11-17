/**
 * 跟随鼠标指针组合式函数
 * 提供高性能、可访问的鼠标跟随效果
 * 专为项目管理应用优化设计
 */

import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'

// 跟随状态枚举
export const FOLLOWER_STATUS = {
  HIDDEN: 'hidden',
  ENTERING: 'entering',
  FOLLOWING: 'following',
  LEAVING: 'leaving'
}

// 配置常量
export const DEFAULT_CONFIG = {
  // 动画参数
  springForce: 0.12,
  smoothingFactor: 0.8,
  animationDuration: 300,
  fadeDuration: 200,

  // 偏移和边界
  offsetX: -10,
  offsetY: -10,
  margin: 15, // 视窗边缘最小距离

  // 性能优化
  throttleDelay: 16, // 60fps
  enableDebouncing: true,
  debounceDelay: 5,

  // 可访问性
  respectReducedMotion: true,
  visibleOnFocus: true,

  // 智能定位
  preferredPlacement: 'top-right', // 优先显示位置
  fallbackPlacement: 'bottom-left', // 备用位置
  autoFlip: true // 自动翻转到可用空间
}

/**
 * 高精度节流函数（RAF版）
 */
function throttleWithRAF(callback, delay = 16) {
  let rafId = null
  let lastExecTime = 0

  return function(...args) {
    const currentTime = performance.now()

    if (currentTime - lastExecTime >= delay) {
      if (rafId) cancelAnimationFrame(rafId)

      rafId = requestAnimationFrame(() => {
        callback.apply(this, args)
        lastExecTime = currentTime
      })
    }
  }
}

/**
 * 防抖函数（立即执行版）
 */
function debounceImmediate(func, wait) {
  let timeout
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout)
      func.apply(this, args)
    }
    clearTimeout(timeout)
    timeout = setTimeout(later, wait)
  }
}

/**
 * 弹簧动画算法（基于物理模拟）
 */
function springPhysics(current, target, stiffness = 0.12, damping = 0.8) {
  const velocity = (target - current) * stiffness
  return current + velocity * damping
}

/**
 * 智能边界计算
 */
function calculateSmartPosition(
  mouseX,
  mouseY,
  cardWidth,
  cardHeight,
  viewportWidth,
  viewportHeight,
  offsetX = 0,
  offsetY = 0,
  margin = 15
) {
  // 候选位置计算
  const positions = {
    'top-right': [
      mouseX + offsetX,
      mouseY - cardHeight + offsetY
    ],
    'bottom-right': [
      mouseX + offsetX,
      mouseY + Math.abs(offsetY)
    ],
    'top-left': [
      mouseX - cardWidth - Math.abs(offsetX),
      mouseY - cardHeight + offsetY
    ],
    'bottom-left': [
      mouseX - cardWidth - Math.abs(offsetX),
      mouseY + Math.abs(offsetY)
    ]
  }

  // 边界约束验证
  const isValidPosition = ([x, y]) => {
    return (
      x >= margin &&
      y >= margin &&
      x + cardWidth <= viewportWidth - margin &&
      y + cardHeight <= viewportHeight - margin
    )
  }

  // 找到最佳有效位置
  for (const [position, coords] of Object.entries(positions)) {
    if (isValidPosition(coords)) {
      return { position, coords, flipped: position.includes('left') }
    }
  }

  // 所有位置都不理想时，选择最接近的
  const fallback = positions['top-right']
  return {
    position: 'fallback',
    coords: [
      Math.max(margin, Math.min(fallback[0], viewportWidth - cardWidth - margin)),
      Math.max(margin, Math.min(fallback[1], viewportHeight - cardHeight - margin))
    ],
    flipped: false
  }
}

/**
 * 跟随鼠标指针组合式函数
 * @param {Object} options - 配置选项
 * @returns {Object} - 返回状态和方法
 */
export function useFollowingPointer(options = {}) {
  // 合并配置
  const config = { ...DEFAULT_CONFIG, ...options }

  // 核心状态
  const isFollowing = ref(false)
  const status = ref(FOLLOWER_STATUS.HIDDEN)
  const currentPosition = ref({ x: 0, y: 0 })
  const targetPosition = ref({ x: 0, y: 0 })
  const mousePosition = ref({ x: 0, y: 0 })
  const elementSize = ref({ width: 0, height: 0 })
  const viewportSize = ref({ width: 0, height: 0 })
  const smartPosition = ref({ position: 'top-right', coords: [0, 0], flipped: false })
  const isReducedMotion = ref(false)

  // 动画控制
  const animationId = ref(null)
  const hoverTimeout = ref(null)
  const fadeOutTimeout = ref(null)

  // 配置状态
  const placement = ref(config.preferredPlacement)
  const enableSmartPositioning = ref(config.autoFlip)

  // 计算属性
  const shouldFollow = computed(() => {
    return isFollowing.value &&
           !isReducedMotion.value &&
           status.value !== FOLLOWER_STATUS.HIDDEN &&
           status.value !== FOLLOWER_STATUS.LEAVING
  })

  const boundingBox = computed(() => {
    const { x, y } = currentPosition.value
    const { width, height } = elementSize.value
    return {
      left: x,
      top: y,
      right: x + width,
      bottom: y + height,
      width,
      height
    }
  })

  // 节流和防抖处理
  const throttledMove = throttleWithRAF(handleMouseMove, config.throttleDelay)
  const debouncedHide = debounceImmediate(startHideAnimation, config.fadeDuration)

  /**
   * 处理鼠标移动事件
   */
  function handleMouseMove(event) {
    // 获取精确的鼠标坐标
    const clientX = event.clientX || (event.touches && event.touches[0]?.clientX)
    const clientY = event.clientY || (event.touches && event.touches[0]?.clientY)

    if (typeof clientX !== 'number' || typeof clientY !== 'number') return

    // 更新目标位置
    targetPosition.value = { x: clientX, y: clientY }
    mousePosition.value = { x: clientX, y: clientY }

    // 智能位置计算
    if (elementSize.value.width > 0 && elementSize.value.height > 0) {
      smartPosition.value = calculateSmartPosition(
        clientX,
        clientY,
        elementSize.value.width,
        elementSize.value.height,
        viewportSize.value.width,
        viewportSize.value.height,
        config.offsetX,
        config.offsetY,
        config.margin
      )
    }

    // 更新最终位置
    if (shouldFollow.value) {
      updateCurrentPosition()
    }
  }

  /**
   * 更新当前位置（带平滑动画）
   */
  function updateCurrentPosition() {
    if (elementSize.value.width === 0 || elementSize.value.height === 0) return

    const target = {
      x: smartPosition.value.coords[0],
      y: smartPosition.value.coords[1]
    }

    // 弹簧物理动画
    const currentX = springPhysics(
      currentPosition.value.x,
      target.x,
      config.springForce,
      config.smoothingFactor
    )
    const currentY = springPhysics(
      currentPosition.value.y,
      target.y,
      config.springForce,
      config.smoothingFactor
    )

    currentPosition.value = { x: currentX, y: currentY }
  }

  /**
   * 初始化跟随状态
   */
  async function initializeFollowing() {
    await nextTick()

    cancelAnimationFrame(animationId.value)

    status.value = FOLLOWER_STATUS.ENTERING

    // 设置初始位置
    const initialCoords = smartPosition.value.coords
    currentPosition.value = { x: initialCoords[0], y: initialCoords[1] }
    targetPosition.value = { x: mousePosition.value.x, y: mousePosition.value.y }

    // 延迟确保动画平滑
    setTimeout(() => {
      status.value = FOLLOWER_STATUS.FOLLOWING
      isFollowing.value = true
    }, config.fadeDuration)
  }

  /**
   * 开始跟随动画循环
   */
  function startFollowAnimation() {
    const animate = () => {
      if (shouldFollow.value) {
        updateCurrentPosition()
        animationId.value = requestAnimationFrame(animate)
      }
    }

    if (shouldFollow.value) {
      animationId.value = requestAnimationFrame(animate)
    }
  }

  /**
   * 更新元素尺寸
   */
  function updateElementSize(width, height) {
    elementSize.value = { width, height }

    // 重新计算智能位置
    if (mousePosition.value.x && mousePosition.value.y && width > 0 && height > 0) {
      smartPosition.value = calculateSmartPosition(
        mousePosition.value.x,
        mousePosition.value.y,
        width,
        height,
        viewportSize.value.width,
        viewportSize.value.height,
        config.offsetX,
        config.offsetY,
        config.margin
      )
    }
  }

  /**
   * 更新视口尺寸
   */
  function updateViewportSize() {
    viewportSize.value = {
      width: window.innerWidth,
      height: window.innerHeight
    }

    // 重新计算所有位置
    if (mousePosition.value.x && mousePosition.value.y && elementSize.value.width > 0) {
      const newPos = calculateSmartPosition(
        mousePosition.value.x,
        mousePosition.value.y,
        elementSize.value.width,
        elementSize.value.height,
        viewportSize.value.width,
        viewportSize.value.height,
        config.offsetX,
        config.offsetY,
        config.margin
      )
      smartPosition.value = newPos
    }
  }

  /**
   * 开始跟随（鼠标进入）
   */
  function startFollowing() {
    if (hoverTimeout.value) clearTimeout(hoverTimeout.value)
    if (fadeOutTimeout.value) clearTimeout(fadeOutTimeout.value)

    isFollowing.value = true

    hoverTimeout.value = setTimeout(() => {
      status.value = FOLLOWER_STATUS.ENTERING
      initializeFollowing()
      startFollowAnimation()
    }, config.followDelay)
  }

  /**
   * 停止跟随（鼠标离开）
   */
  function stopFollowing() {
    if (hoverTimeout.value) {
      clearTimeout(hoverTimeout.value)
      hoverTimeout.value = null
    }

    if (animationId.value) {
      cancelAnimationFrame(animationId.value)
      animationId.value = null
    }

    isFollowing.value = false
    status.value = FOLLOWER_STATUS.LEAVING

    // 淡出动画
    fadeOutTimeout.value = setTimeout(() => {
      status.value = FOLLOWER_STATUS.HIDDEN
      currentPosition.value = { x: 0, y: 0 }
      targetPosition.value = { x: 0, y: 0 }
    }, config.fadeDuration)
  }

  /**
   * 隐藏动画开始
   */
  function startHideAnimation() {
    stopFollowing()
  }

  /**
   * 重置所有状态
   */
  function reset() {
    isFollowing.value = false
    status.value = FOLLOWER_STATUS.HIDDEN
    currentPosition.value = { x: 0, y: 0 }
    targetPosition.value = { x: 0, y: 0 }
    mousePosition.value = { x: 0, y: 0 }
    elementSize.value = { width: 0, height: 0 }

    if (animationId.value) {
      cancelAnimationFrame(animationId.value)
      animationId.value = null
    }

    if (hoverTimeout.value) {
      clearTimeout(hoverTimeout.value)
      hoverTimeout.value = null
    }

    if (fadeOutTimeout.value) {
      clearTimeout(fadeOutTimeout.value)
      fadeOutTimeout.value = null
    }
  }

  /**
   * 生命周期设置
   */
  onMounted(() => {
    // 检测减少运动偏好
    isReducedMotion.value = config.respectReducedMotion
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false

    // 监听媒体查询变化
    if (config.respectReducedMotion) {
      const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
      mediaQuery.addEventListener('change', (e) => {
        isReducedMotion.value = e.matches
        if (e.matches) {
          stopFollowing()
        }
      })
    }

    // 更新视口尺寸
    updateViewportSize()

    // 监听窗口大小变化
    window.addEventListener('resize', updateViewportSize, { passive: true })
  })

  onUnmounted(() => {
    reset()
    window.removeEventListener('resize', updateViewportSize)
  })

  return {
    // 核心状态
    isFollowing,
    status,
    currentPosition,
    targetPosition,
    mousePosition,
    elementSize,
    viewportSize,
    smartPosition,
    isReducedMotion,

    // 计算属性
    shouldFollow,
    boundingBox,

    // 核心方法
    startFollowing,
    stopFollowing,
    throttledMove,
    updateElementSize,
    updateViewportSize,
    handleMouseMove,
    startHideAnimation,
    reset,

    // API导出
    FOLLOWER_STATUS,
    DEFAULT_CONFIG
  }
}

/**
 * 创建跟随元素的方法
 */
export function createFollowerElement() {
  const element = document.createElement('div')
  element.className = 'following-pointer-element'
  element.style.cssText = `
    position: absolute;
    pointer-events: none;
    z-index: 9999;
    will-change: transform;
    backface-visibility: hidden;
    perspective: 1000px;
    transition: opacity ${DEFAULT_CONFIG.fadeDuration}ms ease-out;
  `

  return element
}

/**
 * 工具函数：格式化日期显示
 */
export function formatFollowerDate(dateStr, currentDate = new Date()) {
  if (!dateStr) return null

  try {
    const targetDate = new Date(dateStr)
    const diffTime = targetDate - currentDate
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

    if (diffDays < 0) return '已逾期'
    if (diffDays === 0) return '今天截止'
    if (diffDays === 1) return '明天截止'
    if (diffDays <= 7) return `${diffDays}天后截止`
    if (diffDays <= 30) return `${Math.ceil(diffDays / 7)}周后截止`

    return targetDate.toLocaleDateString('zh-CN', {
      month: 'short',
      day: 'numeric'
    })
  } catch {
    return null
  }
}

/**
 * 工具函数：计算进度百分比
 */
export function calculateTaskProgress(task) {
  if (!task) return 0

  // 基于状态计算进度
  const statusMap = {
    'todo': 0,
    'inProgress': 50,
    'done': 100
  }

  return statusMap[task.status] || 0
}

/**
 * 预设配置
 */
export const FOLLOWER_PRESETS = {
  // 项目管理专用
  PROJECT_MANAGEMENT: {
    springForce: 0.12,
    offsetX: -10,
    offsetY: -10,
    animationDuration: 250,
    fadeDuration: 200,
    autoFlip: true
  },

  // 快速响应
  FAST_RESPONSE: {
    springForce: 0.2,
    offsetX: -5,
    offsetY: -5,
    animationDuration: 150,
    throttleDelay: 8
  },

  // 平滑动画
  SMOOTH_ANIMATION: {
    springForce: 0.08,
    offsetX: -15,
    offsetY: -15,
    animationDuration: 400,
    smoothingFactor: 0.9
  },

  // 移动端优化
  MOBILE_OPTIMIZED: {
    springForce: 0.15,
    offsetX: -8,
    offsetY: -8,
    animationDuration: 180,
    followDelay: 100
  }
}

export default {
  useFollowingPointer,
  createFollowerElement,
  formatFollowerDate,
  calculateTaskProgress,
  FOLLOWER_PRESETS,
  FOLLOWER_STATUS,
  DEFAULT_CONFIG
}