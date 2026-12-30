declare module 'mind-ar/dist/mindar-image-three.prod.js' {
  import type { Group, PerspectiveCamera, Scene, WebGLRenderer } from 'three'

  export class MindARThree {
    constructor(options: {
      container: HTMLElement
      imageTargetSrc: string
      maxTrack: number
      uiLoading: 'no'
      uiScanning: 'no'
      uiError: 'no'
    })
    imageTargetSrc: string
    video: HTMLVideoElement
    controller?: {
      stopProcessVideo(): void
      worker: Worker
      processVideo(video: HTMLVideoElement): void
    }
    renderer: WebGLRenderer
    scene: Scene
    camera: PerspectiveCamera
    addAnchor(index: number): {
      group: Group
      visible: boolean
      onTargetFound: (() => void) | null
      onTargetLost: (() => void) | null
    }
    start(): Promise<void>
    _startVideo(): Promise<void>
    resize(): void
  }
}
