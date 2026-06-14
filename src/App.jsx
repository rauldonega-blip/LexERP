import { useState, useMemo } from "react";

// ── Constants ─────────────────────────────────────────────────────────────────
const CATEGORIAS   = ["Honorários","Custas Processuais","Despesas Operacionais","Perícias","Outros"];
const TIPOS_PROC   = ["Cível","Trabalhista","Criminal","Tributário","Contratos","Família"];
const STATUS_LIST  = ["Em andamento","Encerrado","Suspenso","Arquivado"];
const DESP_TIPOS   = ["Fixa","Variável","Retirada de Advogado","Salário CLT"];
const CATS = {
  "Fixa":                 ["Aluguel","Internet/Telefone","Seguros","Assinaturas/Software","Contador","Outros Fixos"],
  "Variável":             ["Custas Processuais","Perícias","Correios/Cartório","Viagens","Marketing","Outros Variáveis"],
  "Retirada de Advogado": ["Retirada Pro-labore","Participação nos Lucros"],
  "Salário CLT":          ["Salário","FGTS","INSS Patronal","13º Salário","Férias","Vale Transporte","Vale Refeição"],
};
const LP = { PRES:0.32, IRPJ:0.15, ADIC:0.10, CSLL_P:0.32, CSLL:0.09, PIS:0.0065, COF:0.03, ISS:0.05 };
const MESES = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];

// ── Contas bancárias ──────────────────────────────────────────────────────────
const CONTAS = [
  { id:"bs2",  nome:"BS2",  cor:"#0ea5e9", bg:"#e0f2fe", logo:"🏦" },
  { id:"c6",   nome:"C6",   cor:"#f59e0b", bg:"#fef9c3", logo:"🟡" },
  { id:"itau", nome:"Itaú", cor:"#f97316", bg:"#ffedd5", logo:"🟠" },
  { id:"btg",  nome:"BTG",  cor:"#6366f1", bg:"#ede9fe", logo:"🔷" },
];
const CONTA_IDS = CONTAS.map(c=>c.id);

// ── Contrato helpers ──────────────────────────────────────────────────────────
const MODELOS_HON  = ["Misto (fixo + êxito)","Fixo mensal","Parcelas","Êxito"];
const INDICES_REA  = ["IGPM","IPCA","INPC","Sem reajuste"];
const STATUS_CONTR = ["Ativo","Encerrado","Suspenso","Em negociação"];

// ── Sample data ───────────────────────────────────────────────────────────────
const initialClientes = [
  { id:1, nome:"Empresa Alpha Ltda",    cpfCnpj:"12.345.678/0001-90", email:"financeiro@alpha.com", telefone:"(11) 3344-5566", endereco:"Av. Paulista, 1000 – SP" },
  { id:2, nome:"João Pedro Alves",      cpfCnpj:"321.654.987-00",     email:"joao@email.com",       telefone:"(21) 99988-7766", endereco:"Rua das Flores, 45 – RJ" },
  { id:3, nome:"Construtora Beta S.A.", cpfCnpj:"98.765.432/0001-10", email:"legal@beta.com",       telefone:"(11) 4455-6677", endereco:"Rod. Anhanguera, km 50 – SP" },
];

// Contratos de honorários (nível cliente + por processo)
const initialContratos = [
  {
    id:1001, clienteId:1, processoId:null, // contrato geral do cliente
    titulo:"Contrato Geral – Empresa Alpha Ltda",
    modelo:"Misto (fixo + êxito)",
    dataAssinatura:"2024-01-02", dataVigenciaInicio:"2024-01-02", dataVigenciaFim:"2025-01-02",
    // Fixo mensal
    fixoMensal:5000, diaVencimento:10,
    // Parcelas (entrada + saldo)
    totalParcelas:0, parcelaEntrada:0, parcelaSaldo:0,
    // Êxito
    percExito:15, baseCalculo:"Valor da condenação", estimativaCausa:80000,
    // Pró-labore vinculado
    proLaboreAdvogados:[
      { nome:"Dr. Carlos", percentual:60 },
      { nome:"Dra. Ana",   percentual:40 },
    ],
    // Rescisão e reajuste
    multaRescisao:10, indiceReajuste:"IGPM", mesReajuste:"Janeiro",
    observacoes:"Contrato master para todas as causas cíveis.",
    status:"Ativo",
  },
  {
    id:1002, clienteId:1, processoId:1, // contrato por processo
    titulo:"Ação de Cobrança – Alpha",
    modelo:"Misto (fixo + êxito)",
    dataAssinatura:"2024-01-05", dataVigenciaInicio:"2024-01-05", dataVigenciaFim:"2025-06-30",
    fixoMensal:2500, diaVencimento:10,
    totalParcelas:3, parcelaEntrada:7500, parcelaSaldo:7500,
    percExito:20, baseCalculo:"Valor da condenação", estimativaCausa:50000,
    proLaboreAdvogados:[
      { nome:"Dr. Carlos", percentual:70 },
      { nome:"Dra. Ana",   percentual:30 },
    ],
    multaRescisao:15, indiceReajuste:"IGPM", mesReajuste:"Janeiro",
    observacoes:"Inclui levantamento de precatório se procedente.",
    status:"Ativo",
  },
  {
    id:1003, clienteId:2, processoId:2,
    titulo:"Reclamação Trabalhista – João",
    modelo:"Parcelas",
    dataAssinatura:"2024-02-01", dataVigenciaInicio:"2024-02-01", dataVigenciaFim:"2025-02-01",
    fixoMensal:0, diaVencimento:5,
    totalParcelas:4, parcelaEntrada:2000, parcelaSaldo:1500,
    percExito:25, baseCalculo:"Valor líquido recebido", estimativaCausa:30000,
    proLaboreAdvogados:[{ nome:"Dra. Ana", percentual:100 }],
    multaRescisao:20, indiceReajuste:"IPCA", mesReajuste:"Fevereiro",
    observacoes:"Cliente isento de custas judiciais (gratuidade deferida).",
    status:"Ativo",
  },
  {
    id:1004, clienteId:3, processoId:3,
    titulo:"Revisão Contratual – Beta",
    modelo:"Misto (fixo + êxito)",
    dataAssinatura:"2023-11-10", dataVigenciaInicio:"2023-11-10", dataVigenciaFim:"2024-11-10",
    fixoMensal:0, diaVencimento:15,
    totalParcelas:2, parcelaEntrada:11000, parcelaSaldo:11000,
    percExito:10, baseCalculo:"Economia gerada", estimativaCausa:220000,
    proLaboreAdvogados:[
      { nome:"Dr. Carlos", percentual:50 },
      { nome:"Dra. Ana",   percentual:50 },
    ],
    multaRescisao:10, indiceReajuste:"Sem reajuste", mesReajuste:"",
    observacoes:"Processo encerrado com acordo. Êxito a ser calculado.",
    status:"Encerrado",
  },
];
const ADVOGADOS = ["Dr. Carlos","Dra. Ana","Dr. Rafael","Dra. Beatriz"];

const initialProcessos = [
  { id:1, numero:"0001234-12.2024.8.26.0100", clienteId:1, tipo:"Cível",       descricao:"Ação de Cobrança",        status:"Em andamento", valorContrato:15000, prazo:"2025-08-15", advogado:"Dr. Carlos",   vara:"3ª Vara Cível – TJSP",        observacoes:"Aguardando réplica." },
  { id:2, numero:"0005678-34.2024.5.02.0001", clienteId:2, tipo:"Trabalhista", descricao:"Reclamação Trabalhista",   status:"Em andamento", valorContrato:8000,  prazo:"2025-07-30", advogado:"Dra. Ana",     vara:"2ª Vara do Trabalho – TRT2",  observacoes:"Audiência instrução marcada." },
  { id:3, numero:"0009999-56.2023.8.26.0050", clienteId:3, tipo:"Contratos",   descricao:"Revisão Contratual",      status:"Encerrado",    valorContrato:22000, prazo:"",           advogado:"Dr. Carlos",   vara:"",                            observacoes:"Acordo homologado." },
  { id:4, numero:"0002345-78.2025.8.26.0100", clienteId:1, tipo:"Tributário",  descricao:"Compensação Tributária",  status:"Em andamento", valorContrato:35000, prazo:"2025-09-10", advogado:"Dr. Rafael",   vara:"2ª Vara Tributária – TJSP",   observacoes:"Aguardando perícia contábil." },
  { id:5, numero:"0003456-90.2025.5.02.0033", clienteId:3, tipo:"Trabalhista", descricao:"Dissídio Coletivo",       status:"Em andamento", valorContrato:18000, prazo:"2025-07-05", advogado:"Dra. Ana",     vara:"TRT 2ª Região",               observacoes:"Prazo urgente." },
  { id:6, numero:"0004567-11.2024.8.26.0200", clienteId:2, tipo:"Família",     descricao:"Inventário",              status:"Suspenso",     valorContrato:12000, prazo:"2025-10-01", advogado:"Dra. Beatriz", vara:"1ª Vara de Família – TJSP",   observacoes:"Aguardando habilitação de herdeiros." },
];

// Receitas – distribuídas entre contas
const initialLancamentos = [
  { id:1,  data:"2024-01-10", processoId:1, clienteId:1, categoria:"Honorários", descricao:"Honorários Jan – Alpha",   valor:7500,  pago:true,  conta:"itau" },
  { id:2,  data:"2024-02-05", processoId:2, clienteId:2, categoria:"Honorários", descricao:"Honorários Fev – João",    valor:2000,  pago:true,  conta:"c6"   },
  { id:3,  data:"2024-03-12", processoId:3, clienteId:3, categoria:"Honorários", descricao:"Honorários Mar – Beta",    valor:11000, pago:true,  conta:"btg"  },
  { id:4,  data:"2024-04-08", processoId:1, clienteId:1, categoria:"Honorários", descricao:"Honorários Abr – Alpha",   valor:8000,  pago:true,  conta:"itau" },
  { id:5,  data:"2024-05-10", processoId:3, clienteId:3, categoria:"Honorários", descricao:"Honorários Mai – Beta",    valor:9500,  pago:true,  conta:"btg"  },
  { id:6,  data:"2024-06-01", processoId:1, clienteId:1, categoria:"Honorários", descricao:"Segunda parcela Jun",      valor:7500,  pago:true,  conta:"bs2"  },
  { id:7,  data:"2024-06-15", processoId:3, clienteId:3, categoria:"Honorários", descricao:"Parcela final Jun – Beta",  valor:11000, pago:false, conta:"btg"  },
  { id:8,  data:"2024-06-20", processoId:1, clienteId:1, categoria:"Honorários", descricao:"Parcela Jun – Alpha",      valor:7500,  pago:false, conta:"itau" },
];

// Despesas – distribuídas entre contas
const initialDespesas = [
  { id:101, data:"2024-01-05", tipo:"Fixa",                  categoria:"Aluguel",            descricao:"Aluguel Jan",                valor:3500,  pago:true,  responsavel:"",          conta:"itau" },
  { id:102, data:"2024-01-05", tipo:"Fixa",                  categoria:"Internet/Telefone",   descricao:"Internet + Telefones",       valor:450,   pago:true,  responsavel:"",          conta:"bs2"  },
  { id:103, data:"2024-01-05", tipo:"Fixa",                  categoria:"Assinaturas/Software",descricao:"Jurídico Cloud + Office 365",valor:380,   pago:true,  responsavel:"",          conta:"bs2"  },
  { id:104, data:"2024-02-05", tipo:"Fixa",                  categoria:"Aluguel",            descricao:"Aluguel Fev",                valor:3500,  pago:true,  responsavel:"",          conta:"itau" },
  { id:105, data:"2024-02-05", tipo:"Fixa",                  categoria:"Contador",           descricao:"Honorários contábeis",       valor:1200,  pago:true,  responsavel:"",          conta:"c6"   },
  { id:106, data:"2024-03-05", tipo:"Fixa",                  categoria:"Aluguel",            descricao:"Aluguel Mar",                valor:3500,  pago:true,  responsavel:"",          conta:"itau" },
  { id:107, data:"2024-04-05", tipo:"Fixa",                  categoria:"Aluguel",            descricao:"Aluguel Abr",                valor:3500,  pago:true,  responsavel:"",          conta:"itau" },
  { id:108, data:"2024-05-05", tipo:"Fixa",                  categoria:"Aluguel",            descricao:"Aluguel Mai",                valor:3500,  pago:true,  responsavel:"",          conta:"itau" },
  { id:109, data:"2024-06-05", tipo:"Fixa",                  categoria:"Aluguel",            descricao:"Aluguel Jun",                valor:3500,  pago:true,  responsavel:"",          conta:"itau" },
  { id:201, data:"2024-01-15", tipo:"Variável",              categoria:"Custas Processuais", descricao:"Custas distribuição",        valor:320,   pago:true,  responsavel:"",          conta:"c6"   },
  { id:202, data:"2024-02-18", tipo:"Variável",              categoria:"Perícias",           descricao:"Laudo pericial",             valor:1500,  pago:true,  responsavel:"",          conta:"c6"   },
  { id:203, data:"2024-03-22", tipo:"Variável",              categoria:"Correios/Cartório",  descricao:"Autenticações",              valor:180,   pago:true,  responsavel:"",          conta:"bs2"  },
  { id:204, data:"2024-04-22", tipo:"Variável",              categoria:"Outros Variáveis",   descricao:"Softwares eventuais",        valor:900,   pago:true,  responsavel:"",          conta:"bs2"  },
  { id:205, data:"2024-05-28", tipo:"Variável",              categoria:"Custas Processuais", descricao:"Custas recursais",           valor:650,   pago:true,  responsavel:"",          conta:"c6"   },
  { id:301, data:"2024-01-30", tipo:"Retirada de Advogado",  categoria:"Retirada Pro-labore",descricao:"Retirada Dr. Carlos",        valor:8000,  pago:true,  responsavel:"Dr. Carlos",conta:"btg"  },
  { id:302, data:"2024-01-30", tipo:"Retirada de Advogado",  categoria:"Retirada Pro-labore",descricao:"Retirada Dra. Ana",          valor:7000,  pago:true,  responsavel:"Dra. Ana",  conta:"btg"  },
  { id:303, data:"2024-02-28", tipo:"Retirada de Advogado",  categoria:"Retirada Pro-labore",descricao:"Retirada Dr. Carlos",        valor:8000,  pago:true,  responsavel:"Dr. Carlos",conta:"btg"  },
  { id:304, data:"2024-02-28", tipo:"Retirada de Advogado",  categoria:"Retirada Pro-labore",descricao:"Retirada Dra. Ana",          valor:7000,  pago:true,  responsavel:"Dra. Ana",  conta:"btg"  },
  { id:305, data:"2024-03-29", tipo:"Retirada de Advogado",  categoria:"Retirada Pro-labore",descricao:"Retirada Dr. Carlos",        valor:8000,  pago:true,  responsavel:"Dr. Carlos",conta:"btg"  },
  { id:306, data:"2024-03-29", tipo:"Retirada de Advogado",  categoria:"Retirada Pro-labore",descricao:"Retirada Dra. Ana",          valor:7000,  pago:true,  responsavel:"Dra. Ana",  conta:"btg"  },
  { id:307, data:"2024-04-30", tipo:"Retirada de Advogado",  categoria:"Retirada Pro-labore",descricao:"Retirada Dr. Carlos",        valor:8500,  pago:true,  responsavel:"Dr. Carlos",conta:"btg"  },
  { id:308, data:"2024-04-30", tipo:"Retirada de Advogado",  categoria:"Retirada Pro-labore",descricao:"Retirada Dra. Ana",          valor:7500,  pago:true,  responsavel:"Dra. Ana",  conta:"btg"  },
  { id:309, data:"2024-05-31", tipo:"Retirada de Advogado",  categoria:"Retirada Pro-labore",descricao:"Retirada Dr. Carlos",        valor:8500,  pago:true,  responsavel:"Dr. Carlos",conta:"btg"  },
  { id:310, data:"2024-05-31", tipo:"Retirada de Advogado",  categoria:"Retirada Pro-labore",descricao:"Retirada Dra. Ana",          valor:7500,  pago:true,  responsavel:"Dra. Ana",  conta:"btg"  },
  { id:311, data:"2024-06-28", tipo:"Retirada de Advogado",  categoria:"Retirada Pro-labore",descricao:"Retirada Dr. Carlos",        valor:8500,  pago:false, responsavel:"Dr. Carlos",conta:"btg"  },
  { id:312, data:"2024-06-28", tipo:"Retirada de Advogado",  categoria:"Retirada Pro-labore",descricao:"Retirada Dra. Ana",          valor:7500,  pago:false, responsavel:"Dra. Ana",  conta:"btg"  },
  { id:401, data:"2024-01-30", tipo:"Salário CLT",           categoria:"Salário",            descricao:"Salário Marcos",             valor:3200,  pago:true,  responsavel:"Marcos",    conta:"c6"   },
  { id:402, data:"2024-01-30", tipo:"Salário CLT",           categoria:"INSS Patronal",      descricao:"INSS Patronal Jan",          valor:576,   pago:true,  responsavel:"Marcos",    conta:"c6"   },
  { id:403, data:"2024-01-30", tipo:"Salário CLT",           categoria:"FGTS",               descricao:"FGTS Jan",                   valor:256,   pago:true,  responsavel:"Marcos",    conta:"c6"   },
  { id:404, data:"2024-02-28", tipo:"Salário CLT",           categoria:"Salário",            descricao:"Salário Marcos",             valor:3200,  pago:true,  responsavel:"Marcos",    conta:"c6"   },
  { id:405, data:"2024-02-28", tipo:"Salário CLT",           categoria:"Salário",            descricao:"Salário Julia",              valor:2400,  pago:true,  responsavel:"Julia",     conta:"c6"   },
  { id:406, data:"2024-03-29", tipo:"Salário CLT",           categoria:"Salário",            descricao:"Salário Marcos",             valor:3200,  pago:true,  responsavel:"Marcos",    conta:"c6"   },
  { id:407, data:"2024-03-29", tipo:"Salário CLT",           categoria:"Salário",            descricao:"Salário Julia",              valor:2400,  pago:true,  responsavel:"Julia",     conta:"c6"   },
  { id:408, data:"2024-04-30", tipo:"Salário CLT",           categoria:"Salário",            descricao:"Salário Marcos",             valor:3200,  pago:true,  responsavel:"Marcos",    conta:"c6"   },
  { id:409, data:"2024-04-30", tipo:"Salário CLT",           categoria:"Salário",            descricao:"Salário Julia",              valor:2400,  pago:true,  responsavel:"Julia",     conta:"c6"   },
  { id:410, data:"2024-05-31", tipo:"Salário CLT",           categoria:"Salário",            descricao:"Salário Marcos",             valor:3200,  pago:true,  responsavel:"Marcos",    conta:"c6"   },
  { id:411, data:"2024-05-31", tipo:"Salário CLT",           categoria:"Salário",            descricao:"Salário Julia",              valor:2400,  pago:true,  responsavel:"Julia",     conta:"c6"   },
  { id:412, data:"2024-06-28", tipo:"Salário CLT",           categoria:"Salário",            descricao:"Salário Marcos",             valor:3200,  pago:false, responsavel:"Marcos",    conta:"c6"   },
  { id:413, data:"2024-06-28", tipo:"Salário CLT",           categoria:"Salário",            descricao:"Salário Julia",              valor:2400,  pago:false, responsavel:"Julia",     conta:"c6"   },
];

// Projeções por conta
const initialProjecoes = [
  { mes:"2024-07", bs2:{rec:5000,desp:1000}, c6:{rec:4000,desp:6000}, itau:{rec:12000,desp:4500}, btg:{rec:7000,desp:16000} },
  { mes:"2024-08", bs2:{rec:5500,desp:1000}, c6:{rec:4500,desp:6200}, itau:{rec:13000,desp:4500}, btg:{rec:7000,desp:16500} },
  { mes:"2024-09", bs2:{rec:5000,desp:1100}, c6:{rec:4000,desp:6000}, itau:{rec:11000,desp:4500}, btg:{rec:7000,desp:16000} },
  { mes:"2024-10", bs2:{rec:6000,desp:1000}, c6:{rec:5000,desp:6200}, itau:{rec:14000,desp:4500}, btg:{rec:7000,desp:17000} },
  { mes:"2024-11", bs2:{rec:7000,desp:1000}, c6:{rec:5500,desp:6500}, itau:{rec:15000,desp:4500}, btg:{rec:7500,desp:17500} },
  { mes:"2024-12", bs2:{rec:9000,desp:1200}, c6:{rec:6000,desp:7000}, itau:{rec:17000,desp:5000}, btg:{rec:8000,desp:18500} },
];

