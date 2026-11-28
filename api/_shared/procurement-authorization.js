const normalize = value => String(value || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .trim();

const REQUESTERS = new Set(['michele']);
const BUYERS = new Set(['sergio']);
const VIEWERS = new Set(['lucas', 'deivid']);

const PAPEIS_COMPRAS_VALIDOS = new Set(['aprovador', 'suprimentos', 'solicitante', 'recebedor', 'visualizador']);

const papelPorNomeAtivo = () => String(process.env.COMPRAS_PAPEL_POR_NOME ?? 'sim').trim().toLowerCase() !== 'nao';

export const procurementActorFromStaff = staff => {
  const name = String(staff?.name || staff?.email || '').trim();
  const normalized = normalize(name);
  const orgRole = String(staff?.role || '').trim();
  const rawRole = String(staff?.procurementRole || '').trim();
  const assignedRole = PAPEIS_COMPRAS_VALIDOS.has(rawRole) ? rawRole : '';

  // Conta somente-leitura (viewer/leitura) nunca escala para aprovador,
  // suprimentos, solicitante ou recebedor.
  if (orgRole === 'leitura' || orgRole === 'viewer') {
    return { id: staff?.uid || staff?.sub, name, role: 'visualizador', fromAppMetadata: false };
  }

  if (assignedRole) {
    return { id: staff?.uid || staff?.sub, name, role: assignedRole, fromAppMetadata: true };
  }

  if (papelPorNomeAtivo()) {
    const legacyRole = normalized === 'bruno'
      ? 'aprovador'
      : BUYERS.has(normalized)
        ? 'suprimentos'
        : REQUESTERS.has(normalized)
          ? 'solicitante'
          : VIEWERS.has(normalized)
            ? 'visualizador'
            : orgRole;
    return { id: staff?.uid || staff?.sub, name, role: legacyRole, fromAppMetadata: false };
  }

  return { id: staff?.uid || staff?.sub, name, role: 'visualizador', fromAppMetadata: false };
};

const deny = (message) => {
  const error = new Error(`[ERRO DE GOVERNANÇA 403 - ALÇADA EXCLUSIVA]: ${message}`);
  error.statusCode = 403;
  return error;
};

/** Autoridade única para ações de compras; não deve ser substituída por checks de UI. */
export const assertProcurementPermission = (actor, action) => {
  const role = String(actor?.role || '');
  const name = normalize(actor?.name);
  const aprovadorValido = actor?.fromAppMetadata === true
    ? role === 'aprovador'
    : role === 'aprovador' && name === 'bruno';
  const allowed = action === 'view'
    ? ['visualizador', 'solicitante', 'suprimentos', 'aprovador', 'recebedor', 'dev'].includes(role)
    : action === 'approve'
    ? aprovadorValido
    : action === 'receive'
      ? role === 'recebedor'
      : ['quote', 'reschedule', 'dispatch'].includes(action)
        ? role === 'suprimentos'
        : action === 'request'
          ? role === 'solicitante'
          : action === 'comment' || action === 'cancel' || action === 'sign'
            ? aprovadorValido
          : false;
  if (!allowed) throw deny(`Ação '${action}' não autorizada para este usuário.`);
  return actor;
};

export const procurementError = deny;
