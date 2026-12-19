# <img src="src/web/img/app.png" width="42" alt=""> 异度之刃 3 攻略手册

一款 Windows 离线攻略工具。记录六人的职阶、手里的饰品和缺少的素材，再根据实际进度规划队伍与采集路线。本篇和《崭新的未来》有独立入口。

**[下载最新桌面版](https://github.com/kasuganoharuga/Xenoblade3-Guide/releases/latest)** · [查看所有版本](https://github.com/kasuganoharuga/Xenoblade3-Guide/releases)

## 开始使用

1. 在版本页面的 **Assets** 中下载 `XB3Guide.exe`，放在希望保留的位置，双击运行。若提示缺少 WebView2 运行库，按窗口提示安装。
2. 在「我的进度」设置当前章节和队伍等级。进入「阶段职阶配置」，勾选已解锁的职阶。
3. 用「单人录入」选择角色，按游戏顺序每行对照 7 个职阶。点 **+1** 逐级记录，或直接记到 10 级、20 级。点等级数字可以改低，录入有误也可以撤销。
4. 用「六人总览」横向比较等级。表格只读，点击任意等级即可定位到对应角色的职阶卡片。

![单人录入示例，四行七列的职阶卡片](docs/ranks.png)

*截图使用示例进度。手册只更新本地记录，不会改动游戏存档。*

## 常用功能

| 想做什么 | 从哪里开始 |
| --- | --- |
| 练职阶、安排连击 | 职阶规划会考虑已学会的战技、猛击或爆裂路线、定位、重复职阶和个人锁定。英雄觉醒清单与等级上限联动。 |
| 调整装备 | 幸运七、挑战之地与灵魂骇客配装提供技能、战技、宝石和饰品建议。录入库存后会按实际数量分配饰品。 |
| 收集素材 | 比较两档宝石配方，把缺少的材料加入需求清单。在「当前地图」查看附近来源，记录制作后清除相应等级及更低等级的需求。 |
| 补齐探索进度 | 查看支线、珍稀种、灵魂骇入、托尔库建造和互动地图。常用页面可以置顶。 |

## 进度与更新

桌面版将记录保存在当前 Windows 用户的 `%LOCALAPPDATA%\XB3Guide\webview`。更新时关闭手册并替换程序文件即可。备份进度前请先退出手册，再复制整个 `webview` 目录。仓库和下载包不包含个人进度，换电脑后不会自动同步。

## 从源码构建

在 Windows 上准备 Git Bash、64 位 .NET Framework 4.x 的 C# 编译器和 Microsoft Edge WebView2 运行库。仓库已包含网页数据和启动器依赖，构建时无需重新抓取攻略资料。在仓库根目录运行以下命令。

```bash
bash tools/build.sh
```

生成的单文件程序位于 `dist/XB3Guide.exe`。若这个位置的程序正在运行，请先退出它。

| 目录 | 内容 |
| --- | --- |
| [src/web](src/web) | 网页界面、规划逻辑、离线数据、图标与地图 |
| [launcher](launcher) | WinForms 启动器、图标与 WebView2 组件 |
| [tools](tools) | 打包、数据整理及浏览器回归测试 |

### 运行测试

测试使用独立的浏览器环境。安装 Node.js 和 Microsoft Edge 后，在 Git Bash 运行以下命令。仅构建桌面版时可以跳过此步骤。

```bash
npm install --no-save --package-lock=false playwright@1.62.1
for test in tools/verify-*.cjs; do
  node "$test" src/web || exit 1
done
```

## 资料来源

主要攻略和图鉴资料来自 [xenoblade3.cn](https://xenoblade3.cn/)。本项目为非官方个人攻略工具。游戏名称、图像、地图、攻略资料及第三方组件的权利归各自权利人所有。
