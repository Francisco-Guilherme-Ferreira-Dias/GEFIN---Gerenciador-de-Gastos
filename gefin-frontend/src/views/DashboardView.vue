
<script setup>
import {
  onMounted,
  onBeforeUnmount,
  ref,
  computed,
  nextTick,
} from 'vue'

import Chart from 'chart.js/auto'

import { Button } from '@/components/ui/button'

import {
  buscarResumo,
  buscarGastosPorCategoria,
} from '../services/gastosService'

// =====================================
// PERÍODO
// =====================================

const hoje = new Date()

const mesSelecionado = ref(hoje.getMonth() + 1)
const anoSelecionado = ref(hoje.getFullYear())

const meses = [
  { valor: 1, nome: 'Janeiro' },
  { valor: 2, nome: 'Fevereiro' },
  { valor: 3, nome: 'Março' },
  { valor: 4, nome: 'Abril' },
  { valor: 5, nome: 'Maio' },
  { valor: 6, nome: 'Junho' },
  { valor: 7, nome: 'Julho' },
  { valor: 8, nome: 'Agosto' },
  { valor: 9, nome: 'Setembro' },
  { valor: 10, nome: 'Outubro' },
  { valor: 11, nome: 'Novembro' },
  { valor: 12, nome: 'Dezembro' },
]

const anos = Array.from(
  { length: Math.max(1, hoje.getFullYear() - 2024 + 1) },
  (_, index) => 2024 + index
).reverse()

// =====================================
// ESTADOS DA TELA
// =====================================

const resumo = ref(null)
const gastosPorCategoria = ref([])

const carregando = ref(true)
const erro = ref(null)

const graficoCanvas = ref(null)

let grafico = null
let componenteAtivo = true
let observadorTema = null

// =====================================
// FORMATAÇÃO
// =====================================

function formatarMoeda(valor) {
  return Number(valor ?? 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })
}

// =====================================
// CARDS FINANCEIROS
// =====================================

const cardsFinanceiros = computed(() => [
  {
    titulo: 'Receitas',
    valor: resumo.value?.totalReceitas ?? 0,
    descricao: 'Total de entradas no período',
    icone: 'receitas',
    cor: 'text-[var(--cor-receita)]',
    fundoIcone: 'bg-green-500/10',
  },
  {
    titulo: 'Gastos',
    valor: resumo.value?.totalGasto ?? 0,
    descricao: 'Total de saídas no período',
    icone: 'gastos',
    cor: 'text-[var(--cor-gasto)]',
    fundoIcone: 'bg-red-500/10',
  },
  {
    titulo: 'Saldo',
    valor: resumo.value?.saldo ?? 0,
    descricao: 'Resultado financeiro do período',
    icone: 'saldo',
    cor:
      (resumo.value?.saldo ?? 0) >= 0
        ? 'text-[var(--cor-receita)]'
        : 'text-[var(--cor-gasto)]',
    fundoIcone: 'bg-blue-500/10',
  },
])

// =====================================
// MAIOR CATEGORIA
// =====================================

const percentualMaiorCategoria = computed(() => {
  const total = Number(resumo.value?.totalGasto ?? 0)
  const maior = Number(resumo.value?.valorMaiorCategoria ?? 0)

  if (total <= 0) {
    return 0
  }

  return Math.min(100, Math.max(0, (maior / total) * 100))
})

// =====================================
// GRÁFICO
// =====================================

const coresGrafico = [
  '#16a34a',
  '#3b82f6',
  '#f59e0b',
  '#8b5cf6',
  '#ef4444',
  '#06b6d4',
  '#ec4899',
  '#64748b',
  '#84cc16',
  '#f97316',
]

// =====================================
// TEMA DO GRÁFICO
// =====================================

function obterCorLegenda() {
  return getComputedStyle(
    document.documentElement
  ).getPropertyValue('--foreground').trim()
}

