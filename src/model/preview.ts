import {
  Color, GridHelper, PerspectiveCamera, Scene, WebGLRenderer, Vector3, SRGBColorSpace,
  Mesh, MeshBasicMaterial, PlaneGeometry, DataTexture, RGBAFormat, DoubleSide,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { decode } from '@msgpack/msgpack'
import { marker, registration, unitsPerMetre as unit } from '../config/calibration'
import { daylight, loadBuilding } from './building'
import { calibrationPanel } from './panel'

// 仅在离线预览里用 .mind 内的灰度层标示实体纸面位置，不改变跟踪目标。
async function paper() {
  const response = await fetch(import.meta.env.BASE_URL + 'targets/yueya-marker.mind')
  const target = decode(new Uint8Array(await response.arrayBuffer())) as {
    dataList: { trackingData: { data: Uint8Array; width: number; height: number }[] }[]
  }
  const { width, height, data } = target.dataList[0].trackingData[0]
  const rgba = new Uint8Array(width * height * 4)
  data.forEach((v, i) => rgba.set([v, v, v, 255], i * 4))
  const map = new DataTexture(rgba, width, height, RGBAFormat)
  map.colorSpace = SRGBColorSpace
  map.flipY = map.needsUpdate = true
  return new Mesh(new PlaneGeometry(1, marker.heightMm / marker.widthMm), new MeshBasicMaterial({ map, side: DoubleSide }))
}

export async function preview() {
  const view = document.querySelector<HTMLElement>('#view')!
  const { assembly, apply } = await loadBuilding()
  const scene = new Scene()
  scene.background = new Color(0xe8eee9)
  const ground = new GridHelper(60 * unit, 60, 0x94aaa2, 0xc9d7d0)
  ground.position.y = -registration.heightMm * unit / 1000
  scene.add(assembly, ground, await paper(), ...daylight())
  const renderer = new WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  view.append(renderer.domElement)
  const camera = new PerspectiveCamera(40, 1, 0.02, 1000)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.minDistance = 0.2
  controls.maxDistance = 450
  const render = () => renderer.render(scene, camera)
  controls.addEventListener('change', render)
  calibrationPanel(p => { apply(p); render() })

  const toolbar = document.querySelector<HTMLElement>('.controls')!
  toolbar.innerHTML = '<nav><button>全景</button><button>原七门</button><button>庭院门排</button><a href="./">返回 AR</a></nav>'
  const buttons = toolbar.querySelectorAll('button')
  const views = [
    [[16, 11, 12], [0.8, 0.35, 13.25], 16.5],
    [[0, 0, 10], [0.875, 0.39, 0], 7.4],
    [[15, 2, 0], [-3.895, 0.245, 18], 10.8],
  ] as const
  let selected = 0
  function select(index: number) {
    selected = index
    const [direction, focus, radius] = views[index]
    const distance = radius / Math.tan(camera.fov * Math.PI / 360) / Math.min(1.48, camera.aspect)
    controls.target.fromArray(focus).multiplyScalar(unit)
    camera.position.copy(new Vector3(...direction).normalize().multiplyScalar(distance * unit)).add(controls.target)
    controls.update()
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)))
    render()
  }
  buttons.forEach((b, i) => { b.onclick = () => select(i) })
  function resize() {
    renderer.setSize(view.clientWidth, view.clientHeight)
    camera.aspect = view.clientWidth / view.clientHeight
    camera.updateProjectionMatrix()
    select(selected)
  }
  window.addEventListener('resize', resize)
  resize()
}
