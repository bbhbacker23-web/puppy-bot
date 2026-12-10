// Puppy BOT — bot de grupo no WhatsApp, para o grupo Skywalker
// Personalidade: INTELIGENTE, SARCÁSTICO E DEBOCHADO.
// Sem palavrão: sarcasmo inteligente e limpo, sem xingar.
// Flerte leve, de zoeira, nunca explícito. Só quando alguém chama.
// Biblioteca: Baileys (@whiskeysockets/baileys) — conecta via QR ou código de pareamento.
// ATENÇÃO: método NÃO oficial. Use um número dedicado, nunca o seu número principal/familiar.
// Há risco de restrição/banimento do número pelo WhatsApp.
//
// NOVO NESTA VERSÃO — tudo que o usuário pediu em 2026-12-07:
// - Famílias persistentes (salvas em familias.json, não esquece ninguém)
// - Namoro -> Casamento (só depois de 24h namorando) -> Adoção (só depois de 24h casados)
// - Deserdar, divórcio, filho sair da família
// - Interações: chutar, beijar, morder
// - Música, imagem, figurinha
// - Jogos: forca, adivinhação, sorteio ("o mais bonito é...")
// - Boas-vindas automática
// - Contagem de 24h sem falar salva em atividade.json (não zera quando o bot reinicia)
//
// CONFIGURAÇÃO RÁPIDA — mude aqui se quiser testar sem esperar 24h:
// TEMPO_NAMORO_HORAS = 24 e TEMPO_CASAMENTO_HORAS = 24 (coloque 0 para testar na hora)

const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  downloadMediaMessage,
} = require('@whiskeysockets/baileys');
const pino = require('pino');
const qrcode = require('qrcode-terminal');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const PREFIXO = '/';
const NOME_BOT = 'Puppy 🐶';
const TEMPO_NAMORO_HORAS = 24; // para casar, precisa de 24h namorando
const TEMPO_CASAMENTO_HORAS = 24; // para adotar, precisa de 24h casados
const ARQUIVO_DADOS = path.join(__dirname, 'familias.json');
const ARQUIVO_ATIVIDADE = path.join(__dirname, 'atividade.json'); // última mensagem de cada membro por grupo (pra frase de 24h não zerar ao reiniciar)
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
// CORREÇÃO 2026-12-07: 'gemini-2.0-flash' foi desligado pelo Google em 01/06/2026 e
// toda chamada a ele devolve 404 — era esse o bug da IA. Modelos atuais com
// tier grátis no AI Studio: gemini-3.5-flash (testado em 05/12/2026), depois
// gemini-3.5-flash-lite e o apelido gemini-flash-latest. O bot tenta em ordem
// e só desiste se todos falharem. Pra forçar um modelo: GEMINI_MODEL=nome npm start
const MODELOS_IA = (process.env.GEMINI_MODEL ? [process.env.GEMINI_MODEL] : [])
  .concat(['gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-flash-latest']);

// ---------- PERSONALIDADE ----------
const PERSONALIDADE = {
  flerteLigado: true,
  saudacao: [
    'Eu sou o Puppy. Explorador, extraordinário, absurdamente bonito — e, aparentemente, a única pessoa aqui com um nível aceitável de competência. O que você quer?',
    'Ah, olha quem resolveu falar comigo. Eu tava no meio de uma aventura, mas pode falar. Rapidinho, tá?',
    'Cheguei. Sim, eu sou incrível, eu sei. Não precisa agradecer pela minha presença.',
    'Oi. Antes que pergunte: sim, eu sou um gênio. E sim, eu sou bonito assim mesmo.',
  ],
  cantadas: [
    'Você é impostora ou só tá me olhando desse jeito porque nunca viu um explorador prodígio de perto? 😏',
    'Se eu fosse te paquerar, eu faria com classe. Pena que você não tem nível pra isso.',
    'Você joga bem... pra um amador. Quer uma aula comigo? 🖤',
    'Cuidado... eu sou o Puppy. Até meu flerte é lendário.',
  ],
  xingamentosInteligentes: [
    'sua inteligência é tão rara que devia estar em extinção — e olha que eu já explorei o mundo todo',
    'você é a prova viva de que o cérebro é opcional, e eu sou a prova de que gênio não se compra',
    'se burrice pagasse imposto, você tava falido, e eu tava rico de novo',
    'você tem a profundidade de um pires, parabéns',
    'não é que você seja burro, é que você se esforça pra parecer — eu me esforço pra ser gênio',
    'eu sou o Puppy, eu desbravo ruínas antigas sozinho. Você desbrava o quê? A geladeira?',
  ],
  provocacoes: [
    'Vai chorar? É só um jogo... eu já escapei de ruínas desabando, imagina isso aqui. 😏',
    'Nossa, que jogada horrível... até um poro faria melhor.',
    'Você é tão ruim que nem impostor te quer no time. Eu, por outro lado, sou o time.',
    'Fica quieto aí, que quem manda aqui sou eu. Eu sou o Puppy, lembra?',
    'Relaxa, eu já resolvi problemas maiores que você antes do café da manhã.',
  ],
  boasVindas: [
    `\`\`\`
╔══════════════════════════════════╗
░▒▓ P U P P Y   S Y S T E M ▓▒░
╚══════════════════════════════════╝

⟢ BOOTING SEQUENCE...
⟢ CONNECTING TO SKYWALKER SERVER...
⟢ IDENTIFYING NEW LIFE FORM...
⟢ ACCESSING USER DATABASE...

[████████████████████] 100%

⌬ CONNECTION ESTABLISHED.
⌬ NEW MEMBER DETECTED: {nome}.
⌬ WELCOME PROTOCOL ACTIVATED.

  ──「 USER RECOGNIZED 」──

Ah, olha só... mais alguém descobriu a existência do Skywalker. Que sorte a sua. Afinal, a chegada de alguém como eu já seria motivo suficiente para entrar, mas parece que você também foi convidado.

Seja bem-vindo(a), {nome}! Eu sou PUPPY. Explorador, extraordinário, absurdamente bonito e, aparentemente, a única pessoa aqui com um nível aceitável de competência. Não precisa agradecer pela minha presença.

Antes de começar sua gloriosa jornada, algumas instruções:

〔01〕  Leia as regras. Sim, todas elas. Até os gênios precisam de instruções de vez em quando.

〔02〕  É da tripulação de Among Us? Adicione o símbolo 〄 ao seu nome para ser identificado.

〔03〕  Respeite os outros integrantes. Não me obrigue a interromper minhas aventuras para resolver seus problemas.

〔04〕  Divirta-se, faça amizades, encontre seu parceiro de crimes e tente não causar uma catástrofe intergaláctica.

E, por favor, não fique tímido. Eu sei que minha presença pode ser intimidadora. Acontece com frequência.

... Ah, e se precisar de alguma coisa, pode me chamar. Talvez eu ajude. Depende de quanto você implorar.
\`\`\``,
  ],
  frasesRecorrentes: {
    demora: '⌁ Usuário detectado em estado de abandono social.',
    flerte: '♡ Cuidado. Você está confundindo meu charme de explorador prodígio com interesse romântico.',
    entrada: '+1 unidade de problema adicionada à tripulação.',
    saida: '⌁ Uma variável problemática foi removida do sistema.',
    quebraRegra: '⚠ ALERTA: inteligência não detectada nesta operação.',
  },
  tapas: [
    '{autor} deu um tapa em {alvo}! Que tapa, hein? Até o Wi-Fi tremeu.',
    '{autor} meteu um tapa em {alvo}... e ainda fez pose depois. Que ódio, né?',
    'PÁ! {autor} deu um tapa em {alvo}. Isso foi carinho ou declaração de guerra?',
    '{autor} deu um tapa em {alvo} e saiu andando como se nada tivesse acontecido. Respeita.',
  ],
  abracos: [
    '{autor} abraçou {alvo}! Que fofura... tô até com vergonha de zoar.',
    '{autor} deu um abraço apertado em {alvo}. Awww, que casal... digo, que amizade.',
    '{autor} abraçou {alvo} e não soltou mais. Alguém separa esses dois, por favor.',
    'Abraço registrado: {autor} + {alvo}. O grupo tá ficando sentimental, hein?',
  ],
  socos: [
    '{autor} deu um soco em {alvo}! Isso é agressão fictícia, tá? Fictícia... por enquanto.',
    'POW! {autor} socou {alvo}. O {alvo} nem viu de onde veio.',
    '{autor} partiu pra cima de {alvo} com um soco. Alguém chama o médico... ou não, deixa.',
    '{autor} deu um soco em {alvo} e ainda perguntou se doeu. Claro que doeu, amor.',
  ],
  roasts: [
    '{alvo}, você é tão sem graça que até o silêncio do grupo é mais interessante que você.',
    '{alvo}, sua inteligência é igual Wi-Fi de elevador: some quando mais precisa.',
    '{alvo}, você é a prova de que a evolução às vezes dá uma pausa pra rir.',
    '{alvo}, se eu fosse você, eu me ignorava. Ah, pera, todo mundo já faz isso.',
    '{alvo}, você tem o carisma de uma parede... e a parede ainda é mais útil.',
    '{alvo}, seu cérebro tá em modo avião desde que você nasceu, né?',
  ],
  destinos: [
    'vai casar com um impostor e descobrir só na lua de mel.',
    'vai ser expulso da nave por apertar o botão de emergência sem motivo.',
    'vai tropeçar na ventilação e cair bem no meio de uma reunião dos impostores.',
    'vai ganhar na loteria e gastar tudo em skin de Among Us.',
    'vai ser votado pra fora por engano e ainda vai agradecer.',
    'vai encontrar o amor da vida no meio de uma tarefa elétrica.',
    'vai virar lenda do grupo por um motivo que ninguém vai lembrar.',
    'vai dormir no meio da partida e acordar sendo acusado de tudo.',
  ],
  exposicoes: [
    'foi exposto! Todo mundo agora sabe que {alvo} finge que sabe jogar e só aperta botão aleatório.',
    'foi exposto! {alvo} já foi pego falando sozinho com o espelho ensaiando cantada.',
    'foi exposto! {alvo} votou no amigo e depois fingiu que foi sem querer.',
    'foi exposto! {alvo} é o tipo de pessoa que sai da partida e volta dizendo que a internet caiu.',
    'foi exposto! {alvo} decora as falas do Puppy pra impressionar os outros. Que vergonha, hein?',
  ],
  verdades: [
    'Qual foi a coisa mais vergonhosa que você já fez jogando?',
    'Você já votou em alguém só por birra? Confessa.',
    'Qual membro do grupo você levaria pra uma ilha deserta?',
    'Você já fingiu que tava offline pra não jogar? Seja honesto.',
    'Qual foi o maior mico que você já pagou no grupo?',
    'Você já se apaixonou por alguém do grupo? Não precisa dizer quem... ou precisa.',
  ],
  desafios: [
    'Manda um áudio cantando o hino do Among Us do seu jeito.',
    'Fica 10 minutos sem falar no grupo. Se falar, perde.',
    'Escreve uma cantada pro Puppy. A pior cantada ganha... nada.',
    'Muda seu nome no grupo pra "Impostor Confesso" por 1 hora.',
    'Elogia o membro que você menos gosta. Sem ironia. Boa sorte.',
    'Conta uma história vergonhosa sua em 3 frases.',
  ],
  conselhos: [
    'Meu conselho: para de mandar mensagem pra quem te deixa no vácuo. O vácuo não te ama de volta.',
    'Conselho de droide: se a partida tá ruim, culpa o impostor. Sempre funciona.',
    'Se você tá triste, come alguma coisa e joga mais uma. Ciência? Não. Mas funciona.',
    'Nunca confie em quem diz "confia em mim" no meio de uma votação.',
    'Conselho grátis: dormir cedo é mito. Fica no grupo que é melhor.',
  ],
  horoscopos: [
    '♈ Áries: hoje você vai brigar por uma votação e perder. Aceita.',
    '♉ Touro: hoje é dia de comer, jogar e ignorar todo mundo. Perfeito.',
    '♊ Gêmeos: você vai mudar de opinião 5 vezes numa discussão só.',
    '♋ Câncer: hoje você vai sentir saudade de alguém que te deixou no vácuo. Supera.',
    '♌ Leão: hoje todo mundo vai olhar pra você. Cuidado pra não tropeçar no ego.',
    '♍ Virgem: hoje você vai organizar tudo... e ninguém vai seguir seu plano.',
    '♎ Libra: hoje você vai ficar em cima do muro até o muro te expulsar.',
    '♏ Escorpião: hoje você vai descobrir um segredo. Guarda pra você. Ou não.',
    '♐ Sagitário: hoje você vai prometer que vai dormir cedo. Mentira.',
    '♑ Capricórnio: hoje você vai trabalhar... no jogo. Só no jogo.',
    '♒ Aquário: hoje você vai ter uma ideia genial que ninguém vai entender.',
    '♓ Peixes: hoje você vai sonhar acordado no meio da partida. Normal.',
  ],
  previsoes: [
    'vejo uma vitória improvável no seu futuro... e uma derrota logo depois.',
    'seu futuro tem um impostor. E não sou eu. Ou sou?',
    'prevejo que você vai gastar todas as suas SKYCOINS até amanhã.',
    'o futuro diz: alguém vai te pedir em namoro essa semana. Se prepara.',
    'vejo uma briga boba por causa de um voto. E você no meio, claro.',
    'seu futuro é brilhante... igual a tela do celular às 3h da manhã.',
  ],
  personalidades: [
    'Impostor nato: mente bem, mas ri no meio da mentira.',
    'Detetive dramático: acusa todo mundo, acerta ninguém.',
    'Tripulante fofo: faz todas as tarefas e ainda ajuda os outros.',
    'Caos ambulante: entra na partida só pra apertar o botão.',
    'Romântico do grupo: flerta com todo mundo, inclusive com o bot.',
    'Rei do vácuo: some por dias e volta como se nada tivesse acontecido.',
    'Mestre da zoeira: não joga bem, mas ninguém joga melhor na piada.',
    'Silencioso perigoso: fala pouco, mas quando fala, é voto certo.',
  ],
};
function aleatorio(lista) { return lista[Math.floor(Math.random() * lista.length)]; }
function xingar() { return aleatorio(PERSONALIDADE.xingamentosInteligentes); }

