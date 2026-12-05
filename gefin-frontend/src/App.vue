
<script setup>
import { computed, ref } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'

import { Button } from '@/components/ui/button'
import { useTheme } from '@/composables/useTheme'

const route = useRoute()

const menuAberto = ref(false)

// Controle do tema
const {
  temaEscuro,
  alternarTema,
} = useTheme()

const menuItems = [
  {
    nome: 'Dashboard',
    rota: '/',
    icone: 'dashboard',
  },
  {
    nome: 'Gastos',
    rota: '/gastos',
    icone: 'gastos',
  },
  {
    nome: 'Receitas',
    rota: '/receitas',
    icone: 'receitas',
  },
]

const paginaAtual = computed(() => {
  return menuItems.find(
    (item) => item.rota === route.path
  )?.nome || 'GEFIN'
})

function fecharMenu() {
  menuAberto.value = false
}
</script>

<template>
  <div class="min-h-screen bg-background text-foreground">

    <!-- FUNDO DO MENU MOBILE -->

    <div
      v-if="menuAberto"
      class="fixed inset-0 z-40 bg-black/40 lg:hidden"
      @click="fecharMenu"
    />

    <!-- MENU LATERAL -->

    <aside
      id="menu-lateral"
      :class="[
        'fixed inset-y-0 left-0 z-50 flex w-64 flex-col',
        'border-r border-sidebar-border bg-sidebar',
        'transition-transform duration-300',
        'lg:translate-x-0',
        menuAberto
          ? 'translate-x-0'
          : '-translate-x-full',
      ]"
    >

      <!-- IDENTIDADE VISUAL -->

      <div
        class="flex items-center justify-between border-b px-5 py-6"
      >

        <RouterLink
          to="/"
          class="flex items-center gap-3"
          @click="fecharMenu"
        >

          <div
            class="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-2xl font-bold text-primary-foreground"
          >
            $
          </div>

          <div>

            <span
              class="block text-xl font-bold tracking-tight"
            >
              GEFIN
            </span>

            <span class="text-xs text-muted-foreground">
              Gestão financeira
            </span>

          </div>

        </RouterLink>

        <Button
          variant="ghost"
          size="icon"
          class="lg:hidden"
          aria-label="Fechar menu"
          @click="fecharMenu"
        >
          ✕
        </Button>

      </div>

      <!-- NAVEGAÇÃO -->

      <nav
        class="flex-1 space-y-2 overflow-y-auto px-4 py-6"
        aria-label="Menu principal"
      >

        <p
          class="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground"
        >
          Menu principal
        </p>

        <RouterLink
          v-for="item in menuItems"
          :key="item.rota"
          :to="item.rota"
          class="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors"
          :class="
            route.path === item.rota
              ? 'bg-sidebar-accent text-sidebar-accent-foreground'
              : 'text-sidebar-foreground hover:bg-muted'
          "
          @click="fecharMenu"
        >

          <!-- ÍCONE DASHBOARD -->

          <svg
            v-if="item.icone === 'dashboard'"
            class="h-5 w-5 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            aria-hidden="true"
          >
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
            <rect x="14" y="14" width="7" height="7" rx="1" />
          </svg>

          <!-- ÍCONE GASTOS -->

          <svg
            v-else-if="item.icone === 'gastos'"
            class="h-5 w-5 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M7 7l10 10" />
            <path d="M7 17h10V7" />
          </svg>

          <!-- ÍCONE RECEITAS -->

          <svg
            v-else
            class="h-5 w-5 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M7 17L17 7" />
            <path d="M7 7h10v10" />
          </svg>

          {{ item.nome }}

        </RouterLink>

      </nav>

      <!-- RODAPÉ DO MENU -->

      <div class="border-t border-sidebar-border p-5">

        <p class="text-sm font-semibold">
          GEFIN
        </p>

        <p class="mt-1 text-xs text-muted-foreground">
          Gerenciador de finanças pessoais
        </p>

      </div>

    </aside>

    <!-- ÁREA PRINCIPAL -->

    <div class="min-w-0 lg:ml-64">

      <!-- CABEÇALHO -->

      <header
        class="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-card px-4 sm:px-6"
      >

        <!-- ABRIR MENU MOBILE -->

        <Button
          variant="outline"
          size="icon"
          class="lg:hidden"
          aria-label="Abrir menu"
          aria-controls="menu-lateral"
          :aria-expanded="menuAberto"
          @click="menuAberto = !menuAberto"
        >

          <svg
            class="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>

        </Button>

        <!-- PÁGINA ATUAL -->

        <div class="flex items-center gap-2 text-sm">

          <span class="hidden text-muted-foreground sm:inline">
            GEFIN
          </span>

          <span class="hidden text-muted-foreground sm:inline">
            /
          </span>

          <span class="font-semibold">
            {{ paginaAtual }}
          </span>

        </div>

        <!-- ALTERNAR TEMA RAPIDAMENTE -->

        <div class="ml-auto">

          <Button
            variant="outline"
            size="icon"
            :title="
              temaEscuro
                ? 'Ativar modo claro'
                : 'Ativar modo escuro'
            "
            :aria-label="
              temaEscuro
                ? 'Ativar modo claro'
                : 'Ativar modo escuro'
            "
            @click="alternarTema"
          >

            <!-- SOL -->

            <svg
              v-if="temaEscuro"
              class="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="4" />

              <path
                d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
              />
            </svg>

            <!-- LUA -->

            <svg
              v-else
              class="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path
                d="M20.9 13.35A9 9 0 0 1 10.65 3.1 9 9 0 1 0 20.9 13.35Z"
              />
            </svg>

          </Button>

        </div>

      </header>

      <!-- CONTEÚDO DAS PÁGINAS -->

      <main
        class="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8"
      >

        <RouterView />

      </main>

    </div>

  </div>
</template>
