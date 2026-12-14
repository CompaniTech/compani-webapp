import CompaniDate from '@helpers/dates/companiDates';
import { DD_MM_YYYY } from '@data/constants';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
export const ASSISTANT_ROW_KEY = '__row';

const isPlainObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

// Aplatit un document imbriqué en { 'chemin.du.champ': valeur }.
// Les tableaux d'objets (champs liste joints) sont fusionnés par chemin : [{ a: 1 }, { a: 2 }] -> { a: [1, 2] }.
const flatten = (node, prefix = '') => {
  if (Array.isArray(node)) {
    if (!node.length) return { [prefix]: [] };

    const merged = {};
    for (const item of node) {
      for (const [path, value] of Object.entries(flatten(item, prefix))) {
        merged[path] = [...merged[path] || [], ...Array.isArray(value) ? value : [value]];
      }
    }

    return merged;
  }

  if (isPlainObject(node)) {
    return Object.entries(node)
      .reduce((acc, [key, value]) => ({ ...acc, ...flatten(value, prefix ? `${prefix}.${key}` : key) }), {});
  }

  return { [prefix]: node };
};

const formatDate = (value) => {
  const date = CompaniDate(value);

  return date.format('HH:mm') === '00:00' ? date.format(DD_MM_YYYY) : date.format(`${DD_MM_YYYY} HH:mm`);
};

export const formatCell = (value) => {
  if (value === null || value === undefined) return '';
  if (Array.isArray(value)) return value.map(formatCell).join(', ');
  if (typeof value === 'boolean') return value ? 'Oui' : 'Non';
  if (typeof value === 'string' && ISO_DATE.test(value)) return formatDate(value);

  return String(value);
};

// Colonnes (une par chemin de champ, dans l'ordre d'apparition) et lignes prêtes pour le tableau.
export const buildTable = (documents) => {
  const columnNames = [];
  const rows = documents.map((document, index) => {
    const row = { [ASSISTANT_ROW_KEY]: index };
    for (const [path, value] of Object.entries(flatten(document))) {
      if (!columnNames.includes(path)) columnNames.push(path);
      row[path] = formatCell(value);
    }

    return row;
  });

  const columns = columnNames.map(name => ({ name, label: name, field: row => row[name], align: 'left' }));

  return { columns, rows };
};

// Une cellule commençant par = @ + - suivi d'autre chose qu'un chiffre serait interprétée comme une formule par un
// tableur : on la neutralise. Les cellules contenant ; " ou un retour à la ligne sont entre guillemets.
export const toCsvCell = (value) => {
  const text = String(value ?? '');
  const safeText = /^[=@]|^[+-](?!\d)/.test(text) ? `'${text}` : text;

  return /[;"\r\n]/.test(safeText) ? `"${safeText.replace(/"/g, '""')}"` : safeText;
};

export const toCsvRows = (columns, rows) => [
  columns.map(column => toCsvCell(column.label)),
  ...rows.map(row => columns.map(column => toCsvCell(row[column.name]))),
];
