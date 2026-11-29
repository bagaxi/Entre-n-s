// =====================================================
// NAVEGAÇÃO ENTRE SEÇÕES
// (o login e o banco de dados continuam no script.js)
// =====================================================
const secoes = document.querySelectorAll(".secao");
const botoesMenu = document.querySelectorAll(".menu [data-ir]");

// Mostra uma seção e esconde as outras.
// Exemplo de uso: irParaSecao("galeria")
function irParaSecao(nome) {
  secoes.forEach((secao) => {
    secao.classList.toggle("ativa", secao.dataset.secao === nome);
  });

  botoesMenu.forEach((botao) => {
    botao.classList.toggle("ativo", botao.dataset.ir === nome);
  });

  window.scrollTo(0, 0); // volta para o topo da página

  // Ao abrir a linha do tempo, busca os momentos no banco
  if (nome === "linha-do-tempo") {
    carregarLinhaDoTempo();
  }

  // Ao abrir a cápsula do tempo, busca as cartas no banco
  if (nome === "capsula") {
    carregarCartas();
  }

  // Ao abrir a playlist, busca as músicas; ao sair, esvazia (isso para os players)
  if (nome === "playlist") {
    carregarPlaylist();
  } else {
    pararPlayersPlaylist();
  }

  // Ao abrir a lista de desejos, busca os desejos no banco
  if (nome === "desejos") {
    carregarDesejos();
  }

  // Ao abrir a caixinha de desabafo, busca os desabafos e as reações
  if (nome === "desabafo") {
    carregarDesabafos();
  }

  // Ao abrir a galeria, começa pela tela principal (sem álbum aberto)
  if (nome === "galeria") {
    albumAberto = null;
    carregarGaleria();
  }
}

// Qualquer elemento com data-ir="..." (botões do menu e cards)
// chama a função acima quando é clicado.
document.addEventListener("click", (evento) => {
  const alvo = evento.target.closest("[data-ir]");
  if (alvo) {
    irParaSecao(alvo.dataset.ir);
  }
});

// Ao sair, a próxima pessoa que entrar começa pelo Início
document.getElementById("botao-sair").addEventListener("click", () => {
  irParaSecao("inicio");
});

// =====================================================
// CONTADOR EM TEMPO REAL
// =====================================================

// Data de início: ano, mês, dia, hora, minuto, segundo
// ATENÇÃO: o mês começa em 0 (janeiro = 0), então novembro = 10
const DATA_INICIO = new Date(2026, 10, 1, 0, 0, 0);

const contadorDias = document.getElementById("contador-dias");
const contadorHoras = document.getElementById("contador-horas");
const contadorMinutos = document.getElementById("contador-minutos");
const contadorSegundos = document.getElementById("contador-segundos");

function doisDigitos(numero) {
  return String(numero).padStart(2, "0");
}

function atualizarContador() {
  let diferenca = Date.now() - DATA_INICIO.getTime();
  if (diferenca < 0) diferenca = 0; // se a data ainda não chegou, mostra zeros

  const totalSegundos = Math.floor(diferenca / 1000);

  const dias = Math.floor(totalSegundos / 86400);
  const horas = Math.floor((totalSegundos % 86400) / 3600);
  const minutos = Math.floor((totalSegundos % 3600) / 60);
  const segundos = totalSegundos % 60;

  contadorDias.textContent = dias;
  contadorHoras.textContent = doisDigitos(horas);
  contadorMinutos.textContent = doisDigitos(minutos);
  contadorSegundos.textContent = doisDigitos(segundos);
}

atualizarContador();                  // mostra já na primeira vez
setInterval(atualizarContador, 1000); // e atualiza a cada 1 segundo

// =====================================================
// LINHA DO TEMPO
// (usa o "cliente" do Supabase, criado no script.js)
// =====================================================
const listaTimeline = document.getElementById("timeline-lista");
const statusTimeline = document.getElementById("timeline-status");

// Janela de adicionar/editar
const modalMomento = document.getElementById("modal-momento");
const formMomento = document.getElementById("form-momento");
const tituloModalMomento = document.getElementById("modal-titulo-momento");
const campoMomentoTitulo = document.getElementById("momento-titulo");
const campoMomentoData = document.getElementById("momento-data");
const campoMomentoDescricao = document.getElementById("momento-descricao");
const botaoSalvarMomento = document.getElementById("botao-salvar-momento");
const erroMomento = document.getElementById("momento-erro");

// Janela de confirmar exclusão
const modalConfirmar = document.getElementById("modal-confirmar");
const textoConfirmar = document.getElementById("confirmar-texto");
const botaoConfirmarExclusao = document.getElementById("botao-confirmar-exclusao");
const erroConfirmar = document.getElementById("confirmar-erro");

// Guardam qual momento está sendo editado / excluído agora
// (null = nenhum; no caso da edição, null significa "momento novo")
let momentoEmEdicao = null;
let momentoParaExcluir = null;

// Transforma "2026-11-01" em "1 de novembro de 2026"
function formatarData(textoData) {
  const [ano, mes, dia] = textoData.split("-").map(Number);
  // O mês começa em 0, por isso "mes - 1".
  // Criar a data assim (e não com new Date("2026-11-01")) evita
  // que ela "volte um dia" por causa do fuso horário.
  const data = new Date(ano, mes - 1, dia);
  return data.toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// Cria um botãozinho de texto ("Editar" / "Excluir")
function criarBotaoAcao(texto, classeExtra, aoClicar) {
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "acao-texto " + classeExtra;
  botao.textContent = texto;
  botao.addEventListener("click", aoClicar);
  return botao;
}

// Monta o desenho de UM momento na tela
function criarItemMomento(momento) {
  const item = document.createElement("li");
  item.className = "timeline-item";

  const data = document.createElement("time");
  data.className = "timeline-data";
  data.dateTime = momento.data_momento;
  data.textContent = formatarData(momento.data_momento);

  const titulo = document.createElement("h3");
  titulo.className = "timeline-titulo";
  titulo.textContent = momento.titulo;

  item.append(data, titulo);

  if (momento.descricao) {
    const descricao = document.createElement("p");
    descricao.className = "timeline-descricao";
    descricao.textContent = momento.descricao;
    item.appendChild(descricao);
  }

  // Botões Editar e Excluir
  const acoes = document.createElement("div");
  acoes.className = "timeline-acoes";
  acoes.append(
    criarBotaoAcao("Editar", "editar", () => abrirModalEdicao(momento)),
    criarBotaoAcao("Excluir", "perigo", () => abrirModalExclusao(momento))
  );
  item.appendChild(acoes);

  return item;
}

// Busca os momentos no banco e desenha todos na tela
async function carregarLinhaDoTempo() {
  statusTimeline.textContent = "Carregando...";

  const { data, error } = await cliente
    .from("linha_do_tempo")
    .select("id, titulo, data_momento, descricao")
    .order("data_momento", { ascending: true }); // do mais antigo ao mais novo

  if (error) {
    statusTimeline.textContent = "Não consegui carregar os momentos: " + error.message;
    return;
  }

  listaTimeline.innerHTML = ""; // limpa a lista antes de desenhar de novo

  if (data.length === 0) {
    statusTimeline.textContent = "Ainda não há momentos. Que tal adicionar o primeiro?";
    return;
  }

  statusTimeline.textContent = "";
  data.forEach((momento) => {
    listaTimeline.appendChild(criarItemMomento(momento));
  });
}

// ---------- Janela de ADICIONAR ----------
document.getElementById("botao-novo-momento").addEventListener("click", () => {
  momentoEmEdicao = null; // null = estamos criando um momento novo
  formMomento.reset();
  erroMomento.textContent = "";
  tituloModalMomento.textContent = "Novo momento";
  modalMomento.showModal();
});

// ---------- Janela de EDITAR (a mesma, já preenchida) ----------
function abrirModalEdicao(momento) {
  momentoEmEdicao = momento;
  erroMomento.textContent = "";
  tituloModalMomento.textContent = "Editar momento";
  campoMomentoTitulo.value = momento.titulo;
  campoMomentoData.value = momento.data_momento; // já vem como "2026-11-01"
  campoMomentoDescricao.value = momento.descricao || "";
  modalMomento.showModal();
}

document.getElementById("botao-cancelar-momento").addEventListener("click", () => {
  modalMomento.close();
});

// ---------- SALVAR (serve para adicionar e para editar) ----------
formMomento.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  erroMomento.textContent = "";
  botaoSalvarMomento.disabled = true;
  botaoSalvarMomento.textContent = "Salvando...";

  const dados = {
    titulo: campoMomentoTitulo.value.trim(),
    data_momento: campoMomentoData.value,
    descricao: campoMomentoDescricao.value.trim() || null,
  };

  let resposta;
  if (momentoEmEdicao) {
    // Editando: atualiza só a linha com este id
    resposta = await cliente
      .from("linha_do_tempo")
      .update(dados)
      .eq("id", momentoEmEdicao.id)
      .select();
  } else {
    // Novo: insere uma linha nova
    resposta = await cliente.from("linha_do_tempo").insert(dados).select();
  }

  botaoSalvarMomento.disabled = false;
  botaoSalvarMomento.textContent = "Salvar";

  if (resposta.error) {
    erroMomento.textContent = "Não consegui salvar: " + resposta.error.message;
    return;
  }

  // Se nenhuma linha voltou, o banco recusou (falta de permissão)
  if (resposta.data.length === 0) {
    erroMomento.textContent = "Não foi possível salvar. Confira as permissões no Supabase.";
    return;
  }

  modalMomento.close();
  carregarLinhaDoTempo(); // atualiza a lista
});

// ---------- EXCLUIR (com confirmação) ----------
function abrirModalExclusao(momento) {
  momentoParaExcluir = momento;
  erroConfirmar.textContent = "";
  textoConfirmar.textContent =
    "“" + momento.titulo + "” será apagado para sempre. Essa ação não pode ser desfeita.";
  modalConfirmar.showModal();
}

document.getElementById("botao-cancelar-exclusao").addEventListener("click", () => {
  modalConfirmar.close();
});

botaoConfirmarExclusao.addEventListener("click", async () => {
  erroConfirmar.textContent = "";
  botaoConfirmarExclusao.disabled = true;
  botaoConfirmarExclusao.textContent = "Excluindo...";

  const { data, error } = await cliente
    .from("linha_do_tempo")
    .delete()
    .eq("id", momentoParaExcluir.id)
    .select();

  botaoConfirmarExclusao.disabled = false;
  botaoConfirmarExclusao.textContent = "Excluir";

  if (error) {
    erroConfirmar.textContent = "Não consegui excluir: " + error.message;
    return;
  }

  if (data.length === 0) {
    erroConfirmar.textContent = "Não foi possível excluir. Confira as permissões no Supabase.";
    return;
  }

  modalConfirmar.close();
  carregarLinhaDoTempo(); // atualiza a lista
});

// =====================================================
// GALERIA DE FOTOS E ÁLBUNS
// As imagens ficam no Storage (balde "fotos", privado);
// as tabelas "galeria" e "albuns" guardam as listas.
// =====================================================
const tituloGaleria = document.getElementById("galeria-titulo");
const subtituloGaleria = document.getElementById("galeria-subtitulo");
const statusGaleria = document.getElementById("galeria-status");
const barraAlbum = document.getElementById("barra-album");
const botaoNovoAlbum = document.getElementById("botao-novo-album");
const blocoAlbuns = document.getElementById("bloco-albuns");
const gradeAlbuns = document.getElementById("albuns-grade");
const blocoFotos = document.getElementById("bloco-fotos");
const tituloFotos = document.getElementById("titulo-fotos");
const gradeGaleria = document.getElementById("galeria-grade");

// Janela de adicionar/editar FOTO
const modalGaleria = document.getElementById("modal-galeria");
const formGaleria = document.getElementById("form-galeria");
const tituloModalGaleria = document.getElementById("modal-titulo-galeria");
const grupoArquivo = document.getElementById("grupo-arquivo");
const campoGaleriaArquivo = document.getElementById("galeria-arquivo");
const campoGaleriaLegenda = document.getElementById("galeria-legenda");
const campoGaleriaData = document.getElementById("galeria-data");
const grupoAlbum = document.getElementById("grupo-album");
const campoGaleriaAlbum = document.getElementById("galeria-album");
const dicaGaleria = document.getElementById("galeria-dica");
const botaoSalvarGaleria = document.getElementById("botao-salvar-galeria");
const erroGaleria = document.getElementById("galeria-erro");

// Janela da foto grande
const modalVisualizador = document.getElementById("modal-visualizador");
const imagemVisualizador = document.getElementById("visualizador-imagem");
const legendaVisualizador = document.getElementById("visualizador-legenda");
const dataVisualizador = document.getElementById("visualizador-data");

// Janela de confirmar exclusão da FOTO
const modalConfirmarFoto = document.getElementById("modal-confirmar-foto");
const botaoConfirmarExclusaoFoto = document.getElementById("botao-confirmar-exclusao-foto");
const erroConfirmarFoto = document.getElementById("confirmar-foto-erro");

// Janela de criar/editar ÁLBUM
const modalAlbum = document.getElementById("modal-album");
const formAlbum = document.getElementById("form-album");
const tituloModalAlbum = document.getElementById("modal-titulo-album");
const campoAlbumNome = document.getElementById("album-nome");
const campoAlbumDescricao = document.getElementById("album-descricao");
const botaoSalvarAlbum = document.getElementById("botao-salvar-album");
const erroAlbum = document.getElementById("album-erro");

// Janela de confirmar exclusão do ÁLBUM
const modalConfirmarAlbum = document.getElementById("modal-confirmar-album");
const textoConfirmarAlbum = document.getElementById("confirmar-album-texto");
const botaoConfirmarExclusaoAlbum = document.getElementById("botao-confirmar-exclusao-album");
const erroConfirmarAlbum = document.getElementById("confirmar-album-erro");

// "Memória" da galeria
let listaAlbuns = [];     // todos os álbuns
let listaFotos = [];      // todas as fotos
let albumAberto = null;   // álbum aberto agora (null = tela principal da galeria)
let albumEmEdicao = null; // null = estamos criando um álbum novo
let fotoAberta = null;
let fotoEmEdicao = null;  // null = estamos adicionando fotos novas
let fotoParaExcluir = null;
let versaoGaleria = 0;    // evita que um desenho antigo sobreponha um mais novo

