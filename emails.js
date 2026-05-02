const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

const SALAO = 'DR Cabeleireiros e Estética';
const COR = '#DAA520';

function templateBase(conteudo) {
  return `
  <!DOCTYPE html>
  <html lang="pt">
  <head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
  <body style="margin:0;padding:0;background:#f5f5f5;font-family:'Segoe UI',sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f5;padding:30px 0;">
      <tr><td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;overflow:hidden;max-width:600px;">
          <tr>
            <td style="background:#1a1a1a;padding:28px 32px;text-align:center;">
              <div style="color:${COR};font-size:28px;font-weight:bold;letter-spacing:2px;">DR</div>
              <div style="color:#fff;font-size:14px;margin-top:4px;">${SALAO}</div>
            </td>
          </tr>
          <tr><td style="padding:32px;">${conteudo}</td></tr>
          <tr>
            <td style="background:#f9f9f9;padding:20px 32px;text-align:center;border-top:1px solid #eee;">
              <p style="margin:0;font-size:12px;color:#999;">© 2025 ${SALAO} · Coimbra, Portugal</p>
              <p style="margin:6px 0 0;font-size:12px;color:#999;">Tel: 239 095 865 | 910 558 510</p>
            </td>
          </tr>
        </table>
      </td></tr>
    </table>
  </body>
  </html>`;
}

async function emailMarcacaoRecebida(marcacao) {
  const html = templateBase(`
    <h2 style="color:#1a1a1a;margin:0 0 8px;">Olá, ${marcacao.nome}!</h2>
    <p style="color:#555;margin:0 0 24px;">Recebemos o seu pedido de marcação. Entraremos em contacto brevemente para confirmar.</p>
    <div style="background:#f9f9f9;border-radius:8px;padding:20px;border-left:4px solid ${COR};margin-bottom:24px;">
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr><td style="padding:6px 0;color:#888;font-size:13px;">Serviço</td><td style="padding:6px 0;font-weight:600;text-align:right;">${marcacao.servico}</td></tr>
        ${marcacao.data ? `<tr><td style="padding:6px 0;color:#888;font-size:13px;">Data pretendida</td><td style="padding:6px 0;font-weight:600;text-align:right;">${new Date(marcacao.data).toLocaleDateString('pt-PT')}</td></tr>` : ''}
        ${marcacao.hora ? `<tr><td style="padding:6px 0;color:#888;font-size:13px;">Hora pretendida</td><td style="padding:6px 0;font-weight:600;text-align:right;">${marcacao.hora}</td></tr>` : ''}
        <tr><td style="padding:6px 0;color:#888;font-size:13px;">Telefone</td><td style="padding:6px 0;font-weight:600;text-align:right;">${marcacao.telefone}</td></tr>
      </table>
    </div>
    <p style="color:#555;font-size:14px;">Se tiver alguma dúvida pode contactar-nos diretamente:<br>
    <a href="tel:239095865" style="color:${COR};">239 095 865</a> | <a href="tel:910558510" style="color:${COR};">910 558 510</a></p>
  `);

  await transporter.sendMail({
    from: `"${SALAO}" <${process.env.EMAIL_USER}>`,
    to: marcacao.email,
    subject: `Pedido de marcação recebido — ${SALAO}`,
    html
  });
}

async function emailMarcacaoConfirmada(marcacao) {
  const html = templateBase(`
    <div style="text-align:center;margin-bottom:24px;">
      <div style="display:inline-block;background:#d4edda;border-radius:50%;width:60px;height:60px;line-height:60px;font-size:28px;">✓</div>
    </div>
    <h2 style="color:#1a1a1a;margin:0 0 8px;text-align:center;">Marcação Confirmada!</h2>
    <p style="color:#555;margin:0 0 24px;text-align:center;">A sua marcação foi confirmada. Estamos à sua espera!</p>
    <div style="background:#f9f9f9;border-radius:8px;padding:20px;border-left:4px solid #28a745;margin-bottom:24px;">
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr><td style="padding:6px 0;color:#888;font-size:13px;">Serviço</td><td style="padding:6px 0;font-weight:600;text-align:right;">${marcacao.servico}</td></tr>
        ${marcacao.data ? `<tr><td style="padding:6px 0;color:#888;font-size:13px;">Data</td><td style="padding:6px 0;font-weight:600;text-align:right;">${new Date(marcacao.data).toLocaleDateString('pt-PT')}</td></tr>` : ''}
        ${marcacao.hora ? `<tr><td style="padding:6px 0;color:#888;font-size:13px;">Hora</td><td style="padding:6px 0;font-weight:600;text-align:right;">${marcacao.hora}</td></tr>` : ''}
      </table>
    </div>
    <p style="color:#555;font-size:13px;text-align:center;">Caso precise de alterar ou cancelar, contacte-nos:<br>
    <a href="tel:239095865" style="color:${COR};">239 095 865</a> | <a href="tel:910558510" style="color:${COR};">910 558 510</a></p>
  `);

  await transporter.sendMail({
    from: `"${SALAO}" <${process.env.EMAIL_USER}>`,
    to: marcacao.email,
    subject: `Marcação confirmada — ${SALAO}`,
    html
  });
}

