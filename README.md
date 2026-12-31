# 汐光 Tideglass

为 DeepSeek Harness 桌面端设计的液态玻璃主题。四组明暗配色，八张内置壁纸，支持 Wallpaper Engine 场景、视频壁纸、菜单折射、指针高光与三档动效。

**[下载汐光 1.5.0](https://github.com/yee181/dsh-tideglass/releases/download/v1.5.0/dsh-tideglass-1.5.0.tgz)** · [安装说明](#安装-150) · [更新记录](https://github.com/yee181/dsh-tideglass/releases)

![潮汐深色模式下的新会话界面](docs/home-144.png)

| 配色与新版开关 | 局部材质与投影 | 浅色模式下的预设 |
| :---: | :---: | :---: |
| [![配色](docs/panel-144.png)](docs/panel-144.png) | [![局部与阴影](docs/details-144.png)](docs/details-144.png) | [![预设](docs/looks-144.png)](docs/looks-144.png) |

## 动态壁纸

打开「设置 → 汐光 → 壁纸」，点击「浏览工坊文件夹」导入 Wallpaper Engine 场景，或点击「图片或视频」选择本地文件。

![汐光 1.5.0 的动态壁纸和工坊导入入口](docs/wall-150.png)

## 安装 1.5.0

1. 下载 [dsh-tideglass-1.5.0.tgz](https://github.com/yee181/dsh-tideglass/releases/download/v1.5.0/dsh-tideglass-1.5.0.tgz)，放到固定目录，无需解压。
2. 停用其他主题插件，在 DSH 插件管理器中添加本地包，选择刚才的文件并启用。请保留这个文件，当前配置可能仍会引用它。
3. 打开「设置 → 汐光」，选择配色和材质。要恢复原生外观，关闭汐光页面右上角的开关即可。

**仅在 Windows 版 DeepSeek Harness 0.4.0-rc.2 上进行过实机测试，其他版本需自行验证。**

浅色、深色和跟随系统与 DSH 通用设置同步。

## 默认外观与插件兼容性

全新安装或恢复默认后，汐光使用「潮汐」配色和液态玻璃材质，玻璃清透度为 65%，边缘折射为 78%，动画速度为「优雅」。二级菜单、新会话和发送按钮默认跟随全局材质。升级时保留现有偏好。想要更通透的效果，可以在「设置 → 汐光 → 预设」选择「清透海湾」。

- 第三方插件自定义的页面、按钮和面板通常保留自己的样式。透明背景可能透出汐光壁纸，继承的文字颜色也可能改变。
- 使用 DSH 全局主题变量的组件会跟随配色。复用 DSH 标准菜单、弹窗、提示框或相同界面标记的组件也可能应用汐光的材质、阴影与动效。
- 若某个页面出现文字对比度或布局问题，可在「设置 → 汐光」临时关闭主题做对比。反馈时请附上 DSH 版本、插件名称和已隐去私人内容的截图。

## 功能

- **预设**　清透海湾、暮色暖光、竹影轻盈和月白静读可一键切换整套外观。为当前外观命名即可保存，同名覆盖和删除需要确认。预设共享本机当前导入的图片，不重复保存图片，也不改变 DSH 明暗模式。
- **局部与阴影**　二级菜单、侧栏新会话按钮和发送箭头可跟随全局或单独选择液态玻璃、磨砂、实色。独立的透明材质支持透明度调节。二级菜单、新会话、发送箭头、开关、滑块和输入框加号使用贴边阴影和柔和的落影。投影可以开关，支持浓度、模糊半径和垂直偏移。

- **配色**　潮汐、晚霞、竹露、月白各含一套日间和夜间壁纸。点预设会同时重设两种模式的颜色，固定壁纸保持不变。点击色块或输入十六进制色值微调。遇到过暗的浅色底或过亮的深色底，插件会保护文字对比度。
- **材质**　在「材质」中调高「玻璃清透度」可减少中心的雾感，突出边缘的弯折和光线。输入框、一级与二级菜单具有曲面折射和跟随指针的高光。设置页与 DSH 标准弹窗使用固定光源。通过「菜单与弹窗透明度」单独调节，增加透明度可看到更多背景。磨砂和实色会关闭折射。
- **菜单跟随**　连续滑过多行时高亮条会加快跟随，停留后恢复所选节奏。指针只驱动所在的玻璃表面，未变化的壁纸纹理直接复用。菜单中部沿用原生模糊，WebGL2 可用时边缘只计算一次折射。切换版本后原有壁纸、颜色和速度设置保持不变。
- **动效**　在「设置 → 汐光 → 材质」开启「交互动效与指针高光」，即可调整「动画速度」。优雅是默认档，滑动更舒缓、回弹更轻。均衡介于两者之间。快速保留 1.2 的节奏。切换立即生效并保存在本机。关闭时文字与玻璃同步向触发按钮轻收，悬停选项不会改变退场方向，设置页轻轻下沉，不影响下一次点击。开启系统的减少动态效果后，汐光使用静态呈现。
- **工作区和模式**　新会话输入框上面的两个按钮沿用 DSH 原生样式，展开的菜单仍有玻璃折射和滑动高光。
- **其他界面**　左右侧栏、提示气泡、插件管理、自动化任务与常用按钮使用较轻的透色和高光。保留阅读区、终端及第三方插件自定义控件的原有结构。效果限于 DSH 界面，不涉及系统窗口和 Windows 文件选择器。
- **侧栏**　Windows 标题栏中的收起和展开按钮沿用 DSH 的位置与热区，收起后可点左上角按钮恢复，也可使用默认快捷键 Ctrl + Alt + B。
- **壁纸**　可随配色切换、固定一组、使用纯色或选择本机图片。选择本机图片时只保留一份压缩副本（最长边不超过 2880 像素），不上传图片。横纵位置只在相应方向有裁切时改变画面。可单独移除图片。
- **动态壁纸**　在「设置 → 汐光 → 壁纸」导入本地 MP4、WebM（最大 256 MB）或 GIF（最大 32 MB）。视频静音循环，窗口隐藏时暂停。当前动态壁纸在 IndexedDB 中保留一份本地副本，替换或移除不会修改源文件。预设共享这份副本。
- **Wallpaper Engine**　点击「浏览工坊文件夹」，选择 Steam 库内的 `steamapps/workshop/content/431960` 或单个作品目录。视频作品直接导入视频，Scene 使用内置 [WebWallGL](https://github.com/oneincase/webwallgl) 在隔离页面实时渲染 scene.pkg（上限 256 MB），默认 24 fps，支持 15 至 30 fps。部分特效、脚本和依赖外部素材的场景可能与原版不同。Web 作品只使用作者的预览图。不会执行工坊脚本。
- **恢复默认**　恢复插件初始参数，不改动 DSH 的浅色、深色或跟随系统设置，不删除导入的壁纸。

## 开发

液态玻璃适配了 [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass) 的 WebGL2 渲染器。授权与改动见 THIRD-PARTY-NOTICES.txt。输入框、菜单边缘及预览共用渲染器。折射纹理来自本地壁纸，菜单中心保留原生背景模糊。无需读取聊天内容或截屏。无 WebGL2 时使用 SVG 折射。

包的主机入口为空。客户端在 DSH 自带 React 和 Cordis 上运行，通过 `ctx.theme.overrideTokens` 提供明暗成对的主题色，使用 `settings.section` 和 `settings.section.icon` 注册页面。材质只装饰界面，不接管会话、发送、权限或网络。图片与参数由客户端保存在当前应用来源的 localStorage 中。重载会释放插件注册的样式、监听器和颜色覆盖层。

主机版本参考 [主题运行时](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-rc.2/packages/client/ui-theme/src/client/index.ts)、[主题呈现器](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-rc.2/packages/client/ui-layout/src/client/theme-presenter.ts) 和 [设置扩展](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-rc.2/packages/client/ui-settings/README.zh.md)。

使用 Node 24 或更新版本运行 `node build.mjs <暂存目录>/package`，再从暂存目录运行 `tar -czf dsh-tideglass-1.5.0.tgz package`。把 tgz 保存在固定位置后，通过 DSH 插件管理器添加本地包。不要移除仍被 profile 引用的 tgz。无需编译 CSS 或联网下载任何依赖。仅在重新绘制内置壁纸时需要 Playwright 和 Chromium，设置 BROWSER_EXE 后运行 `node art-build.cjs`。

本项目使用 [MIT 许可证](LICENSE)。第三方组件的署名与许可见 [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt)。
