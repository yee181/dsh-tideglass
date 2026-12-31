# 汐光 Tideglass

为 DeepSeek Harness 桌面端设计的液态玻璃主题。四组明暗配色，八张内置壁纸，支持菜单折射、指针高光与三档动效。

![潮汐深色模式下的新会话界面](docs/tideglass-dark.png)

## 安装 1.3.1

1. 下载 [dsh-tideglass-1.3.1.tgz](https://raw.githubusercontent.com/yee181/dsh-tideglass/main/releases/dsh-tideglass-1.3.1.tgz)，放到固定目录，无需解压。
2. 停用其他主题插件，在 DSH 插件管理器中添加本地包，选择刚才的文件并启用。请保留这个文件，当前配置可能仍会引用它。
3. 打开「设置 → 汐光」，选择配色和材质。要恢复原生外观，关闭汐光页面右上角的开关即可。

已适配 Windows 上的 DeepSeek Harness 0.4.0-rc.2。浅色、深色和跟随系统与 DSH 通用设置同步。

## 功能

- **配色**　潮汐、晚霞、竹露、月白各含一套日间和夜间壁纸。点预设会同时重设两种模式的颜色，固定壁纸保持不变。点击色块或输入十六进制色值微调。遇到过暗的浅色底或过亮的深色底，插件会保护文字对比度。
- **材质**　输入框、一级与二级菜单具有曲面折射和跟随指针的高光。设置页与 DSH 标准弹窗使用固定光源。通过「菜单与弹窗透明度」单独调节，增加透明度可看到更多背景。磨砂和实色会关闭折射。
- **菜单跟随**　连续滑过多行时高亮条会加快跟随，停留后恢复所选节奏。指针只驱动所在的玻璃表面，未变化的壁纸纹理直接复用。菜单中部沿用原生模糊，WebGL2 可用时边缘只计算一次折射。切换版本后原有壁纸、颜色和速度设置保持不变。
- **动效**　在「设置 → 汐光 → 材质」开启「交互动效与指针高光」，即可调整「动画速度」。优雅是默认档，滑动更舒缓、回弹更轻。均衡介于两者之间。快速保留 1.2 的节奏。切换立即生效并保存在本机。开启系统的减少动态效果后，汐光使用静态呈现。
- **工作区和模式**　新会话输入框上面的两个按钮沿用 DSH 原生样式，展开的菜单仍有玻璃折射和滑动高光。
- **其他界面**　左右侧栏、提示气泡、插件管理、自动化任务与常用按钮使用较轻的透色和高光。保留阅读区、终端及第三方插件自定义控件的原有结构。效果限于 DSH 界面，不涉及系统窗口和 Windows 文件选择器。
- **侧栏**　Windows 标题栏中的收起和展开按钮沿用 DSH 的位置与热区，收起后可点左上角按钮恢复，也可使用默认快捷键 Ctrl + Alt + B。
- **壁纸**　可随配色切换、固定一组、使用纯色或选择本机图片。选择本机图片时只保留一份压缩副本（最长边不超过 2880 像素），不上传图片。横纵位置只在相应方向有裁切时改变画面。可单独移除图片。
- **恢复默认**　恢复插件初始参数，不改动 DSH 的浅色、深色或跟随系统设置，不删除导入的图片。

## 开发

液态玻璃适配了 [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass) 的 WebGL2 渲染器。授权与改动见 THIRD-PARTY-NOTICES.txt。输入框、菜单边缘及预览共用渲染器。折射纹理来自本地壁纸，菜单中心保留原生背景模糊。无需读取聊天内容或截屏。无 WebGL2 时使用 SVG 折射。

包的主机入口为空。客户端在 DSH 自带 React 和 Cordis 上运行，通过 `ctx.theme.overrideTokens` 提供明暗成对的主题色，使用 `settings.section` 和 `settings.section.icon` 注册页面。材质只装饰界面，不接管会话、发送、权限或网络。图片与参数由客户端保存在当前应用来源的 localStorage 中。重载会释放插件注册的样式、监听器和颜色覆盖层。

主机版本参考 [主题运行时](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-rc.2/packages/client/ui-theme/src/client/index.ts)、[主题呈现器](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-rc.2/packages/client/ui-layout/src/client/theme-presenter.ts) 和 [设置扩展](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-rc.2/packages/client/ui-settings/README.zh.md)。

使用 Node 24 或更新版本运行 `node build.mjs <暂存目录>/package`，再从暂存目录运行 `tar -czf dsh-tideglass-1.3.1.tgz package`。把 tgz 保存在固定位置后，通过 DSH 插件管理器添加本地包。不要移除仍被 profile 引用的 tgz。无需编译 CSS 或联网下载任何依赖。仅在重新绘制内置壁纸时需要 Playwright 和 Chromium，设置 BROWSER_EXE 后运行 `node art-build.cjs`。

本项目使用 [MIT 许可证](LICENSE)。第三方组件的署名与许可见 [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt)。