// Ícone que aparece no lugar da capa de um álbum vazio
const ICONE_FOTO =
  '<svg class="icone" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M3 17l5-4 4 3 3-2 6 4"/></svg>';

function textoQuantidade(quantidade) {
  return quantidade === 1 ? "1 foto" : quantidade + " fotos";
}

// Diminui a foto antes de enviar (lado maior = 1600 px, JPEG).
// Assim cada foto fica com ~300 a 500 KB e o espaço grátis rende muito.
function comprimirImagem(arquivo, ladoMaximo = 1600, qualidade = 0.82) {
  return new Promise((resolve, reject) => {
    const urlTemporaria = URL.createObjectURL(arquivo);
    const imagem = new Image();

    imagem.onload = () => {
      URL.revokeObjectURL(urlTemporaria);

      const escala = Math.min(1, ladoMaximo / Math.max(imagem.width, imagem.height));
      const largura = Math.round(imagem.width * escala);
      const altura = Math.round(imagem.height * escala);

      const tela = document.createElement("canvas");
      tela.width = largura;
      tela.height = altura;

      const contexto = tela.getContext("2d");
      contexto.fillStyle = "#17111f"; // fundo para PNGs com transparência
      contexto.fillRect(0, 0, largura, altura);
      contexto.drawImage(imagem, 0, 0, largura, altura);

      tela.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("não consegui reduzir a imagem"))),
        "image/jpeg",
        qualidade
      );
    };

    imagem.onerror = () => {
      URL.revokeObjectURL(urlTemporaria);
      reject(new Error("não consegui ler esta imagem (use JPG, PNG ou WebP)"));
    };

    imagem.src = urlTemporaria;
  });
}

// Envia UMA foto: reduz, guarda no Storage e anota na tabela
async function enviarFoto(arquivo, legenda, dataFoto, albumId) {
  const blob = await comprimirImagem(arquivo);
  const caminho =
    "galeria/" + Date.now() + "-" + Math.random().toString(36).slice(2, 10) + ".jpg";

  const { error: erroEnvio } = await cliente.storage
    .from("fotos")
    .upload(caminho, blob, { contentType: "image/jpeg", cacheControl: "3600" });

  if (erroEnvio) {
    throw new Error(erroEnvio.message);
  }

  const { data, error: erroSalvar } = await cliente
    .from("galeria")
    .insert({ caminho: caminho, legenda: legenda, data_foto: dataFoto, album_id: albumId })
    .select();

  if (erroSalvar || !data || data.length === 0) {
    // Deu errado ao anotar na tabela: desfaz o envio para não sobrar arquivo perdido
    await cliente.storage.from("fotos").remove([caminho]);
    throw new Error(erroSalvar ? erroSalvar.message : "sem permissão para salvar");
  }
}

// O balde é privado: cada foto precisa de um link temporário (válido por 1 hora)
async function obterLinks(caminhos) {
  const mapa = {};
  if (caminhos.length === 0) return mapa;

  const { data, error } = await cliente.storage.from("fotos").createSignedUrls(caminhos, 3600);
  if (error) {
    throw new Error(error.message);
  }

  data.forEach((link) => {
    if (link.signedUrl) mapa[link.path] = link.signedUrl;
  });
  return mapa;
}

// Monta o quadradinho de UMA foto (com a moldura)
function criarBotaoFoto(foto, url) {
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "foto-item";

  const imagem = document.createElement("img");
  imagem.loading = "lazy"; // só carrega quando aparece na tela
  imagem.alt = foto.legenda || "Foto do casal";
  imagem.addEventListener("load", () => imagem.classList.add("carregada"));
  imagem.src = url;

  botao.appendChild(imagem);
  botao.addEventListener("click", () => abrirVisualizador(foto, url));
  return botao;
}

// Monta o cartão de UM álbum (capa + nome + quantidade)
function criarCartaoAlbum(album, quantidade, urlCapa) {
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "album-card";

  const capa = document.createElement("span");
  capa.className = "album-capa";

  if (urlCapa) {
    const imagem = document.createElement("img");
    imagem.loading = "lazy";
    imagem.alt = "";
    imagem.addEventListener("load", () => imagem.classList.add("carregada"));
    imagem.src = urlCapa;
    capa.appendChild(imagem);
  } else {
    capa.innerHTML = ICONE_FOTO; // álbum vazio: mostra um ícone discreto
  }

  const nome = document.createElement("span");
  nome.className = "album-nome";
  nome.textContent = album.nome;

  const contagem = document.createElement("span");
  contagem.className = "album-qtd";
  contagem.textContent = textoQuantidade(quantidade);

  botao.append(capa, nome, contagem);
  botao.addEventListener("click", () => abrirAlbum(album));
  return botao;
}

// Desenha a galeria na tela, de acordo com o álbum aberto (ou não)
async function desenharGaleria(versao) {
  // 1) Cabeçalho
  if (albumAberto) {
    const total = listaFotos.filter((foto) => foto.album_id === albumAberto.id).length;
    tituloGaleria.textContent = albumAberto.nome;
    subtituloGaleria.textContent = albumAberto.descricao || textoQuantidade(total);
  } else {
    tituloGaleria.textContent = "Galeria de Fotos";
    subtituloGaleria.textContent = "Os dias que queremos guardar";
  }
  barraAlbum.classList.toggle("oculto", !albumAberto);
  botaoNovoAlbum.classList.toggle("oculto", !!albumAberto);

  // 2) Quais fotos aparecem na grade
  const fotosDoAlbum = albumAberto
    ? listaFotos.filter((foto) => foto.album_id === albumAberto.id)
    : [];
  const fotosAvulsas = listaFotos.filter((foto) => foto.album_id === null);
  const fotosDaGrade = albumAberto ? fotosDoAlbum : fotosAvulsas;

  // 3) A capa de cada álbum é a foto mais recente dele
  const capas = {};
  if (!albumAberto) {
    listaAlbuns.forEach((album) => {
      capas[album.id] = listaFotos.find((foto) => foto.album_id === album.id) || null;
    });
  }

  // 4) Pede os links temporários só das fotos que vão aparecer
  const caminhos = fotosDaGrade.map((foto) => foto.caminho);
  Object.values(capas).forEach((capa) => {
    if (capa) caminhos.push(capa.caminho);
  });
  const urls = await obterLinks(caminhos);

  if (versao !== versaoGaleria) return; // chegou um pedido mais novo: abandona este

  // 5) Desenha
  gradeAlbuns.innerHTML = "";
  gradeGaleria.innerHTML = "";

  const mostrarAlbuns = !albumAberto && listaAlbuns.length > 0;
  blocoAlbuns.classList.toggle("oculto", !mostrarAlbuns);

  if (mostrarAlbuns) {
    listaAlbuns.forEach((album) => {
      const quantidade = listaFotos.filter((foto) => foto.album_id === album.id).length;
      const capa = capas[album.id];
      const urlCapa = capa ? urls[capa.caminho] : null;
      gradeAlbuns.appendChild(criarCartaoAlbum(album, quantidade, urlCapa));
    });
  }

  const mostrarFotos = fotosDaGrade.length > 0;
  blocoFotos.classList.toggle("oculto", !mostrarFotos);
  // O título "Fotos avulsas" só faz sentido quando também há álbuns na tela
  tituloFotos.classList.toggle("oculto", !(mostrarAlbuns && mostrarFotos));

  fotosDaGrade.forEach((foto) => {
    const url = urls[foto.caminho];
    if (url) gradeGaleria.appendChild(criarBotaoFoto(foto, url));
  });

  // 6) Mensagem quando não há nada para mostrar
  if (albumAberto && fotosDoAlbum.length === 0) {
    statusGaleria.textContent =
      "Este álbum ainda está vazio. Use “Adicionar fotos” para colocar fotos nele.";
  } else if (!albumAberto && listaAlbuns.length === 0 && fotosAvulsas.length === 0) {
    statusGaleria.textContent =
      "Ainda não há fotos nem álbuns. Que tal criar um álbum ou adicionar a primeira foto?";
  } else {
    statusGaleria.textContent = "";
  }
}

// Redesenha a tela da galeria (sem buscar de novo no banco)
async function atualizarTelaGaleria() {
  versaoGaleria++;
  const minhaVersao = versaoGaleria;

  try {
    await desenharGaleria(minhaVersao);
  } catch (problema) {
    if (minhaVersao === versaoGaleria) {
      statusGaleria.textContent = "Não consegui abrir as fotos: " + problema.message;
    }
  }
}

// Busca álbuns e fotos no banco e desenha tudo
async function carregarGaleria() {
  statusGaleria.textContent = "Carregando...";

  const [respostaAlbuns, respostaFotos] = await Promise.all([
    cliente
      .from("albuns")
      .select("id, nome, descricao")
      .order("nome", { ascending: true }),
    cliente
      .from("galeria")
      .select("id, caminho, legenda, data_foto, album_id")
      .order("data_foto", { ascending: false, nullsFirst: false }) // mais recentes primeiro
      .order("criado_em", { ascending: false }),
  ]);

  if (respostaAlbuns.error) {
    statusGaleria.textContent = "Não consegui carregar os álbuns: " + respostaAlbuns.error.message;
    return;
  }
  if (respostaFotos.error) {
    statusGaleria.textContent = "Não consegui carregar as fotos: " + respostaFotos.error.message;
    return;
  }

  listaAlbuns = respostaAlbuns.data;
  listaFotos = respostaFotos.data;

  // Atualiza o álbum aberto (o nome pode ter mudado; ou ele pode ter sido apagado)
  if (albumAberto) {
    albumAberto = listaAlbuns.find((album) => album.id === albumAberto.id) || null;
  }

  atualizarTelaGaleria();
}

// ---------- Abrir e voltar ----------
function abrirAlbum(album) {
  albumAberto = album;
  window.scrollTo(0, 0);
  atualizarTelaGaleria();
}

document.getElementById("botao-voltar-galeria").addEventListener("click", () => {
  albumAberto = null;
  window.scrollTo(0, 0);
  atualizarTelaGaleria();
});

// ---------- Ver a foto grande ----------
function abrirVisualizador(foto, url) {
  fotoAberta = foto;
  imagemVisualizador.src = url;
  imagemVisualizador.alt = foto.legenda || "Foto do casal";

  legendaVisualizador.textContent = foto.legenda || "";
  legendaVisualizador.classList.toggle("oculto", !foto.legenda);

  dataVisualizador.textContent = foto.data_foto ? formatarData(foto.data_foto) : "";
  dataVisualizador.classList.toggle("oculto", !foto.data_foto);

  modalVisualizador.showModal();
}

document.getElementById("botao-fechar-visualizador").addEventListener("click", () => {
  modalVisualizador.close();
});

document.getElementById("botao-editar-foto").addEventListener("click", () => {
  modalVisualizador.close();
  abrirModalEdicaoFoto(fotoAberta);
});

document.getElementById("botao-excluir-foto").addEventListener("click", () => {
  modalVisualizador.close();
  abrirModalExclusaoFoto(fotoAberta);
});

// ---------- Lista de álbuns dentro da janela da foto ----------
function preencherOpcoesAlbum(idSelecionado) {
  campoGaleriaAlbum.innerHTML = "";
  campoGaleriaAlbum.add(new Option("Sem álbum", ""));
  listaAlbuns.forEach((album) => {
    campoGaleriaAlbum.add(new Option(album.nome, String(album.id)));
  });
  campoGaleriaAlbum.value = idSelecionado ? String(idSelecionado) : "";

  // Se ainda não existe nenhum álbum, não faz sentido mostrar a escolha
  grupoAlbum.classList.toggle("oculto", listaAlbuns.length === 0);
}

// ---------- Janela de ADICIONAR fotos ----------
document.getElementById("botao-nova-foto").addEventListener("click", () => {
  fotoEmEdicao = null;
  formGaleria.reset();
  erroGaleria.textContent = "";
  tituloModalGaleria.textContent = "Novas fotos";
  grupoArquivo.classList.remove("oculto");
  dicaGaleria.classList.remove("oculto");
  campoGaleriaArquivo.required = true;
  // Se estamos dentro de um álbum, as fotos novas já vão para ele
  preencherOpcoesAlbum(albumAberto ? albumAberto.id : null);
  modalGaleria.showModal();
});

// ---------- Janela de EDITAR legenda, data e álbum ----------
function abrirModalEdicaoFoto(foto) {
  fotoEmEdicao = foto;
  formGaleria.reset();
  erroGaleria.textContent = "";
  tituloModalGaleria.textContent = "Editar foto";
  grupoArquivo.classList.add("oculto"); // na edição não se troca o arquivo
  dicaGaleria.classList.add("oculto");
  campoGaleriaArquivo.required = false;
  campoGaleriaLegenda.value = foto.legenda || "";
  campoGaleriaData.value = foto.data_foto || "";
  preencherOpcoesAlbum(foto.album_id);
  modalGaleria.showModal();
}

document.getElementById("botao-cancelar-galeria").addEventListener("click", () => {
  modalGaleria.close();
});

