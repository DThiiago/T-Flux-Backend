import { PrismaClient, TerminalStatus, TerminalEventType } from '@prisma/client';

export async function seedTerminals(tx: any) {
  console.log('🌱 Seeding Terminals...');

  const now = new Date();
  const m  = (min: number)  => new Date(now.getTime() - min  * 60 * 1000);
  const h  = (hours: number) => new Date(now.getTime() - hours * 60 * 60 * 1000);
  const d  = (days: number)  => new Date(now.getTime() - days  * 24 * 60 * 60 * 1000);

  const admin = await tx.user.findFirst({ where: { email: 'admin@tflux.com' } });

  const terminals = [
    // ─── 1. ONLINE — conectado há 2 minutos ──────────────────────────────────
    {
      data: {
        identificador: 'POS001',
        status: TerminalStatus.ONLINE,
        fabricante: 'Ingenico',
        modelo: 'Move5000',
        serialNumber: 'A94HF8821',
        patrimonio: 'PAT-1001',
        merchantId: 'M-59238',
        estabelecimento: 'DETRAN PI — Matriz',
        cidade: 'Teresina', estado: 'PI',
        endereco: 'Av. Gil Martins, 2000',
        localizacao: 'Recepção Principal',
        firmwareVersion: '4.12.1', appVersion: 'POS 5.8.2',
        chipOperadora: 'Claro', chipNumero: '8955001234567890123',
        imei: '357982000112233', iccid: '89551000100000000001',
        macAddress: '84:5A:4B:11:FF:22', ipAddress: '192.168.1.15',
        nivelSinal: 5, nivelBateria: 96, temperatura: 32.5,
        latitude: -5.1023, longitude: -42.8021,
        ultimaConexao: m(2),
        expedienteInicio: '08:00', expedienteFim: '18:00',
        observacoes: 'Terminal principal da unidade. Operação normal.',
      },
      eventos: [
        { evento: TerminalEventType.ALTERACAO_MANUAL, descricao: 'Terminal configurado e registrado', createdAt: d(60) },
        { evento: TerminalEventType.FIRMWARE_ATUALIZADO, descricao: 'Firmware atualizado para 4.12.1', createdAt: d(30) },
        { evento: TerminalEventType.ONLINE, descricao: 'Terminal online — conexão estável', createdAt: d(1) },
        { evento: TerminalEventType.HEARTBEAT, descricao: 'Sinal: 5/5 | Bateria: 96% | IP: 192.168.1.15', createdAt: m(2) },
      ],
      vendas: 22,
    },

    // ─── 2. ONLINE — operação normal ─────────────────────────────────────────
    {
      data: {
        identificador: 'POS004',
        status: TerminalStatus.ONLINE,
        fabricante: 'Verifone',
        modelo: 'VX690',
        serialNumber: 'VX690-K7821',
        patrimonio: 'PAT-1004',
        merchantId: 'M-59241',
        estabelecimento: 'DETRAN PI — Auto Mall',
        cidade: 'Teresina', estado: 'PI',
        endereco: 'Av. Raul Lopes, 1500',
        localizacao: 'Caixa 01',
        firmwareVersion: '3.45.0', appVersion: 'POS 5.7.0',
        chipOperadora: 'Oi', chipNumero: '8955007654321098765',
        imei: '357982000112266', iccid: '89551000100000000004',
        macAddress: 'A1:B2:C3:D4:E5:F6', ipAddress: '192.168.1.40',
        nivelSinal: 4, nivelBateria: 88, temperatura: 30.0,
        latitude: -5.0711, longitude: -42.7984,
        ultimaConexao: h(1),
        expedienteInicio: '09:00', expedienteFim: '19:00',
        observacoes: null,
      },
      eventos: [
        { evento: TerminalEventType.ALTERACAO_MANUAL, descricao: 'Terminal configurado', createdAt: d(45) },
        { evento: TerminalEventType.ONLINE, descricao: 'Terminal online', createdAt: d(44) },
        { evento: TerminalEventType.HEARTBEAT, descricao: 'Sinal: 4/5 | Bateria: 88%', createdAt: h(1) },
      ],
      vendas: 15,
    },

    // ─── 3. ONLINE — bateria crítica (< 20%) ─────────────────────────────────
    {
      data: {
        identificador: 'POS005',
        status: TerminalStatus.ONLINE,
        fabricante: 'Ingenico',
        modelo: 'iWL250',
        serialNumber: 'ING-iWL250-5534',
        patrimonio: 'PAT-1005',
        merchantId: 'M-59242',
        estabelecimento: 'DETRAN PI — Dirceu',
        cidade: 'Teresina', estado: 'PI',
        endereco: 'Av. Dirceu, 800',
        localizacao: 'Atendimento Rápido',
        firmwareVersion: '4.10.3', appVersion: 'POS 5.6.8',
        chipOperadora: 'Claro', chipNumero: '8955001122334455667',
        imei: '357982000112277', iccid: '89551000100000000005',
        macAddress: 'F1:E2:D3:C4:B5:A6', ipAddress: '192.168.1.55',
        nivelSinal: 2, nivelBateria: 14, temperatura: 36.1,   // ← bateria crítica
        latitude: -5.1200, longitude: -42.8110,
        ultimaConexao: h(1),
        expedienteInicio: '07:30', expedienteFim: '17:30',
        observacoes: 'ALERTA: bateria crítica. Carregar imediatamente.',
      },
      eventos: [
        { evento: TerminalEventType.ALTERACAO_MANUAL, descricao: 'Terminal configurado', createdAt: d(20) },
        { evento: TerminalEventType.ONLINE, descricao: 'Terminal online', createdAt: d(20) },
        { evento: TerminalEventType.ERRO, descricao: 'Bateria crítica — 14%. Alerta gerado', createdAt: h(2) },
        { evento: TerminalEventType.HEARTBEAT, descricao: 'Sinal: 2/5 | Bateria: 14%', createdAt: h(1) },
      ],
      vendas: 8,
    },

    // ─── 4. OFFLINE — perdeu sinal há 8 horas ────────────────────────────────
    {
      data: {
        identificador: 'POS002',
        status: TerminalStatus.OFFLINE,
        fabricante: 'PAX',
        modelo: 'A920',
        serialNumber: 'D88FK2944',
        patrimonio: 'PAT-1002',
        merchantId: 'M-59239',
        estabelecimento: 'DETRAN PI — Shopping',
        cidade: 'Teresina', estado: 'PI',
        endereco: 'Teresina Shopping, Piso 2',
        localizacao: 'Caixa 02',
        firmwareVersion: '4.10.7', appVersion: 'POS 5.6.1',
        chipOperadora: 'Vivo', chipNumero: '8955009876543210001',
        imei: '357982000112244', iccid: '89551000100000000002',
        macAddress: '95:AB:11:45:CC:88', ipAddress: '192.168.1.22',
        nivelSinal: 0, nivelBateria: 54, temperatura: 31.0,
        latitude: -5.0934, longitude: -42.7915,
        ultimaConexao: h(8),   // ← offline há 8 horas
        expedienteInicio: '10:00', expedienteFim: '22:00',
        observacoes: 'Aguardando retorno da conexão. Técnico notificado.',
      },
      eventos: [
        { evento: TerminalEventType.ALTERACAO_MANUAL, descricao: 'Terminal configurado', createdAt: d(90) },
        { evento: TerminalEventType.ONLINE, descricao: 'Terminal online', createdAt: d(89) },
        { evento: TerminalEventType.HEARTBEAT, descricao: 'Sinal: 3/5 | Bateria: 54%', createdAt: h(9) },
        { evento: TerminalEventType.OFFLINE, descricao: 'Perda de comunicação detectada', createdAt: h(8) },
      ],
      vendas: 10,
    },

    // ─── 5. OFFLINE — desconectado há 3 dias ─────────────────────────────────
    {
      data: {
        identificador: 'POS006',
        status: TerminalStatus.OFFLINE,
        fabricante: 'PAX',
        modelo: 'S920',
        serialNumber: 'PAX-S920-7723',
        patrimonio: 'PAT-1006',
        merchantId: 'M-59243',
        estabelecimento: 'DETRAN PI — Parnaíba',
        cidade: 'Parnaíba', estado: 'PI',
        endereco: 'Av. Gov. Chagas Rodrigues, 400',
        localizacao: 'Balcão Principal',
        firmwareVersion: '3.88.5', appVersion: 'POS 5.5.0',
        chipOperadora: 'Vivo', chipNumero: '8955008877665544332',
        imei: '357982000112288', iccid: '89551000100000000006',
        macAddress: '22:33:44:55:66:77', ipAddress: null,
        nivelSinal: 0, nivelBateria: 29, temperatura: null,
        latitude: -2.9069, longitude: -41.7735,
        ultimaConexao: d(3),   // ← offline há 3 dias
        expedienteInicio: '08:00', expedienteFim: '17:00',
        observacoes: 'Offline prolongado. Aguardando verificação in loco.',
      },
      eventos: [
        { evento: TerminalEventType.ALTERACAO_MANUAL, descricao: 'Terminal configurado', createdAt: d(120) },
        { evento: TerminalEventType.ONLINE, descricao: 'Terminal online', createdAt: d(119) },
        { evento: TerminalEventType.HEARTBEAT, descricao: 'Última telemetria recebida', createdAt: d(3) },
        { evento: TerminalEventType.OFFLINE, descricao: 'Conexão perdida — sem retorno', createdAt: d(3) },
      ],
      vendas: 5,
    },

    // ─── 6. MANUTENÇÃO — firmware antigo + temperatura alta ───────────────────
    {
      data: {
        identificador: 'POS003',
        status: TerminalStatus.MANUTENCAO,
        fabricante: 'Gertec',
        modelo: 'GPOS700',
        serialNumber: 'AA883JKL',
        patrimonio: 'PAT-1003',
        merchantId: 'M-59240',
        estabelecimento: 'DETRAN PI — Piripiri',
        cidade: 'Piripiri', estado: 'PI',
        endereco: 'Rua da Esperança, 200',
        localizacao: 'Atendimento',
        firmwareVersion: '3.01.0',   // ← firmware antigo (abaixo de 4.x)
        appVersion: 'POS 4.9.1',
        chipOperadora: 'TIM', chipNumero: '8955004567891234567',
        imei: '357982000112255', iccid: '89551000100000000003',
        macAddress: '75:CC:44:AA:98:10', ipAddress: '192.168.2.35',
        nivelSinal: 2, nivelBateria: 18, temperatura: 42.8,   // ← temperatura alta
        latitude: -4.2728, longitude: -41.7764,
        ultimaConexao: h(24),
        expedienteInicio: '08:00', expedienteFim: '18:00',
        observacoes: 'Bateria crítica + superaquecimento. Técnico acionado.',
      },
      eventos: [
        { evento: TerminalEventType.ALTERACAO_MANUAL, descricao: 'Terminal configurado', createdAt: d(180) },
        { evento: TerminalEventType.ONLINE, descricao: 'Terminal online', createdAt: d(179) },
        { evento: TerminalEventType.ERRO, descricao: 'Temperatura acima de 40°C — superaquecimento', createdAt: h(30) },
        { evento: TerminalEventType.ERRO, descricao: 'Bateria crítica — 18%', createdAt: h(25) },
        { evento: TerminalEventType.MANUTENCAO, descricao: 'Enviado para manutenção preventiva', createdAt: h(24) },
      ],
      vendas: 3,
    },

    // ─── 7. BLOQUEADO — suspeita de adulteração ───────────────────────────────
    {
      data: {
        identificador: 'POS007',
        status: TerminalStatus.BLOQUEADO,
        fabricante: 'Gertec',
        modelo: 'MP35P',
        serialNumber: 'GRT-MP35P-9901',
        patrimonio: 'PAT-1007',
        merchantId: 'M-59244',
        estabelecimento: 'DETRAN PI — Picos',
        cidade: 'Picos', estado: 'PI',
        endereco: 'Rua Cícero Nogueira, 900',
        localizacao: 'Recepção',
        firmwareVersion: '3.20.1', appVersion: 'POS 5.4.1',
        chipOperadora: 'TIM', chipNumero: '8955003344556677889',
        imei: '357982000112299', iccid: '89551000100000000007',
        macAddress: 'BB:CC:DD:EE:FF:00', ipAddress: '10.0.1.7',
        nivelSinal: 3, nivelBateria: 65, temperatura: 29.5,
        latitude: -7.0781, longitude: -41.4673,
        ultimaConexao: d(4),
        expedienteInicio: '08:00', expedienteFim: '17:00',
        observacoes: 'Bloqueado por suspeita de adulteração no leitor. Aguardando perícia.',
      },
      eventos: [
        { evento: TerminalEventType.ALTERACAO_MANUAL, descricao: 'Terminal configurado', createdAt: d(60) },
        { evento: TerminalEventType.ONLINE, descricao: 'Terminal online', createdAt: d(59) },
        { evento: TerminalEventType.ERRO, descricao: 'Anomalia detectada no leitor de cartão — padrão atípico', createdAt: d(5) },
        { evento: TerminalEventType.BLOQUEIO, descricao: 'Terminal bloqueado por suspeita de adulteração — aguardando perícia', createdAt: d(4) },
      ],
      vendas: 2,
    },

    // ─── 8. ONLINE — sem chip (WiFi-only) ────────────────────────────────────
    {
      data: {
        identificador: 'POS009',
        status: TerminalStatus.ONLINE,
        fabricante: 'Verifone',
        modelo: 'VX820',
        serialNumber: 'VFN-VX820-5512',
        patrimonio: 'PAT-1009',
        merchantId: 'M-59246',
        estabelecimento: 'DETRAN PI — Floriano',
        cidade: 'Floriano', estado: 'PI',
        endereco: 'Av. Getúlio Vargas, 800',
        localizacao: 'Guichê 03',
        firmwareVersion: '4.11.0', appVersion: 'POS 5.7.5',
        chipOperadora: null,      // ← sem chip
        chipNumero: null,
        imei: null,
        iccid: null,
        macAddress: 'CC:DD:EE:FF:00:11', ipAddress: '10.0.2.33',
        nivelSinal: 5, nivelBateria: 82, temperatura: 30.2,
        latitude: -6.7700, longitude: -43.0139,
        ultimaConexao: h(3),
        expedienteInicio: '08:00', expedienteFim: '17:00',
        observacoes: 'Operação exclusivamente via Wi-Fi. Sem chip instalado.',
      },
      eventos: [
        { evento: TerminalEventType.ALTERACAO_MANUAL, descricao: 'Terminal configurado — sem chip (WiFi-only)', createdAt: d(15) },
        { evento: TerminalEventType.CONFIGURACAO_ALTERADA, descricao: 'Modo de operação: WiFi exclusivo', createdAt: d(15) },
        { evento: TerminalEventType.ONLINE, descricao: 'Terminal online via WiFi', createdAt: d(14) },
        { evento: TerminalEventType.HEARTBEAT, descricao: 'Sinal: 5/5 | Bateria: 82%', createdAt: h(3) },
      ],
      vendas: 18,
    },

    // ─── 9. INATIVO — desativado, aguardando descarte ─────────────────────────
    {
      data: {
        identificador: 'POS008',
        status: TerminalStatus.INATIVO,
        fabricante: 'Verifone',
        modelo: 'VX690',
        serialNumber: 'VFN-VX690-3310',
        patrimonio: 'PAT-1008',
        merchantId: 'M-59245',
        estabelecimento: 'DETRAN PI — Campo Maior',
        cidade: 'Campo Maior', estado: 'PI',
        endereco: 'Av. Presidente Vargas, 100',
        localizacao: 'Depósito',
        firmwareVersion: '2.50.0', appVersion: 'POS 4.5.0',   // ← firmware muito antigo
        chipOperadora: 'Oi', chipNumero: '8955001100220033440',
        imei: '357982000112300', iccid: '89551000100000000008',
        macAddress: '11:22:33:44:55:66', ipAddress: null,
        nivelSinal: 0, nivelBateria: 0, temperatura: null,
        latitude: -4.8234, longitude: -42.1734,
        ultimaConexao: d(180),
        deletedAt: d(90),
        expedienteInicio: '08:00', expedienteFim: '18:00',
        observacoes: 'Terminal desativado. Aguardando descarte formal.',
      },
      eventos: [
        { evento: TerminalEventType.ALTERACAO_MANUAL, descricao: 'Terminal configurado', createdAt: d(365) },
        { evento: TerminalEventType.ONLINE, descricao: 'Terminal online', createdAt: d(364) },
        { evento: TerminalEventType.OFFLINE, descricao: 'Perda de comunicação prolongada', createdAt: d(181) },
        { evento: TerminalEventType.ALTERACAO_MANUAL, descricao: 'Terminal desativado — obsoleto', createdAt: d(90) },
      ],
      vendas: 0,
    },
  ];

  for (const item of terminals) {
    const existing = await tx.terminal.findUnique({ where: { identificador: item.data.identificador } });
    if (existing) continue;

    const term = await tx.terminal.create({ data: item.data });

    // Histórico
    await tx.terminalHistory.createMany({
      data: item.eventos.map(e => ({
        terminalId: term.id,
        evento: e.evento,
        descricao: e.descricao,
        createdAt: e.createdAt,
        operadorId: admin?.id ?? null,
      })),
    });

    // Vendas de demonstração
    if (item.vendas > 0 && admin) {
      const salesData = Array.from({ length: item.vendas }, (_, i) => ({
        valor: parseFloat((Math.random() * 350 + 50).toFixed(2)),
        origem: 'POS' as const,
        status: 'FINALIZADO' as const,
        terminalId: term.id,
        userId: admin.id,
        dataProcessamento: new Date(now.getTime() - Math.floor(Math.random() * 30) * 24 * 60 * 60 * 1000),
      }));
      for (const sale of salesData) {
        await tx.sale.create({ data: sale });
      }
    }
  }

  console.log('✅ Terminals seeded.');
}
