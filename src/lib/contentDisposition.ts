/**
 * Content-Disposition for a download with any file name.
 *
 * HTTP headers only carry ASCII safely: an umlaut in the name (a gallery
 * called "Fröhlich") makes R2 reject the signed upload. The real name goes
 * into filename* (RFC 5987), with an ASCII version for old clients.
 */
export function attachmentDisposition(filename: string): string {
  const ascii = filename
    .replace(/ß/g, 'ss')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7e]/g, '_')
    .replace(/["\\]/g, '_')
  const encoded = encodeURIComponent(filename)
    .replace(/['()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase())
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encoded}`
}
