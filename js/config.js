/* =============================================================
   CONFIGURAÇÃO DO SITE XBEAUTY — edite só este arquivo
   (contatos, fotos e depoimentos). Não precisa mexer no resto.
   ============================================================= */
window.XBEAUTY = {
  // WhatsApp só com números: 55 + DDD + número
  whatsapp: "5511973215736",
  whatsappTexto: "(11) 97321-5736",

  instagram: "xbeautyconsultoriapro",

  // Link do canal do YouTube (deixe "" para esconder)
  youtube: "",

  // Fotos reais (coloque os arquivos na pasta img/).
  // Enquanto o arquivo não existir, o site mostra as iniciais.
  fotoDaniel: "img/daniel.jpg",

  // Instagram pessoal do fundador (sem @). Vazio = sem ícone.
  instagramDaniel: "",

  // Quantos salões já atenderam (número real). 0 = não mostra.
  saloesAtendidos: 0,

  // VÍDEOS DE DEPOIMENTO DO INSTAGRAM (carrossel).
  // Para colocar mais um: copie uma linha e troque o código do post
  // (o que vem depois de instagram.com/p/ ) e o resumo.
  depoimentosInstagram: [
    { post: "DgBE54hykhJ", resumo: "3x mais faturamento em 3 meses, com contratos blindados." },
    { post: "DgI8qnjyDcE", resumo: "De 3 processos trabalhistas ao salão protegido pela Lei do Salão-Parceiro." },
    { post: "DgDds_3S1SU", resumo: "Sem contrato, cerca de R$ 50 mil em acordo. Hoje, o patrimônio do salão está protegido." },
    { post: "DgQ1LRTyBEv", resumo: "5 anos de parceria sem nada assinado e R$ 14.256 perdidos. Hoje, a barbearia está blindada." },
  ],

  // DEPOIMENTOS REAIS DE CLIENTES (com autorização de cada um).
  // Enquanto a lista estiver vazia, a seção some do site.
  // youtube = o código do vídeo (o que vem depois de "v=" ou de "youtu.be/")
  depoimentos: [
    // { nome: "Nome do cliente", salao: "Nome do salão • cidade", frase: "O que mudou...", youtube: "dQw4w9WgXcQ" },
  ],

  // CALCULADORA DE CUSTO FIXO — banco de contatos (Supabase, projeto "xbeauty").
  // São chaves PÚBLICAS (feitas para ficar no site). Nunca cole aqui a "secret key".
  supabaseUrl: "https://liqlstzwfrjbmbobvdey.supabase.co",
  supabaseAnonKey: "sb_publishable_bqZ6WwMR9dorixoFol0dtg_ud31echt",
  // Endereço da 2ª calculadora (precificação). Vazio = mostra "Em breve".
  calcPrecificacao: "calculadora-precificacao.html",
};
