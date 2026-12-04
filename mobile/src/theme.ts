// Sistema de diseño propio de Hidropónico
export const colors = {
  forest: '#0E3B2E',      // verde bosque (marca)
  forestSoft: '#155A45',
  leaf: '#3DBE7A',        // verde hoja (acento)
  leafSoft: '#E3F5EA',
  water: '#2F8FD8',       // azul agua
  waterSoft: '#E4F1FB',
  bg: '#F3F6F1',          // fondo salvia claro
  card: '#FFFFFF',
  text: '#10231B',
  textSoft: '#5E7068',
  textMuted: '#93A39B',
  line: '#E3E9E4',
  ok: '#2FA866',
  warn: '#E8A317',
  bad: '#E0483E',
  okSoft: '#E5F6EC',
  warnSoft: '#FDF3DD',
  badSoft: '#FCE7E5',
};

export type Status = 'ok' | 'low' | 'high' | 'none';

export const statusColor = (s: Status) => (s === 'ok' ? colors.ok : s === 'none' ? colors.textMuted : colors.bad);
export const statusSoft = (s: Status) => (s === 'ok' ? colors.okSoft : s === 'none' ? colors.line : colors.badSoft);
export const statusLabel = (s: Status) => ({ ok: 'Óptimo', low: 'Bajo', high: 'Alto', none: 'Sin dato' })[s];

export const radius = { sm: 10, md: 16, lg: 24 };

export const shadow = {
  shadowColor: '#0E3B2E',
  shadowOpacity: 0.08,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 3,
};
