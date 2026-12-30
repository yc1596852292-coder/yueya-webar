# 月牙楼 WebAR

Phase 2 使用 MindAR 和 Three.js 将 UE 导出的双排门绑定到定位图。相机画面在本机处理。当前 GLB 含固定框与 23 扇门，没有墙体、楼板或中柱实体，不控制门扇。

## 模型检查和校准

- 默认页面点击「开始 AR」后加载 public/models/yueya-building.glb。点击「查看模型」或访问 `?preview=1` 无需摄像头，可切换全景、原七门与庭院门排，拖动旋转、滚轮或双指缩放。网格间距为 1 米，图心为坐标原点。预览网格和灰度纸面不在 AR 中显示。
- 右上「校准」可切换模型、图心坐标轴和模型包围盒。手机选择参数后点加减或直接输入。XYZ 位移以毫米计，右、上、朝观察者为正。旋转单位为度，倍率 1 为原始比例。调整仅在当前页面生效，刷新或「恢复初始参数」可还原。使用 `?debug=0` 隐藏面板，使用 `?phase=1` 回到旧测试物件。
- src/config/calibration.ts 保存几何基准与初值。图心高 1250 mm，左右各 250 mm，原门轴在图后 50 mm，即 Z = −50 mm。GLB 的 −Z 为门排向右、+Y 向上、+X 朝观察者。绕 Y 轴 −90° 配准立面，不再做厘米换算。每米对应 1000 / 267 个图宽。原七门内侧中央间隙 500 mm，左、右门扇外缘距中线 5500、7250 mm，固定框内缘各多 30 mm。
- Node 24 下运行 `node scripts/inspect-model.mjs`，用实际加载和配准代码检查各门轴、位置和尺寸，输出 test-results/phase2/模型检查.md。更换模型后需复核节点名、坐标、地面和量距参照。

## 定位文件

原有定位图对应的 MindAR 编译文件位于 **public/targets/yueya-marker.mind**，注意全小写和扩展名。没有文件时仍可预览摄像头，页面会提示缺失，无法识别。项目不包含示例回退文件。

如果只有图片，使用 [MindAR 官方编译工具](https://hiukim.github.io/mind-ar-js-doc/tools/compile) 选择现场打印的横向原图，编译并下载 .mind，按上面的路径重命名保存。仅使用第一张目标。不要把 JPG 改后缀，也不要直接使用 UE 识别资产。保持有效内容 **267 × 201 mm** 的比例与裁切，不包含整张 A4 白边。已按实测参数换算，尚需两类手机在现场验证。

## 本地启动

安装 Node.js 24（本机 24.20.0，npm 11.19.0）。在 Windows 文件资源管理器打开含 package.json 的项目目录，在地址栏输入 cmd 并回车，依次执行：

```sh
npm install
npm run dev
```

打开终端显示的 Local 地址，通常为 http://localhost:5173/yueya-webar/ 。点击「开始 AR」后授权。按「停止 AR」释放相机，再按「重新扫描」可重新启动。切到后台也会停止已打开的相机。拒绝后在浏览器网站权限中允许摄像头再试。使用时保持终端打开，按 Ctrl+C 结束服务。下次只需 npm run dev。PowerShell 若禁止脚本，可用 npm.cmd 代替 npm。

## 构建与 GitHub Pages

```sh
npm run build
npm run preview
```

构建先执行 TypeScript 检查，再生成 dist/。打开预览命令给出的完整子路径。Vite 保留 `base: '/yueya-webar/'`，通过 `import.meta.env.BASE_URL` 加载 targets 下的文件。添加或更换定位文件后要重新构建、发布。不要双击 dist/index.html。

发布地址为 https://yc1596852292-coder.github.io/yueya-webar/ 。在仓库 Settings → Pages 中选择 GitHub Actions 作为发布来源。

推送到 main 后，.github/workflows/deploy.yml 自动执行 npm ci、构建、比对定位文件并发布 dist/。也可在 Actions → 月牙楼 WebAR 部署 → Run workflow 选择 main 手动发布。发布后检查网页及 targets/yueya-marker.mind 是否可访问。

## 双平台现场验收

分别在 iPhone Safari、Android Chrome 中直接打开可信 HTTPS 地址。手机上的 localhost 指向手机自身，普通局域网 HTTP 地址不能代替 HTTPS。

1. 竖屏打开，确认点击前未请求相机。点击开始，允许权限，检查是否显示后置画面。若只有一个摄像头，浏览器可回退到可用镜头。
2. 保持光线均匀，完整拍入定位图并等待「已识别定位图」。先打开坐标轴看图心，再缓慢后退看左右门框。近距离画面可能只有柱间净空，门扇在视野外。分别从左右斜视，核对门轴在图后 50 mm。远处门排可能因取景方向无法与定位图同框。
3. 平移、靠近、后退及斜视，确认模型相对纸面位置稳定。移出定位图，等待丢失提示和模型隐藏。再次对准，确认自动恢复。
4. 测试停止、重新扫描、切后台和拒绝权限。记录机型、系统、浏览器、识别耗时、是否漂移及丢失恢复情况。桌面模拟不能代替双平台实测。

## 工程说明

- index.html、src/style.css 提供中文界面。src/main.ts 管理视频流、状态、超时和文件检查。
- src/ar/tracking.ts 使用 [MindAR Three.js 官方集成](https://hiukim.github.io/mind-ar-js-doc/more-examples/threejs-image/) 的 MindARThree 和 addAnchor(0)。复用页面视频，避免重复授权。src/ar/mind-ar.d.ts 描述所用接口。升级时复核 1.2.5 的 _startVideo、controller 及编译数据格式。
- 模型只随可见定位图追踪。目标丢失后自动隐藏，不提供脱离图像后的 SLAM 世界锁定。
- 使用 Vite 8.4.6、TypeScript 7.1.2、mind-ar 1.2.5、three 和 @types/three 0.160.0、@msgpack/msgpack 2.8.0。保留 Phase 0 的 canvas 3.2.5 和 @vitejs/plugin-basic-ssl 2.3.0 覆盖。页面按需加载本地打包的追踪模块，不依赖运行时 CDN。
- 构建会提示 fs、util 被外部化和追踪包较大。MindAR 使用旧版 outputEncoding 接口会触发 Three.js 警告。桌面示例测试可正常渲染，手机表现待验。
