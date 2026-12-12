"use client";

import { useSyncExternalStore } from "react";

/**
 * CLARO, ESCURO, AUTOMÁTICO.
 *
 * ⚠️ ESTE SELETOR AINDA NÃO ESTÁ MONTADO EM NENHUMA TELA.
 *
 * Ele entra quando todas as telas estiverem conferidas no escuro — oferecer o
 * botão antes disso é convidar a pessoa para um tema onde um gráfico pode estar
 * ilegível. Até lá vale só o automático, que é o que a plataforma já fazia pelo
 * `prefers-color-scheme`.
 *
 * O ESTADO VIVE NO `<html data-theme>`, e não em contexto do React: o CSS
 * precisa saber o tema ANTES da primeira pintura, e contexto só existe depois
 * que o React hidrata. É por isso que o par abaixo existe — um script que roda
 * antes de tudo, e um controle que só escreve.
 */

export type Tema = "auto" | "claro" | "escuro";

const CHAVE = "fmp-tema";

/**
 * O script que impede a piscada.
 *
 * Roda ANTES da primeira pintura, direto no `<head>`, de forma síncrona. Sem
 * ele a página pinta no tema do sistema, o React hidrata, descobre a preferência
 * salva e repinta — e a pessoa que escolheu escuro vê um lampejo branco em toda
 * navegação. Não é detalhe: é a diferença entre um tema e um defeito.
 *
 * Só pode ser `<script>` cru. Um efeito do React roda depois da pintura, que é
 * exatamente tarde demais.
 *
 * Vai renderizado por um COMPONENTE DE SERVIDOR (o layout raiz), e isso é o que
 * faz funcionar: script dentro de componente CLIENTE não é executado quando o
 * React renderiza no navegador. Aqui o script chega no HTML da primeira
 * resposta, e o navegador o executa como executaria qualquer outro.
 *
 * O `try` existe porque `localStorage` lança em janela anônima com cookies
 * bloqueados; falhar ali deixaria a página inteira sem pintar.
 */
export function ScriptDeTema() {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: `(function(){try{var t=localStorage.getItem(${JSON.stringify(CHAVE)});var d=document.documentElement;if(t==="claro"){d.setAttribute("data-theme","light");d.style.colorScheme="light"}else if(t==="escuro"){d.setAttribute("data-theme","dark");d.style.colorScheme="dark"}else{d.style.colorScheme="light dark"}}catch(e){}})()`,
      }}
    />
  );
}

/**
 * O tema escolhido é estado DE FORA do React — mora no `localStorage` e no
 * atributo do `<html>`, onde o script do `<head>` o escreveu antes da primeira
 * pintura.
 *
 * Por isso `useSyncExternalStore`, e não `useState` com `useEffect`: ler no
 * efeito e chamar `setState` provoca uma segunda renderização depois da pintura
 * (e o lint reclama com razão). Aqui o React pergunta o valor na hora certa, e
 * `getServerSnapshot` responde "auto" no servidor, onde `localStorage` não
 * existe.
 *
 * O evento próprio existe porque `storage` só avisa OUTRAS abas: sem ele, o
 * seletor desta aba não se atualizaria ao ser clicado.
 */
const EVENTO = "fmp-tema-mudou";

function assinar(aoMudar: () => void) {
  window.addEventListener("storage", aoMudar);
  window.addEventListener(EVENTO, aoMudar);
  return () => {
    window.removeEventListener("storage", aoMudar);
    window.removeEventListener(EVENTO, aoMudar);
  };
}

function lerTema(): Tema {
  try {
    const salvo = localStorage.getItem(CHAVE);
    if (salvo === "claro" || salvo === "escuro" || salvo === "auto") return salvo;
  } catch {
    /* sem armazenamento: fica em automático */
  }
  return "auto";
}

const lerNoServidor = (): Tema => "auto";

function aplicar(tema: Tema) {
  const d = document.documentElement;
  if (tema === "claro") {
    d.setAttribute("data-theme", "light");
    d.style.colorScheme = "light";
  } else if (tema === "escuro") {
    d.setAttribute("data-theme", "dark");
    d.style.colorScheme = "dark";
  } else {
    d.removeAttribute("data-theme");
    d.style.colorScheme = "light dark";
  }
  try {
    localStorage.setItem(CHAVE, tema);
  } catch {
    // Janela anônima com armazenamento bloqueado: o tema vale para esta aba e
    // não sobrevive ao recarregamento. Melhor que não deixar escolher.
  }
  window.dispatchEvent(new Event(EVENTO));
}

const OPCOES: { valor: Tema; rotulo: string }[] = [
  { valor: "claro", rotulo: "Claro" },
  { valor: "auto", rotulo: "Automático" },
  { valor: "escuro", rotulo: "Escuro" },
];

/**
 * Três opções, não duas.
 *
 * Um interruptor de dois estados obriga quem não quer escolher a escolher.
 * "Automático" é o padrão e segue o sistema operacional — que é onde a pessoa
 * já decidiu isso uma vez, para todos os aplicativos.
 *
 * É um `radiogroup` de verdade, e não três botões: o leitor de tela anuncia
 * "um de três", e as setas do teclado andam entre as opções sozinhas.
 */
export function SeletorDeTema() {
  const tema = useSyncExternalStore(assinar, lerTema, lerNoServidor);

  return (
    <div
      role="radiogroup"
      aria-label="Tema da interface"
      className="inline-flex items-center gap-0.5 rounded-full border border-[var(--rule)] bg-[var(--surface)] p-0.5"
    >
      {OPCOES.map((o) => {
        const ativo = tema === o.valor;
        return (
          <button
            key={o.valor}
            type="button"
            role="radio"
            aria-checked={ativo}
            onClick={() => aplicar(o.valor)}
            className={`rounded-full px-3 py-1.5 text-meta font-semibold transition-colors duration-200 ease-fmp ${
              ativo
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--ink-2)] hover:text-[var(--ink)]"
            }`}
          >
            {o.rotulo}
          </button>
        );
      })}
    </div>
  );
}