// ---------- SALVAR (adicionar fotos novas ou editar uma existente) ----------
formGaleria.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  erroGaleria.textContent = "";

  const legenda = campoGaleriaLegenda.value.trim() || null;
  const dataFoto = campoGaleriaData.value || null;
  const albumId = campoGaleriaAlbum.value ? Number(campoGaleriaAlbum.value) : null;

  botaoSalvarGaleria.disabled = true;

  // --- Editando uma foto que já existe ---
  if (fotoEmEdicao) {
    botaoSalvarGaleria.textContent = "Salvando...";

    const { data, error } = await cliente
      .from("galeria")
      .update({ legenda: legenda, data_foto: dataFoto, album_id: albumId })
      .eq("id", fotoEmEdicao.id)
      .select();

    botaoSalvarGaleria.disabled = false;
    botaoSalvarGaleria.textContent = "Salvar";

    if (error) {
      erroGaleria.textContent = "Não consegui salvar: " + error.message;
      return;
    }
    if (data.length === 0) {
      erroGaleria.textContent = "Não foi possível salvar. Confira as permissões no Supabase.";
      return;
    }

    modalGaleria.close();
    carregarGaleria();
    return;
  }

  // --- Enviando fotos novas ---
  const arquivos = Array.from(campoGaleriaArquivo.files);

  if (arquivos.length === 0) {
    erroGaleria.textContent = "Escolha pelo menos uma foto.";
    botaoSalvarGaleria.disabled = false;
    return;
  }

  let enviadas = 0;

  for (const arquivo of arquivos) {
    botaoSalvarGaleria.textContent = "Enviando " + (enviadas + 1) + " de " + arquivos.length + "...";

    try {
      await enviarFoto(arquivo, legenda, dataFoto, albumId);
      enviadas++;
    } catch (problema) {
      erroGaleria.textContent =
        "Não consegui enviar “" + arquivo.name + "”: " + problema.message +
        (enviadas > 0 ? " (" + enviadas + " foto(s) já foram enviadas.)" : "");
      break;
    }
  }

  botaoSalvarGaleria.disabled = false;
  botaoSalvarGaleria.textContent = "Salvar";

  if (enviadas > 0) {
    carregarGaleria();
  }
  if (enviadas === arquivos.length) {
    modalGaleria.close();
  }
});

// ---------- EXCLUIR foto (com confirmação) ----------
function abrirModalExclusaoFoto(foto) {
  fotoParaExcluir = foto;
  erroConfirmarFoto.textContent = "";
  modalConfirmarFoto.showModal();
}

document.getElementById("botao-cancelar-exclusao-foto").addEventListener("click", () => {
  modalConfirmarFoto.close();
});

botaoConfirmarExclusaoFoto.addEventListener("click", async () => {
  erroConfirmarFoto.textContent = "";
  botaoConfirmarExclusaoFoto.disabled = true;
  botaoConfirmarExclusaoFoto.textContent = "Excluindo...";

  // 1) Tira da lista (tabela)
  const { data, error } = await cliente
    .from("galeria")
    .delete()
    .eq("id", fotoParaExcluir.id)
    .select();

  if (error || data.length === 0) {
    botaoConfirmarExclusaoFoto.disabled = false;
    botaoConfirmarExclusaoFoto.textContent = "Excluir";
    erroConfirmarFoto.textContent = error
      ? "Não consegui excluir: " + error.message
      : "Não foi possível excluir. Confira as permissões no Supabase.";
    return;
  }

  // 2) Apaga o arquivo da imagem para liberar espaço
  const { error: erroArquivo } = await cliente.storage
    .from("fotos")
    .remove([fotoParaExcluir.caminho]);

  if (erroArquivo) {
    console.warn("A foto saiu da galeria, mas o arquivo não foi apagado:", erroArquivo.message);
  }

  botaoConfirmarExclusaoFoto.disabled = false;
  botaoConfirmarExclusaoFoto.textContent = "Excluir";
  modalConfirmarFoto.close();
  carregarGaleria();
});

// ---------- Janela de CRIAR álbum ----------
botaoNovoAlbum.addEventListener("click", () => {
  albumEmEdicao = null; // null = álbum novo
  formAlbum.reset();
  erroAlbum.textContent = "";
  tituloModalAlbum.textContent = "Novo álbum";
  modalAlbum.showModal();
});

// ---------- Janela de EDITAR álbum (nome e descrição) ----------
document.getElementById("botao-editar-album").addEventListener("click", () => {
  albumEmEdicao = albumAberto;
  erroAlbum.textContent = "";
  tituloModalAlbum.textContent = "Editar álbum";
  campoAlbumNome.value = albumAberto.nome;
  campoAlbumDescricao.value = albumAberto.descricao || "";
  modalAlbum.showModal();
});

document.getElementById("botao-cancelar-album").addEventListener("click", () => {
  modalAlbum.close();
});

// ---------- SALVAR álbum (criar ou editar) ----------
formAlbum.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  erroAlbum.textContent = "";
  botaoSalvarAlbum.disabled = true;
  botaoSalvarAlbum.textContent = "Salvando...";

  const dados = {
    nome: campoAlbumNome.value.trim(),
    descricao: campoAlbumDescricao.value.trim() || null,
  };

  let resposta;
  if (albumEmEdicao) {
    resposta = await cliente
      .from("albuns")
      .update(dados)
      .eq("id", albumEmEdicao.id)
      .select();
  } else {
    resposta = await cliente.from("albuns").insert(dados).select();
  }

  botaoSalvarAlbum.disabled = false;
  botaoSalvarAlbum.textContent = "Salvar";

  if (resposta.error) {
    erroAlbum.textContent = "Não consegui salvar: " + resposta.error.message;
    return;
  }
  if (resposta.data.length === 0) {
    erroAlbum.textContent = "Não foi possível salvar. Confira as permissões no Supabase.";
    return;
  }

  // Álbum recém-criado: já abre ele, pronto para receber fotos
  if (!albumEmEdicao) {
    albumAberto = resposta.data[0];
    window.scrollTo(0, 0);
  }

  modalAlbum.close();
  carregarGaleria();
});

// ---------- EXCLUIR álbum (as fotos NÃO são apagadas) ----------
document.getElementById("botao-excluir-album").addEventListener("click", () => {
  erroConfirmarAlbum.textContent = "";
  textoConfirmarAlbum.textContent =
    "O álbum “" + albumAberto.nome + "” será apagado. As fotos dele não serão apagadas: " +
    "elas voltam para a galeria, sem álbum.";
  modalConfirmarAlbum.showModal();
});

document.getElementById("botao-cancelar-exclusao-album").addEventListener("click", () => {
  modalConfirmarAlbum.close();
});

botaoConfirmarExclusaoAlbum.addEventListener("click", async () => {
  erroConfirmarAlbum.textContent = "";
  botaoConfirmarExclusaoAlbum.disabled = true;
  botaoConfirmarExclusaoAlbum.textContent = "Excluindo...";

  const { data, error } = await cliente
    .from("albuns")
    .delete()
    .eq("id", albumAberto.id)
    .select();

  botaoConfirmarExclusaoAlbum.disabled = false;
  botaoConfirmarExclusaoAlbum.textContent = "Excluir";

  if (error) {
    erroConfirmarAlbum.textContent = "Não consegui excluir: " + error.message;
    return;
  }
  if (data.length === 0) {
    erroConfirmarAlbum.textContent = "Não foi possível excluir. Confira as permissões no Supabase.";
    return;
  }

  albumAberto = null; // volta para a tela principal da galeria
  modalConfirmarAlbum.close();
  window.scrollTo(0, 0);
  carregarGaleria();
});

// =====================================================
// CÁPSULA DO TEMPO (CARTAS COM SENHA)
//
// IMPORTANTE: o texto da carta e a senha nunca são lidos
// direto da tabela. O site só lista a "capa" (título, dica,
// data) e pede o texto à função abrir_carta, que confere
// a senha e a data DENTRO do banco de dados.
// =====================================================
const statusCartas = document.getElementById("cartas-status");
const blocoCartasParaMim = document.getElementById("bloco-cartas-para-mim");
const gradeCartasParaMim = document.getElementById("cartas-para-mim");
const blocoCartasMinhas = document.getElementById("bloco-cartas-minhas");
const gradeCartasMinhas = document.getElementById("cartas-minhas");

// Janela de ver/abrir uma carta
const modalCarta = document.getElementById("modal-carta");
const cartaStatus = document.getElementById("carta-status");
const cartaTitulo = document.getElementById("carta-titulo");
const cartaMeta = document.getElementById("carta-meta");
const cartaDica = document.getElementById("carta-dica");
const formSenhaCarta = document.getElementById("form-senha-carta");
const campoSenhaCarta = document.getElementById("carta-senha");
const erroSenhaCarta = document.getElementById("carta-erro");
const botaoAbrirCarta = document.getElementById("botao-abrir-carta");
const cartaLeitura = document.getElementById("carta-leitura");
const botaoEditarCarta = document.getElementById("botao-editar-carta");
const botaoExcluirCarta = document.getElementById("botao-excluir-carta");
const cartaAcoes = document.getElementById("carta-acoes");

// Janela de escrever/editar uma carta
const modalEscreverCarta = document.getElementById("modal-escrever-carta");
const formCarta = document.getElementById("form-carta");
const tituloModalEscreverCarta = document.getElementById("modal-titulo-escrever-carta");
const campoCartaTitulo = document.getElementById("carta-campo-titulo");
const campoCartaTexto = document.getElementById("carta-campo-texto");
const campoCartaSenha = document.getElementById("carta-campo-senha");
const campoCartaDica = document.getElementById("carta-campo-dica");
const campoCartaData = document.getElementById("carta-campo-data");
const botaoSalvarCarta = document.getElementById("botao-salvar-carta");
const erroCarta = document.getElementById("carta-form-erro");

// Janela de confirmar exclusão da carta
const modalConfirmarCarta = document.getElementById("modal-confirmar-carta");
const textoConfirmarCarta = document.getElementById("confirmar-carta-texto");
const botaoConfirmarExclusaoCarta = document.getElementById("botao-confirmar-exclusao-carta");
const erroConfirmarCarta = document.getElementById("confirmar-carta-erro");

const FUSO_BRASIL = "America/Sao_Paulo";

const ICONE_CADEADO =
  '<svg class="icone" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

// Desenho do envelope (corpo, dobras e aba). As cores ficam no style.css
const SVG_ENVELOPE =
  '<svg class="env-svg" viewBox="0 0 300 200" aria-hidden="true">' +
  '<rect class="env-papel-fundo" x="0.5" y="0.5" width="299" height="199" rx="4"/>' +
  '<path class="env-dobra" d="M1 199 L150 104"/>' +
  '<path class="env-dobra" d="M299 199 L150 104"/>' +
  '<path class="env-aba" d="M1 1 L150 120 L299 1 Z"/>' +
  "</svg>";

// Estrela do selo de cera dourado
const SVG_ESTRELA =
  '<svg viewBox="0 0 24 24" aria-hidden="true">' +
  '<path d="M12 3l1.7 7.3L21 12l-7.3 1.7L12 21l-1.7-7.3L3 12l7.3-1.7z"/></svg>';

let meuIdUsuario = null; // quem está logado agora
let cartaAberta = null;  // carta que está aberta na janela
let cartaEmEdicao = null; // null = estamos escrevendo uma carta nova
let listaCartas = [];     // todas as cartas (a "capa" de cada uma)
let filtroCartas = "todas"; // tipo escolhido no filtro

// Tipos de carta: nome guardado no banco -> texto que aparece na tela
const CATEGORIAS_CARTA = {
  normal: "Carta Normal",
  saudade: "Abra quando sentir saudade",
  triste: "Abra quando estiver triste",
  data_especial: "Abra em uma data especial",
  brigar: "Abra se a gente brigar",
};

const barraFiltroCartas = document.getElementById("filtro-cartas");
const cartaTag = document.getElementById("carta-tag");
const campoCartaCategoria = document.getElementById("carta-campo-categoria");

// Escreve o tipo da carta dentro de uma etiqueta (tag)
// classeBase: "env-tag" (no envelope) ou "leitura-tag" (dentro da carta aberta)
function aplicarTagCategoria(elemento, categoria, classeBase) {
  const chave = CATEGORIAS_CARTA[categoria] ? categoria : "normal";
  elemento.textContent = CATEGORIAS_CARTA[chave];
  elemento.className = classeBase + (chave === "normal" ? " normal" : "");
}

function criarTagCategoria(categoria, classeBase) {
  const tag = document.createElement("span");
  aplicarTagCategoria(tag, categoria, classeBase);
  return tag;
}

// Clique nos botões do filtro (Todas, Saudade, Triste...)
barraFiltroCartas.addEventListener("click", (evento) => {
  const botao = evento.target.closest("[data-filtro]");
  if (!botao) return;

  filtroCartas = botao.dataset.filtro;
  barraFiltroCartas.querySelectorAll("[data-filtro]").forEach((outro) => {
    outro.classList.toggle("ativo", outro === botao);
  });
  desenharCartas();
});

// ---------- Funções de data (sempre no horário de Brasília) ----------

// Devolve "2026-11-24" (ano-mês-dia) no horário de Brasília
function dataBrasil(valor) {
  return new Date(valor).toLocaleDateString("sv-SE", { timeZone: FUSO_BRASIL });
}

// Devolve "24 de novembro de 2026"
function formatarDataCarta(valor) {
  return new Date(valor).toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: FUSO_BRASIL,
  });
}

// Devolve "25 de dezembro" (sem o ano)
function formatarDiaMes(valor) {
  return new Date(valor).toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    timeZone: FUSO_BRASIL,
  });
}

// Devolve "2026"
function formatarAnoCarta(valor) {
  return new Date(valor).toLocaleDateString("pt-BR", {
    year: "numeric",
    timeZone: FUSO_BRASIL,
  });
}

function cartaEstaTrancada(carta) {
  return new Date(carta.abrir_em) > new Date();
}

// Devolve "amanhã" ou "em 12 dias"
function textoPrazo(carta) {
  const [anoHoje, mesHoje, diaHoje] = dataBrasil(new Date()).split("-").map(Number);
  const [anoAbre, mesAbre, diaAbre] = dataBrasil(carta.abrir_em).split("-").map(Number);
  const milissegundos = Date.UTC(anoAbre, mesAbre - 1, diaAbre) - Date.UTC(anoHoje, mesHoje - 1, diaHoje);
  const dias = Math.max(1, Math.round(milissegundos / 86400000));
  return dias === 1 ? "amanhã" : "em " + dias + " dias";
}

// Liberadas primeiro (as mais recentes no topo), depois as trancadas (as que abrem antes primeiro)
function ordenarCartas(lista) {
  const liberadas = lista
    .filter((carta) => !cartaEstaTrancada(carta))
    .sort((a, b) => new Date(b.abrir_em) - new Date(a.abrir_em));
  const trancadas = lista
    .filter((carta) => cartaEstaTrancada(carta))
    .sort((a, b) => new Date(a.abrir_em) - new Date(b.abrir_em));
  return liberadas.concat(trancadas);
}

