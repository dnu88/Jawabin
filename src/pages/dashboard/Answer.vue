<script setup>
import { nextTick, onMounted, reactive, ref } from 'vue'
import Bubble from '../../components/Bubble.vue'
import { getChat, replyComment, sendChatMessage } from '../../api'
import { showToast } from '../../toast'
import { t } from '../../i18n'

// Keyed by item in the parent, so every item starts with a fresh draft.
const props = defineProps({ item: { type: Object, required: true }, focus: { type: Boolean, default: false } })
const emit = defineEmits(['sent'])
const state = reactive({ messages: [], loading: props.item.kind == 'chat', draft: '', sending: false })
const box = ref(null)
const thread = ref(null)

onMounted(async () => {
  if (props.focus) box.value.focus({ preventScroll: true })
  if (props.item.kind != 'chat') return
  try {
    state.messages = (await getChat(props.item._id)).messages
  } catch (error) {
    showToast(error.message, 'error')
  }
  state.loading = false
  await nextTick()
  if (thread.value) thread.value.scrollTop = thread.value.scrollHeight
})

async function send() {
  const text = state.draft.trim()
  if (!text || state.sending) return
  state.sending = true
  try {
    await (props.item.kind == 'chat' ? sendChatMessage : replyComment)(props.item._id, text)
    showToast(t(props.item.kind == 'chat' ? 'chat.toast' : 'comment.toast'), 'success')
    emit('sent')
  } catch (error) {
    showToast(error.message, 'error')
  }
  state.sending = false
}
</script>

<template>
  <div class="flex-1 min-h-0 flex flex-col gap-3">
    <div ref="thread" class="flex-1 min-h-0 max-lg:max-h-64 overflow-y-auto flex flex-col gap-2">
      <span v-if="state.loading" class="loading loading-sm" />
      <Bubble v-for="message in state.messages" :key="message._id" :mine="message.direction == 'out'">{{ message.text || t('chat.attachment') }}</Bubble>
      <Bubble v-if="!state.loading && !state.messages.length">{{ item.text || t('chat.attachment') }}</Bubble>
    </div>
    <form class="flex items-end gap-2" @submit.prevent="send">
      <textarea ref="box" v-model="state.draft" rows="2" class="flex-1 min-w-0 textarea" :placeholder="t('comment.placeholder')" :aria-label="t('comment.reply')" @keydown.enter.exact.prevent="send" />
      <button type="submit" class="btn btn-primary" :disabled="state.sending || !state.draft.trim()">
        <span v-if="state.sending" class="loading loading-xs" />
        {{ t('comment.send') }}
      </button>
    </form>
  </div>
</template>