async function emailMarcacaoRejeitada(marcacao, motivo) {
  const html = templateBase(`
    <h2 style="color:#1a1a1a;margin:0 0 8px;">Olá, ${marcacao.nome}</h2>
    <p style="color:#555;margin:0 0 16px;">Infelizmente não nos é possível confirmar a sua marcação para a data/hora pretendida.</p>
    ${motivo ? `<div style="background:#fff3cd;border-radius:8px;padding:16px;border-left:4px solid #ffc107;margin-bottom:20px;"><p style="margin:0;color:#856404;font-size:14px;"><strong>Motivo:</strong> ${motivo}</p></div>` : ''}
    <p style="color:#555;">Por favor, contacte-nos para reagendar:</p>
    <div style="text-align:center;margin:24px 0;">
      <a href="tel:239095865" style="display:inline-block;background:${COR};color:#fff;padding:12px 28px;border-radius:24px;text-decoration:none;font-weight:bold;margin:4px;">📞 239 095 865</a>
      <a href="tel:910558510" style="display:inline-block;background:${COR};color:#fff;padding:12px 28px;border-radius:24px;text-decoration:none;font-weight:bold;margin:4px;">📞 910 558 510</a>
    </div>
    <p style="color:#555;font-size:13px;text-align:center;">Pedimos desculpa pelo inconveniente.</p>
  `);

  await transporter.sendMail({
    from: `"${SALAO}" <${process.env.EMAIL_USER}>`,
    to: marcacao.email,
    subject: `Sobre a sua marcação — ${SALAO}`,
    html
  });
}

async function emailNovaContaCriada(cliente) {
  const html = templateBase(`
    <h2 style="color:#1a1a1a;margin:0 0 8px;">Bem-vindo/a, ${cliente.nome}!</h2>
    <p style="color:#555;margin:0 0 24px;">A sua conta foi criada com sucesso. Agora pode fazer marcações mais rapidamente e consultar o seu histórico.</p>
    <div style="text-align:center;margin:24px 0;">
      <a href="${process.env.BASE_URL}/minha-conta.html" style="display:inline-block;background:${COR};color:#fff;padding:14px 32px;border-radius:24px;text-decoration:none;font-weight:bold;">Aceder à minha conta</a>
    </div>
  `);

  await transporter.sendMail({
    from: `"${SALAO}" <${process.env.EMAIL_USER}>`,
    to: cliente.email,
    subject: `Bem-vindo/a ao ${SALAO}`,
    html
  });
}

async function emailNovaAdminMarcacao(marcacao) {
  const baseUrl = process.env.BASE_URL;
  const html = templateBase(`
    <h2 style="color:#1a1a1a;margin:0 0 8px;">Nova marcação recebida</h2>
    <div style="background:#f9f9f9;border-radius:8px;padding:20px;border-left:4px solid ${COR};margin:20px 0;">
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr><td style="padding:6px 0;color:#888;font-size:13px;">Nome</td><td style="padding:6px 0;font-weight:600;text-align:right;">${marcacao.nome}</td></tr>
        <tr><td style="padding:6px 0;color:#888;font-size:13px;">Telefone</td><td style="padding:6px 0;font-weight:600;text-align:right;">${marcacao.telefone}</td></tr>
        <tr><td style="padding:6px 0;color:#888;font-size:13px;">Email</td><td style="padding:6px 0;font-weight:600;text-align:right;">${marcacao.email}</td></tr>
        <tr><td style="padding:6px 0;color:#888;font-size:13px;">Serviço</td><td style="padding:6px 0;font-weight:600;text-align:right;">${marcacao.servico}</td></tr>
        ${marcacao.data ? `<tr><td style="padding:6px 0;color:#888;font-size:13px;">Data</td><td style="padding:6px 0;font-weight:600;text-align:right;">${new Date(marcacao.data).toLocaleDateString('pt-PT')}</td></tr>` : ''}
        ${marcacao.hora ? `<tr><td style="padding:6px 0;color:#888;font-size:13px;">Hora</td><td style="padding:6px 0;font-weight:600;text-align:right;">${marcacao.hora}</td></tr>` : ''}
        ${marcacao.observacoes ? `<tr><td style="padding:6px 0;color:#888;font-size:13px;">Observações</td><td style="padding:6px 0;text-align:right;">${marcacao.observacoes}</td></tr>` : ''}
      </table>
    </div>
    <div style="text-align:center;margin:24px 0;">
      <a href="${baseUrl}/acao-email?token=${marcacao.token_acao}&acao=confirmar" style="display:inline-block;background:#28a745;color:#fff;padding:14px 28px;border-radius:24px;text-decoration:none;font-weight:bold;margin:6px;">✓ Confirmar</a>
      <a href="${baseUrl}/acao-email?token=${marcacao.token_acao}&acao=rejeitar" style="display:inline-block;background:#dc3545;color:#fff;padding:14px 28px;border-radius:24px;text-decoration:none;font-weight:bold;margin:6px;">✗ Rejeitar</a>
    </div>
    <p style="color:#aaa;font-size:12px;text-align:center;">Ou aceda ao <a href="${baseUrl}/admin.html" style="color:${COR};">painel de administração</a></p>
  `);

  await transporter.sendMail({
    from: `"${SALAO}" <${process.env.EMAIL_USER}>`,
    to: process.env.ADMIN_EMAIL,
    subject: `Nova marcação — ${marcacao.nome} — ${marcacao.servico}`,
    html
  });
}

module.exports = {
  emailMarcacaoRecebida,
  emailMarcacaoConfirmada,
  emailMarcacaoRejeitada,
  emailNovaContaCriada,
  emailNovaAdminMarcacao
};