// ---------- Desenhar a lista (envelopes) ----------
function criarCartaoCarta(carta, indice) {
  const minha = carta.autor_id === meuIdUsuario;
  const trancada = cartaEstaTrancada(carta);
  // Quem escreveu a carta sempre consegue lê-la; só quem recebe fica sem acesso até a data
  const trancadaParaMim = trancada && !minha;

  const envelope = document.createElement("button");
  envelope.type = "button";
  envelope.className = "env " + (trancadaParaMim ? "env-trancada" : "env-disponivel");
  envelope.style.animationDelay = Math.min(indice, 8) * 120 + "ms"; // aparecem um depois do outro

  // Etiqueta (tag) no topo
  envelope.appendChild(criarTagCategoria(carta.categoria, "env-tag"));

  // Papel do envelope
  const papel = document.createElement("div");
  papel.className = "env-papel";
  papel.innerHTML = SVG_ENVELOPE; // desenho fixo, sem texto de usuário

  if (trancadaParaMim) {
    // Véu com desfoque, cadeado e a data em destaque
    const veu = document.createElement("div");
    veu.className = "env-veu";

    const cadeado = document.createElement("span");
    cadeado.innerHTML = ICONE_CADEADO; // desenho fixo

    const rotulo = document.createElement("span");
    rotulo.className = "env-veu-rotulo";
    rotulo.textContent = "Abre em";

    const dia = document.createElement("span");
    dia.className = "env-veu-data";
    dia.textContent = formatarDiaMes(carta.abrir_em);

    const ano = document.createElement("span");
    ano.className = "env-veu-ano";
    ano.textContent = formatarAnoCarta(carta.abrir_em) + " · " + textoPrazo(carta);

    veu.append(cadeado.firstChild, rotulo, dia, ano);
    papel.appendChild(veu);

    envelope.setAttribute("aria-disabled", "true");
    envelope.setAttribute(
      "aria-label",
      "Carta trancada: " + carta.titulo + ". Abre em " + formatarDataCarta(carta.abrir_em)
    );

    // Clicar num envelope trancado só faz ele balançar
    envelope.addEventListener("click", () => {
      envelope.classList.remove("balancar");
      void envelope.offsetWidth; // reinicia a animação
      envelope.classList.add("balancar");
    });
  } else {
    // Selo de cera dourado no centro
    const selo = document.createElement("span");
    selo.className = "env-selo";
    selo.innerHTML = SVG_ESTRELA;
    papel.appendChild(selo);

    envelope.addEventListener("click", () => abrirCartaNaTela(carta));
  }

  envelope.appendChild(papel);

  // Legenda: título, detalhe e dica
  const legenda = document.createElement("div");

  const titulo = document.createElement("h3");
  titulo.className = "env-titulo";
  titulo.textContent = carta.titulo;

  const detalhe = document.createElement("p");
  detalhe.className = "env-detalhe";
  if (minha) {
    detalhe.textContent = trancada
      ? "Escrita por você · será liberada em " + formatarDataCarta(carta.abrir_em)
      : "Escrita por você";
  } else {
    detalhe.textContent = trancada
      ? "Para você"
      : "Para você · liberada em " + formatarDataCarta(carta.abrir_em);
  }

  legenda.append(titulo, detalhe);

  if (carta.dica) {
    const dica = document.createElement("p");
    dica.className = "env-dica";
    dica.textContent = "Dica: " + carta.dica;
    legenda.appendChild(dica);
  }

  envelope.appendChild(legenda);
  return envelope;
}

// Busca as cartas no banco (só a "capa") e desenha
async function carregarCartas() {
  statusCartas.textContent = "Carregando...";

  const { data: sessao } = await cliente.auth.getSession();
  meuIdUsuario = sessao.session ? sessao.session.user.id : null;

  // Pedimos as colunas uma a uma: o texto e a senha não podem ser lidos daqui
  const { data, error } = await cliente
    .from("cartas")
    .select("id, autor_id, titulo, dica, abrir_em, criado_em, categoria");

  if (error) {
    statusCartas.textContent = "Não consegui carregar as cartas: " + error.message;
    return;
  }

  listaCartas = data;
  desenharCartas();
}

// Desenha as cartas na tela, respeitando o tipo escolhido no filtro
function desenharCartas() {
  const visiveis =
    filtroCartas === "todas"
      ? listaCartas
      : listaCartas.filter((carta) => (carta.categoria || "normal") === filtroCartas);

  const paraMim = ordenarCartas(visiveis.filter((carta) => carta.autor_id !== meuIdUsuario));
  const minhas = ordenarCartas(visiveis.filter((carta) => carta.autor_id === meuIdUsuario));

  gradeCartasParaMim.innerHTML = "";
  gradeCartasMinhas.innerHTML = "";

  paraMim.forEach((carta, posicao) => gradeCartasParaMim.appendChild(criarCartaoCarta(carta, posicao)));
  minhas.forEach((carta, posicao) => gradeCartasMinhas.appendChild(criarCartaoCarta(carta, posicao)));

  blocoCartasParaMim.classList.toggle("oculto", paraMim.length === 0);
  blocoCartasMinhas.classList.toggle("oculto", minhas.length === 0);

  // O filtro só aparece quando já existe alguma carta
  barraFiltroCartas.classList.toggle("oculto", listaCartas.length === 0);

  if (listaCartas.length === 0) {
    statusCartas.textContent = "Ainda não há cartas. Que tal escrever a primeira?";
  } else if (visiveis.length === 0) {
    statusCartas.textContent = "Nenhuma carta deste tipo por enquanto.";
  } else {
    statusCartas.textContent = "";
  }
}

// ---------- Abrir uma carta ----------

// Pergunta ao banco se esta senha abre esta carta
async function pedirConteudoCarta(id, senha) {
  const { data, error } = await cliente.rpc("abrir_carta", { p_id: id, p_senha: senha });
  if (error) {
    throw new Error(error.message);
  }
  return data; // { ok: true, conteudo: "..." } ou { ok: false, motivo: "..." }
}

// Mostra o texto da carta na janela
function mostrarLeituraCarta(conteudo) {
  const minha = cartaAberta.autor_id === meuIdUsuario;

  cartaAberta.conteudo = conteudo;
  cartaLeitura.textContent = conteudo;
  cartaLeitura.classList.remove("oculto");
  formSenhaCarta.classList.add("oculto");
  cartaAcoes.classList.remove("oculto");

  cartaMeta.textContent =
    "Escrita em " + formatarDataCarta(cartaAberta.criado_em) +
    (minha && cartaEstaTrancada(cartaAberta)
      ? " · Será liberada em " + formatarDataCarta(cartaAberta.abrir_em)
      : "");

  // Só quem escreveu pode editar ou excluir
  botaoEditarCarta.classList.toggle("oculto", !minha);
  botaoExcluirCarta.classList.toggle("oculto", !minha);
}

async function abrirCartaNaTela(carta) {
  const minha = carta.autor_id === meuIdUsuario;
  const trancada = cartaEstaTrancada(carta);

  cartaAberta = { ...carta, conteudo: null };

  // Começa com tudo "limpo"
  erroSenhaCarta.textContent = "";
  campoSenhaCarta.value = "";
  cartaLeitura.classList.add("oculto");
  cartaLeitura.textContent = "";
  formSenhaCarta.classList.add("oculto");
  botaoEditarCarta.classList.add("oculto");
  botaoExcluirCarta.classList.add("oculto");
  cartaAcoes.classList.remove("oculto");

  cartaTitulo.textContent = carta.titulo;
  aplicarTagCategoria(cartaTag, carta.categoria, "leitura-tag");
  cartaStatus.textContent = minha ? "Escrita por você" : trancada ? "Trancada" : "Carta para você";

  cartaDica.textContent = carta.dica ? "Dica: " + carta.dica : "";
  cartaDica.classList.toggle("oculto", !carta.dica);

  if (minha) {
    // Quem escreveu lê sem senha
    cartaMeta.textContent = "Abrindo...";
    modalCarta.showModal();
    try {
      const resultado = await pedirConteudoCarta(carta.id, "");
      if (resultado.ok) {
        mostrarLeituraCarta(resultado.conteudo);
      } else {
        cartaMeta.textContent = "Não consegui abrir a carta.";
      }
    } catch (problema) {
      cartaMeta.textContent = "Não consegui abrir a carta: " + problema.message;
    }
    return;
  }

  if (trancada) {
    cartaMeta.textContent =
      "Esta carta só será liberada em " + formatarDataCarta(carta.abrir_em) +
      " (" + textoPrazo(carta) + "). Até lá, ela fica trancada.";
    modalCarta.showModal();
    return;
  }

  // Liberada, mas precisa da senha
  cartaMeta.textContent = "Digite a senha para ler esta carta.";
  formSenhaCarta.classList.remove("oculto");
  cartaAcoes.classList.add("oculto"); // o botão "Cancelar" do formulário já fecha a janela
  modalCarta.showModal();
  campoSenhaCarta.focus();
}

formSenhaCarta.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  erroSenhaCarta.textContent = "";
  botaoAbrirCarta.disabled = true;
  botaoAbrirCarta.textContent = "Abrindo...";

  try {
    const resultado = await pedirConteudoCarta(cartaAberta.id, campoSenhaCarta.value);

    if (resultado.ok) {
      mostrarLeituraCarta(resultado.conteudo);
      return;
    }

    if (resultado.motivo === "senha_incorreta") {
      erroSenhaCarta.textContent = "Senha incorreta. Releia a dica e tente de novo.";
    } else if (resultado.motivo === "trancada") {
      erroSenhaCarta.textContent = "Esta carta ainda está trancada.";
    } else {
      erroSenhaCarta.textContent = "Não encontrei esta carta.";
    }
    campoSenhaCarta.value = "";
    campoSenhaCarta.focus();
  } catch (problema) {
    erroSenhaCarta.textContent = "Não consegui abrir: " + problema.message;
  } finally {
    botaoAbrirCarta.disabled = false;
    botaoAbrirCarta.textContent = "Abrir carta";
  }
});

document.getElementById("botao-cancelar-senha-carta").addEventListener("click", () => {
  modalCarta.close();
});

document.getElementById("botao-fechar-carta").addEventListener("click", () => {
  modalCarta.close();
});

// Ao fechar a janela, apaga o texto da tela
modalCarta.addEventListener("close", () => {
  cartaLeitura.textContent = "";
  campoSenhaCarta.value = "";
});

// ---------- Escrever uma carta nova ----------
document.getElementById("botao-nova-carta").addEventListener("click", () => {
  cartaEmEdicao = null; // null = carta nova
  formCarta.reset();
  erroCarta.textContent = "";
  tituloModalEscreverCarta.textContent = "Nova carta";
  campoCartaSenha.required = true;
  campoCartaSenha.placeholder = "A senha que quem receber vai digitar";
  campoCartaData.value = dataBrasil(new Date()); // sugestão: hoje
  modalEscreverCarta.showModal();
});

// ---------- Editar uma carta (só a sua) ----------
botaoEditarCarta.addEventListener("click", () => {
  cartaEmEdicao = cartaAberta;
  modalCarta.close();

  formCarta.reset();
  erroCarta.textContent = "";
  tituloModalEscreverCarta.textContent = "Editar carta";
  campoCartaTitulo.value = cartaEmEdicao.titulo;
  campoCartaTexto.value = cartaEmEdicao.conteudo || "";
  campoCartaDica.value = cartaEmEdicao.dica || "";
  campoCartaData.value = dataBrasil(cartaEmEdicao.abrir_em);
  campoCartaCategoria.value = cartaEmEdicao.categoria || "normal";
  campoCartaSenha.required = false;
  campoCartaSenha.placeholder = "Deixe em branco para manter a senha atual";
  modalEscreverCarta.showModal();
});

document.getElementById("botao-cancelar-carta").addEventListener("click", () => {
  modalEscreverCarta.close();
});

// ---------- SALVAR (carta nova ou editada) ----------
formCarta.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  erroCarta.textContent = "";
  botaoSalvarCarta.disabled = true;
  botaoSalvarCarta.textContent = "Salvando...";

  // A carta abre à meia-noite do dia escolhido, no horário de Brasília (-03:00)
  const abrirEm = campoCartaData.value + "T00:00:00-03:00";
  const dica = campoCartaDica.value.trim() || null;
  const senha = campoCartaSenha.value.trim();

  let resposta;
  if (cartaEmEdicao) {
    resposta = await cliente.rpc("editar_carta", {
      p_id: cartaEmEdicao.id,
      p_titulo: campoCartaTitulo.value.trim(),
      p_conteudo: campoCartaTexto.value,
      p_dica: dica,
      p_abrir_em: abrirEm,
      p_nova_senha: senha || null, // vazio = mantém a senha atual
      p_categoria: campoCartaCategoria.value,
    });
  } else {
    resposta = await cliente.rpc("criar_carta", {
      p_titulo: campoCartaTitulo.value.trim(),
      p_conteudo: campoCartaTexto.value,
      p_senha: senha,
      p_dica: dica,
      p_abrir_em: abrirEm,
      p_categoria: campoCartaCategoria.value,
    });
  }

  botaoSalvarCarta.disabled = false;
  botaoSalvarCarta.textContent = "Salvar";

  if (resposta.error) {
    // As mensagens do banco já vêm em português (ex.: "A senha precisa ter pelo menos 3 caracteres.")
    erroCarta.textContent = resposta.error.message;
    return;
  }

  modalEscreverCarta.close();
  carregarCartas();
});

// ---------- EXCLUIR carta (com confirmação) ----------
botaoExcluirCarta.addEventListener("click", () => {
  modalCarta.close();
  erroConfirmarCarta.textContent = "";
  textoConfirmarCarta.textContent =
    "“" + cartaAberta.titulo + "” será apagada para sempre. Essa ação não pode ser desfeita.";
  modalConfirmarCarta.showModal();
});

document.getElementById("botao-cancelar-exclusao-carta").addEventListener("click", () => {
  modalConfirmarCarta.close();
});

