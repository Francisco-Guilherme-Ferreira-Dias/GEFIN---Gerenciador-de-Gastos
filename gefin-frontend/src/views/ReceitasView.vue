
<script setup>
import { onMounted, ref, computed } from 'vue'

import { Button } from '@/components/ui/button'

import {
  buscarReceitas,
  criarReceita,
  atualizarReceita,
  excluirReceita,
} from '../services/receitasService'

// =====================================
// ESTADOS DA TELA
// =====================================

const receitas = ref([])

const carregando = ref(true)
const salvando = ref(false)
const excluindoId = ref(null)
const erro = ref(null)
const erroConsulta = ref(false)

const mostrarFormulario = ref(false)
const receitaEditandoId = ref(null)

// =====================================
// FORMULÁRIO
// =====================================

function criarFormularioVazio() {
  return {
    descricao: '',
    valor: null,
    data: '',
  }
}

const novaReceita = ref(criarFormularioVazio())

// =====================================
// INDICADORES
// =====================================

const totalReceitas = computed(() => {
  return receitas.value.reduce(
    (total, receita) => total + Number(receita.valor),
    0
  )
})

const quantidadeReceitas = computed(() => {
  return receitas.value.length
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

// =====================================
// CONSULTA DAS RECEITAS
// =====================================

async function carregarReceitas() {
  try {
    carregando.value = true
    erro.value = null
    erroConsulta.value = false

    receitas.value = await buscarReceitas()

  } catch (error) {
    erroConsulta.value = true

    erro.value =
      error.message || 'Não foi possível carregar as receitas.'

  } finally {
    carregando.value = false
  }
}

// =====================================
// CADASTRO
// =====================================

function abrirNovaReceita() {
  if (operacaoEmAndamento.value) return

  receitaEditandoId.value = null
  novaReceita.value = criarFormularioVazio()

  erro.value = null
  mostrarFormulario.value = true
}

// =====================================
// EDIÇÃO
// =====================================

function editarReceita(receita) {
  if (operacaoEmAndamento.value) return

  receitaEditandoId.value = receita.id

  novaReceita.value = {
    descricao: receita.descricao,
    valor: receita.valor,
    data: receita.data.substring(0, 10),
  }

  erro.value = null
  mostrarFormulario.value = true
}

// =====================================
// SALVAMENTO
// =====================================

async function salvarReceita() {
  if (operacaoEmAndamento.value) return

  try {
    salvando.value = true
    erro.value = null

    const receita = {
      descricao: novaReceita.value.descricao,
      valor: Number(novaReceita.value.valor),
      data: novaReceita.value.data,
    }

    if (receitaEditandoId.value !== null) {

      await atualizarReceita(
        receitaEditandoId.value,
        receita
      )

    } else {

      await criarReceita(receita)

    }

    limparFormulario()

    await carregarReceitas()

  } catch (error) {
    erro.value =
      error.message || 'Não foi possível salvar a receita.'

  } finally {
    salvando.value = false
  }
}

// =====================================
// LIMPEZA DO FORMULÁRIO
// =====================================

function limparFormulario() {
  novaReceita.value = criarFormularioVazio()

  receitaEditandoId.value = null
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

async function removerReceita(receita) {
  if (operacaoEmAndamento.value) return

  const confirmou = window.confirm(
    `Deseja realmente excluir a receita "${receita.descricao}"?`
  )

  if (!confirmou) return

  try {
    excluindoId.value = receita.id
    erro.value = null

    await excluirReceita(receita.id)

    if (receitaEditandoId.value === receita.id) {
      limparFormulario()
    }

    await carregarReceitas()

  } catch (error) {
    erro.value =
      error.message || 'Não foi possível excluir a receita.'

  } finally {
    excluindoId.value = null
  }
}

// =====================================
// CICLO DE VIDA
// =====================================

onMounted(() => {
  carregarReceitas()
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
          Receitas
        </h1>

        <p class="mt-1 text-sm text-muted-foreground">
          Acompanhe e gerencie suas entradas financeiras.
        </p>
      </div>

      <Button
        class="gap-2"
        :disabled="operacaoEmAndamento"
        @click="abrirNovaReceita"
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

        Nova receita
      </Button>

    </section>

    <!-- INDICADORES -->

    <section
      v-if="!carregando && !erroConsulta"
      class="grid grid-cols-1 gap-4 sm:grid-cols-2"
    >

      <!-- TOTAL DE RECEITAS -->

      <article
        class="rounded-xl border bg-card p-5 shadow-sm"
      >
        <div class="flex items-center justify-between gap-3">

          <h2 class="text-sm font-medium text-muted-foreground">
            Total de receitas cadastradas
          </h2>

          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-green-500/10 text-[var(--cor-receita)]"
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
              <path d="m3 17 6-6 4 4 8-8" />
              <path d="M15 7h6v6" />
            </svg>
          </div>

        </div>

        <p
          class="mt-4 break-words text-2xl font-bold tracking-tight text-[var(--cor-receita)]"
        >
          {{ formatarMoeda(totalReceitas) }}
        </p>

        <p class="mt-2 text-xs text-muted-foreground">
          Soma das receitas retornadas pela API
        </p>

      </article>

      <!-- QUANTIDADE DE REGISTROS -->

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
          {{ quantidadeReceitas }}
        </p>

        <p class="mt-2 text-xs text-muted-foreground">
          Receitas cadastradas
        </p>

      </article>

    </section>

    <!-- MENSAGEM DE ERRO -->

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
              receitaEditandoId !== null
                ? 'Editar receita'
                : 'Nova receita'
            }}
          </h2>

          <p class="mt-1 text-sm text-muted-foreground">
            Preencha as informações da entrada financeira.
          </p>
        </div>

        <Button
          type="button"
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
        @submit.prevent="salvarReceita"
      >

        <fieldset
          :disabled="operacaoEmAndamento"
          class="grid grid-cols-1 gap-5 md:grid-cols-2 disabled:opacity-60"
        >

          <!-- DESCRIÇÃO -->

          <div class="flex flex-col gap-2 md:col-span-2">

            <label
              for="descricao"
              class="text-sm font-medium"
            >
              Descrição
            </label>

            <input
              id="descricao"
              v-model="novaReceita.descricao"
              type="text"
              placeholder="Ex.: Salário mensal"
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
                v-model="novaReceita.valor"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0,00"
                required
                class="h-10 w-full rounded-lg border border-input bg-background pl-10 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring/30"
              />

            </div>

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
              v-model="novaReceita.data"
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
                : receitaEditandoId !== null
                  ? 'Salvar alterações'
                  : 'Salvar receita'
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
        Carregando receitas...
      </span>

      <div class="h-5 w-40 rounded bg-muted"></div>

      <div
        v-for="item in 5"
        :key="item"
        class="h-12 w-full rounded bg-muted"
      ></div>

    </section>

    <!-- ERRO DE CONSULTA -->

    <section
      v-else-if="erroConsulta"
      class="flex min-h-64 flex-col items-center justify-center gap-3 rounded-xl border bg-card p-6 text-center shadow-sm"
    >
      <p class="font-semibold">
        Não foi possível exibir as receitas
      </p>

      <p class="text-sm text-muted-foreground">
        Tente carregar os registros novamente.
      </p>

      <Button
        variant="outline"
        :disabled="operacaoEmAndamento"
        @click="carregarReceitas"
      >
        Tentar novamente
      </Button>
    </section>

    <!-- LISTA DE RECEITAS -->

    <section
      v-else
      class="overflow-hidden rounded-xl border bg-card shadow-sm"
    >

      <!-- CABEÇALHO DA TABELA -->

      <div class="flex flex-wrap items-center justify-between gap-3 p-5">

        <div>
          <h2 class="text-lg font-semibold">
            Receitas cadastradas
          </h2>

          <p class="mt-1 text-sm text-muted-foreground">
            Consulte e gerencie seus registros.
          </p>
        </div>

        <span
          class="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground"
        >
          {{ quantidadeReceitas }}
          {{ quantidadeReceitas === 1 ? 'registro' : 'registros' }}
        </span>

      </div>

      <!-- ESTADO VAZIO -->

      <div
        v-if="receitas.length === 0"
        class="flex min-h-72 flex-col items-center justify-center gap-3 border-t p-6 text-center"
      >

        <div
          class="flex h-16 w-16 items-center justify-center rounded-full bg-green-500/10"
        >
          <svg
            class="h-8 w-8 text-[var(--cor-receita)]"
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
          Nenhuma receita cadastrada
        </p>

        <p class="max-w-sm text-sm text-muted-foreground">
          Cadastre uma receita para começar a acompanhar
          suas entradas financeiras.
        </p>

        <Button
          class="mt-2"
          :disabled="operacaoEmAndamento"
          @click="abrirNovaReceita"
        >
          + Adicionar receita
        </Button>

      </div>

      <!-- TABELA -->

      <div
        v-else
        class="overflow-x-auto"
      >
        <table class="w-full min-w-[550px] text-sm">

          <thead
            class="border-y bg-muted/50 text-muted-foreground"
          >
            <tr>

              <th class="px-5 py-3 text-left font-medium">
                Descrição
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
              v-for="receita in receitas"
              :key="receita.id"
              class="border-b transition-colors last:border-0 hover:bg-muted/40"
            >

              <!-- DESCRIÇÃO -->

              <td class="px-5 py-4 font-medium">
                {{ receita.descricao }}
              </td>

              <!-- DATA -->

              <td
                class="whitespace-nowrap px-5 py-4 text-muted-foreground"
              >
                {{ formatarData(receita.data) }}
              </td>

              <!-- VALOR -->

              <td
                class="whitespace-nowrap px-5 py-4 text-right font-semibold tabular-nums text-[var(--cor-receita)]"
              >
                {{ formatarMoeda(receita.valor) }}
              </td>

              <!-- AÇÕES -->

              <td class="px-5 py-4">

                <div class="flex justify-end gap-2">

                  <!-- EDITAR -->

                  <Button
                    variant="outline"
                    size="icon"
                    title="Editar receita"
                    :aria-label="`Editar ${receita.descricao}`"
                    :disabled="operacaoEmAndamento"
                    @click="editarReceita(receita)"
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
                    title="Excluir receita"
                    :aria-label="`Excluir ${receita.descricao}`"
                    :disabled="operacaoEmAndamento"
                    @click="removerReceita(receita)"
                  >

                    <svg
                      v-if="excluindoId === receita.id"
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
