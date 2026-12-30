import {
  AxesHelper, Box3, Box3Helper, DirectionalLight, Group, HemisphereLight, MathUtils,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { initial, registration, unitsPerMetre } from '../config/calibration.ts'

export async function loadBuilding() {
  const { scene } = await new GLTFLoader().loadAsync(import.meta.env.BASE_URL + 'models/yueya-building.glb')
  return assemble(scene)
}

export function assemble(scene: Group) {
  const modelRoot = new Group()
  modelRoot.name = 'modelRoot'
  const facade = new Group()
  const offset = new Group()
  const { shaftX, columnZ, heightMm, rightMm, shaftBehindMm, facadeYawDeg } = registration
  offset.position.set(-shaftX - shaftBehindMm / 1000, -heightMm / 1000, -columnZ + rightMm / 1000)
  facade.rotation.y = MathUtils.degToRad(facadeYawDeg)
  offset.add(scene)
  facade.add(offset)
  modelRoot.add(facade)

  const bounds = new Box3Helper(new Box3().setFromObject(facade, true), 0xff9143)
  modelRoot.add(bounds)
  const axes = new AxesHelper(0.2 * unitsPerMetre)
  const assembly = new Group()
  assembly.add(modelRoot, axes)

  function apply(p: typeof initial) {
    modelRoot.position.set(p.x, p.y, p.z).multiplyScalar(unitsPerMetre / 1000)
    modelRoot.rotation.set(MathUtils.degToRad(p.rx), MathUtils.degToRad(p.ry), MathUtils.degToRad(p.rz))
    modelRoot.scale.setScalar(p.scale * unitsPerMetre)
    facade.visible = p.model
    axes.visible = p.axes
    bounds.visible = p.bounds
  }
  apply(initial)
  return { assembly, apply }
}

export function daylight() {
  const light = new DirectionalLight(0xfff4dd, 2.2)
  light.position.set(4, 7, 5)
  return [new HemisphereLight(0xffffff, 0xd6e3e2, 2.1), light]
}
