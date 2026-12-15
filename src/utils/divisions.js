// A leaf is null. Each branch divides its rectangle along x or y.
function sequence(axis, count, make) {
  if (count === 1) return make()
  const first = Math.floor(count / 2)
  return {
    axis,
    ratio: first / count,
    a: sequence(axis, first, make),
    b: sequence(axis, count - first, make),
  }
}

export function treeFor(layout) {
  if (layout.tree !== undefined) return layout.tree
  const row = () => sequence('x', layout.cols, () => null)
  if (layout.span) return { axis: 'y', ratio: 0.5, a: null, b: row() }
  return sequence('y', layout.rows, row)
}

export function geometry(tree) {
  const leaves = [],
    handles = []
  function visit(node, path, x, y, w, h) {
    const rect = { path, x, y, w, h }
    if (!node) {
      leaves.push(rect)
      return
    }
    const { axis, ratio, a, b } = node
    handles.push({ ...rect, axis, ratio })
    if (axis === 'x') {
      visit(a, path + 'a', x, y, w * ratio, h)
      visit(b, path + 'b', x + w * ratio, y, w * (1 - ratio), h)
    } else {
      visit(a, path + 'a', x, y, w, h * ratio)
      visit(b, path + 'b', x, y + h * ratio, w, h * (1 - ratio))
    }
  }
  visit(tree, '', 0, 0, 1, 1)
  return { leaves, handles }
}

export function position({ x, y, w, h }, gap = 0) {
  // Include one trailing gutter in the coordinate space, then trim each cell.
  const length = (value, trim = 0) => `calc(${value * 100}% + ${value * gap - trim}px)`
  return {
    position: 'absolute',
    left: length(x),
    top: length(y),
    width: length(w, gap),
    height: length(h, gap),
  }
}

function replace(tree, path, update) {
  if (!path) return update(tree)
  const side = path[0]
  return { ...tree, [side]: replace(tree[side], path.slice(1), update) }
}
export function split(tree, path, axis) {
  return replace(tree, path, () => ({ axis, ratio: 0.5, a: null, b: null }))
}
export function remove(tree, path) {
  return replace(tree, path.slice(0, -1), (node) => (path.endsWith('a') ? node.b : node.a))
}
export function adjust(tree, path, ratio) {
  return replace(tree, path, (node) => ({
    ...node,
    ratio: Math.max(0.1, Math.min(0.9, Math.round(ratio * 100) / 100)),
  }))
}

// Prefix notation keeps shared URLs short and preserves both branches.
export function encodeTree(node) {
  if (!node) return '.'
  const percent = Math.round(node.ratio * 100)
  return node.axis + (percent === 50 ? '' : percent) + encodeTree(node.a) + encodeTree(node.b)
}
export function decodeTree(value, count) {
  if (!count || value.length > count * 4) return
  let index = 0,
    leaves = 0,
    branches = 0
  function parse() {
    const axis = value[index++]
    if (axis === '.') {
      leaves++
      return null
    }
    if ((axis !== 'x' && axis !== 'y') || ++branches >= count) return
    let ratio = 0.5
    if (/[0-9]/.test(value[index])) {
      const digits = value.slice(index, index + 2)
      if (!/^\d{2}$/.test(digits)) return
      ratio = Number(digits) / 100
      if (ratio < 0.1 || ratio > 0.9) return
      index += 2
    }
    const a = parse()
    if (a === undefined) return
    const b = parse()
    if (b !== undefined) return { axis, ratio, a, b }
  }
  const tree = parse()
  if (index === value.length && leaves === count) return tree
}