function atualizarTemaGrafico() {
  if (!grafico) return

  grafico.options.plugins.legend.labels.color =
    obterCorLegenda()

  grafico.update('none')
}

function observarTema() {
  observadorTema = new MutationObserver(() => {
    atualizarTemaGrafico()
  })

  observadorTema.observe(
    document.documentElement,
    {
      attributes: true,
      attributeFilter: ['class'],
    }
  )
}

function destruirGrafico() {
  if (grafico) {
    grafico.destroy()
    grafico = null
  }
}

async function criarGrafico() {
  destruirGrafico()

  await nextTick()

  if (
    !componenteAtivo ||
    !graficoCanvas.value ||
    gastosPorCategoria.value.length === 0
  ) {
    return
  }

  grafico = new Chart(graficoCanvas.value, {
    type: 'doughnut',

    data: {
      labels: gastosPorCategoria.value.map(
        item => item.categoria
      ),

      datasets: [
        {
          label: 'Gastos',

          data: gastosPorCategoria.value.map(
            item => item.total
          ),

          backgroundColor: gastosPorCategoria.value.map(
            (_, index) =>
              coresGrafico[index % coresGrafico.length]
          ),

          borderWidth: 0,
          hoverOffset: 8,
          spacing: 3,
          borderRadius: 4,
        },
      ],
    },

    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '70%',

      layout: {
        padding: 12,
      },

      plugins: {
        legend: {
          position: 'bottom',

        labels: {
          color: obterCorLegenda(),

          usePointStyle: true,
          pointStyle: 'circle',
          padding: 18,

            font: {
              family: 'Inter',
              size: 12,
            },
          },
        },

        tooltip: {
          padding: 12,

          callbacks: {
            label(context) {
              return `${context.label}: ${formatarMoeda(
                context.raw
              )}`
            },
          },
        },
      },
    },
  })
}

// =====================================
// CARREGAMENTO DOS DADOS
// =====================================

async function carregarDashboard() {
  destruirGrafico()

  carregando.value = true
  erro.value = null

  try {
    const [dadosResumo, dadosCategorias] = await Promise.all([
      buscarResumo(
        mesSelecionado.value,
        anoSelecionado.value
      ),

      buscarGastosPorCategoria(
        mesSelecionado.value,
        anoSelecionado.value
      ),
    ])

    if (!componenteAtivo) {
      return
    }

    resumo.value = dadosResumo
    gastosPorCategoria.value = dadosCategorias

  } catch (error) {
    erro.value =
      error.message || 'Não foi possível carregar os dados.'

  } finally {
    carregando.value = false
  }

  if (componenteAtivo && !erro.value) {
    await criarGrafico()
  }
}

// =====================================
// CICLO DE VIDA
// =====================================

onMounted(() => {
  observarTema()
  carregarDashboard()
})

onBeforeUnmount(() => {
  componenteAtivo = false

  if (observadorTema) {
    observadorTema.disconnect()
    observadorTema = null
  }

  destruirGrafico()
})

</script>