// ── Helpers ───────────────────────────────────────────────────────────────────
const fmt     = v => (v??0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const fmtDate = d => new Date(d+"T00:00:00").toLocaleDateString("pt-BR");
const fmtPct  = v => (v*100).toFixed(1)+"%";

const TIPO_COLOR = {
  "Fixa":                 {bg:"#dbeafe",tc:"#1e40af"},
  "Variável":             {bg:"#fef9c3",tc:"#854d0e"},
  "Retirada de Advogado": {bg:"#ede9fe",tc:"#5b21b6"},
  "Salário CLT":          {bg:"#d1fae5",tc:"#065f46"},
};

function contaInfo(id){ return CONTAS.find(c=>c.id===id)||{nome:id,cor:"#94a3b8",bg:"#f1f5f9",logo:"🏦"}; }

function Badge({label,color,custom}){
  const P={green:"#d1fae5;#065f46",red:"#fee2e2;#991b1b",blue:"#dbeafe;#1e40af",yellow:"#fef9c3;#854d0e",gray:"#f3f4f6;#374151",purple:"#ede9fe;#5b21b6"};
  const [bg,tc]=custom?[custom.bg,custom.tc]:(P[color]||P.gray).split(";");
  return <span style={{background:bg,color:tc,padding:"2px 10px",borderRadius:20,fontSize:12,fontWeight:600}}>{label}</span>;
}

function ContaBadge({contaId}){
  const c=contaInfo(contaId);
  return <span style={{background:c.bg,color:c.cor,padding:"2px 10px",borderRadius:20,fontSize:12,fontWeight:700,border:`1px solid ${c.cor}30`}}>{c.logo} {c.nome}</span>;
}

function MiniBar({value,max,color}){
  const pct=max>0?Math.min(100,(value/max)*100):0;
  return <div style={{background:"#f1f5f9",borderRadius:4,height:6,width:"100%",overflow:"hidden"}}><div style={{background:color,width:`${pct}%`,height:"100%",borderRadius:4}}/></div>;
}

function calcDRE(rb,desp){
  const pis=rb*LP.PIS,cof=rb*LP.COF,iss=rb*LP.ISS,ded=pis+cof+iss,rl=rb-ded;
  const bi=rb*LP.PRES,irpj=bi*LP.IRPJ+Math.max(0,bi-20000)*LP.ADIC,adic=Math.max(0,bi-20000)*LP.ADIC;
  const csll=rb*LP.CSLL_P*LP.CSLL,tim=pis+cof+iss+irpj+csll;
  return {pis,cof,iss,ded,rl,irpj,adic,csll,tim,lo:rl-desp,ll:rl-desp-irpj-csll};
}

// ── NF-e / Faturamento ───────────────────────────────────────────────────────
const STATUS_NFE = ["Emitida","Cancelada","Pendente","Rejeitada"];

const initialNFes = [
  { id:2001, numero:"000.001.001", serie:"1", clienteId:1, dataEmissao:"2024-01-10", dataVencimento:"2024-01-20", valor:7500,  iss:375,    descricao:"Honorários advocatícios – Jan/2024", chaveAcesso:"35240112345678000195550010000010011000000012", status:"Emitida",  processos:[1],    arquivoPDF:null, arquivoXML:null, lancamentoId:1 },
  { id:2002, numero:"000.001.002", serie:"1", clienteId:2, dataEmissao:"2024-02-05", dataVencimento:"2024-02-15", valor:2000,  iss:100,    descricao:"Honorários advocatícios – Fev/2024", chaveAcesso:"35240212345678000195550010000010021000000023", status:"Emitida",  processos:[2],    arquivoPDF:null, arquivoXML:null, lancamentoId:2 },
  { id:2003, numero:"000.001.003", serie:"1", clienteId:3, dataEmissao:"2024-03-12", dataVencimento:"2024-03-22", valor:11000, iss:550,    descricao:"Honorários advocatícios – Mar/2024", chaveAcesso:"35240312345678000195550010000010031000000034", status:"Emitida",  processos:[3],    arquivoPDF:null, arquivoXML:null, lancamentoId:3 },
  { id:2004, numero:"000.001.004", serie:"1", clienteId:1, dataEmissao:"2024-06-15", dataVencimento:"2024-06-25", valor:18500, iss:925,    descricao:"Honorários – Jun/2024 (múltiplos processos)", chaveAcesso:"", status:"Pendente", processos:[1,4],  arquivoPDF:null, arquivoXML:null, lancamentoId:null },
];

// ── Notas de Débito ───────────────────────────────────────────────────────────
const MOTIVOS_ND = ["Estorno de lançamento","Reversão de honorários","Ajuste de valor","Devolução de custas","Outros"];
const STATUS_ND  = ["Emitida","Aplicada","Cancelada","Pendente"];

const initialNotasDebito = [
  { id:3001, numero:"ND-001", clienteId:1, processoId:1,  dataEmissao:"2024-03-15", valor:320,  motivo:"Estorno de lançamento", descricao:"Estorno de custas distribuição duplicadas", lancamentoOrigId:null, status:"Aplicada",  observacoes:"Lançamento duplicado identificado na conciliação." },
  { id:3002, numero:"ND-002", clienteId:3, processoId:3,  dataEmissao:"2024-04-01", valor:500,  motivo:"Reversão de honorários", descricao:"Reversão parcial por acordo extrajudicial",  lancamentoOrigId:null, status:"Emitida",   observacoes:"Cliente solicitou crédito para próxima fatura." },
  { id:3003, numero:"ND-003", clienteId:2, processoId:2,  dataEmissao:"2024-05-20", valor:200,  motivo:"Devolução de custas",    descricao:"Devolução de custas recursais não utilizadas",lancamentoOrigId:null, status:"Pendente",  observacoes:"Aguardando confirmação do cliente." },
];

// ── Component ─────────────────────────────────────────────────────────────────
export default function ERPJuridico(){
  const [tab,setTab]                 = useState("dashboard");
  const [clientes,setClientes]       = useState(initialClientes);
  const [contratos,setContratos]     = useState(initialContratos);
  const [clienteSel,setClienteSel]   = useState(null);  // {cliente, abaCliente}
  const [abaCliente,setAbaCliente]   = useState("dados");
  const [processos,setProcessos]     = useState(initialProcessos);
  const [lancs,setLancs]             = useState(initialLancamentos);
  const [desps,setDesps]             = useState(initialDespesas);
  const [projs,setProjs]             = useState(initialProjecoes);
  const [modal,setModal]             = useState(null);   // null | "receita" | "despesa" | "processo" | "cliente"
  const [form,setForm]               = useState({});
  const [filtroDesp,setFiltroDesp]   = useState({tipo:"",pago:"",mes:"",conta:""});
  const [filtroLanc,setFiltroLanc]   = useState({clienteId:"",pago:"",conta:""});
  const [dreAno,setDreAno]           = useState("2024");
  const [drePer,setDrePer]           = useState("anual");
  const [fluxoVista,setFluxoVista]   = useState("consolidado"); // "consolidado" | contaId
  const [editProj,setEditProj]       = useState(null);

  // ── NF-e / Faturamento ───────────────────────────────────────────────────
  const [nfes,setNfes]                   = useState(initialNFes);
  const [nfeStatus,setNfeStatus]         = useState("idle");
  const [nfeMsg,setNfeMsg]               = useState("");
  const [nfeFiltro,setNfeFiltro]         = useState({clienteId:"",status:"",busca:""});
  const [nfeSel,setNfeSel]               = useState(null);

  // ── Notas de Débito ───────────────────────────────────────────────────────
  const [nds,setNds]                     = useState(initialNotasDebito);
  const [ndFiltro,setNdFiltro]           = useState({clienteId:"",processoId:"",status:""});
  const [ndSel,setNdSel]                 = useState(null);

  // ── Processos: filtros e vista ────────────────────────────────────────────
  const [procVista,setProcVista]       = useState("lista");   // lista | kanban
  const [procFiltro,setProcFiltro]     = useState({tipo:"",status:"",advogado:"",busca:""});
  const [procSel,setProcSel]           = useState(null);

  // ── Consolidado Anual ────────────────────────────────────────────────────
  const [consAno,setConsAno]           = useState("2026");
  const [uploadStatus,setUploadStatus] = useState("idle");   // idle|loading|done|error
  const [uploadMsg,setUploadMsg]       = useState("");
  const [uploadArquivos,setUploadArquivos] = useState([]);   // [{nome,status,lancamentos}]

  // ── Conciliação bancária ───────────────────────────────────────────────────
  const [concContaSel,setConcContaSel]   = useState("itau");
  const [concTransacoes,setConcTransacoes] = useState([]); // extraído do arquivo
  const [concStatus,setConcStatus]       = useState("idle"); // idle|loading|done|error
  const [concMsg,setConcMsg]             = useState("");
  const [concArquivo,setConcArquivo]     = useState(null);

  // ── E-mail Outlook ────────────────────────────────────────────────────────
  const [emailTab,setEmailTab]           = useState("caixa"); // caixa|novo
  const [emails,setEmails]               = useState([]);
  const [emailSel,setEmailSel]           = useState(null);
  const [emailStatus,setEmailStatus]     = useState("idle");
  const [emailMsg,setEmailMsg]           = useState("");
  const [emailBusca,setEmailBusca]       = useState("");
  const [novoEmail,setNovoEmail]         = useState({para:"",assunto:"",corpo:""});
  const [aiRascunho,setAiRascunho]       = useState("idle"); // idle|loading|done

  // ── Aggregates ────────────────────────────────────────────────────────────────
  const totalRec   = lancs.filter(l=>l.pago).reduce((s,l)=>s+l.valor,0);
  const totalPend  = lancs.filter(l=>!l.pago).reduce((s,l)=>s+l.valor,0);
  const totalFixas = desps.filter(d=>d.tipo==="Fixa"&&d.pago).reduce((s,d)=>s+d.valor,0);
  const totalVar   = desps.filter(d=>d.tipo==="Variável"&&d.pago).reduce((s,d)=>s+d.valor,0);
  const totalRet   = desps.filter(d=>d.tipo==="Retirada de Advogado"&&d.pago).reduce((s,d)=>s+d.valor,0);
  const totalCLT   = desps.filter(d=>d.tipo==="Salário CLT"&&d.pago).reduce((s,d)=>s+d.valor,0);
  const totalDesp  = totalFixas+totalVar+totalRet+totalCLT;
  const saldo      = totalRec-totalDesp;

  // saldo por conta
  const saldoContas = useMemo(()=>{
    const m={};
    CONTAS.forEach(c=>{ m[c.id]={rec:0,desp:0}; });
    lancs.filter(l=>l.pago).forEach(l=>{ if(m[l.conta]) m[l.conta].rec+=l.valor; });
    desps.filter(d=>d.pago).forEach(d=>{ if(m[d.conta]) m[d.conta].desp+=d.valor; });
    return m;
  },[lancs,desps]);

  const nomeCliente = id=>clientes.find(c=>c.id===id)?.nome||"-";

  // ── DRE ───────────────────────────────────────────────────────────────────────
  const dreMensal = useMemo(()=>Array.from({length:12},(_,i)=>{
    const pref=`${dreAno}-${String(i+1).padStart(2,"0")}`;
    const rec =lancs.filter(l=>l.data.startsWith(pref)&&l.pago).reduce((s,l)=>s+l.valor,0);
    const desp=desps.filter(d=>d.data.startsWith(pref)&&d.pago).reduce((s,d)=>s+d.valor,0);
    return {mes:MESES[i],rec,desp,...calcDRE(rec,desp)};
  }),[lancs,desps,dreAno]);
  const dreAnual = useMemo(()=>{
    const rec=dreMensal.reduce((s,m)=>s+m.rec,0),desp=dreMensal.reduce((s,m)=>s+m.desp,0);
    return {rec,desp,...calcDRE(rec,desp)};
  },[dreMensal]);

  // ── Fluxo de caixa ────────────────────────────────────────────────────────────
  // realized by month & conta
  const realPorMesConta = useMemo(()=>{
    const m={};
    const add=(k,cid,tipo,val)=>{ if(!m[k])m[k]={}; if(!m[k][cid])m[k][cid]={rec:0,desp:0}; m[k][cid][tipo]+=val; };
    lancs.filter(l=>l.pago).forEach(l=>add(l.data.slice(0,7),l.conta,"rec",l.valor));
    desps.filter(d=>d.pago).forEach(d=>add(d.data.slice(0,7),d.conta,"desp",d.valor));
    return m;
  },[lancs,desps]);

  const pendPorMesConta = useMemo(()=>{
    const m={};
    lancs.filter(l=>!l.pago).forEach(l=>{ const k=l.data.slice(0,7); if(!m[k])m[k]={}; if(!m[k][l.conta])m[k][l.conta]={rec:0}; m[k][l.conta].rec+=l.valor; });
    return m;
  },[lancs]);

  const fluxoLinhas = useMemo(()=>{
    const allMeses=new Set([...Object.keys(realPorMesConta),...projs.map(p=>p.mes)]);
    const saldoAcum={consolidado:0}; CONTAS.forEach(c=>saldoAcum[c.id]=0);
    return Array.from(allMeses).sort().map(mes=>{
      const real=realPorMesConta[mes]||{}, pend=pendPorMesConta[mes]||{};
      const proj=projs.find(p=>p.mes===mes), isFuturo=!realPorMesConta[mes]&&!!proj;
      const [ano,m]=mes.split("-");
      const label=`${MESES[parseInt(m)-1]}/${ano}`;
      const porConta={};
      CONTAS.forEach(c=>{
        const r=isFuturo?(proj[c.id]?.rec||0):(real[c.id]?.rec||0);
        const d=isFuturo?(proj[c.id]?.desp||0):(real[c.id]?.desp||0);
        const liq=r-d;
        saldoAcum[c.id]+=liq;
        porConta[c.id]={rec:r,desp:d,liq,saldo:saldoAcum[c.id],pendRec:(pend[c.id]?.rec||0)};
      });
      const totRec=CONTAS.reduce((s,c)=>s+porConta[c.id].rec,0);
      const totDesp=CONTAS.reduce((s,c)=>s+porConta[c.id].desp,0);
      const totLiq=totRec-totDesp; saldoAcum.consolidado+=totLiq;
      return {mes,label,isFuturo,proj,porConta,totRec,totDesp,totLiq,saldoConsol:saldoAcum.consolidado};
    });
  },[realPorMesConta,pendPorMesConta,projs]);

  // ── Filtered ──────────────────────────────────────────────────────────────────
  const despFilt = useMemo(()=>desps.filter(d=>{
    if(filtroDesp.tipo&&d.tipo!==filtroDesp.tipo)return false;
    if(filtroDesp.pago==="sim"&&!d.pago)return false;
    if(filtroDesp.pago==="nao"&&d.pago)return false;
    if(filtroDesp.mes&&!d.data.startsWith(filtroDesp.mes))return false;
    if(filtroDesp.conta&&d.conta!==filtroDesp.conta)return false;
    return true;
  }),[desps,filtroDesp]);

  const lancFilt = useMemo(()=>lancs.filter(l=>{
    if(filtroLanc.clienteId&&l.clienteId!==parseInt(filtroLanc.clienteId))return false;
    if(filtroLanc.pago==="sim"&&!l.pago)return false;
    if(filtroLanc.pago==="nao"&&l.pago)return false;
    if(filtroLanc.conta&&l.conta!==filtroLanc.conta)return false;
    return true;
  }),[lancs,filtroLanc]);

  // ── CRUD ──────────────────────────────────────────────────────────────────────
  const salvarReceita = ()=>{ setLancs(p=>[...p,{...form,id:Date.now(),valor:parseFloat(form.valor)||0,pago:form.pago==="true",clienteId:parseInt(form.clienteId),processoId:parseInt(form.processoId)}]); setModal(null);setForm({}); };
  const salvarDespesa = ()=>{ setDesps(p=>[...p,{...form,id:Date.now(),valor:parseFloat(form.valor)||0,pago:form.pago==="true",responsavel:form.responsavel||""}]); setModal(null);setForm({}); };
  const toggleLanc = id=>setLancs(p=>p.map(l=>l.id===id?{...l,pago:!l.pago}:l));
  const toggleDesp = id=>setDesps(p=>p.map(d=>d.id===id?{...d,pago:!d.pago}:d));
  const delLanc    = id=>setLancs(p=>p.filter(l=>l.id!==id));
  const delDesp    = id=>setDesps(p=>p.filter(d=>d.id!==id));

  // ── Conciliação: processar arquivo ────────────────────────────────────────
  async function processarExtrato(file) {
    setConcArquivo(file);
    setConcStatus("loading");
    setConcMsg("Lendo arquivo...");
    setConcTransacoes([]);
    try {
      const isPDF = file.name.toLowerCase().endsWith(".pdf");
      const isOFX = file.name.toLowerCase().endsWith(".ofx");
      const isCSV = file.name.toLowerCase().endsWith(".csv");

      if (isOFX) {
        // Parse OFX client-side (texto estruturado)
        const text = await file.text();
        const txs = [];
        const re = /<STMTTRN>([\s\S]*?)<\/STMTTRN>/g;
        let m;
        while ((m = re.exec(text)) !== null) {
          const get = tag => { const r = new RegExp(`<${tag}>([^<\n]+)`,'i').exec(m[1]); return r?r[1].trim():""; };
          const dtRaw = get("DTPOSTED").slice(0,8);
          const data  = dtRaw ? `${dtRaw.slice(0,4)}-${dtRaw.slice(4,6)}-${dtRaw.slice(6,8)}` : "";
          const valor = parseFloat(get("TRNAMT").replace(",",".")) || 0;
          txs.push({ id: get("FITID")||Date.now()+Math.random(), data, descricao: get("MEMO")||get("NAME"), valor, tipo: valor>=0?"receita":"despesa", conciliado: false, lancamentoId: null });
        }
        if(txs.length===0) throw new Error("Nenhuma transação OFX encontrada.");
        setConcTransacoes(txs);
        setConcStatus("done");
        setConcMsg(`${txs.length} transações extraídas do OFX.`);
        return;
      }

      if (isCSV) {
        const text = await file.text();
        const lines = text.trim().split("\n").filter(l=>l.trim());
        const header = lines[0].split(/[;,]/).map(h=>h.trim().toLowerCase().replace(/"/g,""));
        const iCol = k => header.findIndex(h=>h.includes(k));
        const dateCol  = iCol("data") !== -1 ? iCol("data")  : iCol("date");
        const descCol  = iCol("descri") !== -1 ? iCol("descri") : iCol("hist") !== -1 ? iCol("hist") : iCol("memo");
        const valCol   = iCol("valor") !== -1 ? iCol("valor") : iCol("value") !== -1 ? iCol("value") : iCol("amount");
        const txs = lines.slice(1).map((l,i) => {
          const cols = l.split(/[;,]/).map(c=>c.replace(/"/g,"").trim());
          const raw  = cols[valCol]||"0";
          const valor = parseFloat(raw.replace(/\./g,"").replace(",",".").replace(/[^\d.-]/g,"")) || 0;
          const dtRaw = cols[dateCol]||"";
          // normalise dd/mm/yyyy → yyyy-mm-dd
          const data = dtRaw.includes("/") ? dtRaw.split("/").reverse().join("-") : dtRaw;
          return { id: i+1, data, descricao: cols[descCol]||`Transação ${i+1}`, valor, tipo: valor>=0?"receita":"despesa", conciliado:false, lancamentoId:null };
        }).filter(t=>t.valor!==0);
        if(txs.length===0) throw new Error("Nenhuma transação CSV encontrada. Verifique o formato.");
        setConcTransacoes(txs);
        setConcStatus("done");
        setConcMsg(`${txs.length} transações extraídas do CSV.`);
        return;
      }

      if (isPDF) {
        // Usa Claude API para extrair transações do PDF
        setConcMsg("Enviando PDF para extração por IA...");
        const b64 = await new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result.split(",")[1]); r.onerror=rej; r.readAsDataURL(file); });
        const resp = await fetch("https://api.anthropic.com/v1/messages", {
          method:"POST",
          headers:{"Content-Type":"application/json"},
          body: JSON.stringify({
            model:"claude-sonnet-4-6",
            max_tokens:2000,
            messages:[{
              role:"user",
              content:[
                { type:"document", source:{type:"base64",media_type:"application/pdf",data:b64} },
                { type:"text", text:`Extraia todas as transações bancárias deste extrato PDF. Retorne SOMENTE JSON válido, sem markdown, no formato:
[{"data":"YYYY-MM-DD","descricao":"texto","valor":0.00,"tipo":"receita ou despesa"}]
- valor positivo = crédito (receita), negativo = débito (despesa)
- tipo deve ser "receita" ou "despesa"
- data no formato ISO YYYY-MM-DD
Retorne apenas o array JSON, nada mais.` }
              ]
            }]
          })
        });
        const data = await resp.json();
        const text = data.content?.find(b=>b.type==="text")?.text||"[]";
        const clean = text.replace(/```json|```/g,"").trim();
        const txs = JSON.parse(clean).map((t,i)=>({...t,id:i+1,conciliado:false,lancamentoId:null}));
        setConcTransacoes(txs);
        setConcStatus("done");
        setConcMsg(`${txs.length} transações extraídas do PDF via IA.`);
        return;
      }

      throw new Error("Formato não suportado. Use PDF, OFX ou CSV.");
    } catch(e) {
      setConcStatus("error");
      setConcMsg("Erro: " + (e.message||"falha ao processar arquivo."));
    }
  }

  function conciliarAuto() {
    setConcTransacoes(prev => prev.map(tx => {
      if(tx.conciliado) return tx;
      // tenta match por valor e data próxima (±3 dias)
      const txDate = new Date(tx.data+"T00:00:00");
      const match = lancs.find(l => {
        if(tx.tipo==="despesa") return false;
        const diff = Math.abs(new Date(l.data+"T00:00:00")-txDate)/(1000*60*60*24);
        return Math.abs(l.valor - Math.abs(tx.valor)) < 0.01 && diff <= 3 && l.conta === concContaSel;
      }) || desps.find(d => {
        if(tx.tipo==="receita") return false;
        const diff = Math.abs(new Date(d.data+"T00:00:00")-txDate)/(1000*60*60*24);
        return Math.abs(d.valor - Math.abs(tx.valor)) < 0.01 && diff <= 3 && d.conta === concContaSel;
      });
      return match ? {...tx, conciliado:true, lancamentoId:match.id} : tx;
    }));
  }

  // ── Email Outlook: buscar e-mails ─────────────────────────────────────────
  async function buscarEmails() {
    setEmailStatus("loading");
    setEmailMsg("Buscando e-mails no Outlook...");
    try {
      const resp = await fetch("https://api.anthropic.com/v1/messages", {
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body: JSON.stringify({
          model:"claude-sonnet-4-6",
          max_tokens:2000,
          mcp_servers:[{ type:"url", url:"https://microsoft365.mcp.claude.com/mcp", name:"m365" }],
          messages:[{ role:"user", content: emailBusca
            ? `Busque e-mails no Outlook sobre: "${emailBusca}". Retorne SOMENTE JSON: [{"id":"id","de":"email","assunto":"texto","data":"YYYY-MM-DD","preview":"primeiros 120 chars","lido":true}]. Máximo 15 resultados.`
            : `Liste os 15 e-mails mais recentes da caixa de entrada do Outlook. Retorne SOMENTE JSON: [{"id":"id","de":"email","assunto":"texto","data":"YYYY-MM-DD","preview":"primeiros 120 chars","lido":true}]. Apenas o array JSON.`
          }]
        })
      });
      const data = await resp.json();
      const txt = data.content?.filter(b=>b.type==="text").map(b=>b.text).join("") || "[]";
      const clean = txt.replace(/```json|```/g,"").trim();
      const parsed = JSON.parse(clean.startsWith("[") ? clean : "[]");
      setEmails(parsed);
      setEmailStatus("done");
      setEmailMsg(`${parsed.length} e-mail(s) carregado(s).`);
    } catch(e) {
      setEmailStatus("error");
      setEmailMsg("Erro ao acessar Outlook. Verifique se o conector Microsoft 365 está ativo.");
    }
  }

  async function enviarEmail() {
    if(!novoEmail.para||!novoEmail.assunto) return;
    setEmailStatus("loading");
    setEmailMsg("Enviando e-mail...");
    try {
      const resp = await fetch("https://api.anthropic.com/v1/messages", {
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body: JSON.stringify({
          model:"claude-sonnet-4-6",
          max_tokens:500,
          mcp_servers:[{ type:"url", url:"https://microsoft365.mcp.claude.com/mcp", name:"m365" }],
          messages:[{ role:"user", content:`Envie um e-mail via Outlook com: Para: ${novoEmail.para}, Assunto: ${novoEmail.assunto}, Corpo: ${novoEmail.corpo}. Confirme o envio.` }]
        })
      });
      const data = await resp.json();
      const txt = data.content?.find(b=>b.type==="text")?.text||"";
      setEmailStatus("done");
      setEmailMsg("E-mail enviado com sucesso!");
      setNovoEmail({para:"",assunto:"",corpo:""});
      setEmailTab("caixa");
    } catch(e) {
      setEmailStatus("error");
      setEmailMsg("Erro ao enviar. Verifique o conector Microsoft 365.");
    }
  }

  async function gerarRascunhoIA(contexto) {
    setAiRascunho("loading");
    try {
      const resp = await fetch("https://api.anthropic.com/v1/messages", {
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body: JSON.stringify({
          model:"claude-sonnet-4-6",
          max_tokens:600,
          messages:[{ role:"user", content:`Você é assistente jurídico. Escreva um e-mail profissional em português para: ${contexto}. Retorne SOMENTE o corpo do e-mail, sem saudações repetidas.` }]
        })
      });
      const data = await resp.json();
      const txt = data.content?.find(b=>b.type==="text")?.text||"";
      setNovoEmail(p=>({...p, corpo:txt}));
      setAiRascunho("done");
    } catch(e) {
      setAiRascunho("idle");
    }
  }

  // ── Upload financeiro (consolidado) ──────────────────────────────────────
  async function processarUploadFinanceiro(files) {
    const lista = Array.from(files);
    setUploadStatus("loading");
    setUploadMsg(`Processando ${lista.length} arquivo(s)...`);
    const resultados = [];
    for (const file of lista) {
      const isCSV  = /\.(csv)$/i.test(file.name);
      const isXLSX = /\.(xlsx|xls)$/i.test(file.name);
      const isPDF  = /\.pdf$/i.test(file.name);
      try {
        if (isCSV) {
          const text = await file.text();
          const lines = text.trim().split("\n").filter(l=>l.trim());
          const header = lines[0].split(/[;,]/).map(h=>h.trim().toLowerCase().replace(/"/g,""));
          const iC = k => header.findIndex(h=>h.includes(k));
          const dC=iC("data")!==-1?iC("data"):iC("date");
          const dscC=iC("descri")!==-1?iC("descri"):iC("hist")!==-1?iC("hist"):iC("memo");
          const vC=iC("valor")!==-1?iC("valor"):iC("value")!==-1?iC("value"):iC("amount");
          const tC=iC("tipo")!==-1?iC("tipo"):iC("type");
          const cntC=iC("conta")!==-1?iC("conta"):iC("bank");
          const novos = lines.slice(1).map((l,i)=>{
            const cols=l.split(/[;,]/).map(c=>c.replace(/"/g,"").trim());
            const raw=cols[vC]||"0";
            const valor=parseFloat(raw.replace(/\./g,"").replace(",",".").replace(/[^\d.-]/g,""))||0;
            const dtRaw=cols[dC]||"";
            const data=dtRaw.includes("/")?dtRaw.split("/").reverse().join("-"):dtRaw;
            const tipo=(cols[tC]||"").toLowerCase().includes("desp")?"despesa":"receita";
            const conta=cols[cntC]||"itau";
            const contaId=CONTAS.find(c=>conta.toLowerCase().includes(c.nome.toLowerCase()))?.id||"itau";
            return {id:Date.now()+i,data,descricao:cols[dscC]||`Lançamento ${i+1}`,valor:Math.abs(valor),tipo,categoria:"Honorários",conta:contaId,pago:true,clienteId:null,processoId:null};
          }).filter(t=>t.valor>0);
          resultados.push({nome:file.name,status:"ok",lancamentos:novos});
        } else if (isPDF || isXLSX) {
          setUploadMsg(`Enviando ${file.name} para IA...`);
          const b64 = await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result.split(",")[1]);r.onerror=rej;r.readAsDataURL(file);});
          const mediaType = isPDF ? "application/pdf" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
          const resp = await fetch("https://api.anthropic.com/v1/messages",{
            method:"POST",
            headers:{"Content-Type":"application/json"},
            body:JSON.stringify({
              model:"claude-sonnet-4-6",
              max_tokens:3000,
              messages:[{role:"user",content:[
                {type:"document",source:{type:"base64",media_type:isPDF?mediaType:"application/pdf",data:b64}},
                {type:"text",text:`Extraia todos os lançamentos financeiros deste arquivo. Retorne SOMENTE JSON válido sem markdown:\n[{"data":"YYYY-MM-DD","descricao":"texto","valor":0.00,"tipo":"receita ou despesa","categoria":"Honorários ou Despesas Operacionais ou Custas Processuais","conta":"itau ou bs2 ou c6 ou btg"}]\nRegras: valor sempre positivo, tipo="receita" para entradas, tipo="despesa" para saídas. Apenas o array JSON.`}
              ]}]
            })
          });
          const data = await resp.json();
          const txt = data.content?.find(b=>b.type==="text")?.text||"[]";
          const clean = txt.replace(/```json|```/g,"").trim();
          const novos = JSON.parse(clean.startsWith("[")?clean:"[]").map((t,i)=>({...t,id:Date.now()+i,pago:true,clienteId:null,processoId:null,valor:Math.abs(t.valor||0)}));
          resultados.push({nome:file.name,status:"ok",lancamentos:novos});
        } else {
          resultados.push({nome:file.name,status:"erro",lancamentos:[],motivo:"Formato não suportado"});
        }
      } catch(e) {
        resultados.push({nome:file.name,status:"erro",lancamentos:[],motivo:e.message||"Erro desconhecido"});
      }
    }
    // importar todos os lançamentos novos
    const todosLancs = resultados.flatMap(r=>r.lancamentos.filter(l=>l.tipo==="receita"));
    const todosDesps = resultados.flatMap(r=>r.lancamentos.filter(l=>l.tipo==="despesa")).map(l=>({...l,responsavel:"",tipo:"Fixa",categoria:l.categoria||"Despesas Operacionais"}));
    if(todosLancs.length) setLancs(p=>[...p,...todosLancs]);
    if(todosDesps.length) setDesps(p=>[...p,...todosDesps]);
    setUploadArquivos(p=>[...p,...resultados]);
    const ok=resultados.filter(r=>r.status==="ok").length;
    const total=resultados.flatMap(r=>r.lancamentos).length;
    setUploadStatus("done");
    setUploadMsg(`${ok}/${resultados.length} arquivo(s) processados — ${total} lançamentos importados.`);
  }

  // ── NF-e: processar upload XML ou PDF ────────────────────────────────────
  async function processarNFe(files, nfeAlvo) {
    setNfeStatus("loading");
    setNfeMsg("Lendo arquivo…");
    try {
      for (const file of Array.from(files)) {
        const isXML = /\.xml$/i.test(file.name);
        const isPDF = /\.pdf$/i.test(file.name);
        if (isXML) {
          const txt = await file.text();
          // extrai campos básicos do XML NF-e
          const get = tag => { const m = new RegExp(`<${tag}[^>]*>([^<]+)</${tag}>`).exec(txt); return m?m[1].trim():""; };
          const nNF    = get("nNF");
          const serie  = get("serie");
          const dhEmi  = get("dhEmi").slice(0,10);
          const vNF    = parseFloat(get("vNF"))||0;
          const vISS   = parseFloat(get("vISSQN"))||0;
          const chNFe  = get("chNFe");
          const xNome  = get("xNome"); // razão social destinatário
          const cliente = clientes.find(c=>xNome&&c.nome.toLowerCase().includes(xNome.slice(0,6).toLowerCase()));
          if (nfeAlvo) {
            // atualiza NF-e existente com o arquivo
            setNfes(p=>p.map(n=>n.id===nfeAlvo.id?{...n,arquivoXML:file.name,chaveAcesso:chNFe||n.chaveAcesso,status:"Emitida"}:n));
            setNfeMsg(`XML vinculado à NF-e ${nfeAlvo.numero}.`);
          } else {
            // cria nova NF-e
            const nova = { id:Date.now(), numero:nNF||"—", serie:serie||"1", clienteId:cliente?.id||null, dataEmissao:dhEmi, dataVencimento:"", valor:vNF, iss:vISS, descricao:`NF-e importada — ${file.name}`, chaveAcesso:chNFe, status:"Emitida", processos:[], arquivoPDF:null, arquivoXML:file.name, lancamentoId:null };
            setNfes(p=>[...p,nova]);
            setNfeMsg(`NF-e nº ${nNF} importada com sucesso.`);
          }
        } else if (isPDF) {
          // IA lê o DANFE
          setNfeMsg(`Lendo DANFE via IA — ${file.name}…`);
          const b64 = await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result.split(",")[1]);r.onerror=rej;r.readAsDataURL(file);});
          const resp = await fetch("https://api.anthropic.com/v1/messages",{
            method:"POST", headers:{"Content-Type":"application/json"},
            body:JSON.stringify({ model:"claude-sonnet-4-6", max_tokens:1000,
              messages:[{role:"user",content:[
                {type:"document",source:{type:"base64",media_type:"application/pdf",data:b64}},
                {type:"text",text:`Este é um DANFE (Documento Auxiliar da Nota Fiscal Eletrônica). Extraia os dados e retorne SOMENTE JSON sem markdown:\n{"numero":"","serie":"","chaveAcesso":"","dataEmissao":"YYYY-MM-DD","valorTotal":0,"valorISS":0,"destinatarioNome":"","descricaoServicos":""}\nSó o JSON, nada mais.`}
              ]}]
            })
          });
          const data = await resp.json();
          const txt2 = data.content?.find(b=>b.type==="text")?.text||"{}";
          const clean = txt2.replace(/```json|```/g,"").trim();
          const parsed = JSON.parse(clean.startsWith("{")?clean:"{}");
          const cliente2 = clientes.find(c=>parsed.destinatarioNome&&c.nome.toLowerCase().includes((parsed.destinatarioNome||"").slice(0,6).toLowerCase()));
          if (nfeAlvo) {
            setNfes(p=>p.map(n=>n.id===nfeAlvo.id?{...n,arquivoPDF:file.name,chaveAcesso:parsed.chaveAcesso||n.chaveAcesso,status:"Emitida"}:n));
            setNfeMsg(`PDF/DANFE vinculado à NF-e ${nfeAlvo.numero}.`);
          } else {
            const nova = { id:Date.now(), numero:parsed.numero||"—", serie:parsed.serie||"1", clienteId:cliente2?.id||null, dataEmissao:parsed.dataEmissao||"", dataVencimento:"", valor:parsed.valorTotal||0, iss:parsed.valorISS||0, descricao:parsed.descricaoServicos||`DANFE importado — ${file.name}`, chaveAcesso:parsed.chaveAcesso||"", status:"Emitida", processos:[], arquivoPDF:file.name, arquivoXML:null, lancamentoId:null };
            setNfes(p=>[...p,nova]);
            setNfeMsg(`DANFE importado — NF-e nº ${parsed.numero||"?"} criada.`);
          }
        }
      }
      setNfeStatus("done");
    } catch(e) {
      setNfeStatus("error");
      setNfeMsg("Erro ao processar arquivo: "+(e.message||"falha desconhecida."));
    }
  }

  // ── Styles ────────────────────────────────────────────────────────────────────
  const TABS=[
    {id:"dashboard",     label:"📊 Dashboard"},
    {id:"consolidado",   label:"📅 Consolidado"},
    {id:"faturamento",   label:"🧾 NF-e / Faturamento"},
    {id:"notas-debito",  label:"↩️ Notas de Débito"},
    {id:"fluxo",         label:"📈 Fluxo de Caixa"},
    {id:"conciliacao",   label:"🔁 Conciliação"},
    {id:"email",         label:"✉️ E-mail"},
    {id:"despesas",      label:"📋 Despesas"},
    {id:"dre",           label:"🧾 DRE"},
    {id:"receitas",      label:"💰 Receitas"},
    {id:"processos",     label:"⚖️ Processos"},
    {id:"clientes",      label:"👥 Clientes"},
  ];
  const card  = {background:"#fff",borderRadius:12,padding:18,boxShadow:"0 1px 4px rgba(0,0,0,0.08)",flex:1,minWidth:150};
  const blue  = {background:"#1d4ed8",color:"#fff",border:"none",borderRadius:8,padding:"8px 16px",cursor:"pointer",fontWeight:600,fontSize:13};
  const inp   = {width:"100%",padding:"8px 12px",border:"1px solid #d1d5db",borderRadius:8,fontSize:13,boxSizing:"border-box"};
  const TH    = {padding:"10px 12px",textAlign:"left",fontWeight:700,color:"#374151",fontSize:12,background:"#f8fafc",borderBottom:"2px solid #e2e8f0"};
  const TD    = (x={})=>({padding:"9px 12px",fontSize:12,...x});
  const DR    = (indent=0,bold=false,bg="#fff")=>({padding:"8px 14px",paddingLeft:14+indent*16,background:bg,fontWeight:bold?700:400,fontSize:13,borderBottom:"1px solid #f1f5f9"});
  const mesesOpts = Array.from({length:6},(_,i)=>`2024-${String(i+1).padStart(2,"0")}`);

  // ── Current fluxo view data ───────────────────────────────────────────────────
  const isConsol = fluxoVista==="consolidado";
  const contaAtiva = isConsol?null:CONTAS.find(c=>c.id===fluxoVista);

  return (
    <div style={{fontFamily:"'Inter',system-ui,sans-serif",background:"#f8fafc",minHeight:"100vh"}}>

      {/* Header */}
      <div style={{background:"#0f172a",color:"#fff",padding:"0 14px",display:"flex",alignItems:"center",gap:10,height:50,overflowX:"auto"}}>
        <span style={{fontWeight:800,fontSize:16,whiteSpace:"nowrap"}}>⚖️ LexERP</span>
        <div style={{marginLeft:"auto",display:"flex",gap:2}}>
          {TABS.map(t=><button key={t.id} onClick={()=>setTab(t.id)} style={{background:tab===t.id?"#1d4ed8":"transparent",color:tab===t.id?"#fff":"#94a3b8",border:"none",borderRadius:6,padding:"5px 9px",cursor:"pointer",fontSize:11,fontWeight:500,whiteSpace:"nowrap"}}>{t.label}</button>)}
        </div>
      </div>

      <div style={{padding:18,maxWidth:1140,margin:"0 auto"}}>

        {/* ═══ DASHBOARD ═══ */}
        {tab==="dashboard"&&(
          <div>
            <h2 style={{fontWeight:700,fontSize:19,marginBottom:16,color:"#0f172a"}}>Painel Financeiro</h2>

            {/* Receitas / Despesas / Saldo */}
            <div style={{display:"flex",gap:12,marginBottom:14,flexWrap:"wrap"}}>
              {[{l:"Receitas Recebidas",v:totalRec,bg:"#d1fae5",tc:"#065f46",i:"↑"},{l:"Total Despesas",v:totalDesp,bg:"#fee2e2",tc:"#991b1b",i:"↓"},{l:"Saldo Líquido",v:saldo,bg:saldo>=0?"#dbeafe":"#fee2e2",tc:saldo>=0?"#1e40af":"#991b1b",i:"="},{l:"A Receber",v:totalPend,bg:"#fef9c3",tc:"#854d0e",i:"⏳"}].map(c=>(
                <div key={c.l} style={{...card,background:c.bg}}>
                  <div style={{fontSize:11,fontWeight:600,color:c.tc,marginBottom:4}}>{c.i} {c.l}</div>
                  <div style={{fontSize:21,fontWeight:800,color:c.tc}}>{fmt(c.v)}</div>
                </div>
              ))}
            </div>

            {/* Saldo por conta */}
            <div style={{marginBottom:6}}>
              <div style={{fontSize:11,fontWeight:700,color:"#64748b",marginBottom:8,textTransform:"uppercase",letterSpacing:0.5}}>Saldo por Conta Bancária</div>
              <div style={{display:"flex",gap:12,marginBottom:18,flexWrap:"wrap"}}>
                {CONTAS.map(c=>{
                  const s=saldoContas[c.id]||{rec:0,desp:0};
                  const sal=s.rec-s.desp;
                  return (
                    <div key={c.id} style={{...card,borderTop:`3px solid ${c.cor}`,minWidth:165}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
                        <span style={{fontWeight:700,fontSize:13,color:c.cor}}>{c.logo} {c.nome}</span>
                        <span style={{fontSize:11,background:c.bg,color:c.cor,padding:"2px 7px",borderRadius:10,fontWeight:600}}>{sal>=0?"✓":"⚠"}</span>
                      </div>
                      <div style={{fontSize:20,fontWeight:800,color:sal>=0?"#1d4ed8":"#dc2626",marginBottom:6}}>{fmt(sal)}</div>
                      <div style={{fontSize:11,color:"#64748b",display:"flex",justifyContent:"space-between"}}>
                        <span style={{color:"#16a34a"}}>↑ {fmt(s.rec)}</span>
                        <span style={{color:"#dc2626"}}>↓ {fmt(s.desp)}</span>
                      </div>
                      <MiniBar value={s.rec} max={totalRec} color={c.cor}/>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Composição despesas */}
            <div style={{fontSize:11,fontWeight:700,color:"#64748b",marginBottom:8,textTransform:"uppercase",letterSpacing:0.5}}>Composição das Despesas</div>
            <div style={{display:"flex",gap:12,marginBottom:18,flexWrap:"wrap"}}>
              {[{l:"Fixas",v:totalFixas,t:"Fixa"},{l:"Variáveis",v:totalVar,t:"Variável"},{l:"Retiradas",v:totalRet,t:"Retirada de Advogado"},{l:"Salários CLT",v:totalCLT,t:"Salário CLT"}].map(c=>{
                const {bg,tc}=TIPO_COLOR[c.t];
                return (
                  <div key={c.l} style={{...card,minWidth:160}}>
                    <div style={{fontSize:11,fontWeight:600,color:tc,marginBottom:4}}>{c.l}</div>
                    <div style={{fontSize:19,fontWeight:800,color:"#0f172a",marginBottom:6}}>{fmt(c.v)}</div>
                    <MiniBar value={c.v} max={totalDesp} color={tc}/>
                    <div style={{fontSize:11,color:"#64748b",marginTop:4}}>{totalDesp>0?fmtPct(c.v/totalDesp):"—"}</div>
                  </div>
                );
              })}
            </div>

            {/* Últimas receitas */}
            <div style={{...card}}>
              <h3 style={{fontSize:14,fontWeight:700,marginBottom:12}}>Últimas Receitas</h3>
              {[...lancs].reverse().slice(0,5).map(l=>{
                const c=contaInfo(l.conta);
                return (
                  <div key={l.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"7px 0",borderBottom:"1px solid #f1f5f9"}}>
                    <div>
                      <div style={{fontWeight:600,fontSize:12}}>{l.descricao}</div>
                      <div style={{fontSize:11,color:"#64748b",display:"flex",gap:6,alignItems:"center",marginTop:2}}>
                        {fmtDate(l.data)} · <span style={{background:c.bg,color:c.cor,padding:"1px 6px",borderRadius:8,fontSize:10,fontWeight:700}}>{c.logo} {c.nome}</span>
                      </div>
                    </div>
                    <div style={{textAlign:"right"}}>
                      <div style={{fontWeight:700,fontSize:12,color:"#16a34a"}}>+{fmt(l.valor)}</div>
                      <Badge label={l.pago?"Recebido":"Pendente"} color={l.pago?"green":"yellow"}/>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ═══ FLUXO DE CAIXA ═══ */}
        {tab==="fluxo"&&(
          <div>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16,flexWrap:"wrap",gap:10}}>
              <div>
                <h2 style={{fontWeight:700,fontSize:19,color:"#0f172a",margin:0}}>Fluxo de Caixa por Conta</h2>
                <p style={{fontSize:12,color:"#64748b",margin:"3px 0 0"}}>BS2 · C6 · Itaú · BTG — realizados e projeções futuras editáveis</p>
              </div>
            </div>

            {/* Seletor de visão */}
            <div style={{display:"flex",gap:8,marginBottom:18,flexWrap:"wrap"}}>
              <button onClick={()=>setFluxoVista("consolidado")} style={{background:isConsol?"#0f172a":"#fff",color:isConsol?"#fff":"#374151",border:"1px solid #e2e8f0",borderRadius:8,padding:"6px 14px",cursor:"pointer",fontWeight:600,fontSize:12}}>🔀 Consolidado</button>
              {CONTAS.map(c=>(
                <button key={c.id} onClick={()=>setFluxoVista(c.id)} style={{background:fluxoVista===c.id?c.cor:"#fff",color:fluxoVista===c.id?"#fff":c.cor,border:`1.5px solid ${c.cor}`,borderRadius:8,padding:"6px 14px",cursor:"pointer",fontWeight:700,fontSize:12}}>
                  {c.logo} {c.nome}
                </button>
              ))}
            </div>

            {/* Consolidado */}
            {isConsol&&(
              <>
                <div style={{overflowX:"auto"}}>
                  <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
                    <thead>
                      <tr>
                        <th style={{...TH,minWidth:80}}>Mês</th>
                        {CONTAS.map(c=><th key={c.id} colSpan={2} style={{...TH,textAlign:"center",color:c.cor,minWidth:160}}>{c.logo} {c.nome}</th>)}
                        <th style={{...TH,textAlign:"right",background:"#0f172a",color:"#fff",minWidth:100}}>Líq. Total</th>
                        <th style={{...TH,textAlign:"right",background:"#0f172a",color:"#fff",minWidth:110}}>Saldo Acum.</th>
                      </tr>
                      <tr>
                        <th style={{...TH,fontSize:10}}></th>
                        {CONTAS.map(c=>[
                          <th key={c.id+"e"} style={{...TH,textAlign:"right",fontSize:10,color:"#16a34a"}}>Entradas</th>,
                          <th key={c.id+"s"} style={{...TH,textAlign:"right",fontSize:10,color:"#dc2626"}}>Saídas</th>,
                        ])}
                        <th style={{...TH,background:"#0f172a"}}></th>
                        <th style={{...TH,background:"#0f172a"}}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {fluxoLinhas.map((l,i)=>(
                        <tr key={i} style={{background:l.isFuturo?"#faf5ff":i%2===0?"#fff":"#f8fafc",borderBottom:"1px solid #f1f5f9"}}>
                          <td style={TD({fontWeight:600,whiteSpace:"nowrap"})}>
                            {l.label}
                            {l.isFuturo&&<div style={{fontSize:10,color:"#5b21b6",fontWeight:600}}>projetado</div>}
                          </td>
                          {CONTAS.map(c=>{
                            const cv=l.porConta[c.id];
                            return [
                              <td key={c.id+"r"} style={TD({textAlign:"right",color:"#16a34a",fontWeight:500})}>{cv.rec>0?fmt(cv.rec):"—"}</td>,
                              <td key={c.id+"d"} style={TD({textAlign:"right",color:"#dc2626"})}>{cv.desp>0?fmt(cv.desp):"—"}</td>,
                            ];
                          })}
                          <td style={TD({textAlign:"right",fontWeight:700,color:l.totLiq>=0?"#16a34a":"#dc2626",background:"#f8fafc"})}>{fmt(l.totLiq)}</td>
                          <td style={TD({textAlign:"right",fontWeight:800,color:l.saldoConsol>=0?"#1d4ed8":"#dc2626",background:"#f8fafc"})}>{fmt(l.saldoConsol)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {/* KPI cards totais */}
                <div style={{display:"flex",gap:12,marginTop:18,flexWrap:"wrap"}}>
                  {CONTAS.map(c=>{
                    const ultimo=fluxoLinhas[fluxoLinhas.length-1]?.porConta[c.id];
                    const totalE=fluxoLinhas.reduce((s,l)=>s+l.porConta[c.id].rec,0);
                    const totalS=fluxoLinhas.reduce((s,l)=>s+l.porConta[c.id].desp,0);
                    return (
                      <div key={c.id} style={{...card,borderTop:`3px solid ${c.cor}`,minWidth:165}}>
                        <div style={{fontWeight:700,color:c.cor,fontSize:13,marginBottom:6}}>{c.logo} {c.nome}</div>
                        <div style={{fontSize:18,fontWeight:800,color:ultimo?.saldo>=0?"#1d4ed8":"#dc2626"}}>{fmt(ultimo?.saldo||0)}</div>
                        <div style={{fontSize:11,color:"#64748b",marginTop:4}}>saldo final projetado</div>
                        <div style={{fontSize:11,marginTop:4,display:"flex",gap:8}}>
                          <span style={{color:"#16a34a"}}>↑{fmt(totalE)}</span>
                          <span style={{color:"#dc2626"}}>↓{fmt(totalS)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* Visão por conta individual */}
            {!isConsol&&contaAtiva&&(
              <>
                <div style={{background:contaAtiva.bg,borderRadius:12,padding:"14px 18px",marginBottom:16,display:"flex",gap:24,flexWrap:"wrap",alignItems:"center"}}>
                  <span style={{fontWeight:800,fontSize:18,color:contaAtiva.cor}}>{contaAtiva.logo} {contaAtiva.nome}</span>
                  {(()=>{
                    const ultimo=fluxoLinhas[fluxoLinhas.length-1]?.porConta[contaAtiva.id];
                    const totalE=fluxoLinhas.reduce((s,l)=>s+l.porConta[contaAtiva.id].rec,0);
                    const totalS=fluxoLinhas.reduce((s,l)=>s+l.porConta[contaAtiva.id].desp,0);
                    return <>
                      <div><div style={{fontSize:10,color:"#64748b"}}>Saldo Final</div><div style={{fontWeight:700,fontSize:16,color:contaAtiva.cor}}>{fmt(ultimo?.saldo||0)}</div></div>
                      <div><div style={{fontSize:10,color:"#64748b"}}>Total Entradas</div><div style={{fontWeight:700,color:"#16a34a"}}>{fmt(totalE)}</div></div>
                      <div><div style={{fontSize:10,color:"#64748b"}}>Total Saídas</div><div style={{fontWeight:700,color:"#dc2626"}}>{fmt(totalS)}</div></div>
                    </>;
                  })()}
                </div>
                <div style={{overflowX:"auto"}}>
                  <table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}>
                    <thead><tr>{["Mês","Tipo","Entradas","Saídas","Líquido","Saldo Acum.",""].map(h=><th key={h} style={TH}>{h}</th>)}</tr></thead>
                    <tbody>
                      {fluxoLinhas.map((l,i)=>{
                        const cv=l.porConta[contaAtiva.id];
                        return (
                          <tr key={i} style={{background:l.isFuturo?"#faf5ff":"#fff",borderBottom:"1px solid #f1f5f9"}}>
                            <td style={TD({fontWeight:600})}>{l.label}</td>
                            <td style={TD()}>{l.isFuturo?<Badge label="Projetado" color="purple"/>:<Badge label="Realizado" color="blue"/>}</td>
                            <td style={TD({color:"#16a34a",fontWeight:600})}>
                              {fmt(cv.rec)}
                              {cv.pendRec>0&&!l.isFuturo&&<div style={{fontSize:11,color:"#854d0e"}}>+{fmt(cv.pendRec)} pend.</div>}
                            </td>
                            <td style={TD({color:"#dc2626"})}>{fmt(cv.desp)}</td>
                            <td style={TD({fontWeight:700,color:cv.liq>=0?"#16a34a":"#dc2626"})}>{fmt(cv.liq)}</td>
                            <td style={TD({fontWeight:700,color:cv.saldo>=0?"#1d4ed8":"#dc2626"})}>{fmt(cv.saldo)}</td>
                            <td style={TD()}>
                              {l.isFuturo&&(
                                <button onClick={()=>setEditProj({proj:l.proj,contaId:contaAtiva.id})} style={{background:contaAtiva.bg,color:contaAtiva.cor,border:"none",borderRadius:6,padding:"3px 10px",cursor:"pointer",fontSize:12,fontWeight:600}}>✏️ Editar</button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {/* ═══ NF-e / FATURAMENTO ═══ */}
        {tab==="faturamento"&&(()=>{
          const nfeFilt = nfes.filter(n=>{
            if(nfeFiltro.clienteId&&n.clienteId!==parseInt(nfeFiltro.clienteId))return false;
            if(nfeFiltro.status&&n.status!==nfeFiltro.status)return false;
            if(nfeFiltro.busca){const b=nfeFiltro.busca.toLowerCase(); if(!n.numero.includes(b)&&!n.descricao.toLowerCase().includes(b)&&!nomeCliente(n.clienteId).toLowerCase().includes(b))return false;}
            return true;
          });
          const totalEmitido  = nfes.filter(n=>n.status==="Emitida").reduce((s,n)=>s+n.valor,0);
          const totalPendente = nfes.filter(n=>n.status==="Pendente").reduce((s,n)=>s+n.valor,0);
          const totalISS      = nfes.filter(n=>n.status==="Emitida").reduce((s,n)=>s+n.iss,0);
          const statusNFeCor  = {Emitida:"green",Cancelada:"red",Pendente:"yellow",Rejeitada:"red"};
          return (
            <div>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16,flexWrap:"wrap",gap:10}}>
                <div>
                  <h2 style={{fontWeight:700,fontSize:19,color:"#0f172a",margin:0}}>NF-e / Faturamento</h2>
                  <p style={{fontSize:12,color:"#64748b",margin:"3px 0 0"}}>Upload de XML e DANFE — IA extrai os dados automaticamente</p>
                </div>
                <button style={blue} onClick={()=>{setModal("nfe");setForm({status:"Pendente",serie:"1",processos:[]});}}>+ Nova NF-e</button>
              </div>

              {/* KPIs */}
              <div style={{display:"flex",gap:12,marginBottom:16,flexWrap:"wrap"}}>
                {[{l:"Total Emitido",v:totalEmitido,bg:"#d1fae5",tc:"#065f46"},{l:"ISS Retido",v:totalISS,bg:"#fef9c3",tc:"#854d0e"},{l:"Pendente Emissão",v:totalPendente,bg:"#fee2e2",tc:"#991b1b"},{l:"NF-es Emitidas",v:nfes.filter(n=>n.status==="Emitida").length,bg:"#dbeafe",tc:"#1e40af",raw:true}].map(k=>(
                  <div key={k.l} style={{...card,background:k.bg,minWidth:140}}>
                    <div style={{fontSize:11,color:k.tc,fontWeight:600,marginBottom:4}}>{k.l}</div>
                    <div style={{fontSize:20,fontWeight:800,color:k.tc}}>{k.raw?k.v:fmt(k.v)}</div>
                  </div>
                ))}
              </div>

              {/* Zona de upload */}
              <div style={{background:"#fff",borderRadius:12,padding:18,boxShadow:"0 1px 4px rgba(0,0,0,0.08)",marginBottom:16}}>
                <div style={{fontSize:12,fontWeight:700,color:"#374151",marginBottom:8}}>📂 Importar NF-e — arraste XML ou PDF (DANFE)</div>
                <label style={{display:"flex",alignItems:"center",gap:14,border:"2px dashed #d1d5db",borderRadius:10,padding:"14px 18px",cursor:"pointer",background:"#f8fafc"}}
                  onDragOver={e=>{e.preventDefault();e.currentTarget.style.borderColor="#1d4ed8";e.currentTarget.style.background="#eff6ff";}}
                  onDragLeave={e=>{e.currentTarget.style.borderColor="#d1d5db";e.currentTarget.style.background="#f8fafc";}}
                  onDrop={e=>{e.preventDefault();e.currentTarget.style.borderColor="#d1d5db";e.currentTarget.style.background="#f8fafc";processarNFe(e.dataTransfer.files,null);}}>
                  <div style={{fontSize:28}}>🧾</div>
                  <div>
                    <div style={{fontWeight:700,fontSize:13,color:"#374151"}}>XML da NF-e ou PDF do DANFE</div>
                    <div style={{fontSize:11,color:"#64748b",marginTop:2}}>XML: extração direta dos campos · PDF: IA lê o DANFE e cria o registro automaticamente</div>
                    <div style={{fontSize:11,color:"#94a3b8",marginTop:1}}>Para vincular a uma NF-e existente, clique em "📎 Arquivo" na linha correspondente</div>
                  </div>
                  <input type="file" accept=".xml,.pdf" multiple style={{display:"none"}} onChange={e=>processarNFe(e.target.files,null)}/>
                </label>
                {nfeStatus!=="idle"&&(
                  <div style={{marginTop:10,padding:"8px 12px",borderRadius:8,fontSize:12,fontWeight:500,
                    background:nfeStatus==="loading"?"#eff6ff":nfeStatus==="done"?"#f0fdf4":"#fee2e2",
                    color:nfeStatus==="loading"?"#1d4ed8":nfeStatus==="done"?"#16a34a":"#dc2626"}}>
                    {nfeStatus==="loading"?"⏳":nfeStatus==="done"?"✅":"❌"} {nfeMsg}
                  </div>
                )}
              </div>

              {/* Filtros */}
              <div style={{display:"flex",gap:8,marginBottom:12,flexWrap:"wrap"}}>
                <input style={{...inp,flex:2,minWidth:160}} placeholder="🔍 Buscar por número, cliente ou descrição..." value={nfeFiltro.busca} onChange={e=>setNfeFiltro(p=>({...p,busca:e.target.value}))}/>
                <select style={{...inp,width:190}} value={nfeFiltro.clienteId} onChange={e=>setNfeFiltro(p=>({...p,clienteId:e.target.value}))}>
                  <option value="">Todos os clientes</option>
                  {clientes.map(c=><option key={c.id} value={c.id}>{c.nome}</option>)}
                </select>
                <select style={{...inp,width:150}} value={nfeFiltro.status} onChange={e=>setNfeFiltro(p=>({...p,status:e.target.value}))}>
                  <option value="">Todos os status</option>
                  {STATUS_NFE.map(s=><option key={s}>{s}</option>)}
                </select>
              </div>

              {/* Tabela NF-es */}
              <div style={{background:"#fff",borderRadius:12,boxShadow:"0 1px 4px rgba(0,0,0,0.08)",overflowX:"auto"}}>
                <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
                  <thead><tr>{["Nº NF-e","Série","Emissão","Vencimento","Cliente","Valor","ISS","Processos","Status","Arquivos","Ações"].map(h=><th key={h} style={TH}>{h}</th>)}</tr></thead>
                  <tbody>
                    {nfeFilt.map(n=>{
                      const temXML=!!n.arquivoXML, temPDF=!!n.arquivoPDF;
                      return (
                        <tr key={n.id} style={{borderBottom:"1px solid #f1f5f9",background:nfeSel?.id===n.id?"#eff6ff":"#fff",cursor:"pointer"}} onClick={()=>setNfeSel(nfeSel?.id===n.id?null:n)}>
                          <td style={TD({fontWeight:700,color:"#1d4ed8"})}>{n.numero}</td>
                          <td style={TD({color:"#64748b"})}>{n.serie}</td>
                          <td style={TD({color:"#64748b"})}>{n.dataEmissao?fmtDate(n.dataEmissao):"—"}</td>
                          <td style={TD({color:n.dataVencimento&&new Date(n.dataVencimento)<new Date()?"#dc2626":"#64748b"})}>{n.dataVencimento?fmtDate(n.dataVencimento):"—"}</td>
                          <td style={TD({fontWeight:500})}>{nomeCliente(n.clienteId)}</td>
                          <td style={TD({fontWeight:700,color:"#16a34a"})}>{fmt(n.valor)}</td>
                          <td style={TD({color:"#854d0e"})}>{fmt(n.iss)}</td>
                          <td style={TD({fontSize:11,color:"#64748b"})}>{n.processos?.length>0?n.processos.map(pid=>processos.find(p=>p.id===pid)?.numero?.slice(0,14)+"…").join(", "):"—"}</td>
                          <td style={TD()}><Badge label={n.status} color={statusNFeCor[n.status]||"gray"}/></td>
                          <td style={TD()}>
                            <div style={{display:"flex",gap:4}}>
                              <span style={{background:temXML?"#d1fae5":"#f1f5f9",color:temXML?"#065f46":"#94a3b8",padding:"2px 7px",borderRadius:6,fontSize:10,fontWeight:600}}>XML{temXML?"✓":"?"}</span>
                              <span style={{background:temPDF?"#dbeafe":"#f1f5f9",color:temPDF?"#1e40af":"#94a3b8",padding:"2px 7px",borderRadius:6,fontSize:10,fontWeight:600}}>PDF{temPDF?"✓":"?"}</span>
                            </div>
                          </td>
                          <td style={TD()}>
                            <div style={{display:"flex",gap:4}}>
                              <button onClick={ev=>{ev.stopPropagation();setModal("nfe");setForm({...n,processos:n.processos||[]});}} style={{background:"#f1f5f9",border:"none",borderRadius:5,padding:"3px 7px",cursor:"pointer",fontSize:11}}>✏️</button>
                              <label style={{background:"#eff6ff",color:"#1d4ed8",border:"none",borderRadius:5,padding:"3px 7px",cursor:"pointer",fontSize:11,fontWeight:600}} onClick={ev=>ev.stopPropagation()}>
                                📎
                                <input type="file" accept=".xml,.pdf" style={{display:"none"}} onChange={e=>processarNFe(e.target.files,n)}/>
                              </label>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {nfeFilt.length===0&&<div style={{padding:28,textAlign:"center",color:"#94a3b8"}}>Nenhuma NF-e encontrada.</div>}
                {nfeFilt.length>0&&(
                  <div style={{display:"flex",gap:20,padding:"9px 12px",borderTop:"2px solid #e2e8f0",fontSize:12,fontWeight:600,background:"#f8fafc"}}>
                    <span>{nfeFilt.length} notas</span>
                    <span style={{color:"#16a34a"}}>Total: {fmt(nfeFilt.reduce((s,n)=>s+n.valor,0))}</span>
                    <span style={{color:"#854d0e"}}>ISS: {fmt(nfeFilt.reduce((s,n)=>s+n.iss,0))}</span>
                  </div>
                )}
              </div>

              {/* Painel de detalhe */}
              {nfeSel&&(
                <div style={{marginTop:14,background:"#fff",borderRadius:12,padding:20,boxShadow:"0 1px 4px rgba(0,0,0,0.08)"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
                    <h3 style={{fontWeight:700,fontSize:15,margin:0}}>NF-e {nfeSel.numero} — {nomeCliente(nfeSel.clienteId)}</h3>
                    <button onClick={()=>setNfeSel(null)} style={{background:"none",border:"none",cursor:"pointer",color:"#64748b",fontSize:16}}>✕</button>
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(190px,1fr))",gap:10,marginBottom:14}}>
                    {[["Número",nfeSel.numero],["Série",nfeSel.serie],["Emissão",nfeSel.dataEmissao?fmtDate(nfeSel.dataEmissao):"—"],["Vencimento",nfeSel.dataVencimento?fmtDate(nfeSel.dataVencimento):"—"],["Valor Total",fmt(nfeSel.valor)],["ISS (5%)",fmt(nfeSel.iss)],["Valor Líquido",fmt(nfeSel.valor-nfeSel.iss)],["Status",nfeSel.status]].map(([l,v])=>(
                      <div key={l} style={{background:"#f8fafc",borderRadius:8,padding:"8px 12px"}}>
                        <div style={{fontSize:10,color:"#64748b",fontWeight:600,marginBottom:2}}>{l}</div>
                        <div style={{fontSize:12,fontWeight:600}}>{v}</div>
                      </div>
                    ))}
                  </div>
                  {nfeSel.chaveAcesso&&<div style={{background:"#f8fafc",borderRadius:8,padding:"8px 12px",fontSize:11,color:"#374151",fontFamily:"monospace",wordBreak:"break-all",marginBottom:10}}><span style={{fontWeight:600,color:"#64748b"}}>Chave: </span>{nfeSel.chaveAcesso}</div>}
                  <div style={{fontSize:12,color:"#374151"}}><span style={{fontWeight:600}}>Descrição: </span>{nfeSel.descricao}</div>
                  {nfeSel.processos?.length>0&&(
                    <div style={{marginTop:10}}>
                      <div style={{fontSize:11,fontWeight:700,color:"#374151",marginBottom:6}}>Processos vinculados</div>
                      {nfeSel.processos.map(pid=>{const p=processos.find(x=>x.id===pid);return p?<div key={pid} style={{fontSize:11,color:"#64748b",padding:"3px 0"}}>{p.numero} — {p.descricao}</div>:null;})}
                    </div>
                  )}
                  {/* botão vincular nota de débito */}
                  <div style={{marginTop:12}}>
                    <button onClick={()=>{setModal("nd");setForm({clienteId:nfeSel.clienteId,status:"Emitida",nfeOrigId:nfeSel.id,dataEmissao:new Date().toISOString().slice(0,10)});}} style={{background:"#fef9c3",color:"#854d0e",border:"1px solid #fde68a",borderRadius:7,padding:"6px 14px",cursor:"pointer",fontSize:12,fontWeight:600}}>↩️ Emitir Nota de Débito para esta NF-e</button>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* ═══ NOTAS DE DÉBITO ═══ */}
        {tab==="notas-debito"&&(()=>{
          const ndFilt = nds.filter(n=>{
            if(ndFiltro.clienteId&&n.clienteId!==parseInt(ndFiltro.clienteId))return false;
            if(ndFiltro.processoId&&n.processoId!==parseInt(ndFiltro.processoId))return false;
            if(ndFiltro.status&&n.status!==ndFiltro.status)return false;
            return true;
          });
          const statusNDCor = {Emitida:"blue",Aplicada:"green",Cancelada:"red",Pendente:"yellow"};
          const totalEmitido=nds.filter(n=>n.status==="Emitida"||n.status==="Aplicada").reduce((s,n)=>s+n.valor,0);
          return (
            <div>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16,flexWrap:"wrap",gap:10}}>
                <div>
                  <h2 style={{fontWeight:700,fontSize:19,color:"#0f172a",margin:0}}>Notas de Débito</h2>
                  <p style={{fontSize:12,color:"#64748b",margin:"3px 0 0"}}>Estornos e reversões de lançamentos — vinculadas a cliente e processo</p>
                </div>
                <button style={blue} onClick={()=>{setModal("nd");setForm({status:"Emitida",dataEmissao:new Date().toISOString().slice(0,10)});}}>+ Nova Nota de Débito</button>
              </div>

              {/* KPIs */}
              <div style={{display:"flex",gap:12,marginBottom:16,flexWrap:"wrap"}}>
                {[{l:"Total Estornado",v:totalEmitido,bg:"#fef9c3",tc:"#854d0e"},{l:"Notas Emitidas",v:nds.filter(n=>n.status==="Emitida").length,bg:"#dbeafe",tc:"#1e40af",raw:true},{l:"Notas Aplicadas",v:nds.filter(n=>n.status==="Aplicada").length,bg:"#d1fae5",tc:"#065f46",raw:true},{l:"Pendentes",v:nds.filter(n=>n.status==="Pendente").length,bg:"#fee2e2",tc:"#991b1b",raw:true}].map(k=>(
                  <div key={k.l} style={{...card,background:k.bg,minWidth:140}}>
                    <div style={{fontSize:11,color:k.tc,fontWeight:600,marginBottom:4}}>{k.l}</div>
                    <div style={{fontSize:20,fontWeight:800,color:k.tc}}>{k.raw?k.v:fmt(k.v)}</div>
                  </div>
                ))}
              </div>

              {/* Filtros */}
              <div style={{display:"flex",gap:8,marginBottom:12,flexWrap:"wrap"}}>
                <select style={{...inp,width:200}} value={ndFiltro.clienteId} onChange={e=>setNdFiltro(p=>({...p,clienteId:e.target.value}))}>
                  <option value="">Todos os clientes</option>
                  {clientes.map(c=><option key={c.id} value={c.id}>{c.nome}</option>)}
                </select>
                <select style={{...inp,width:200}} value={ndFiltro.processoId} onChange={e=>setNdFiltro(p=>({...p,processoId:e.target.value}))}>
                  <option value="">Todos os processos</option>
                  {processos.map(p=><option key={p.id} value={p.id}>{p.numero.slice(0,24)}…</option>)}
                </select>
                <select style={{...inp,width:150}} value={ndFiltro.status} onChange={e=>setNdFiltro(p=>({...p,status:e.target.value}))}>
                  <option value="">Todos os status</option>
                  {STATUS_ND.map(s=><option key={s}>{s}</option>)}
                </select>
              </div>

              {/* Tabela */}
              <div style={{background:"#fff",borderRadius:12,boxShadow:"0 1px 4px rgba(0,0,0,0.08)",overflowX:"auto"}}>
                <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
                  <thead><tr>{["Nº","Emissão","Cliente","Processo","Motivo","Descrição","Valor","Status","Obs.","Ações"].map(h=><th key={h} style={TH}>{h}</th>)}</tr></thead>
                  <tbody>
                    {ndFilt.map(n=>{
                      const proc=processos.find(p=>p.id===n.processoId);
                      return (
                        <tr key={n.id} style={{borderBottom:"1px solid #f1f5f9",background:ndSel?.id===n.id?"#fffbeb":"#fff",cursor:"pointer"}} onClick={()=>setNdSel(ndSel?.id===n.id?null:n)}>
                          <td style={TD({fontWeight:700,color:"#854d0e"})}>{n.numero}</td>
                          <td style={TD({color:"#64748b"})}>{n.dataEmissao?fmtDate(n.dataEmissao):"—"}</td>
                          <td style={TD({fontWeight:500})}>{nomeCliente(n.clienteId)}</td>
                          <td style={TD({fontSize:11,color:"#64748b"})}>{proc?proc.numero.slice(0,18)+"…":"—"}</td>
                          <td style={TD()}><Badge label={n.motivo} color="yellow"/></td>
                          <td style={TD({maxWidth:200})}>{n.descricao}</td>
                          <td style={TD({fontWeight:700,color:"#854d0e"})}>{fmt(n.valor)}</td>
                          <td style={TD()}><Badge label={n.status} color={statusNDCor[n.status]||"gray"}/></td>
                          <td style={TD({fontSize:11,color:"#64748b",maxWidth:160})}>{n.observacoes||"—"}</td>
                          <td style={TD()}>
                            <div style={{display:"flex",gap:4}}>
                              <button onClick={ev=>{ev.stopPropagation();setModal("nd");setForm({...n});}} style={{background:"#f1f5f9",border:"none",borderRadius:5,padding:"3px 7px",cursor:"pointer",fontSize:11}}>✏️</button>
                              {n.status==="Emitida"&&(
                                <button onClick={ev=>{ev.stopPropagation();
                                  // Aplicar: cria lançamento de estorno negativo
                                  const estorno={id:Date.now(),data:n.dataEmissao,processoId:n.processoId,clienteId:n.clienteId,categoria:"Honorários",descricao:`Estorno ND ${n.numero} — ${n.descricao}`,valor:n.valor,pago:true,conta:"itau",tipo:"estorno"};
                                  setLancs(p=>[...p,{...estorno,tipo:"receita",valor:-Math.abs(n.valor),descricao:`↩ ${estorno.descricao}`}]);
                                  setNds(p=>p.map(x=>x.id===n.id?{...x,status:"Aplicada",lancamentoOrigId:estorno.id}:x));
                                }} style={{background:"#fef9c3",color:"#854d0e",border:"none",borderRadius:5,padding:"3px 8px",cursor:"pointer",fontSize:11,fontWeight:600}}>✓ Aplicar</button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {ndFilt.length===0&&<div style={{padding:28,textAlign:"center",color:"#94a3b8"}}>Nenhuma nota de débito encontrada.</div>}
                {ndFilt.length>0&&(
                  <div style={{display:"flex",gap:20,padding:"9px 12px",borderTop:"2px solid #e2e8f0",fontSize:12,fontWeight:600,background:"#f8fafc"}}>
                    <span>{ndFilt.length} notas</span>
                    <span style={{color:"#854d0e"}}>Total estornado: {fmt(ndFilt.reduce((s,n)=>s+n.valor,0))}</span>
                  </div>
                )}
              </div>

              {/* Detalhe */}
              {ndSel&&(
                <div style={{marginTop:14,background:"#fff",borderRadius:12,padding:20,boxShadow:"0 1px 4px rgba(0,0,0,0.08)"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
                    <h3 style={{fontWeight:700,fontSize:15,margin:0}}>{ndSel.numero} — {nomeCliente(ndSel.clienteId)}</h3>
                    <button onClick={()=>setNdSel(null)} style={{background:"none",border:"none",cursor:"pointer",color:"#64748b",fontSize:16}}>✕</button>
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(180px,1fr))",gap:10}}>
                    {[["Número",ndSel.numero],["Emissão",ndSel.dataEmissao?fmtDate(ndSel.dataEmissao):"—"],["Cliente",nomeCliente(ndSel.clienteId)],["Processo",processos.find(p=>p.id===ndSel.processoId)?.numero||"—"],["Motivo",ndSel.motivo],["Valor",fmt(ndSel.valor)],["Status",ndSel.status],["Observações",ndSel.observacoes||"—"]].map(([l,v])=>(
                      <div key={l} style={{background:"#f8fafc",borderRadius:8,padding:"8px 12px"}}>
                        <div style={{fontSize:10,color:"#64748b",fontWeight:600,marginBottom:2}}>{l}</div>
                        <div style={{fontSize:12,fontWeight:500}}>{v}</div>
                      </div>
                    ))}
                  </div>
                  <div style={{marginTop:10,background:"#fffbeb",borderRadius:8,padding:"8px 12px",fontSize:12,color:"#374151",borderLeft:"3px solid #fde68a"}}>
                    <span style={{fontWeight:600}}>Descrição: </span>{ndSel.descricao}
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* ═══ CONCILIAÇÃO BANCÁRIA ═══ */}
        {tab==="conciliacao"&&(
          <div>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16,flexWrap:"wrap",gap:10}}>
              <div>
                <h2 style={{fontWeight:700,fontSize:19,color:"#0f172a",margin:0}}>Conciliação Bancária</h2>
                <p style={{fontSize:12,color:"#64748b",margin:"3px 0 0"}}>Importe extratos OFX, CSV ou PDF — a IA extrai as transações automaticamente</p>
              </div>
            </div>

            {/* Seletor de conta + upload */}
            <div style={{background:"#fff",borderRadius:12,padding:20,boxShadow:"0 1px 4px rgba(0,0,0,0.08)",marginBottom:16}}>
              <div style={{display:"flex",gap:12,alignItems:"flex-end",flexWrap:"wrap"}}>
                <div style={{flex:1,minWidth:180}}>
                  <div style={{fontSize:11,fontWeight:600,color:"#374151",marginBottom:6}}>Conta Bancária</div>
                  <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                    {CONTAS.map(c=>(
                      <button key={c.id} onClick={()=>setConcContaSel(c.id)} style={{background:concContaSel===c.id?c.cor:"#fff",color:concContaSel===c.id?"#fff":c.cor,border:`1.5px solid ${c.cor}`,borderRadius:8,padding:"6px 14px",cursor:"pointer",fontWeight:700,fontSize:12}}>
                        {c.logo} {c.nome}
                      </button>
                    ))}
                  </div>
                </div>
                <div style={{flex:2,minWidth:280}}>
                  <div style={{fontSize:11,fontWeight:600,color:"#374151",marginBottom:6}}>Upload do Extrato</div>
                  <label style={{display:"flex",alignItems:"center",gap:10,border:"2px dashed #d1d5db",borderRadius:10,padding:"12px 16px",cursor:"pointer",background:"#f8fafc",transition:"border-color 0.2s"}}
                    onDragOver={e=>{e.preventDefault();e.currentTarget.style.borderColor="#1d4ed8";}}
                    onDragLeave={e=>{e.currentTarget.style.borderColor="#d1d5db";}}
                    onDrop={e=>{e.preventDefault();e.currentTarget.style.borderColor="#d1d5db";const f=e.dataTransfer.files[0];if(f)processarExtrato(f);}}>
                    <span style={{fontSize:22}}>📂</span>
                    <div>
                      <div style={{fontWeight:600,fontSize:13,color:"#374151"}}>Arraste ou clique para selecionar</div>
                      <div style={{fontSize:11,color:"#64748b"}}>Formatos aceitos: PDF, OFX, CSV</div>
                    </div>
                    <input type="file" accept=".pdf,.ofx,.csv" style={{display:"none"}} onChange={e=>{const f=e.target.files?.[0];if(f)processarExtrato(f);}}/>
                  </label>
                </div>
              </div>

              {/* status */}
              {concStatus!=="idle"&&(
                <div style={{marginTop:12,padding:"8px 14px",borderRadius:8,fontSize:12,fontWeight:500,
                  background:concStatus==="loading"?"#eff6ff":concStatus==="done"?"#f0fdf4":"#fee2e2",
                  color:concStatus==="loading"?"#1d4ed8":concStatus==="done"?"#16a34a":"#dc2626",
                  display:"flex",alignItems:"center",gap:8}}>
                  {concStatus==="loading"&&<span style={{animation:"spin 1s linear infinite",display:"inline-block"}}>⏳</span>}
                  {concStatus==="done"&&"✅"}
                  {concStatus==="error"&&"❌"}
                  {concMsg}
                </div>
              )}
            </div>

            {/* resultado */}
            {concTransacoes.length>0&&(
              <div>
                {/* resumo + botão auto-conciliar */}
                <div style={{display:"flex",gap:12,marginBottom:14,flexWrap:"wrap",alignItems:"center"}}>
                  {(()=>{
                    const conc=concTransacoes.filter(t=>t.conciliado).length;
                    const nconc=concTransacoes.length-conc;
                    const totalE=concTransacoes.filter(t=>t.valor>0).reduce((s,t)=>s+t.valor,0);
                    const totalS=concTransacoes.filter(t=>t.valor<0).reduce((s,t)=>s+Math.abs(t.valor),0);
                    return <>
                      {[{l:"Entradas",v:totalE,bg:"#d1fae5",tc:"#065f46"},{l:"Saídas",v:totalS,bg:"#fee2e2",tc:"#991b1b"},{l:"Conciliadas",v:conc,bg:"#dbeafe",tc:"#1e40af",raw:true},{l:"Pendentes",v:nconc,bg:"#fef9c3",tc:"#854d0e",raw:true}].map(k=>(
                        <div key={k.l} style={{background:k.bg,borderRadius:10,padding:"10px 16px",flex:1,minWidth:120}}>
                          <div style={{fontSize:11,color:k.tc,fontWeight:600}}>{k.l}</div>
                          <div style={{fontSize:18,fontWeight:800,color:k.tc}}>{k.raw?k.v:fmt(k.v)}</div>
                        </div>
                      ))}</>;
                  })()}
                  <button onClick={conciliarAuto} style={{background:"#1d4ed8",color:"#fff",border:"none",borderRadius:8,padding:"10px 18px",cursor:"pointer",fontWeight:600,fontSize:13}}>⚡ Conciliar Automaticamente</button>
                </div>

                {/* tabela transações */}
                <div style={{background:"#fff",borderRadius:12,boxShadow:"0 1px 4px rgba(0,0,0,0.08)",overflowX:"auto"}}>
                  <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
                    <thead><tr>{["Data","Descrição","Valor","Tipo","Status","Lançamento vinculado","Ações"].map(h=><th key={h} style={TH}>{h}</th>)}</tr></thead>
                    <tbody>
                      {concTransacoes.map((tx,i)=>{
                        const lancVinc = tx.lancamentoId ? (lancs.find(l=>l.id===tx.lancamentoId)||desps.find(d=>d.id===tx.lancamentoId)) : null;
                        return (
                          <tr key={tx.id} style={{borderBottom:"1px solid #f1f5f9",background:tx.conciliado?"#f0fdf4":i%2===0?"#fff":"#fafafa"}}>
                            <td style={TD({color:"#64748b"})}>{tx.data?fmtDate(tx.data):"-"}</td>
                            <td style={TD({fontWeight:500,maxWidth:220})}>{tx.descricao}</td>
                            <td style={TD({fontWeight:700,color:tx.valor>=0?"#16a34a":"#dc2626"})}>{tx.valor>=0?"+":""}{fmt(tx.valor)}</td>
                            <td style={TD()}><Badge label={tx.tipo==="receita"?"Crédito":"Débito"} color={tx.tipo==="receita"?"green":"red"}/></td>
                            <td style={TD()}><Badge label={tx.conciliado?"Conciliada":"Pendente"} color={tx.conciliado?"green":"yellow"}/></td>
                            <td style={TD({fontSize:11,color:"#64748b"})}>{lancVinc?lancVinc.descricao:"—"}</td>
                            <td style={TD()}>
                              {!tx.conciliado&&(
                                <select style={{fontSize:11,padding:"2px 6px",border:"1px solid #d1d5db",borderRadius:5}} onChange={e=>{
                                  const lid=parseInt(e.target.value);
                                  if(!lid)return;
                                  setConcTransacoes(prev=>prev.map((t,j)=>j===i?{...t,conciliado:true,lancamentoId:lid}:t));
                                }}>
                                  <option value="">Vincular...</option>
                                  <optgroup label="Receitas">
                                    {lancs.filter(l=>l.conta===concContaSel).map(l=><option key={l.id} value={l.id}>{l.descricao} ({fmt(l.valor)})</option>)}
                                  </optgroup>
                                  <optgroup label="Despesas">
                                    {desps.filter(d=>d.conta===concContaSel).map(d=><option key={d.id} value={d.id}>{d.descricao} ({fmt(d.valor)})</option>)}
                                  </optgroup>
                                </select>
                              )}
                              {tx.conciliado&&(
                                <button onClick={()=>setConcTransacoes(prev=>prev.map((t,j)=>j===i?{...t,conciliado:false,lancamentoId:null}:t))} style={{background:"#fee2e2",color:"#991b1b",border:"none",borderRadius:5,padding:"3px 8px",cursor:"pointer",fontSize:11}}>Desvincular</button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {concTransacoes.length===0&&concStatus==="idle"&&(
              <div style={{textAlign:"center",padding:"48px 0",color:"#94a3b8"}}>
                <div style={{fontSize:40,marginBottom:12}}>🏦</div>
                <div style={{fontWeight:600,fontSize:15,marginBottom:6}}>Nenhum extrato carregado</div>
                <div style={{fontSize:13}}>Faça upload de um arquivo PDF, OFX ou CSV para começar a conciliação.</div>
              </div>
            )}
          </div>
        )}

        {/* ═══ E-MAIL OUTLOOK ═══ */}
        {tab==="email"&&(
          <div>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16,flexWrap:"wrap",gap:10}}>
              <div>
                <h2 style={{fontWeight:700,fontSize:19,color:"#0f172a",margin:0}}>E-mail Outlook</h2>
                <p style={{fontSize:12,color:"#64748b",margin:"3px 0 0"}}>Integração Microsoft 365 — leitura e envio direto pelo ERP</p>
              </div>
              <div style={{display:"flex",gap:8}}>
                <button onClick={()=>setEmailTab("caixa")} style={{background:emailTab==="caixa"?"#0f172a":"#fff",color:emailTab==="caixa"?"#fff":"#374151",border:"1px solid #e2e8f0",borderRadius:8,padding:"7px 14px",cursor:"pointer",fontWeight:600,fontSize:12}}>📥 Caixa de Entrada</button>
                <button onClick={()=>setEmailTab("novo")} style={{background:emailTab==="novo"?"#1d4ed8":"#fff",color:emailTab==="novo"?"#fff":"#1d4ed8",border:"1.5px solid #1d4ed8",borderRadius:8,padding:"7px 14px",cursor:"pointer",fontWeight:600,fontSize:12}}>✉️ Novo E-mail</button>
              </div>
            </div>

            {/* status bar */}
            {emailStatus!=="idle"&&(
              <div style={{marginBottom:12,padding:"8px 14px",borderRadius:8,fontSize:12,fontWeight:500,
                background:emailStatus==="loading"?"#eff6ff":emailStatus==="done"?"#f0fdf4":"#fee2e2",
                color:emailStatus==="loading"?"#1d4ed8":emailStatus==="done"?"#16a34a":"#dc2626"}}>
                {emailStatus==="loading"?"⏳":emailStatus==="done"?"✅":"❌"} {emailMsg}
              </div>
            )}

            {/* ── Caixa de entrada ── */}
            {emailTab==="caixa"&&(
              <div>
                <div style={{display:"flex",gap:8,marginBottom:14}}>
                  <input style={{...inp,flex:1}} placeholder="Buscar por assunto, cliente, processo..." value={emailBusca} onChange={e=>setEmailBusca(e.target.value)} onKeyDown={e=>e.key==="Enter"&&buscarEmails()}/>
                  <button onClick={buscarEmails} style={{...blue,whiteSpace:"nowrap"}}>🔍 Buscar</button>
                  <button onClick={()=>{setEmailBusca("");buscarEmails();}} style={{background:"#f1f5f9",color:"#374151",border:"none",borderRadius:8,padding:"8px 14px",cursor:"pointer",fontSize:13,fontWeight:600}}>↺ Atualizar</button>
                </div>

                {/* atalhos rápidos de busca */}
                <div style={{display:"flex",gap:8,marginBottom:14,flexWrap:"wrap"}}>
                  {["honorários","cobrança","prazo","audiência","contrato"].map(t=>(
                    <button key={t} onClick={()=>{setEmailBusca(t);setTimeout(buscarEmails,100);}} style={{background:"#f1f5f9",border:"none",borderRadius:20,padding:"4px 12px",cursor:"pointer",fontSize:11,color:"#374151",fontWeight:500}}>#{t}</button>
                  ))}
                </div>

                <div style={{display:"flex",gap:16}}>
                  {/* lista e-mails */}
                  <div style={{flex:1,minWidth:0}}>
                    {emails.length===0&&emailStatus!=="loading"&&(
                      <div style={{background:"#fff",borderRadius:12,padding:32,textAlign:"center",boxShadow:"0 1px 4px rgba(0,0,0,0.08)"}}>
                        <div style={{fontSize:32,marginBottom:8}}>📭</div>
                        <div style={{fontWeight:600,color:"#374151",marginBottom:4}}>Nenhum e-mail carregado</div>
                        <div style={{fontSize:12,color:"#64748b"}}>Clique em Buscar ou Atualizar para carregar sua caixa de entrada do Outlook.</div>
                        <div style={{fontSize:11,color:"#94a3b8",marginTop:8}}>⚠️ Requer conector Microsoft 365 ativo nas integrações do Claude.ai</div>
                      </div>
                    )}
                    {emails.map(e=>(
                      <div key={e.id} onClick={()=>setEmailSel(emailSel?.id===e.id?null:e)}
                        style={{background:emailSel?.id===e.id?"#eff6ff":"#fff",borderRadius:10,padding:"12px 16px",marginBottom:8,boxShadow:"0 1px 3px rgba(0,0,0,0.06)",cursor:"pointer",border:emailSel?.id===e.id?"1.5px solid #1d4ed8":"1.5px solid transparent",borderLeft:`4px solid ${e.lido?"#e2e8f0":"#1d4ed8"}`}}>
                        <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                          <span style={{fontWeight:e.lido?500:700,fontSize:13,color:"#0f172a"}}>{e.assunto||"(sem assunto)"}</span>
                          <span style={{fontSize:11,color:"#94a3b8",whiteSpace:"nowrap"}}>{e.data?fmtDate(e.data):""}</span>
                        </div>
                        <div style={{fontSize:12,color:"#64748b",marginBottom:4}}>{e.de}</div>
                        <div style={{fontSize:11,color:"#94a3b8",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{e.preview}</div>
                        {/* atalhos de ação rápida */}
                        <div style={{display:"flex",gap:6,marginTop:8}}>
                          <button onClick={ev=>{ev.stopPropagation();setEmailTab("novo");setNovoEmail({para:e.de,assunto:`Re: ${e.assunto}`,corpo:""});}} style={{background:"#eff6ff",color:"#1d4ed8",border:"none",borderRadius:5,padding:"2px 8px",cursor:"pointer",fontSize:10,fontWeight:600}}>↩ Responder</button>
                          <button onClick={ev=>{ev.stopPropagation();const cl=clientes.find(c=>e.de?.includes(c.email?.split("@")[1]||"??"));if(cl){setClienteSel(cl);setAbaCliente("financeiro");setTab("clientes");}}} style={{background:"#f0fdf4",color:"#16a34a",border:"none",borderRadius:5,padding:"2px 8px",cursor:"pointer",fontSize:10,fontWeight:600}}>👤 Ver cliente</button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* painel de detalhe */}
                  {emailSel&&(
                    <div style={{width:340,background:"#fff",borderRadius:12,padding:18,boxShadow:"0 1px 4px rgba(0,0,0,0.08)",height:"fit-content"}}>
                      <div style={{fontWeight:700,fontSize:14,marginBottom:10,color:"#0f172a"}}>{emailSel.assunto}</div>
                      <div style={{fontSize:12,color:"#64748b",marginBottom:4}}>De: {emailSel.de}</div>
                      <div style={{fontSize:12,color:"#64748b",marginBottom:14}}>{emailSel.data?fmtDate(emailSel.data):""}</div>
                      <div style={{fontSize:12,color:"#374151",lineHeight:1.6,background:"#f8fafc",borderRadius:8,padding:"10px 12px",marginBottom:14}}>{emailSel.preview}</div>
                      <div style={{display:"flex",flexDirection:"column",gap:8}}>
                        <button onClick={()=>{setEmailTab("novo");setNovoEmail({para:emailSel.de,assunto:`Re: ${emailSel.assunto}`,corpo:""}); }} style={{...blue,fontSize:12}}>↩ Responder</button>
                        <button onClick={()=>gerarRascunhoIA(`responder ao e-mail "${emailSel.assunto}" de ${emailSel.de} com contexto jurídico`)} style={{background:"#ede9fe",color:"#5b21b6",border:"none",borderRadius:8,padding:"7px 14px",cursor:"pointer",fontWeight:600,fontSize:12}}>✨ Gerar resposta com IA</button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ── Novo e-mail ── */}
            {emailTab==="novo"&&(
              <div style={{background:"#fff",borderRadius:12,padding:20,boxShadow:"0 1px 4px rgba(0,0,0,0.08)",maxWidth:700}}>
                <h3 style={{fontWeight:700,fontSize:15,marginBottom:16}}>Novo E-mail</h3>
                <div style={{display:"flex",flexDirection:"column",gap:12}}>
                  <div>
                    <label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Para</label>
                    <input style={inp} placeholder="email@destinatario.com" value={novoEmail.para} onChange={e=>setNovoEmail(p=>({...p,para:e.target.value}))}/>
                    {/* atalho: selecionar cliente */}
                    <div style={{display:"flex",gap:6,marginTop:5,flexWrap:"wrap"}}>
                      {clientes.map(c=>(
                        <button key={c.id} onClick={()=>setNovoEmail(p=>({...p,para:c.email}))} style={{background:"#f1f5f9",border:"none",borderRadius:6,padding:"2px 8px",cursor:"pointer",fontSize:10,color:"#374151"}}>
                          {c.nome.split(" ")[0]}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Assunto</label>
                    <input style={inp} placeholder="Assunto do e-mail" value={novoEmail.assunto} onChange={e=>setNovoEmail(p=>({...p,assunto:e.target.value}))}/>
                  </div>

                  {/* IA — sugestões de contexto */}
                  <div style={{background:"#faf5ff",borderRadius:8,padding:"10px 12px"}}>
                    <div style={{fontSize:11,fontWeight:700,color:"#5b21b6",marginBottom:6}}>✨ Gerar rascunho com IA</div>
                    <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:8}}>
                      {["Cobrança de honorários vencidos","Informar andamento processual","Solicitar documentos ao cliente","Notificação de prazo urgente","Proposta de acordo"].map(s=>(
                        <button key={s} onClick={()=>gerarRascunhoIA(s+" — contexto jurídico, tom profissional")} style={{background:"#ede9fe",color:"#5b21b6",border:"none",borderRadius:6,padding:"3px 10px",cursor:"pointer",fontSize:11,fontWeight:500}}>
                          {s}
                        </button>
                      ))}
                    </div>
                    {aiRascunho==="loading"&&<div style={{fontSize:11,color:"#5b21b6"}}>⏳ Gerando rascunho...</div>}
                    {aiRascunho==="done"&&<div style={{fontSize:11,color:"#16a34a"}}>✅ Rascunho aplicado ao corpo abaixo.</div>}
                  </div>

                  <div>
                    <label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Corpo</label>
                    <textarea style={{...inp,height:180,resize:"vertical",fontFamily:"inherit"}} placeholder="Conteúdo do e-mail..." value={novoEmail.corpo} onChange={e=>setNovoEmail(p=>({...p,corpo:e.target.value}))}></textarea>
                  </div>
                </div>

                <div style={{display:"flex",gap:8,marginTop:16}}>
                  <button onClick={enviarEmail} style={{...blue,flex:1}} disabled={!novoEmail.para||!novoEmail.assunto}>
                    {emailStatus==="loading"?"Enviando...":"📤 Enviar via Outlook"}
                  </button>
                  <button onClick={()=>setEmailTab("caixa")} style={{background:"#f1f5f9",color:"#374151",border:"none",borderRadius:8,padding:"8px 14px",cursor:"pointer",fontWeight:600}}>Cancelar</button>
                </div>
                <div style={{marginTop:8,fontSize:11,color:"#94a3b8"}}>⚠️ O envio requer o conector Microsoft 365 ativo nas integrações do Claude.ai</div>
              </div>
            )}
          </div>
        )}

        {/* ═══ DESPESAS ═══ */}
        {tab==="despesas"&&(
          <div>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16,flexWrap:"wrap",gap:8}}>
              <h2 style={{fontWeight:700,fontSize:19,color:"#0f172a",margin:0}}>Gestão de Despesas</h2>
              <button style={blue} onClick={()=>{setModal("despesa");setForm({data:new Date().toISOString().slice(0,10),tipo:"Fixa",pago:"false",conta:"itau"});}}>+ Nova Despesa</button>
            </div>
            <div style={{display:"flex",gap:12,marginBottom:16,flexWrap:"wrap"}}>
              {["Fixa","Variável","Retirada de Advogado","Salário CLT"].map(tipo=>{
                const pago=desps.filter(d=>d.tipo===tipo&&d.pago).reduce((s,d)=>s+d.valor,0);
                const pend=desps.filter(d=>d.tipo===tipo&&!d.pago).reduce((s,d)=>s+d.valor,0);
                const {bg,tc}=TIPO_COLOR[tipo];
                return (
                  <div key={tipo} style={{...card,minWidth:165,border:`1.5px solid ${bg}`}}>
                    <div style={{fontSize:11,fontWeight:700,color:tc,marginBottom:3,textTransform:"uppercase"}}>{tipo}</div>
                    <div style={{fontSize:18,fontWeight:800,color:"#0f172a"}}>{fmt(pago)}</div>
                    {pend>0&&<div style={{fontSize:11,color:"#854d0e"}}>+{fmt(pend)} pendente</div>}
                    <MiniBar value={pago} max={totalDesp} color={tc}/>
                  </div>
                );
              })}
            </div>
            <div style={{display:"flex",gap:8,marginBottom:12,flexWrap:"wrap"}}>
              {[
                {label:"Tipo",key:"tipo",opts:[["","Todos os tipos"],...DESP_TIPOS.map(t=>[t,t])],w:180},
                {label:"Status",key:"pago",opts:[["","Todos"],["sim","Pagas"],["nao","Pendentes"]],w:130},
                {label:"Mês",key:"mes",opts:[["","Todos"],...mesesOpts.map(m=>{const[a,mm]=m.split("-");return[m,`${MESES[parseInt(mm)-1]}/${a}`];})],w:120},
                {label:"Conta",key:"conta",opts:[["","Todas as contas"],...CONTAS.map(c=>[c.id,`${c.logo} ${c.nome}`])],w:150},
              ].map(f=>(
                <select key={f.key} style={{...inp,width:f.w}} value={filtroDesp[f.key]} onChange={e=>setFiltroDesp(p=>({...p,[f.key]:e.target.value}))}>
                  {f.opts.map(([v,l])=><option key={v} value={v}>{l}</option>)}
                </select>
              ))}
            </div>
            <div style={{background:"#fff",borderRadius:12,boxShadow:"0 1px 4px rgba(0,0,0,0.08)",overflowX:"auto"}}>
              <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
                <thead><tr>{["Data","Tipo","Categoria","Descrição","Responsável","Conta","Valor","Status","Ações"].map(h=><th key={h} style={TH}>{h}</th>)}</tr></thead>
                <tbody>
                  {despFilt.map(d=>{
                    const {bg,tc}=TIPO_COLOR[d.tipo]||{bg:"#f3f4f6",tc:"#374151"};
                    return (
                      <tr key={d.id} style={{borderBottom:"1px solid #f1f5f9",background:d.pago?"#fff":"#fffbeb"}}>
                        <td style={TD({color:"#64748b"})}>{fmtDate(d.data)}</td>
                        <td style={TD()}><Badge label={d.tipo} custom={{bg,tc}}></td>
                        <td style={TD({color:"#64748b"})}>{d.categoria}</td>
                        <td style={TD({fontWeight:500})}>{d.descricao}</td>
                        <td style={TD({color:"#64748b"})}>{d.responsavel||"—"}</td>
                        <td style={TD()}><ContaBadge contaId={d.conta}/></td>
                        <td style={TD({fontWeight:700,color:"#dc2626"})}>{fmt(d.valor)}</td>
                        <td style={TD()}><Badge label={d.pago?"Paga":"Pendente"} color={d.pago?"green":"yellow"}/></td>
                        <td style={TD()}>
                          <button onClick={()=>toggleDesp(d.id)} style={{background:"#f1f5f9",border:"none",borderRadius:5,padding:"3px 8px",cursor:"pointer",fontSize:11,marginRight:3}}>{d.pago?"Desfazer":"✓ Pagar"}</button>
                          <button onClick={()=>delDesp(d.id)} style={{background:"#fee2e2",color:"#991b1b",border:"none",borderRadius:5,padding:"3px 8px",cursor:"pointer",fontSize:11}}>✕</button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {despFilt.length===0&&<div style={{padding:28,textAlign:"center",color:"#94a3b8"}}>Nenhuma despesa encontrada.</div>}
              {despFilt.length>0&&<div style={{display:"flex",justifyContent:"flex-end",padding:"8px 12px",borderTop:"2px solid #e2e8f0",fontSize:13,fontWeight:700,gap:16}}><span>Subtotal:</span><span style={{color:"#dc2626"}}>{fmt(despFilt.reduce((s,d)=>s+d.valor,0))}</span></div>}
            </div>
          </div>
        )}

        {/* ═══ DRE ═══ */}
        {tab==="dre"&&(
          <div>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16,flexWrap:"wrap",gap:8}}>
              <div>
                <h2 style={{fontWeight:700,fontSize:19,color:"#0f172a",margin:0}}>DRE — Lucro Presumido</h2>
                <p style={{fontSize:12,color:"#64748b",margin:"3px 0 0"}}>Escritório de Advocacia · Despesas reais por tipo</p>
              </div>
              <div style={{display:"flex",gap:8}}>
                <select style={{...inp,width:95}} value={dreAno} onChange={e=>setDreAno(e.target.value)}>{["2023","2024","2025"].map(a=><option key={a}>{a}</option>)}</select>
                <select style={{...inp,width:130}} value={drePer} onChange={e=>setDrePer(e.target.value)}><option value="anual">Visão Anual</option><option value="mensal">Visão Mensal</option></select>
              </div>
            </div>
            <div style={{display:"flex",gap:8,marginBottom:16,flexWrap:"wrap"}}>
              {[["Presunção","32%"],["IRPJ","15%"],["Adic.","+10%"],["CSLL","9%"],["PIS","0,65%"],["COFINS","3%"],["ISS","5%"]].map(([l,v])=>(
                <div key={l} style={{background:"#eff6ff",borderRadius:7,padding:"4px 10px",fontSize:12}}><span style={{color:"#64748b"}}>{l}: </span><span style={{fontWeight:700,color:"#1d4ed8"}}>{v}</span></div>
              ))}
            </div>
            {drePer==="anual"?(
              <div style={{background:"#fff",borderRadius:12,boxShadow:"0 1px 4px rgba(0,0,0,0.08)",overflow:"hidden"}}>
                {[
                  {l:"(+) Receita Bruta",         v:dreAnual.rec,  ind:0,bold:true,bg:"#f0fdf4"},
                  {l:"(-) PIS (0,65%)",            v:-dreAnual.pis, ind:1},
                  {l:"(-) COFINS (3%)",            v:-dreAnual.cof, ind:1},
                  {l:"(-) ISS (5%)",               v:-dreAnual.iss, ind:1},
                  {l:"(=) Receita Líquida",        v:dreAnual.rl,   ind:0,bold:true,bg:"#f8fafc"},
                  {l:"(-) Despesas Fixas",         v:-totalFixas,   ind:1,tag:"Fixa"},
                  {l:"(-) Despesas Variáveis",     v:-totalVar,     ind:1,tag:"Variável"},
                  {l:"(-) Retiradas Advogados",    v:-totalRet,     ind:1,tag:"Retirada de Advogado"},
                  {l:"(-) Salários CLT",           v:-totalCLT,     ind:1,tag:"Salário CLT"},
                  {l:"(=) Lucro Operacional",      v:dreAnual.lo,   ind:0,bold:true,bg:"#f8fafc"},
                  {l:"(-) IRPJ",                   v:-dreAnual.irpj,ind:1},
                  {l:"(-) CSLL",                   v:-dreAnual.csll,ind:1},
                  {l:"(=) LUCRO LÍQUIDO",          v:dreAnual.ll,   ind:0,bold:true,bg:dreAnual.ll>=0?"#f0fdf4":"#fee2e2"},
                  {l:"   Margem Líquida",          v:null,ind:1,extra:dreAnual.rec>0?fmtPct(dreAnual.ll/dreAnual.rec):"—"},
                  {l:"   Carga Tributária",        v:null,ind:1,extra:dreAnual.rec>0?fmtPct(dreAnual.tim/dreAnual.rec):"—"},
                ].map((r,i)=>{
                  const tag=r.tag?TIPO_COLOR[r.tag]:null;
                  return (
                    <div key={i} style={{...DR(r.ind,r.bold,r.bg),display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                      <span style={{display:"flex",alignItems:"center",gap:6}}>
                        {r.l}
                        {tag&&<span style={{background:tag.bg,color:tag.tc,fontSize:10,padding:"1px 6px",borderRadius:9,fontWeight:600}}>{r.tag}</span>}
                      </span>
                      <span style={{fontWeight:r.bold?700:400,color:r.v!=null&&r.v<0?"#dc2626":r.v!=null&&r.v>0?"#16a34a":"#374151"}}>
                        {r.v!=null?fmt(r.v):(r.extra??"")}
                      </span>
                    </div>
                  );
                })}
              </div>
            ):(
              <div style={{overflowX:"auto"}}>
                <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
                  <thead>
                    <tr>
                      <th style={{...TH,minWidth:190}}>Conta</th>
                      {dreMensal.map(m=><th key={m.mes} style={{...TH,textAlign:"right",minWidth:84}}>{m.mes}</th>)}
                      <th style={{...TH,textAlign:"right",minWidth:100,background:"#eff6ff"}}>TOTAL</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      {l:"Receita Bruta",     fn:m=>m.rec,bold:true},
                      {l:"(-) PIS+COF+ISS",   fn:m=>-(m.pis+m.cof+m.iss)},
                      {l:"Receita Líquida",   fn:m=>m.rl,bold:true},
                      {l:"(-) Desp. Fixas",   fn:(_,i)=>-desps.filter(d=>d.tipo==="Fixa"&&d.pago&&d.data.startsWith(`${dreAno}-${String(i+1).padStart(2,"0")}`)).reduce((s,d)=>s+d.valor,0)},
                      {l:"(-) Desp. Variáveis",fn:(_,i)=>-desps.filter(d=>d.tipo==="Variável"&&d.pago&&d.data.startsWith(`${dreAno}-${String(i+1).padStart(2,"0")}`)).reduce((s,d)=>s+d.valor,0)},
                      {l:"(-) Retiradas",     fn:(_,i)=>-desps.filter(d=>d.tipo==="Retirada de Advogado"&&d.pago&&d.data.startsWith(`${dreAno}-${String(i+1).padStart(2,"0")}`)).reduce((s,d)=>s+d.valor,0)},
                      {l:"(-) Salários CLT",  fn:(_,i)=>-desps.filter(d=>d.tipo==="Salário CLT"&&d.pago&&d.data.startsWith(`${dreAno}-${String(i+1).padStart(2,"0")}`)).reduce((s,d)=>s+d.valor,0)},
                      {l:"Lucro Operacional", fn:m=>m.lo,bold:true},
                      {l:"(-) IRPJ + CSLL",   fn:m=>-(m.irpj+m.csll)},
                      {l:"Lucro Líquido",     fn:m=>m.ll,bold:true},
                    ].map((row,ri)=>{
                      const vals=dreMensal.map((m,i)=>row.fn(m,i));
                      const tot=vals.reduce((s,v)=>s+v,0);
                      return (
                        <tr key={ri} style={{background:ri%2===0?"#fff":"#f8fafc"}}>
                          <td style={{...TD(),fontWeight:row.bold?700:400}}>{row.l}</td>
                          {vals.map((v,j)=><td key={j} style={{...TD({textAlign:"right",color:v<0?"#dc2626":v>0?"#16a34a":"#94a3b8"})}}>{dreMensal[j].rec===0?"—":fmt(v)}</td>)}
                          <td style={{...TD({textAlign:"right",fontWeight:700,background:"#eff6ff",color:tot<0?"#dc2626":"#1d4ed8"})}}>{fmt(tot)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ═══ RECEITAS ═══ */}
        {tab==="receitas"&&(
          <div>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
              <h2 style={{fontWeight:700,fontSize:19,color:"#0f172a"}}>Receitas</h2>
              <button style={blue} onClick={()=>{setModal("receita");setForm({data:new Date().toISOString().slice(0,10),pago:"false",conta:"itau"});}}>+ Nova Receita</button>
            </div>
            <div style={{display:"flex",gap:8,marginBottom:12,flexWrap:"wrap"}}>
              {[
                {k:"clienteId",opts:[["","Todos os clientes"],...clientes.map(c=>[c.id,c.nome])],w:200},
                {k:"pago",opts:[["","Todos os status"],["sim","Recebidos"],["nao","Pendentes"]],w:150},
                {k:"conta",opts:[["","Todas as contas"],...CONTAS.map(c=>[c.id,`${c.logo} ${c.nome}`])],w:160},
              ].map(f=>(
                <select key={f.k} style={{...inp,width:f.w}} value={filtroLanc[f.k]} onChange={e=>setFiltroLanc(p=>({...p,[f.k]:e.target.value}))}>
                  {f.opts.map(([v,l])=><option key={v} value={v}>{l}</option>)}
                </select>
              ))}
            </div>
            <div style={{background:"#fff",borderRadius:12,boxShadow:"0 1px 4px rgba(0,0,0,0.08)",overflowX:"auto"}}>
              <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
                <thead><tr>{["Data","Descrição","Cliente","Conta","Valor","Status","Ações"].map(h=><th key={h} style={TH}>{h}</th>)}</tr></thead>
                <tbody>
                  {lancFilt.map(l=>(
                    <tr key={l.id} style={{borderBottom:"1px solid #f1f5f9"}}>
                      <td style={TD({color:"#64748b"})}>{fmtDate(l.data)}</td>
                      <td style={TD({fontWeight:500})}>{l.descricao}</td>
                      <td style={TD({color:"#64748b"})}>{nomeCliente(l.clienteId)}</td>
                      <td style={TD()}><ContaBadge contaId={l.conta}/></td>
                      <td style={TD({fontWeight:700,color:"#16a34a"})}>+{fmt(l.valor)}</td>
                      <td style={TD()}><Badge label={l.pago?"Recebido":"Pendente"} color={l.pago?"green":"yellow"}/></td>
                      <td style={TD()}>
                        <button onClick={()=>toggleLanc(l.id)} style={{background:"#f1f5f9",border:"none",borderRadius:5,padding:"3px 8px",cursor:"pointer",fontSize:11,marginRight:3}}>{l.pago?"Desfazer":"✓ Receber"}</button>
                        <button onClick={()=>delLanc(l.id)} style={{background:"#fee2e2",color:"#991b1b",border:"none",borderRadius:5,padding:"3px 8px",cursor:"pointer",fontSize:11}}>✕</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {lancFilt.length===0&&<div style={{padding:28,textAlign:"center",color:"#94a3b8"}}>Nenhuma receita encontrada.</div>}
            </div>
          </div>
        )}

        {/* ═══ CONSOLIDADO ANUAL ═══ */}
        {tab==="consolidado"&&(()=>{
          const anos = ["2024","2025","2026"];
          // construir linhas mensais para o ano selecionado
          const linhas = Array.from({length:12},(_,i)=>{
            const pref=`${consAno}-${String(i+1).padStart(2,"0")}`;
            const rec   = lancs.filter(l=>l.data?.startsWith(pref)&&l.pago).reduce((s,l)=>s+l.valor,0);
            const desp  = desps.filter(d=>d.data?.startsWith(pref)&&d.pago).reduce((s,d)=>s+d.valor,0);
            const fixas = desps.filter(d=>d.data?.startsWith(pref)&&d.pago&&d.tipo==="Fixa").reduce((s,d)=>s+d.valor,0);
            const vari  = desps.filter(d=>d.data?.startsWith(pref)&&d.pago&&d.tipo==="Variável").reduce((s,d)=>s+d.valor,0);
            const ret   = desps.filter(d=>d.data?.startsWith(pref)&&d.pago&&d.tipo==="Retirada de Advogado").reduce((s,d)=>s+d.valor,0);
            const clt   = desps.filter(d=>d.data?.startsWith(pref)&&d.pago&&d.tipo==="Salário CLT").reduce((s,d)=>s+d.valor,0);
            const dre   = calcDRE(rec,desp);
            // saldo por conta
            const porConta={};
            CONTAS.forEach(c=>{
              const r=lancs.filter(l=>l.data?.startsWith(pref)&&l.pago&&l.conta===c.id).reduce((s,l)=>s+l.valor,0);
              const d=desps.filter(d=>d.data?.startsWith(pref)&&d.pago&&d.conta===c.id).reduce((s,d)=>s+d.valor,0);
              porConta[c.id]={rec:r,desp:d,saldo:r-d};
            });
            return {mes:MESES[i],num:i+1,rec,desp,fixas,vari,ret,clt,...dre,porConta,hasData:rec>0||desp>0};
          });
          const tot = {
            rec:linhas.reduce((s,l)=>s+l.rec,0),
            desp:linhas.reduce((s,l)=>s+l.desp,0),
            fixas:linhas.reduce((s,l)=>s+l.fixas,0),
            vari:linhas.reduce((s,l)=>s+l.vari,0),
            ret:linhas.reduce((s,l)=>s+l.ret,0),
            clt:linhas.reduce((s,l)=>s+l.clt,0),
            irpj:linhas.reduce((s,l)=>s+l.irpj,0),
            csll:linhas.reduce((s,l)=>s+l.csll,0),
            pis:linhas.reduce((s,l)=>s+l.pis,0),
            cof:linhas.reduce((s,l)=>s+l.cof,0),
            iss:linhas.reduce((s,l)=>s+l.iss,0),
            ll:linhas.reduce((s,l)=>s+l.ll,0),
            lo:linhas.reduce((s,l)=>s+l.lo,0),
          };
          const mesesComDados = linhas.filter(l=>l.hasData).length;
          return (
            <div>
              {/* header */}
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:18,flexWrap:"wrap",gap:12}}>
                <div>
                  <h2 style={{fontWeight:700,fontSize:19,color:"#0f172a",margin:0}}>Consolidado Anual</h2>
                  <p style={{fontSize:12,color:"#64748b",margin:"3px 0 0"}}>Visão completa mês a mês — receitas, despesas, DRE e contas bancárias</p>
                </div>
                <div style={{display:"flex",gap:8,alignItems:"center"}}>
                  {anos.map(a=>(
                    <button key={a} onClick={()=>setConsAno(a)} style={{background:consAno===a?"#0f172a":"#fff",color:consAno===a?"#fff":"#374151",border:"1px solid #e2e8f0",borderRadius:8,padding:"6px 14px",cursor:"pointer",fontWeight:700,fontSize:13}}>{a}</button>
                  ))}
                </div>
              </div>

              {/* upload zona */}
              <div style={{background:"#fff",borderRadius:12,padding:18,boxShadow:"0 1px 4px rgba(0,0,0,0.08)",marginBottom:18}}>
                <div style={{fontSize:12,fontWeight:700,color:"#374151",marginBottom:10}}>📂 Importar dados financeiros — arraste arquivos de {consAno} aqui</div>
                <label style={{display:"flex",alignItems:"center",gap:14,border:"2px dashed #d1d5db",borderRadius:10,padding:"16px 20px",cursor:"pointer",background:"#f8fafc",transition:"all 0.2s"}}
                  onDragOver={e=>{e.preventDefault();e.currentTarget.style.borderColor="#1d4ed8";e.currentTarget.style.background="#eff6ff";}}
                  onDragLeave={e=>{e.currentTarget.style.borderColor="#d1d5db";e.currentTarget.style.background="#f8fafc";}}
                  onDrop={e=>{e.preventDefault();e.currentTarget.style.borderColor="#d1d5db";e.currentTarget.style.background="#f8fafc";processarUploadFinanceiro(e.dataTransfer.files);}}>
                  <div style={{fontSize:32}}>📁</div>
                  <div>
                    <div style={{fontWeight:700,fontSize:13,color:"#374151"}}>Arraste CSV, Excel (.xlsx) ou PDF</div>
                    <div style={{fontSize:11,color:"#64748b",marginTop:2}}>Extratos bancários, planilhas de lançamentos, notas fiscais — a IA extrai os dados automaticamente</div>
                    <div style={{fontSize:11,color:"#94a3b8",marginTop:2}}>Múltiplos arquivos aceitos de uma vez</div>
                  </div>
                  <input type="file" accept=".csv,.xlsx,.xls,.pdf" multiple style={{display:"none"}} onChange={e=>processarUploadFinanceiro(e.target.files)}/>
                </label>

                {uploadStatus!=="idle"&&(
                  <div style={{marginTop:10,padding:"8px 14px",borderRadius:8,fontSize:12,fontWeight:500,
                    background:uploadStatus==="loading"?"#eff6ff":uploadStatus==="done"?"#f0fdf4":"#fee2e2",
                    color:uploadStatus==="loading"?"#1d4ed8":uploadStatus==="done"?"#16a34a":"#dc2626"}}>
                    {uploadStatus==="loading"?"⏳":uploadStatus==="done"?"✅":"❌"} {uploadMsg}
                  </div>
                )}

                {uploadArquivos.length>0&&(
                  <div style={{marginTop:12,display:"flex",gap:8,flexWrap:"wrap"}}>
                    {uploadArquivos.map((a,i)=>(
                      <div key={i} style={{background:a.status==="ok"?"#f0fdf4":"#fee2e2",borderRadius:8,padding:"5px 12px",fontSize:11,display:"flex",gap:6,alignItems:"center"}}>
                        <span>{a.status==="ok"?"✅":"❌"}</span>
                        <span style={{fontWeight:600}}>{a.nome}</span>
                        <span style={{color:"#64748b"}}>{a.status==="ok"?`${a.lancamentos.length} lançamentos`:a.motivo}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* KPI cards anuais */}
              <div style={{display:"flex",gap:12,marginBottom:16,flexWrap:"wrap"}}>
                {[
                  {l:"Receita Bruta",v:tot.rec,    bg:"#d1fae5",tc:"#065f46"},
                  {l:"Total Despesas",v:tot.desp,  bg:"#fee2e2",tc:"#991b1b"},
                  {l:"Lucro Líquido", v:tot.ll,    bg:tot.ll>=0?"#dbeafe":"#fee2e2",tc:tot.ll>=0?"#1e40af":"#991b1b"},
                  {l:"Impostos",      v:tot.irpj+tot.csll+tot.pis+tot.cof+tot.iss,bg:"#fef9c3",tc:"#854d0e"},
                  {l:"Meses c/ dados",v:mesesComDados,bg:"#f3f4f6",tc:"#374151",raw:true},
                ].map(k=>(
                  <div key={k.l} style={{...card,background:k.bg,minWidth:140}}>
                    <div style={{fontSize:11,color:k.tc,fontWeight:600,marginBottom:4}}>{k.l}</div>
                    <div style={{fontSize:20,fontWeight:800,color:k.tc}}>{k.raw?`${k.v}/12`:fmt(k.v)}</div>
                  </div>
                ))}
              </div>

              {/* Tabela consolidada mês a mês */}
              <div style={{overflowX:"auto",background:"#fff",borderRadius:12,boxShadow:"0 1px 4px rgba(0,0,0,0.08)"}}>
                <table style={{width:"100%",borderCollapse:"collapse",fontSize:12,minWidth:900}}>
                  <thead>
                    <tr style={{background:"#0f172a"}}>
                      <th style={{...TH,background:"#0f172a",color:"#fff",minWidth:60}}>Mês</th>
                      <th style={{...TH,background:"#065f46",color:"#fff",textAlign:"right"}}>Receita Bruta</th>
                      <th style={{...TH,background:"#991b1b",color:"#fff",textAlign:"right"}}>Total Desp.</th>
                      <th style={{...TH,background:"#7c3aed",color:"#fff",textAlign:"right"}}>Fixas</th>
                      <th style={{...TH,background:"#854d0e",color:"#fff",textAlign:"right"}}>Variáveis</th>
                      <th style={{...TH,background:"#5b21b6",color:"#fff",textAlign:"right"}}>Retiradas</th>
                      <th style={{...TH,background:"#065f46",color:"#fff",textAlign:"right"}}>Sal. CLT</th>
                      <th style={{...TH,background:"#1e40af",color:"#fff",textAlign:"right"}}>Luc. Oper.</th>
                      <th style={{...TH,background:"#9a3412",color:"#fff",textAlign:"right"}}>Impostos</th>
                      <th style={{...TH,background:"#1d4ed8",color:"#fff",textAlign:"right"}}>Luc. Líq.</th>
                      {CONTAS.map(c=><th key={c.id} style={{...TH,background:c.cor,color:"#fff",textAlign:"right",minWidth:90}}>{c.logo}{c.nome}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {linhas.map((l,i)=>{
                      const impostos=l.irpj+l.csll+l.pis+l.cof+l.iss;
                      return (
                        <tr key={i} style={{borderBottom:"1px solid #f1f5f9",background:l.hasData?(i%2===0?"#fff":"#f8fafc"):"#f8fafc",opacity:l.hasData?1:0.45}}>
                          <td style={TD({fontWeight:700,color:"#0f172a"})}>{l.mes}</td>
                          <td style={TD({textAlign:"right",fontWeight:600,color:"#16a34a"})}>{l.rec>0?fmt(l.rec):"—"}</td>
                          <td style={TD({textAlign:"right",color:"#dc2626"})}>{l.desp>0?fmt(l.desp):"—"}</td>
                          <td style={TD({textAlign:"right",color:"#7c3aed",fontSize:11})}>{l.fixas>0?fmt(l.fixas):"—"}</td>
                          <td style={TD({textAlign:"right",color:"#854d0e",fontSize:11})}>{l.vari>0?fmt(l.vari):"—"}</td>
                          <td style={TD({textAlign:"right",color:"#5b21b6",fontSize:11})}>{l.ret>0?fmt(l.ret):"—"}</td>
                          <td style={TD({textAlign:"right",color:"#065f46",fontSize:11})}>{l.clt>0?fmt(l.clt):"—"}</td>
                          <td style={TD({textAlign:"right",fontWeight:600,color:l.lo>=0?"#1e40af":"#dc2626"})}>{l.rec>0?fmt(l.lo):"—"}</td>
                          <td style={TD({textAlign:"right",color:"#9a3412"})}>{impostos>0?fmt(impostos):"—"}</td>
                          <td style={TD({textAlign:"right",fontWeight:800,color:l.ll>=0?"#1d4ed8":"#dc2626"})}>{l.rec>0?fmt(l.ll):"—"}</td>
                          {CONTAS.map(c=>{
                            const cv=l.porConta[c.id];
                            return <td key={c.id} style={TD({textAlign:"right",fontWeight:600,color:cv.saldo>=0?c.cor:"#dc2626",fontSize:11})}>{cv.rec>0||cv.desp>0?fmt(cv.saldo):"—"}</td>;
                          })}
                        </tr>
                      );
                    })}
                    {/* linha totais */}
                    <tr style={{background:"#0f172a",borderTop:"2px solid #1d4ed8"}}>
                      <td style={TD({fontWeight:800,color:"#fff",fontSize:13})}>TOTAL</td>
                      <td style={TD({textAlign:"right",fontWeight:800,color:"#6ee7b7"})}>{fmt(tot.rec)}</td>
                      <td style={TD({textAlign:"right",fontWeight:800,color:"#fca5a5"})}>{fmt(tot.desp)}</td>
                      <td style={TD({textAlign:"right",color:"#c4b5fd"})}>{fmt(tot.fixas)}</td>
                      <td style={TD({textAlign:"right",color:"#fde68a"})}>{fmt(tot.vari)}</td>
                      <td style={TD({textAlign:"right",color:"#c4b5fd"})}>{fmt(tot.ret)}</td>
                      <td style={TD({textAlign:"right",color:"#6ee7b7"})}>{fmt(tot.clt)}</td>
                      <td style={TD({textAlign:"right",fontWeight:800,color:tot.lo>=0?"#93c5fd":"#fca5a5"})}>{fmt(tot.lo)}</td>
                      <td style={TD({textAlign:"right",color:"#fed7aa"})}>{fmt(tot.irpj+tot.csll+tot.pis+tot.cof+tot.iss)}</td>
                      <td style={TD({textAlign:"right",fontWeight:800,color:tot.ll>=0?"#60a5fa":"#fca5a5",fontSize:13})}>{fmt(tot.ll)}</td>
                      {CONTAS.map(c=>{
                        const totC=linhas.reduce((s,l)=>s+(l.porConta[c.id]?.saldo||0),0);
                        return <td key={c.id} style={TD({textAlign:"right",fontWeight:700,color:totC>=0?"#93c5fd":"#fca5a5"})}>{fmt(totC)}</td>;
                      })}
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Margem líquida por mês — mini barra visual */}
              <div style={{background:"#fff",borderRadius:12,padding:18,boxShadow:"0 1px 4px rgba(0,0,0,0.08)",marginTop:16}}>
                <div style={{fontSize:13,fontWeight:700,marginBottom:14,color:"#0f172a"}}>Margem Líquida por Mês</div>
                <div style={{display:"flex",gap:6,alignItems:"flex-end",height:80}}>
                  {linhas.map((l,i)=>{
                    const maxRec=Math.max(...linhas.map(x=>x.rec),1);
                    const hRec=l.rec>0?(l.rec/maxRec)*68:0;
                    const hDesp=l.desp>0?(l.desp/maxRec)*68:0;
                    return (
                      <div key={i} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:2}}>
                        <div style={{width:"100%",display:"flex",gap:1,alignItems:"flex-end",height:68}}>
                          <div style={{flex:1,background:"#16a34a",borderRadius:"3px 3px 0 0",height:hRec,opacity:0.85,minHeight:l.rec>0?2:0}}/>
                          <div style={{flex:1,background:"#dc2626",borderRadius:"3px 3px 0 0",height:hDesp,opacity:0.75,minHeight:l.desp>0?2:0}}/>
                        </div>
                        <div style={{fontSize:9,color:"#64748b",fontWeight:600}}>{l.mes}</div>
                      </div>
                    );
                  })}
                </div>
                <div style={{display:"flex",gap:16,marginTop:8,fontSize:11}}>
                  <span style={{color:"#16a34a",fontWeight:600}}>■ Receitas</span>
                  <span style={{color:"#dc2626",fontWeight:600}}>■ Despesas</span>
                </div>
              </div>
            </div>
          );
        })()}

        {/* ═══ PROCESSOS ═══ */}
        {tab==="processos"&&(()=>{
          const procFilt = processos.filter(p=>{
            if(procFiltro.tipo&&p.tipo!==procFiltro.tipo)return false;
            if(procFiltro.status&&p.status!==procFiltro.status)return false;
            if(procFiltro.advogado&&p.advogado!==procFiltro.advogado)return false;
            if(procFiltro.busca){
              const b=procFiltro.busca.toLowerCase();
              if(!p.numero.includes(b)&&!p.descricao.toLowerCase().includes(b)&&!nomeCliente(p.clienteId).toLowerCase().includes(b))return false;
            }
            return true;
          });
          const statusCores = {"Em andamento":"green","Encerrado":"gray","Suspenso":"yellow","Arquivado":"gray"};
          return (
            <div>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16,flexWrap:"wrap",gap:10}}>
                <div>
                  <h2 style={{fontWeight:700,fontSize:19,color:"#0f172a",margin:0}}>Painel de Casos</h2>
                  <p style={{fontSize:12,color:"#64748b",margin:"3px 0 0"}}>{procFilt.length} caso(s) · {processos.filter(p=>p.status==="Em andamento").length} em andamento</p>
                </div>
                <div style={{display:"flex",gap:8}}>
                  <button onClick={()=>setProcVista("lista")} style={{background:procVista==="lista"?"#0f172a":"#fff",color:procVista==="lista"?"#fff":"#374151",border:"1px solid #e2e8f0",borderRadius:7,padding:"6px 12px",cursor:"pointer",fontSize:12,fontWeight:600}}>☰ Lista</button>
                  <button onClick={()=>setProcVista("kanban")} style={{background:procVista==="kanban"?"#0f172a":"#fff",color:procVista==="kanban"?"#fff":"#374151",border:"1px solid #e2e8f0",borderRadius:7,padding:"6px 12px",cursor:"pointer",fontSize:12,fontWeight:600}}>⬜ Kanban</button>
                  <button style={blue} onClick={()=>{setModal("processo");setForm({status:"Em andamento",tipo:"Cível",advogado:ADVOGADOS[0]});}}>+ Novo Caso</button>
                </div>
              </div>

              {/* filtros */}
              <div style={{display:"flex",gap:8,marginBottom:14,flexWrap:"wrap"}}>
                <input style={{...inp,flex:2,minWidth:180}} placeholder="🔍 Buscar por número, descrição ou cliente..." value={procFiltro.busca} onChange={e=>setProcFiltro(p=>({...p,busca:e.target.value}))}/>
                {[
                  {k:"tipo",  opts:[["","Todos os tipos"],...TIPOS_PROC.map(t=>[t,t])],  w:150},
                  {k:"status",opts:[["","Todos os status"],...STATUS_LIST.map(s=>[s,s])],w:155},
                  {k:"advogado",opts:[["","Todos os advogados"],...ADVOGADOS.map(a=>[a,a])],w:175},
                ].map(f=>(
                  <select key={f.k} style={{...inp,width:f.w}} value={procFiltro[f.k]} onChange={e=>setProcFiltro(p=>({...p,[f.k]:e.target.value}))}>
                    {f.opts.map(([v,l])=><option key={v} value={v}>{l}</option>)}
                  </select>
                ))}
              </div>

              {/* KPI cards status */}
              <div style={{display:"flex",gap:10,marginBottom:16,flexWrap:"wrap"}}>
                {["Em andamento","Suspenso","Encerrado","Arquivado"].map(s=>{
                  const n=processos.filter(p=>p.status===s).length;
                  const val=processos.filter(p=>p.status===s).reduce((sum,p)=>sum+p.valorContrato,0);
                  const cores={"Em andamento":{bg:"#d1fae5",tc:"#065f46"},"Suspenso":{bg:"#fef9c3",tc:"#854d0e"},"Encerrado":{bg:"#f3f4f6",tc:"#374151"},"Arquivado":{bg:"#fee2e2",tc:"#991b1b"}};
                  const {bg,tc}=cores[s];
                  return (
                    <div key={s} style={{background:bg,borderRadius:10,padding:"10px 16px",flex:1,minWidth:130,cursor:"pointer"}} onClick={()=>setProcFiltro(p=>({...p,status:p.status===s?"":s}))}>
                      <div style={{fontSize:11,color:tc,fontWeight:600}}>{s}</div>
                      <div style={{fontSize:20,fontWeight:800,color:tc}}>{n}</div>
                      <div style={{fontSize:11,color:tc,opacity:0.8}}>{fmt(val)}</div>
                    </div>
                  );
                })}
              </div>

              {/* VISTA LISTA */}
              {procVista==="lista"&&(
                <div style={{background:"#fff",borderRadius:12,boxShadow:"0 1px 4px rgba(0,0,0,0.08)",overflowX:"auto"}}>
                  <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
                    <thead>
                      <tr>{["Nº do Processo","Cliente","Tipo","Advogado","Status","Valor","Prazo","Obs.",""].map(h=><th key={h} style={TH}>{h}</th>)}</tr>
                    </thead>
                    <tbody>
                      {procFilt.map(p=>{
                        const rec=lancs.filter(l=>l.processoId===p.id&&l.pago).reduce((s,l)=>s+l.valor,0);
                        const hoje=new Date();
                        const prazoDate=p.prazo?new Date(p.prazo+"T00:00:00"):null;
                        const diasPrazo=prazoDate?Math.ceil((prazoDate-hoje)/(1000*60*60*24)):null;
                        const prazoAlert=diasPrazo!==null&&diasPrazo<=7&&p.status==="Em andamento";
                        return (
                          <tr key={p.id} style={{borderBottom:"1px solid #f1f5f9",background:prazoAlert?"#fff7ed":"#fff",cursor:"pointer"}} onClick={()=>setProcSel(procSel?.id===p.id?null:p)}>
                            <td style={TD({fontWeight:600,color:"#1d4ed8",maxWidth:180})}>
                              <div style={{fontSize:11}}>{p.numero}</div>
                              <div style={{fontSize:10,color:"#64748b",marginTop:1}}>{p.descricao}</div>
                            </td>
                            <td style={TD({fontWeight:500})}>{nomeCliente(p.clienteId)}</td>
                            <td style={TD()}><Badge label={p.tipo} color="blue"/></td>
                            <td style={TD({color:"#374151"})}>{p.advogado||"—"}</td>
                            <td style={TD()}><Badge label={p.status} color={statusCores[p.status]||"gray"}/></td>
                            <td style={TD({textAlign:"right"})}>
                              <div style={{fontWeight:700}}>{fmt(p.valorContrato)}</div>
                              <div style={{fontSize:10,color:"#16a34a"}}>{fmt(rec)} rec.</div>
                            </td>
                            <td style={TD()}>
                              {p.prazo?(
                                <div>
                                  <div style={{fontSize:11,color:prazoAlert?"#dc2626":"#374151",fontWeight:prazoAlert?700:400}}>{fmtDate(p.prazo)}</div>
                                  {diasPrazo!==null&&<div style={{fontSize:10,color:prazoAlert?"#dc2626":"#94a3b8"}}>{prazoAlert?"⚠️ ":""}{diasPrazo>0?`${diasPrazo}d`:diasPrazo===0?"Hoje":"Vencido"}</div>}
                                </div>
                              ):"—"}
                            </td>
                            <td style={TD({fontSize:11,color:"#64748b",maxWidth:160})}>{p.observacoes||"—"}</td>
                            <td style={TD()}>
                              <button onClick={ev=>{ev.stopPropagation();setModal("processo");setForm({...p});}} style={{background:"#f1f5f9",border:"none",borderRadius:5,padding:"3px 8px",cursor:"pointer",fontSize:11}}>✏️</button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {procFilt.length===0&&<div style={{padding:28,textAlign:"center",color:"#94a3b8"}}>Nenhum processo encontrado.</div>}
                  {/* totais */}
                  {procFilt.length>0&&(
                    <div style={{display:"flex",gap:24,padding:"10px 14px",borderTop:"2px solid #e2e8f0",fontSize:12,fontWeight:600,background:"#f8fafc"}}>
                      <span style={{color:"#374151"}}>{procFilt.length} casos</span>
                      <span style={{color:"#1d4ed8"}}>Contratos: {fmt(procFilt.reduce((s,p)=>s+p.valorContrato,0))}</span>
                      <span style={{color:"#16a34a"}}>Recebido: {fmt(procFilt.reduce((s,p)=>s+lancs.filter(l=>l.processoId===p.id&&l.pago).reduce((x,l)=>x+l.valor,0),0))}</span>
                    </div>
                  )}
                </div>
              )}

              {/* VISTA KANBAN */}
              {procVista==="kanban"&&(
                <div style={{display:"flex",gap:12,overflowX:"auto",paddingBottom:8}}>
                  {STATUS_LIST.map(s=>{
                    const cols=procFilt.filter(p=>p.status===s);
                    const cores={"Em andamento":{bg:"#d1fae5",tc:"#065f46",hd:"#16a34a"},"Suspenso":{bg:"#fef9c3",tc:"#854d0e",hd:"#d97706"},"Encerrado":{bg:"#f3f4f6",tc:"#374151",hd:"#374151"},"Arquivado":{bg:"#fee2e2",tc:"#991b1b",hd:"#dc2626"}};
                    const {bg,tc,hd}=cores[s];
                    return (
                      <div key={s} style={{minWidth:240,flex:"0 0 240px"}}>
                        <div style={{background:bg,borderRadius:8,padding:"7px 12px",marginBottom:10,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                          <span style={{fontWeight:700,fontSize:12,color:tc}}>{s}</span>
                          <span style={{background:hd,color:"#fff",borderRadius:10,padding:"1px 8px",fontSize:11,fontWeight:700}}>{cols.length}</span>
                        </div>
                        {cols.map(p=>{
                          const rec=lancs.filter(l=>l.processoId===p.id&&l.pago).reduce((s,l)=>s+l.valor,0);
                          const pct=p.valorContrato>0?Math.min(100,(rec/p.valorContrato)*100):0;
                          return (
                            <div key={p.id} style={{background:"#fff",borderRadius:10,padding:"12px 14px",marginBottom:8,boxShadow:"0 1px 3px rgba(0,0,0,0.08)",border:"1.5px solid #f1f5f9"}}>
                              <div style={{fontSize:10,color:"#64748b",marginBottom:4}}>{p.numero.slice(0,22)}…</div>
                              <div style={{fontWeight:700,fontSize:12,marginBottom:3}}>{nomeCliente(p.clienteId)}</div>
                              <div style={{fontSize:11,color:"#374151",marginBottom:6}}>{p.descricao}</div>
                              <div style={{display:"flex",justifyContent:"space-between",fontSize:11,marginBottom:6}}>
                                <Badge label={p.tipo} color="blue"/>
                                <span style={{color:"#64748b"}}>{p.advogado?.split(" ").slice(-1)[0]||"—"}</span>
                              </div>
                              <MiniBar value={rec} max={p.valorContrato} color={hd}/>
                              <div style={{display:"flex",justifyContent:"space-between",fontSize:10,color:"#64748b",marginTop:3}}>
                                <span>{pct.toFixed(0)}% recebido</span>
                                <span style={{fontWeight:600,color:"#0f172a"}}>{fmt(p.valorContrato)}</span>
                              </div>
                              {p.prazo&&(()=>{
                                const d=Math.ceil((new Date(p.prazo+"T00:00:00")-new Date())/(1000*60*60*24));
                                return d<=7&&s==="Em andamento"?<div style={{marginTop:6,background:"#fee2e2",borderRadius:6,padding:"2px 8px",fontSize:10,color:"#dc2626",fontWeight:700}}>⚠️ Prazo: {fmtDate(p.prazo)}</div>:null;
                              })()}
                            </div>
                          );
                        })}
                        {cols.length===0&&<div style={{textAlign:"center",padding:16,color:"#94a3b8",fontSize:11}}>Nenhum caso</div>}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* painel detalhe ao clicar */}
              {procSel&&procVista==="lista"&&(
                <div style={{marginTop:14,background:"#fff",borderRadius:12,padding:20,boxShadow:"0 1px 4px rgba(0,0,0,0.08)"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
                    <h3 style={{fontWeight:700,fontSize:15,margin:0}}>📂 {procSel.descricao}</h3>
                    <button onClick={()=>setProcSel(null)} style={{background:"none",border:"none",cursor:"pointer",color:"#64748b",fontSize:16}}>✕</button>
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))",gap:12}}>
                    {[["Número",procSel.numero],["Cliente",nomeCliente(procSel.clienteId)],["Tipo",procSel.tipo],["Advogado",procSel.advogado||"—"],["Vara/Tribunal",procSel.vara||"—"],["Prazo",procSel.prazo?fmtDate(procSel.prazo):"—"],["Valor Contrato",fmt(procSel.valorContrato)],["Observações",procSel.observacoes||"—"]].map(([l,v])=>(
                      <div key={l} style={{background:"#f8fafc",borderRadius:8,padding:"8px 12px"}}>
                        <div style={{fontSize:10,color:"#64748b",fontWeight:600,marginBottom:2}}>{l}</div>
                        <div style={{fontSize:12,fontWeight:500,color:"#0f172a"}}>{v}</div>
                      </div>
                    ))}
                  </div>
                  {/* lançamentos vinculados */}
                  <div style={{marginTop:14}}>
                    <div style={{fontSize:12,fontWeight:700,color:"#374151",marginBottom:8}}>Lançamentos vinculados</div>
                    {lancs.filter(l=>l.processoId===procSel.id).length===0?<div style={{fontSize:12,color:"#94a3b8"}}>Nenhum lançamento vinculado.</div>:
                      lancs.filter(l=>l.processoId===procSel.id).map(l=>(
                        <div key={l.id} style={{display:"flex",justifyContent:"space-between",padding:"5px 0",borderBottom:"1px solid #f1f5f9",fontSize:12}}>
                          <span>{l.descricao}</span>
                          <span style={{display:"flex",gap:8}}><ContaBadge contaId={l.conta}/><span style={{fontWeight:700,color:"#16a34a"}}>+{fmt(l.valor)}</span><Badge label={l.pago?"Recebido":"Pendente"} color={l.pago?"green":"yellow"}/></span>
                        </div>
                      ))
                    }
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* ═══ CLIENTES ═══ */}
        {tab==="clientes"&&!clienteSel&&(
          <div>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
              <h2 style={{fontWeight:700,fontSize:19,color:"#0f172a"}}>Clientes</h2>
              <button style={blue} onClick={()=>{setModal("cliente");setForm({});}}>+ Novo Cliente</button>
            </div>
            <div style={{background:"#fff",borderRadius:12,boxShadow:"0 1px 4px rgba(0,0,0,0.08)",overflowX:"auto"}}>
              <table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}>
                <thead><tr>{["Nome","CPF/CNPJ","E-mail","Processos","Contratos","Total Faturado",""].map(h=><th key={h} style={TH}>{h}</th>)}</tr></thead>
                <tbody>
                  {clientes.map(c=>{
                    const pr=processos.filter(p=>p.clienteId===c.id).length;
                    const ct=contratos.filter(x=>x.clienteId===c.id).length;
                    const fat=lancs.filter(l=>l.clienteId===c.id&&l.pago).reduce((s,l)=>s+l.valor,0);
                    return (
                      <tr key={c.id} style={{borderBottom:"1px solid #f1f5f9",cursor:"pointer"}} onClick={()=>{setClienteSel(c);setAbaCliente("dados");}}>
                        <td style={TD({fontWeight:600,color:"#1d4ed8"})}>{c.nome}</td>
                        <td style={TD({color:"#64748b"})}>{c.cpfCnpj}</td>
                        <td style={TD({color:"#64748b"})}>{c.email}</td>
                        <td style={TD()}><Badge label={`${pr} processo${pr!==1?"s":""}`} color="blue"/></td>
                        <td style={TD()}><Badge label={`${ct} contrato${ct!==1?"s":""}`} color="purple"/></td>
                        <td style={TD({fontWeight:700,color:"#16a34a"})}>{fmt(fat)}</td>
                        <td style={TD()}><span style={{fontSize:12,color:"#64748b"}}>Ver ficha →</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ═══ FICHA DO CLIENTE ═══ */}
        {tab==="clientes"&&clienteSel&&(()=>{
          const c=clienteSel;
          const cProcs=processos.filter(p=>p.clienteId===c.id);
          const cLancs=lancs.filter(l=>l.clienteId===c.id);
          const cContratos=contratos.filter(x=>x.clienteId===c.id);
          const totalRealizado=cLancs.filter(l=>l.pago).reduce((s,l)=>s+l.valor,0);
          const totalPendente=cLancs.filter(l=>!l.pago).reduce((s,l)=>s+l.valor,0);
          const ABAS_CLI=[{id:"dados",l:"👤 Dados"},{id:"contratos",l:"📄 Contratos"},{id:"processos",l:"⚖️ Processos"},{id:"financeiro",l:"💰 Financeiro"}];
          return (
            <div>
              {/* breadcrumb */}
              <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:16,fontSize:13}}>
                <button onClick={()=>setClienteSel(null)} style={{background:"none",border:"none",color:"#1d4ed8",cursor:"pointer",fontWeight:600,padding:0}}>← Clientes</button>
                <span style={{color:"#94a3b8"}}>/</span>
                <span style={{fontWeight:700,color:"#0f172a"}}>{c.nome}</span>
              </div>

              {/* header do cliente */}
              <div style={{background:"#fff",borderRadius:12,padding:20,boxShadow:"0 1px 4px rgba(0,0,0,0.08)",marginBottom:16}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",flexWrap:"wrap",gap:12}}>
                  <div>
                    <h2 style={{fontWeight:800,fontSize:18,color:"#0f172a",margin:0}}>{c.nome}</h2>
                    <div style={{fontSize:12,color:"#64748b",marginTop:4,display:"flex",gap:16,flexWrap:"wrap"}}>
                      <span>📋 {c.cpfCnpj}</span>
                      <span>✉️ {c.email}</span>
                      {c.telefone&&<span>📞 {c.telefone}</span>}
                      {c.endereco&&<span>📍 {c.endereco}</span>}
                    </div>
                  </div>
                  <div style={{display:"flex",gap:12,flexWrap:"wrap"}}>
                    {[{l:"Faturado",v:totalRealizado,tc:"#16a34a"},{l:"Pendente",v:totalPendente,tc:"#854d0e"},{l:"Processos",v:cProcs.length,tc:"#1d4ed8",raw:true},{l:"Contratos",v:cContratos.length,tc:"#5b21b6",raw:true}].map(k=>(
                      <div key={k.l} style={{textAlign:"center",background:"#f8fafc",borderRadius:8,padding:"8px 16px"}}>
                        <div style={{fontSize:18,fontWeight:800,color:k.tc}}>{k.raw?k.v:fmt(k.v)}</div>
                        <div style={{fontSize:11,color:"#64748b"}}>{k.l}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* abas internas */}
              <div style={{display:"flex",gap:4,marginBottom:16,background:"#fff",borderRadius:10,padding:4,boxShadow:"0 1px 4px rgba(0,0,0,0.06)",width:"fit-content"}}>
                {ABAS_CLI.map(a=>(
                  <button key={a.id} onClick={()=>setAbaCliente(a.id)} style={{background:abaCliente===a.id?"#1d4ed8":"transparent",color:abaCliente===a.id?"#fff":"#64748b",border:"none",borderRadius:7,padding:"6px 14px",cursor:"pointer",fontWeight:600,fontSize:12}}>{a.l}</button>
                ))}
              </div>

              {/* ── aba DADOS ── */}
              {abaCliente==="dados"&&(
                <div style={{background:"#fff",borderRadius:12,padding:20,boxShadow:"0 1px 4px rgba(0,0,0,0.08)"}}>
                  <div style={{display:"flex",justifyContent:"space-between",marginBottom:14}}>
                    <h3 style={{fontWeight:700,fontSize:15,margin:0}}>Dados Cadastrais</h3>
                    <button style={{...blue,fontSize:12,padding:"5px 12px"}} onClick={()=>{setModal("cliente");setForm({...c});}}>✏️ Editar</button>
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(220px,1fr))",gap:14}}>
                    {[["Nome / Razão Social",c.nome],["CPF / CNPJ",c.cpfCnpj],["E-mail",c.email],["Telefone",c.telefone||"—"],["Endereço",c.endereco||"—"]].map(([l,v])=>(
                      <div key={l} style={{background:"#f8fafc",borderRadius:8,padding:"10px 14px"}}>
                        <div style={{fontSize:11,color:"#64748b",marginBottom:3}}>{l}</div>
                        <div style={{fontWeight:600,fontSize:13}}>{v}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ── aba CONTRATOS ── */}
              {abaCliente==="contratos"&&(
                <div>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
                    <h3 style={{fontWeight:700,fontSize:15,margin:0}}>Contratos de Honorários</h3>
                    <button style={{...blue,fontSize:12,padding:"5px 12px"}} onClick={()=>{setModal("contrato");setForm({clienteId:c.id,modelo:"Misto (fixo + êxito)",status:"Ativo",indiceReajuste:"IGPM",proLaboreAdvogados:[{nome:"",percentual:100}],dataAssinatura:new Date().toISOString().slice(0,10),dataVigenciaInicio:new Date().toISOString().slice(0,10)});}}>+ Novo Contrato</button>
                  </div>
                  {cContratos.length===0&&<div style={{padding:32,textAlign:"center",color:"#94a3b8",background:"#fff",borderRadius:12}}>Nenhum contrato cadastrado.</div>}
                  {cContratos.map(ct=>{
                    const procVinc=processos.find(p=>p.id===ct.processoId);
                    const recebido=lancs.filter(l=>l.processoId===ct.processoId&&l.pago).reduce((s,l)=>s+l.valor,0);
                    const exitoPrev=ct.estimativaCausa*(ct.percExito/100);
                    return (
                      <div key={ct.id} style={{background:"#fff",borderRadius:12,padding:20,boxShadow:"0 1px 4px rgba(0,0,0,0.08)",marginBottom:14,border:"1.5px solid #e2e8f0"}}>
                        {/* cabeçalho */}
                        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:14,flexWrap:"wrap",gap:8}}>
                          <div>
                            <div style={{fontWeight:700,fontSize:14,color:"#0f172a"}}>{ct.titulo}</div>
                            <div style={{fontSize:12,color:"#64748b",marginTop:3,display:"flex",gap:10,flexWrap:"wrap"}}>
                              <span>📅 Assinado em {fmtDate(ct.dataAssinatura)}</span>
                              <span>⏳ Vigência: {fmtDate(ct.dataVigenciaInicio)} → {ct.dataVigenciaFim?fmtDate(ct.dataVigenciaFim):"Indeterminado"}</span>
                              {procVinc&&<span>⚖️ Processo: {procVinc.numero.slice(0,22)}…</span>}
                            </div>
                          </div>
                          <div style={{display:"flex",gap:8,alignItems:"center"}}>
                            <Badge label={ct.modelo} color="blue"/>
                            <Badge label={ct.status} color={ct.status==="Ativo"?"green":ct.status==="Encerrado"?"gray":"yellow"}/>
                            <button onClick={()=>{setModal("contrato");setForm({...ct,proLaboreAdvogados:[...ct.proLaboreAdvogados]});}} style={{background:"#f1f5f9",border:"none",borderRadius:6,padding:"4px 10px",cursor:"pointer",fontSize:12}}>✏️</button>
                          </div>
                        </div>

                        {/* grid de informações */}
                        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(180px,1fr))",gap:10,marginBottom:14}}>
                          {ct.fixoMensal>0&&(
                            <div style={{background:"#eff6ff",borderRadius:8,padding:"10px 12px"}}>
                              <div style={{fontSize:10,color:"#1d4ed8",fontWeight:600,marginBottom:2}}>FIXO MENSAL</div>
                              <div style={{fontSize:17,fontWeight:800,color:"#1d4ed8"}}>{fmt(ct.fixoMensal)}</div>
                              <div style={{fontSize:11,color:"#64748b"}}>Venc. dia {ct.diaVencimento}</div>
                            </div>
                          )}
                          {ct.totalParcelas>0&&(
                            <div style={{background:"#f0fdf4",borderRadius:8,padding:"10px 12px"}}>
                              <div style={{fontSize:10,color:"#065f46",fontWeight:600,marginBottom:2}}>PARCELAS</div>
                              <div style={{fontSize:17,fontWeight:800,color:"#065f46"}}>{ct.totalParcelas}x</div>
                              <div style={{fontSize:11,color:"#64748b"}}>Entrada {fmt(ct.parcelaEntrada)} + {ct.totalParcelas-1}x {fmt(ct.parcelaSaldo)}</div>
                            </div>
                          )}
                          {ct.percExito>0&&(
                            <div style={{background:"#fef9c3",borderRadius:8,padding:"10px 12px"}}>
                              <div style={{fontSize:10,color:"#854d0e",fontWeight:600,marginBottom:2}}>ÊXITO</div>
                              <div style={{fontSize:17,fontWeight:800,color:"#854d0e"}}>{ct.percExito}%</div>
                              <div style={{fontSize:11,color:"#64748b"}}>{ct.baseCalculo}</div>
                              <div style={{fontSize:11,color:"#854d0e",fontWeight:600}}>≈ {fmt(exitoPrev)} estimado</div>
                            </div>
                          )}
                          <div style={{background:"#ede9fe",borderRadius:8,padding:"10px 12px"}}>
                            <div style={{fontSize:10,color:"#5b21b6",fontWeight:600,marginBottom:2}}>CAUSA ESTIMADA</div>
                            <div style={{fontSize:17,fontWeight:800,color:"#5b21b6"}}>{fmt(ct.estimativaCausa)}</div>
                            <div style={{fontSize:11,color:"#64748b"}}>Base de cálculo</div>
                          </div>
                          <div style={{background:"#fee2e2",borderRadius:8,padding:"10px 12px"}}>
                            <div style={{fontSize:10,color:"#991b1b",fontWeight:600,marginBottom:2}}>MULTA RESCISÃO</div>
                            <div style={{fontSize:17,fontWeight:800,color:"#991b1b"}}>{ct.multaRescisao}%</div>
                            <div style={{fontSize:11,color:"#64748b"}}>Reajuste: {ct.indiceReajuste}{ct.mesReajuste?` / ${ct.mesReajuste}`:""}</div>
                          </div>
                          {procVinc&&(
                            <div style={{background:"#f8fafc",borderRadius:8,padding:"10px 12px"}}>
                              <div style={{fontSize:10,color:"#374151",fontWeight:600,marginBottom:2}}>RECEBIDO</div>
                              <div style={{fontSize:17,fontWeight:800,color:"#16a34a"}}>{fmt(recebido)}</div>
                              <div style={{fontSize:11,color:"#64748b"}}>deste processo</div>
                            </div>
                          )}
                        </div>

                        {/* pró-labore advogados */}
                        {ct.proLaboreAdvogados?.length>0&&(
                          <div style={{marginBottom:10}}>
                            <div style={{fontSize:11,fontWeight:700,color:"#374151",marginBottom:6,textTransform:"uppercase",letterSpacing:0.4}}>Pró-labore dos Advogados</div>
                            <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                              {ct.proLaboreAdvogados.map((a,i)=>(
                                <div key={i} style={{background:"#f8fafc",border:"1px solid #e2e8f0",borderRadius:8,padding:"6px 12px",fontSize:12,display:"flex",gap:8,alignItems:"center"}}>
                                  <span style={{fontWeight:600}}>{a.nome}</span>
                                  <span style={{background:"#dbeafe",color:"#1e40af",padding:"1px 7px",borderRadius:10,fontWeight:700,fontSize:11}}>{a.percentual}%</span>
                                  {ct.fixoMensal>0&&<span style={{color:"#64748b"}}>= {fmt(ct.fixoMensal*(a.percentual/100))}/mês</span>}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* observações */}
                        {ct.observacoes&&(
                          <div style={{background:"#f8fafc",borderRadius:8,padding:"8px 12px",fontSize:12,color:"#374151",borderLeft:"3px solid #e2e8f0"}}>
                            <span style={{fontWeight:600,color:"#64748b"}}>Obs: </span>{ct.observacoes}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* ── aba PROCESSOS ── */}
              {abaCliente==="processos"&&(
                <div style={{background:"#fff",borderRadius:12,padding:20,boxShadow:"0 1px 4px rgba(0,0,0,0.08)"}}>
                  <h3 style={{fontWeight:700,fontSize:15,margin:"0 0 14px"}}>Processos do Cliente</h3>
                  {cProcs.length===0&&<div style={{color:"#94a3b8",textAlign:"center",padding:24}}>Nenhum processo vinculado.</div>}
                  {cProcs.map(p=>{
                    const rec=lancs.filter(l=>l.processoId===p.id&&l.pago).reduce((s,l)=>s+l.valor,0);
                    const ct=contratos.find(x=>x.processoId===p.id);
                    return (
                      <div key={p.id} style={{border:"1px solid #e2e8f0",borderRadius:10,padding:"12px 16px",marginBottom:10,display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:8}}>
                        <div>
                          <div style={{display:"flex",gap:8,marginBottom:4}}><Badge label={p.tipo} color="blue"/><Badge label={p.status} color={p.status==="Em andamento"?"green":"gray"}/></div>
                          <div style={{fontWeight:600,fontSize:13}}>{p.descricao}</div>
                          <div style={{fontSize:11,color:"#64748b"}}>{p.numero}</div>
                          {ct&&<div style={{fontSize:11,color:"#5b21b6",marginTop:2}}>📄 Contrato: {ct.titulo}</div>}
                        </div>
                        <div style={{textAlign:"right"}}>
                          <div style={{fontSize:12,color:"#64748b"}}>Contrato</div>
                          <div style={{fontWeight:700}}>{fmt(p.valorContrato)}</div>
                          <div style={{fontSize:11,color:"#16a34a",fontWeight:600}}>Recebido: {fmt(rec)}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* ── aba FINANCEIRO ── */}
              {abaCliente==="financeiro"&&(
                <div>
                  <div style={{display:"flex",gap:12,marginBottom:14,flexWrap:"wrap"}}>
                    {[{l:"Total Faturado",v:totalRealizado,bg:"#d1fae5",tc:"#065f46"},{l:"Pendente",v:totalPendente,bg:"#fef9c3",tc:"#854d0e"},{l:"Êxito Estimado",v:cContratos.reduce((s,ct)=>s+(ct.estimativaCausa*(ct.percExito/100)),0),bg:"#ede9fe",tc:"#5b21b6"}].map(k=>(
                      <div key={k.l} style={{background:k.bg,borderRadius:10,padding:"12px 16px",flex:1,minWidth:140}}>
                        <div style={{fontSize:11,fontWeight:600,color:k.tc,marginBottom:4}}>{k.l}</div>
                        <div style={{fontSize:20,fontWeight:800,color:k.tc}}>{fmt(k.v)}</div>
                      </div>
                    ))}
                  </div>
                  <div style={{background:"#fff",borderRadius:12,padding:16,boxShadow:"0 1px 4px rgba(0,0,0,0.08)",overflowX:"auto"}}>
                    <h3 style={{fontWeight:700,fontSize:14,margin:"0 0 12px"}}>Histórico de Recebimentos</h3>
                    <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
                      <thead><tr>{["Data","Descrição","Conta","Valor","Status"].map(h=><th key={h} style={TH}>{h}</th>)}</tr></thead>
                      <tbody>
                        {cLancs.length===0&&<tr><td colSpan={5} style={{padding:20,textAlign:"center",color:"#94a3b8"}}>Sem lançamentos.</td></tr>}
                        {cLancs.map(l=>(
                          <tr key={l.id} style={{borderBottom:"1px solid #f1f5f9"}}>
                            <td style={TD({color:"#64748b"})}>{fmtDate(l.data)}</td>
                            <td style={TD({fontWeight:500})}>{l.descricao}</td>
                            <td style={TD()}><ContaBadge contaId={l.conta}/></td>
                            <td style={TD({fontWeight:700,color:"#16a34a"})}>+{fmt(l.valor)}</td>
                            <td style={TD()}><Badge label={l.pago?"Recebido":"Pendente"} color={l.pago?"green":"yellow"}/></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </div>

      {/* ═══ MODAL DESPESA ═══ */}
      {modal==="despesa"&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:100}}>
          <div style={{background:"#fff",borderRadius:14,padding:24,width:400,maxWidth:"95vw",boxShadow:"0 8px 32px rgba(0,0,0,0.18)",maxHeight:"90vh",overflowY:"auto"}}>
            <h3 style={{fontWeight:700,fontSize:16,marginBottom:16}}>Nova Despesa</h3>
            <div style={{display:"flex",flexDirection:"column",gap:11}}>
              {[
                {l:"Tipo",k:"tipo",type:"select",opts:DESP_TIPOS.map(t=>[t,t])},
                {l:"Categoria",k:"categoria",type:"select",opts:(CATS[form.tipo]||[]).map(c=>[c,c])},
                {l:"Data",k:"data",type:"date"},
                {l:"Descrição",k:"descricao",type:"text",ph:"Descrição"},
                {l:"Conta Bancária",k:"conta",type:"select",opts:CONTAS.map(c=>[c.id,`${c.logo} ${c.nome}`])},
                ...(form.tipo==="Retirada de Advogado"||form.tipo==="Salário CLT"?[{l:"Responsável",k:"responsavel",type:"text",ph:"Nome"}]:[]),
                {l:"Valor (R$)",k:"valor",type:"number",ph:"0,00"},
                {l:"Status",k:"pago",type:"select",opts:[["false","Pendente"],["true","Paga"]]},
              ].map(f=>(
                <div key={f.k}>
                  <label style={{fontSize:11,fontWeight:600,color:"#374151"}}>{f.l}</label>
                  {f.type==="select"?(
                    <select style={inp} value={form[f.k]||""} onChange={e=>setForm(p=>({...p,[f.k]:e.target.value,...(f.k==="tipo"?{categoria:""}:{})}))}>
                      <option value="">Selecione…</option>
                      {(f.opts||[]).map(([v,l])=><option key={v} value={v}>{l}</option>)}
                    </select>
                  ):(
                    <input type={f.type} style={inp} placeholder={f.ph||""} value={form[f.k]||""} onChange={e=>setForm(p=>({...p,[f.k]:e.target.value}))}/>
                  )}
                </div>
              ))}
            </div>
            <div style={{display:"flex",gap:8,marginTop:16}}>
              <button style={{...blue,flex:1}} onClick={salvarDespesa}>Salvar</button>
              <button style={{background:"#f1f5f9",color:"#374151",border:"none",borderRadius:8,padding:"8px 14px",cursor:"pointer",fontWeight:600}} onClick={()=>{setModal(null);setForm({});}}>Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ MODAL RECEITA ═══ */}
      {modal==="receita"&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:100}}>
          <div style={{background:"#fff",borderRadius:14,padding:24,width:400,maxWidth:"95vw",boxShadow:"0 8px 32px rgba(0,0,0,0.18)",maxHeight:"90vh",overflowY:"auto"}}>
            <h3 style={{fontWeight:700,fontSize:16,marginBottom:16}}>Nova Receita</h3>
            <div style={{display:"flex",flexDirection:"column",gap:11}}>
              {[
                {l:"Data",k:"data",type:"date"},
                {l:"Descrição",k:"descricao",type:"text",ph:"Descrição"},
                {l:"Cliente",k:"clienteId",type:"select",opts:clientes.map(c=>[c.id,c.nome])},
                {l:"Processo",k:"processoId",type:"select",opts:processos.filter(p=>!form.clienteId||p.clienteId===parseInt(form.clienteId)).map(p=>[p.id,p.numero.slice(0,26)+"…"])},
                {l:"Categoria",k:"categoria",type:"select",opts:CATEGORIAS.map(c=>[c,c])},
                {l:"Conta Bancária",k:"conta",type:"select",opts:CONTAS.map(c=>[c.id,`${c.logo} ${c.nome}`])},
                {l:"Valor (R$)",k:"valor",type:"number",ph:"0,00"},
                {l:"Status",k:"pago",type:"select",opts:[["false","Pendente"],["true","Recebido"]]},
              ].map(f=>(
                <div key={f.k}>
                  <label style={{fontSize:11,fontWeight:600,color:"#374151"}}>{f.l}</label>
                  {f.type==="select"?(
                    <select style={inp} value={form[f.k]||""} onChange={e=>setForm(p=>({...p,[f.k]:e.target.value}))}>
                      <option value="">Selecione…</option>
                      {(f.opts||[]).map(([v,l])=><option key={v} value={v}>{l}</option>)}
                    </select>
                  ):(
                    <input type={f.type} style={inp} placeholder={f.ph||""} value={form[f.k]||""} onChange={e=>setForm(p=>({...p,[f.k]:e.target.value}))}/>
                  )}
                </div>
              ))}
            </div>
            <div style={{display:"flex",gap:8,marginTop:16}}>
              <button style={{...blue,flex:1}} onClick={salvarReceita}>Salvar</button>
              <button style={{background:"#f1f5f9",color:"#374151",border:"none",borderRadius:8,padding:"8px 14px",cursor:"pointer",fontWeight:600}} onClick={()=>{setModal(null);setForm({});}}>Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ MODAL PROCESSO ═══ */}
      {modal==="processo"&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:100}}>
          <div style={{background:"#fff",borderRadius:14,padding:24,width:460,maxWidth:"95vw",boxShadow:"0 8px 32px rgba(0,0,0,0.18)",maxHeight:"92vh",overflowY:"auto"}}>
            <h3 style={{fontWeight:700,fontSize:16,marginBottom:16}}>{form.id?"Editar Caso":"Novo Caso"}</h3>
            <div style={{display:"flex",flexDirection:"column",gap:11}}>
              {[
                {l:"Número do Processo",k:"numero",ph:"0000000-00.0000.0.00.0000"},
                {l:"Cliente",k:"clienteId",type:"select",opts:clientes.map(c=>[c.id,c.nome])},
                {l:"Tipo",k:"tipo",type:"select",opts:TIPOS_PROC.map(t=>[t,t])},
                {l:"Descrição",k:"descricao",ph:"Descrição do caso"},
                {l:"Advogado Responsável",k:"advogado",type:"select",opts:ADVOGADOS.map(a=>[a,a])},
                {l:"Status",k:"status",type:"select",opts:STATUS_LIST.map(s=>[s,s])},
                {l:"Valor do Contrato (R$)",k:"valorContrato",type:"number",ph:"0,00"},
                {l:"Prazo / Próxima Audiência",k:"prazo",type:"date"},
                {l:"Vara / Tribunal",k:"vara",ph:"Ex: 3ª Vara Cível – TJSP"},
                {l:"Observações",k:"observacoes",ph:"Notas internas sobre o caso"},
              ].map(f=>(
                <div key={f.k}>
                  <label style={{fontSize:11,fontWeight:600,color:"#374151"}}>{f.l}</label>
                  {f.type==="select"?(
                    <select style={inp} value={form[f.k]||""} onChange={e=>setForm(p=>({...p,[f.k]:e.target.value}))}>
                      <option value="">Selecione…</option>
                      {(f.opts||[]).map(([v,l])=><option key={v} value={v}>{l}</option>)}
                    </select>
                  ):(
                    <input type={f.type||"text"} style={inp} placeholder={f.ph||""} value={form[f.k]||""} onChange={e=>setForm(p=>({...p,[f.k]:e.target.value}))}/>
                  )}
                </div>
              ))}
            </div>
            <div style={{display:"flex",gap:8,marginTop:16}}>
              <button style={{...blue,flex:1}} onClick={()=>{
                const novo={...form,id:form.id||Date.now(),clienteId:parseInt(form.clienteId),valorContrato:parseFloat(form.valorContrato)||0};
                if(form.id) setProcessos(p=>p.map(x=>x.id===form.id?novo:x));
                else setProcessos(p=>[...p,novo]);
                setModal(null);setForm({});
              }}>Salvar</button>
              <button style={{background:"#f1f5f9",color:"#374151",border:"none",borderRadius:8,padding:"8px 14px",cursor:"pointer",fontWeight:600}} onClick={()=>{setModal(null);setForm({});}}>Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ MODAL CLIENTE ═══ */}
      {modal==="cliente"&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:100}}>
          <div style={{background:"#fff",borderRadius:14,padding:24,width:400,maxWidth:"95vw",boxShadow:"0 8px 32px rgba(0,0,0,0.18)",maxHeight:"90vh",overflowY:"auto"}}>
            <h3 style={{fontWeight:700,fontSize:16,marginBottom:16}}>{form.id?"Editar Cliente":"Novo Cliente"}</h3>
            <div style={{display:"flex",flexDirection:"column",gap:11}}>
              {[{l:"Nome / Razão Social",k:"nome",ph:"Nome"},{l:"CPF / CNPJ",k:"cpfCnpj",ph:"000.000.000-00"},{l:"E-mail",k:"email",ph:"email@cliente.com",type:"email"},{l:"Telefone",k:"telefone",ph:"(11) 99999-9999"},{l:"Endereço",k:"endereco",ph:"Rua, número – Cidade"}].map(f=>(
                <div key={f.k}>
                  <label style={{fontSize:11,fontWeight:600,color:"#374151"}}>{f.l}</label>
                  <input type={f.type||"text"} style={inp} placeholder={f.ph} value={form[f.k]||""} onChange={e=>setForm(p=>({...p,[f.k]:e.target.value}))}/>
                </div>
              ))}
            </div>
            <div style={{display:"flex",gap:8,marginTop:16}}>
              <button style={{...blue,flex:1}} onClick={()=>{
                if(form.id){setClientes(p=>p.map(c=>c.id===form.id?{...form}:c));setClienteSel({...form});}
                else setClientes(p=>[...p,{...form,id:Date.now()}]);
                setModal(null);setForm({});
              }}>Salvar</button>
              <button style={{background:"#f1f5f9",color:"#374151",border:"none",borderRadius:8,padding:"8px 14px",cursor:"pointer",fontWeight:600}} onClick={()=>{setModal(null);setForm({});}}>Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ MODAL CONTRATO ═══ */}
      {modal==="contrato"&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:100}}>
          <div style={{background:"#fff",borderRadius:14,padding:24,width:520,maxWidth:"96vw",boxShadow:"0 8px 32px rgba(0,0,0,0.18)",maxHeight:"92vh",overflowY:"auto"}}>
            <h3 style={{fontWeight:700,fontSize:16,marginBottom:16}}>{form.id?"Editar Contrato":"Novo Contrato de Honorários"}</h3>

            {/* Seção: identificação */}
            <div style={{fontSize:11,fontWeight:700,color:"#64748b",textTransform:"uppercase",letterSpacing:0.5,marginBottom:8}}>Identificação</div>
            <div style={{display:"flex",flexDirection:"column",gap:10,marginBottom:16}}>
              <div><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Título do Contrato</label><input style={inp} placeholder="Ex: Contrato Cível – Alpha" value={form.titulo||""} onChange={e=>setForm(p=>({...p,titulo:e.target.value}))}/></div>
              <div style={{display:"flex",gap:10}}>
                <div style={{flex:1}}><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Modelo</label>
                  <select style={inp} value={form.modelo||"Misto (fixo + êxito)"} onChange={e=>setForm(p=>({...p,modelo:e.target.value}))}>
                    {MODELOS_HON.map(m=><option key={m}>{m}</option>)}
                  </select>
                </div>
                <div style={{flex:1}}><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Status</label>
                  <select style={inp} value={form.status||"Ativo"} onChange={e=>setForm(p=>({...p,status:e.target.value}))}>
                    {STATUS_CONTR.map(s=><option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div style={{display:"flex",gap:10}}>
                <div style={{flex:1}}><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Processo vinculado (opcional)</label>
                  <select style={inp} value={form.processoId||""} onChange={e=>setForm(p=>({...p,processoId:parseInt(e.target.value)||null}))}>
                    <option value="">Contrato geral do cliente</option>
                    {processos.filter(p=>p.clienteId===form.clienteId).map(p=><option key={p.id} value={p.id}>{p.numero.slice(0,28)}… – {p.descricao}</option>)}
                  </select>
                </div>
              </div>
            </div>

            {/* Seção: datas */}
            <div style={{fontSize:11,fontWeight:700,color:"#64748b",textTransform:"uppercase",letterSpacing:0.5,marginBottom:8}}>Datas</div>
            <div style={{display:"flex",gap:10,marginBottom:16,flexWrap:"wrap"}}>
              {[{l:"Data de Assinatura",k:"dataAssinatura"},{l:"Início da Vigência",k:"dataVigenciaInicio"},{l:"Fim da Vigência",k:"dataVigenciaFim"}].map(f=>(
                <div key={f.k} style={{flex:1,minWidth:140}}>
                  <label style={{fontSize:11,fontWeight:600,color:"#374151"}}>{f.l}</label>
                  <input type="date" style={inp} value={form[f.k]||""} onChange={e=>setForm(p=>({...p,[f.k]:e.target.value}))}/>
                </div>
              ))}
            </div>

            {/* Seção: fixo mensal */}
            <div style={{fontSize:11,fontWeight:700,color:"#1d4ed8",textTransform:"uppercase",letterSpacing:0.5,marginBottom:8,background:"#eff6ff",padding:"4px 8px",borderRadius:6}}>Fixo Mensal</div>
            <div style={{display:"flex",gap:10,marginBottom:16}}>
              <div style={{flex:1}}><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Valor Mensal (R$)</label><input type="number" style={inp} placeholder="0,00" value={form.fixoMensal||""} onChange={e=>setForm(p=>({...p,fixoMensal:parseFloat(e.target.value)||0}))}/></div>
              <div style={{flex:1}}><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Dia de Vencimento</label><input type="number" style={inp} placeholder="10" min="1" max="31" value={form.diaVencimento||""} onChange={e=>setForm(p=>({...p,diaVencimento:parseInt(e.target.value)||10}))}/></div>
            </div>

            {/* Seção: parcelas */}
            <div style={{fontSize:11,fontWeight:700,color:"#065f46",textTransform:"uppercase",letterSpacing:0.5,marginBottom:8,background:"#f0fdf4",padding:"4px 8px",borderRadius:6}}>Parcelas</div>
            <div style={{display:"flex",gap:10,marginBottom:16,flexWrap:"wrap"}}>
              <div style={{flex:1,minWidth:120}}><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Nº de Parcelas</label><input type="number" style={inp} placeholder="0" min="0" value={form.totalParcelas||""} onChange={e=>setForm(p=>({...p,totalParcelas:parseInt(e.target.value)||0}))}/></div>
              <div style={{flex:1,minWidth:120}}><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Valor Entrada (R$)</label><input type="number" style={inp} placeholder="0,00" value={form.parcelaEntrada||""} onChange={e=>setForm(p=>({...p,parcelaEntrada:parseFloat(e.target.value)||0}))}/></div>
              <div style={{flex:1,minWidth:120}}><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Valor Demais Parcelas (R$)</label><input type="number" style={inp} placeholder="0,00" value={form.parcelaSaldo||""} onChange={e=>setForm(p=>({...p,parcelaSaldo:parseFloat(e.target.value)||0}))}/></div>
            </div>

            {/* Seção: êxito */}
            <div style={{fontSize:11,fontWeight:700,color:"#854d0e",textTransform:"uppercase",letterSpacing:0.5,marginBottom:8,background:"#fef9c3",padding:"4px 8px",borderRadius:6}}>Honorários de Êxito</div>
            <div style={{display:"flex",gap:10,marginBottom:16,flexWrap:"wrap"}}>
              <div style={{flex:1,minWidth:100}}><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>% de Êxito</label><input type="number" style={inp} placeholder="0" min="0" max="100" value={form.percExito||""} onChange={e=>setForm(p=>({...p,percExito:parseFloat(e.target.value)||0}))}/></div>
              <div style={{flex:2,minWidth:160}}><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Base de Cálculo</label><input style={inp} placeholder="Ex: Valor da condenação" value={form.baseCalculo||""} onChange={e=>setForm(p=>({...p,baseCalculo:e.target.value}))}/></div>
              <div style={{flex:1,minWidth:120}}><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Estimativa da Causa (R$)</label><input type="number" style={inp} placeholder="0,00" value={form.estimativaCausa||""} onChange={e=>setForm(p=>({...p,estimativaCausa:parseFloat(e.target.value)||0}))}/></div>
            </div>
            {(form.percExito>0&&form.estimativaCausa>0)&&(
              <div style={{background:"#fef9c3",borderRadius:8,padding:"8px 12px",fontSize:12,marginBottom:16,color:"#854d0e",fontWeight:600}}>
                Êxito estimado: {fmt((form.estimativaCausa||0)*(form.percExito/100))}
              </div>
            )}

            {/* Seção: pró-labore */}
            <div style={{fontSize:11,fontWeight:700,color:"#5b21b6",textTransform:"uppercase",letterSpacing:0.5,marginBottom:8,background:"#ede9fe",padding:"4px 8px",borderRadius:6}}>Pró-labore dos Advogados</div>
            <div style={{marginBottom:16}}>
              {(form.proLaboreAdvogados||[]).map((a,i)=>(
                <div key={i} style={{display:"flex",gap:8,marginBottom:8,alignItems:"center"}}>
                  <input style={{...inp,flex:2}} placeholder="Nome do advogado" value={a.nome} onChange={e=>setForm(p=>({...p,proLaboreAdvogados:p.proLaboreAdvogados.map((x,j)=>j===i?{...x,nome:e.target.value}:x)}))}/>
                  <div style={{flex:1,display:"flex",alignItems:"center",gap:4}}>
                    <input type="number" style={{...inp}} placeholder="%" min="0" max="100" value={a.percentual} onChange={e=>setForm(p=>({...p,proLaboreAdvogados:p.proLaboreAdvogados.map((x,j)=>j===i?{...x,percentual:parseFloat(e.target.value)||0}:x)}))}/>
                    <span style={{fontSize:12,color:"#64748b"}}>%</span>
                  </div>
                  {(form.proLaboreAdvogados||[]).length>1&&<button onClick={()=>setForm(p=>({...p,proLaboreAdvogados:p.proLaboreAdvogados.filter((_,j)=>j!==i)}))} style={{background:"#fee2e2",color:"#991b1b",border:"none",borderRadius:6,padding:"6px 8px",cursor:"pointer",fontSize:12}}>✕</button>}
                </div>
              ))}
              <button onClick={()=>setForm(p=>({...p,proLaboreAdvogados:[...(p.proLaboreAdvogados||[]),{nome:"",percentual:0}]}))} style={{background:"#f1f5f9",border:"none",borderRadius:6,padding:"5px 12px",cursor:"pointer",fontSize:12,color:"#374151"}}>+ Adicionar advogado</button>
              {(()=>{ const tot=(form.proLaboreAdvogados||[]).reduce((s,a)=>s+(a.percentual||0),0); return tot!==100&&tot>0?<span style={{fontSize:11,color:"#dc2626",marginLeft:8}}>⚠ Total: {tot}% (deve somar 100%)</span>:null; })()}
            </div>

            {/* Seção: rescisão e reajuste */}
            <div style={{fontSize:11,fontWeight:700,color:"#991b1b",textTransform:"uppercase",letterSpacing:0.5,marginBottom:8,background:"#fee2e2",padding:"4px 8px",borderRadius:6}}>Rescisão e Reajuste</div>
            <div style={{display:"flex",gap:10,marginBottom:16,flexWrap:"wrap"}}>
              <div style={{flex:1,minWidth:120}}><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Multa por Rescisão (%)</label><input type="number" style={inp} placeholder="10" value={form.multaRescisao||""} onChange={e=>setForm(p=>({...p,multaRescisao:parseFloat(e.target.value)||0}))}/></div>
              <div style={{flex:1,minWidth:130}}><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Índice de Reajuste</label>
                <select style={inp} value={form.indiceReajuste||"IGPM"} onChange={e=>setForm(p=>({...p,indiceReajuste:e.target.value}))}>
                  {INDICES_REA.map(i=><option key={i}>{i}</option>)}
                </select>
              </div>
              <div style={{flex:1,minWidth:120}}><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Mês do Reajuste</label><input style={inp} placeholder="Ex: Janeiro" value={form.mesReajuste||""} onChange={e=>setForm(p=>({...p,mesReajuste:e.target.value}))}/></div>
            </div>

            {/* Observações */}
            <div><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Observações</label>
              <textarea style={{...inp,height:64,resize:"vertical"}} placeholder="Cláusulas especiais, observações..." value={form.observacoes||""} onChange={e=>setForm(p=>({...p,observacoes:e.target.value}))}></textarea>
            </div>

            <div style={{display:"flex",gap:8,marginTop:16}}>
              <button style={{...blue,flex:1}} onClick={()=>{
                const novo={...form,id:form.id||Date.now(),clienteId:form.clienteId||clienteSel?.id};
                if(form.id) setContratos(p=>p.map(c=>c.id===form.id?novo:c));
                else setContratos(p=>[...p,novo]);
                setModal(null);setForm({});
              }}>Salvar Contrato</button>
              <button style={{background:"#f1f5f9",color:"#374151",border:"none",borderRadius:8,padding:"8px 14px",cursor:"pointer",fontWeight:600}} onClick={()=>{setModal(null);setForm({});}}>Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ MODAL NF-e ═══ */}
      {modal==="nfe"&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:100}}>
          <div style={{background:"#fff",borderRadius:14,padding:24,width:480,maxWidth:"96vw",boxShadow:"0 8px 32px rgba(0,0,0,0.18)",maxHeight:"92vh",overflowY:"auto"}}>
            <h3 style={{fontWeight:700,fontSize:16,marginBottom:16}}>{form.id?"Editar NF-e":"Nova NF-e"}</h3>
            <div style={{display:"flex",flexDirection:"column",gap:11}}>
              <div style={{display:"flex",gap:10}}>
                <div style={{flex:2}}><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Número</label><input style={inp} placeholder="000.001.001" value={form.numero||""} onChange={e=>setForm(p=>({...p,numero:e.target.value}))}/></div>
                <div style={{flex:1}}><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Série</label><input style={inp} placeholder="1" value={form.serie||""} onChange={e=>setForm(p=>({...p,serie:e.target.value}))}/></div>
              </div>
              <div><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Cliente</label>
                <select style={inp} value={form.clienteId||""} onChange={e=>setForm(p=>({...p,clienteId:parseInt(e.target.value)||null}))}>
                  <option value="">Selecione…</option>
                  {clientes.map(c=><option key={c.id} value={c.id}>{c.nome}</option>)}
                </select>
              </div>
              <div><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Processos vinculados</label>
                <div style={{display:"flex",gap:6,flexWrap:"wrap",padding:"8px",border:"1px solid #d1d5db",borderRadius:8,minHeight:40}}>
                  {processos.filter(p=>!form.clienteId||p.clienteId===form.clienteId).map(p=>{
                    const sel=(form.processos||[]).includes(p.id);
                    return <button key={p.id} type="button" onClick={()=>setForm(f=>({...f,processos:sel?(f.processos||[]).filter(x=>x!==p.id):[...(f.processos||[]),p.id]}))} style={{background:sel?"#1d4ed8":"#f1f5f9",color:sel?"#fff":"#374151",border:"none",borderRadius:6,padding:"3px 10px",cursor:"pointer",fontSize:11,fontWeight:sel?700:400}}>{p.numero.slice(0,16)}…</button>;
                  })}
                  {processos.filter(p=>!form.clienteId||p.clienteId===form.clienteId).length===0&&<span style={{fontSize:11,color:"#94a3b8"}}>Selecione um cliente primeiro</span>}
                </div>
              </div>
              <div style={{display:"flex",gap:10}}>
                <div style={{flex:1}}><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Data de Emissão</label><input type="date" style={inp} value={form.dataEmissao||""} onChange={e=>setForm(p=>({...p,dataEmissao:e.target.value}))}/></div>
                <div style={{flex:1}}><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Data de Vencimento</label><input type="date" style={inp} value={form.dataVencimento||""} onChange={e=>setForm(p=>({...p,dataVencimento:e.target.value}))}/></div>
              </div>
              <div style={{display:"flex",gap:10}}>
                <div style={{flex:1}}><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Valor Total (R$)</label><input type="number" style={inp} placeholder="0,00" value={form.valor||""} onChange={e=>setForm(p=>({...p,valor:parseFloat(e.target.value)||0,iss:parseFloat(((parseFloat(e.target.value)||0)*0.05).toFixed(2))}))}/></div>
                <div style={{flex:1}}><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>ISS retido (R$)</label><input type="number" style={inp} value={form.iss||""} onChange={e=>setForm(p=>({...p,iss:parseFloat(e.target.value)||0}))}/></div>
              </div>
              {form.valor>0&&<div style={{background:"#f0fdf4",borderRadius:8,padding:"7px 12px",fontSize:12,color:"#065f46",fontWeight:600}}>Valor líquido: {fmt((form.valor||0)-(form.iss||0))} · ISS calculado automaticamente (5%)</div>}
              <div><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Descrição dos Serviços</label><textarea style={{...inp,height:60,resize:"vertical"}} placeholder="Ex: Honorários advocatícios referentes a…" value={form.descricao||""} onChange={e=>setForm(p=>({...p,descricao:e.target.value}))}></textarea></div>
              <div><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Chave de Acesso (44 dígitos)</label><input style={{...inp,fontFamily:"monospace",fontSize:11}} placeholder="00000000000000000000000000000000000000000000" value={form.chaveAcesso||""} onChange={e=>setForm(p=>({...p,chaveAcesso:e.target.value}))}/></div>
              <div><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Status</label>
                <select style={inp} value={form.status||"Pendente"} onChange={e=>setForm(p=>({...p,status:e.target.value}))}>
                  {STATUS_NFE.map(s=><option key={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div style={{display:"flex",gap:8,marginTop:16}}>
              <button style={{...blue,flex:1}} onClick={()=>{
                const nova={...form,id:form.id||Date.now(),valor:parseFloat(form.valor)||0,iss:parseFloat(form.iss)||0,processos:form.processos||[]};
                if(form.id) setNfes(p=>p.map(n=>n.id===form.id?nova:n));
                else setNfes(p=>[...p,nova]);
                setModal(null);setForm({});
              }}>Salvar NF-e</button>
              <button style={{background:"#f1f5f9",color:"#374151",border:"none",borderRadius:8,padding:"8px 14px",cursor:"pointer",fontWeight:600}} onClick={()=>{setModal(null);setForm({});}}>Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ MODAL NOTA DE DÉBITO ═══ */}
      {modal==="nd"&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:100}}>
          <div style={{background:"#fff",borderRadius:14,padding:24,width:460,maxWidth:"96vw",boxShadow:"0 8px 32px rgba(0,0,0,0.18)",maxHeight:"92vh",overflowY:"auto"}}>
            <h3 style={{fontWeight:700,fontSize:16,marginBottom:4}}>{form.id?"Editar Nota de Débito":"Nova Nota de Débito"}</h3>
            <p style={{fontSize:12,color:"#64748b",marginBottom:16}}>Estorno ou reversão de lançamento vinculado a cliente e processo</p>
            <div style={{display:"flex",flexDirection:"column",gap:11}}>
              <div style={{display:"flex",gap:10}}>
                <div style={{flex:1}}><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Número</label><input style={inp} placeholder="ND-001" value={form.numero||""} onChange={e=>setForm(p=>({...p,numero:e.target.value}))}/></div>
                <div style={{flex:1}}><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Data de Emissão</label><input type="date" style={inp} value={form.dataEmissao||""} onChange={e=>setForm(p=>({...p,dataEmissao:e.target.value}))}/></div>
              </div>
              <div><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Cliente</label>
                <select style={inp} value={form.clienteId||""} onChange={e=>setForm(p=>({...p,clienteId:parseInt(e.target.value)||null,processoId:null}))}>
                  <option value="">Selecione…</option>
                  {clientes.map(c=><option key={c.id} value={c.id}>{c.nome}</option>)}
                </select>
              </div>
              <div><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Processo</label>
                <select style={inp} value={form.processoId||""} onChange={e=>setForm(p=>({...p,processoId:parseInt(e.target.value)||null}))}>
                  <option value="">Selecione…</option>
                  {processos.filter(p=>!form.clienteId||p.clienteId===form.clienteId).map(p=><option key={p.id} value={p.id}>{p.numero.slice(0,30)}… — {p.descricao}</option>)}
                </select>
              </div>
              <div><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Motivo</label>
                <select style={inp} value={form.motivo||""} onChange={e=>setForm(p=>({...p,motivo:e.target.value}))}>
                  <option value="">Selecione…</option>
                  {MOTIVOS_ND.map(m=><option key={m}>{m}</option>)}
                </select>
              </div>
              {/* Lançamento original para estorno */}
              {form.clienteId&&(
                <div><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Lançamento original a estornar (opcional)</label>
                  <select style={inp} value={form.lancamentoOrigId||""} onChange={e=>{
                    const lid=parseInt(e.target.value)||null;
                    const lanc=lancs.find(l=>l.id===lid);
                    setForm(p=>({...p,lancamentoOrigId:lid,valor:lanc?lanc.valor:p.valor,descricao:lanc?`Estorno de: ${lanc.descricao}`:p.descricao}));
                  }}>
                    <option value="">Sem vínculo direto</option>
                    {lancs.filter(l=>l.clienteId===form.clienteId&&(!form.processoId||l.processoId===form.processoId)).map(l=><option key={l.id} value={l.id}>{fmtDate(l.data)} — {l.descricao} ({fmt(l.valor)})</option>)}
                  </select>
                </div>
              )}
              <div><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Valor do Estorno (R$)</label><input type="number" style={inp} placeholder="0,00" value={form.valor||""} onChange={e=>setForm(p=>({...p,valor:parseFloat(e.target.value)||0}))}/></div>
              <div><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Descrição</label><textarea style={{...inp,height:56,resize:"vertical"}} placeholder="Descreva o motivo do estorno…" value={form.descricao||""} onChange={e=>setForm(p=>({...p,descricao:e.target.value}))}></textarea></div>
              <div><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Status</label>
                <select style={inp} value={form.status||"Emitida"} onChange={e=>setForm(p=>({...p,status:e.target.value}))}>
                  {STATUS_ND.map(s=><option key={s}>{s}</option>)}
                </select>
              </div>
              <div><label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Observações</label><input style={inp} placeholder="Observações internas…" value={form.observacoes||""} onChange={e=>setForm(p=>({...p,observacoes:e.target.value}))}/></div>
            </div>
            <div style={{display:"flex",gap:8,marginTop:16}}>
              <button style={{...blue,flex:1}} onClick={()=>{
                const nova={...form,id:form.id||Date.now(),numero:form.numero||`ND-${String(nds.length+1).padStart(3,"0")}`,valor:parseFloat(form.valor)||0,clienteId:parseInt(form.clienteId)||null,processoId:parseInt(form.processoId)||null};
                if(form.id) setNds(p=>p.map(n=>n.id===form.id?nova:n));
                else setNds(p=>[...p,nova]);
                setModal(null);setForm({});
              }}>Salvar Nota de Débito</button>
              <button style={{background:"#f1f5f9",color:"#374151",border:"none",borderRadius:8,padding:"8px 14px",cursor:"pointer",fontWeight:600}} onClick={()=>{setModal(null);setForm({});}}>Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ MODAL EDITAR PROJEÇÃO POR CONTA ═══ */}
      {editProj&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:100}}>
          <div style={{background:"#fff",borderRadius:14,padding:24,width:380,maxWidth:"95vw",boxShadow:"0 8px 32px rgba(0,0,0,0.18)"}}>
            {(()=>{
              const c=contaInfo(editProj.contaId);
              const [ano,m]=editProj.proj.mes.split("-");
              const cv=editProj.proj[editProj.contaId]||{rec:0,desp:0};
              return <>
                <h3 style={{fontWeight:700,fontSize:16,marginBottom:3}}>Editar Projeção</h3>
                <p style={{fontSize:12,color:"#64748b",marginBottom:16}}>{c.logo} {c.nome} · {MESES[parseInt(m)-1]}/{ano}</p>
                <div style={{display:"flex",flexDirection:"column",gap:12}}>
                  <div>
                    <label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Receita Esperada (R$)</label>
                    <input type="number" style={inp} value={cv.rec} onChange={e=>setEditProj(ep=>({...ep,proj:{...ep.proj,[ep.contaId]:{...ep.proj[ep.contaId],rec:parseFloat(e.target.value)||0}}}))}/>
                  </div>
                  <div>
                    <label style={{fontSize:11,fontWeight:600,color:"#374151"}}>Despesa Esperada (R$)</label>
                    <input type="number" style={inp} value={cv.desp} onChange={e=>setEditProj(ep=>({...ep,proj:{...ep.proj,[ep.contaId]:{...ep.proj[ep.contaId],desp:parseFloat(e.target.value)||0}}}))}/>
                  </div>
                  <div style={{background:c.bg,borderRadius:8,padding:"9px 12px",fontSize:13}}>
                    <span style={{color:"#64748b"}}>Líquido: </span>
                    <span style={{fontWeight:700,color:c.cor}}>{fmt(cv.rec-cv.desp)}</span>
                  </div>
                </div>
                <div style={{display:"flex",gap:8,marginTop:16}}>
                  <button style={{...blue,flex:1}} onClick={()=>{setProjs(p=>p.map(x=>x.mes===editProj.proj.mes?editProj.proj:x));setEditProj(null);}}>Salvar</button>
                  <button style={{background:"#f1f5f9",color:"#374151",border:"none",borderRadius:8,padding:"8px 14px",cursor:"pointer",fontWeight:600}} onClick={()=>setEditProj(null)}>Cancelar</button>
                </div>
              </>;
            })()}
          </div>
        </div>
      )}
      </div>
    </div>
    </div>
  );
}
}
