import { useEffect, useState } from "react";
import Vitrine3D from "./Vitrine3D.jsx";

/* ============================================================
   index.html — colar dentro do <head>:
   <title>Entalhe Nobre — Móveis sob medida em madeira maciça</title>
   <meta name="description" content="Ateliê de móveis sob medida e entalhados à mão em Parnaíba, Piauí. Mesas, cadeiras e estantes em madeira maciça." />
   <meta property="og:title" content="Entalhe Nobre — Móveis sob medida" />
   <meta property="og:description" content="Peças em madeira maciça, do desenho à entrega." />
   <meta property="og:type" content="website" />
   <meta property="og:image" content="/og-entalhe-nobre.jpg" />
   <link rel="icon" type="image/png" href="/favicon.png" />
   Valores "a partir de" abaixo: referências ilustrativas de
   conceito — ajustar para a tabela real antes de publicar
   para cliente de verdade.
   ============================================================ */

/* ============================================================
   CONFIGURAÇÃO
   whatsapp: DDI + DDD + número, só dígitos.
   unsplashKey: OPCIONAL. Sem chave, o site usa as fotos fixas
   de reserva (FALLBACKS abaixo) e funciona igual. Com a chave
   no .env.local (VITE_UNSPLASH_KEY=...), as fotos passam a vir
   da API do Unsplash. Reinicie o `npm run dev` após criar o
   .env.local, senão o Vite não lê a variável.
   ============================================================ */
const CONFIG = {
  whatsapp: "5586998810050",
  email: "",
  instagram: "",
  cidade: "Parnaíba, Piauí",
  bairro: "",
  atendimento:
    "Parnaíba e região metropolitana; entregas para outras localidades avaliadas conforme distância e dimensões da peça.",
  horarios: "Segunda a sexta, das 8h às 18h. Sábado, das 8h às 12h.",
  unsplashKey: import.meta.env.VITE_UNSPLASH_KEY || "",
};

// uma busca por seção: [termo, orientação]
const BUSCAS = {
  sobre: ["woodworking workshop workbench lumber", "portrait"],
  mesas: ["wooden dining table interior", "portrait"],
  cadeiras: ["wooden shell chair furniture", "portrait"],
  estantes: ["built in wooden bookshelf", "portrait"],
};

/* Fotos de reserva (Unsplash, endereços diretos estáveis).
   Entram de imediato, sem chave e sem esperar a API. Se a API
   responder, ela substitui; se qualquer foto falhar, o espaço
   mostra gradiente com rótulo — nunca um bloco morto. */
const img = (id, w = 1600) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;
/* Cada foto abaixo foi vista e conferida: o assunto bate com a seção.
   (A foto antiga do hero era uma parafusadeira vermelha — removida.) */
const FALLBACKS = {
  sobre: {
    src: img("photo-1597960194599-22929afc25b1", 1200),
    alt: "Ateliê de marcenaria com bancadas, tábuas e ferramentas",
  },
  mesas: {
    src: img("photo-1543419519-d9a300e6b2f9", 1200),
    alt: "Mesa de jantar de madeira maciça junto às janelas",
  },
  cadeiras: {
    src: img("photo-1519947486511-46149fa0a254", 1200),
    alt: "Cadeira de estrutura de madeira e assento claro",
  },
  estantes: {
    src: img("photo-1594620302200-9a762244a156", 1200),
    alt: "Estantes de madeira sob medida ocupando a parede",
  },
};

/* Hero: 8 painéis verticais, UMA FOTO DIFERENTE em cada um
   (nada de foto única fatiada por máscara). Todas vistas e
   conferidas uma a uma; nenhuma ferramenta elétrica. */
const PAINEIS_HERO = [
  {
    src: img("photo-1659930087003-2d64e33181f7", 800),
    alt: "Mãos marcando a madeira sobre a bancada, entre cavacos",
  },
  {
    src: img("photo-1426927308491-6380b6a9936f", 800),
    alt: "Parede de ferramentas manuais: plainas, formões e serras de mão",
  },
  {
    src: img("photo-1495195129352-aeb325a55b65", 800),
    alt: "Detalhe do veio natural da madeira clara",
  },
  {
    src: img("photo-1519947486511-46149fa0a254", 800),
    alt: "Cadeira de estrutura de madeira e assento claro",
  },
  {
    src: img("photo-1543419519-d9a300e6b2f9", 800),
    alt: "Mesa de jantar de madeira maciça junto às janelas",
  },
  {
    src: img("photo-1597960194599-22929afc25b1", 800),
    alt: "Ateliê de marcenaria com bancadas e luz de janela",
  },
  {
    src: img("photo-1594620302200-9a762244a156", 800),
    alt: "Estantes de madeira sob medida ocupando a parede",
  },
  {
    src: img("photo-1616486338812-3dadae4b4ace", 800),
    alt: "Sala pronta, com mobiliário de madeira instalado",
  },
];

