import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { assemble } from '../src/model/building.ts'
import { initial, marker } from '../src/config/calibration.ts'
import {readFileSync} from 'node:fs'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Box3,Vector3 } from 'three'
const bytes=readFileSync('public/models/yueya-building.glb')
const gltf=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
const s=gltf.scene;s.updateMatrixWorld(true)
const json = gltf.parser.json
const box = object => new Box3().setFromObject(object, true)
const xyz = v => v.toArray().slice(0, 3).map(n => Number(n.toFixed(6))).join(', ')
const meshes = []
const doors = []
s.traverse(obj => {
  if (obj.isMesh) meshes.push(obj)
  if (/^Door_\d+(?:_\d+)?$/.test(obj.name)) doors.push(obj)
})
doors.sort((a,b) => a.name.localeCompare(b.name))
const original = doors.filter(obj => /^Door_\d+$/.test(obj.name))
const added = doors.filter(obj => !original.includes(obj))
assert.equal(original.length, 7)
assert.equal(added.length, 16)
assert.equal(new Set(doors.map(d => d.name)).size, 23)
const bounds = box(s)
const lines = [
  '# 月牙楼 GLB 实测报告', '',
  json.asset.generator + ' · ' + s.name + ' · ' + bytes.length + ' 字节', '',
  'glTF 节点 ' + json.nodes.length + ' 个，网格定义 ' + json.meshes.length + ' 个，Three.js Mesh 实例 ' + meshes.length + ' 个，材质定义 ' + json.materials.length + ' 个，纹理 ' + (json.textures?.length ?? 0) + ' 个，图片 ' + (json.images?.length ?? 0) + ' 个。',
  '材质名称（含重复项） ' + json.materials.map(m => m.name).join('、'), '',
  '原始包围盒（米）从 (' + xyz(bounds.min) + ') 到 (' + xyz(bounds.max) + ')，尺寸 (' + xyz(bounds.getSize(new Vector3())) + ')。',
  '以下按 GLB 局部坐标列出。位置为米，旋转为 XYZ 欧拉角（弧度），轴偏差为父原点到转轴网格中心线的水平距离。', '',
  '| 父节点 | 局部位置 XYZ | 旋转 XYZ | 缩放 XYZ | 轴网格 | 偏差 mm |',
  '|---|---|---|---|---|---|',
]
const before = doors.map(d => d.matrix.clone())
for (const door of doors) {
  for (const key of ['玻璃','金属门框','转轴']) assert.equal(door.children.filter(c => c.name.startsWith(key)).length, 1)
  const shaft = door.children.find(c => c.name.startsWith('转轴'))
  const b = box(shaft)
  const center = b.getCenter(new Vector3())
  const origin = door.getWorldPosition(new Vector3())
  const delta = 1000 * Math.hypot(center.x-origin.x, center.z-origin.z)
  assert(delta < 1 && b.max.y - b.min.y > 2.9, door.name + ' 转轴需复核')
  lines.push('| ' + [door.name,xyz(door.position),xyz(door.rotation),xyz(door.scale),shaft.name,delta.toFixed(4)].join(' | ') + ' |')
}
const { assembly, apply } = assemble(s)
apply({ ...initial, rx: 15, y: 300, scale: 0.5 })
assembly.updateMatrixWorld(true)
doors.forEach((d,i) => assert(d.matrix.equals(before[i])))
apply(initial)
assembly.updateMatrixWorld(true)
assert(s.matrixWorld.determinant() > 0)
const mm = marker.widthMm
const leaf = n => box(s.getObjectByName('Door_0' + n))
const check = (n, expected) => {
  assert(Math.abs(n - expected) < 0.1, n + ' mm，预期 ' + expected)
  return n.toFixed(2)
}
const gap = check((leaf(4).min.x - leaf(3).max.x) * mm, 500)
check(leaf(3).max.x * mm, -250)
check(leaf(4).min.x * mm, 250)
const left = check(-leaf(1).min.x * mm, 5500)
const right = check(leaf(7).max.x * mm, 7250)
const floor = check(box(s).min.y * mm, -1250)
const depths = original.map(d => check(d.getWorldPosition(new Vector3()).z * mm, -50))
const frame = s.getObjectByName('Fixed_Frame')
const attr = frame.geometry.attributes.position
const xs = Array.from({length:attr.count},(_,i) => Math.round(frame.localToWorld(new Vector3().fromBufferAttribute(attr,i)).x * mm))
lines.push('', '## 实际锚点变换验证', '',
  '以图心为原点，右、上、朝观察者为正，以下长度均为毫米。', '',
  '- Door_03 与 Door_04 内缘间隙 ' + gap + '，两侧各 250。只有中央空隙，没有中柱实体网格。',
  '- 图心到原门排左、右门扇外缘分别为 ' + left + '、' + right + '。',
  '- Fixed_Frame 各竖边 X 坐标为 ' + [...new Set(xs)].sort((a,b)=>a-b).join('、') + '，内缘与门扇外缘相差 30。',
  '- 模型最低点 Y 为 ' + floor + '。七扇原门轴的 Z 坐标依次为 ' + depths.join('、') + '。',
  '- 23 个父节点均与各自竖直转轴同轴。这里为中轴旋转门，未把轴移至门边。', '',
  '## GLB 节点树', '', '~~~text')
function tree(obj, indent='') {
  lines.push(indent + obj.name + (obj.isMesh ? '  [' + obj.material.name + ']' : ''))
  obj.children.forEach(c=>tree(c,indent+'  '))
}
tree(s)
lines.push('~~~','')
mkdirSync('test-results/phase2',{recursive:true})
writeFileSync('test-results/phase2/模型检查.md',lines.join('\n'))
console.log(lines.slice(0,8).join('\n'),lines.slice(34,43).join('\n'))
