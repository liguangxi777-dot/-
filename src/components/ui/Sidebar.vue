<template>
  <div
    class="shrink-0 h-full bg-neutral-100 dark:bg-neutral-800 flex flex-col transition-all duration-300"
    :style="{ width: expanded ? '300px' : '60px' }"
  >
    <div class="px-4 py-4 h-full overflow-y-auto overflow-x-hidden flex flex-col justify-between gap-10">
      <div class="flex-1 flex flex-col overflow-x-hidden overflow-y-auto">
        <div class="flex items-center space-x-2 py-1">
          <div class="h-5 w-6 shrink-0 rounded-tl-lg rounded-tr-sm rounded-br-lg rounded-bl-sm bg-black dark:bg-white" />
          <span v-if="expanded" class="font-medium text-sm text-black dark:text-white">Acet Labs</span>
        </div>
        <div class="mt-8 flex flex-col gap-2">
          <a
            v-for="(link, idx) in links"
            :key="idx"
            :href="link.href || '#'"
            class="flex items-center gap-2 py-2 group"
          >
            <component :is="link.icon" class="h-5 w-5 shrink-0 text-neutral-700 dark:text-neutral-200" />
            <span v-if="expanded" class="text-neutral-700 dark:text-neutral-200 text-sm transition duration-150 group-hover:translate-x-1">
              {{ link.label }}
            </span>
          </a>
        </div>
      </div>
      <div>
        <a href="#" class="flex items-center gap-2 py-2">
          <img
            :src="avatarSrc"
            class="h-7 w-7 shrink-0 rounded-full"
            width="28"
            height="28"
            alt="Avatar"
          />
          <span v-if="expanded" class="text-neutral-700 dark:text-neutral-200 text-sm">{{ avatarLabel }}</span>
        </a>
      </div>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  expanded: { type: Boolean, default: false },
  links: { type: Array, default: () => [] },
  avatarSrc: { type: String, default: 'https://assets.aceternity.com/manu.png' },
  avatarLabel: { type: String, default: 'User' }
})
</script>

<style scoped>
</style>