botaoConfirmarExclusaoCarta.addEventListener("click", async () => {
  erroConfirmarCarta.textContent = "";
  botaoConfirmarExclusaoCarta.disabled = true;
  botaoConfirmarExclusaoCarta.textContent = "Excluindo...";

  // select("id"): pedimos só o id de volta (as outras colunas são protegidas)
  const { data, error } = await cliente
    .from("cartas")
    .delete()
    .eq("id", cartaAberta.id)
    .select("id");

  botaoConfirmarExclusaoCarta.disabled = false;
  botaoConfirmarExclusaoCarta.textContent = "Excluir";

  if (error) {
    erroConfirmarCarta.textContent = "Não consegui excluir: " + error.message;
    return;
  }
  if (data.length === 0) {
    erroConfirmarCarta.textContent = "Não foi possível excluir. Só quem escreveu a carta pode apagá-la.";
    return;
  }

  modalConfirmarCarta.close();
  carregarCartas();
});

// Selo de cera dourado no alto da carta aberta
document.getElementById("carta-selo").innerHTML = SVG_ESTRELA;

// Clicar fora do papel também fecha a carta
modalCarta.addEventListener("click", (evento) => {
  if (evento.target === modalCarta) {
    modalCarta.close();
  }
});

// =====================================================
// FOTO PRINCIPAL (página inicial)
// O arquivo fica no balde "fotos" (privado) e o caminho dele
// fica guardado na tabela site_settings, na chave "foto_principal".
// =====================================================
const fotoPrincipalMoldura = document.getElementById("foto-principal-moldura");
const fotoPrincipalImg = document.getElementById("foto-principal-img");
const fotoPrincipalPlaceholder = document.getElementById("foto-principal-placeholder");
const fotoPrincipalStatus = document.getElementById("foto-principal-status");
const fotoPrincipalArquivo = document.getElementById("foto-principal-arquivo");
const botaoTrocarFotoPrincipal = document.getElementById("botao-trocar-foto-principal");

let fotoPrincipalCaminho = null; // caminho do arquivo que está na tela
let fotoPrincipalHora = 0;       // quando o link temporário foi pedido

// Volta para o quadro cinza ("Nossa foto principal")
function mostrarFotoPrincipalVazia() {
  fotoPrincipalCaminho = null;
  fotoPrincipalHora = 0;
  fotoPrincipalImg.removeAttribute("src");
  fotoPrincipalMoldura.classList.add("oculto");
  fotoPrincipalPlaceholder.classList.remove("oculto");
  botaoTrocarFotoPrincipal.textContent = "Escolher foto";
}

// Descobre qual é a foto principal e mostra na tela
async function carregarFotoPrincipal(forcar = false) {
  const { data: sessao } = await cliente.auth.getSession();
  if (!sessao.session) return; // ninguém logado: não busca nada

  const { data, error } = await cliente
    .from("site_settings")
    .select("valor")
    .eq("chave", "foto_principal")
    .maybeSingle(); // pode não existir ainda (nenhuma foto escolhida)

  if (error) {
    fotoPrincipalStatus.textContent = "Não consegui carregar a foto principal: " + error.message;
    return;
  }

  const caminho = data && data.valor ? data.valor : null;

  if (!caminho) {
    mostrarFotoPrincipalVazia();
    return;
  }

  // Se já está na tela e o link ainda vale, não precisa buscar de novo
  const linkAindaValido = Date.now() - fotoPrincipalHora < 40 * 60 * 1000;
  if (!forcar && caminho === fotoPrincipalCaminho && linkAindaValido) return;

  // O balde é privado: pedimos um link temporário (1 hora)
  const { data: link, error: erroLink } = await cliente.storage
    .from("fotos")
    .createSignedUrl(caminho, 3600);

  if (erroLink || !link) {
    fotoPrincipalStatus.textContent =
      "Não consegui abrir a foto principal: " + (erroLink ? erroLink.message : "arquivo não encontrado");
    return;
  }

  fotoPrincipalCaminho = caminho;
  fotoPrincipalHora = Date.now();
  fotoPrincipalStatus.textContent = "";

  fotoPrincipalImg.onload = () => {
    fotoPrincipalMoldura.classList.remove("oculto");
    fotoPrincipalPlaceholder.classList.add("oculto");
  };
  fotoPrincipalImg.onerror = () => {
    fotoPrincipalStatus.textContent = "Não consegui abrir a foto principal.";
  };
  fotoPrincipalImg.src = link.signedUrl;
  botaoTrocarFotoPrincipal.textContent = "Trocar foto";
}

// O botão só "clica" no seletor de arquivo (que fica escondido)
botaoTrocarFotoPrincipal.addEventListener("click", () => {
  fotoPrincipalArquivo.click();
});

// Quando uma foto é escolhida: reduz, envia, anota e atualiza a tela
fotoPrincipalArquivo.addEventListener("change", async () => {
  const arquivo = fotoPrincipalArquivo.files[0];
  fotoPrincipalArquivo.value = ""; // permite escolher o mesmo arquivo outra vez depois
  if (!arquivo) return;

  fotoPrincipalStatus.textContent = "Enviando foto...";
  botaoTrocarFotoPrincipal.disabled = true;

  const novoCaminho =
    "principal/" + Date.now() + "-" + Math.random().toString(36).slice(2, 10) + ".jpg";

  try {
    // 1) Descobre qual era a foto anterior (para apagar depois e liberar espaço)
    const { data: atual } = await cliente
      .from("site_settings")
      .select("valor")
      .eq("chave", "foto_principal")
      .maybeSingle();
    const caminhoAntigo = atual && atual.valor ? atual.valor : null;

    // 2) Reduz e envia a foto nova
    const blob = await comprimirImagem(arquivo);
    const { error: erroEnvio } = await cliente.storage
      .from("fotos")
      .upload(novoCaminho, blob, { contentType: "image/jpeg", cacheControl: "3600" });

    if (erroEnvio) {
      throw new Error(erroEnvio.message);
    }

    // 3) Anota o novo caminho (cria a linha se não existir, ou atualiza)
    const { data, error: erroSalvar } = await cliente
      .from("site_settings")
      .upsert({ chave: "foto_principal", valor: novoCaminho }, { onConflict: "chave" })
      .select();

    if (erroSalvar || !data || data.length === 0) {
      await cliente.storage.from("fotos").remove([novoCaminho]); // desfaz o envio
      throw new Error(erroSalvar ? erroSalvar.message : "sem permissão para salvar");
    }

    // 4) Apaga a foto antiga (se havia) e mostra a nova
    if (caminhoAntigo) {
      await cliente.storage.from("fotos").remove([caminhoAntigo]);
    }
    await carregarFotoPrincipal(true);
    fotoPrincipalStatus.textContent = "";
  } catch (problema) {
    fotoPrincipalStatus.textContent = "Não consegui trocar a foto: " + problema.message;
  } finally {
    botaoTrocarFotoPrincipal.disabled = false;
  }
});

// Carrega a foto quando alguém entra; limpa quando sai
cliente.auth.onAuthStateChange((evento, sessao) => {
  if (sessao) {
    // setTimeout evita travar a biblioteca do Supabase dentro deste "vigia"
    setTimeout(() => carregarFotoPrincipal(), 0);
  } else {
    mostrarFotoPrincipalVazia();
    fotoPrincipalStatus.textContent = "";
  }
});

// ---------- Clicar fora de qualquer janela fecha ela ----------
document.querySelectorAll("dialog.modal").forEach((modal) => {
  modal.addEventListener("click", (evento) => {
    if (evento.target === modal) {
      modal.close();
    }
  });
});

// =====================================================
// CAIXINHA DE DESABAFO
// Sem comentários de texto: só reações com emojis.
// =====================================================

// O banco guarda a palavra (chave); aqui ela vira emoji
const REACOES_DESABAFO = [
  // amor
  { chave: "amor", emoji: "❤️", nome: "Amor" },
  { chave: "apaixonado", emoji: "🥰", nome: "Apaixonado" },
  { chave: "amei", emoji: "😍", nome: "Amei" },
  { chave: "beijo", emoji: "😘", nome: "Beijo" },
  { chave: "abraco", emoji: "🤗", nome: "Abraço" },
  { chave: "coracao_partido", emoji: "💔", nome: "Coração partido" },
  // riso e alegria
  { chave: "rindo", emoji: "😂", nome: "Risos" },
  { chave: "gargalhada", emoji: "🤣", nome: "Gargalhada" },
  { chave: "sorriso", emoji: "😊", nome: "Sorriso" },
  { chave: "piscadinha", emoji: "😉", nome: "Piscadinha" },
  { chave: "festa", emoji: "🥳", nome: "Festa" },
  { chave: "aliviado", emoji: "😌", nome: "Aliviado" },
  // raiva
  { chave: "irritado", emoji: "😡", nome: "Raiva" },
  { chave: "furioso", emoji: "🤬", nome: "Muito irritado" },
  { chave: "zangado", emoji: "😠", nome: "Zangado" },
  { chave: "diabinho", emoji: "😈", nome: "Travesso" },
  // tédio e cansaço
  { chave: "olha", emoji: "🙄", nome: "Olha isso" },
  { chave: "tedio", emoji: "😴", nome: "Tédio" },
  { chave: "cansado", emoji: "😩", nome: "Cansado" },
  { chave: "enjoado", emoji: "🤢", nome: "Eca" },
  // tristeza
  { chave: "choro", emoji: "😭", nome: "Chorando" },
  { chave: "triste", emoji: "😢", nome: "Triste" },
  { chave: "desculpa", emoji: "🥺", nome: "Desculpa" },
  { chave: "vergonha", emoji: "😳", nome: "Vergonha" },
  // surpresa
  { chave: "surpreso", emoji: "😮", nome: "Surpreso" },
  { chave: "chocado", emoji: "🤯", nome: "Chocado" },
  { chave: "pensativo", emoji: "🤔", nome: "Pensando" },
  { chave: "pipoca", emoji: "🍿", nome: "Assistindo a DR" },
  { chave: "caveira", emoji: "💀", nome: "Morri" },
  // gestos e coisas
  { chave: "palmas", emoji: "👏", nome: "Palmas" },
  { chave: "joinha", emoji: "👍", nome: "Joinha" },
  { chave: "joinha_nao", emoji: "👎", nome: "Não curti" },
  { chave: "forca", emoji: "💪", nome: "Força" },
  { chave: "reza", emoji: "🙏", nome: "Por favor" },
  { chave: "fogo", emoji: "🔥", nome: "Fogo" },
  { chave: "estrela", emoji: "⭐", nome: "Estrela" },
  { chave: "brilho", emoji: "✨", nome: "Brilho" },
  { chave: "flor", emoji: "🌹", nome: "Flor" },
  { chave: "presente", emoji: "🎁", nome: "Presente" },
  { chave: "cafe", emoji: "☕", nome: "Café" },
];

const listaDesabafosEl = document.getElementById("lista-desabafos");
const statusDesabafos = document.getElementById("desabafos-status");
const modalDesabafo = document.getElementById("modal-desabafo");
const formDesabafo = document.getElementById("form-desabafo");
const campoDesabafoTexto = document.getElementById("desabafo-campo-texto");
const campoDesabafoTitulo = document.getElementById("desabafo-campo-titulo");
const erroDesabafo = document.getElementById("desabafo-form-erro");
const botaoSalvarDesabafo = document.getElementById("botao-salvar-desabafo");
const modalConfirmarDesabafo = document.getElementById("modal-confirmar-desabafo");
const erroConfirmarDesabafo = document.getElementById("confirmar-desabafo-erro");

let listaDesabafos = [];
let listaReacoesDesabafo = [];
let meuIdDesabafo = null;
let desabafoParaExcluir = null;

// Busca desabafos e reações no banco e desenha
async function carregarDesabafos() {
  statusDesabafos.textContent = "Carregando...";

  const { data: sessao } = await cliente.auth.getSession();
  meuIdDesabafo = sessao.session ? sessao.session.user.id : null;

  const respostaDesabafos = await cliente
    .from("desabafos")
    .select("id, titulo, texto, autor_id, autor_email, resolvido, criado_em")
    .order("criado_em", { ascending: false });

  if (respostaDesabafos.error) {
    statusDesabafos.textContent = "Não consegui carregar: " + respostaDesabafos.error.message;
    return;
  }

  const respostaReacoes = await cliente
    .from("desabafo_reacoes")
    .select("desabafo_id, user_id, emoji");

  if (respostaReacoes.error) {
    statusDesabafos.textContent = "Não consegui carregar as reações: " + respostaReacoes.error.message;
    return;
  }

  listaDesabafos = respostaDesabafos.data;
  listaReacoesDesabafo = respostaReacoes.data;
  desenharDesabafos();
}

