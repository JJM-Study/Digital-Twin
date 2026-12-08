import './style.css'
import { createScene } from './scene.js'

const el = (id) => document.getElementById(id)
const states = {
  READY: '대기',
  RUNNING: '가동',
  PAUSED: '일시정지',
  DONE: '완료',
}
const kinds = { START: '가동 시작', PAUSE: '일시정지', CYCLE: '생산 완료' }
const seconds = (ms) => (ms == null ? '—' : (ms / 1000).toFixed(1) + '초')
const esc = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
let snapshot,
  selected,
  scene,
  busy = false,
  online = false,
  request = 0
const selector = el('machine')
function select(id) {
  selected = id
  selector.value = id
  render()
}
try {
  scene = createScene(el('scene'), select)
  el('reset-view').onclick = scene.reset
} catch {
  el('scene').innerHTML =
    '<div class="notice">3D 화면을 열 수 없습니다. 오른쪽 설비 목록에서 작업할 수 있습니다.</div>'
  el('reset-view').disabled = true
}
selector.onchange = () => select(selector.value)

function actions(machine) {
  const choices =
    machine.status === 'RUNNING'
      ? [
          ['CYCLE', '실적 1건 기록'],
          ['PAUSE', '일시정지'],
        ]
      : machine.status === 'DONE'
        ? []
        : [['START', machine.status === 'PAUSED' ? '작업 재개' : '작업 시작']]
  const host = el('actions')
  if (host.dataset.state !== machine.status) {
    host.replaceChildren()
    choices.forEach(([action, label], index) => {
      const button = document.createElement('button')
      button.textContent = label
      if (index) button.className = 'secondary'
      button.onclick = () => command(action)
      host.append(button)
    })
    host.dataset.state = machine.status
  }
  for (const button of host.children) button.disabled = busy || !online
}

function render() {
  if (!snapshot) return
  const { machines, events } = snapshot
  const m = machines.find((item) => item.id === selected)
  if (!m) return
  scene?.update(machines, selected)
  el('counts').textContent =
    '설비 ' +
    machines.length +
    '대 · 가동 ' +
    machines.filter((x) => x.status === 'RUNNING').length +
    '대'
  el('details').innerHTML =
    `<p class="order">${esc(m.orderId)}</p><h3 class="part">${esc(m.partName)}</h3>
    <div class="row"><span>설비 상태</span><b class="status">${states[m.status]}</b></div>
    <div class="row"><span>생산 수량</span><b>${m.produced} / ${m.targetQty} 개</b></div>
    <div class="bar"><i style="width:${(100 * m.produced) / m.targetQty}%"></i></div>
    <div class="row"><span>표준 사이클</span><b>${m.standardSeconds}초</b></div>
    <div class="row"><span>최근 사이클</span><b>${seconds(m.lastCycleMs)}</b></div>
    ${m.warning ? '<p class="warn">최근 사이클이 표준 시간의 150%를 초과했습니다.</p>' : ''}`
  actions(m)
  el('history').innerHTML = events.length
    ? '<table><thead><tr><th>시각</th><th>작업지시</th><th>이벤트</th><th>사이클</th></tr></thead><tbody>' +
      events
        .map(
          (e) =>
            `<tr><td>${new Date(e.occurredAt).toLocaleTimeString('ko-KR', { hour12: false })}</td><td>${esc(e.orderId)}</td><td>${kinds[e.kind]}</td><td>${seconds(e.cycleMs)}</td></tr>`,
        )
        .join('') +
      '</tbody></table>'
    : '<p class="empty">작업을 시작하면 여기에 이력이 표시됩니다.</p>'
}

async function refresh() {
  const ticket = ++request
  try {
    const response = await fetch('/api/cell', {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    })
    if (!response.ok) throw new Error()
    const next = await response.json()
    if (ticket !== request) return
    online = true
    el('connection').textContent = '서버 연결됨'
    el('connection').className = 'connection live'
    if (JSON.stringify(next) !== JSON.stringify(snapshot)) {
      snapshot = next
      selected = next.machines.some((m) => m.id === selected)
        ? selected
        : next.machines[0]?.id
      selector.replaceChildren(
        ...next.machines.map((m) => new Option(m.id + ' · ' + m.name, m.id)),
      )
      selector.value = selected
    }
  } catch {
    if (ticket !== request) return
    online = false
    el('connection').textContent = '연결 끊김 · 재시도 중'
    el('connection').className = 'connection'
  }
  render()
}
async function command(action) {
  if (busy || !online) return
  const machine = snapshot.machines.find((m) => m.id === selected)
  busy = true
  selector.disabled = true
  render()
  el('feedback').textContent = ''
  try {
    const response = await fetch(
      '/api/orders/' + encodeURIComponent(machine.orderId) + '/commands',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, revision: machine.revision }),
        signal: AbortSignal.timeout(8000),
      },
    )
    if (!response.ok)
      throw new Error(
        response.status === 409
          ? '작업 상태가 바뀌었습니다. 최신 상태를 확인해 주세요.'
          : '작업을 처리할 수 없습니다.',
      )
  } catch (error) {
    el('feedback').textContent = error.message
  } finally {
    await refresh()
    busy = false
    selector.disabled = false
    render()
  }
}
async function poll() {
  if (!busy) await refresh()
  setTimeout(poll, 2000)
}
poll()
