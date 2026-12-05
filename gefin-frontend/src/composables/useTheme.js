
import { ref, onMounted, onUnmounted, watch } from 'vue'

// Chave utilizada no localStorage
const CHAVE_TEMA = 'gefin-theme'

// Temas disponíveis
const temasDisponiveis = [
  'light',
  'dark',
  'system',
]

// Recupera a preferência salva
function recuperarTema() {
  const temaSalvo = localStorage.getItem(CHAVE_TEMA)

  if (temasDisponiveis.includes(temaSalvo)) {
    return temaSalvo
  }

  return 'system'
}

// Estado compartilhado do tema
const tema = ref(recuperarTema())

const temaEscuro = ref(false)

export function useTheme() {

  const preferenciaSistema = window.matchMedia(
    '(prefers-color-scheme: dark)'
  )

  // Aplica o tema ao documento
  function aplicarTema() {

    const escuro =
      tema.value === 'dark' ||
      (
        tema.value === 'system' &&
        preferenciaSistema.matches
      )

    temaEscuro.value = escuro

    document.documentElement.classList.toggle(
      'dark',
      escuro
    )
  }

  // Altera o tema selecionado
  function alterarTema(novoTema) {

    if (!temasDisponiveis.includes(novoTema)) {
      return
    }

    tema.value = novoTema
  }

  // Alterna diretamente entre claro e escuro
  function alternarTema() {

    alterarTema(
      temaEscuro.value ? 'light' : 'dark'
    )
  }

  // Observa alterações na preferência
  watch(
    tema,
    (novoTema) => {

      localStorage.setItem(
        CHAVE_TEMA,
        novoTema
      )

      aplicarTema()
    }
  )

  // Observa mudanças no tema do sistema
  function atualizarTemaSistema() {

    if (tema.value === 'system') {
      aplicarTema()
    }
  }

  onMounted(() => {

    aplicarTema()

    preferenciaSistema.addEventListener(
      'change',
      atualizarTemaSistema
    )
  })

  onUnmounted(() => {

    preferenciaSistema.removeEventListener(
      'change',
      atualizarTemaSistema
    )
  })

  return {
    tema,
    temaEscuro,
    alterarTema,
    alternarTema,
  }
}
