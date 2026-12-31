import type { Region } from './main'
import { regionName } from './regions'

export type Level = { lut: number[]; regions: Region[] }
export type Entry = Pick<Region, 'name' | 'id' | 'code'> & { members: Region[] }

// OpenMAP-D uses both _L/_R and spelled-out suffixes, including OpticTractRigh.
function stem(code: string) {
  return code.replace(/_[LR](?=_|$)|(?:Left|left|Right|Righ)$/, '')
}

// Only collapse matching anatomical names with matching side codes. The original
// IDs remain available for searching, selecting a voxel and drawing native meshes.
export function displayLevel(source: Level, linked: boolean) {
  const byName = new Map(source.regions.map((r) => [r.name, r]))
  const entries = new Map<number, Entry>()
  const representative = new Map<number, number>()
  if (linked) {
    for (const left of source.regions) {
      if (!left.name.startsWith('Left ')) continue
      const base = left.name.slice(5)
      const right = byName.get('Right ' + base)
      if (!right || stem(left.code) !== stem(right.code)) continue
      representative.set(right.id, left.id)
    }
  }
  for (const r of source.regions) {
    if (representative.has(r.id)) continue
    const right = linked && r.name.startsWith('Left ') ? byName.get('Right ' + r.name.slice(5)) : undefined
    if (right && representative.get(right.id) === r.id) {
      const base = r.name.slice(5)
      entries.set(r.id, {
        id: r.id,
        code: stem(r.code).replace(/-$/, ''),
        name: base[0].toUpperCase() + base.slice(1),
        members: [r, right],
      })
    } else entries.set(r.id, { id: r.id, code: r.code, name: r.name, members: [r] })
  }
  const lut = source.lut.map((id) => representative.get(id) ?? id)
  return { entries, lut }
}

export function labelIds(r: Entry, pad = false) {
  return r.members.map((m) => (m.point ? '' : '—') + String(m.id).padStart(pad ? 3 : 1, '0')).join(' / ')
}

function searchTerms(r: Pick<Region, 'name' | 'code'>) {
  return [r.name.toLowerCase(), regionName(r.name, 'ja'), regionName(r.name, 'zh'), r.code.toLowerCase()]
}

export function matchEntry(r: Entry, q: string) {
  const terms = searchTerms(r)
  const aliases = r.members.map((m) => ({ member: m, terms: searchTerms(m) }))
  const target = aliases.find((a) => String(a.member.id) === q || a.terms.includes(q))?.member
  const words = [...terms, ...aliases.flatMap((a) => a.terms)].join(' ').replaceAll('_', ' ')
  const match = /^\d+$/.test(q)
    ? r.members.some((m) => m.id === Number(q))
    : q.split(/[\s_]+/).every((s) => words.includes(s))
  const exact = target || terms.some((term) => term === q || term.replace(/^(左|右|left |right )/, '') === q)
  const rank = !q || exact ? 0 : words.split(/[\s()]+/).some((word) => word.startsWith(q)) ? 1 : 2
  return { match, rank, target }
}
