import { Group, BoxGeometry, ConeGeometry, CylinderGeometry, Mesh, MeshBasicMaterial, MeshNormalMaterial, Vector3 } from 'three'

export const testModel = new Group()
const material = new MeshNormalMaterial()

// 定位图宽度为 1。框宽 0.32、高 0.56、厚 0.08，底面贴图。
function box(w: number, h: number, d: number, x: number, y: number) {
  const mesh = new Mesh(new BoxGeometry(w, h, d), material)
  mesh.position.set(x, y, d / 2)
  testModel.add(mesh)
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
    testModel.add(part)
  }
}
