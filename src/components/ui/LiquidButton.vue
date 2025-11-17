<template>
    <button
      :data-slot="asChild ? 'button' : undefined"
      :class="buttonClass"
      :style="buttonStyle"
      v-bind="$attrs"
      @mouseenter="handleMouseEnter"
      @mouseleave="handleMouseLeave"
      @mousedown="handleMouseDown"
      @mouseup="handleMouseUp"
      @touchstart="handleTouchStart"
      @touchend="handleTouchEnd"
      @touchcancel="handleTouchCancel"
    >
      <!-- 外层阴影效果 -->
      <div class="absolute top-0 left-0 z-0 h-full w-full rounded-full
          shadow-[0_0_6px_rgba(0,0,0,0.03),0_2px_6px_rgba(0,0,0,0.08),inset_3px_3px_0.5px_-3px_rgba(0,0,0,0.9),inset_-3px_-3px_0.5px_-3px_rgba(0,0,0,0.85),inset_1px_1px_1px_-0.5px_rgba(0,0,0,0.6),inset_-1px_-1px_1px_-0.5px_rgba(0,0,0,0.6),inset_0_0_6px_6px_rgba(0,0,0,0.12),inset_0_0_2px_2px_rgba(0,0,0,0.06),0_0_12px_rgba(255,255,255,0.15)]
          transition-all duration-200
          dark:shadow-[0_0_8px_rgba(0,0,0,0.03),0_2px_6px_rgba(0,0,0,0.08),inset_3px_3px_0.5px_-3.5px_rgba(255,255,255,0.09),inset_-3px_-3px_0.5px_-3.5px_rgba(255,255,255,0.85),inset_1px_1px_1px_-0.5px_rgba(255,255,255,0.6),inset_-1px_-1px_1px_-0.5px_rgba(255,255,255,0.6),inset_0_0_6px_6px_rgba(255,255,255,0.12),inset_0_0_2px_2px_rgba(255,255,255,0.06),0_0_12px_rgba(0,0,0,0.15)]">
      </div>

      <!-- Glass效果滤镜容器 -->
      <div
        class="absolute top-0 left-0 isolate -z-10 h-full w-full overflow-hidden rounded-md"
        :style="{ backdropFilter: 'url(\"#container-glass\")' }"
      />

      <!-- 内容区域 -->
      <div class="pointer-events-none z-10 relative">
        <slot />
      </div>

      <!-- Hover效果覆盖层 -->
      <div
        v-if="isHovered && !isPressed && !isTouchDevice"
        class="pointer-events-none absolute inset-0 bg-gradient-to-t from-transparent to-white/5 rounded-lg"
      />

      <!-- 点击光泽效果 -->
      <div
        :class="[
          'pointer-events-none absolute inset-0 z-20 overflow-hidden transition-opacity duration-300 rounded-md',
          isPressed ? 'opacity-20' : 'opacity-0'
        ]"
      >
        <div class="absolute inset-0 rounded-md bg-gradient-to-r from-transparent via-neutral-100 to-transparent" />
      </div>

      <!-- SVG滤镜定义 -->
      <GlassFilter />
    </button>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import GlassFilter from './GlassFilter.vue'

// 接收的props
const props = defineProps({
  variant: {
    type: String,
    default: 'default',
    validator: (value) => ['default', 'destructive', 'outline', 'secondary', 'ghost', 'link', 'cool'].includes(value)
  },
  size: {
    type: String,
    default: 'default',
    validator: (value) => ['default', 'sm', 'lg', 'xl', 'xxl', 'icon'].includes(value)
  },
  asChild: {
    type: Boolean,
    default: false
  },
  disabled: {
    type: Boolean,
    default: false
  },
  class: {
    type: String,
    default: ''
  }
})

// 状态管理
const isPressed = ref(false)
const isHovered = ref(false)
const isTouchDevice = ref(false)

// 检测是否为触摸设备
onMounted(() => {
  isTouchDevice.value = 'ontouchstart' in window || navigator.maxTouchPoints > 0
})

// 样式变体定义
const getVariantClasses = (variant) => {
  const variants = {
    default: 'bg-transparent hover:scale-105 duration-300 transition text-primary',
    cool: 'dark:inset-shadow-2xs dark:inset-shadow-white/10 bg-linear-to-t border border-b-2 border-zinc-950/40 from-primary to-primary/85 shadow-md shadow-primary/20 ring-1 ring-inset ring-white/25 transition-[filter] duration-200 hover:brightness-110 active:brightness-90 dark:border-x-0 text-primary-foreground dark:text-primary-foreground dark:border-t-0 dark:border-primary/50 dark:ring-white/5',
    destructive: 'bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40',
    outline: 'border border-input bg-background hover:bg-accent hover:text-accent-foreground',
    secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
    ghost: 'hover:bg-accent hover:text-accent-foreground',
    link: 'text-primary underline-offset-4 hover:underline'
  }
  return variants[variant] || variants.default
}

const getSizeClasses = (size) => {
  const sizes = {
    default: 'h-9 px-4 py-2 has-[>svg]:px-3',
    sm: 'h-8 text-xs gap-1.5 px-4 has-[>svg]:px-4',
    lg: 'h-10 rounded-md px-6 has-[>svg]:px-4',
    xl: 'h-12 rounded-md px-8 has-[>svg]:px-6',
    xxl: 'h-14 rounded-md px-10 has-[>svg]:px-8',
    icon: 'size-9'
  }
  return sizes[size] || sizes.default
}

// 计算属性
const buttonClass = computed(() => {
  const baseClasses = 'relative z-10 m-[1px] rounded-md inline-flex h-11 transform-gpu cursor-pointer items-center justify-center overflow-hidden rounded-md px-6 py-2 text-sm leading-none font-semibold will-change-transform outline-none'
  const variantClasses = getVariantClasses(props.variant)
  const sizeClasses = getSizeClasses(props.size)
  const disabledClasses = props.disabled ? 'pointer-events-none opacity-50' : ''

  return `${baseClasses} ${variantClasses} ${sizeClasses} ${disabledClasses} ${props.class}`
})

const buttonStyle = computed(() => {
  return {
    transform: isPressed.value ? 'scale(0.97)' : 'scale(1)',
    transition: 'all 250ms cubic-bezier(0.1, 0.4, 0.2, 1)',
    transformOrigin: 'center center',
    filter: (isHovered.value && !isPressed.value && !isTouchDevice.value) ? 'brightness(1.02)' : 'none'
  }
})

// 事件处理函数
const handleMouseEnter = () => {
  if (!isTouchDevice.value) {
    isHovered.value = true
  }
}

const handleMouseLeave = () => {
  isHovered.value = false
  isPressed.value = false
}

const handleMouseDown = () => {
  isPressed.value = true
}

const handleMouseUp = () => {
  isPressed.value = false
}

const handleTouchStart = () => {
  isPressed.value = true
}

const handleTouchEnd = () => {
  isPressed.value = false
}

const handleTouchCancel = () => {
  isPressed.value = false
}
</script>

<style scoped>
/* 添加额外的高级阴影和动画增强 */
@keyframes liquid-shrink {
  0% {
    transform: translateY(0) scale(1);
    box-shadow: 0 3px 8px rgba(0, 0, 0, 0.08);
  }
  100% {
    transform: translateY(2.5px) scale(0.99);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.15);
  }
}

@keyframes liquid-expand {
  100% {
    transform: translateY(0) scale(1);
    box-shadow: 0 3px 8px rgba(0, 0, 0, 0.08);
  }
  0% {
    transform: translateY(2.5px) scale(0.99);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.15);
  }
}
</style>