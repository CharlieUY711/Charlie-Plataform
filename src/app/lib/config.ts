/**
 * Configuración de la aplicación
 * Centraliza las variables de entorno y URLs base
 */

export const getBaseUrl = (): string => {
  return import.meta.env.VITE_PUBLIC_URL || 'http://localhost:8000';
};

export const getEmotivaUrl = (token: string): string => {
  return `${getBaseUrl()}/m/${token}`;
};

export const getTrackingUrl = (trackingCode: string): string => {
  return `${getBaseUrl()}/seguimiento/${trackingCode}`;
};

export const getPublicTrackingUrl = (code: string): string => {
  return `${getBaseUrl()}/t/${code}`;
};
