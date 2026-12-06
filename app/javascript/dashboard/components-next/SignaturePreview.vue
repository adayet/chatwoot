<!-- KLIMABAZAR F-podpis: nieedytowalny podgląd stopki pod polem edycji -->
<!-- KLIMABAZAR F-mobile: na telefonie (< md) zwinięty do etykiety, rozwijany kliknięciem -->
<script setup>
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';

defineProps({
  signature: {
    type: String,
    required: true,
  },
});

const { t } = useI18n();
const isExpanded = ref(false);
</script>

<template>
  <div class="mt-2">
    <button
      type="button"
      class="flex items-center gap-1 mb-1 p-0 text-xs text-n-slate-11 md:pointer-events-none"
      @click="isExpanded = !isExpanded"
    >
      {{ t('CONVERSATION.FOOTER.SIGNATURE_PREVIEW_LABEL') }}
      <span
        class="md:hidden size-3"
        :class="isExpanded ? 'i-lucide-chevron-down' : 'i-lucide-chevron-right'"
      />
    </button>
    <div
      class="rounded-md border border-n-strong bg-white px-3 py-2 max-h-40 overflow-y-auto select-none"
      :class="{ 'hidden md:block': !isExpanded }"
    >
      <div
        v-dompurify-html="signature"
        class="origin-top-left scale-90 w-[111%] pointer-events-none"
      />
    </div>
  </div>
</template>
