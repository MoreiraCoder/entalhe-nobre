import { Component, Suspense, lazy, useEffect, useState } from "react";

/* ============================================================
   CONFIGURADOR 3D — integração:
   1) Instalar a dependência:  npm i three
   2) Colocar Vitrine3D.jsx na MESMA pasta deste arquivo
      (src/App.jsx e src/Vitrine3D.jsx, lado a lado).
   O three só é baixado quando a seção "Monte sua peça" entra
   (React.lazy), então o resto da página não carrega o peso 3D.
   ============================================================ */
const Vitrine3D = lazy(() => import("./Vitrine3D.jsx"));

class LimiteErro3D extends Component {
  state = { falhou: false };
  static getDerivedStateFromError() {
    return { falhou: true };
  }
  render() {
    if (this.state.falhou) {
      return (
        <div className="rounded-[2rem] bg-linho/10 px-6 py-16 text-center text-linho">
          <p className="font-titulo text-2xl">
            O configurador 3D não carregou neste aparelho.
          </p>
          <p className="mx-auto mt-3 max-w-md text-sm text-linho/75">
            A encomenda continua disponível: a combinação desejada pode ser
            descrita direto na conversa, com medidas e madeira escolhidas.
          </p>
          <div className="mt-7">
            <Zap msg="Olá! Quero montar uma peça sob medida e pedir um orçamento.">
              Pedir orçamento no WhatsApp
            </Zap>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const CONFIG = {
  whatsapp: "1199999999",
  email: "wogami2989@konceptuel.com",
  instagram: "site conceito",
  cidade: "Parnaíba, Piauí",
  bairro: "site conceito",
  atendimento:
    "Parnaíba e região metropolitana; entregas para outras localidades avaliadas conforme distância e dimensões da peça.",
  horarios: "Segunda a sexta, das 8h às 18h. Sábado, das 8h às 12h.",
  unsplashKey: import.meta.env.VITE_UNSPLASH_KEY || "",
};

// uma busca por seção: [termo, orientação]
const BUSCAS = {
  sobre: ["woodworking workshop workbench lumber", "portrait"],
  mesas: [
    "oval wooden dining table curved chairs contemporary interior",
    "portrait",
  ],
  cadeiras: ["boucle curved armchair organic modern furniture", "portrait"],
  estantes: [
    "rounded wooden sideboard arched cabinet contemporary interior",
    "portrait",
  ],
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
    src: img("photo-1617806118233-18e1de247200", 1200),
    alt: "Mesa oval contemporânea com cadeiras de encosto curvo",
  },
  cadeiras: {
    src: img("photo-1631679706909-1844bbd07221", 1200),
    alt: "Poltronas claras arredondadas em sala contemporânea",
  },
  estantes: {
    src: img("photo-1532372320572-cda25653a26d", 1200),
    alt: "Aparador de madeira com cantos arredondados e objetos decorativos",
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
    src: img("photo-1618220179428-22790b461013", 800),
    alt: "Poltrona contemporânea de linhas curvas em ambiente claro",
  },
  {
    src: img("photo-1495195129352-aeb325a55b65", 800),
    alt: "Detalhe do veio natural da madeira clara",
  },
  {
    src: img("photo-1631679706909-1844bbd07221", 800),
    alt: "Poltronas arredondadas e mesa de centro orgânica",
  },
  {
    src: img("photo-1617806118233-18e1de247200", 800),
    alt: "Mesa oval com cadeiras curvas em sala de jantar moderna",
  },
  {
    src: img("photo-1597960194599-22929afc25b1", 800),
    alt: "Ateliê de marcenaria com bancadas e luz de janela",
  },
  {
    src: img("photo-1532372320572-cda25653a26d", 800),
    alt: "Aparador curvo de madeira em composição contemporânea",
  },
  {
    src: img("photo-1615529182904-14819c35db37", 800),
    alt: "Sala contemporânea com mesas redondas e mobiliário de formas suaves",
  },
];

function PainelHero({ foto, className = "" }) {
  const [erro, setErro] = useState(false);
  return (
    <figure
      className={`group relative min-w-0 flex-1 overflow-hidden rounded-[2rem] bg-gradient-to-br from-nogueira via-cerne to-musgo transition-all duration-500 ease-out hover:flex-[2.4] motion-reduce:transition-none ${className}`}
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
    const CACHE = "entalhe-fotos-v5";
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
      className={`inline-flex items-center justify-center rounded-full px-7 py-3 font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-latao ${className}`}
    >
      {children}
    </a>
  );
}

const links = [
  ["sobre", "O ateliê"],
  ["pecas", "Peças"],
  ["monte-sua-peca", "Monte sua peça"],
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
    "Tampos ovais, bordas suaves e bases esculturais. Prazo de 30 a 45 dias.",
    "a partir de R$ 2.400",
  ],
  [
    "cadeiras",
    "Cadeiras",
    "Encostos envolventes, curvas orgânicas e conforto contemporâneo. Prazo de 25 a 40 dias.",
    "a partir de R$ 650",
  ],
  [
    "estantes",
    "Estantes",
    "Aparadores e estantes com cantos arredondados e nichos em arco. Prazo de 40 a 60 dias.",
    "a partir de R$ 3.800",
  ],
];
/* Galeria: fotos conferidas uma a uma (Unsplash, endereços diretos). */
const galeria = [
  {
    nome: "Mesa oval de jantar",
    madeira: "Jatobá",
    prazo: "35 dias",
    foto: {
      src: img("photo-1617806118233-18e1de247200", 900),
      alt: "Mesa oval contemporânea cercada por cadeiras de encosto curvo",
    },
  },
  {
    nome: "Poltrona curva contemporânea",
    madeira: "Peroba",
    prazo: "25 dias",
    foto: {
      src: img("photo-1631679706909-1844bbd07221", 900),
      alt: "Poltronas claras arredondadas em sala moderna",
    },
  },
  {
    nome: "Aparador de cantos suaves",
    madeira: "Cumaru",
    prazo: "40 dias",
    foto: {
      src: img("photo-1532372320572-cda25653a26d", 900),
      alt: "Aparador de madeira com cantos arredondados",
    },
  },
  {
    nome: "Cadeira concha moderna",
    madeira: "Nogueira",
    prazo: "20 dias",
    foto: {
      src: img("photo-1519947486511-46149fa0a254", 900),
      alt: "Cadeira concha clara com base de madeira",
    },
  },
  {
    nome: "Cadeiras curvas de estar",
    madeira: "Peroba",
    prazo: "18 dias",
    foto: {
      src: img("photo-1583847268964-b28dc8f51f92", 900),
      alt: "Cadeiras contemporâneas de encosto arredondado",
    },
  },
  {
    nome: "Sala de formas orgânicas",
    madeira: "Nogueira",
    prazo: "55 dias",
    foto: {
      src: img("photo-1615529182904-14819c35db37", 900),
      alt: "Sala moderna com mesas redondas e mobiliário suave",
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
      src: img("photo-1631679706909-1844bbd07221", 900),
      alt: "Sala contemporânea pronta, com poltronas arredondadas instaladas",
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
   Monte sua peça — configurador 3D de verdade (Vitrine3D).
   Nada de filtro sobre fotografia: o modelo 3D muda de peça,
   madeira, tecido, tamanho e altura em tempo real, gira com
   arrastar/zoom e a combinação escolhida vai no orçamento.
   ============================================================ */
function MonteSuaPeca() {
  return (
    <section
      id="monte-sua-peca"
      className="scroll-mt-12 bg-cerne px-5 py-24 text-linho md:px-12"
    >
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-latao">
        Monte sua peça
      </p>
      <h2 className="mt-3 font-titulo text-4xl md:text-6xl">
        Gire, troque, compare
      </h2>
      <p className="mt-5 max-w-2xl text-linho/80">
        Configurador 3D interativo: a peça gira com o arrastar do mouse ou do
        dedo, e madeira, tecido, tamanho, altura, pés, entalhe e ferragens mudam
        em tempo real, com as medidas da combinação na tela. Ao final, o botão
        de orçamento envia a configuração escolhida direto para o WhatsApp.
      </p>
      <p className="mt-3 max-w-2xl text-sm text-linho/55">
        Modelo tridimensional ilustrativo para escolha de forma e combinação. O
        tom final da madeira é confirmado com amostra física durante o
        orçamento.
      </p>

      <div className="mt-12 overflow-hidden rounded-[2rem] bg-linho">
        <LimiteErro3D>
          <Suspense
            fallback={
              <div
                className="flex min-h-[28rem] flex-col items-center justify-center gap-4 px-6 text-center text-cerne"
                role="status"
                aria-live="polite"
              >
                <span
                  aria-hidden
                  className="h-10 w-10 animate-spin rounded-full border-4 border-nogueira/25 border-t-nogueira motion-reduce:animate-none"
                />
                <p className="font-titulo text-xl">
                  Carregando o configurador 3D…
                </p>
                <p className="max-w-sm text-sm text-cerne/65">
                  O modelo interativo é baixado só nesta seção, para o restante
                  da página continuar leve.
                </p>
              </div>
            }
          >
            <Vitrine3D incorporado />
          </Suspense>
        </LimiteErro3D>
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
        <div className="flex flex-col gap-8 md:grid md:grid-cols-2 md:items-center md:gap-x-12 md:gap-y-4">
          <div className="order-1">
            <h1 className="font-titulo text-[19vw] leading-[0.82] tracking-tighter md:text-[13vw]">
              Entalhe<span className="sr-only"> Nobre</span>
            </h1>
            <p className="mt-4 flex items-center gap-3 text-xs font-medium uppercase tracking-[0.18em] text-cerne/70 md:mt-5 md:text-sm">
              <span
                aria-hidden="true"
                className="h-px w-10 shrink-0 bg-latao md:w-16"
              />
              Móveis modernos e arredondados sob medida
            </p>
          </div>

          <p className="order-3 max-w-xl text-base leading-relaxed text-cerne/80 md:order-2 md:ml-auto md:text-lg">
            Madeiras selecionadas ganham nova vida em móveis feitos para habitar
            a casa com presença, conforto e personalidade duradoura.
          </p>

          <p className="order-4 max-w-xl text-base leading-relaxed text-cerne/80 md:order-3 md:text-lg">
            Trabalhamos a madeira maciça com técnicas tradicionais de
            marcenaria, criando peças únicas com precisão artesanal, toque
            natural e acabamento pensado para atravessar gerações.
          </p>

          <div aria-hidden="true" className="order-2 text-right md:order-4">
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
            Curvas orgânicas, madeira maciça e acabamento artesanal.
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
            A curva decide o desenho.
          </h2>
          <p className="mt-8 max-w-md text-lg">
            Cada peça é produzida sob encomenda, com madeira selecionada,
            medidas definidas em conjunto, bordas suavizadas e acabamento à mão.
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
                className={`relative min-h-0 min-w-0 basis-0 overflow-hidden rounded-[2rem] transition-all duration-500 ${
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

      <MonteSuaPeca />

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
                className="aspect-[4/3] w-full rounded-[1.75rem]"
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
                className="aspect-[4/3] w-full rounded-[1.75rem]"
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
              className="rounded-[1.75rem] border-t-4 border-latao bg-white/40 p-7"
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

            <div className="mt-10 rounded-[1.75rem] border border-latao/40 bg-linho/5 p-6">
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

          <div className="rounded-[2rem] bg-linho p-6 text-cerne shadow-[0_24px_60px_rgba(0,0,0,0.35)] md:p-8">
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
              Móveis modernos e arredondados sob medida, produzidos
              artesanalmente em {CONFIG.cidade}.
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