function formatarDataDesabafo(valor) {
  return new Date(valor).toLocaleString("pt-BR", {
    timeZone: FUSO_BRASIL,
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function desenharDesabafos() {
  listaDesabafosEl.innerHTML = "";

  fecharPainelReacoes();
  listaDesabafos.forEach((desabafo) => {
    listaDesabafosEl.appendChild(criarCartaoDesabafo(desabafo, true));
  });

  statusDesabafos.textContent =
    listaDesabafos.length === 0 ? "A caixinha está vazia. Que bom, ou será que não?" : "";
}

// Troca o e-mail pelo nome. O e-mail do Patrick é o único que precisa
// estar aqui; qualquer outro e-mail (o da Luanna) aparece como "Luanna".
const EMAIL_PATRICK = "patrickcauaprincipal1@gmail.com";

function nomeDoAutor(email) {
  return (email || "").trim().toLowerCase() === EMAIL_PATRICK ? "Patrick" : "Luanna";
}

// Inclinações leves e fixas: cada sticker sempre cai no mesmo ângulo
const GIROS_STICKER = [-5, 3, -2, 5, -4, 2, 4, -3];

function criarCartaoDesabafo(desabafo, animar) {
  const souAutor = desabafo.autor_id === meuIdDesabafo;

  // Container principal (position: relative no CSS)
  const cartao = document.createElement("article");
  cartao.className =
    "desabafo" + (desabafo.resolvido ? " resolvido" : "") + (animar ? "" : " sem-entrada");
  cartao.dataset.desabafoId = desabafo.id;

  // Stickers: ficam "colados" no canto superior direito
  cartao.appendChild(criarAreaStickers(desabafo));

  // Selo de carimbo (só aparece com a classe .resolvido)
  const selo = document.createElement("span");
  selo.className = "desabafo-selo";
  selo.textContent = "Resolvido";
  cartao.appendChild(selo);

  // Cabeçalho: título (opcional) + linha de metadados
  const cabecalho = document.createElement("header");
  cabecalho.className = "desabafo-cabecalho";
  if (desabafo.titulo) {
    const titulo = document.createElement("h3");
    titulo.className = "desabafo-titulo";
    titulo.textContent = desabafo.titulo;
    cabecalho.appendChild(titulo);
  }
  const meta = document.createElement("p");
  meta.className = "desabafo-meta";
  const autor = document.createElement("span");
  autor.textContent = nomeDoAutor(desabafo.autor_email) + (souAutor ? " (você)" : "");
  const data = document.createElement("time");
  data.dateTime = desabafo.criado_em;
  data.textContent = formatarDataDesabafo(desabafo.criado_em);
  meta.append(autor, data);
  cabecalho.appendChild(meta);

  // Corpo (textContent: nada que alguém escreva vira código)
  const texto = document.createElement("p");
  texto.className = "desabafo-texto";
  texto.textContent = desabafo.texto;

  cartao.append(cabecalho, texto);

  // Rodapé com as ações: só para quem escreveu
  if (souAutor) {
    const divisor = document.createElement("hr");
    divisor.className = "desabafo-divisor";

    const rodape = document.createElement("footer");
    rodape.className = "desabafo-rodape";
    const acoes = document.createElement("div");
    acoes.className = "desabafo-acoes";
    acoes.append(
      criarBotaoAcao(desabafo.resolvido ? "Reabrir" : "Marcar como resolvido", "", () =>
        alternarResolvido(desabafo)
      ),
      criarBotaoAcao("Excluir", "perigo", () => abrirExclusaoDesabafo(desabafo))
    );
    rodape.appendChild(acoes);
    cartao.append(divisor, rodape);
  }

  return cartao;
}

// Monta a área de stickers: botão "Adicionar reação" + um sticker para cada emoji usado
function criarAreaStickers(desabafo) {
  const area = document.createElement("div");
  area.className = "desabafo-stickers";

  // Botão de adicionar reação (carinha sorridente)
  const botaoNovo = document.createElement("button");
  botaoNovo.type = "button";
  botaoNovo.className = "sticker-novo";
  botaoNovo.title = "Adicionar reação";
  botaoNovo.setAttribute("aria-label", "Adicionar reação");
  botaoNovo.setAttribute("aria-haspopup", "dialog");
  botaoNovo.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="9" cy="10.2" r="1" fill="currentColor"/><circle cx="15" cy="10.2" r="1" fill="currentColor"/><path d="M8.5 14c1 1.5 2.1 2.2 3.5 2.2s2.5-.7 3.5-2.2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg><span class="sticker-novo-mais" aria-hidden="true">+</span>';
  botaoNovo.addEventListener("click", (evento) => {
    evento.stopPropagation();
    alternarPainelReacoes(desabafo, botaoNovo);
  });
  area.appendChild(botaoNovo);

  // Um sticker por emoji, do mais usado para o menos usado
  const doDesabafo = listaReacoesDesabafo.filter((r) => r.desabafo_id === desabafo.id);
  REACOES_DESABAFO.map((reacao, posicao) => ({
    reacao: reacao,
    posicao: posicao,
    total: doDesabafo.filter((r) => r.emoji === reacao.chave).length,
  }))
    .filter((item) => item.total > 0)
    .sort((a, b) => b.total - a.total || a.posicao - b.posicao)
    .forEach(({ reacao, posicao, total }) => {
      const minha = doDesabafo.some((r) => r.emoji === reacao.chave && r.user_id === meuIdDesabafo);

      const sticker = document.createElement("button");
      sticker.type = "button";
      sticker.className = "sticker" + (minha ? " minha" : "");
      sticker.style.setProperty("--giro", GIROS_STICKER[posicao % GIROS_STICKER.length] + "deg");
      sticker.setAttribute("aria-pressed", minha ? "true" : "false");
      sticker.setAttribute(
        "aria-label",
        reacao.nome + ": " + total + (minha ? ". Clique para remover a sua" : ". Clique para reagir também")
      );
      sticker.title = reacao.nome + (minha ? " (clique para remover a sua)" : " (clique para reagir também)");

      const emoji = document.createElement("span");
      emoji.className = "sticker-emoji";
      emoji.textContent = reacao.emoji;
      const contador = document.createElement("span");
      contador.className = "sticker-conta";
      contador.textContent = total;
      sticker.append(emoji, contador);

      // Clicar no sticker: remove a sua reação (se já era sua) ou cola a sua junto
      sticker.addEventListener("click", () => alternarReacao(desabafo, reacao.chave));
      area.appendChild(sticker);
    });

  return area;
}

// Troca só o cartão que mudou (sem recarregar a lista inteira nem repetir a animação de entrada)
function redesenharCartaoDesabafo(desabafoId) {
  const desabafo = listaDesabafos.find((d) => d.id === desabafoId);
  const atual = [...listaDesabafosEl.children].find((el) => el.dataset.desabafoId === desabafoId);
  if (desabafo && atual) {
    atual.replaceWith(criarCartaoDesabafo(desabafo, false));
  }
}

// ---------- Painel flutuante de emojis ----------
const painelReacoes = document.getElementById("painel-reacoes");
const gradePainelReacoes = document.getElementById("painel-reacoes-grade");
let painelDesabafo = null; // desabafo para o qual o painel está aberto
let painelAncora = null; // botão "Adicionar reação" que abriu o painel

// Os 40 botões são criados uma única vez
REACOES_DESABAFO.forEach((reacao) => {
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "painel-emoji";
  botao.textContent = reacao.emoji;
  botao.title = reacao.nome;
  botao.setAttribute("aria-label", reacao.nome);
  botao.dataset.chave = reacao.chave;
  botao.addEventListener("click", () => {
    const desabafo = painelDesabafo;
    fecharPainelReacoes();
    if (desabafo) {
      alternarReacao(desabafo, reacao.chave);
    }
  });
  gradePainelReacoes.appendChild(botao);
});

function fecharPainelReacoes() {
  painelReacoes.classList.add("oculto");
  painelDesabafo = null;
  painelAncora = null;
}

function posicionarPainelReacoes() {
  if (!painelAncora) return;
  const ancora = painelAncora.getBoundingClientRect();
  const largura = painelReacoes.offsetWidth;
  const altura = painelReacoes.offsetHeight;
  const margem = 8;

  // Alinha a borda direita do painel com a do botão e não deixa sair da tela
  let esquerda = ancora.right - largura;
  esquerda = Math.max(margem, Math.min(esquerda, window.innerWidth - largura - margem));

  // Abre embaixo do botão; se não couber, abre em cima
  let topo = ancora.bottom + 8;
  if (topo + altura > window.innerHeight - margem) {
    topo = Math.max(margem, ancora.top - altura - 8);
  }

  painelReacoes.style.left = esquerda + "px";
  painelReacoes.style.top = topo + "px";
}

function alternarPainelReacoes(desabafo, botaoAncora) {
  // Clicar de novo no mesmo botão fecha o painel
  if (painelAncora === botaoAncora && !painelReacoes.classList.contains("oculto")) {
    fecharPainelReacoes();
    return;
  }

  painelDesabafo = desabafo;
  painelAncora = botaoAncora;

  // Marca no painel os emojis com os quais você já reagiu neste desabafo
  const minhas = listaReacoesDesabafo
    .filter((r) => r.desabafo_id === desabafo.id && r.user_id === meuIdDesabafo)
    .map((r) => r.emoji);
  gradePainelReacoes.querySelectorAll(".painel-emoji").forEach((botao) => {
    botao.setAttribute("aria-pressed", minhas.includes(botao.dataset.chave) ? "true" : "false");
  });

  painelReacoes.classList.remove("oculto");
  posicionarPainelReacoes();
}

// Fecha ao clicar fora, ao apertar Esc, ao rolar a página ou ao girar/redimensionar a tela
document.addEventListener("click", (evento) => {
  if (!painelReacoes.classList.contains("oculto") && !painelReacoes.contains(evento.target)) {
    fecharPainelReacoes();
  }
});
document.addEventListener("keydown", (evento) => {
  if (evento.key === "Escape" && !painelReacoes.classList.contains("oculto")) {
    const ancora = painelAncora;
    fecharPainelReacoes();
    if (ancora) ancora.focus();
  }
});
window.addEventListener("scroll", fecharPainelReacoes, { passive: true });
window.addEventListener("resize", fecharPainelReacoes);

// ---------- Salvar / remover a reação ----------
const reacoesPendentes = new Set();

async function alternarReacao(desabafo, chave) {
  const marca = desabafo.id + ":" + chave;
  if (reacoesPendentes.has(marca)) return; // ignora cliques repetidos enquanto salva
  reacoesPendentes.add(marca);

  const jaReagi = listaReacoesDesabafo.some(
    (r) => r.desabafo_id === desabafo.id && r.user_id === meuIdDesabafo && r.emoji === chave
  );
  const minhaReacao = { desabafo_id: desabafo.id, user_id: meuIdDesabafo, emoji: chave };
  const mesma = (r) =>
    r.desabafo_id === desabafo.id && r.user_id === meuIdDesabafo && r.emoji === chave;

  // 1) Atualiza a tela na hora
  if (jaReagi) {
    listaReacoesDesabafo = listaReacoesDesabafo.filter((r) => !mesma(r));
  } else {
    listaReacoesDesabafo.push(minhaReacao);
  }
  redesenharCartaoDesabafo(desabafo.id);

  // 2) Salva no banco
  let erro;
  if (jaReagi) {
    const resposta = await cliente
      .from("desabafo_reacoes")
      .delete()
      .eq("desabafo_id", desabafo.id)
      .eq("user_id", meuIdDesabafo)
      .eq("emoji", chave);
    erro = resposta.error;
  } else {
    const resposta = await cliente
      .from("desabafo_reacoes")
      .insert({ desabafo_id: desabafo.id, emoji: chave });
    erro = resposta.error;
    if (erro && erro.code === "23505") erro = null; // já existia: tudo certo
  }

  // 3) Se o banco recusou, desfaz o que foi mostrado
  if (erro) {
    if (jaReagi) {
      listaReacoesDesabafo.push(minhaReacao);
    } else {
      listaReacoesDesabafo = listaReacoesDesabafo.filter((r) => !mesma(r));
    }
    redesenharCartaoDesabafo(desabafo.id);
    statusDesabafos.textContent = "Não consegui salvar a reação: " + erro.message;
  } else {
    statusDesabafos.textContent = "";
  }

  reacoesPendentes.delete(marca);
}

// Marcar / desmarcar como resolvido (só o autor consegue)
async function alternarResolvido(desabafo) {
  const { data, error } = await cliente
    .from("desabafos")
    .update({ resolvido: !desabafo.resolvido })
    .eq("id", desabafo.id)
    .select("id");

  if (error || !data || data.length === 0) {
    statusDesabafos.textContent = "Não consegui atualizar: " + (error ? error.message : "sem permissão");
    return;
  }
  await carregarDesabafos();
}

// ---------- Novo desabafo ----------
document.getElementById("botao-novo-desabafo").addEventListener("click", () => {
  formDesabafo.reset();
  erroDesabafo.textContent = "";
  modalDesabafo.showModal();
});

document.getElementById("botao-cancelar-desabafo").addEventListener("click", () => {
  modalDesabafo.close();
});

formDesabafo.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  erroDesabafo.textContent = "";

  const texto = campoDesabafoTexto.value.trim();
  if (!texto) {
    erroDesabafo.textContent = "Escreva alguma coisa antes de publicar.";
    return;
  }

  botaoSalvarDesabafo.disabled = true;
  botaoSalvarDesabafo.textContent = "Publicando...";

  // Só mandamos o texto: autor e e-mail são preenchidos pelo banco
  const titulo = campoDesabafoTitulo.value.trim() || null;
  const { error } = await cliente.from("desabafos").insert({ titulo: titulo, texto: texto });

  botaoSalvarDesabafo.disabled = false;
  botaoSalvarDesabafo.textContent = "Publicar";

  if (error) {
    erroDesabafo.textContent = "Não consegui publicar: " + error.message;
    return;
  }

  modalDesabafo.close();
  await carregarDesabafos();
});

// ---------- Excluir (só o autor) ----------
function abrirExclusaoDesabafo(desabafo) {
  desabafoParaExcluir = desabafo;
  erroConfirmarDesabafo.textContent = "";
  modalConfirmarDesabafo.showModal();
}

document.getElementById("botao-cancelar-exclusao-desabafo").addEventListener("click", () => {
  modalConfirmarDesabafo.close();
});

document.getElementById("botao-confirmar-exclusao-desabafo").addEventListener("click", async () => {
  const { data, error } = await cliente
    .from("desabafos")
    .delete()
    .eq("id", desabafoParaExcluir.id)
    .select("id");

  if (error || !data || data.length === 0) {
    erroConfirmarDesabafo.textContent =
      "Não consegui excluir: " + (error ? error.message : "sem permissão");
    return;
  }

  modalConfirmarDesabafo.close();
  await carregarDesabafos();
});


// =====================================================
// LISTA DE DESEJOS
// =====================================================

const CATEGORIAS_DESEJO = {
  viagem: "Viagem",
  comida: "Comida",
  filme: "Filme",
  experiencia: "Experiência",
  aleatorio: "Aleatório",
};

// Ordem do ciclo de status: queremos -> planejado -> concluido -> queremos
const STATUS_DESEJO = ["queremos", "planejado", "concluido"];
const ROTULO_STATUS = { queremos: "Queremos", planejado: "Planejado", concluido: "Concluído" };

const listaDesejosEl = document.getElementById("lista-desejos");
const statusDesejos = document.getElementById("desejos-status");
const progressoTexto = document.getElementById("desejos-progresso-texto");
const progressoPct = document.getElementById("desejos-progresso-pct");
const progressoBarra = document.getElementById("desejos-barra");
const progressoPreenchido = document.getElementById("desejos-barra-preenchida");
const modalDesejo = document.getElementById("modal-desejo");
const formDesejo = document.getElementById("form-desejo");
const tituloModalDesejo = document.getElementById("modal-titulo-desejo");
const campoDesejoTitulo = document.getElementById("desejo-campo-titulo");
const campoDesejoDescricao = document.getElementById("desejo-campo-descricao");
const campoDesejoCategoria = document.getElementById("desejo-campo-categoria");
const erroDesejo = document.getElementById("desejo-form-erro");
const botaoSalvarDesejo = document.getElementById("botao-salvar-desejo");
const modalConfirmarDesejo = document.getElementById("modal-confirmar-desejo");
const erroConfirmarDesejo = document.getElementById("confirmar-desejo-erro");

let listaDesejos = [];
let filtroDesejos = "todos"; // todos | fazer | realizados
let desejoEmEdicao = null;
let desejoParaExcluir = null;

async function carregarDesejos() {
  statusDesejos.textContent = "Carregando...";

  const { data, error } = await cliente
    .from("desejos")
    .select("id, titulo, descricao, categoria, status, criado_em")
    .order("criado_em", { ascending: false });

  if (error) {
    statusDesejos.textContent = "Não consegui carregar os desejos: " + error.message;
    return;
  }

  listaDesejos = data;
  desenharDesejos();
}

function desenharDesejos() {
  const concluidos = listaDesejos.filter((d) => d.status === "concluido");
  const aFazer = listaDesejos.filter((d) => d.status !== "concluido");

  // O filtro só decide o que aparece; a barra sempre conta todos os desejos
  let visiveis;
  if (filtroDesejos === "fazer") {
    visiveis = aFazer;
  } else if (filtroDesejos === "realizados") {
    visiveis = concluidos;
  } else {
    visiveis = [...aFazer, ...concluidos]; // os realizados vão para o fim
  }

  listaDesejosEl.innerHTML = "";
  visiveis.forEach((desejo) => {
    listaDesejosEl.appendChild(criarCartaoDesejo(desejo));
  });

  atualizarProgressoDesejos(concluidos.length, listaDesejos.length);

  if (listaDesejos.length === 0) {
    statusDesejos.textContent = "Ainda não há desejos. Que tal escrever o primeiro?";
  } else if (visiveis.length === 0) {
    statusDesejos.textContent =
      filtroDesejos === "realizados"
        ? "Nenhum desejo realizado ainda. Bora começar?"
        : "Tudo realizado! Que tal sonhar um desejo novo?";
  } else {
    statusDesejos.textContent = "";
  }
}

// Calcula a porcentagem e preenche a barra dourada
function atualizarProgressoDesejos(feitos, total) {
  const porcentagem = total === 0 ? 0 : Math.round((feitos / total) * 100);

  if (total === 0) {
    progressoTexto.textContent = "Nenhum desejo ainda";
  } else {
    progressoTexto.textContent =
      feitos + " de " + total + (total === 1 ? " desejo realizado" : " desejos realizados");
  }
  progressoPct.textContent = porcentagem + "%";
  progressoBarra.setAttribute("aria-valuenow", porcentagem);
  progressoPreenchido.style.width = porcentagem + "%";
}

const ICONE_CATEGORIA_DESEJO = {
  viagem: "i-aviao",
  comida: "i-garfo",
  filme: "i-claquete",
  experiencia: "i-estrela",
  aleatorio: "i-dado",
};

function criarIconeSvg(idSimbolo, classe) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", classe);
  svg.setAttribute("aria-hidden", "true");
  const uso = document.createElementNS("http://www.w3.org/2000/svg", "use");
  uso.setAttribute("href", "#" + idSimbolo);
  svg.appendChild(uso);
  return svg;
}

