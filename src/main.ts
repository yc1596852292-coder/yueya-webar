import './style.css'
import { decode, encode } from '@msgpack/msgpack'

const root = document.querySelector('main')!
const button = document.querySelector<HTMLButtonElement>('.controls button')!
const status = document.querySelector('p')!
const video = document.querySelector('video')!
let session: AbortController | undefined

function message(text: string, error = false) {
  status.textContent = text
  root.classList.toggle('error', error)
}

function stop(text = '已停止，点击重新扫描', error = false) {
  session?.abort()
  session = undefined
  const stream = video.srcObject as MediaStream | null
  stream?.getTracks().forEach(track => track.stop())
  video.srcObject = null
  video.removeAttribute('style')
  root.className = ''
  button.textContent = '重新扫描'
  message(text, error)
}

async function loadTarget(signal: AbortSignal) {
  const path = import.meta.env.BASE_URL + 'targets/yueya-marker.mind'
  const response = await fetch(path, { signal, cache: 'no-cache' })
  // Vite 对不存在的路径有时会返回首页和 200。
  if (response.status === 404 || response.headers.get('content-type')?.includes('text/html')) {
    message('仅摄像头预览。缺少定位文件，请补充 public/targets/yueya-marker.mind 后重新扫描。', true)
    return
  }
  if (!response.ok) throw new Error('定位文件下载失败')
  const bytes = await response.arrayBuffer()
  // 按 MindAR 1.2.5 的编译格式检查，避免 SDK 遇到损坏文件一直等待。
  const data = decode(new Uint8Array(bytes)) as {
    v: number
    dataList: { targetImage: { width: number; height: number }; matchingData: unknown[]; trackingData: unknown[] }[]
  }
  const first = data.dataList[0]
  if (data.v !== 2 || !first?.targetImage.width || !first.targetImage.height ||
      !first.matchingData.length || !first.trackingData.length) throw new Error('定位文件无效')
  if (data.dataList.length === 1) return new Blob([bytes])
  return new Blob([new Uint8Array(encode({ v: 2, dataList: [first] }))])
}

const cameraErrors: Record<string, string> = {
  NotAllowedError: '摄像头权限被拒绝，请在浏览器网站设置中允许访问摄像头。',
  NotFoundError: '未检测到摄像头，请检查设备。',
  NotReadableError: '无法打开摄像头，请关闭其他占用摄像头的应用后重试。',
  SecurityError: '浏览器已禁用摄像头，请检查网站权限。',
}

async function start() {
  if (!window.isSecureContext) return message('请通过 HTTPS 或本机 localhost 打开页面。', true)
  if (!navigator.mediaDevices?.getUserMedia) return message('当前浏览器不支持摄像头，请使用 Safari 或 Chrome。', true)
  session = new AbortController()
  const { signal } = session
  button.textContent = '停止 AR'
  root.className = 'active'
  message('请允许访问摄像头')
  let failure = '摄像头启动失败，请检查权限和设备后重试。'
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false, video: { facingMode: { ideal: 'environment' } },
    })
    if (signal.aborted) return stream.getTracks().forEach(track => track.stop())
    stream.getVideoTracks()[0].addEventListener('ended', () => stop('摄像头已断开，请重新扫描。', true), { signal })
    video.srcObject = stream
    const timeout = window.setTimeout(() => stop('初始化超时，请检查网络和定位文件后重试。', true), 45000)
    signal.addEventListener('abort', () => clearTimeout(timeout), { once: true })
    await video.play()
    signal.throwIfAborted()
    root.classList.add('live')
    message('正在读取定位图…')
    failure = '无法读取定位文件，请检查网络及 .mind 文件格式。'
    const target = await loadTarget(signal)
    signal.throwIfAborted()
    if (!target) {
      clearTimeout(timeout)
      return
    }
    message('正在初始化图像识别…')
    failure = '图像识别初始化失败，请检查浏览器 WebGL 支持和定位文件。'
    const { track } = await import('./ar/tracking')
    signal.throwIfAborted()
    await track(target, signal, found => {
      if (signal.aborted) return
      root.classList.toggle('found', found)
      message(found ? '已识别定位图' : '定位图已丢失，请重新对准')
    })
    signal.throwIfAborted()
    clearTimeout(timeout)
    root.classList.add('tracking')
    if (!root.classList.contains('found')) message('扫描中，请对准完整定位图')
  } catch (error) {
    if (signal.aborted) return
    if (error instanceof Error && error.message.startsWith('模型加载失败')) failure = error.message
    stop(error instanceof DOMException && cameraErrors[error.name] || failure, true)
  }
}

if (new URLSearchParams(location.search).has('preview')) {
  root.classList.add('preview')
  message('正在加载建筑模型…')
  import('./model/preview').then(module => module.preview()).catch(() => {
    message('模型预览失败，请检查 GLB 文件和浏览器 WebGL 支持。', true)
  })
} else {
  button.onclick = () => session ? stop() : void start()
}
window.addEventListener('pagehide', () => { if (session) stop() })
document.addEventListener('visibilitychange', () => {
  if (document.hidden && session && video.srcObject) stop('页面已切到后台，摄像头已停止。')
})