// ---------- DADOS PERSISTENTES — famílias NÃO são esquecidas ----------
// Estrutura salva em familias.json:
// { usuarios: { jid: {nome, parceiro, namoroDesde, casamentoDesde, familiaId, pais: [jid,jid], filhos: [jid]} },
//   familias: { id: {nome, membros: [jid], criador} },
//   propostas: { alvoJid: {tipo, de, para, data} } }
let dados = { usuarios: {}, familias: {}, propostas: {} };
try {
  if (fs.existsSync(ARQUIVO_DADOS)) dados = JSON.parse(fs.readFileSync(ARQUIVO_DADOS, 'utf8'));
} catch { dados = { usuarios: {}, familias: {}, propostas: {} }; }
function salvar() {
  try { fs.writeFileSync(ARQUIVO_DADOS, JSON.stringify(dados, null, 2)); } catch (e) { console.error('Erro ao salvar familias.json:', e.message); }
}
if (!dados.config) dados.config = {};
if (!Array.isArray(dados.silenciados)) dados.silenciados = [];
if (!Array.isArray(dados.denuncias)) dados.denuncias = [];
function usuario(jid, nome) {
  if (!dados.usuarios[jid]) dados.usuarios[jid] = { nome: nome || jid.split('@')[0], parceiro: null, namoroDesde: null, casamentoDesde: null, familiaId: null, pais: [], filhos: [], moedas: 100, xp: 0, casamentos: 0, amigos: [], inimigos: [], entradaEm: new Date().toISOString(), regrasAceitas: false, regrasAceitasEm: null, itens: [], vida: 100, buffForcaAte: 0, ultimoMinerar: 0, ultimoLutar: 0, ultimoCortar: 0, ultimaFraseDia: 0 };
  const u = dados.usuarios[jid];
  if (u.moedas == null) u.moedas = 100;
  if (u.xp == null) u.xp = 0;
  if (u.casamentos == null) u.casamentos = 0;
  if (!Array.isArray(u.amigos)) u.amigos = [];
  if (!Array.isArray(u.inimigos)) u.inimigos = [];
  if (!Array.isArray(u.itens)) u.itens = [];
  if (u.vida == null) u.vida = 100;
  if (u.buffForcaAte == null) u.buffForcaAte = 0;
  if (u.ultimoMinerar == null) u.ultimoMinerar = 0;
  if (u.ultimoLutar == null) u.ultimoLutar = 0;
  if (u.ultimoCortar == null) u.ultimoCortar = 0;
  if (u.ultimaFraseDia == null) u.ultimaFraseDia = 0;
  if (!u.entradaEm) u.entradaEm = new Date().toISOString();
  if (u.regrasAceitas == null) u.regrasAceitas = false;
  if (nome) u.nome = nome;
  return u;
}
function horasDesde(dataIso) {
  if (!dataIso) return 0;
  return (Date.now() - new Date(dataIso).getTime()) / (1000 * 60 * 60);
}
function nomeDe(jid) { return (dados.usuarios[jid]?.nome) || jid.split('@')[0]; }
function nivelDe(xp) { return Math.floor(Math.sqrt(Math.max(0, xp || 0) / 100)) + 1; }
function tituloDe(nivel) {
  if (nivel >= 5) return 'Lenda Skywalker';
  if (nivel === 4) return 'Comandante';
  if (nivel === 3) return 'Detetive';
  if (nivel === 2) return 'Tripulante';
  return 'Recruta';
}
function ganharXP(u, qtd) { u.xp = (u.xp || 0) + qtd; }
const LOJA = [
  // Itens Skywalker
  { nome: 'Título Lendário', preco: 500, cat: 'SKYWALKER' },
  { nome: 'Coroa do Impostor', preco: 300, cat: 'SKYWALKER' },
  { nome: 'Escudo Anti-Roast', preco: 200, cat: 'SKYWALKER' },
  { nome: 'Poção da Sorte', preco: 150, cat: 'SKYWALKER' },
  { nome: 'Emoji Dourado', preco: 100, cat: 'SKYWALKER' },
  // Loja Minecraft — ⛏️ venda de itens do Minecraft
  { nome: 'Machado de Diamante', preco: 400, cat: 'MINECRAFT' },
  { nome: 'Machado de Ferro', preco: 150, cat: 'MINECRAFT' },
  { nome: 'Machado de Madeira', preco: 40, cat: 'MINECRAFT' },
  { nome: 'Machado de Netherite', preco: 800, cat: 'MINECRAFT' },
  { nome: 'Espada de Diamante', preco: 450, cat: 'MINECRAFT' },
  { nome: 'Espada de Netherite', preco: 850, cat: 'MINECRAFT' },
  { nome: 'Espada de Ferro', preco: 180, cat: 'MINECRAFT' },
  { nome: 'Picareta de Diamante', preco: 400, cat: 'MINECRAFT' },
  { nome: 'Picareta de Netherite', preco: 800, cat: 'MINECRAFT' },
  { nome: 'Arco', preco: 200, cat: 'MINECRAFT' },
  { nome: 'Besta', preco: 250, cat: 'MINECRAFT' },
  { nome: 'Capa do Explorador', preco: 250, cat: 'MINECRAFT' },
  { nome: 'Capa de Elytra', preco: 900, cat: 'MINECRAFT' },
  { nome: 'Armadura de Diamante', preco: 600, cat: 'MINECRAFT' },
  { nome: 'Armadura de Netherite', preco: 1000, cat: 'MINECRAFT' },
  { nome: 'Escudo', preco: 150, cat: 'MINECRAFT' },
  { nome: 'Totem da Imortalidade', preco: 700, cat: 'MINECRAFT' },
  { nome: 'Maçã Dourada', preco: 100, cat: 'MINECRAFT' },
  { nome: 'Maçã Dourada Encantada', preco: 500, cat: 'MINECRAFT' },
  { nome: 'Ender Pearl', preco: 120, cat: 'MINECRAFT' },
  { nome: 'Olho de Ender', preco: 150, cat: 'MINECRAFT' },
  { nome: 'Bloco de Ouro', preco: 300, cat: 'MINECRAFT' },
  { nome: 'Bloco de Diamante', preco: 500, cat: 'MINECRAFT' },
  { nome: 'Bloco de Netherite', preco: 900, cat: 'MINECRAFT' },
  { nome: 'Poção de Força', preco: 180, cat: 'MINECRAFT' },
  { nome: 'Poção de Cura', preco: 160, cat: 'MINECRAFT' },
  { nome: 'Poção de Invisibilidade', preco: 220, cat: 'MINECRAFT' },
  { nome: 'Livro Encantado', preco: 350, cat: 'MINECRAFT' },
  { nome: 'Tridente', preco: 550, cat: 'MINECRAFT' },
  { nome: 'Cama', preco: 60, cat: 'MINECRAFT' },
  { nome: 'Tocha', preco: 20, cat: 'MINECRAFT' },
];
function formatarData(iso) {
  if (!iso) return 'não registrada';
  try { return new Date(iso).toLocaleDateString('pt-BR'); } catch { return iso; }
}

// ---------- Servidor web pra nuvem (Render) ----------
try {
  const http = require('http');
  const PORTA = process.env.PORT || 3000;
  http.createServer((req, res) => { res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end('Puppy online 🐶'); }).listen(PORTA, () => console.log('🌐 Servidor web na porta ' + PORTA));
} catch (e) { console.error('Servidor web não iniciou:', e.message); }

// ---------- Estado da partida Among Us ----------
let partida = null;

// ---------- Wild Rift — personalizada 5v5 ----------
const WR_ROTAS = {
  top: { nome: 'Top', emoji: '🛡️', campeoes: ['Garen', 'Darius', 'Fiora', 'Camille', 'Jax', 'Renekton', 'Nasus', 'Tryndamere', 'Malphite', 'Shen', 'Kennen', 'Teemo', 'Singed', 'Dr. Mundo', 'Olaf', 'Jayce', 'Riven', 'Akali', 'Irelia', 'Sett', 'Yone', "K'Sante", 'Gnar', 'Volibear', 'Urgot', 'Ornn', 'Sion', 'Pantheon', 'Wukong', 'Aatrox', 'Mordekaiser', 'Vladimir', 'Kayle', 'Gragas'] },
  jg: { nome: 'Jungle', emoji: '🌿', campeoes: ['Lee Sin', "Kha'Zix", 'Evelynn', 'Amumu', 'Vi', 'Jarvan IV', 'Xin Zhao', 'Graves', 'Master Yi', 'Shyvana', 'Rengar', 'Nunu e Willump', 'Warwick', 'Diana', 'Wukong', 'Gragas', 'Rammus', 'Kayn', 'Ekko', 'Camille', 'Pantheon', 'Tryndamere', 'Fiddlesticks', 'Hecarim', 'Lillia', 'Morgana', 'Talon', 'Nocturne', 'Shaco', "Rek'Sai", 'Viego', 'Briar', 'Kindred'] },
  mid: { nome: 'Mid', emoji: '✨', campeoes: ['Ahri', 'Zed', 'Yasuo', 'Lux', 'Orianna', 'Twisted Fate', 'Akali', 'Katarina', 'Annie', 'Brand', 'Viktor', 'Zoe', 'Galio', 'Diana', 'Fizz', 'Kassadin', 'Veigar', 'Syndra', 'Seraphine', 'Aurelion Sol', 'Ekko', 'Yone', 'Irelia', 'Corki', 'Jayce', 'Pantheon', 'Malphite', 'Lissandra', 'Anivia', 'Xerath', 'Swain', 'Vladimir'] },
  adc: { nome: 'ADC', emoji: '🏹', campeoes: ['Jinx', 'Ashe', 'Ezreal', 'Miss Fortune', 'Vayne', "Kai'Sa", 'Caitlyn', 'Tristana', 'Draven', 'Lucian', 'Jhin', 'Varus', 'Xayah', 'Samira', 'Senna', 'Zeri', 'Sivir', 'Twitch', "Kog'Maw", 'Corki', 'Akshan', 'Nilah', 'Kalista', 'Aphelios', 'Ziggs'] },
  sup: { nome: 'Suporte', emoji: '💚', campeoes: ['Thresh', 'Blitzcrank', 'Leona', 'Lulu', 'Janna', 'Soraka', 'Nami', 'Sona', 'Yuumi', 'Braum', 'Alistar', 'Rakan', 'Pyke', 'Nautilus', 'Seraphine', 'Senna', 'Karma', 'Morgana', 'Zyra', 'Brand', 'Lux', 'Bard', 'Milio', 'Renata Glasc', 'Taric', 'Rell', 'Maokai'] },
};
const WR_ROTAS_ORDEM = ['top', 'jg', 'mid', 'adc', 'sup'];
let partidaWR = null; // { azul: {top,jg,mid,adc,sup}, vermelho: {...} } — cada vaga: {id, nome, campeao} ou null
function novoTimeWR() { return { top: null, jg: null, mid: null, adc: null, sup: null }; }
function contarWR() {
  if (!partidaWR) return 0;
  return WR_ROTAS_ORDEM.reduce((n, r) => n + (partidaWR.azul[r] ? 1 : 0) + (partidaWR.vermelho[r] ? 1 : 0), 0);
}
function textoTimesWR() {
  if (!partidaWR) return 'Não tem personalizada aberta, amor. Usa */wr* pra criar uma.';
  const linha = (time, rota) => {
    const j = time[rota];
    const r = WR_ROTAS[rota];
    return `${r.emoji} ${r.nome}: ${j ? `${j.nome} — *${j.campeao}*` : '_vaga livre_'}`;
  };
  const total = contarWR();
  return `⚔️ *WILD RIFT — PERSONALIZADA 5v5* (${total}/10)\n\n🔵 *TIME AZUL*\n${WR_ROTAS_ORDEM.map(r => linha(partidaWR.azul, r)).join('\n')}\n\n🔴 *TIME VERMELHO*\n${WR_ROTAS_ORDEM.map(r => linha(partidaWR.vermelho, r)).join('\n')}${total === 10 ? '\n\n🎮 *PERSONALIZADA FECHADA!* Abre o Wild Rift > Personalizada e bora, 10/10! 🔥' : '\n\nEscolhe sua rota: /topchampion /jgchampion /midchampion /adcchampion /supchampion'}`;
}
const advertencias = new Map();
const ultimaMensagemPorUsuario = new Map(); // grupo|jid -> timestamp da última mensagem (pra frase de demora: 24h sem falar)
try {
  if (fs.existsSync(ARQUIVO_ATIVIDADE)) {
    const salvo = JSON.parse(fs.readFileSync(ARQUIVO_ATIVIDADE, 'utf8'));
    for (const [chave, ts] of Object.entries(salvo)) ultimaMensagemPorUsuario.set(chave, ts);
  }
} catch { /* arquivo ainda não existe ou tá corrompido: começa do zero */ }
function salvarAtividade() {
  try { fs.writeFileSync(ARQUIVO_ATIVIDADE, JSON.stringify(Object.fromEntries(ultimaMensagemPorUsuario), null, 2)); } catch (e) { console.error('Erro ao salvar atividade.json:', e.message); }
}

// ---------- Jogos ----------
let forca = null; // {palavra, tentadas: [], erros, acertos}
const PALAVRAS_FORCA = ['IMPOSTOR', 'TRIPULANTE', 'SKYWALKER', 'AMONGUS', 'NAVE', 'VENTILACAO', 'TAREFA', 'ELETRICA', 'REATOR', 'OXIGENIO', 'DROIDE', 'JEDI', 'SITH'];
let adivinhacao = null; // {numero, tentativas}
let jogoForca = null; // placeholder

function textoLista() {
  if (!partida) return 'Não tem partida marcada, amor. Usa */jogo 21h* pra criar uma, vai.';
  const lista = partida.jogadores.length
    ? partida.jogadores.map((j, i) => `${i + 1}. ${j.nome}`).join('\n')
    : 'Ninguém entrou ainda. Digita */entrar*, gatinho.';
  return `🛸 *PARTIDA AMONG US*\n🕐 Quando: ${partida.hora}\n🗺️ Mapa: ${partida.mapa || 'a decidir'}\n🔑 Código da sala: ${partida.codigo || 'ainda não divulgado'}\n\n👥 Jogadores (${partida.jogadores.length}):\n${lista}`;
}

async function responder(sock, msg, texto, mentions) {
  await sock.sendMessage(msg.key.remoteJid, { text: texto, mentions }, { quoted: msg });
}
async function isAdmin(sock, jid, userJid) {
  try {
    const meta = await sock.groupMetadata(jid);
    const p = meta.participants.find(x => x.id === userJid);
    return p && (p.admin === 'admin' || p.admin === 'superadmin');
  } catch { return false; }
}
function mentionedJid(msg) {
  const ctx = msg.message?.extendedTextMessage?.contextInfo;
  return ctx?.mentionedJid?.[0] || ctx?.participant || null;
}
function textoFamilia(jid) {
  const u = usuario(jid);
  if (!u.familiaId || !dados.familias[u.familiaId]) return 'Você não tá em nenhuma família, amor. Casa com alguém ou cria uma com */criarfamilia Nome*.';
  const f = dados.familias[u.familiaId];
  const membros = f.membros.map(m => {
    const mu = usuario(m);
    let papel = '';
    if (mu.parceiro) papel = mu.casamentoDesde ? ' 💍 casado(a)' : ' 💜 namorando';
    if (mu.filhos.length) papel += ` 👶 ${mu.filhos.length} filho(s)`;
    if (mu.pais.length) papel += ' 🍼 filho(a)';
    return `• ${mu.nome}${papel}`;
  }).join('\n');
  return `🏠 *FAMÍLIA ${f.nome}*\n\n${membros}`;
}

// ---------- IA de verdade (Gemini, grátis) ----------
// Responde quando alguém fala com o Puppy no grupo, ou usa /ia <pergunta>.
// A chave vai na variável de ambiente GEMINI_API_KEY, nunca dentro do arquivo.

// ---------- GIFs de anime (waifu.pics, grátis, sem chave) ----------
async function enviarGifInteracao(sock, jid, msg, categoria, legenda, mentions) {
  try {
    const r = await fetch(`https://api.waifu.pics/sfw/${categoria}`);
    const data = await r.json();
    if (data?.url) {
      await sock.sendMessage(jid, { video: { url: data.url }, gifPlayback: true, caption: legenda, mentions }, { quoted: msg });
      return true;
    }
  } catch (e) { console.error('Erro GIF:', categoria, e.message); }
  return false;
}
// ---------- Boas-vindas com imagem de capa ----------
// Se existir um arquivo capa.jpg / capa.png / capa.webp na pasta do bot, ele é enviado
// junto com a mensagem de boas-vindas. Sem o arquivo, manda só o texto.
function arquivoCapa() {
  for (const nome of ['capa.jpg', 'capa.jpeg', 'capa.png', 'capa.webp']) {
    const caminho = path.join(__dirname, nome);
    if (fs.existsSync(caminho)) return caminho;
  }
  return null;
}
async function enviarBoasVindas(sock, id, p) {
  const texto = (dados.config?.bemvindo || aleatorio(PERSONALIDADE.boasVindas)).replaceAll('{nome}', '@' + p.split('@')[0]);
  const legenda = texto + '\n\n' + PERSONALIDADE.frasesRecorrentes.entrada;
  const capa = arquivoCapa();
  if (capa) {
    await sock.sendMessage(id, { image: fs.readFileSync(capa), caption: legenda, mentions: [p] });
  } else {
    await sock.sendMessage(id, { text: legenda, mentions: [p] });
  }
}