function criarCartaoDesejo(desejo) {
  const cartao = document.createElement("article");
  cartao.className = "desejo cat-" + desejo.categoria + " " + desejo.status;

  // Tag da categoria: pílula dourada com ícone
  const tag = document.createElement("span");
  tag.className = "desejo-tag";
  tag.append(
    criarIconeSvg(ICONE_CATEGORIA_DESEJO[desejo.categoria] || "i-dado", "icone-tag"),
    document.createTextNode(CATEGORIAS_DESEJO[desejo.categoria] || desejo.categoria)
  );

  const titulo = document.createElement("h3");
  titulo.className = "desejo-titulo";
  titulo.textContent = desejo.titulo;

  cartao.append(tag, titulo);

  if (desejo.descricao) {
    const descricao = document.createElement("p");
    descricao.className = "desejo-descricao";
    descricao.textContent = desejo.descricao;
    cartao.appendChild(descricao);
  }

  // Rodapé: selo de status (clicável) + editar/excluir
  const rodape = document.createElement("footer");
  rodape.className = "desejo-rodape";

  const proximo = STATUS_DESEJO[(STATUS_DESEJO.indexOf(desejo.status) + 1) % STATUS_DESEJO.length];
  const botaoStatus = document.createElement("button");
  botaoStatus.type = "button";
  botaoStatus.title = "Clique para mudar para: " + ROTULO_STATUS[proximo];

  if (desejo.status === "concluido") {
    botaoStatus.className = "desejo-status selo-realizado"; // carimbo
    botaoStatus.textContent = "Realizado";
  } else {
    botaoStatus.className = "desejo-status";
    const marca =
      desejo.status === "planejado"
        ? criarIconeSvg("i-relogio", "icone-status")
        : Object.assign(document.createElement("span"), { className: "ponto-status" });
    marca.setAttribute("aria-hidden", "true");
    botaoStatus.append(marca, document.createTextNode(ROTULO_STATUS[desejo.status]));
  }
  botaoStatus.addEventListener("click", () => {
    botaoStatus.disabled = true;
    mudarStatusDesejo(desejo, proximo);
  });

  const acoes = document.createElement("div");
  acoes.className = "desejo-acoes";

  // Atalho: pula direto para "realizado" (só em desejos ainda não realizados)
  let linhaRealizar = null;
  if (desejo.status !== "concluido") {
    const botaoRealizar = document.createElement("button");
    botaoRealizar.type = "button";
    botaoRealizar.className = "acao-texto acao-realizar";
    botaoRealizar.append(
      criarIconeSvg("i-check", "icone-realizar"),
      document.createTextNode("Marcar como realizado")
    );
    botaoRealizar.addEventListener("click", () => {
      botaoRealizar.disabled = true;
      mudarStatusDesejo(desejo, "concluido");
    });
    linhaRealizar = document.createElement("div");
    linhaRealizar.className = "desejo-realizar";
    linhaRealizar.appendChild(botaoRealizar);
  }

  acoes.append(
    criarBotaoAcao("Editar", "", () => abrirEdicaoDesejo(desejo)),
    criarBotaoAcao("Excluir", "perigo", () => abrirExclusaoDesejo(desejo))
  );

  rodape.append(botaoStatus, acoes);
  if (linhaRealizar) {
    rodape.appendChild(linhaRealizar);
  }
  cartao.appendChild(rodape);
  return cartao;
}

async function mudarStatusDesejo(desejo, novoStatus) {
  const { data, error } = await cliente
    .from("desejos")
    .update({ status: novoStatus })
    .eq("id", desejo.id)
    .select("id");

  if (error || !data || data.length === 0) {
    statusDesejos.textContent =
      "Não consegui mudar o status: " + (error ? error.message : "sem permissão");
  }
  await carregarDesejos();
}

// ---------- Filtro ----------
const barraFiltroDesejos = document.getElementById("filtro-desejos");
barraFiltroDesejos.addEventListener("click", (evento) => {
  const botao = evento.target.closest("[data-filtro-desejo]");
  if (!botao) return;

  filtroDesejos = botao.dataset.filtroDesejo;
  barraFiltroDesejos.querySelectorAll("[data-filtro-desejo]").forEach((outro) => {
    outro.classList.toggle("ativo", outro === botao);
  });
  desenharDesejos();
});

// ---------- Novo / editar ----------
document.getElementById("botao-novo-desejo").addEventListener("click", () => {
  desejoEmEdicao = null;
  formDesejo.reset();
  erroDesejo.textContent = "";
  tituloModalDesejo.textContent = "Novo desejo";
  modalDesejo.showModal();
});

function abrirEdicaoDesejo(desejo) {
  desejoEmEdicao = desejo;
  formDesejo.reset();
  erroDesejo.textContent = "";
  tituloModalDesejo.textContent = "Editar desejo";
  campoDesejoTitulo.value = desejo.titulo;
  campoDesejoDescricao.value = desejo.descricao || "";
  campoDesejoCategoria.value = desejo.categoria;
  modalDesejo.showModal();
}

document.getElementById("botao-cancelar-desejo").addEventListener("click", () => {
  modalDesejo.close();
});

formDesejo.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  erroDesejo.textContent = "";

  const titulo = campoDesejoTitulo.value.trim();
  if (!titulo) {
    erroDesejo.textContent = "Dê um título ao desejo.";
    return;
  }

  const campos = {
    titulo: titulo,
    descricao: campoDesejoDescricao.value.trim() || null,
    categoria: campoDesejoCategoria.value,
  };

  botaoSalvarDesejo.disabled = true;
  botaoSalvarDesejo.textContent = "Salvando...";

  let erro;
  if (desejoEmEdicao) {
    const resposta = await cliente
      .from("desejos")
      .update(campos)
      .eq("id", desejoEmEdicao.id)
      .select("id");
    erro = resposta.error || (resposta.data && resposta.data.length === 0 ? { message: "sem permissão" } : null);
  } else {
    const resposta = await cliente.from("desejos").insert(campos);
    erro = resposta.error;
  }

  botaoSalvarDesejo.disabled = false;
  botaoSalvarDesejo.textContent = "Salvar";

  if (erro) {
    erroDesejo.textContent = "Não consegui salvar: " + erro.message;
    return;
  }

  modalDesejo.close();
  await carregarDesejos();
});

// ---------- Excluir ----------
function abrirExclusaoDesejo(desejo) {
  desejoParaExcluir = desejo;
  erroConfirmarDesejo.textContent = "";
  document.getElementById("confirmar-desejo-texto").textContent =
    "\u201C" + desejo.titulo + "\u201D vai sair da lista. Não dá para desfazer.";
  modalConfirmarDesejo.showModal();
}

document.getElementById("botao-cancelar-exclusao-desejo").addEventListener("click", () => {
  modalConfirmarDesejo.close();
});

document.getElementById("botao-confirmar-exclusao-desejo").addEventListener("click", async () => {
  const { data, error } = await cliente
    .from("desejos")
    .delete()
    .eq("id", desejoParaExcluir.id)
    .select("id");

  if (error || !data || data.length === 0) {
    erroConfirmarDesejo.textContent =
      "Não consegui excluir: " + (error ? error.message : "sem permissão");
    return;
  }

  modalConfirmarDesejo.close();
  await carregarDesejos();
});


// =====================================================
// MÚSICA DE FUNDO
// O navegador não deixa tocar sozinho: só começa no clique.
// As músicas tocam uma depois da outra e, ao fim da última,
// voltam para a primeira (para sempre).
// =====================================================

// >>> LISTA DE MÚSICAS: escreva aqui o nome de cada arquivo (na ordem em que devem tocar).
// Os arquivos ficam na mesma pasta do index.html. Para trocar, acrescentar ou tirar
// uma música, é só mexer nesta lista (não esqueça das aspas e da vírgula).
const MUSICAS = [
  "musica1.mp3",
  "musica2.mp3",
  "musica3.mp3",
  "musica4.mp3",
  "musica5.mp3",
  "musica6.mp3",
  "musica7.mp3",
  "musica8.mp3",
];

const musicaFundo = document.getElementById("musica-fundo");
const botaoMusica = document.getElementById("botao-musica");

musicaFundo.volume = 0.5; // 0 (mudo) a 1 (máximo)

let faixaAtual = 0; // posição da música que está tocando (0 = primeira)
let errosSeguidos = 0; // quantas músicas seguidas não foram encontradas

function textoFaixa() {
  return " (" + (faixaAtual + 1) + " de " + MUSICAS.length + ")";
}

function mostrarEstadoMusica(tocando) {
  botaoMusica.classList.toggle("tocando", tocando);
  botaoMusica.setAttribute("aria-pressed", tocando ? "true" : "false");
  const rotulo = tocando ? "Pausar música" : "Tocar música";
  botaoMusica.setAttribute("aria-label", rotulo);
  botaoMusica.title = rotulo + (tocando ? textoFaixa() : "");
}

// Carrega a música da posição indicada e toca
function tocarFaixa(posicao) {
  faixaAtual = posicao;
  musicaFundo.src = MUSICAS[faixaAtual];
  musicaFundo.play().catch(() => {
    // Se o arquivo não existir, o evento "error" abaixo pula para a próxima
  });
}

function tocarProximaFaixa() {
  tocarFaixa((faixaAtual + 1) % MUSICAS.length); // depois da última, volta à primeira
}

botaoMusica.addEventListener("click", () => {
  if (botaoMusica.classList.contains("indisponivel")) {
    return;
  }

  if (!musicaFundo.paused) {
    musicaFundo.pause();
  } else if (!musicaFundo.getAttribute("src")) {
    tocarFaixa(0); // primeira vez: começa pela primeira música
  } else {
    musicaFundo.play().catch(() => {});
  }
});

// Botões de voltar e pular
function tocarFaixaAnterior() {
  tocarFaixa((faixaAtual - 1 + MUSICAS.length) % MUSICAS.length); // antes da primeira, vai para a última
}

document.getElementById("botao-faixa-proxima").addEventListener("click", () => {
  if (botaoMusica.classList.contains("indisponivel")) return;
  errosSeguidos = 0;
  tocarProximaFaixa();
});

document.getElementById("botao-faixa-anterior").addEventListener("click", () => {
  if (botaoMusica.classList.contains("indisponivel")) return;
  errosSeguidos = 0;
  tocarFaixaAnterior();
});

