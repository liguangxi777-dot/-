// 液态玻璃按钮的样式变体定义

// 获取按钮的基础样式
export const getLiquidButtonVariants = (variant, size, isPressed, isHovered, isTouchDevice, isDisabled) => {
  // 变体样式定义
  const variants = {
    default: {
      wrapper: 'bg-transparent hover:scale-105 duration-300 transition text-primary',
      base: 'bg-transparent text-primary hover:bg-primary/10',
      text: 'text-primary',
      hover: 'hover:brightness-105',
      active: 'brightness-90 scale-95'
    },
    cool: {
      wrapper: 'dark:inset-shadow-2xs dark:inset-shadow-white/10 bg-linear-to-t border border-b-2 border-zinc-950/40 from-primary to-primary/85 shadow-md shadow-primary/20 ring-1 ring-inset ring-white/25 transition-[filter] duration-200 hover:brightness-110 active:brightness-90 dark:border-x-0 text-primary-foreground dark:text-primary-foreground dark:border-t-0 dark:border-primary/50 dark:ring-white/5',
      base: 'bg-gradient-to-b from-primary to-primary/85 text-primary-foreground border border-b-2 border-zinc-950/40',
      text: 'text-primary-foreground',
      hover: 'hover:brightness-110',
      active: 'active:brightness-90'
    },
    destructive: {
      wrapper: 'bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40',
      base: 'bg-gradient-to-b from-destructive to-destructive/90 text-white',
      text: 'text-white',
      hover: 'hover:brightness-110',
      active: 'active:brightness-90'
    },
    outline: {
      wrapper: 'border border-input bg-background hover:bg-accent hover:text-accent-foreground',
      base: 'bg-background border border-input text-foreground',
      text: 'text-foreground',
      hover: 'hover:bg-accent hover:text-accent-foreground',
      active: 'active:bg-accent/50'
    },
    secondary: {
      wrapper: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
      base: 'bg-secondary text-secondary-foreground',
      text: 'text-secondary-foreground',
      hover: 'hover:bg-secondary/80',
      active: 'active:bg-secondary/60'
    },
    ghost: {
      wrapper: 'hover:bg-accent hover:text-accent-foreground',
      base: 'bg-transparent text-foreground',
      text: 'text-foreground',
      hover: 'hover:bg-accent hover:text-accent-foreground',
      active: 'active:bg-accent/50'
    },
    link: {
      wrapper: 'text-primary underline-offset-4 hover:underline',
      base: 'bg-transparent text-primary',
      text: 'text-primary',
      hover: 'hover:underline',
      active: 'active:text-primary/80'
    }
  }

  const currentVariant = variants[variant] || variants.default

  // 尺寸样式定义
  const sizes = {
    default: 'h-9 px-4 py-2 has-[>svg]:px-3',
    sm: 'h-8 text-xs gap-1.5 px-4 has-[>svg]:px-4',
    lg: 'h-10 rounded-md px-6 has-[>svg]:px-4',
    xl: 'h-12 rounded-md px-8 has-[>svg]:px-6',
    xxl: 'h-14 rounded-md px-10 has-[>svg]:px-8',
    icon: 'size-9'
  }

  const currentSize = sizes[size] || sizes.default

  // 状态效果
  let stateClasses = ''
  if (isPressed) {
    stateClasses = currentVariant.active
  } else if (isHovered) {
    stateClasses = currentVariant.hover
  }

  // 计算最终的基础类名
  const baseClasses = [
    'relative z-10 m-[1px] rounded-md inline-flex transform-gpu items-center justify-center gap-2 whitespace-nowrap text-sm font-medium leading-none outline-none',
    'transition-all duration-250 ease-[cubic-bezier(0.1,0.4,0.2,1)]',
    'focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]',
    'aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive',
    isDisabled && 'pointer-events-none opacity-50',
    currentSize,
    currentVariant.base,
    stateClasses,
    props.class
  ].filter(Boolean).join(' ')

  // 计算装饰层类名
  const wrapperClasses = [
    currentVariant.wrapper,
    'relative inline-flex transform-gpu rounded-md p-[1.25px] will-change-transform'
  ].join(' ')

  // 计算内层阴影类名
  const innerClasses = [
    'absolute inset-[1px] transform-gpu rounded-lg will-change-transform',
    getInnerGradient(variant)
  ].join(' ')

  return {
    wrapper: wrapperClasses,
    inner: innerClasses,
    button: baseClasses
  }
}

// 获取内层渐变
const getInnerGradient = (variant) => {
  const gradients = {
    cool: 'bg-gradient-to-b dark:from-[#404040] dark:via-[#1A1A1A] dark:to-[#2A2A2A] from-[#FAFAFA] via-[#F5F5F5] to-[#E5E5E5]',
    destructive: 'bg-gradient-to-b from-[#5A0000] to-[#FFAEB0]',
    default: 'bg-gradient-to-b from-[#FFFFFF] to-[#F0F0F0] dark:from-[#2A2A2A] dark:to-[#1A1A1A]',
    outline: 'bg-gradient-to-b from-background to-accent',
    secondary: 'bg-gradient-to-b from-secondary to-secondary/80',
    ghost: 'bg-gradient-to-b from-transparent to-transparent',
    link: 'bg-gradient-to-b from-transparent to-transparent'
  }

  return gradients[variant] || gradients.default
}

// 获取动画样式
export const getAnimationStyles = (isPressed, isHovered, isTouchDevice) => {
  return {
    wrapper: {
      transform: isPressed
        ? 'translateY(2.5px) scale(0.99)'
        : 'translateY(0) scale(1)',
      boxShadow: isPressed
        ? '0 1px 2px rgba(0, 0, 0, 0.15)'
        : isHovered && !isTouchDevice
          ? '0 4px 12px rgba(0, 0, 0, 0.12)'
          : '0 3px 8px rgba(0, 0, 0, 0.08)',
      transition: 'all 250ms cubic-bezier(0.1, 0.4, 0.2, 1)',
      transformOrigin: 'center center'
    },
    inner: {
      transition: 'all 250ms cubic-bezier(0.1, 0.4, 0.2, 1)',
      transformOrigin: 'center center',
      filter: isHovered && !isPressed && !isTouchDevice ? 'brightness(1.05)' : 'none'
    }
  }
}

// 获取特定场景的按钮配置
export const getButtonConfig = {
  // 主要操作按钮（新建、保存等）
  primary: {
    variant: 'cool',
    size: 'lg',
    class: 'shadow-lg'
  },

  // 次要操作按钮（编辑、设置等）
  secondary: {
    variant: 'secondary',
    size: 'default'
  },

  // 确认按钮
  confirm: {
    variant: 'cool',
    size: 'sm'
  },

  // 取消按钮
  cancel: {
    variant: 'outline',
    size: 'sm'
  },

  // 危险操作（删除等）
  danger: {
    variant: 'destructive',
    size: 'sm'
  },

  // 图标按钮
  icon: {
    variant: 'ghost',
    size: 'icon'
  }
}

// 导出所有变体供组件使用
export const buttonVariants = {
  default: 'default',
  cool: 'cool',
  destructive: 'destructive',
  outline: 'outline',
  secondary: 'secondary',
  ghost: 'ghost',
  link: 'link'
}

export const buttonSizes = {
  default: 'default',
  sm: 'sm',
  lg: 'lg',
  xl: 'xl',
  xxl: 'xxl',
  icon: 'icon'
}