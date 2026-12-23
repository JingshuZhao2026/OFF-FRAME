OFF FRAME / desktop web prototype
解压后用 VS Code 打开整个文件夹，安装 Ritwick Dey 的 Live Server，右键 index.html 选 Open with Live Server。公开访问需要将全部文件上传至 HTTPS 站点。
点击 Start eye tracking 后允许摄像头，注视每个校准点并点击三次。小眼睛表示估计位置。扫过放大，停留 0.2 秒触发动画，动画归位后移开再看可重播。
探索20秒后邀请开启声音，也可点 Sound 提前开始。选择1至5段随机原声。超过15秒出现提示，不点则继续。Stop sound 结束整轮。
代码入口 app.js，样式 style.css。AI 辅助生成原型，使用时请按课程要求说明实际贡献、核实来源与使用许可。
Third-party components
p5.js 1.11.3 https://github.com/processing/p5.js/tree/v1.11.3 (LGPL, p5-license.txt). Uses instance mode, draw, millis and shuffle.
WebGazer.js 3.3.0 https://github.com/brownhci/WebGazer (GPL v3+, webgazer-license.md). Modified bundled model paths to load locally. Corresponding module sources in webgazer-source. Original npm package https://registry.npmjs.org/webgazer/-/webgazer-3.3.0.tgz
TF Hub models (model.json and weights)
https://tfhub.dev/tensorflow/tfjs-model/blazeface/1/default/1
https://tfhub.dev/mediapipe/tfjs-model/facemesh/1/default/1
https://tfhub.dev/mediapipe/tfjs-model/iris/1/default/2
media/ contains the supplied original files. Retain original asset URLs and author credits separately.
