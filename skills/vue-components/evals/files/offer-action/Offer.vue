<template>
  <section>
    <h2>{{ title }}</h2>
    <button v-if="open && mayAccept" :disabled="saving" type="button" @click="emit('accept')">
      Accept
    </button>
  </section>
</template>

<script setup lang="ts">
  interface Props {
    title: string;
    open: boolean;
    mayAccept: boolean;
    saving: boolean;
  }

  type Emits = (event: 'accept') => void

  defineProps<Props>()

  const emit = defineEmits<Emits>()
</script>
