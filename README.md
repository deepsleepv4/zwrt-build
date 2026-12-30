# zwrt-build

基于 [fxfall/ZWRT](https://github.com/fxfall/ZWRT) `next` 分支的 GitHub Actions 固件构建仓库。

不 fork 源码树：构建时 clone 上游 `next`，套用本仓库配置与 overlay 后编译，产物自动发布到 Releases。

## 内容

```
configs/<device>.config           机型配置（diffconfig）：f7005mv3 / f7615mv30 / g7615av5 / g1615-cmcc
overlay/package/                  编译前叠加进源码树的定制文件（首页 PON 状态卡片 + ACL、G1615 子机默认配置包 zmesh-slave）
.github/workflows/build-zwrt.yml  构建 workflow
```

## 构建

Actions → **Build ZWRT Firmware** → Run workflow：

| input | 默认 | 说明 |
|---|---|---|
| `device` | `all` | `all`（四机型并行）或 `f7005mv3` / `f7615mv30` / `g7615av5` / `g1615-cmcc` |
| `enable_ccache` | `true` | 启用 ccache + dl 缓存 |
| `all_kmods` | `false` | 编译全部 kmod 并打包 |

每天北京时间 21:21 自动按 `all` 构建一次。

## 产物

Release tag：`zwrt-<YYYYMMDD>-<上游短 sha>`。每个机型包含：

- `zwrt-zte-zx279133-zte_<机型>-squashfs-sysupgrade.bin`
- `zwrt-zte-zx279133-zte_<机型>-initramfs.itb`
- 勾选 `all_kmods` 时额外附带 `zwrt-kmods-packages-<机型>.tar.zst`

## 已启用的软件包

除上游默认包外，`configs/<device>.config` 四机型共同开启：

| 类别 | 包 |
|---|---|
| LuCI 应用 / 中文语言包 | `luci-app-nlbwmon`、`luci-app-upnp`、`luci-app-zte-audit`、`luci-app-zte-iptv`、`luci-theme-argon`；中文包 `luci-i18n-argon-config-zh-cn`、`luci-i18n-nlbwmon-zh-cn`、`luci-i18n-upnp-zh-cn`、`luci-i18n-zte-iptv-zh-cn` |
| 流量统计 | `nlbwmon`（基于 conntrack 的带宽统计，30s 刷新 / 24h 落盘） |
| 业务 / 命令行工具 | `bash`、`coreutils`（base64 / nohup / timeout）、`curl`、`tcping`、`unzip`、`miniupnpd-nftables`、`zte-audit`、`zte-iptv-msd`、`zte-iptv-omcproxy` |
| 内核模块 | `kmod-bonding`、`kmod-mii`、`kmod-netlink-diag`、`kmod-nf-socket`、`kmod-nf-tproxy`、`kmod-nft-bridge`、`kmod-nft-socket`、`kmod-nft-tproxy`、`kmod-vrf` |
| Lua / 基础库 | `lua`、`liblua`、`luci-lib-*`、`ucode-mod-lua`、`libcurl`、`libyaml`、`libubus-lua`、`lyaml` 等 |

按机型额外开启：

| 机型 | 额外包 |
|---|---|
| `f7005mv3` | `kmod-usb-net-rtl8152`、`r8152-firmware`、`librt` |
| `f7615mv30` | `zmeshd`、`zmeshd-ir`、`zmesh-backhaul`、`zmesh-ctl`、`luci-app-zmesh`、`luci-i18n-zmesh-zh-cn`、`kmod-usb-net-rtl8152`、`r8152-firmware` |
| `g7615av5` | `zmeshd`、`zmeshd-ir`、`zmesh-ctl`、`luci-app-zmesh`、`luci-i18n-zmesh-zh-cn`、`iwinfo`、`kmod-usb-net-rtl8152`、`r8152-firmware`、`librt` |
| `g1615-cmcc` | `zmeshd`、`zmeshd-ir`、`zmesh-ctl`、`zmesh-slave`（overlay 子机默认配置）、`luci-app-zmesh`、`luci-i18n-zmesh-zh-cn`、`librt` |

> 依赖包（如 `luci-lib-chartjs`、`kmod-nf-conntrack-netlink`）由 Kconfig `select` 自动带入，不单独列出；完整清单以 `configs/<device>.config` 为准。

## 配置

`configs/<device>.config` 为 `./scripts/diffconfig.sh` 导出的精简配置。修改方式：

```sh
./scripts/diffconfig.sh > configs/<name>.config
```
