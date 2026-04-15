import Papa from 'papaparse'

export function parseCSV(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      encoding: 'UTF-8',
      complete(results) {
        if (results.errors.length > 0 && results.data.length === 0) {
          // Retry with Latin-1 encoding for French Excel exports
          Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            encoding: 'ISO-8859-1',
            complete(results2) {
              if (results2.data.length === 0) {
                reject(new Error('Impossible de lire le fichier CSV. Vérifiez son format.'))
                return
              }
              resolve(rowsToTSV(results2.data as Record<string, unknown>[]))
            },
            error(err) {
              reject(new Error(`Erreur de lecture CSV : ${err.message}`))
            },
          })
          return
        }
        resolve(rowsToTSV(results.data as Record<string, unknown>[]))
      },
      error(err) {
        reject(new Error(`Erreur de lecture CSV : ${err.message}`))
      },
    })
  })
}

function rowsToTSV(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return ''
  const headers = Object.keys(rows[0])
  const lines = rows.map(row => headers.map(h => String(row[h] ?? '')).join('\t'))
  return [headers.join('\t'), ...lines].join('\n')
}
