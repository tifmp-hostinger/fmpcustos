import type { ReactNode } from "react";
import { IconeAlerta, IconeBusca, IconeChave } from "@/components/icones";

/**
 * OS ESTADOS QUE NÃO SÃO "DEU CERTO".
 *
 * Uma tela tem cinco estados, não um. A plataforma desenhava bem o quinto — a
 * tela cheia de dado — e deixava os outros quatro por conta do navegador: a
 * falha de banco virava página em branco, o 404 virava a página padrão do Next
 * em inglês, e "nenhum resultado" virava uma tabela com zero linha e nenhuma
 * explicação.
 *
 * Os quatro moram aqui, com a mesma gramática: um ícone discreto, uma frase que
 * diz O QUE ACONTECEU, uma frase que diz O QUE FAZER, e — quando existe — o
 * botão que faz. Nunca um deles sozinho: "Nada encontrado" sem saída é um beco.
 *
 * Nenhum texto é fixo aqui dentro. Quem chama passa as palavras, porque a frase
 * certa depende da tela: "nenhum custo neste filtro" e "nenhum usuário
 * cadastrado" pedem saídas diferentes. O componente garante a forma; a tela
 * garante o sentido.
 */

// ---------------------------------------------------------------------------
// Esqueleto — a espera
// ---------------------------------------------------------------------------

/**
 * O retângulo que respira enquanto o dado não chegou.
 *
 * Pulso de OPACIDADE, nunca de cor: cor que pisca disputa atenção com o
 * vermelho da marca e com as cores de estado, e um esqueleto não está dizendo
 * nada além de "ainda estou buscando".
 *
 * Só na PRIMEIRA carga. Numa troca de filtro a tela já tem conteúdo, e
 * substituir conteúdo real por retângulos cinzas a cada clique é piorar a
 * leitura para parecer rápido.
 *
 * `aria-hidden` porque o esqueleto não é informação: quem usa leitor de tela
 * recebe o aviso de carregamento do contêiner, não doze retângulos.
 */
export function Esqueleto({
  className = "",
  style,
}: {
  className?: string;
  /** Para largura calculada — um esqueleto de larguras variadas parece texto;
      um de larguras iguais parece um padrão de carregamento. */
  style?: React.CSSProperties;
}) {
  return (
    <span
      aria-hidden
      style={style}
      className={`block rounded-fmp-sm bg-[var(--rule)] motion-safe:animate-[pulsar_2s_ease-in-out_infinite] ${className}`}
    />
  );
}

/** Esqueleto no formato de uma linha de tabela, repetido `linhas` vezes. */
export function EsqueletoDeLista({ linhas = 8 }: { linhas?: number }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Carregando"
      className="divide-y divide-[var(--rule)] overflow-hidden rounded-fmp-md border border-[var(--rule)] bg-[var(--surface)]"
    >
      {Array.from({ length: linhas }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-3.5">
          <div className="min-w-0 flex-1 space-y-2">
            {/* Larguras alternadas: uma coluna de retângulos do mesmo tamanho
                parece um padrão de carregamento; variada, parece texto. */}
            <Esqueleto className={`h-3.5 ${i % 3 === 0 ? "w-2/5" : i % 3 === 1 ? "w-1/2" : "w-1/3"}`} />
            <Esqueleto className="h-2.5 w-1/4 opacity-60" />
          </div>
          <Esqueleto className="h-3.5 w-20 shrink-0" />
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// A moldura comum dos três estados de "não há o que mostrar"
// ---------------------------------------------------------------------------

function Moldura({
  icone,
  titulo,
  explicacao,
  acao,
  tom = "neutro",
}: {
  icone: ReactNode;
  titulo: string;
  explicacao: ReactNode;
  acao?: ReactNode;
  tom?: "neutro" | "erro";
}) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-fmp-md border border-dashed px-6 py-12 text-center"
      style={{
        borderColor: tom === "erro" ? "var(--erro-linha)" : "var(--rule-2)",
        background: tom === "erro" ? "var(--erro-suave)" : "var(--surface)",
      }}
    >
      <span
        aria-hidden
        className="mb-3.5"
        style={{ color: tom === "erro" ? "var(--erro-texto)" : "var(--ink-3)" }}
      >
        {icone}
      </span>
      {/* Serifa itálica: é a voz da marca nos momentos humanos, e uma tela sem
          resultado é exatamente um deles. Nunca em botão, campo ou tabela. */}
      <p className="titulo-pagina text-lg sm:text-xl">{titulo}</p>
      <div className="mt-2 max-w-prose text-dado leading-relaxed text-[var(--ink-2)]">
        {explicacao}
      </div>
      {acao && <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">{acao}</div>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Vazio · Erro · Sem permissão
// ---------------------------------------------------------------------------

/**
 * Não há o que mostrar — e isso é normal.
 *
 * Vazio nunca é só "nada aqui". Ou a pessoa ainda não cadastrou nada (e o
 * próximo passo é cadastrar), ou o filtro dela não achou nada (e o próximo
 * passo é afrouxar o filtro). São situações diferentes e pedem saídas
 * diferentes: por isso `explicacao` e `acao` são de quem chama.
 */
export function Vazio({
  titulo,
  explicacao,
  acao,
  icone,
}: {
  titulo: string;
  explicacao: ReactNode;
  acao?: ReactNode;
  icone?: ReactNode;
}) {
  return (
    <Moldura
      icone={icone ?? <IconeBusca className="size-7" />}
      titulo={titulo}
      explicacao={explicacao}
      acao={acao}
    />
  );
}

/**
 * Deu errado — e aqui está o que fazer.
 *
 * Erro sem saída é a página em branco com outro nome. `explicacao` diz a causa
 * provável em português, e `acao` carrega o botão que tenta de novo.
 */
export function Erro({
  titulo,
  explicacao,
  acao,
}: {
  titulo: string;
  explicacao: ReactNode;
  acao?: ReactNode;
}) {
  return (
    <Moldura
      icone={<IconeAlerta className="size-7" />}
      titulo={titulo}
      explicacao={explicacao}
      acao={acao}
      tom="erro"
    />
  );
}

/**
 * Existe, mas não é sua.
 *
 * Separado de `Vazio` de propósito. Um gestor que abre o link de outro setor
 * precisa entender que o acesso é que não alcança — e não que o setor sumiu.
 */
export function SemPermissao({
  titulo,
  explicacao,
  acao,
}: {
  titulo: string;
  explicacao: ReactNode;
  acao?: ReactNode;
}) {
  return (
    <Moldura
      icone={<IconeChave className="size-7" />}
      titulo={titulo}
      explicacao={explicacao}
      acao={acao}
    />
  );
}