function PainelHero({ foto, className = "" }) {
  const [erro, setErro] = useState(false);
  return (
    <figure
      className={`group relative min-w-0 flex-1 overflow-hidden bg-gradient-to-br from-nogueira via-cerne to-musgo transition-all duration-500 ease-out hover:flex-[2.4] motion-reduce:transition-none ${className}`}
    >
      {!erro && (
        <img
          src={foto.src}
          alt={foto.alt}
          loading="eager"
          onError={() => setErro(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
    </figure>
  );
}

function useFotos() {
  const [fotos, setFotos] = useState(FALLBACKS);
  useEffect(() => {
    if (!CONFIG.unsplashKey) return;
    const CACHE = "entalhe-fotos-v4";
    try {
      const salvo = sessionStorage.getItem(CACHE);
      if (salvo) return setFotos({ ...FALLBACKS, ...JSON.parse(salvo) });
    } catch {
      /* sem cache */
    }
    Promise.all(
      Object.entries(BUSCAS).map(async ([secao, [busca, formato]]) => {
        try {
          const r = await fetch(
            `https://api.unsplash.com/search/photos?query=${encodeURIComponent(busca)}&orientation=${formato}&per_page=1&content_filter=high`,
            { headers: { Authorization: `Client-ID ${CONFIG.unsplashKey}` } },
          );
          const f = r.ok && (await r.json()).results?.[0];
          return f
            ? [
                secao,
                {
                  src: f.urls.regular,
                  alt: f.alt_description || "Trabalho em madeira",
                  autor: f.user.name,
                  url: f.user.links.html,
                },
              ]
            : null;
        } catch {
          return null;
        }
      }),
    ).then((lista) => {
      const achadas = Object.fromEntries(lista.filter(Boolean));
      if (!Object.keys(achadas).length) return;
      setFotos({ ...FALLBACKS, ...achadas });
      try {
        sessionStorage.setItem(CACHE, JSON.stringify(achadas));
      } catch {
        /* sem cache */
      }
    });
  }, []);
  return fotos;
}

const UTM = "?utm_source=entalhe_nobre&utm_medium=referral";

/* Foto com três estados: carregando (gradiente pulsando),
   carregada (foto com fade) e erro (gradiente com rótulo). */
function Foto({ foto, rotulo = "Entalhe Nobre", className = "" }) {
  const [estado, setEstado] = useState("carregando");
  useEffect(() => setEstado("carregando"), [foto?.src]);
  const ok = estado === "ok";
  return (
    <figure
      className={`group overflow-hidden bg-gradient-to-br from-nogueira via-cerne to-musgo ${
        className.includes("absolute") ? "" : "relative"
      } ${className}`}
    >
      {estado !== "erro" && foto?.src && (
        <img
          src={foto.src}
          alt={foto.alt}
          loading="lazy"
          onLoad={() => setEstado("ok")}
          onError={() => setEstado("erro")}
          className={`absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105 ${
            ok ? "opacity-100" : "opacity-0"
          }`}
        />
      )}
      {!ok && (
        <figcaption
          aria-hidden
          className={`absolute inset-0 flex items-end p-6 font-titulo text-2xl text-linho/80 ${
            estado === "carregando" ? "animate-pulse" : ""
          }`}
        >
          {rotulo}
        </figcaption>
      )}
      {ok && foto.autor && (
        <figcaption className="absolute bottom-3 right-3 z-10 bg-black/50 px-3 py-1 text-[11px] text-white">
          <a href={foto.url + UTM} target="_blank" rel="noreferrer">
            {foto.autor}
          </a>{" "}
          /{" "}
          <a
            href={"https://unsplash.com/" + UTM}
            target="_blank"
            rel="noreferrer"
          >
            Unsplash
          </a>
        </figcaption>
      )}
    </figure>
  );
}

function Zap({
  msg,
  children,
  className = "bg-latao text-cerne hover:bg-linho",
}) {
  return (
    <a
      href={`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg)}`}
      target="_blank"
      rel="noreferrer"
      className={`inline-flex items-center justify-center px-7 py-3 font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-latao ${className}`}
    >
      {children}
    </a>
  );
}

const links = [
  ["sobre", "O ateliê"],
  ["pecas", "Peças"],
  ["vitrine", "Monte sua peça"],
  ["galeria", "Galeria"],
  ["processo", "Processo"],
  ["depoimentos", "Depoimentos"],
  ["faq", "Dúvidas"],
  ["encomenda", "Encomendar"],
];
const pecas = [
  [
    "mesas",
    "Mesas",
    "Jantar, trabalho e apoio, em madeira maciça. Prazo de 30 a 45 dias.",
    "a partir de R$ 2.400",
  ],
  [
    "cadeiras",
    "Cadeiras",
    "Cadeiras e bancos firmes, com encaixes tradicionais. Prazo de 25 a 40 dias.",
    "a partir de R$ 650",
  ],
  [
    "estantes",
    "Estantes",
    "Estantes e armários sob medida para o ambiente. Prazo de 40 a 60 dias.",
    "a partir de R$ 3.800",
  ],
];
/* Galeria: fotos conferidas uma a uma (Unsplash, endereços diretos). */
const galeria = [
  {
    nome: "Mesa redonda de jantar",
    madeira: "Jatobá",
    prazo: "35 dias",
    foto: {
      src: img("photo-1577140917170-285929fb55b7", 900),
      alt: "Mesa redonda de madeira com cadeiras em sala de jantar",
    },
  },
  {
    nome: "Cadeira clássica entalhada",
    madeira: "Peroba",
    prazo: "25 dias",
    foto: {
      src: img("photo-1506439773649-6e0eb8cfb237", 900),
      alt: "Cadeira de madeira maciça com encosto trabalhado",
    },
  },
  {
    nome: "Armário suspenso",
    madeira: "Cumaru",
    prazo: "40 dias",
    foto: {
      src: img("photo-1595428774223-ef52624120d2", 900),
      alt: "Armário suspenso de madeira clara com nichos",
    },
  },
  {
    nome: "Mesa lateral de leitura",
    madeira: "Nogueira",
    prazo: "20 dias",
    foto: {
      src: img("photo-1611486212557-88be5ff6f941", 900),
      alt: "Mesa lateral de madeira com prateleira para livros",
    },
  },
  {
    nome: "Banco alto de bancada",
    madeira: "Peroba",
    prazo: "18 dias",
    foto: {
      src: img("photo-1503602642458-232111445657", 900),
      alt: "Banco alto de madeira clara",
    },
  },
  {
    nome: "Estante de sala sob medida",
    madeira: "Nogueira",
    prazo: "55 dias",
    foto: {
      src: img("photo-1598928506311-c55ded91a20c", 900),
      alt: "Sala com estantes de madeira embutidas nas paredes",
    },
  },
];
const depoimentos = [
  {
    texto:
      "A mesa chegou no prazo combinado e o acabamento superou a foto do projeto. O veio da madeira virou o centro da sala.",
    nome: "Mariana C.",
    local: "Centro, Parnaíba",
  },
  {
    texto:
      "A estante aproveitou um canto que parecia perdido. Medida exata, instalação limpa e orientação clara de cuidados.",
    nome: "Roberto A.",
    local: "Reis Veloso, Parnaíba",
  },
  {
    texto:
      "O orçamento foi fechado antes da produção e não mudou no caminho. As fotos do andamento deram segurança do início ao fim.",
    nome: "Família Sousa",
    local: "Luís Correia",
  },
];
const faq = [
  [
    "As peças são realmente sob medida?",
    "Sim. Cada peça nasce de medidas, referências e uso definidos em conversa. O desenho é aprovado antes do primeiro corte.",
  ],
  [
    "Qual é o prazo médio de produção?",
    "Mesas levam de 30 a 45 dias, cadeiras de 25 a 40 dias e estantes de 40 a 60 dias. O prazo exato entra no orçamento, conforme madeira e complexidade.",
  ],
  [
    "Como funciona o pagamento?",
    "O orçamento é fechado antes da produção. O pagamento é dividido entre a entrada, que reserva a madeira e a agenda do ateliê, e a entrega da peça instalada.",
  ],
  [
    "Há entrega em outras cidades?",
    "A entrega e a instalação abrangem Parnaíba e região. Outras localidades são avaliadas conforme distância e dimensões da peça, com o custo informado no orçamento.",
  ],
  [
    "Existe garantia?",
    "Estrutura e encaixes têm garantia de 5 anos. O acabamento conta com revisão programada e orientação de manutenção para preservar a madeira.",
  ],
  [
    "Quais são os cuidados recomendados para a madeira?",
    "Pano seco ou levemente úmido, sem produtos abrasivos. Objetos quentes pedem apoio, e a revisão do acabamento mantém a proteção ao longo dos anos.",
  ],
];
/* Processo: uma foto por etapa (Unsplash, endereços diretos).
   Fotos fixas de propósito — a chave da API não é necessária
   aqui e cada etapa mostra exatamente o que o texto descreve. */
const processo = [
  {
    nome: "Conversa",
    texto: "Ideia, medidas e referências reunidas antes de qualquer desenho.",
    foto: {
      src: img("photo-1581291518857-4e27b48ff24e", 900),
      alt: "Esboço à mão das primeiras ideias da peça",
    },
  },
  {
    nome: "Projeto",
    texto: "Desenho técnico, escolha da madeira e orçamento fechado.",
    foto: {
      src: img("photo-1503387762-592deb58ef4e", 900),
      alt: "Desenho técnico sobre a bancada de madeira",
    },
  },
  {
    nome: "Produção",
    texto: "Corte, encaixes e acabamento à mão, com registros do andamento.",
    foto: {
      src: img("photo-1601058268499-e52658b8bb88", 900),
      alt: "Marceneiro medindo e cortando a madeira no ateliê",
    },
  },
  {
    nome: "Entrega",
    texto: "Peça instalada no ambiente e orientação de cuidados.",
    foto: {
      src: img("photo-1616486338812-3dadae4b4ace", 900),
      alt: "Sala pronta, com mobiliário de madeira instalado",
    },
  },
];

function GrupoOpcoes({ rotulo, valor, mudar, opcoes }) {
  return (
    <fieldset>
      <legend className="text-xs font-semibold uppercase tracking-[0.18em] text-nogueira">
        {rotulo}
      </legend>
      <div
        role="radiogroup"
        aria-label={rotulo}
        className="mt-3 flex flex-wrap gap-2"
      >
        {opcoes.map(([v, nome, cor]) => {
          const ativo = valor === v;
          return (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={ativo}
              onClick={() => mudar(v)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-latao focus-visible:ring-offset-2 focus-visible:ring-offset-linho ${
                ativo
                  ? "border-cerne bg-cerne text-linho"
                  : "border-cerne/25 bg-transparent text-cerne hover:border-nogueira hover:bg-nogueira/10"
              }`}
            >
              {cor && (
                <span
                  aria-hidden
                  className="h-3.5 w-3.5 shrink-0 rounded-full border border-cerne/30"
                  style={{ backgroundColor: cor }}
                />
              )}
              {nome}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/* ============================================================
   Visualizador de acabamentos
   Simulação visual: a foto da peça recebe um véu de cor
   (mix-blend-mode) no tom do acabamento escolhido. Não é a
   foto real da madeira — o tom final depende da tábua, da luz
   do ambiente e é confirmado com amostra física no orçamento.
   Preços/prazos: estimativas de conceito, ajustar à tabela real.
   ============================================================ */
const PECAS_VISUAL = [
  {
    id: "mesas",
    nome: "Mesa",
    artigo: "uma mesa",
    base: 2400,
    prazo: [30, 45],
  },
  {
    id: "cadeiras",
    nome: "Cadeira",
    artigo: "uma cadeira",
    base: 650,
    prazo: [25, 40],
  },
  {
    id: "estantes",
    nome: "Estante",
    artigo: "uma estante",
    base: 3800,
    prazo: [40, 60],
  },
];
const ACABAMENTOS = [
  {
    id: "nogueira",
    nome: "Nogueira",
    cor: "#4a2c17",
    opacidade: 0.42,
    fator: 1.18,
    dias: 5,
    tom: "Marrom profundo, veio marcado e presença clássica.",
  },
  {
    id: "cumaru",
    nome: "Cumaru",
    cor: "#8a5a33",
    opacidade: 0.38,
    fator: 1.1,
    dias: 4,
    tom: "Castanho quente e denso, alta resistência ao uso diário.",
  },
  {
    id: "jatoba",
    nome: "Jatobá",
    cor: "#7a2e1d",
    opacidade: 0.4,
    fator: 1.12,
    dias: 4,
    tom: "Vermelho terroso e nobre, escurece com o tempo.",
  },
  {
    id: "peroba",
    nome: "Peroba",
    cor: "#c39a63",
    opacidade: 0.3,
    fator: 1.0,
    dias: 0,
    tom: "Claro e luminoso, realça ambientes pequenos.",
  },
  {
    id: "linho",
    nome: "Linho",
    cor: "#e8dcc3",
    opacidade: 0.45,
    fator: 1.05,
    dias: 3,
    tom: "Acabamento claro e fosco, leitura leve e contemporânea.",
  },
  {
    id: "musgo",
    nome: "Musgo",
    cor: "#4c5b43",
    opacidade: 0.42,
    fator: 1.08,
    dias: 3,
    tom: "Verde profundo e fosco, contraste elegante com o veio.",
  },
];
const brl = (v) =>
  v.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  });

function VisualizadorAcabamentos({ fotos }) {
  const [pecaId, setPecaId] = useState("mesas");
  const [acabId, setAcabId] = useState("nogueira");
  const [corte, setCorte] = useState(55); // % da foto com acabamento
  const peca = PECAS_VISUAL.find((x) => x.id === pecaId);
  const acab = ACABAMENTOS.find((x) => x.id === acabId);
  const foto = fotos[pecaId];
  const preco = Math.round((peca.base * acab.fator) / 10) * 10;
  const prazo = [peca.prazo[0] + acab.dias, peca.prazo[1] + acab.dias];
  const msg = `Olá! Quero um orçamento de ${peca.artigo} com acabamento em ${acab.nome.toLowerCase()} (estimativa do site: a partir de ${brl(preco)}, prazo de ${prazo[0]} a ${prazo[1]} dias).`;

  const arrastar = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
    setCorte(Math.min(100, Math.max(0, Math.round((x / r.width) * 100))));
  };

  return (
    <section
      id="acabamentos"
      className="scroll-mt-12 bg-cerne px-5 py-24 text-linho md:px-12"
    >
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-latao">
        Acabamentos
      </p>
      <h2 className="mt-3 font-titulo text-4xl md:text-6xl">
        O tom muda a peça inteira
      </h2>
      <p className="mt-5 max-w-2xl text-linho/80">
        A escolha da peça e do acabamento atualiza a prévia na hora, sem
        recarregar a página. O controle sobre a foto compara o tom original com
        o acabamento selecionado.
      </p>

      <div className="mt-12 grid items-start gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-14">
        {/* Prévia antes/depois */}
        <div>
          <div
            className="relative aspect-[4/3] touch-none select-none overflow-hidden bg-gradient-to-br from-nogueira via-cerne to-musgo"
            onPointerDown={arrastar}
            onPointerMove={(e) => e.buttons === 1 && arrastar(e)}
          >
            <img
              src={foto.src}
              alt={foto.alt}
              className="absolute inset-0 h-full w-full object-cover"
              draggable={false}
            />
            {/* camada com acabamento, recortada pelo controle */}
            <div
              className="absolute inset-0"
              style={{ clipPath: `inset(0 ${100 - corte}% 0 0)` }}
              aria-hidden
            >
              <img
                src={foto.src}
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
                draggable={false}
              />
              <div
                className="absolute inset-0"
                style={{
                  backgroundColor: acab.cor,
                  opacity: acab.opacidade,
                  mixBlendMode: "multiply",
                }}
              />
              <div
                className="absolute inset-0"
                style={{
                  backgroundColor: acab.cor,
                  opacity: 0.22,
                  mixBlendMode: "soft-light",
                }}
              />
            </div>
            <span className="absolute left-4 top-4 bg-cerne/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em]">
              {acab.nome}
            </span>
            <span className="absolute right-4 top-4 bg-cerne/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em]">
              Original
            </span>
            {/* linha do controle */}
            <div
              aria-hidden
              className="absolute inset-y-0 w-0.5 bg-latao"
              style={{ left: `${corte}%` }}
            >
              <span className="absolute top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-latao font-bold text-cerne shadow-lg">
                ⇔
              </span>
            </div>
          </div>
          <label className="mt-5 block text-sm text-linho/80">
            Comparação antes e depois
            <input
              type="range"
              min="0"
              max="100"
              value={corte}
              onChange={(e) => setCorte(Number(e.target.value))}
              aria-label={`Comparar foto original com acabamento ${acab.nome}`}
              className="mt-2 w-full accent-[#c9a35c] focus:outline-none focus-visible:ring-2 focus-visible:ring-latao"
            />
          </label>
          <p className="mt-3 text-xs text-linho/55">
            Prévia simulada por tingimento digital da fotografia. O tom real
            varia conforme a tábua e a luz do ambiente; a confirmação é feita
            com amostra física da madeira durante o orçamento.
          </p>
        </div>

        {/* Controles */}
        <div className="bg-linho p-6 text-cerne md:p-8">
          <fieldset>
            <legend className="text-xs font-semibold uppercase tracking-[0.18em] text-nogueira">
              Peça
            </legend>
            <div
              role="radiogroup"
              aria-label="Peça"
              className="mt-3 flex flex-wrap gap-2"
            >
              {PECAS_VISUAL.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  role="radio"
                  aria-checked={pecaId === x.id}
                  onClick={() => setPecaId(x.id)}
                  className={`min-h-11 rounded-full border px-4 py-2 text-sm font-medium transition motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-latao ${pecaId === x.id ? "border-cerne bg-cerne text-linho" : "border-cerne/25 hover:border-nogueira hover:bg-nogueira/10"}`}
                >
                  {x.nome}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-8">
            <legend className="text-xs font-semibold uppercase tracking-[0.18em] text-nogueira">
              Acabamento
            </legend>
            <div
              role="radiogroup"
              aria-label="Acabamento"
              className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3"
            >
              {ACABAMENTOS.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  role="radio"
                  aria-checked={acabId === x.id}
                  aria-pressed={acabId === x.id}
                  onClick={() => setAcabId(x.id)}
                  className={`flex min-h-11 items-center gap-2 border px-3 py-2 text-left text-sm font-medium transition motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-latao ${acabId === x.id ? "border-cerne bg-cerne text-linho" : "border-cerne/25 hover:border-nogueira hover:bg-nogueira/10"}`}
                >
                  <span
                    aria-hidden
                    className="h-5 w-5 shrink-0 rounded-full border border-cerne/30"
                    style={{ backgroundColor: x.cor }}
                  />
                  {x.nome}
                </button>
              ))}
            </div>
          </fieldset>

          <p className="mt-6 font-titulo text-xl" aria-live="polite">
            {peca.nome} em {acab.nome}
          </p>
          <p className="mt-1 text-sm text-cerne/75">{acab.tom}</p>

          <dl
            className="mt-6 grid grid-cols-2 gap-4 border-t border-cerne/15 pt-6"
            aria-live="polite"
          >
            <div>
              <dt className="text-xs font-semibold uppercase tracking-[0.16em] text-nogueira">
                Estimativa
              </dt>
              <dd className="mt-1 font-titulo text-2xl">
                a partir de {brl(preco)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-[0.16em] text-nogueira">
                Prazo
              </dt>
              <dd className="mt-1 font-titulo text-2xl">
                {prazo[0]} a {prazo[1]} dias
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-cerne/60">
            Valor e prazo estimados para a combinação escolhida; o orçamento
            final é fechado após medidas e desenho.
          </p>

          <div className="mt-7">
            <Zap
              msg={msg}
              className="w-full bg-cerne text-linho hover:bg-nogueira sm:w-auto"
            >
              Pedir orçamento desta combinação
            </Zap>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function App() {
  const fotos = useFotos();
  const [ativa, setAtiva] = useState("mesas");
  const [peca, setPeca] = useState("uma mesa");
  const [madeira, setMadeira] = useState("nogueira");
  const [ambiente, setAmbiente] = useState("sala");
  const [faqAberta, setFaqAberta] = useState(0);
  const pedido = `Olá! Quero encomendar ${peca} em ${madeira} para ${ambiente === "escritório" ? "o meu escritório" : "a minha " + ambiente}.`;

  return (
    <div className="bg-linho font-corpo leading-relaxed text-cerne antialiased">
      <nav className="sticky top-0 z-40 flex flex-wrap justify-center gap-6 bg-cerne px-4 py-3 text-sm text-linho">
        {links.map(([id, nome]) => (
          <a key={id} href={`#${id}`} className="hover:text-latao">
            {nome}
          </a>
        ))}
      </nav>

      <header
        id="inicio"
        className="flex min-h-screen flex-col justify-between gap-10 px-5 py-10 md:px-12"
      >
        <div>
          <div>
            <h1 className="font-titulo text-[19vw] leading-[0.82] tracking-tighter md:text-[13vw]">
              Entalhe<span className="sr-only"> Nobre</span>
            </h1>
            <p className="mt-4 flex items-center gap-3 text-xs font-medium uppercase tracking-[0.18em] text-cerne/70 md:mt-5 md:text-sm">
              <span
                aria-hidden="true"
                className="h-px w-10 shrink-0 bg-latao md:w-16"
              />
              Móveis sob medida em madeira maciça
            </p>
          </div>
          <div aria-hidden="true" className="mt-6 text-right md:mt-2">
            <p className="font-titulo text-[19vw] leading-[0.82] tracking-tighter text-nogueira md:text-[13vw]">
              Nobre
            </p>
            <p className="mt-4 flex items-center justify-end gap-3 text-xs font-medium uppercase tracking-[0.18em] text-cerne/70 md:mt-5 md:text-sm">
              Produção artesanal em {CONFIG.cidade}
              <span className="h-px w-10 shrink-0 bg-latao md:w-16" />
            </p>
          </div>
        </div>
        <div>
          <div className="flex h-[38vh] min-h-64 gap-2">
            {PAINEIS_HERO.map((foto, i) => (
              <PainelHero
                key={foto.src}
                foto={foto}
                className={i >= 4 ? "hidden md:block" : ""}
              />
            ))}
          </div>
          <p className="mt-2 text-right text-[11px] text-cerne/50">
            Fotografias:{" "}
            <a
              href={"https://unsplash.com/" + UTM}
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-2 hover:text-cerne"
            >
              Unsplash
            </a>
          </p>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-6 border-t-2 border-cerne pt-6">
          <p className="max-w-md font-titulo text-2xl">
            Móveis entalhados e feitos à mão, para durar gerações.
          </p>
          <Zap
            msg="Olá! Quero um orçamento."
            className="bg-cerne text-linho hover:bg-nogueira"
          >
            Chamar no WhatsApp
          </Zap>
        </div>
      </header>

      <section
        id="sobre"
        className="grid scroll-mt-12 bg-musgo text-linho md:grid-cols-2"
      >
        <Foto
          foto={fotos.sobre}
          rotulo="Trabalho em madeira"
          className="min-h-80 md:min-h-[28rem]"
        />
        <div className="self-center px-6 py-20 md:px-16">
          <h2 className="font-titulo text-4xl leading-tight md:text-6xl">
            Cada veio decide o desenho.
          </h2>
          <p className="mt-8 max-w-md text-lg">
            Cada peça é produzida sob encomenda, com madeira selecionada,
            medidas definidas em conjunto e acabamento à mão.
          </p>
        </div>
      </section>

      <section id="pecas" className="scroll-mt-12 px-5 py-24 md:px-12">
        <h2 className="font-titulo text-5xl md:text-7xl">Peças</h2>
        <div className="mt-10 flex h-[42rem] flex-col gap-2 md:h-[36rem] md:flex-row">
          {pecas.map(([id, nome, desc, preco]) => {
            const aberta = ativa === id;
            return (
              <article
                key={id}
                onMouseEnter={() => setAtiva(id)}
                className={`relative min-h-0 min-w-0 basis-0 overflow-hidden transition-all duration-500 ${
                  aberta ? "grow-[3] md:grow-[4]" : "grow"
                }`}
              >
                <Foto
                  foto={fotos[id]}
                  rotulo={nome}
                  className="absolute inset-0"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-cerne/90 via-cerne/50 to-transparent p-5 pt-16 text-linho">
                  <h3 className="font-titulo text-2xl md:text-3xl">
                    <button
                      type="button"
                      aria-expanded={aberta}
                      onClick={() => setAtiva(id)}
                      className="pointer-events-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-latao"
                    >
                      {nome}
                    </button>
                  </h3>
                  {aberta && (
                    <>
                      <p className="mt-2 max-w-sm text-sm text-linho/90">
                        {desc}
                      </p>
                      <p className="mt-3 font-titulo text-xl text-latao">
                        {preco}
                      </p>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <Vitrine3D />

      <section
        id="galeria"
        className="scroll-mt-12 bg-musgo px-5 py-24 text-linho md:px-12"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-latao">
          Galeria
        </p>
        <h2 className="mt-3 font-titulo text-4xl md:text-6xl">
          Peças entregues
        </h2>
        <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {galeria.map((item) => (
            <article key={item.nome}>
              <Foto
                foto={item.foto}
                rotulo={item.nome}
                className="aspect-[4/3] w-full"
              />
              <h3 className="mt-5 font-titulo text-2xl">{item.nome}</h3>
              <p className="mt-1 text-sm text-linho/75">
                {item.madeira} · prazo de {item.prazo}
              </p>
            </article>
          ))}
        </div>
        <p className="mt-10 text-[11px] text-linho/60">
          Fotografias de referência: Unsplash.
        </p>
      </section>

      <section
        aria-label="Garantia e manutenção"
        className="grid gap-px bg-cerne/10 sm:grid-cols-3"
      >
        {[
          ["5 anos de garantia", "Estrutura e encaixes garantidos."],
          [
            "Revisão do acabamento",
            "Manutenção programada da proteção da madeira.",
          ],
          ["Orçamento fechado", "Valor definido antes do primeiro corte."],
        ].map(([titulo, texto]) => (
          <div key={titulo} className="bg-linho px-6 py-10 text-center">
            <p className="font-titulo text-2xl text-nogueira">{titulo}</p>
            <p className="mt-2 text-sm text-cerne/75">{texto}</p>
          </div>
        ))}
      </section>

      <section id="processo" className="scroll-mt-12 px-5 pb-24 md:px-12">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-nogueira">
          Processo
        </p>
        <h2 className="mt-3 font-titulo text-4xl md:text-6xl">
          Do desenho à entrega
        </h2>
        {/* régua de marceneiro */}
        <div
          aria-hidden
          className="mt-8 h-4 bg-latao bg-[repeating-linear-gradient(90deg,#3B2417_0_2px,transparent_2px_16px)]"
        />
        <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {processo.map((etapa, i) => (
            <li key={etapa.nome} className="flex flex-col">
              <Foto
                foto={etapa.foto}
                rotulo={etapa.nome}
                className="aspect-[4/3] w-full"
              />
              <p className="mt-5 font-titulo text-sm tracking-[0.2em] text-latao">
                {String(i + 1).padStart(2, "0")}
              </p>
              <h3 className="mt-1 font-titulo text-2xl">{etapa.nome}</h3>
              <p className="mt-2 text-sm text-cerne/80">{etapa.texto}</p>
            </li>
          ))}
        </ol>
        <p className="mt-8 text-[11px] text-cerne/50">
          Fotografias das etapas:{" "}
          <a
            href={"https://unsplash.com/" + UTM}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-2 hover:text-cerne"
          >
            Unsplash
          </a>
          .
        </p>
      </section>

      <section id="depoimentos" className="scroll-mt-12 px-5 py-24 md:px-12">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-nogueira">
          Depoimentos
        </p>
        <h2 className="mt-3 font-titulo text-4xl md:text-6xl">
          Quem já recebeu uma peça
        </h2>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {depoimentos.map((d) => (
            <figure
              key={d.nome}
              className="border-t-4 border-latao bg-white/40 p-7"
            >
              <blockquote className="font-titulo text-xl leading-relaxed">
                “{d.texto}”
              </blockquote>
              <figcaption className="mt-6 text-sm font-semibold">
                {d.nome}
                <span className="block font-normal text-cerne/65">
                  {d.local}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section
        id="faq"
        className="scroll-mt-12 bg-cerne px-5 py-24 text-linho md:px-12"
      >
        <div className="mx-auto max-w-4xl">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-latao">
            Dúvidas frequentes
          </p>
          <h2 className="mt-3 font-titulo text-4xl md:text-6xl">
            Antes da encomenda
          </h2>
          <div className="mt-12 divide-y divide-linho/15 border-y border-linho/15">
            {faq.map(([pergunta, resposta], i) => {
              const aberta = faqAberta === i;
              return (
                <div key={pergunta}>
                  <h3>
                    <button
                      type="button"
                      aria-expanded={aberta}
                      aria-controls={`faq-${i}`}
                      onClick={() => setFaqAberta(aberta ? -1 : i)}
                      className="flex min-h-14 w-full items-center justify-between gap-6 py-5 text-left font-titulo text-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-latao md:text-2xl"
                    >
                      {pergunta}
                      <span aria-hidden className="text-latao">
                        {aberta ? "−" : "+"}
                      </span>
                    </button>
                  </h3>
                  {aberta && (
                    <p id={`faq-${i}`} className="max-w-2xl pb-6 text-linho/80">
                      {resposta}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-12 grid gap-8 text-sm text-linho/80 md:grid-cols-2">
            <div>
              <p className="font-titulo text-2xl text-linho">
                Área de atendimento
              </p>
              <p className="mt-3">{CONFIG.atendimento}</p>
            </div>
            <div>
              <p className="font-titulo text-2xl text-linho">Horários</p>
              <p className="mt-3">{CONFIG.horarios}</p>
            </div>
          </div>
        </div>
      </section>

      <section
        id="encomenda"
        className="scroll-mt-12 bg-cerne px-5 py-20 text-linho md:px-12 md:py-24"
      >
        <div className="mx-auto grid max-w-6xl items-start gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-latao">
              Encomenda
            </p>
            <h2 className="mt-4 font-titulo text-4xl leading-tight md:text-6xl">
              Peça sob medida, do desenho à entrega.
            </h2>
            <p className="mt-6 max-w-md text-linho/80">
              A combinação ao lado monta o pedido inicial. Medidas, prazo e
              orçamento são definidos em conversa, antes do primeiro corte.
            </p>

            <div className="mt-10 border border-latao/40 bg-linho/5 p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-latao">
                Combinação escolhida
              </p>
              <p
                className="mt-3 font-titulo text-2xl leading-snug"
                aria-live="polite"
              >
                {peca.charAt(0).toUpperCase() + peca.slice(1)} em {madeira},
                para{" "}
                {ambiente === "escritório" ? "o escritório" : "a " + ambiente}.
              </p>
              <p className="mt-3 text-sm text-linho/70">
                O pedido abre no WhatsApp já preenchido, pronto para enviar.
              </p>
              <div className="mt-6">
                <Zap
                  msg={pedido}
                  className="w-full bg-latao text-cerne hover:bg-linho sm:w-auto"
                >
                  Enviar pedido no WhatsApp
                </Zap>
              </div>
            </div>
          </div>

          <div className="bg-linho p-6 text-cerne shadow-[0_24px_60px_rgba(0,0,0,0.35)] md:p-8">
            <div className="flex flex-col gap-8">
              <GrupoOpcoes
                rotulo="Peça"
                valor={peca}
                mudar={setPeca}
                opcoes={[
                  ["uma mesa", "Mesa"],
                  ["uma cadeira", "Cadeira"],
                  ["uma estante", "Estante"],
                  ["uma peça entalhada", "Peça entalhada"],
                ]}
              />
              <GrupoOpcoes
                rotulo="Madeira / acabamento"
                valor={madeira}
                mudar={setMadeira}
                opcoes={[
                  ["nogueira", "Nogueira", "#5b3a24"],
                  ["cumaru", "Cumaru", "#8a5a33"],
                  ["jatobá", "Jatobá", "#7a3b26"],
                  ["peroba", "Peroba", "#b08a5a"],
                ]}
              />
              <GrupoOpcoes
                rotulo="Ambiente"
                valor={ambiente}
                mudar={setAmbiente}
                opcoes={[
                  ["sala", "Sala"],
                  ["cozinha", "Cozinha"],
                  ["varanda", "Varanda"],
                  ["escritório", "Escritório"],
                ]}
              />
            </div>
            <p className="mt-8 border-t border-cerne/15 pt-5 text-sm text-cerne/70">
              Outra peça, outra madeira ou outro ambiente também são possíveis:
              basta descrever na conversa.
            </p>
          </div>
        </div>
      </section>

      <footer className="bg-cerne px-5 pb-10 pt-16 text-linho md:px-12">
        <div className="grid gap-12 md:grid-cols-4">
          <div className="md:col-span-2">
            <p className="font-titulo text-4xl">Entalhe Nobre</p>
            <p className="mt-4 max-w-sm text-linho/75">
              Móveis sob medida em madeira maciça, produzidos artesanalmente em{" "}
              {CONFIG.cidade}.
            </p>
          </div>
          <nav aria-label="Navegação do rodapé">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-latao">
              Navegação
            </p>
            <ul className="mt-4 space-y-2 text-sm">
              {links.map(([id, nome]) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    className="text-linho/80 hover:text-latao focus:outline-none focus-visible:ring-2 focus-visible:ring-latao"
                  >
                    {nome}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-latao">
              Contato e horários
            </p>
            <ul className="mt-4 space-y-2 text-sm text-linho/80">
              <li>
                {CONFIG.cidade}
                {CONFIG.bairro ? ` · ${CONFIG.bairro}` : ""}
              </li>
              <li>{CONFIG.horarios}</li>
              {CONFIG.email && (
                <li>
                  <a
                    href={`mailto:${CONFIG.email}`}
                    className="hover:text-latao"
                  >
                    {CONFIG.email}
                  </a>
                </li>
              )}
              {CONFIG.instagram && (
                <li>
                  <a
                    href={`https://instagram.com/${CONFIG.instagram.replace("@", "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-latao"
                  >
                    Instagram {CONFIG.instagram}
                  </a>
                </li>
              )}
              <li>
                <a
                  href={`https://wa.me/${CONFIG.whatsapp}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-latao hover:text-linho"
                >
                  WhatsApp do ateliê
                </a>
              </li>
            </ul>
          </div>
        </div>
        <p className="mt-14 border-t border-linho/15 pt-6 text-xs text-linho/55">
          © 2026 Entalhe Nobre. Móveis sob medida em {CONFIG.cidade}.
        </p>
      </footer>
    </div>
  );
}
