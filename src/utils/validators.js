export function onlyNumbers(value) {
  return value.replace(/[^0-9.]/g, '')
}

export function onlyDigits(value) {
  return value.replace(/\D/g, '')
}

export function isEmpty(value) {
  return value === undefined || value === null || String(value).trim() === ''
}

export function parseMoney(value) {
  const num = parseFloat(value)
  return isNaN(num) ? 0 : num
}

export function formatMoney(value) {
  return `L ${Number(value).toLocaleString('es-HN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}
