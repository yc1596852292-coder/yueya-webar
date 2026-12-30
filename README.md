# 月牙楼 WebAR

Phase 1 测试浏览器相机、图像追踪和三维定位。面向 iPhone Safari 与 Android Chrome。仅显示测试门框、立方体、坐标轴，不加载建筑或控制门扇。摄像头画面在浏览器本地处理。

## 定位文件

原有定位图对应的 MindAR 编译文件位于 **public/targets/yueya-marker.mind**，注意全小写和扩展名。没有文件时仍可预览摄像头，页面会提示缺失，无法识别。项目不包含示例回退文件。

如果只有图片，使用 [MindAR 官方编译工具](https://hiukim.github.io/mind-ar-js-doc/tools/compile) 选择现场打印的横向原图，编译并下载 .mind，按上面的路径重命名保存。仅使用第一张目标。不要把 JPG 改后缀，也不要直接使用 UE 识别资产。保持有效内容 **267 × 201 mm** 的比例与裁切，不包含整张 A4 白边。此阶段未做实尺校准。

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
2. 保持光线均匀，避免反光。完整拍入定位图并短暂停稳，等「已识别定位图」。左侧应出现门框，右下为立方体。红 X 向右、绿 Y 向上、蓝 Z 朝图面外。正视时蓝轴可能只见端点，斜视观察深度。
3. 平移、靠近、后退及斜视，确认模型相对纸面位置稳定。移出定位图，等待丢失提示和模型隐藏。再次对准，确认自动恢复。
4. 测试停止、重新扫描、切后台和拒绝权限。记录机型、系统、浏览器、识别耗时、是否漂移及丢失恢复情况。桌面模拟不能代替双平台实测。

## 工程说明

- index.html、src/style.css 提供中文界面。src/main.ts 管理视频流、状态、超时和文件检查。
- src/ar/tracking.ts 使用 [MindAR Three.js 官方集成](https://hiukim.github.io/mind-ar-js-doc/more-examples/threejs-image/) 的 MindARThree 和 addAnchor(0)。复用页面视频，避免重复授权。src/ar/mind-ar.d.ts 描述所用接口。升级时复核 1.2.5 的 _startVideo、controller 及编译数据格式。
- 以图宽为 1，门框宽 0.32、高 0.56、深 0.08，立方体边长 0.15。归一化数值没有米制含义。
- 使用 Vite 8.4.6、TypeScript 7.1.2、mind-ar 1.2.5、three 和 @types/three 0.160.0、@msgpack/msgpack 2.8.0。保留 Phase 0 的 canvas 3.2.5 和 @vitejs/plugin-basic-ssl 2.3.0 覆盖。页面按需加载本地打包的追踪模块，不依赖运行时 CDN。
- 构建会提示 fs、util 被外部化和追踪包较大。MindAR 使用旧版 outputEncoding 接口会触发 Three.js 警告。桌面示例测试可正常渲染，手机表现待验。
- public/assets/models/、src/model/、src/config/ 预留。下一阶段准备轻量 GLB、米制参考长度、原点、朝向及定位图相对建筑的实测变换。固定结构、原有七扇门、新增一排门均需保留独立可寻址节点和准确合页轴。后续交互以手机水平投影点到门洞线段的最短距离控制渐进开关。
