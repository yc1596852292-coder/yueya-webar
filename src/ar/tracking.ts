import { MindARThree } from 'mind-ar/dist/mindar-image-three.prod.js'
import { BoxGeometry, ConeGeometry, CylinderGeometry, Mesh, MeshBasicMaterial, MeshNormalMaterial, Vector3 } from 'three'

// 1.2.5 默认重复请求相机且丢弃权限错误。复用页面已获授权的视频流。
class Viewer extends MindARThree {
  override async _startVideo() {
    this.video = document.querySelector('video')!
  }

  override resize() {
    if (this.controller && this.video?.srcObject && this.video.videoWidth) super.resize()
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
const material = new MeshNormalMaterial()

// 定位图宽度为 1。框宽 0.32、高 0.56、厚 0.08，底面贴图。
function box(w: number, h: number, d: number, x: number, y: number) {
  const mesh = new Mesh(new BoxGeometry(w, h, d), material)
  mesh.position.set(x, y, d / 2)
  anchor.group.add(mesh)
  return mesh
}
for (const side of [-1, 1]) {
  box(0.03, 0.50, 0.08, -0.22 + side * 0.145, 0)
  box(0.32, 0.03, 0.08, -0.22, side * 0.265)
}
const cube = box(0.15, 0.15, 0.15, 0.25, -0.17)
cube.rotation.set(0.4, -0.5, 0.1)
cube.position.z = 0.13

// 使用有厚度的箭头，避免手机上 WebGL 线宽只有一个像素。
const up = new Vector3(0, 1, 0)
const shaft = new CylinderGeometry(0.005, 0.005, 0.26, 10)
const tip = new ConeGeometry(0.018, 0.05, 12)
for (const [index, color] of [0xff3434, 0x31ed69, 0x2855ff].entries()) {
  const direction = new Vector3().setComponent(index, 1)
  const paint = new MeshBasicMaterial({ color })
  for (const [shape, distance] of [[shaft, 0.13], [tip, 0.285]] as const) {
    const part = new Mesh(shape, paint)
    part.quaternion.setFromUnitVectors(up, direction)
    part.position.copy(direction).multiplyScalar(distance)
    anchor.group.add(part)
  }
}

export async function track(target: Blob, signal: AbortSignal, report: (found: boolean) => void) {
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