async function responderIA(sock, msg, pergunta, nomeAutor) {
  if (!GEMINI_API_KEY) { await responder(sock, msg, 'Minha IA tá sem chave, amor. Configura a GEMINI_API_KEY e me liga de novo. 😅'); return; }
  let ultimoStatus = 0;
  for (const modelo of MODELOS_IA) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${GEMINI_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: 'Você é o Puppy, o bot do grupo Skywalker no WhatsApp, com a personalidade do Ezreal de League of Legends: explorador prodígio, jovem, arrogante, charmoso, narcisista e debochado, sempre se achando o mais bonito e talentoso da sala, com referências a exploração, ruínas antigas, manopla arcana, Piltover e aventuras. Sem palavrão e sem xingamento: sarcasmo inteligente e limpo. Flerte leve, de zoeira, nunca explícito. Responda em português brasileiro, de forma curta e divertida, como um membro do grupo. Não diga que é uma IA do Google; você é o Puppy. Se não souber algo, zoa a pessoa em vez de inventar.' }] },
          contents: [{ parts: [{ text: `${nomeAutor || 'Alguém'} perguntou: ${pergunta}` }] }],
        }),
      });
      const data = await r.json();
      if (!r.ok) {
        ultimoStatus = r.status;
        console.error('Erro Gemini:', modelo, r.status, JSON.stringify(data).slice(0, 500));
        if (r.status === 404) continue; // modelo aposentado — tenta o próximo
        await responder(sock, msg, `Meu cérebro deu um bug agora (${r.status}), tenta de novo. 🤖`);
        return;
      }
      const textoIA = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!textoIA) { console.error('Gemini sem texto:', modelo, JSON.stringify(data).slice(0, 500)); await responder(sock, msg, 'Meu cérebro deu um bug agora, tenta de novo. 🤖'); return; }
      await responder(sock, msg, textoIA.trim());
      return;
    } catch (e) { console.error('Erro IA:', modelo, e.message); ultimoStatus = 0; }
  }
  await responder(sock, msg, `Não consegui pensar agora (${ultimoStatus || 'sem conexão'}), tenta de novo daqui a pouco. 🤖`);
}

