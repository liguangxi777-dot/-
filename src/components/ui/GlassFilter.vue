<template>
  <svg class="hidden">
    <defs>
      <filter
        id="container-glass"
        x="0%"
        y="0%"
        width="100%"
        height="100%"
        color-interpolation-filters="sRGB"
      >
        <!-- Generate turbulent noise for distortion -->
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.05 0.05"
          numOctaves="1"
          seed="1"
          result="turbulence"
        />

        <!-- Blur the turbulence pattern slightly -->
        <feGaussianBlur in="turbulence" stdDeviation="2" result="blurredNoise" />

        <!-- Displace the source graphic with the noise -->
        <feDisplacementMap
          in="SourceGraphic"
          in2="blurredNoise"
          scale="70"
          xChannelSelector="R"
          yChannelSelector="B"
          result="displaced"
        />

        <!-- Apply overall blur on the final result -->
        <feGaussianBlur in="displaced" stdDeviation="4" result="finalBlur" />

        <!-- Output the result -->
        <feComposite in="finalBlur" in2="finalBlur" operator="over" />
      </filter>

      <!-- 增强液态效果滤镜 -->
      <filter
        id="liquid-enhance"
        x="-50%"
        y="-50%"
        width="200%"
        height="200%"
        color-interpolation-filters="sRGB"
      >
        <!-- 创建一个动态的液态变形 -->
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.015 0.05"
          numOctaves="1"
          seed="2"
          result="turbulence"
          class="animate-turbulence"
        >
          <animate
            attributeName="baseFrequency"
            dur="8s"
            values="0.015 0.05;0.02 0.03;0.015 0.05"
            repeatCount="indefinite"
          />
        </feTurbulence>

        <!-- 添加更复杂的位移映射 -->
        <feDisplacementMap
          in="SourceGraphic"
          in2="turbulence"
          scale="45"
          xChannelSelector="R"
          yChannelSelector="G"
          result="displaced"
        />

        <!-- 创建一个柔和的模糊边缘 -->
        <feGaussianBlur in="displaced" stdDeviation="3" result="blurred" />

        <!-- 添加轻微的放大效果 -->
        <feMorphology
          operator="dilate"
          radius="1"
          in="blurred"
          result="expanded"
        />

        <!-- 最终输出 -->
        <feComposite in="expanded" in2="SourceGraphic" operator="over" />
      </filter>

      <!-- 光泽效果滤镜 -->
      <filter
        id="glass-shine"
        x="-20%"
        y="-20%"
        width="140%"
        height="140%"
      >
        <!-- 创建光泽渐变 -->
        <!-- 光泽 overlay -->
        <!-- 多层合成效果 -->
        <feComponentTransfer in="SourceGraphic" result="enhanced">
          <feFuncR type="linear" slope="1.1" />
          <feFuncG type="linear" slope="1.05" />
          <feFuncB type="linear" slope="1.02" />
          <feFuncA type="identity" />
        </feComponentTransfer>

        <!-- 软化边缘 -->
        <feGaussianBlur in="enhanced" stdDeviation="0.5" result="softened" />

        <!-- 输出最终效果 -->
        <feComposite in="softened" in2="SourceGraphic" operator="over" />
      </filter>
    </defs>

    <style>
      @keyframes turbulence {
        0% {
          filter: url(#container-glass);
        }
        25% {
          filter: url(#liquid-enhance);
        }
        50% {
          filter: url(#glass-shine);
        }
        75% {
          filter: url(#liquid-enhance);
        }
        100% {
          filter: url(#container-glass);
        }
      }
    </style>

    <animate
      attributeName="turbulence"
      attributeType="XML"
      dur="4s"
      repeatCount="indefinite"
    />
  </svg>
</template>

<script setup>
import { onMounted } from 'vue'

onMounted(() => {
  // 确保滤镜在组件渲染后激活
  const svg = document.querySelector('#container-glass')
  if (svg) {
    // 强制重绘以确保滤镜效果正确应用
    svg.dispatchEvent(new Event('SVGLoad'))
  }
})
</script>

<style scoped>
/* 确保SVG滤镜在应用中可用 */
.hidden {
  position: absolute;
  width: 0;
  height: 0;
  overflow: hidden;
  visibility: hidden;
}
</style>