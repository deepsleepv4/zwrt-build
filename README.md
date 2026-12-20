# zwrt-build

基于 [fxfall/ZWRT](https://github.com/fxfall/ZWRT) `next` 分支的 GitHub Actions 固件构建仓库。

不 fork 整个源码树：每次构建时 clone 上游 `next`，套用本仓库的配置与 overlay 后编译，产物自动发布到 Releases。

## 结构

```
configs/f7005mv3.config           F7005MV3 配置（编译机 .config-f7005mv3 的 diffconfig）
configs/f7615mv30.config          F7615MV30 配置（编译机 .config-f7615mv30 的 diffconfig）
overlay/package/...               编译前叠加进 ZWRT 源码树的定制文件
.github/workflows/build-zwrt.yml  构建 workflow（矩阵：两款机型可一次编完）
```

## 触发构建

Actions → **Build ZWRT Firmware** → Run workflow：

| input | 默认 | 说明 |
|---|---|---|
| `device` | `all` | 构建机型：`all`（F7005MV3 + F7615MV30）、`f7005mv3`、`f7615mv30` |
| `enable_ccache` | `true` | 启用 ccache + dl 缓存加速 |
| `all_kmods` | `false` | 额外编译全部 kmod 并打包 |

`all` 时两个机型在 matrix 中并行构建，产物合并发布到同一个 Release；也可只选单机型单独重编。

每天北京时间 21:21（UTC 13:21）自动按 `all` 构建一次（`schedule` 触发，等同 `device=all`、开启 ccache、不编全部 kmod）。

## 配置

`configs/<device>.config` 由编译机 `.config-<device>` 经 `./scripts/diffconfig.sh` 生成（精简配置，只保留相对默认值的差异）。当前两份配置除 `CONFIG_TARGET_zte_zx279133_DEVICE_zte_<device>=y` 一行外完全相同。

换机型或改配置：在编译机切到目标 `.config` 后

```sh
./scripts/diffconfig.sh > configs/<name>.config
```

提交到本仓库，触发构建时 `device` 选对应机型（或 `all`）即可。

## overlay

workflow 在 `make` 之前执行 `cp -a ../overlay/package/. package/`，把文件叠加进上游源码树（同名覆盖、异名新增；当前两个文件上游均不存在，属纯新增）：

| overlay 文件 | 固件内位置 | 说明 |
|---|---|---|
| `htdocs/luci-static/resources/view/status/include/32_pon_card.js` | `/www/luci-static/resources/view/status/include/32_pon_card.js` | 首页 PON 状态卡片（通用版，Argon / design 双主题） |
| `root/usr/share/rpcd/acl.d/luci-app-pon-status.json` | `/usr/share/rpcd/acl.d/luci-app-pon-status.json` | 卡片读取 `luci.zte-pon.status_json` 所需 ACL |

`32_` 前缀按 include 文件名字典序加载，排在 `29_ports.js` 之后（`29_ports` 生成端口网格后再插入卡片）。

卡片数据来自 `luci.zte-pon.status_json`：PON 模式 / ONU 状态、RX/TX 光功率、温度、PON netdev 流量；点击跳转 `admin/network/zte-pon/status`。

## 产物

构建成功后自动发布 Release：tag 为 `zwrt-<YYYYMMDD>-<上游短 sha>`（日期 Asia/Shanghai）。各机型在 `bin/targets/zte/zx279133/` 的产物统一按机型改名后收集到同一个 Release：

- `zwrt-zte-zx279133-zte_<机型>-squashfs-sysupgrade.bin`
- `zwrt-zte-zx279133-zte_<机型>-initramfs.itb`
- `zwrt-zte-zx279133-zte_<机型>.manifest`
- `zwrt-zte-zx279133-rootfs-<机型>.cpio.gz`
- `config-<机型>.buildinfo` / `feeds-<机型>.buildinfo` / `version-<机型>.buildinfo` / `profiles-<机型>.json`
- `sha256sums-<机型>.txt`（该机型上述文件的 `sha256sum -b` 校验清单，可在 Release 资产目录下 `sha256sum -c`）

`all_kmods` 时另附 `zwrt-kmods-packages-<机型>.tar.zst`。

## 缓存

`zwrt/.ccache`（编译缓存）与 `zwrt/dl`（下载缓存）通过 actions/cache 持久化，key 带机型与 `configs/` 文件哈希。首次冷构建约 45–90 分钟，命中缓存后大幅缩短。
