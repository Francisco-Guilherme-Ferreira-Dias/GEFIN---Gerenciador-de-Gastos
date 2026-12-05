
<script setup>
import { onMounted, ref, computed } from 'vue'

import { Button } from '@/components/ui/button'

import {
  buscarGastos,
  criarGasto,
  excluirGasto,
  atualizarGasto,
} from '../services/gastosService'

// =====================================
// CATEGORIAS
// =====================================

const categorias = [
  {
    valor: 0,
    nome: 'Moradia',
    cor: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
  },
  {
    valor: 1,
    nome: 'Alimentação',
    cor: 'bg-green-500/10 text-green-700 dark:text-green-400',
  },
  {
    valor: 2,
    nome: 'Transporte',
    cor: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
  },
  {
    valor: 3,
    nome: 'Outros',
    cor: 'bg-muted text-muted-foreground',
  },
]

// =====================================
// ESTADOS DA TELA
// =====================================

const gastos = ref([])

const carregando = ref(true)
const salvando = ref(false)
const excluindoId = ref(null)
const erro = ref(null)

const mostrarFormulario = ref(false)
const gastoEditandoId = ref(null)

// =====================================
// FORMULÁRIO
// =====================================

function criarFormularioVazio() {
  return {
    descricao: '',
    valor: null,
    categoria: 0,
    data: '',
  }
}

const novoGasto = ref(criarFormularioVazio())

// =====================================
// INDICADORES
// =====================================

const totalGastos = computed(() => {
  return gastos.value.reduce(
    (total, gasto) => total + Number(gasto.valor),
    0
  )
})

const quantidadeGastos = computed(() => {
  return gastos.value.length
})

const operacaoEmAndamento = computed(() => {
  return salvando.value || excluindoId.value !== null
})

// =====================================
// FORMATAÇÃO
// =====================================

function formatarMoeda(valor) {
  return Number(valor ?? 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })
}

function formatarData(data) {
  return new Date(data).toLocaleDateString('pt-BR', {
    timeZone: 'UTC',
  })
}

function normalizarCategoria(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
}

function obterCategoria(valor) {
  return categorias.find(
    categoria =>
      String(categoria.valor) === String(valor) ||
      normalizarCategoria(categoria.nome) ===
        normalizarCategoria(valor)
  )
}

function obterNomeCategoria(valor) {
  return obterCategoria(valor)?.nome ??
    String(valor ?? 'Não informada')
}

function obterCorCategoria(valor) {
  return obterCategoria(valor)?.cor ??
    'bg-muted text-muted-foreground'
}

// =====================================
// CONSULTA DOS GASTOS
// =====================================

async function carregarGastos() {
  try {
    carregando.value = true
    erro.value = null

    gastos.value = await buscarGastos()

  } catch (error) {
    erro.value =
      error.message || 'Não foi possível carregar os gastos.'

  } finally {
    carregando.value = false
  }
}

// =====================================
// CADASTRO
// =====================================

function abrirNovoGasto() {
  if (operacaoEmAndamento.value) return

  gastoEditandoId.value = null
  novoGasto.value = criarFormularioVazio()

  erro.value = null
  mostrarFormulario.value = true
}

// =====================================
// EDIÇÃO
// =====================================

function editarGasto(gasto) {
  if (operacaoEmAndamento.value) return

  gastoEditandoId.value = gasto.id

  novoGasto.value = {
    descricao: gasto.descricao,
    valor: gasto.valor,
    categoria: obterCategoria(gasto.categoria)?.valor ?? '',
    data: gasto.data.substring(0, 10),
  }

  erro.value = null
  mostrarFormulario.value = true
}

// =====================================
// SALVAMENTO
// =====================================

async function salvarGasto() {
  if (operacaoEmAndamento.value) return

  try {
    salvando.value = true
    erro.value = null

    const gasto = {
      descricao: novoGasto.value.descricao,
      valor: Number(novoGasto.value.valor),
      categoria: Number(novoGasto.value.categoria),
      data: novoGasto.value.data,
    }

    if (gastoEditandoId.value !== null) {
      await atualizarGasto(
        gastoEditandoId.value,
        gasto
      )
    } else {
      await criarGasto(gasto)
    }

    limparFormulario()

    await carregarGastos()

  } catch (error) {
    erro.value =
      error.message || 'Não foi possível salvar o gasto.'

  } finally {
    salvando.value = false
  }
}