<template>
  <div class="space-y-6">

    <!-- CABEÇALHO E FILTROS -->

    <section
      class="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between"
    >
      <div>
        <h1 class="text-3xl font-bold tracking-tight">
          Visão geral
        </h1>

        <p class="mt-1 text-sm text-muted-foreground">
          Acompanhe suas finanças em um só lugar.
        </p>
      </div>

      <div class="flex flex-wrap items-end gap-3">

        <!-- MÊS -->

        <div class="flex flex-1 flex-col gap-2">
          <label
            for="mes"
            class="text-sm font-medium"
          >
            Mês
          </label>

          <select
            id="mes"
            v-model="mesSelecionado"
            :disabled="carregando"
            class="h-10 min-w-36 rounded-lg border border-input bg-card px-3 text-sm outline-none transition-colors focus:ring-2 focus:ring-ring/30 disabled:opacity-50"
            @change="carregarDashboard"
          >
            <option
              v-for="mes in meses"
              :key="mes.valor"
              :value="mes.valor"
            >
              {{ mes.nome }}
            </option>
          </select>
        </div>

        <!-- ANO -->

        <div class="flex flex-col gap-2">
          <label
            for="ano"
            class="text-sm font-medium"
          >
            Ano
          </label>

          <select
            id="ano"
            v-model="anoSelecionado"
            :disabled="carregando"
            class="h-10 min-w-24 rounded-lg border border-input bg-card px-3 text-sm outline-none transition-colors focus:ring-2 focus:ring-ring/30 disabled:opacity-50"
            @change="carregarDashboard"
          >
            <option
              v-for="ano in anos"
              :key="ano"
              :value="ano"
            >
              {{ ano }}
            </option>
          </select>
        </div>

      </div>
    </section>

    <!-- CARREGAMENTO -->

    <div
      v-if="carregando"
      class="space-y-6"
      role="status"
    >
      <span class="sr-only">
        Carregando dados financeiros...
      </span>

      <div class="grid grid-cols-1 gap-4 md:grid-cols-3">

        <div
          v-for="item in 3"
          :key="item"
          class="animate-pulse space-y-5 rounded-xl border bg-card p-6"
        >
          <div class="h-4 w-24 rounded bg-muted"></div>

          <div class="h-8 w-36 rounded bg-muted"></div>

          <div class="h-3 w-40 max-w-full rounded bg-muted"></div>
        </div>

      </div>

      <div
        class="h-96 animate-pulse rounded-xl border bg-card"
      ></div>
    </div>

    <!-- ERRO -->

    <section
      v-else-if="erro"
      role="alert"
      class="rounded-xl border border-red-500/20 bg-red-500/5 p-6"
    >
      <h2 class="text-base font-semibold text-[var(--cor-gasto)]">
        Não foi possível carregar o Dashboard
      </h2>

      <p class="mt-2 text-sm text-muted-foreground">
        {{ erro }}
      </p>

      <Button
        variant="outline"
        class="mt-4"
        @click="carregarDashboard"
      >
        Tentar novamente
      </Button>
    </section>

    <!-- CONTEÚDO -->

    <template v-else>

      <!-- CARDS FINANCEIROS -->

      <section class="grid grid-cols-1 gap-4 md:grid-cols-3">

        <article
          v-for="card in cardsFinanceiros"
          :key="card.titulo"
          class="min-w-0 rounded-xl border bg-card p-5 text-card-foreground shadow-sm transition-shadow hover:shadow-md"
        >
          <div class="flex items-center justify-between gap-3">

            <h2 class="text-sm font-medium text-muted-foreground">
              {{ card.titulo }}
            </h2>

            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
              :class="card.fundoIcone"
            >

              <!-- ÍCONE RECEITAS -->

              <svg
                v-if="card.icone === 'receitas'"
                class="h-5 w-5 text-[var(--cor-receita)]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="m3 17 6-6 4 4 8-8" />
                <path d="M15 7h6v6" />
              </svg>

              <!-- ÍCONE GASTOS -->

              <svg
                v-else-if="card.icone === 'gastos'"
                class="h-5 w-5 text-[var(--cor-gasto)]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="m3 7 6 6 4-4 8 8" />
                <path d="M15 17h6v-6" />
              </svg>

              <!-- ÍCONE SALDO -->

              <svg
                v-else
                class="h-5 w-5 text-blue-500"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <rect
                  x="3"
                  y="5"
                  width="18"
                  height="14"
                  rx="3"
                />

                <path d="M21 10h-5a2 2 0 0 0 0 4h5" />
              </svg>

            </div>
          </div>

          <p
            class="mt-4 break-words text-2xl font-bold tracking-tight tabular-nums"
            :class="card.cor"
          >
            {{ formatarMoeda(card.valor) }}
          </p>

          <p class="mt-2 text-xs text-muted-foreground">
            {{ card.descricao }}
          </p>

        </article>

      </section>

      <!-- ANÁLISE FINANCEIRA -->

      <section
        class="grid grid-cols-1 gap-6 xl:grid-cols-3"
      >

        <!-- GRÁFICO -->

        <article
          class="min-w-0 rounded-xl border bg-card p-6 shadow-sm xl:col-span-2"
        >
          <h2 class="text-lg font-semibold">
            Gastos por categoria
          </h2>

          <p class="mt-1 text-sm text-muted-foreground">
            Distribuição das despesas do período selecionado.
          </p>

          <div
            v-if="gastosPorCategoria.length > 0"
            class="relative mt-6 h-80 w-full sm:h-96"
          >
            <canvas
              ref="graficoCanvas"
              role="img"
              aria-label="Gráfico de gastos por categoria"
            ></canvas>
          </div>

          <!-- ESTADO VAZIO -->

          <div
            v-else
            class="flex min-h-80 flex-col items-center justify-center gap-3 text-center"
          >
            <div
              class="flex h-16 w-16 items-center justify-center rounded-full bg-muted"
            >
              <svg
                class="h-8 w-8 text-muted-foreground"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                aria-hidden="true"
              >
                <path d="M21 12a9 9 0 1 1-9-9v9Z" />
                <path d="M15 3.5A9 9 0 0 1 20.5 9H15Z" />
              </svg>
            </div>

            <p class="font-medium">
              Nenhum gasto registrado
            </p>

            <p class="max-w-xs text-sm text-muted-foreground">
              Os gastos cadastrados neste período aparecerão
              aqui, organizados por categoria.
            </p>
          </div>

        </article>

        <!-- MAIOR CATEGORIA -->

        <article
          class="rounded-xl border bg-card p-6 shadow-sm"
        >
          <h2 class="text-lg font-semibold">
            Maior categoria
          </h2>

          <p class="mt-1 text-sm text-muted-foreground">
            Categoria com maior gasto no período.
          </p>

          <div
            v-if="resumo?.maiorCategoria"
            class="mt-8"
          >

            <div
              class="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-500/10 text-orange-500"
            >
              <svg
                class="h-6 w-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="m3 17 6-6 4 4 8-8" />
                <path d="M15 7h6v6" />
              </svg>
            </div>

            <p class="mt-5 text-sm font-medium text-muted-foreground">
              {{ resumo.maiorCategoria }}
            </p>

            <p class="mt-2 break-words text-3xl font-bold tracking-tight">
              {{ formatarMoeda(resumo.valorMaiorCategoria) }}
            </p>

            <!-- BARRA DE PROGRESSO -->

            <div class="mt-6">

              <div class="mb-2 flex justify-between gap-2 text-sm">

                <span class="text-muted-foreground">
                  Participação
                </span>

                <span class="font-semibold">
                  {{ percentualMaiorCategoria.toFixed(1) }}%
                </span>

              </div>

              <div
                class="h-2 overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-label="Participação da maior categoria"
                :aria-valuenow="percentualMaiorCategoria"
                :aria-valuemin="0"
                :aria-valuemax="100"
              >
                <div
                  class="h-full rounded-full bg-primary transition-all duration-500"
                  :style="{
                    width: `${percentualMaiorCategoria}%`,
                  }"
                ></div>
              </div>

              <p class="mt-3 text-xs text-muted-foreground">
                Percentual em relação ao total de gastos.
              </p>

            </div>

          </div>

          <div
            v-else
            class="flex min-h-48 flex-col items-center justify-center gap-2 text-center"
          >
            <p class="font-medium">
              Sem informações
            </p>

            <p class="text-sm text-muted-foreground">
              Nenhum gasto registrado neste período.
            </p>
          </div>

        </article>

      </section>

    </template>

  </div>
</template>