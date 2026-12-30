// GLB 为 Y 向上。现场尺寸以原门排轴线、中央净空中线和 GLB 地面为基准。
export const marker = { widthMm: 267, heightMm: 201 }
export const unitsPerMetre = 1000 / marker.widthMm
export const registration = {
  shaftX: 0.34389881,
  columnZ: -5.15198312,
  // 实测图心高 1250 mm，左右各 250 mm。原七扇门轴位于图面后方。
  heightMm: 1250,
  rightMm: 0,
  shaftBehindMm: 50,
  // GLB -Z 指向门排右侧，+X 朝观察者。绕 Y 对齐立面，保留 glTF 的竖轴。
  facadeYawDeg: -90,
}
export const initial = {
  x: 0, y: 0, z: 0, // 图面坐标，毫米
  rx: 0, ry: 0, rz: 0, // XYZ 欧拉角，度
  scale: 1, // 附加倍率
  model: true, axes: false, bounds: false,
}
export const showCalibration = true
