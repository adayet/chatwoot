<script setup>
// KLIMABAZAR F-edytor-na-zadanie: pasek w miejscu edytora odpowiedzi.
// Edytor rozwija się dopiero po kliknięciu, jak w kliencie poczty.
import NextButton from 'dashboard/components-next/button/Button.vue';

defineEmits(['reply', 'note']);
</script>

<template>
  <div
    class="flex items-center gap-2 px-3 py-2 border-t border-n-weak bg-n-surface-1"
  >
    <NextButton
      faded
      slate
      sm
      icon="i-lucide-reply"
      :label="$t('CONVERSATION.REPLYBOX.REPLY')"
      @click="$emit('reply')"
    />
    <NextButton
      faded
      slate
      sm
      icon="i-lucide-lock"
      :label="$t('CONVERSATION.REPLYBOX.PRIVATE_NOTE')"
      @click="$emit('note')"
    />
  </div>
</template>
