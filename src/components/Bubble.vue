<script setup>
// One message: the customer's on the left, ours on the right.
defineProps({ mine: { type: Boolean, default: false } })
</script>

<template>
  <p
    class="max-w-[85%] w-fit px-3 py-2 text-sm whitespace-pre-wrap wrap-anywhere rounded-2xl"
    :class="mine ? 'self-end rounded-br-md bg-neutral text-neutral-content' : 'self-start rounded-bl-md bg-base-200'"
  ><slot /></p>
</template>
