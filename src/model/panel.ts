import { initial, showCalibration } from '../config/calibration'

export function calibrationPanel(apply: (values: typeof initial) => void) {
  if (!showCalibration || new URLSearchParams(location.search).get('debug') === '0') return
  const panel = document.createElement('details')
  panel.id = 'calibration'
  panel.innerHTML = `<summary>校准</summary><form>
    <div class="toggles"></div>
    <select aria-label="选择校准参数"></select>
    <div class="fields"></div>
    <small>+X 向右 · +Y 向上 · +Z 朝观察者<br>位移以毫米计，旋转以度计</small>
    <button type="reset">恢复初始参数</button>
  </form>`
  const form = panel.querySelector('form')!
  const selector = form.querySelector('select')!
  const fields = form.querySelector<HTMLElement>('.fields')!
  function selectField() {
    Array.from(fields.children).forEach((row, i) => row.classList.toggle('selected', i === selector.selectedIndex))
  }
  selector.onchange = selectField
  const values = { ...initial }
  for (const [key, label] of [['model', '模型'], ['axes', '坐标轴'], ['bounds', '包围盒']] as const) {
    const item = document.createElement('label')
    item.innerHTML = `<input type="checkbox" name="${key}">${label}`
    const input = item.querySelector('input')!
    input.defaultChecked = initial[key]
    input.onchange = () => { values[key] = input.checked; apply(values) }
    form.querySelector('.toggles')!.append(item)
  }
  for (const key of ['x', 'y', 'z', 'rx', 'ry', 'rz', 'scale'] as const) {
    const scale = key === 'scale'
    const angle = key.startsWith('r')
    const step = scale ? 0.01 : angle ? 0.5 : 10
    const label = scale ? '倍率' : (angle ? '旋转 ' : '位置 ') + key.slice(-1).toUpperCase()
    selector.add(new Option(label + (scale ? '' : angle ? ' (°)' : ' (mm)'), key))
    const row = document.createElement('div')
    row.innerHTML = `<label for="cal-${key}">${label}</label>
      <button type="button" aria-label="减小${label}">−</button>
      <input id="cal-${key}" type="number" step="any" value="${initial[key]}">
      <button type="button" aria-label="增大${label}">+</button>`
    const input = row.querySelector('input')!
    if (scale) input.min = '0.001'
    function update() {
      const n = input.valueAsNumber
      if (!Number.isFinite(n) || !input.validity.valid) return
      values[key] = n
      apply(values)
    }
    input.oninput = update
    input.onblur = () => { input.value = String(values[key]) }
    row.querySelectorAll('button').forEach((button, i) => {
      button.onclick = () => {
        const n = values[key] + (i ? step : -step)
        if (scale && n < 0.001) return
        input.value = String(Number(n.toFixed(6)))
        update()
      }
    })
    fields.append(row)
  }
  selectField()
  form.onsubmit = event => event.preventDefault()
  form.onreset = () => {
    Object.assign(values, initial)
    selector.selectedIndex = 0
    selectField()
    apply(values)
  }
  document.body.append(panel)
}
