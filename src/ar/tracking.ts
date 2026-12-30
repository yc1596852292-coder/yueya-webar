import { MindARThree } from 'mind-ar/dist/mindar-image-three.prod.js'
import { daylight, loadBuilding } from '../model/building'
import { calibrationPanel } from '../model/panel'

// 1.2.5 默认重复请求相机且丢弃权限错误。复用页面已获授权的视频流。
class Viewer extends MindARThree {
  override async _startVideo() {
    this.video = document.querySelector('video')!
  }

  override resize() {
    if (!this.controller || !this.video?.srcObject || !this.video.videoWidth) return
    super.resize()
    // MindAR 投影矩阵以目标像素宽度为尺度，原远裁面仅约 13 m。
    this.camera.far = Math.max(this.camera.far, 400000)
    this.camera.updateProjectionMatrix()
  }
}

// 复用渲染器与锚点，避免每次重扫都注册 MindAR 内部的窗口监听器。
const viewer = new Viewer({
  container: document.querySelector('#view')!,
  imageTargetSrc: '',
  maxTrack: 1,
  uiLoading: 'no',
  uiScanning: 'no',
  uiError: 'no',
})
const anchor = viewer.addAnchor(0)
const { renderer, scene, camera } = viewer
async function prepareModel() {
  if (new URLSearchParams(location.search).get('phase') === '1') {
    const { testModel } = await import('./phase1')
    anchor.group.add(testModel)
  } else {
    const { assembly, apply } = await loadBuilding()
    anchor.group.add(assembly)
    scene.add(...daylight())
    calibrationPanel(apply)
  }
}

let loading: Promise<void> | undefined

export async function track(target: Blob, signal: AbortSignal, report: (found: boolean) => void) {
  try {
    await (loading ??= prepareModel())
  } catch (error) {
    loading = undefined
    throw new Error('模型加载失败，请检查 models/yueya-building.glb 后重新扫描。', { cause: error })
  }
  signal.throwIfAborted()
  const url = URL.createObjectURL(target)
  viewer.imageTargetSrc = url
  anchor.onTargetFound = () => report(true)
  anchor.onTargetLost = () => report(false)
  signal.addEventListener('abort', () => {
    renderer.setAnimationLoop(null)
    renderer.clear()
    anchor.visible = anchor.group.visible = false
    anchor.onTargetFound = anchor.onTargetLost = null
    const controller = viewer.controller
    if (controller) {
      controller.stopProcessVideo()
      // 取消预热时，阻止尚未结束的 start() 启动视频循环。
      controller.processVideo = () => {}
      controller.worker.terminate()
    }
    URL.revokeObjectURL(url)
  }, { once: true })

  await viewer.start()
  signal.throwIfAborted()
  renderer.setAnimationLoop(() => renderer.render(scene, camera))
}
