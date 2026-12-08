// Widgets qu'on n'a aucune raison d'avoir en double : « Ajouter » rouvre celui qui existe.
const UN_SEUL_EXEMPLAIRE = ['calculette', 'chuchotements', 'journal-faustus', 'rejeu-mort', 'flip-scanner']

export function exemplaireARouvrir<W extends { wmType: string }> (widgets: W[], type: string): W | undefined {
  if (!UN_SEUL_EXEMPLAIRE.includes(type)) return undefined
  return widgets.find(w => w.wmType === type)
}
