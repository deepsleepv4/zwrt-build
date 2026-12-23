# SPDX-License-Identifier: GPL-2.0-only
include $(TOPDIR)/rules.mk

PKG_NAME:=zmesh-slave
PKG_VERSION:=1.0
PKG_RELEASE:=1
PKG_LICENSE:=GPL-2.0-only
PKG_FILE_DEPENDS:=$(CURDIR)/files

include $(INCLUDE_DIR)/package.mk

define Package/zmesh-slave
  SECTION:=utils
  CATEGORY:=Utilities
  TITLE:=Default FTTR/Mesh slave provisioning (zmesh-agent)
  DEPENDS:=@TARGET_zte_zx279133
endef

define Package/zmesh-slave/description
  First-boot uci-defaults for boards used as FTTR/Mesh slaves: preselect the
  zero-touch zmesh-agent role instead of the Mesh controller defaults shipped
  by zmesh.config. Marker is stored in /etc/config/system so later firmware
  upgrades keep user changes. Only installed by profiles that select it.
endef

define Build/Compile
endef

define Package/zmesh-slave/install
	$(INSTALL_DIR) $(1)/etc/uci-defaults
	$(INSTALL_BIN) ./files/etc/uci-defaults/98-zmesh-slave $(1)/etc/uci-defaults/98-zmesh-slave
endef

$(eval $(call BuildPackage,zmesh-slave))