// =====================================
// LIMPEZA DO FORMULÁRIO
// =====================================

function limparFormulario() {
  novoGasto.value = criarFormularioVazio()

  gastoEditandoId.value = null
  mostrarFormulario.value = false
}

function cancelarCadastro() {
  if (salvando.value) return

  limparFormulario()
  erro.value = null
}

// =====================================
// EXCLUSÃO
// =====================================

async function removerGasto(gasto) {
  if (operacaoEmAndamento.value) return

  const confirmou = window.confirm(
    `Deseja realmente excluir o gasto "${gasto.descricao}"?`
  )

  if (!confirmou) return

  try {
    excluindoId.value = gasto.id
    erro.value = null

    await excluirGasto(gasto.id)

    if (gastoEditandoId.value === gasto.id) {
      limparFormulario()
    }

    await carregarGastos()

  } catch (error) {
    erro.value =
      error.message || 'Não foi possível excluir o gasto.'

  } finally {
    excluindoId.value = null
  }
}

// =====================================
// CICLO DE VIDA
// =====================================

onMounted(() => {
  carregarGastos()
})
</script>

<template>
  <div class="space-y-6">

    <!-- CABEÇALHO -->

    <section
      class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <h1 class="text-3xl font-bold tracking-tight">
          Gastos
        </h1>

        <p class="mt-1 text-sm text-muted-foreground">
          Acompanhe e gerencie suas despesas.
        </p>
      </div>

      <Button
        class="gap-2"
        :disabled="operacaoEmAndamento"
        @click="abrirNovoGasto"
      >
        <svg
          class="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>

        Novo gasto
      </Button>
    </section>

    <!-- INDICADORES -->

    <section
      v-if="!carregando"
      class="grid grid-cols-1 gap-4 sm:grid-cols-2"
    >

      <!-- TOTAL DE GASTOS -->

      <article
        class="rounded-xl border bg-card p-5 shadow-sm"
      >
        <div class="flex items-center justify-between gap-3">

          <h2 class="text-sm font-medium text-muted-foreground">
            Total de gastos cadastrados
          </h2>

          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-500/10 text-[var(--cor-gasto)]"
          >
            <svg
              class="h-5 w-5"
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
          </div>

        </div>

        <p class="mt-4 break-words text-2xl font-bold tracking-tight text-[var(--cor-gasto)]">
          {{ formatarMoeda(totalGastos) }}
        </p>

        <p class="mt-2 text-xs text-muted-foreground">
          Soma dos gastos retornados pela API
        </p>

      </article>

      <!-- QUANTIDADE -->

      <article
        class="rounded-xl border bg-card p-5 shadow-sm"
      >
        <div class="flex items-center justify-between gap-3">

          <h2 class="text-sm font-medium text-muted-foreground">
            Quantidade de registros
          </h2>

          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-500"
          >
            <svg
              class="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <rect x="5" y="3" width="14" height="18" rx="2" />
              <path d="M9 8h6M9 12h6M9 16h4" />
            </svg>
          </div>

        </div>

        <p class="mt-4 text-2xl font-bold tracking-tight">
          {{ quantidadeGastos }}
        </p>

        <p class="mt-2 text-xs text-muted-foreground">
          Despesas cadastradas
        </p>

      </article>

    </section>

    <!-- ERRO -->

    <section
      v-if="erro"
      role="alert"
      class="rounded-xl border border-red-500/20 bg-red-500/5 p-4"
    >
      <p class="text-sm font-semibold text-[var(--cor-gasto)]">
        Ocorreu um problema
      </p>

      <p class="mt-1 text-sm text-muted-foreground">
        {{ erro }}
      </p>
    </section>

    <!-- FORMULÁRIO -->

    <section
      v-if="mostrarFormulario"
      class="rounded-xl border bg-card p-6 shadow-sm"
    >
      <div class="flex items-start justify-between gap-4">

        <div>
          <h2 class="text-lg font-semibold">
            {{
              gastoEditandoId !== null
                ? 'Editar gasto'
                : 'Novo gasto'
            }}
          </h2>

          <p class="mt-1 text-sm text-muted-foreground">
            Preencha as informações da despesa.
          </p>
        </div>

        <Button
          variant="ghost"
          size="icon"
          aria-label="Fechar formulário"
          :disabled="salvando"
          @click="cancelarCadastro"
        >
          <svg
            class="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </Button>

      </div>

      <form
        class="mt-6"
        @submit.prevent="salvarGasto"
      >

        <fieldset
          :disabled="operacaoEmAndamento"
          class="grid grid-cols-1 gap-5 md:grid-cols-2 disabled:opacity-60"
        >

          <!-- DESCRIÇÃO -->

          <div class="flex flex-col gap-2">

            <label
              for="descricao"
              class="text-sm font-medium"
            >
              Descrição
            </label>

            <input
              id="descricao"
              v-model="novoGasto.descricao"
              type="text"
              placeholder="Ex.: Conta de energia"
              required
              class="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/30"
            />

          </div>

          <!-- VALOR -->

          <div class="flex flex-col gap-2">

            <label
              for="valor"
              class="text-sm font-medium"
            >
              Valor
            </label>

            <div class="relative">

              <span
                class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground"
              >
                R$
              </span>

              <input
                id="valor"
                v-model="novoGasto.valor"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0,00"
                required
                class="h-10 w-full rounded-lg border border-input bg-background pl-10 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring/30"
              />

            </div>

          </div>

          <!-- CATEGORIA -->

          <div class="flex flex-col gap-2">

            <label
              for="categoria"
              class="text-sm font-medium"
            >
              Categoria
            </label>

            <select
              id="categoria"
              v-model="novoGasto.categoria"
              required
              class="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring/30"
            >
              <option value="" disabled>
                Selecione uma categoria
              </option>

              <option
                v-for="categoria in categorias"
                :key="categoria.valor"
                :value="categoria.valor"
              >
                {{ categoria.nome }}
              </option>
            </select>

          </div>

          <!-- DATA -->

          <div class="flex flex-col gap-2">

            <label
              for="data"
              class="text-sm font-medium"
            >
              Data
            </label>

            <input
              id="data"
              v-model="novoGasto.data"
              type="date"
              required
              class="h-10 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring/30"
            />

          </div>

        </fieldset>

        <!-- BOTÕES DO FORMULÁRIO -->

        <div
          class="mt-6 flex flex-wrap justify-end gap-3 border-t pt-5"
        >
          <Button
            type="button"
            variant="outline"
            :disabled="salvando"
            @click="cancelarCadastro"
          >
            Cancelar
          </Button>

          <Button
            type="submit"
            :disabled="operacaoEmAndamento"
          >
            {{
              salvando
                ? 'Salvando...'
                : gastoEditandoId !== null
                  ? 'Salvar alterações'
                  : 'Salvar gasto'
            }}
          </Button>

        </div>

      </form>

    </section>

    <!-- CARREGAMENTO -->

    <section
      v-if="carregando"
      role="status"
      class="animate-pulse space-y-4 rounded-xl border bg-card p-6"
    >
      <span class="sr-only">
        Carregando gastos...
      </span>

      <div class="h-5 w-40 rounded bg-muted"></div>

      <div
        v-for="item in 5"
        :key="item"
        class="h-12 w-full rounded bg-muted"
      ></div>

    </section>

    <!-- LISTA DE GASTOS -->

    <section
      v-else
      class="overflow-hidden rounded-xl border bg-card shadow-sm"
    >

      <!-- CABEÇALHO DA TABELA -->

      <div class="flex flex-wrap items-center justify-between gap-3 p-5">

        <div>
          <h2 class="text-lg font-semibold">
            Gastos cadastrados
          </h2>

          <p class="mt-1 text-sm text-muted-foreground">
            Consulte e gerencie seus registros.
          </p>
        </div>

        <span
          class="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground"
        >
          {{ quantidadeGastos }}
          {{ quantidadeGastos === 1 ? 'registro' : 'registros' }}
        </span>

      </div>

      <!-- ESTADO VAZIO -->

      <div
        v-if="gastos.length === 0"
        class="flex min-h-72 flex-col items-center justify-center gap-3 border-t p-6 text-center"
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
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="5" width="18" height="14" rx="3" />
            <path d="M21 10h-5a2 2 0 0 0 0 4h5" />
          </svg>
        </div>

        <p class="font-semibold">
          {{
            erro
              ? 'Não foi possível exibir os gastos'
              : 'Nenhum gasto cadastrado'
          }}
        </p>

        <p class="max-w-sm text-sm text-muted-foreground">
          {{
            erro
              ? 'Tente carregar os registros novamente.'
              : 'Cadastre uma despesa para começar a acompanhar seus gastos.'
          }}
        </p>

        <Button
          v-if="erro"
          variant="outline"
          class="mt-2"
          @click="carregarGastos"
        >
          Tentar novamente
        </Button>

        <Button
          v-else
          class="mt-2"
          :disabled="operacaoEmAndamento"
          @click="abrirNovoGasto"
        >
          + Adicionar gasto
        </Button>

      </div>

      <!-- TABELA -->

      <div
        v-else
        class="overflow-x-auto"
      >
        <table class="w-full min-w-[650px] text-sm">

          <thead
            class="border-y bg-muted/50 text-muted-foreground"
          >
            <tr>
              <th class="px-5 py-3 text-left font-medium">
                Descrição
              </th>

              <th class="px-5 py-3 text-left font-medium">
                Categoria
              </th>

              <th class="px-5 py-3 text-left font-medium">
                Data
              </th>

              <th class="px-5 py-3 text-right font-medium">
                Valor
              </th>

              <th class="px-5 py-3 text-right font-medium">
                Ações
              </th>
            </tr>
          </thead>

          <tbody>

            <tr
              v-for="gasto in gastos"
              :key="gasto.id"
              class="border-b transition-colors last:border-0 hover:bg-muted/40"
            >

              <!-- DESCRIÇÃO -->

              <td class="px-5 py-4 font-medium">
                {{ gasto.descricao }}
              </td>

              <!-- CATEGORIA -->

              <td class="px-5 py-4">
                <span
                  class="inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium"
                  :class="obterCorCategoria(gasto.categoria)"
                >
                  {{ obterNomeCategoria(gasto.categoria) }}
                </span>
              </td>

              <!-- DATA -->

              <td class="whitespace-nowrap px-5 py-4 text-muted-foreground">
                {{ formatarData(gasto.data) }}
              </td>

              <!-- VALOR -->

              <td class="whitespace-nowrap px-5 py-4 text-right font-semibold tabular-nums text-[var(--cor-gasto)]">
                {{ formatarMoeda(gasto.valor) }}
              </td>

              <!-- AÇÕES -->

              <td class="px-5 py-4">

                <div class="flex justify-end gap-2">

                  <!-- EDITAR -->

                  <Button
                    variant="outline"
                    size="icon"
                    title="Editar gasto"
                    :aria-label="`Editar ${gasto.descricao}`"
                    :disabled="operacaoEmAndamento"
                    @click="editarGasto(gasto)"
                  >
                    <svg
                      class="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m16 3 5 5" />
                      <path d="M4 20l4-1L21 6a2.8 2.8 0 0 0-4-4L4 15Z" />
                    </svg>
                  </Button>

                  <!-- EXCLUIR -->

                  <Button
                    variant="ghost"
                    size="icon"
                    class="text-[var(--cor-gasto)] hover:bg-red-500/10 hover:text-[var(--cor-gasto)]"
                    title="Excluir gasto"
                    :aria-label="`Excluir ${gasto.descricao}`"
                    :disabled="operacaoEmAndamento"
                    @click="removerGasto(gasto)"
                  >
                    <svg
                      v-if="excluindoId === gasto.id"
                      class="h-4 w-4 animate-spin"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      aria-hidden="true"
                    >
                      <path d="M21 12a9 9 0 1 1-9-9" />
                    </svg>

                    <svg
                      v-else
                      class="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M3 6h18" />
                      <path d="M8 6V3h8v3" />
                      <path d="m5 6 1 15h12l1-15" />
                      <path d="M10 10v7M14 10v7" />
                    </svg>
                  </Button>

                </div>

              </td>

            </tr>

          </tbody>

        </table>

      </div>

    </section>

  </div>
</template>