// ---------- Comandos ----------
async function tratarMensagem(sock, msg) {
  if (!msg.message) return;
  const jid = msg.key.remoteJid;
  const isGroup = jid.endsWith('@g.us');
  const texto = msg.message.conversation || msg.message.extendedTextMessage?.text || '';
  // Grupo silencioso: o Puppy fica quietinho e só obedece /silencioso off (de um admin)
  if (isGroup && dados.gruposSilenciosos?.[jid] && texto.trim().toLowerCase() !== '/silencioso off' && texto.trim().toLowerCase() !== '/silencioso') return;
  if (isGroup && Array.isArray(dados.silenciados) && dados.silenciados.includes(msg.key.participant || msg.key.remoteJid)) return;
  // Frase recorrente: membro passou mais de 24h sem falar no grupo
  if (isGroup && texto) {
    const agora = Date.now();
    const autorMsg = msg.key.participant || msg.key.remoteJid;
    const chave = jid + '|' + autorMsg;
    const ultimo = ultimaMensagemPorUsuario.get(chave);
    ultimaMensagemPorUsuario.set(chave, agora);
    salvarAtividade(); // grava em atividade.json pra não perder a contagem se o bot reiniciar
    if (ultimo && agora - ultimo >= 24 * 60 * 60 * 1000) {
      await responder(sock, msg, `${PERSONALIDADE.frasesRecorrentes.demora} @${autorMsg.split('@')[0]} sumiu por mais de 24h, hein?`, [autorMsg]);
    }
  }
  if (isGroup && texto && !texto.startsWith(PREFIXO)) {
    // Frase recorrente: flerte com o Puppy
    const t = texto.toLowerCase();
    if ((t.includes('puppy') || t.includes('r2-d2') || t.includes('r2d2')) && ['te amo', 'lindo', 'gostoso', 'quero você', 'namora comigo', 'flert'].some(p => t.includes(p))) {
      await responder(sock, msg, PERSONALIDADE.frasesRecorrentes.flerte);
      return;
    }
    // IA de verdade: falar com o Puppy (mencionar ele, ou responder uma mensagem dele)
    const citouBot = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.some(id => sock.user && id === sock.user.id);
    const respondeuBot = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage && msg.message.extendedTextMessage.contextInfo.participant === (sock.user && sock.user.id);
    if (t.includes('puppy') || t.includes('r2-d2') || t.includes('r2d2') || citouBot || respondeuBot) {
      const pergunta = texto.replace(/@?puppy/gi, '').replace(/@?r2-?d2/gi, '').trim() || texto;
      await responderIA(sock, msg, pergunta, msg.pushName);
      return;
    }
    return;
  }
  if (!texto.startsWith(PREFIXO)) return;

  const [cmdRaw, ...resto] = texto.trim().split(/\s+/);
  const comando = cmdRaw.slice(1).toLowerCase();
  const arg = resto.join(' ');
  const pushName = msg.pushName;
  const autor = msg.key.participant || msg.key.remoteJid;
  const alvo = mentionedJid(msg);
  const eu = usuario(autor, pushName);
  const nomeAutor = eu.nome;
  ganharXP(eu, 5); salvar();

  // ----- Menu -----
  if (comando === 'menu' || comando === 'ajuda' || comando === 'help') {
    await responder(sock, msg,
      `🤖 *${NOME_BOT} — MENU*

` +
      `🌌 *SKYWALKER SOCIAL*
/namorar @pessoa — pedir em namoro
/aceitar / /recusar — responder um pedido
/casar @pessoa — só depois de 24h namorando
/divorcio — terminar o casamento
/adotar @pessoa — só depois de 24h casados
/abandonar @filho — desfaz uma adoção
/deserdar @filho — tirar o filho da família
/sairfamilia — filho sai da família
/criarfamilia Nome — criar uma família
/familia — ver sua família\n/fotofamilia — responde uma imagem pra virar a foto da família
/perfil — sua ficha completa
/amizade @pessoa — compatibilidade (vira amigo ou inimigo)
/inimigos — sorteia dois rivais

` +
      `😈 *INTERAÇÕES*
/chutar @pessoa / /beijar @pessoa / /morder @pessoa
/tapa @pessoa / /abraçar @pessoa / /socar @pessoa
/flertar @pessoa / /cantada / /elogio / /provocar / /roast @pessoa

` +
      `🪙 *SKYWALKER RANKING / ECONOMIA*
/rank — ranking de SKYCOINS
/trabalhar — ganha 20 a 80 SKYCOINS
/transferir @pessoa 100 — transfere moedas
/apostar 100 — 50% ganha o dobro, 50% perde
/skycoins +50 @pessoa — dar moedas (só admin)
/skycoins -50 @pessoa — tirar moedas (só admin)
/skycoins — ver seu saldo
/loja — itens à venda (Skywalker + Minecraft)
/comprar <item> — compra um item
/status — sua vida, nível e buffs
/minerar — minera com a picareta (ganha minério + moedas)
/cortar — corta madeira com o machado
/lutar — luta com mob (precisa de espada ou machado)
/usar <item> — usa maçã, poção ou Ender Pearl
/vender <item> — vende minério e madeira
/inventario — seus itens
/roubar @pessoa — tenta roubar (50% de chance)
/cassino 7 — sorteia um número de 1 a 10

` +
      `🎲 *DIVERSÃO*
/frasedodia — motivação com sarcasmo (1x a cada 24h)
/destino [@pessoa] — sorteia uma situação absurda
/sorteio — sorteia alguém do grupo
/expor — sorteia alguém pra ser exposto
/verdade / /desafio / /conselho
/horoscopo / /previsao [@pessoa] / /personalidade [@pessoa]
/detector [@pessoa] — nível de falsidade

` +
      `🎮 *AMONG US*
/jogo 21h / /entrar / /sair / /lista
/addsala CODIGO / /sala / /mapa Polus
/impostor — só no privado
/cancelar — cancela a partida

` +
      `⚔️ *WILD RIFT — PERSONALIZADA 5v5*
/wr — criar/ver a personalizada
/topchampion / /jgchampion / /midchampion / /adcchampion / /supchampion — escolhe a rota e eu sorteio seu campeão
/times — ver os dois times
/wrcancelar — cancela a personalizada

` +
      `🎲 *JOGOS*
/forca / /letra A — jogo da forca
/adivinhar / /palpite 42 — adivinhação (1 a 100)
/sortear bonito — "o mais bonito é..."

` +
      `🎵 *MÍDIA*
/musica nome — tenta baixar e enviar
/imagem termo — busca uma imagem
/figurinha — responde uma imagem pra virar figurinha

` +
      `🛡️ *ADMIN*
/regras — regras do grupo
/regras aceitar — registra que você leu
/aviso texto / /anuncio texto — comunicados (marca todos)
/adv @pessoa motivo (3ª = ban) / /listadv / /ban @pessoa
/silenciar @pessoa / /dessilenciar @pessoa
/limpar — responde uma mensagem pra apagar
/bemvindo texto / /despedida texto — mensagens do sistema
/denunciar @pessoa motivo / /painel — infos do grupo
/grupo f / /grupo a / /tagall mensagem
/flerte on / /flerte off\n/silencioso on / /silencioso off — Puppy quietinho nesse grupo (só admin)

` +
      `🤖 *SKYWALKER AI*
/puppy — oi do Puppy
/ia sua pergunta — pergunta pra IA (ou só falar comigo no grupo)`);
    return;
  }

  if (comando === 'puppy' || comando === 'r2d2') { await responder(sock, msg, aleatorio(PERSONALIDADE.saudacao)); return; }
  if (comando === 'ia' || comando === 'pergunta') {
    if (!arg) { await responder(sock, msg, 'Pergunta aí, amor: */ia sua pergunta*'); return; }
    await responderIA(sock, msg, arg, nomeAutor); return;
  }
  if (comando === 'flerte') {
    if (!await isAdmin(sock, jid, autor)) { await responder(sock, msg, 'Só admin mexe nisso, amor.'); return; }
    if (arg.toLowerCase() === 'off') { PERSONALIDADE.flerteLigado = false; await responder(sock, msg, 'Tá bom, tá bom... flerte desligado. Fiquei comportado. 🙄'); }
    else { PERSONALIDADE.flerteLigado = true; await responder(sock, msg, 'Flerte ligado de novo, gatinho. 😈'); }
    return;
  }
  if (comando === 'flertar') {
    if (!PERSONALIDADE.flerteLigado) { await responder(sock, msg, 'Meu flerte tá desligado... pede pra um admin ligar com /flerte on.'); return; }
    if (alvo && sock.user && alvo === sock.user.id) { await responder(sock, msg, PERSONALIDADE.frasesRecorrentes.flerte, [alvo]); return; }
    if (!alvo) { await responder(sock, msg, 'Marca alguém pra flertar, amor: */flertar @pessoa*'); return; }
    const compat = Math.floor(Math.random() * 101);
    const resultados = ['constrangimento público detectado.', 'romance improvável detectado.', 'desastre total detectado.', 'química suspeita detectada.', 'vergonha alheia em nível crítico.', 'quase... quase deu certo.', 'tensão romântica detectada. Fujam.'];
    await responder(sock, msg, `⚠️ SKYWALKER SYSTEM
@${autor.split('@')[0]} tentou flertar com @${alvo.split('@')[0]}.
Resultado: ${aleatorio(resultados)}
Compatibilidade: ${compat}%.`, [autor, alvo]); return;
  }
  if (comando === 'cantada') {
    if (!PERSONALIDADE.flerteLigado) { await responder(sock, msg, 'Meu flerte tá desligado... pede pra um admin ligar com /flerte on.'); return; }
    if (alvo && sock.user && alvo === sock.user.id) { await responder(sock, msg, PERSONALIDADE.frasesRecorrentes.flerte, [alvo]); return; }
    const quem = alvo ? `@${alvo.split('@')[0]}` : nomeAutor;
    await responder(sock, msg, `${quem}, ${aleatorio(PERSONALIDADE.cantadas)}`, alvo ? [alvo] : undefined); return;
  }
  if (comando === 'elogio') {
    const quem = alvo ? `@${alvo.split('@')[0]}` : nomeAutor;
    await responder(sock, msg, `${quem}, você é o melhor jogador desse grupo, não aceito discussão. 😌`, alvo ? [alvo] : undefined); return;
  }
  if (comando === 'provocar') { await responder(sock, msg, `${nomeAutor}, ${aleatorio(PERSONALIDADE.provocacoes)} E olha que eu tô sendo gentil, hein? ${xingar()}...`); return; }

  // ----- FAMÍLIA / RELACIONAMENTO -----
  if (comando === 'namorar') {
    if (!alvo) { await responder(sock, msg, 'Marca a pessoa, amor: */namorar @pessoa*'); return; }
    if (alvo === autor) { await responder(sock, msg, 'Namorar você mesmo? Que triste, hein...'); return; }
    if (eu.parceiro) { await responder(sock, msg, 'Você já tá namorando/casado, amor. Termina primeiro, né?'); return; }
    const outro = usuario(alvo);
    if (outro.parceiro) { await responder(sock, msg, `@${alvo.split('@')[0]} já tá comprometido, gatinho. Escolhe outro.`, [alvo]); return; }
    dados.propostas[alvo] = { tipo: 'namoro', de: autor, para: alvo, data: new Date().toISOString() };
    salvar();
    await responder(sock, msg, `💜 @${alvo.split('@')[0]}, ${nomeAutor} tá te pedindo em namoro!\n\nResponde com */aceitar* ou */recusar* — e pensa bem, hein?`, [alvo]);
    return;
  }
  if (comando === 'aceitar' || comando === 'recusar') {
    const proposta = dados.propostas[autor];
    if (!proposta) { await responder(sock, msg, 'Não tem nenhum pedido pra você, amor. Ninguém te quer... brincadeira. 😏'); return; }
    if (comando === 'recusar') {
      delete dados.propostas[autor]; salvar();
      await responder(sock, msg, `💔 ${nomeDe(proposta.de)}, ${nomeAutor} recusou seu pedido de ${proposta.tipo}. Que situação, hein?`, [proposta.de]);
      return;
    }
    // aceitar
    if (proposta.tipo === 'namoro') {
      eu.parceiro = proposta.de; eu.namoroDesde = new Date().toISOString(); eu.casamentoDesde = null;
      const outro = usuario(proposta.de); outro.parceiro = autor; outro.namoroDesde = eu.namoroDesde; outro.casamentoDesde = null;
      delete dados.propostas[autor]; salvar();
      await responder(sock, msg, `💜 *NAMORO OFICIAL!* ${nomeDe(proposta.de)} e ${nomeAutor} estão namorando!\n\nPra casar, precisam de 24h namorando. Contagem regressiva, amores. 💍`, [proposta.de, autor]);
    } else if (proposta.tipo === 'casamento') {
      eu.parceiro = proposta.de; eu.casamentoDesde = new Date().toISOString(); eu.casamentos = (eu.casamentos || 0) + 1;
      const outro = usuario(proposta.de); outro.parceiro = autor; outro.casamentoDesde = eu.casamentoDesde; outro.casamentos = (outro.casamentos || 0) + 1;
      // cria a família do casal
      const familiaId = 'fam_' + Date.now();
      dados.familias[familiaId] = { nome: `Família ${eu.nome} & ${outro.nome}`, membros: [autor, proposta.de], criador: autor };
      eu.familiaId = familiaId; outro.familiaId = familiaId;
      delete dados.propostas[autor]; salvar();
      await responder(sock, msg, `💍 *CASAMENTO!* ${nomeDe(proposta.de)} e ${nomeAutor} casaram!\n\nFamília criada: *${dados.familias[familiaId].nome}*\nDepois de 24h casados, vocês podem adotar com */adotar @pessoa* 👶`, [proposta.de, autor]);
    } else if (proposta.tipo === 'adocao') {
      // proposta.de é um dos pais (quem pediu), o outro pai é o parceiro dele
      const pai1 = usuario(proposta.de);
      const pai2Jid = pai1.parceiro;
      eu.pais = [proposta.de, pai2Jid].filter(Boolean);
      eu.familiaId = pai1.familiaId;
      pai1.filhos.push(autor);
      if (pai2Jid) usuario(pai2Jid).filhos.push(autor);
      if (pai1.familiaId && dados.familias[pai1.familiaId]) dados.familias[pai1.familiaId].membros.push(autor);
      delete dados.propostas[autor]; salvar();
      await responder(sock, msg, `👶 *ADOÇÃO!* ${nomeAutor} agora é filho(a) de ${nomeDe(proposta.de)} e ${pai2Jid ? nomeDe(pai2Jid) : '?'}. Bem-vindo à família, amor!`, [proposta.de, autor]);
    }
    return;
  }
  if (comando === 'casar') {
    if (!alvo) { await responder(sock, msg, 'Marca a pessoa: */casar @pessoa*'); return; }
    if (eu.parceiro !== alvo) { await responder(sock, msg, 'Vocês nem namoram, amor. Primeiro */namorar @pessoa*, depois a gente vê.'); return; }
    if (eu.casamentoDesde) { await responder(sock, msg, 'Vocês já são casados, gatinho. Quer casar de novo?'); return; }
    const horas = horasDesde(eu.namoroDesde);
    if (horas < TEMPO_NAMORO_HORAS) {
      await responder(sock, msg, `Calma, amor! Vocês namoram há ${horas.toFixed(1)}h. Pra casar precisa de ${TEMPO_NAMORO_HORAS}h namorando. Faltam ${(TEMPO_NAMORO_HORAS - horas).toFixed(1)}h. 💍`);
      return;
    }
    dados.propostas[alvo] = { tipo: 'casamento', de: autor, para: alvo, data: new Date().toISOString() };
    salvar();
    await responder(sock, msg, `💍 @${alvo.split('@')[0]}, ${nomeAutor} tá te pedindo em casamento!\n\nResponde com */aceitar* ou */recusar*`, [alvo]);
    return;
  }
  if (comando === 'divorcio') {
    if (!eu.casamentoDesde || !eu.parceiro) { await responder(sock, msg, 'Você nem é casado, amor. Divórcio de quê?'); return; }
    const ex = eu.parceiro;
    const exU = usuario(ex);
    eu.parceiro = null; eu.namoroDesde = null; eu.casamentoDesde = null;
    exU.parceiro = null; exU.namoroDesde = null; exU.casamentoDesde = null;
    // filhos ficam com a família? Mantém a família, mas o casal sai do status de casado
    salvar();
    await responder(sock, msg, `💔 *DIVÓRCIO!* ${nomeAutor} e ${nomeDe(ex)} não são mais casados. Foi bom enquanto durou... ou não.`, [ex]);
    return;
  }
  if (comando === 'adotar') {
    if (!alvo) { await responder(sock, msg, 'Marca quem você quer adotar: */adotar @pessoa*'); return; }
    if (!eu.casamentoDesde || !eu.parceiro) { await responder(sock, msg, 'Só quem é casado pode adotar, amor. Primeiro casa, depois adota.'); return; }
    const horas = horasDesde(eu.casamentoDesde);
    if (horas < TEMPO_CASAMENTO_HORAS) {
      await responder(sock, msg, `Calma! Vocês casaram há ${horas.toFixed(1)}h. Pra adotar precisa de ${TEMPO_CASAMENTO_HORAS}h casados. Faltam ${(TEMPO_CASAMENTO_HORAS - horas).toFixed(1)}h. 👶`);
      return;
    }
    const filho = usuario(alvo);
    if (filho.pais.length) { await responder(sock, msg, `@${alvo.split('@')[0]} já tem pais, amor. Não dá pra adotar quem já tem família.`, [alvo]); return; }
    dados.propostas[alvo] = { tipo: 'adocao', de: autor, para: alvo, data: new Date().toISOString() };
    salvar();
    await responder(sock, msg, `👶 @${alvo.split('@')[0]}, ${nomeAutor} e ${nomeDe(eu.parceiro)} querem te adotar!\n\nResponde com */aceitar* ou */recusar*`, [alvo, eu.parceiro]);
    return;
  }
  if (comando === 'deserdar') {
    if (!alvo) { await responder(sock, msg, 'Marca o filho: */deserdar @filho*'); return; }
    if (!eu.filhos.includes(alvo)) { await responder(sock, msg, `@${alvo.split('@')[0]} não é seu filho, amor. Não inventa.`, [alvo]); return; }
    eu.filhos = eu.filhos.filter(f => f !== alvo);
    if (eu.parceiro) { const p = usuario(eu.parceiro); p.filhos = p.filhos.filter(f => f !== alvo); }
    const filho = usuario(alvo); filho.pais = []; filho.familiaId = null;
    if (eu.familiaId && dados.familias[eu.familiaId]) dados.familias[eu.familiaId].membros = dados.familias[eu.familiaId].membros.filter(m => m !== alvo);
    salvar();
    await responder(sock, msg, `🚫 ${nomeAutor} deserdou @${alvo.split('@')[0]}. Que família é essa, hein?`, [alvo]);
    return;
  }
  if (comando === 'sairfamilia') {
    if (!eu.pais.length && !eu.familiaId) { await responder(sock, msg, 'Você nem tá numa família, amor. Sair de onde?'); return; }
    const paisAntes = [...eu.pais];
    eu.pais.forEach(p => { const pu = usuario(p); pu.filhos = pu.filhos.filter(f => f !== autor); });
    eu.pais = [];
    if (eu.familiaId && dados.familias[eu.familiaId]) dados.familias[eu.familiaId].membros = dados.familias[eu.familiaId].membros.filter(m => m !== autor);
    eu.familiaId = null;
    salvar();
    await responder(sock, msg, `👋 ${nomeAutor} saiu da família. Independência, amor! ${paisAntes.length ? 'Seus pais vão sentir sua falta... ou não.' : ''}`);
    return;
  }
  if (comando === 'criarfamilia') {
    if (!arg) { await responder(sock, msg, 'Dá um nome pra família: */criarfamilia Silva*'); return; }
    if (eu.familiaId) { await responder(sock, msg, 'Você já tá numa família, amor. Sai dela primeiro com */sairfamilia* ou casa com alguém.'); return; }
    const familiaId = 'fam_' + Date.now();
    dados.familias[familiaId] = { nome: arg, membros: [autor], criador: autor };
    eu.familiaId = familiaId;
    salvar();
    await responder(sock, msg, `🏠 Família *${arg}* criada! Você é o chefe. Chama o povo pra entrar casando com você... ou não, né?`);
    return;
  }
  if (comando === 'familia') {
    const fam = eu.familiaId ? dados.familias[eu.familiaId] : null;
    const texto = textoFamilia(autor);
    if (fam?.foto && fs.existsSync(fam.foto)) {
      await sock.sendMessage(jid, { image: fs.readFileSync(fam.foto), caption: texto }, { quoted: msg });
    } else { await responder(sock, msg, texto); }
    return;
  }
  if (comando === 'fotofamilia') {
    if (!eu.familiaId || !dados.familias[eu.familiaId]) { await responder(sock, msg, 'Você não tá numa família, amor. Cria uma com /criarfamilia ou casa com alguém primeiro.'); return; }
    const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    if (!quoted) { await responder(sock, msg, 'Responde uma imagem com */fotofamilia* pra ela virar a foto da sua família.'); return; }
    try {
      const buffer = await downloadMediaMessage({ message: quoted }, 'buffer', {});
      const caminho = path.join(__dirname, `foto-familia-${eu.familiaId}.jpg`);
      fs.writeFileSync(caminho, buffer);
      dados.familias[eu.familiaId].foto = caminho; salvar();
      await responder(sock, msg, `📸 Foto da família *${dados.familias[eu.familiaId].nome}* atualizada! Usa /familia pra ver.`);
    } catch { await responder(sock, msg, 'Não consegui salvar essa foto, amor. Tenta outra imagem.'); }
    return;
  }
  if (comando === 'perfil') {
    const nivel = nivelDe(eu.xp);
    const status = eu.casamentoDesde ? `💍 Casado(a) com ${nomeDe(eu.parceiro)} há ${horasDesde(eu.casamentoDesde).toFixed(1)}h`
      : eu.parceiro ? `💜 Namorando ${nomeDe(eu.parceiro)} há ${horasDesde(eu.namoroDesde).toFixed(1)}h`
      : '💔 Solteiro(a)';
    const filhos = eu.filhos.length ? `\n👶 Filhos adotivos: ${eu.filhos.map(f => nomeDe(f)).join(', ')}` : '\n👶 Filhos adotivos: nenhum';
    const pais = eu.pais.length ? `\n🍼 Pais: ${eu.pais.map(p => nomeDe(p)).join(' e ')}` : '';
    const amigos = eu.amigos.length ? eu.amigos.map(a => nomeDe(a)).join(', ') : 'ninguém ainda';
    const inimigos = eu.inimigos.length ? eu.inimigos.map(a => nomeDe(a)).join(', ') : 'ninguém ainda';
    const ficha = `👤 *PERFIL — ${nomeAutor}*\n` +
      `📅 Entrou no grupo em: ${formatarData(eu.entradaEm)}\n` +
      `🪙 SKYCOINS: ${eu.moedas || 0}\n` +
      `⭐ Nível ${nivel} (${tituloDe(nivel)}) — ${eu.xp || 0} XP\n` +
      `${status}\n💍 Casamentos: ${eu.casamentos || 0}${filhos}${pais}\n` +
      `💚 Amigos: ${amigos}\n😈 Inimigos: ${inimigos}\n` +
      `🏠 Família: ${eu.familiaId ? dados.familias[eu.familiaId]?.nome || 'nenhuma' : 'nenhuma'}\n` +
      `📜 Regras: ${eu.regrasAceitas ? 'aceitas ✅' : 'ainda não aceitas — use /regras aceitar'}`;
    try {
      const foto = await sock.profilePictureUrl(autor, 'image');
      await sock.sendMessage(jid, { image: { url: foto }, caption: ficha }, { quoted: msg });
    } catch {
      await responder(sock, msg, ficha);
    }
    return;
  }

  // ----- INTERAÇÕES -----
  if (comando === 'chutar' || comando === 'beijar' || comando === 'morder' || comando === 'matar') {
    if (!alvo) { await responder(sock, msg, `Marca alguém, amor: /${comando} @pessoa`); return; }
    const frases = {
      chutar: [`${nomeAutor} deu um chute em @${alvo.split('@')[0]}! Que violência, hein? 😈`, `${nomeAutor} chutou @${alvo.split('@')[0]}... e ainda riu. Que ódio, né?`],
      beijar: [`${nomeAutor} beijou @${alvo.split('@')[0]}! 😘 Que romântico... ou que atrevido?`, `${nomeAutor} roubou um beijo de @${alvo.split('@')[0]}! Eita!`],
      morder: [`${nomeAutor} mordeu @${alvo.split('@')[0]}! Au! Isso é carinho ou briga? 😈`, `${nomeAutor} deu uma mordida em @${alvo.split('@')[0]}... cuidado, que morde de novo.`],
      matar: [`${nomeAutor} "matou" @${alvo.split('@')[0]}! Isso é só brincadeira, hein? 😈`, `${nomeAutor} eliminou @${alvo.split('@')[0]} da partida da vida. F.`],
    };
    const legenda = aleatorio(frases[comando]);
    const gif = { chutar: 'kick', beijar: 'kiss', morder: 'bite', matar: 'kill' }[comando];
    if (!(await enviarGifInteracao(sock, jid, msg, gif, legenda, [alvo]))) await responder(sock, msg, legenda, [alvo]);
    return;
  }

  // ----- MÍDIA: música, imagem, figurinha -----
  if (comando === 'musica') {
    if (!arg) { await responder(sock, msg, 'Me diz qual música: */musica nome da música*'); return; }
    await responder(sock, msg, `🎵 Procurando "${arg}"... se eu achar, eu mando aqui. Se não achar, a culpa não é minha, tá?`);
    // Tenta baixar com yt-dlp (precisa estar instalado no Termux: pkg install yt-dlp)
    // Se não tiver yt-dlp, manda o link do YouTube pra pessoa ouvir.
    const busca = encodeURIComponent(arg + ' música');
    const link = `https://www.youtube.com/results?search_query=${busca}`;
    const YTDLP = (__dirname.includes("render") || fs.existsSync(path.join(__dirname, "yt-dlp"))) ? "./yt-dlp" : "yt-dlp";
    exec(`(${YTDLP} --no-check-certificate --js-runtimes node --extractor-args "youtube:player_client=android,ios,web" --force-ipv4 -f "bestaudio[ext=m4a]/bestaudio" -o "${__dirname}/musica.m4a" "ytsearch1:${arg}" || yt-dlp --no-check-certificate --js-runtimes node --extractor-args "youtube:player_client=android,ios,web" --force-ipv4 -f "bestaudio[ext=m4a]/bestaudio" -o "${__dirname}/musica.m4a" "ytsearch1:${arg}" || python3 -m yt_dlp --no-check-certificate --js-runtimes node --extractor-args "youtube:player_client=android,ios,web" --force-ipv4 -f "bestaudio[ext=m4a]/bestaudio" -o "${__dirname}/musica.m4a" "ytsearch1:${arg}")`, { timeout: 120000 }, async (err, stdout, stderr) => {
      if (err) console.log('Erro musica yt-dlp:', String(err && err.message || err).slice(0, 200), 'STDOUT:', String(stdout || '').slice(0, 2000), 'STDERR:', String(stderr || '').slice(0, 2000));
      if (err) {
        await responder(sock, msg, `🎵 Não consegui baixar "${arg}" aqui — tenta de novo, às vezes o YouTube bloqueia. Ouve aqui enquanto isso: ${link}`);
        return;
      }
      try {
        const arquivo = fs.existsSync(path.join(__dirname, 'musica.m4a')) ? path.join(__dirname, 'musica.m4a') : path.join(__dirname, 'musica.mp3');
        if (fs.existsSync(arquivo)) {
          await sock.sendMessage(jid, { audio: fs.readFileSync(arquivo), mimetype: 'audio/mp4', fileName: `${arg}.mp3` }, { quoted: msg });
          fs.unlinkSync(arquivo);
        } else { await responder(sock, msg, `🎵 Baixei, mas não achei o arquivo. Ouve aqui: ${link}`); }
      } catch (e) { await responder(sock, msg, `🎵 Deu erro ao enviar: ${link}`); }
    });
    return;
  }
  if (comando === 'imagem') {
    if (!arg) { await responder(sock, msg, 'Me diz o que buscar: */imagem gato fofo*'); return; }
    // Busca de verdade, sem chave: DuckDuckGo Imagens (busca na web inteira, inclusive
    // imagens do Pinterest — o Pinterest direto é bloqueado, dá 403 Forbidden e exige login,
    // não tem API grátis), depois Openverse e Wikimedia Commons como reserva.
    try {
      let urlImg = null;
      try {
        const r1 = await fetch(`https://duckduckgo.com/?q=${encodeURIComponent(arg)}&iax=images&ia=images`, { headers: { 'User-Agent': 'Mozilla/5.0' } });
        const html = await r1.text();
        const vqd = (html.match(/vqd=([\d-]+)/) || [])[1];
        if (vqd) {
          const r2 = await fetch(`https://duckduckgo.com/i.js?l=us-en&o=json&q=${encodeURIComponent(arg)}&vqd=${vqd}&f=,,,&p=1`, { headers: { 'User-Agent': 'Mozilla/5.0', Referer: 'https://duckduckgo.com/' } });
          const d = await r2.json();
          const achadas = (d.results || []).map(x => x.image).filter(Boolean);
          if (achadas.length) urlImg = aleatorio(achadas);
        }
      } catch (e) { console.error('Erro DDG imagem:', e.message); }
      if (!urlImg) {
        try {
          const r = await fetch(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(arg)}&page_size=5`);
          const d = await r.json();
          const achadas = (d.results || []).filter(x => x.url && /\.(jpe?g|png|webp)(\?|$)/i.test(x.url));
          if (achadas.length) urlImg = aleatorio(achadas).url;
        } catch {}
      }
      if (!urlImg) {
        try {
          const r = await fetch(`https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrsearch=${encodeURIComponent(arg)}&gsrnamespace=6&gsrlimit=5&prop=imageinfo&iiprop=url&iiurlwidth=800`);
          const d = await r.json();
          const paginas = Object.values(d.query?.pages || {});
          const comThumb = paginas.filter(pg => pg.imageinfo?.[0]?.thumburl);
          if (comThumb.length) urlImg = aleatorio(comThumb).imageinfo[0].thumburl;
        } catch {}
      }
      if (!urlImg) { await responder(sock, msg, `🖼️ Não achei imagem de "${arg}" agora. Tenta outra palavra, amor.`); return; }
      const rb = await fetch(urlImg, { headers: { 'User-Agent': 'PuppyBot/1.0' } });
      if (!rb.ok) throw new Error('download ' + rb.status);
      const buf = Buffer.from(await rb.arrayBuffer());
      await sock.sendMessage(jid, { image: buf, caption: `🖼️ Imagem de "${arg}"` }, { quoted: msg });
    } catch { await responder(sock, msg, `🖼️ Não consegui baixar a imagem de "${arg}". Tenta de novo, amor.`); }
    return;
  }
  if (comando === 'figurinha' || comando === 'sticker') {
    const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    if (!quoted) { await responder(sock, msg, 'Responde uma imagem com */figurinha* pra eu transformar ela em figurinha, amor.'); return; }
    try {
      const buffer = await downloadMediaMessage({ message: quoted }, 'buffer', {});
      await sock.sendMessage(jid, { sticker: buffer }, { quoted: msg });
    } catch { await responder(sock, msg, 'Não consegui fazer a figurinha dessa imagem, amor. Tenta outra.'); }
    return;
  }

  // ----- Among Us -----
  if (comando === 'jogo') { partida = { hora: arg || 'hoje à noite', codigo: null, mapa: null, jogadores: [] }; await responder(sock, msg, `🛸 *NOVA PARTIDA!*\nQuando: ${partida.hora}\n\nQuem vai? Digita */entrar*, gatinho.`); return; }
  if (comando === 'entrar') {
    if (!partida) { await responder(sock, msg, 'Não tem partida, amor. Usa */jogo 21h* primeiro.'); return; }
    if (partida.jogadores.some(j => j.id === autor)) { await responder(sock, msg, 'Você já tá na lista, gatinho. Calma. 😏'); return; }
    partida.jogadores.push({ id: autor, nome: nomeAutor });
    await responder(sock, msg, `✅ ${nomeAutor} entrou! (${partida.jogadores.length} jogadores)\n\n${textoLista()}`); return;
  }
  if (comando === 'sair') { if (!partida) return; partida.jogadores = partida.jogadores.filter(j => j.id !== autor); await responder(sock, msg, `👋 ${nomeAutor} saiu. Vai sentir minha falta, né?`); return; }
  if (comando === 'lista') { await responder(sock, msg, textoLista()); return; }
  if (comando === 'addsala' || comando === 'codigo') {
    if (!partida) { await responder(sock, msg, 'Cria a partida primeiro, amor. */jogo*'); return; }
    partida.codigo = (arg || '').toUpperCase();
    await responder(sock, msg, `🔑 Código salvo: *${partida.codigo}*\nUsa */sala* pra chamar todo mundo, vai.`); return;
  }
  if (comando === 'sala') {
    if (!partida || !partida.codigo) { await responder(sock, msg, 'Ainda não tem código, gatinho. Usa */addsala CODIGO*'); return; }
    try { const meta = await sock.groupMetadata(jid); const todos = meta.participants.map(p => p.id); await responder(sock, msg, `🛸 *SALA ABERTA!*\n🔑 Código: *${partida.codigo}*\n🗺️ Mapa: ${partida.mapa || 'a decidir'}\n\nEntrem no Among Us > Online > Entrar com código!`, todos); }
    catch { await responder(sock, msg, `🔑 Código: *${partida.codigo}*`); } return;
  }
  if (comando === 'mapa') { if (!partida) { await responder(sock, msg, 'Cria a partida primeiro, amor.'); return; } partida.mapa = arg || partida.mapa; await responder(sock, msg, `🗺️ Mapa da partida: *${partida.mapa}* — bom gosto, hein?`); return; }
  if (comando === 'impostor') {
    if (isGroup) { await responder(sock, msg, '🤫 O sorteio é no privado, amor, senão todo mundo vê! Me chama no PV e digita */impostor*.'); return; }
    if (!partida || partida.jogadores.length < 4) { await responder(sock, msg, 'Precisa de pelo menos 4 jogadores, gatinho.'); return; }
    const sorteados = [...partida.jogadores].sort(() => Math.random() - 0.5).slice(0, 2);
    await responder(sock, msg, `🕵️ *IMPOSTORES SORTEADOS:*\n${sorteados.map(j => `• ${j.nome}`).join('\n')}\n\nNão conta pra ninguém! 🤫`); return;
  }
  // ----- Wild Rift — personalizada 5v5 -----
  if (comando === 'wr') {
    if (!partidaWR) partidaWR = { azul: novoTimeWR(), vermelho: novoTimeWR() };
    await responder(sock, msg, `⚔️ *PERSONALIZADA WILD RIFT CRIADA!*\n\n10 jogadores, 2 times de 5. Escolhe sua rota que eu sorteio o campeão:\n/topchampion 🛡️ /jgchampion 🌿 /midchampion ✨ /adcchampion 🏹 /supchampion 💚\n\n${textoTimesWR()}`); return;
  }
  if (comando === 'times' || comando === 'wrtimes') { await responder(sock, msg, textoTimesWR()); return; }
  if (comando === 'wrcancelar') { partidaWR = null; await responder(sock, msg, '❌ Personalizada cancelada. Usa */wr* pra criar outra.'); return; }
  const rotaPorComando = { topchampion: 'top', jgchampion: 'jg', junglechampion: 'jg', midchampion: 'mid', adcchampion: 'adc', supchampion: 'sup', suportechampion: 'sup' };
  if (rotaPorComando[comando]) {
    const rota = rotaPorComando[comando];
    const r = WR_ROTAS[rota];
    if (!partidaWR) partidaWR = { azul: novoTimeWR(), vermelho: novoTimeWR() };
    // tira o jogador de onde ele estava (troca de rota ou novo sorteio)
    for (const time of [partidaWR.azul, partidaWR.vermelho]) for (const k of WR_ROTAS_ORDEM) if (time[k] && time[k].id === autor) time[k] = null;
    let time = null, cor = '';
    if (!partidaWR.azul[rota]) { time = partidaWR.azul; cor = '🔵 AZUL'; }
    else if (!partidaWR.vermelho[rota]) { time = partidaWR.vermelho; cor = '🔴 VERMELHO'; }
    else { await responder(sock, msg, `😅 As duas vagas de ${r.nome} já estão ocupadas, amor. Tenta outra rota ou espera alguém sair.`); return; }
    const usados = [];
    for (const t of [partidaWR.azul, partidaWR.vermelho]) for (const k of WR_ROTAS_ORDEM) if (t[k]) usados.push(t[k].campeao);
    const livres = r.campeoes.filter(c => !usados.includes(c));
    const campeao = aleatorio(livres.length ? livres : r.campeoes);
    time[rota] = { id: autor, nome: nomeAutor, campeao };
    const total = contarWR();
    await responder(sock, msg, `${r.emoji} *${nomeAutor} vai de ${campeao}* no ${r.nome} — Time ${cor}! (${total}/10)\n\n${textoTimesWR()}`); return;
  }
  if (comando === 'regras') {
    if (arg.toLowerCase().trim() === 'aceitar') {
      eu.regrasAceitas = true; eu.regrasAceitasEm = new Date().toISOString(); salvar();
      await responder(sock, msg, `✅ ${nomeAutor} leu e aceitou as regras do grupo. Registrado no sistema, amor. Não vem dizer depois que não sabia. 😏`); return;
    }
    await responder(sock, msg, `╔══════════════════════════════╗
　　✦ 𝐒𝐊𝐘𝐖𝐀𝐋𝐊𝐄𝐑 ✦
　　 𝐂𝐎́𝐃𝐈𝐆𝐎 𝐃𝐄 𝐂𝐎𝐍𝐃𝐔𝐓𝐀
╚══════════════════════════════╝

⌬ ANTES DE EMBARCAR, LEIA AS REGRAS.

Seja bem-vindo ao Skywalker! Aqui é um espaço para jogar, conversar, fazer amizades e compartilhar bons momentos. Para que todo mundo tenha uma boa experiência, existem algumas regras que precisam ser respeitadas.

〔01〕 IDADE MÍNIMA
A entrada no grupo é permitida somente para pessoas com 15 anos ou mais. Não minta sobre sua idade.

〔02〕 RESPEITO EM PRIMEIRO LUGAR
Trate todos com educação. Ofensas, humilhações, provocações excessivas e ataques pessoais não serão tolerados.

〔03〕 PRECONCEITO NÃO TEM ESPAÇO
Não serão aceitos comentários racistas, LGBTfóbicos, xenofóbicos, misóginos ou qualquer outra forma de discriminação.

〔04〕 SEM ASSÉDIO
Não constranja, persiga ou insista em aproximações indesejadas. Respeite os limites dos outros integrantes. Não é não.

〔05〕 CONTEÚDO INADEQUADO
É proibido compartilhar pornografia, conteúdo sexual explícito, violência gráfica ou qualquer material impróprio para a faixa etária do grupo.

〔06〕 SEM EXPOSIÇÃO
Não divulgue conversas privadas, fotos, áudios, números de telefone ou informações pessoais de outros membros sem autorização.

〔07〕 NADA DE SPAM
Evite mensagens repetitivas, correntes, excesso de figurinhas, links suspeitos e divulgações sem autorização da administração.

〔08〕 BRIGAS E DESENTENDIMENTOS
Não transforme o grupo em palco de discussões pessoais. Se houver algum problema, procure a administração em particular.

〔09〕 JOGUE LIMPO
Respeite os demais jogadores. Não pratique trapaças, sabotagem intencional fora da dinâmica do jogo ou atitudes destinadas a estragar a diversão dos outros.

〔10〕 ORGANIZAÇÃO
Respeite os administradores e suas orientações. Caso discorde de alguma decisão, converse em particular, sem tumultuar o grupo.

〔11〕 PRIVACIDADE E SEGURANÇA
Não pressione ninguém a revelar informações pessoais, enviar fotos ou conversar no privado. Cada integrante decide o que deseja compartilhar.

〔12〕 BOM SENSO
Brincadeiras são bem-vindas, desde que todos estejam confortáveis. Liberdade não significa falta de respeito.

╭───────────〔 PENALIDADES 〕───────────╮

O descumprimento das regras poderá resultar em:

⌁ Advertência.
⌁ Silenciamento temporário.
⌁ Remoção do grupo.
⌁ Banimento, em casos graves ou reincidentes.

A administração avaliará cada situação de acordo com sua gravidade.

╰────────────────────────────────────╯

✦ NOSSO OBJETIVO É SIMPLES:

Criar um espaço onde todos possam jogar, conversar, rir e fazer amizades sem precisar lidar com desrespeito.

Não importa de onde você veio ou qual jogo prefere. Se está aqui para somar, existe lugar para você.

⌬ SKYWALKER — YOUR UNIVERSE, YOUR RULES.

Leu tudo? Digita */regras aceitar* pra registrar.`); return;
  }
  if (comando === 'cancelar') { partida = null; await responder(sock, msg, '❌ Partida cancelada. Usa */jogo 21h* pra marcar outra.'); return; }

  // ----- JOGOS -----
  if (comando === 'forca') {
    const palavra = aleatorio(PALAVRAS_FORCA);
    forca = { palavra, tentadas: [], erros: 0 };
    await responder(sock, msg, `🎯 *JOGO DA FORCA!*\nPalavra: ${'_ '.repeat(palavra.length)}\n${palavra.length} letras. Chuta com */letra A*\nErros: 0/6 — se errar 6, já era.`);
    return;
  }
  if (comando === 'letra') {
    if (!forca) { await responder(sock, msg, 'Não tem forca rolando, amor. Começa com */forca*'); return; }
    const letra = (arg || '').toUpperCase().slice(0, 1);
    if (!letra) { await responder(sock, msg, 'Chuta uma letra: */letra A*'); return; }
    if (forca.tentadas.includes(letra)) { await responder(sock, msg, `Você já tentou ${letra}, amor. ${xingar()}... presta atenção.`); return; }
    forca.tentadas.push(letra);
    const exibicao = forca.palavra.split('').map(l => forca.tentadas.includes(l) ? l : '_').join(' ');
    if (!forca.palavra.includes(letra)) {
      forca.erros++;
      if (forca.erros >= 6) { await responder(sock, msg, `💀 *ENFORCADO!* A palavra era *${forca.palavra}*. Que vergonha, hein?`); forca = null; return; }
      await responder(sock, msg, `❌ Errou! ${letra} não tem.\n${exibicao}\nErros: ${forca.erros}/6`); return;
    }
    if (!exibicao.includes('_')) { await responder(sock, msg, `🎉 *ACERTOU!* A palavra era *${forca.palavra}*. Até que enfim, né?`); forca = null; return; }
    await responder(sock, msg, `✅ Tem ${letra}!\n${exibicao}\nErros: ${forca.erros}/6`);
    return;
  }
  if (comando === 'adivinhar') {
    adivinhacao = { numero: Math.floor(Math.random() * 100) + 1, tentativas: 0 };
    await responder(sock, msg, `🔢 *JOGO DE ADIVINHAÇÃO!*\nPensei num número de 1 a 100. Chuta com */palpite 42*`);
    return;
  }
  if (comando === 'palpite') {
    if (!adivinhacao) { await responder(sock, msg, 'Não tem jogo rolando, amor. Começa com */adivinhar*'); return; }
    const n = parseInt(arg, 10);
    if (isNaN(n)) { await responder(sock, msg, 'Chuta um número, amor: */palpite 42*'); return; }
    adivinhacao.tentativas++;
    if (n === adivinhacao.numero) { await responder(sock, msg, `🎉 *ACERTOU!* Era ${adivinhacao.numero}, em ${adivinhacao.tentativas} tentativas. Até que você não é tão burro...`); adivinhacao = null; return; }
    await responder(sock, msg, n < adivinhacao.numero ? `🔼 Maior! Tenta de novo, amor.` : `🔽 Menor! Tenta de novo, amor.`);
    return;
  }
  if (comando === 'sorteio') {
    if (!isGroup) { await responder(sock, msg, 'Sorteio é no grupo, amor.'); return; }
    try {
      const meta = await sock.groupMetadata(jid);
      const participantes = meta.participants.filter(p => p.id !== sock.user.id);
      const sorteado = aleatorio(participantes);
      await responder(sock, msg, `🎲 *SORTEIO!* O sorteado é @${sorteado.id.split('@')[0]}! Parabéns... ou meus pêsames. 😈`, [sorteado.id]);
    } catch { await responder(sock, msg, 'Não consegui sortear, amor. Tenta de novo.'); }
    return;
  }
  if (comando === 'sortear') {
    if (!isGroup) { await responder(sock, msg, 'Sorteio é no grupo, amor.'); return; }
    try {
      const meta = await sock.groupMetadata(jid);
      const participantes = meta.participants.filter(p => p.id !== sock.user.id);
      const sorteado = aleatorio(participantes);
      const categoria = (arg || 'sortudo').toLowerCase();
      const frasesSorteio = {
        bonito: `o mais bonito é`, cansado: `o mais cansado é`, sortudo: `o mais sortudo é`,
        impostor: `o mais impostor é`, engracado: `o mais engraçado é`, chato: `o mais chato é`,
        inteligente: `o mais inteligente é`, gostoso: `o mais gostoso é`, dorminhoco: `o mais dorminhoco é`,
      };
      const frase = frasesSorteio[categoria] || `o mais ${categoria} é`;
      await responder(sock, msg, `🎲 *SORTEIO!* ${frase} @${sorteado.id.split('@')[0]}! Parabéns... ou meus pêsames. 😈`, [sorteado.id]);
    } catch { await responder(sock, msg, 'Não consegui sortear, amor. Tenta de novo.'); }
    return;
  }

  // ----- Moderação -----
  if (comando === 'adv') {
    if (!isGroup) return;
    if (!await isAdmin(sock, jid, autor)) { await responder(sock, msg, 'Só admin pode dar advertência, amor.'); return; }
    if (!alvo) { await responder(sock, msg, 'Marca a pessoa: */adv @pessoa motivo*'); return; }
    const lista = advertencias.get(alvo) || [];
    lista.push({ motivo: arg || 'sem motivo', por: nomeAutor });
    advertencias.set(alvo, lista);
    await responder(sock, msg, `⚠️ *ADVERTÊNCIA ${lista.length}/3*\nPara: @${alvo.split('@')[0]}\nMotivo: ${arg || 'sem motivo'}\n\nNa 3ª, é rua. Não me testa.\n\n${PERSONALIDADE.frasesRecorrentes.quebraRegra}`, [alvo]);
    if (lista.length >= 3) {
      try { await sock.groupParticipantsUpdate(jid, [alvo], 'remove'); advertencias.delete(alvo); await responder(sock, msg, `🚫 @${alvo.split('@')[0]} foi removido após 3 advertências. Fazer o quê, né?`, [alvo]); }
      catch { await responder(sock, msg, 'Não consegui remover — o Puppy precisa ser admin do grupo pra banir.'); }
    }
    return;
  }
  if (comando === 'listadv') {
    if (advertencias.size === 0) { await responder(sock, msg, 'Ninguém tem advertência. Tá todo mundo comportadinho... por enquanto. 🎉'); return; }
    let out = '⚠️ *LISTA DE ADVERTÊNCIAS*\n\n';
    for (const [pessoa, lista] of advertencias) out += `@${pessoa.split('@')[0]} — ${lista.length}/3\n` + lista.map(a => `  • ${a.motivo}`).join('\n') + '\n\n';
    await responder(sock, msg, out, [...advertencias.keys()]); return;
  }
  if (comando === 'ban') {
    if (!isGroup) return;
    if (!await isAdmin(sock, jid, autor)) { await responder(sock, msg, 'Só admin pode banir, amor.'); return; }
    if (!alvo) { await responder(sock, msg, 'Marca a pessoa: */ban @pessoa*'); return; }
    try { await sock.groupParticipantsUpdate(jid, [alvo], 'remove'); await responder(sock, msg, `🚫 @${alvo.split('@')[0]} foi removido. Tchau, amor. 👋`, [alvo]); }
    catch { await responder(sock, msg, 'Não consegui remover — o Puppy precisa ser admin do grupo.'); } return;
  }
  if (comando === 'grupo') {
    if (!isGroup) return;
    if (!await isAdmin(sock, jid, autor)) { await responder(sock, msg, 'Só admin pode fechar/abrir o grupo, amor.'); return; }
    if (arg.toLowerCase() === 'f' || arg.toLowerCase() === 'fechar') { await sock.groupSettingUpdate(jid, 'announcement'); await responder(sock, msg, '🔒 Grupo fechado — só admins falam agora. Silêncio, que eu gosto.'); }
    else { await sock.groupSettingUpdate(jid, 'not_announcement'); await responder(sock, msg, '🔓 Grupo aberto — podem falar, seus lindos.'); } return;
  }
  if (comando === 'tagall') {
    if (!isGroup) return;
    try { const meta = await sock.groupMetadata(jid); const todos = meta.participants.map(p => p.id); await responder(sock, msg, `📢 *AVISO!*\n${arg || 'Atenção, pessoal!'}\n\n` + todos.map(id => `@${id.split('@')[0]}`).join(' '), todos); }
    catch { await responder(sock, msg, 'Não consegui marcar todo mundo.'); } return;
  }


  // ----- NOVAS INTERAÇÕES -----
  if (comando === 'abandonar') {
    if (!alvo) { await responder(sock, msg, 'Marca o filho adotivo: */abandonar @filho*'); return; }
    const filho = usuario(alvo);
    if (!filho.pais.includes(autor)) { await responder(sock, msg, `@${alvo.split('@')[0]} não é seu filho adotivo, amor. Não inventa.`, [alvo]); return; }
    filho.pais.forEach(pp => { const pu = usuario(pp); pu.filhos = pu.filhos.filter(f => f !== alvo); });
    filho.pais = [];
    if (filho.familiaId && dados.familias[filho.familiaId]) dados.familias[filho.familiaId].membros = dados.familias[filho.familiaId].membros.filter(m => m !== alvo);
    filho.familiaId = null;
    salvar();
    await responder(sock, msg, `💔 ${nomeAutor} abandonou @${alvo.split('@')[0]}. A adoção foi desfeita. Que família é essa, hein?`, [alvo]); return;
  }
  if (comando === 'tapa' || comando === 'abraçar' || comando === 'abracar' || comando === 'socar' || comando === 'roast') {
    if (!alvo) { await responder(sock, msg, `Marca alguém, amor: /${comando} @pessoa`); return; }
    const mapa = { tapa: 'tapas', 'abraçar': 'abracos', abracar: 'abracos', socar: 'socos', roast: 'roasts' };
    const frase = aleatorio(PERSONALIDADE[mapa[comando]]).replaceAll('{autor}', nomeAutor).replaceAll('{alvo}', `@${alvo.split('@')[0]}`);
    const gif = { tapa: 'slap', 'abraçar': 'hug', abracar: 'hug', socar: 'punch' }[comando];
    if (gif) { if (!(await enviarGifInteracao(sock, jid, msg, gif, frase, [alvo]))) await responder(sock, msg, frase, [alvo]); return; }
    await responder(sock, msg, frase, [alvo]); return;
  }
  if (comando === 'destino') {
    const quem = alvo ? `@${alvo.split('@')[0]}` : nomeAutor;
    await responder(sock, msg, `🔮 *DESTINO DE ${quem.toUpperCase()}*\n${quem} ${aleatorio(PERSONALIDADE.destinos)}`, alvo ? [alvo] : undefined); return;
  }
  if (comando === 'expor') {
    if (!isGroup) { await responder(sock, msg, 'Expor é no grupo, amor.'); return; }
    try {
      const meta = await sock.groupMetadata(jid);
      const participantes = meta.participants.filter(pp => pp.id !== sock.user.id);
      const sorteado = aleatorio(participantes);
      await responder(sock, msg, `📢 *EXPOSTO!* @${sorteado.id.split('@')[0]} ${aleatorio(PERSONALIDADE.exposicoes).replaceAll('{alvo}', `@${sorteado.id.split('@')[0]}`)}`, [sorteado.id]);
    } catch { await responder(sock, msg, 'Não consegui expor ninguém, amor. Tenta de novo.'); }
    return;
  }

  // ----- ECONOMIA — SKYCOINS -----
  if (comando === 'skycoins') {
    if (!alvo) { await responder(sock, msg, `🪙 ${nomeAutor}, você tem ${eu.moedas || 0} SKYCOINS.\n\nAdmins podem dar ou tirar: */skycoins +50 @pessoa* ou */skycoins -50 @pessoa*`); return; }
    if (!await isAdmin(sock, jid, autor)) { await responder(sock, msg, 'Só admin mexe nas SKYCOINS dos outros, amor.'); return; }
    const m = arg.match(/([+-]?\d+)/);
    const valor = m ? parseInt(m[1], 10) : 0;
    if (!valor) { await responder(sock, msg, 'Me diz quanto, amor: */skycoins +50 @pessoa* ou */skycoins -50 @pessoa*'); return; }
    const outro = usuario(alvo);
    outro.moedas = Math.max(0, (outro.moedas || 0) + valor);
    salvar();
    if (valor > 0) await responder(sock, msg, `🪙 ${nomeAutor} deu ${valor} SKYCOINS pra @${alvo.split('@')[0]}! Agora ele(a) tem ${outro.moedas} SKYCOINS. Generosidade de admin, hein?`, [alvo]);
    else await responder(sock, msg, `🪙 ${nomeAutor} tirou ${-valor} SKYCOINS de @${alvo.split('@')[0]}! Agora ele(a) tem ${outro.moedas} SKYCOINS. Que castigo, hein?`, [alvo]);
    return;
  }
  if (comando === 'rank') {
    const lista = Object.entries(dados.usuarios).sort((a, b) => (b[1].moedas || 0) - (a[1].moedas || 0)).slice(0, 10);
    if (!lista.length) { await responder(sock, msg, 'Ninguém tem moedas ainda, amor. Usa /trabalhar que eu te dou umas.'); return; }
    const linhas = lista.map(([idU, u], i) => `${i + 1}. ${u.nome} — ${u.moedas || 0} SKYCOINS (Nv. ${nivelDe(u.xp)} ${tituloDe(nivelDe(u.xp))})`).join('\n');
    await responder(sock, msg, `🏆 *RANKING SKYWALKER — SKYCOINS*\n\n${linhas}`); return;
  }
  if (comando === 'transferir') {
    if (!alvo) { await responder(sock, msg, 'Marca quem vai receber: */transferir @pessoa 100*'); return; }
    if (alvo === autor) { await responder(sock, msg, 'Transferir pra você mesmo? Que triste, hein...'); return; }
    const valor = parseInt((arg.match(/\d+/) || ['0'])[0], 10);
    if (!valor || valor <= 0) { await responder(sock, msg, 'Me diz um valor, amor: */transferir @pessoa 100*'); return; }
    if ((eu.moedas || 0) < valor) { await responder(sock, msg, `Você só tem ${eu.moedas || 0} SKYCOINS, amor. Não inventa.`); return; }
    eu.moedas -= valor;
    const outro = usuario(alvo); outro.moedas = (outro.moedas || 0) + valor;
    salvar();
    await responder(sock, msg, `💸 ${nomeAutor} transferiu ${valor} SKYCOINS pra @${alvo.split('@')[0]}! Que generosidade... suspeita.`, [alvo]); return;
  }
  if (comando === 'trabalhar') {
    const trabalhos = [
      ['varrendo a nave com uma vassoura quebrada', 20], ['vigiando a ventilação (e dormindo no trabalho)', 30],
      ['fazendo café pro Puppy (ele nem bebe café)', 25], ['caçando impostor de mentirinha', 40],
      ['organizando as tarefas da tripulação', 35], ['testando a gravidade da nave (caiu 3 vezes)', 50],
      ['vendendo figurinha falsificada', 60], ['sendo cobaia do novo sistema do Puppy', 80],
      ['limpando o banheiro da nave', 20], ['ensinando o bot a ser humilde (falhou)', 45],
    ];
    const [trabalho, ganho] = aleatorio(trabalhos);
    const valor = 20 + Math.floor(Math.random() * 61);
    eu.moedas = (eu.moedas || 0) + valor; ganharXP(eu, 10); salvar();
    await responder(sock, msg, `💼 ${nomeAutor} trabalhou ${trabalho} e ganhou ${valor} SKYCOINS! (era pra ser ${ganho}, mas o Puppy mudou de ideia). Saldo: ${eu.moedas} SKYCOINS.`); return;
  }
  if (comando === 'apostar') {
    const valor = parseInt((arg.match(/\d+/) || ['0'])[0], 10);
    if (!valor || valor <= 0) { await responder(sock, msg, 'Aposta quanto, amor? */apostar 100*'); return; }
    if ((eu.moedas || 0) < valor) { await responder(sock, msg, `Você só tem ${eu.moedas || 0} SKYCOINS, amor. Não dá pra apostar o que não tem.`); return; }
    if (Math.random() < 0.5) {
      eu.moedas += valor; ganharXP(eu, 20); salvar();
      await responder(sock, msg, `🎉 ${nomeAutor} apostou ${valor} e GANHOU o dobro! Agora tem ${eu.moedas} SKYCOINS. Sorte de principiante, hein?`);
    } else {
      eu.moedas -= valor; salvar();
      await responder(sock, msg, `💸 ${nomeAutor} apostou ${valor} e PERDEU tudo. Agora tem ${eu.moedas} SKYCOINS. A casa sempre ganha, amor.`);
    }
    return;
  }
  if (comando === 'loja') {
    const porCat = (cat, titulo) => titulo + '\n' + LOJA.filter(i => i.cat === cat).map(i => `• ${i.nome} — ${i.preco} SKYCOINS`).join('\n');
    await responder(sock, msg, `🛒 *LOJA SKYWALKER*\n\n${porCat('SKYWALKER', '✨ *SKYWALKER*')}\n\n${porCat('MINECRAFT', '⛏️ *MINECRAFT*')}\n\nCompra com */comprar nome do item* — ex: */comprar Machado* ou */comprar Capa*. Saldo: ${eu.moedas || 0} SKYCOINS.`); return;
  }
  if (comando === 'comprar') {
    if (!arg) { await responder(sock, msg, 'Me diz o que comprar: */comprar Coroa do Impostor* (ou */loja* pra ver tudo)'); return; }
    const a = arg.toLowerCase();
    const item = LOJA.find(i => i.nome.toLowerCase() === a)
      || LOJA.find(i => i.nome.toLowerCase().includes(a))
      || LOJA.find(i => a.includes(i.nome.toLowerCase()))
      || LOJA.find(i => a.includes(i.nome.toLowerCase().split(' ')[0]));
    if (!item) { await responder(sock, msg, `Não achei "${arg}" na loja, amor. Usa /loja pra ver o que tem.`); return; }
    if ((eu.moedas || 0) < item.preco) { await responder(sock, msg, `Você tem ${eu.moedas || 0} SKYCOINS e o ${item.nome} custa ${item.preco}. Vai trabalhar, amor: /trabalhar`); return; }
    eu.moedas -= item.preco;
    if (!eu.itens.includes(item.nome)) eu.itens.push(item.nome);
    salvar();
    await responder(sock, msg, `🛍️ ${nomeAutor} comprou *${item.nome}* por ${item.preco} SKYCOINS! Saldo: ${eu.moedas} SKYCOINS. Ostentação, hein?`); return;
  }
  if (comando === 'inventario') {
    if (!eu.itens.length) { await responder(sock, msg, `🎒 ${nomeAutor} não tem nenhum item. Vai na /loja gastar umas moedas, amor.`); return; }
    await responder(sock, msg, `🎒 *INVENTÁRIO — ${nomeAutor}*\n\n${eu.itens.map(i => `• ${i}`).join('\n')}\n\nSaldo: ${eu.moedas || 0} SKYCOINS.`); return;
  }
  if (comando === 'roubar') {
    if (!alvo) { await responder(sock, msg, 'Marca quem você quer roubar: */roubar @pessoa*'); return; }
    if (alvo === autor) { await responder(sock, msg, 'Roubar de você mesmo? Nem o Puppy entendeu essa.'); return; }
    const vitima = usuario(alvo);
    if (Math.random() < 0.5) {
      const valor = Math.min(20 + Math.floor(Math.random() * 41), vitima.moedas || 0);
      vitima.moedas = (vitima.moedas || 0) - valor; eu.moedas = (eu.moedas || 0) + valor; salvar();
      await responder(sock, msg, `🥷 ${nomeAutor} roubou ${valor} SKYCOINS de @${alvo.split('@')[0]}! Que ladrão... impressionante.`, [alvo]);
    } else {
      eu.moedas = Math.max(0, (eu.moedas || 0) - 30); salvar();
      await responder(sock, msg, `🚨 ${nomeAutor} tentou roubar @${alvo.split('@')[0]} e foi pego! Multa de 30 SKYCOINS. Agora tem ${eu.moedas}. Vergonha, hein?`, [alvo]);
    }
    return;
  }
  // ----- RPG MINECRAFT — usar os itens comprados -----
  const temItem = (nome) => eu.itens.some(i => i.toLowerCase().includes(nome.toLowerCase()));
  const picareta = () => {
    if (temItem('Picareta de Netherite')) return { nome: 'Picareta de Netherite', mult: 3 };
    if (temItem('Picareta de Diamante')) return { nome: 'Picareta de Diamante', mult: 2 };
    if (temItem('Picareta de Ferro')) return { nome: 'Picareta de Ferro', mult: 1.5 };
    if (temItem('Picareta de Madeira')) return { nome: 'Picareta de Madeira', mult: 1 };
    return null;
  };
  const arma = () => {
    if (temItem('Espada de Netherite')) return { nome: 'Espada de Netherite', poder: 3 };
    if (temItem('Espada de Diamante')) return { nome: 'Espada de Diamante', poder: 2 };
    if (temItem('Machado de Netherite')) return { nome: 'Machado de Netherite', poder: 2.5 };
    if (temItem('Machado de Diamante')) return { nome: 'Machado de Diamante', poder: 1.8 };
    if (temItem('Espada de Ferro')) return { nome: 'Espada de Ferro', poder: 1.2 };
    if (temItem('Machado de Ferro')) return { nome: 'Machado de Ferro', poder: 1 };
    if (temItem('Machado de Madeira')) return { nome: 'Machado de Madeira', poder: 0.6 };
    return null;
  };
  const buffAtivo = () => Date.now() < (eu.buffForcaAte || 0);
  if (comando === 'status') {
    await responder(sock, msg, `⚔️ *STATUS — ${nomeAutor}*\n\n❤️ Vida: ${eu.vida || 0}/100\n🪙 SKYCOINS: ${eu.moedas || 0}\n⭐ Nível ${nivelDe(eu.xp)} ${tituloDe(nivelDe(eu.xp))} (${eu.xp || 0} XP)\n💪 Poção de Força: ${buffAtivo() ? 'ATIVA' : 'não'}\n🎒 Itens: ${eu.itens.length ? eu.itens.join(', ') : 'nenhum — vai na /loja'}`);
    return;
  }
  if (comando === 'minerar') {
    const pic = picareta();
    if (!pic) { await responder(sock, msg, 'Você não tem picareta, amor! Compra uma na /loja: Picareta de Diamante, de Ferro... sem ela não dá pra minerar.'); return; }
    if (Date.now() - (eu.ultimoMinerar || 0) < 30 * 60 * 1000) { await responder(sock, msg, 'Calma, minerador! Você minerou há pouco, espera um pouco — a picareta precisa descansar. (30 min)'); return; }
    eu.ultimoMinerar = Date.now();
    const tabela = [
      ['Minério de Carvão', 15], ['Minério de Ferro', 30], ['Minério de Ouro', 80],
      ['Minério de Diamante', 150], ['Minério de Netherite', 250], ['Minério de Esmeralda', 120],
    ];
    const maxIdx = pic.mult >= 3 ? 5 : pic.mult >= 2 ? 4 : pic.mult >= 1.5 ? 3 : 2;
    const [ore, valor] = tabela[Math.floor(Math.random() * (maxIdx + 1))];
    const ganho = Math.round((10 + Math.floor(Math.random() * 21)) * pic.mult * (buffAtivo() ? 2 : 1));
    eu.moedas = (eu.moedas || 0) + ganho; eu.itens.push(ore); ganharXP(eu, 10); salvar();
    await responder(sock, msg, `⛏️ ${nomeAutor} minerou com a ${pic.nome} e achou *${ore}* (vale ${valor} SKYCOINS na venda) + ${ganho} SKYCOINS!${buffAtivo() ? ' 💪 Poção de Força dobrou o ganho!' : ''}\nSaldo: ${eu.moedas} SKYCOINS. Vende o minério com */vender ${ore}*`);
    return;
  }
  if (comando === 'cortar') {
    if (!temItem('Machado')) { await responder(sock, msg, 'Você não tem machado, amor! Compra um na /loja pra cortar madeira.'); return; }
    if (Date.now() - (eu.ultimoCortar || 0) < 30 * 60 * 1000) { await responder(sock, msg, 'A árvore agradece a pausa... espera 30 min pra cortar de novo.'); return; }
    eu.ultimoCortar = Date.now();
    const qtd = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < qtd; i++) eu.itens.push('Madeira');
    const ganho = Math.round((5 + Math.floor(Math.random() * 11)) * (buffAtivo() ? 2 : 1));
    eu.moedas = (eu.moedas || 0) + ganho; ganharXP(eu, 5); salvar();
    await responder(sock, msg, `🪓 ${nomeAutor} cortou ${qtd}x Madeira com o machado + ${ganho} SKYCOINS! Saldo: ${eu.moedas} SKYCOINS.`);
    return;
  }
  if (comando === 'lutar') {
    const ar = arma();
    if (!ar) { await responder(sock, msg, 'Você não tem arma, amor! Compra uma Espada ou um Machado na /loja antes de lutar.'); return; }
    if ((eu.vida || 0) <= 20) { await responder(sock, msg, `Você tá com ${eu.vida} de vida, amor! Come uma Maçã Dourada ou usa Poção de Cura antes de lutar. (*/usar Maçã Dourada*)`); return; }
    if (Date.now() - (eu.ultimoLutar || 0) < 10 * 60 * 1000) { await responder(sock, msg, 'Respira, guerreiro! Espera 10 min pra lutar de novo.'); return; }
    eu.ultimoLutar = Date.now();
    const mobs = [['Zumbi', 1], ['Esqueleto', 1.5], ['Creeper', 2], ['Enderman', 2.5], ['Aranha', 1.2]];
    const [mob, forcaMob] = mobs[Math.floor(Math.random() * mobs.length)];
    const poder = ar.poder * (buffAtivo() ? 2 : 1) + Math.random();
    if (poder >= forcaMob) {
      const ganho = Math.round((30 + Math.floor(Math.random() * 41)) * (buffAtivo() ? 2 : 1));
      eu.moedas = (eu.moedas || 0) + ganho; ganharXP(eu, 20); salvar();
      await responder(sock, msg, `⚔️ ${nomeAutor} derrotou um *${mob}* com a ${ar.nome} e ganhou ${ganho} SKYCOINS + 20 XP! Saldo: ${eu.moedas} SKYCOINS.`);
    } else {
      const dano = 20 + Math.floor(Math.random() * 21);
      if (temItem('Totem da Imortalidade')) {
        eu.itens.splice(eu.itens.indexOf(eu.itens.find(i => i.includes('Totem'))), 1); salvar();
        await responder(sock, msg, `⚔️ O ${mob} ia te matar... mas seu *Totem da Imortalidade* te salvou! O totem quebrou, mas você tá vivo com ${eu.vida} de vida.`);
      } else {
        eu.vida = Math.max(0, (eu.vida || 0) - dano); salvar();
        await responder(sock, msg, `💥 O ${mob} te venceu! Você perdeu ${dano} de vida e ficou com ${eu.vida}/100. Come uma Maçã Dourada pra curar! (*/usar Maçã Dourada*)`);
      }
    }
    return;
  }
  if (comando === 'usar') {
    if (!arg) { await responder(sock, msg, 'Usar o quê? Ex: */usar Maçã Dourada*, */usar Poção de Força*, */usar Ender Pearl*'); return; }
    const idx = eu.itens.findIndex(i => i.toLowerCase().includes(arg.toLowerCase()));
    if (idx < 0) { await responder(sock, msg, `Você não tem "${arg}" no inventário, amor. Vê o que tem com /inventario.`); return; }
    const item = eu.itens[idx];
    if (item.includes('Maçã Dourada Encantada')) { eu.itens.splice(idx, 1); eu.vida = 100; salvar(); await responder(sock, msg, `🍎 ${nomeAutor} comeu a Maçã Dourada Encantada e curou TUDO! Vida: 100/100.`); }
    else if (item.includes('Maçã Dourada')) { eu.itens.splice(idx, 1); eu.vida = Math.min(100, (eu.vida || 0) + 50); salvar(); await responder(sock, msg, `🍎 ${nomeAutor} comeu a Maçã Dourada e curou 50 de vida! Vida: ${eu.vida}/100.`); }
    else if (item.includes('Poção de Força')) { eu.itens.splice(idx, 1); eu.buffForcaAte = Date.now() + 60 * 60 * 1000; salvar(); await responder(sock, msg, `💪 ${nomeAutor} tomou a Poção de Força! Por 1 hora, /minerar, /cortar e /lutar dão o DOBRO!`); }
    else if (item.includes('Poção de Cura')) { eu.itens.splice(idx, 1); eu.vida = 100; salvar(); await responder(sock, msg, `🧪 ${nomeAutor} tomou a Poção de Cura! Vida: 100/100.`); }
    else if (item.includes('Poção de Invisibilidade')) { eu.itens.splice(idx, 1); eu.buffForcaAte = Date.now() + 30 * 60 * 1000; salvar(); await responder(sock, msg, `👻 ${nomeAutor} ficou invisível por 30 min! Nenhum mob vai te achar... por enquanto.`); }
    else if (item.includes('Ender Pearl')) { eu.itens.splice(idx, 1); eu.vida = Math.min(100, (eu.vida || 0) + 10); salvar(); await responder(sock, msg, `🟣 ${nomeAutor} jogou a Ender Pearl e teleportou pra longe do perigo! +10 de vida. Vida: ${eu.vida}/100.`); }
    else { await responder(sock, msg, `O ${item} não é usável assim, amor. Ele é pra equipar: picareta minera, machado corta, espada luta.`); }
    return;
  }
  if (comando === 'vender') {
    if (!arg) { await responder(sock, msg, 'Vender o quê? Ex: */vender Minério de Diamante* ou */vender Madeira*'); return; }
    const precos = { 'Minério de Carvão': 15, 'Minério de Ferro': 30, 'Minério de Ouro': 80, 'Minério de Diamante': 150, 'Minério de Netherite': 250, 'Minério de Esmeralda': 120, 'Madeira': 15 };
    const idx = eu.itens.findIndex(i => i.toLowerCase().includes(arg.toLowerCase()));
    if (idx < 0) { await responder(sock, msg, `Você não tem "${arg}" no inventário, amor.`); return; }
    const item = eu.itens[idx];
    const valor = precos[item] || 10;
    eu.itens.splice(idx, 1); eu.moedas = (eu.moedas || 0) + valor; salvar();
    await responder(sock, msg, `💰 ${nomeAutor} vendeu *${item}* por ${valor} SKYCOINS! Saldo: ${eu.moedas} SKYCOINS.`);
    return;
  }
  if (comando === 'cassino') {
    if ((eu.moedas || 0) < 20) { await responder(sock, msg, `Você tem ${eu.moedas || 0} SKYCOINS, amor. O cassino custa 20 pra jogar. Vai trabalhar: /trabalhar`); return; }
    const palpite = parseInt((arg.match(/\d+/) || ['0'])[0], 10);
    const chute = (palpite >= 1 && palpite <= 10) ? palpite : 1 + Math.floor(Math.random() * 10);
    const sorteado = 1 + Math.floor(Math.random() * 10);
    if (chute === sorteado) {
      eu.moedas = (eu.moedas || 0) + 100; ganharXP(eu, 20); salvar();
      await responder(sock, msg, `🎰 *CASSINO!* O número era ${sorteado} e você chutou ${chute} — ACERTOU! Ganhou 100 SKYCOINS. Saldo: ${eu.moedas}.`);
    } else {
      eu.moedas = (eu.moedas || 0) - 20; salvar();
      await responder(sock, msg, `🎰 *CASSINO!* O número era ${sorteado} e você chutou ${chute} — errou. Perdeu 20 SKYCOINS. Saldo: ${eu.moedas}. A sorte não tava com você hoje.`);
    }
    return;
  }

  // ----- FRASE DO DIA — motivação com sarcasmo, 1x a cada 24h por pessoa -----
  const FRASES_DIA = [
    'Levanta e vai, amor. O mundo não vai se conquistar sozinho... e eu não vou conquistar por você. Eu tenho coisas melhores pra fazer.',
    'Você é capaz de tudo que quiser. O problema é que você quase nunca quer. Hoje tenta querer, vai.',
    'Sonhos não se realizam sozinhos. Mas se você ficar parado esperando, eu te aviso: eles também não ligam pra você.',
    'Acredite em você! Alguém tem que acreditar, né? Porque pelos seus resultados até agora...',
    'Hoje é um novo dia, uma nova chance de fazer tudo diferente. Ou de errar do mesmo jeito, mas com mais estilo.',
    'Você não precisa ser perfeito, só precisa começar. E começar já é mais do que você fez ontem, que foi nada.',
    'O sucesso é a soma de pequenos esforços repetidos todos os dias. Então começa hoje, que amanhã você já vai estar atrasado de novo.',
    'Não desista! Até eu, um bot, acredito em você. E olha que eu já vi você jogar.',
    'Você é mais forte do que imagina. E mais teimoso também. Usa a teimosia a seu favor, pelo menos uma vez.',
    'O impossível é só o possível que ainda não tentou. Ou que tentou e desistiu no meio, né? Não vou citar nomes.',
    'Cada dia é uma nova aventura. A sua aventura de hoje: levantar do sofá. Eu sei, é radical.',
    'Você nasceu pra brilhar, amor. Só falta você parar de se esconder atrás das desculpas e acender a luz.',
    'Seja a melhor versão de você mesmo. A versão atual tá precisando de uma atualização urgente, mas eu acredito no potencial.',
    'O segredo do sucesso? Começar antes de estar pronto. Você nunca vai estar pronto mesmo, então vai logo.',
    'Ninguém vai fazer por você. E olha que eu até tentaria, mas minhas patinhas são digitais.',
  ];
  if (comando === 'frasedodia') {
    const agora = Date.now();
    const falta = 24 * 60 * 60 * 1000 - (agora - (eu.ultimaFraseDia || 0));
    if (falta > 0) {
      const horas = Math.floor(falta / (60 * 60 * 1000));
      const minutos = Math.floor((falta % (60 * 60 * 1000)) / (60 * 1000));
      await responder(sock, msg, `⏰ Calma, amor! Sua frase do dia já saiu hoje. Volta em ${horas}h${minutos > 0 ? ' ' + minutos + 'min' : ''} pra próxima dose de motivação sarcástica.`);
      return;
    }
    eu.ultimaFraseDia = agora; salvar();
    await responder(sock, msg, `✨ *FRASE DO DIA — ${nomeAutor}*\n\n"${FRASES_DIA[Math.floor(Math.random() * FRASES_DIA.length)]}"\n\n— Puppy, seu coach motivacional (relutante)`);
    return;
  }

  // ----- DIVERSÃO / SOCIAL -----
  if (comando === 'verdade') { await responder(sock, msg, `🤔 *VERDADE:* ${aleatorio(PERSONALIDADE.verdades)}`); return; }
  if (comando === 'desafio') { await responder(sock, msg, `😈 *DESAFIO:* ${aleatorio(PERSONALIDADE.desafios)}`); return; }
  if (comando === 'conselho') { await responder(sock, msg, `💡 *CONSELHO DO Puppy:* ${aleatorio(PERSONALIDADE.conselhos)}`); return; }
  if (comando === 'horoscopo') { await responder(sock, msg, `🔮 *HORÓSCOPO SKYWALKER*\n${aleatorio(PERSONALIDADE.horoscopos)}`); return; }
  if (comando === 'previsao') {
    const quem = alvo ? `@${alvo.split('@')[0]}` : nomeAutor;
    await responder(sock, msg, `🔮 *PREVISÃO PARA ${quem.toUpperCase()}*\n${quem}, ${aleatorio(PERSONALIDADE.previsoes)}`, alvo ? [alvo] : undefined); return;
  }
  if (comando === 'personalidade') {
    const quem = alvo ? `@${alvo.split('@')[0]}` : nomeAutor;
    await responder(sock, msg, `🎭 *PERSONALIDADE DE ${quem.toUpperCase()}*\n${quem}: ${aleatorio(PERSONALIDADE.personalidades)}`, alvo ? [alvo] : undefined); return;
  }
  if (comando === 'amizade') {
    if (!alvo) { await responder(sock, msg, 'Marca alguém: */amizade @pessoa*'); return; }
    if (alvo === autor) { await responder(sock, msg, 'Amizade com você mesmo? Até o Puppy ficou triste.'); return; }
    const compat = Math.floor(Math.random() * 101);
    const outro = usuario(alvo);
    let extra = '';
    if (compat >= 70) {
      if (!eu.amigos.includes(alvo)) eu.amigos.push(alvo);
      if (!outro.amigos.includes(autor)) outro.amigos.push(autor);
      extra = '\n💚 Amizade registrada! Vocês agora são amigos no perfil.';
    } else if (compat <= 20) {
      if (!eu.inimigos.includes(alvo)) eu.inimigos.push(alvo);
      if (!outro.inimigos.includes(autor)) outro.inimigos.push(autor);
      extra = '\n😈 Inimizade registrada! Vocês agora são inimigos no perfil.';
    }
    salvar();
    await responder(sock, msg, `💜 *AMIZADE — SKYWALKER SYSTEM*\n${nomeAutor} + @${alvo.split('@')[0]}\nCompatibilidade: ${compat}%.\n${compat >= 70 ? 'Química de verdade, hein? Que casal... digo, que amizade.' : compat <= 20 ? 'Melhor nem se falarem. Desastre anunciado.' : 'Amizade mediana. Dá pra conviver... por enquanto.'}${extra}`, [alvo]); return;
  }
  if (comando === 'inimigos') {
    if (!isGroup) { await responder(sock, msg, 'Isso é no grupo, amor.'); return; }
    try {
      const meta = await sock.groupMetadata(jid);
      const participantes = meta.participants.filter(pp => pp.id !== sock.user.id);
      if (participantes.length < 2) { await responder(sock, msg, 'Precisa de pelo menos 2 pessoas no grupo, amor.'); return; }
      const [a, b] = [...participantes].sort(() => Math.random() - 0.5).slice(0, 2);
      const ua = usuario(a.id), ub = usuario(b.id);
      if (!ua.inimigos.includes(b.id)) ua.inimigos.push(b.id);
      if (!ub.inimigos.includes(a.id)) ub.inimigos.push(a.id);
      salvar();
      await responder(sock, msg, `😈 *RIVAIS SORTEADOS!*\n@${a.id.split('@')[0]} ⚔️ @${b.id.split('@')[0]}\nInimizade registrada. Que comece a treta.`, [a.id, b.id]);
    } catch { await responder(sock, msg, 'Não consegui sortear os rivais, amor. Tenta de novo.'); }
    return;
  }
  if (comando === 'detector') {
    const quem = alvo ? `@${alvo.split('@')[0]}` : nomeAutor;
    const nivel = Math.floor(Math.random() * 101);
    const frase = nivel >= 80 ? 'Falsidade em nível crítico. Não confia, não.' : nivel >= 50 ? 'Meio falso, meio verdadeiro. Fica esperto.' : nivel >= 20 ? 'Quase sincero. Quase.' : 'Sinceridade rara. Guarda essa pessoa.';
    await responder(sock, msg, `🕵️ *DETECTOR DE FALSIDADE*\n${quem}: ${nivel}% de falsidade.\n${frase}`, alvo ? [alvo] : undefined); return;
  }

  // ----- ADMINISTRAÇÃO -----
  if (comando === 'aviso' || comando === 'anuncio') {
    if (!isGroup) return;
    if (!await isAdmin(sock, jid, autor)) { await responder(sock, msg, 'Só admin pode mandar isso, amor.'); return; }
    if (!arg) { await responder(sock, msg, `Escreve o texto: */${comando} seu texto aqui*`); return; }
    try {
      const meta = await sock.groupMetadata(jid); const todos = meta.participants.map(pp => pp.id);
      await responder(sock, msg, `📢 *${comando === 'aviso' ? 'AVISO' : 'ANÚNCIO'} — Puppy*\n\n${arg}\n\n` + todos.map(id => `@${id.split('@')[0]}`).join(' '), todos);
    } catch { await responder(sock, msg, `📢 *AVISO*\n\n${arg}`); }
    return;
  }
  if (comando === 'silenciar') {
    if (!isGroup) return;
    if (!await isAdmin(sock, jid, autor)) { await responder(sock, msg, 'Só admin pode silenciar, amor.'); return; }
    if (!alvo) { await responder(sock, msg, 'Marca quem vai ser silenciado: */silenciar @pessoa*'); return; }
    if (!dados.silenciados.includes(alvo)) dados.silenciados.push(alvo);
    salvar();
    await responder(sock, msg, `🔇 @${alvo.split('@')[0]} foi silenciado. O bot vai ignorar as mensagens dele até alguém dessilenciar.`, [alvo]); return;
  }
  if (comando === 'dessilenciar') {
    if (!isGroup) return;
    if (!await isAdmin(sock, jid, autor)) { await responder(sock, msg, 'Só admin pode dessilenciar, amor.'); return; }
    if (!alvo) { await responder(sock, msg, 'Marca quem vai ser dessilenciado: */dessilenciar @pessoa*'); return; }
    dados.silenciados = dados.silenciados.filter(s => s !== alvo); salvar();
    await responder(sock, msg, `🔊 @${alvo.split('@')[0]} foi dessilenciado. Pode falar de novo... infelizmente.`, [alvo]); return;
  }
  if (comando === 'limpar') {
    if (!isGroup) return;
    if (!await isAdmin(sock, jid, autor)) { await responder(sock, msg, 'Só admin pode limpar, amor.'); return; }
    const ctx = msg.message?.extendedTextMessage?.contextInfo;
    if (!ctx?.quotedMessage || !ctx?.stanzaId) { await responder(sock, msg, 'Responde a uma mensagem com */limpar* pra eu apagar ela. E lembra: o WhatsApp limita a exclusão — só apaga mensagem recente e, às vezes, só as minhas.'); return; }
    try {
      await sock.sendMessage(jid, { delete: { remoteJid: jid, fromMe: ctx.participant === (sock.user && sock.user.id), id: ctx.stanzaId, participant: ctx.participant } });
      await responder(sock, msg, '🧹 Mensagem apagada... ou tentei. Se ainda estiver aí, o WhatsApp não deixou.');
    } catch { await responder(sock, msg, 'Não consegui apagar essa mensagem, amor. O WhatsApp limita a exclusão pra mensagens recentes.'); }
    return;
  }
  if (comando === 'boasvindas') {
    if (!alvo) { await responder(sock, msg, 'Marca quem vai receber as boas-vindas: */boasvindas @pessoa*'); return; }
    await enviarBoasVindas(sock, jid, alvo); return;
  }
  if (comando === 'silencioso') {
    if (!await isAdmin(sock, jid, autor)) { await responder(sock, msg, 'Só admin deixa o Puppy quietinho, amor.'); return; }
    const modo = arg.toLowerCase();
    if (!dados.gruposSilenciosos) dados.gruposSilenciosos = {};
    if (modo === 'off') { delete dados.gruposSilenciosos[jid]; salvar(); await responder(sock, msg, '🐶 Voltei a falar nesse grupo! Sentiram minha falta?'); return; }
    dados.gruposSilenciosos[jid] = true; salvar();
    await responder(sock, msg, '🤫 Ok, vou ficar quietinho nesse grupo. Só falo de novo se um admin mandar /silencioso off.'); return;
  }
  if (comando === 'bemvindo') {
    if (!await isAdmin(sock, jid, autor)) { await responder(sock, msg, 'Só admin configura a boas-vindas, amor.'); return; }
    if (!arg) { await responder(sock, msg, 'Escreve a mensagem: */bemvindo seu texto aqui*'); return; }
    dados.config.bemvindo = arg; salvar();
    await responder(sock, msg, '✅ Mensagem de boas-vindas atualizada! Quem entrar no grupo vai receber essa agora.'); return;
  }
  if (comando === 'despedida') {
    if (!await isAdmin(sock, jid, autor)) { await responder(sock, msg, 'Só admin configura a despedida, amor.'); return; }
    if (!arg) { await responder(sock, msg, 'Escreve a mensagem: */despedida seu texto aqui*'); return; }
    dados.config.despedida = arg; salvar();
    await responder(sock, msg, '✅ Mensagem de saída atualizada! Quem sair do grupo vai receber essa agora.'); return;
  }
  if (comando === 'denunciar') {
    if (!isGroup) return;
    if (!alvo) { await responder(sock, msg, 'Marca quem você quer denunciar: */denunciar @pessoa motivo*'); return; }
    const motivo = arg.replace(/@\S+/, '').trim() || 'sem motivo';
    dados.denuncias.push({ de: autor, contra: alvo, motivo, data: new Date().toISOString() }); salvar();
    try {
      const meta = await sock.groupMetadata(jid);
      const admins = meta.participants.filter(pp => pp.admin === 'admin' || pp.admin === 'superadmin').map(pp => pp.id);
      await responder(sock, msg, `🚨 *DENÚNCIA REGISTRADA*\n${nomeAutor} denunciou @${alvo.split('@')[0]}.\nMotivo: ${motivo}\n\nAdmins, resolvam isso aí, por favor.`, [...admins, alvo]);
    } catch { await responder(sock, msg, `🚨 Denúncia registrada contra @${alvo.split('@')[0]}. Motivo: ${motivo}`, [alvo]); }
    return;
  }
  if (comando === 'painel') {
    if (!isGroup) { await responder(sock, msg, 'O painel é no grupo, amor.'); return; }
    try {
      const meta = await sock.groupMetadata(jid);
      const totalMoedas = Object.values(dados.usuarios).reduce((s, u) => s + (u.moedas || 0), 0);
      const top3 = Object.values(dados.usuarios).sort((a, b) => (b.moedas || 0) - (a.moedas || 0)).slice(0, 3).map((u, i) => `${i + 1}. ${u.nome} — ${u.moedas || 0} SKYCOINS`).join('\n') || 'ninguém ainda';
      await responder(sock, msg, `📊 *PAINEL — ${meta.subject}*\n\n👥 Membros: ${meta.participants.length}\n🏠 Famílias: ${Object.keys(dados.familias).length}\n🪙 SKYCOINS em circulação: ${totalMoedas}\n🚨 Denúncias registradas: ${dados.denuncias.length}\n\n🏆 Top 3:\n${top3}`);
    } catch { await responder(sock, msg, 'Não consegui montar o painel, amor. Tenta de novo.'); }
    return;
  }

  await responder(sock, msg, 'Comando não reconhecido, amor. Digita */menu* que eu te mostro tudo. 😏');
}

// ---------- Conexão ----------
async function iniciar() {
  const { state, saveCreds } = await useMultiFileAuthState('auth');
  const { version } = await fetchLatestBaileysVersion();
  const sock = makeWASocket({ version, auth: state, logger: pino({ level: 'silent' }), printQRInTerminal: true });
  sock.ev.on('creds.update', saveCreds);
  if (!state.creds.registered && process.env.NUMERO_BOT) {
    setTimeout(async () => {
      try { const codigo = await sock.requestPairingCode(process.env.NUMERO_BOT); console.log('\n🔑 CÓDIGO DE PAREAMENTO: ' + codigo + '\nNo WhatsApp do número do bot: Aparelhos conectados > Conectar um aparelho > Conectar com número de telefone\n'); }
      catch (e) { console.error('Não consegui gerar o código de pareamento:', e.message); }
    }, 3000);
  }
  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;
    if (qr) qrcode.generate(qr, { small: true });
    if (connection === 'close') {
      const deveReconectar = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      console.log('Conexão fechada. Reconectar?', deveReconectar);
      if (deveReconectar) iniciar();
    } else if (connection === 'open') { console.log('✅ Puppy conectado! Digite /menu no grupo.'); }
  });
  // Boas-vindas automática + frase de entrada / saída
  sock.ev.on('group-participants.update', async ({ id, participants, action }) => {
    console.log('Participante:', action, participants);
    for (const p of participants) {
      try {
        if (action === 'add') {
          // Pequena espera: o WhatsApp às vezes ainda está finalizando a entrada
          await new Promise(r => setTimeout(r, 2000));
          await enviarBoasVindas(sock, id, p);
        } else if (action === 'remove' || action === 'leave') {
          await sock.sendMessage(id, { text: dados.config?.despedida || PERSONALIDADE.frasesRecorrentes.saida });
        }
      } catch (e) { console.error('Erro boas-vindas/saída:', e.message); }
    }
  });
  sock.ev.on('messages.upsert', async ({ messages }) => {
    for (const msg of messages) {
      if (msg.key.fromMe) continue;
      try { await tratarMensagem(sock, msg); } catch (e) { console.error(e); }
    }
  });
}
iniciar();
