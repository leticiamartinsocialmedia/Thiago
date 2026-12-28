import { today, add, nextDow } from './dates.js'
const n = (pt, en) => ({ pt, en })
const f = (id, pt, en) => ({ id, name: n(pt, en) })

export function seed() {
  const t = today()
  const M = (id, space, pt, en, days, fields, more) => ({ id, space, name: n(pt, en), days, fields, view: 'list', ...more })
  const menus = [
    M('prestacao', 'trabalho', 'Prestação de Contas', 'Accountability Reports', null, [f('empresa', 'Empresa', 'Company'), f('instrumento', 'Instrumento', 'Agreement'), f('quem', 'Prazo definido por', 'Deadline set by')], { hint: n('Prazo definido por você e pela diretora', 'Deadline set by you and the director') }),
    M('fundiarios', 'trabalho', 'Conflitos Fundiários', 'Land Conflicts', 0, [f('local', 'Local', 'Location'), f('processo', 'Nº do processo', 'Case number')], { hint: n('Prazo pela urgência, com hora marcada', 'Deadline by urgency, with a set time') }),
    M('convenios', 'trabalho', 'Convênio, Fomento e TED', 'Grants and Transfers', 30, [f('tipo', 'Tipo de instrumento', 'Agreement type'), f('parceiro', 'Parceiro', 'Partner')]),
    M('legislativo', 'trabalho', 'Demandas do Legislativo', 'Legislative Requests', 14, [f('autor', 'Autoria', 'Author'), f('numero', 'Número', 'Number')]),
    M('estrutura', 'trabalho', 'Estrutura, Fluxos e PRODOC', 'Structure, Workflows and PRODOC', 30, [f('tipo', 'Tipo (regimento, fluxo ou PRODOC)', 'Type (bylaws, workflow or PRODOC)')]),
    M('faculdade', 'estudos', 'Faculdade', 'College', null, [f('disciplina', 'Disciplina', 'Course'), f('nota', 'Nota', 'Grade'), f('faltas', 'Faltas', 'Absences')], { hint: n('Aulas, provas e trabalhos por disciplina', 'Classes, exams and papers by course') }),
    M('mestrado', 'estudos', 'Mestrado', "Master's", null, [f('etapa', 'Etapa', 'Stage'), f('orientacao', 'Orientação', 'Advisor')], { hint: n('Leituras, orientação, capítulos e defesa', 'Readings, advising, chapters and defense') }),
    M('pos', 'estudos', 'Pós-graduação', 'Specialization', null, [f('modulo', 'Módulo', 'Module'), f('nota', 'Nota', 'Grade')], { hint: n('Módulos, entregas e TCC', 'Modules, assignments and final paper') }),
    M('concurso', 'estudos', 'Concurso', 'Civil Service Exam', null, [f('materia', 'Matéria', 'Subject'), f('questoes', 'Questões feitas', 'Questions done'), f('acertos', 'Acertos (%)', 'Correct (%)')], { hint: n('Ciclo por matéria, com revisões em 1, 7 e 30 dias', 'Subject cycle with reviews at 1, 7 and 30 days'), reviews: true }),
    M('calendario', 'igreja', 'Calendário católico', 'Catholic calendar', null, [], { layout: 'blocks', blocks: [{ id: 'cal-1', type: 'church', title: '', dates: [] }] }),
    M('escala', 'igreja', 'Escala de Ministérios', 'Ministry Schedule', null, [f('celebracao', 'Celebração', 'Celebration'), f('funcao', 'Função', 'Role'), f('pessoas', 'Pessoas escaladas', 'People scheduled')], { view: 'cal' }),
    M('repertorio', 'igreja', 'Repertório', 'Repertoire', null, [f('momento', 'Momento da missa', 'Moment of the Mass'), f('tom', 'Tom', 'Key'), f('link', 'Link da música', 'Song link')]),
    M('ensaios', 'igreja', 'Ensaios', 'Rehearsals', 7, [f('local', 'Local', 'Place')]),
    M('demandas', 'igreja', 'Demandas', 'Requests', 7, [f('quem', 'Quem pediu', 'Requested by')]),
    M('recados', 'igreja', 'Recados', 'Announcements', null, [f('para', 'Para quem', 'For whom')]),
  ]
  let k = 0
  const I = (menu, pt, en, due, time, o = {}) => ({ id: 'ex' + ++k, example: true, menu, title: n(pt, en), text: '', due, time, status: 'todo', priority: false, repeat: '', doneDates: [], values: {}, checks: [], ...o })
  const c = (pt, en, done) => ({ id: 'c' + ++k, text: n(pt, en), done })
  const items = [
    I('fundiarios', 'Manifestação urgente sobre reintegração de posse', 'Urgent statement on land repossession', t, '13:00', { priority: true, status: 'doing', checks: [c('Ler o processo', 'Read the case file', true), c('Redigir a minuta', 'Write the draft', true), c('Enviar para assinatura', 'Send for signature')] }),
    I('prestacao', 'Aguardar documentos complementares da empresa', 'Wait for additional documents from the company', add(t, 3), '', { status: 'waiting', values: { quem: n('Diretora', 'Director') }, checks: [c('Enviar notificação', 'Send notice', true), c('Receber documentos', 'Receive documents'), c('Emitir parecer', 'Issue opinion')] }),
    I('legislativo', 'Responder requerimento de informação', 'Answer an information request', add(t, 9), '', { checks: [c('Consultar a área técnica', 'Ask the technical team', true), c('Consolidar a resposta', 'Compile the answer')] }),
    I('convenios', 'Analisar plano de trabalho do termo de fomento', 'Review the work plan of a grant agreement', add(t, 24), '', { status: 'doing' }),
    I('estrutura', 'Minuta do fluxo de trabalho do setor', 'Draft of the department workflow', add(t, 21), ''),
    I('faculdade', 'Entregar resenha', 'Hand in the review paper', add(t, -1), '23:59'),
    I('mestrado', 'Reunião de orientação', 'Meeting with advisor', add(t, 2), '16:00', { checks: [c('Revisar o capítulo 2', 'Revise chapter 2', true), c('Listar dúvidas', 'List questions')] }),
    I('pos', 'Atividade final do módulo', 'Final module assignment', add(t, 12), ''),
    I('concurso', 'Direito Administrativo: atos administrativos', 'Administrative Law: administrative acts', t, '20:00', { repeat: 'weekly' }),
    I('escala', 'Missa dominical, ministério de música', 'Sunday Mass, music ministry', nextDow(t, 0), '18:00', { repeat: 'weekly', values: { celebracao: n('Missa das 18h', '6 pm Mass'), funcao: n('Voz e violão', 'Vocals and guitar') } }),
    I('ensaios', 'Ensaio do ministério de música', 'Music ministry rehearsal', nextDow(t, 4), '19:30', { repeat: 'weekly' }),
    I('repertorio', 'Escolher os cantos do próximo domingo', 'Choose songs for next Sunday', add(t, 1), '', { checks: [c('Entrada', 'Entrance', true), c('Salmo', 'Psalm'), c('Ofertório', 'Offertory'), c('Comunhão', 'Communion')] }),
    I('recados', 'Avisar o grupo sobre o horário do ensaio', 'Tell the group the rehearsal time', t, '18:00'),
  ]
  return {
    v: 1, lang: 'pt', person: import.meta.env.VITE_PERSON || '',
    spaces: [
      { id: 'trabalho', name: n('Trabalho', 'Work'), sub: n(import.meta.env.VITE_WORK_PT || 'Demandas e prazos', import.meta.env.VITE_WORK_EN || 'Tasks and deadlines'), icon: 'work' },
      { id: 'estudos', name: n('Estudos', 'Studies'), sub: n('Faculdade, mestrado, pós e concurso', "College, master's, specialization and exam"), icon: 'study' },
      { id: 'igreja', name: n('Igreja', 'Church'), sub: n('Música, escalas e recados', 'Music, schedules and announcements'), icon: 'church' },
    ],
    menus, items,
    notes: [{ id: 'exn1', example: true, owner: 'ex1', text: n('Confirmar com a área se há decisão judicial recente.', 'Check with the team for a recent court decision.'), at: Date.now() }],
    reminders: [{ id: 'exr1', example: true, owner: 'ex1', text: n('Enviar a minuta para a diretora', 'Send the draft to the director'), date: t, time: '11:00', done: false }],
    files: [],
  }
}
