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
- `zwrt-zte-zx279133-zte_<机型>.manifest`
- `zwrt-zte-zx279133-rootfs-<机型>.cpio.gz`
- `sha256sums-<机型>.txt`

## 配置

`configs/<device>.config` 为 `./scripts/diffconfig.sh` 导出的精简配置。修改方式：

```sh
./scripts/diffconfig.sh > configs/<name>.config
```