// Acabou uma música: toca a próxima
musicaFundo.addEventListener("ended", () => {
  errosSeguidos = 0;
  tocarProximaFaixa();
});

// O ícone sempre acompanha o que o áudio está de fato fazendo
musicaFundo.addEventListener("play", () => mostrarEstadoMusica(true));
musicaFundo.addEventListener("pause", () => {
  if (!musicaFundo.ended) {
    mostrarEstadoMusica(false); // (ao acabar uma música, o ícone continua em "tocando")
  }
});
musicaFundo.addEventListener("playing", () => {
  errosSeguidos = 0;
  mostrarEstadoMusica(true);
});

// Arquivo não encontrado: pula para a próxima. Se NENHUMA for encontrada, avisa.
musicaFundo.addEventListener("error", () => {
  errosSeguidos++;
  if (errosSeguidos >= MUSICAS.length) {
    botaoMusica.classList.remove("tocando");
    botaoMusica.classList.add("indisponivel");
    botaoMusica.parentElement.classList.add("indisponivel");
    botaoMusica.title = "Não achei nenhum arquivo de música na pasta do site";
    return;
  }
  tocarProximaFaixa();
});

// Ao sair do site, a música para
document.getElementById("botao-sair").addEventListener("click", () => {
  musicaFundo.pause();
});


// =====================================================
// NOSSA PLAYLIST (cartões Polaroid com player do Spotify)
// =====================================================

const listaPlaylistEl = document.getElementById("lista-playlist");
const statusPlaylist = document.getElementById("playlist-status");
const modalMusica = document.getElementById("modal-musica");
const formMusica = document.getElementById("form-musica");
const tituloModalMusica = document.getElementById("modal-titulo-musica");
const campoMusicaTitulo = document.getElementById("musica-campo-titulo");
const campoMusicaArtista = document.getElementById("musica-campo-artista");
const campoMusicaCapa = document.getElementById("musica-campo-capa");
const campoMusicaSpotify = document.getElementById("musica-campo-spotify");
const campoMusicaLetra = document.getElementById("musica-campo-letra");
const campoMusicaMemoria = document.getElementById("musica-campo-memoria");
const erroMusica = document.getElementById("musica-form-erro");
const botaoSalvarMusica = document.getElementById("botao-salvar-musica");
const modalConfirmarMusica = document.getElementById("modal-confirmar-musica");
const erroConfirmarMusica = document.getElementById("confirmar-musica-erro");

let listaPlaylist = [];
let meuIdPlaylist = null;
let filtroPlaylist = "todas"; // todas | minhas | parceiro
let nomeParceiroPlaylist = "Luanna";
let musicaEmEdicao = null;
let musicaParaExcluir = null;

// Só aceitamos links de player do próprio Spotify (mesma regra do banco de dados)
const REGEX_EMBED_SPOTIFY =
  /^https:\/\/open\.spotify\.com\/embed\/(track|album|playlist|episode)\/[A-Za-z0-9]{10,40}$/;

// Recebe o que a pessoa colou (código <iframe>, link normal ou link de embed)
// e devolve o link limpo do player. Se não for do Spotify, devolve null.
function extrairEmbedSpotify(texto) {
  let candidato = texto.trim();

  // Se colou o código <iframe ...>, pega só o endereço do src
  if (/<iframe/i.test(candidato)) {
    const achou = candidato.match(/src\s*=\s*["']([^"']+)["']/i);
    candidato = achou ? achou[1] : "";
  }

  // Formato "spotify:track:ID"
  let partes = candidato.match(/^spotify:(track|album|playlist|episode):([A-Za-z0-9]{10,40})$/);
  if (!partes) {
    // Links normais ou de embed (com ou sem "intl-xx" e com ou sem "?si=...")
    partes = candidato.match(
      /^https:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?(?:embed\/)?(track|album|playlist|episode)\/([A-Za-z0-9]{10,40})(?:[/?#].*)?$/
    );
  }
  if (!partes) {
    return null;
  }
  return "https://open.spotify.com/embed/" + partes[1] + "/" + partes[2];
}

async function carregarPlaylist() {
  statusPlaylist.textContent = "Carregando...";

  const { data: sessao } = await cliente.auth.getSession();
  meuIdPlaylist = sessao.session ? sessao.session.user.id : null;

  // O filtro mostra o nome da outra pessoa: o Patrick vê "Luanna" e a Luanna vê "Patrick"
  const meuEmail = sessao.session ? sessao.session.user.email : "";
  nomeParceiroPlaylist = nomeDoAutor(meuEmail) === "Patrick" ? "Luanna" : "Patrick";
  document.getElementById("filtro-playlist-parceiro").textContent = nomeParceiroPlaylist;

  const { data, error } = await cliente
    .from("playlist")
    .select("id, titulo, artista, capa_url, spotify_embed, letra_trecho, memoria, autor_id, criado_em")
    .order("criado_em", { ascending: false });

  if (error) {
    statusPlaylist.textContent = "Não consegui carregar a playlist: " + error.message;
    return;
  }

  listaPlaylist = data;
  desenharPlaylist();
}

// Esvazia a lista (assim o Spotify para de tocar quando você sai da seção)
function pararPlayersPlaylist() {
  listaPlaylistEl.innerHTML = "";
}

function desenharPlaylist() {
  let visiveis = listaPlaylist;
  if (filtroPlaylist === "minhas") {
    visiveis = listaPlaylist.filter((m) => m.autor_id === meuIdPlaylist);
  } else if (filtroPlaylist === "parceiro") {
    visiveis = listaPlaylist.filter((m) => m.autor_id !== meuIdPlaylist);
  }

  listaPlaylistEl.innerHTML = "";
  visiveis.forEach((musica) => listaPlaylistEl.appendChild(criarCartaoMusica(musica)));

  if (listaPlaylist.length === 0) {
    statusPlaylist.textContent = "A playlist está vazia. Que tal adicionar a primeira música?";
  } else if (visiveis.length === 0) {
    statusPlaylist.textContent =
      filtroPlaylist === "minhas"
        ? "Você ainda não adicionou nenhuma música."
        : nomeParceiroPlaylist + " ainda não adicionou nenhuma música.";
  } else {
    statusPlaylist.textContent = "";
  }
}

function criarCapaPadrao() {
  const caixa = document.createElement("div");
  caixa.className = "polaroid-sem-capa";
  caixa.innerHTML =
    '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="24" cy="24" r="14" fill="none" stroke="currentColor" stroke-width="0.8" opacity="0.6"/><circle cx="24" cy="24" r="4" fill="currentColor"/></svg>';
  return caixa;
}

function criarCartaoMusica(musica) {
  const souAutor = musica.autor_id === meuIdPlaylist;

  const cartao = document.createElement("article");
  cartao.className = "polaroid";

  const fita = document.createElement("span");
  fita.className = "polaroid-fita";
  fita.setAttribute("aria-hidden", "true");

  // A "foto": capa do álbum
  const foto = document.createElement("div");
  foto.className = "polaroid-foto";
  if (musica.capa_url && /^https?:\/\//i.test(musica.capa_url)) {
    const imagem = document.createElement("img");
    imagem.alt = "Capa de " + musica.titulo;
    imagem.referrerPolicy = "no-referrer";
    imagem.addEventListener("error", () => imagem.replaceWith(criarCapaPadrao()));
    imagem.src = musica.capa_url;
    foto.appendChild(imagem);
  } else {
    foto.appendChild(criarCapaPadrao());
  }

  // A legenda
  const legenda = document.createElement("div");
  legenda.className = "polaroid-legenda";

  const titulo = document.createElement("h3");
  titulo.className = "polaroid-titulo";
  titulo.textContent = musica.titulo;
  legenda.appendChild(titulo);

  if (musica.artista) {
    const artista = document.createElement("p");
    artista.className = "polaroid-artista";
    artista.textContent = musica.artista;
    legenda.appendChild(artista);
  }

  if (musica.letra_trecho) {
    const letra = document.createElement("blockquote");
    letra.className = "polaroid-letra";
    letra.textContent = musica.letra_trecho;
    legenda.appendChild(letra);
  }

  if (musica.memoria) {
    const memoria = document.createElement("div");
    memoria.className = "polaroid-memoria";
    const rotulo = document.createElement("span");
    rotulo.className = "polaroid-rotulo";
    rotulo.textContent = "Por que essa música?";
    const texto = document.createElement("p");
    texto.textContent = musica.memoria;
    memoria.append(rotulo, texto);
    legenda.appendChild(memoria);
  }

  // Player do Spotify: o iframe é montado aqui, só com um endereço validado
  if (musica.spotify_embed && REGEX_EMBED_SPOTIFY.test(musica.spotify_embed)) {
    const player = document.createElement("iframe");
    player.className = "polaroid-player";
    player.title = "Player do Spotify: " + musica.titulo;
    player.height = "80";
    player.setAttribute("loading", "lazy");
    player.setAttribute("allow", "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture");
    player.src = musica.spotify_embed;
    legenda.appendChild(player);
  }

  // Editar / Excluir (só nas suas músicas)
  if (souAutor) {
    const acoes = document.createElement("div");
    acoes.className = "polaroid-acoes";
    [["Editar", () => abrirEdicaoMusica(musica)], ["Excluir", () => abrirExclusaoMusica(musica)]].forEach(
      ([rotuloAcao, aoClicar]) => {
        const botao = document.createElement("button");
        botao.type = "button";
        botao.className = "acao-polaroid";
        botao.textContent = rotuloAcao;
        botao.addEventListener("click", aoClicar);
        acoes.appendChild(botao);
      }
    );
    legenda.appendChild(acoes);
  }

  cartao.append(fita, foto, legenda);
  return cartao;
}

// ---------- Filtro ----------
const barraFiltroPlaylist = document.getElementById("filtro-playlist");
barraFiltroPlaylist.addEventListener("click", (evento) => {
  const botao = evento.target.closest("[data-filtro-playlist]");
  if (!botao) return;

  filtroPlaylist = botao.dataset.filtroPlaylist;
  barraFiltroPlaylist.querySelectorAll("[data-filtro-playlist]").forEach((outro) => {
    outro.classList.toggle("ativo", outro === botao);
  });
  desenharPlaylist();
});

// ---------- Adicionar / editar ----------
document.getElementById("botao-nova-musica").addEventListener("click", () => {
  musicaEmEdicao = null;
  formMusica.reset();
  erroMusica.textContent = "";
  tituloModalMusica.textContent = "Nova música";
  modalMusica.showModal();
});

function abrirEdicaoMusica(musica) {
  musicaEmEdicao = musica;
  formMusica.reset();
  erroMusica.textContent = "";
  tituloModalMusica.textContent = "Editar música";
  campoMusicaTitulo.value = musica.titulo;
  campoMusicaArtista.value = musica.artista || "";
  campoMusicaCapa.value = musica.capa_url || "";
  campoMusicaSpotify.value = musica.spotify_embed || "";
  campoMusicaLetra.value = musica.letra_trecho || "";
  campoMusicaMemoria.value = musica.memoria || "";
  modalMusica.showModal();
}

document.getElementById("botao-cancelar-musica").addEventListener("click", () => {
  modalMusica.close();
});

formMusica.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  erroMusica.textContent = "";

  const titulo = campoMusicaTitulo.value.trim();
  if (!titulo) {
    erroMusica.textContent = "Escreva o título da música.";
    return;
  }

  // Capa: só links http/https
  const capa = campoMusicaCapa.value.trim();
  if (capa && !/^https?:\/\/\S+$/i.test(capa)) {
    erroMusica.textContent = "O link da capa precisa começar com https://";
    return;
  }

  // Spotify: aceita o código <iframe> ou o link, e guarda só o link limpo do player
  let embed = null;
  const textoSpotify = campoMusicaSpotify.value.trim();
  if (textoSpotify) {
    embed = extrairEmbedSpotify(textoSpotify);
    if (!embed) {
      erroMusica.textContent =
        "Não reconheci esse código do Spotify. Cole o código de incorporação ou o link da música (open.spotify.com).";
      return;
    }
  }

  const campos = {
    titulo: titulo,
    artista: campoMusicaArtista.value.trim() || null,
    capa_url: capa || null,
    spotify_embed: embed,
    letra_trecho: campoMusicaLetra.value.trim() || null,
    memoria: campoMusicaMemoria.value.trim() || null,
  };

  botaoSalvarMusica.disabled = true;
  botaoSalvarMusica.textContent = "Salvando...";

  let erro;
  if (musicaEmEdicao) {
    const resposta = await cliente
      .from("playlist")
      .update(campos)
      .eq("id", musicaEmEdicao.id)
      .select("id");
    erro = resposta.error || (resposta.data && resposta.data.length === 0 ? { message: "sem permissão" } : null);
  } else {
    const resposta = await cliente.from("playlist").insert(campos);
    erro = resposta.error;
  }

  botaoSalvarMusica.disabled = false;
  botaoSalvarMusica.textContent = "Salvar";

  if (erro) {
    erroMusica.textContent = "Não consegui salvar: " + erro.message;
    return;
  }

  modalMusica.close();
  await carregarPlaylist();
});

// ---------- Excluir (só o autor) ----------
function abrirExclusaoMusica(musica) {
  musicaParaExcluir = musica;
  erroConfirmarMusica.textContent = "";
  document.getElementById("confirmar-musica-texto").textContent =
    "\u201C" + musica.titulo + "\u201D vai sair da playlist. Não dá para desfazer.";
  modalConfirmarMusica.showModal();
}

document.getElementById("botao-cancelar-exclusao-musica").addEventListener("click", () => {
  modalConfirmarMusica.close();
});

document.getElementById("botao-confirmar-exclusao-musica").addEventListener("click", async () => {
  const { data, error } = await cliente
    .from("playlist")
    .delete()
    .eq("id", musicaParaExcluir.id)
    .select("id");

  if (error || !data || data.length === 0) {
    erroConfirmarMusica.textContent =
      "Não consegui excluir: " + (error ? error.message : "sem permissão");
    return;
  }

  modalConfirmarMusica.close();
  await carregarPlaylist();
});

// Ao sair do site, esvazia a lista (para o Spotify)
document.getElementById("botao-sair").addEventListener("click", pararPlayersPlaylist);
