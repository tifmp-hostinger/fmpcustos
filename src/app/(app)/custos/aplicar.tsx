"use client";

import { useEffect } from "react";

/**
 * Envia o formulário assim que a escolha muda.
 *
 * Um `<select>` que exige clicar em "Aplicar" depois faz a pessoa trocar a
 * opção, olhar a tela intacta e concluir que o controle não funciona. Com
 * JavaScript, escolher já é aplicar.
 *
 * O `<noscript>` ao lado mantém o botão para quem não tem script: a tela
 * continua inteira, com um clique a mais, em vez de ter um controle morto.
 *
 * ---------------------------------------------------------------------------
 * POR QUE ISTO É UM EFEITO, E NÃO UMA `<script>`
 *
 * Era uma `<script>` devolvida por este componente. Numa carga direta de
 * `/custos` funcionava: a tag chegava no HTML da primeira resposta e o
 * navegador a executava. Mas este é um componente CLIENTE, e o React não
 * executa `<script>` quando renderiza no navegador — ele mesmo avisa isso no
 * console.
 *
 * Então, no caminho mais comum de todos — abrir o painel e clicar em "Custos",
 * que é navegação interna — o ouvinte nunca era registrado, e o seletor
 * "Agrupar" não fazia absolutamente nada. Trocar a opção não mudava a URL, não
 * reagrupava, não dava erro: ficava parado. Reproduzido no navegador, nos dois
 * modos, inclusive no build de produção.
 *
 * O efeito roda na montagem, qualquer que seja o caminho até a tela. Continua
 * sendo UM ouvinte delegado no documento — e não um por controle — porque ele
 * precisa alcançar também os `<select>` que ainda não existiam quando a tela
 * montou.
 *
 * `capture: true` mantido de propósito: o ouvinte precisa ver o evento antes de
 * qualquer manipulador que pare a propagação no caminho de subida.
 */
export function AplicarAoTrocar() {
  useEffect(() => {
    function aoMudar(e: Event) {
      const alvo = e.target;
      if (
        alvo instanceof HTMLSelectElement &&
        alvo.dataset.controle &&
        alvo.form &&
        // `requestSubmit` dispara a validação e o evento de envio, ao contrário
        // de `submit()`. Sem o teste, um navegador antigo quebraria o controle
        // em silêncio — que é exatamente o defeito que este arquivo corrige.
        typeof alvo.form.requestSubmit === "function"
      ) {
        alvo.form.requestSubmit();
      }
    }

    document.addEventListener("change", aoMudar, true);
    return () => document.removeEventListener("change", aoMudar, true);
  }, []);

  return null;
}
