<template>
  <section
    class="mx-auto mt-[10vh] w-[min(26rem,100%)] rounded-2xl border border-[var(--switcher-border)] bg-[var(--bg-alt)] p-7 shadow-[var(--switcher-shadow)]"
  >
    <p class="mb-2 text-xs font-800 tracking-[0.14em] text-[var(--info-1)]">CONTENT CMS</p>
    <h1 class="m-0 text-2xl">
      {{ ssoOrigin ? 'VMPM 统一登录' : needsSetup ? '设置后台密码' : '后台登录' }}
    </h1>
    <p class="mb-0 mt-2 text-sm text-[var(--text-2)]">登录后可管理网站内容、发布状态和历史版本。</p>
    <div v-if="ssoOrigin" class="mt-6 grid gap-3">
      <p v-if="embedded" class="m-0 text-sm">正在使用 VMPM 管理员身份连接；如连接失败，可重试。</p>
      <button v-if="embedded" class="cms-primary-button" :disabled="busy" @click="$emit('sso')">
        重新连接
      </button>
      <a
        v-else
        class="cms-primary-button text-center no-underline"
        :href="ssoOrigin + '/website-content'"
        :target="localVmpmLogin ? '_blank' : undefined"
        :rel="localVmpmLogin ? 'noopener' : undefined"
      >
        前往 VMPM 管理官网内容
      </a>
      <form
        v-if="localVmpmLogin"
        class="grid gap-3 border-t border-[var(--switcher-border)] pt-3"
        @submit.prevent="submitToken"
      >
        <div class="grid gap-2 text-sm text-[var(--text-2)]">
          <p class="m-0">本地预览使用线上 CMS。请按以下步骤获取 VMPM 会话令牌：</p>
          <ol class="m-0 grid list-decimal gap-1 pl-5">
            <li>点击上方按钮，在 VMPM 登录管理员账号。</li>
            <li>按 F12 打开浏览器开发者工具。</li>
            <li>切换到「网络（Network）」，选择 Fetch/XHR。</li>
            <li>按 Ctrl + R 刷新 VMPM 页面。</li>
            <li>
              点击需要登录的 API 请求，在「标头（Headers）」中展开「请求标头（Request Headers）」。
            </li>
            <li>找到 Authorization，复制 Bearer 后面的完整令牌。</li>
            <li>将令牌粘贴到下方输入框，点击「登录本地预览」。</li>
          </ol>
          <p class="m-0">会话令牌属于登录凭据，请妥善保管。</p>
        </div>
        <input
          v-model.trim="token"
          type="password"
          class="cms-field"
          placeholder="VMPM 会话令牌"
          aria-label="VMPM 会话令牌"
          autocomplete="off"
          required
        />
        <button class="cms-primary-button" type="submit" :disabled="busy">
          {{ busy ? '请稍候…' : '登录本地预览' }}
        </button>
      </form>
    </div>
    <form v-else class="mt-6 grid gap-3" @submit.prevent="$emit('submit', password)">
      <input
        v-model="password"
        type="password"
        placeholder="至少 6 位，可含数字、字母或符号"
        class="cms-field"
        minlength="6"
        required
        autofocus
      />
      <button class="cms-primary-button" :disabled="busy">
        {{ busy ? '请稍候…' : needsSetup ? '设置并进入后台' : '登录' }}
      </button>
    </form>
  </section>
</template>
<script setup lang="ts">
import { ref } from 'vue'
defineProps<{
  needsSetup: boolean
  busy: boolean
  ssoOrigin: string
  embedded: boolean
  localVmpmLogin: boolean
}>()
const emit = defineEmits<{ submit: [password: string]; sso: []; token: [token: string] }>()
const password = ref('')
const token = ref('')
function submitToken() {
  emit('token', token.value.replace(/^Bearer\s+/i, ''))
  token.value = ''
}
</script>
