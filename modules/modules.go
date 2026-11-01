// Package modules 汇总框架内置模块。每个内置模块在自己的 init() 里调用 core.RegisterBuiltin，
// 并在此文件加一行空导入，例如：
//
//	_ "nexadmin/modules/system/user"
//
// 这样 core 不需要反向依赖 modules（避免循环引用），main.go 也不用改。
package modules

import (
	_ "nextMall--git/modules/about"
	_ "nextMall--git/modules/ai"
	_ "nextMall--git/modules/apimonitor"
	_ "nextMall--git/modules/cachemonitor"
	_ "nextMall--git/modules/clienterror"
	_ "nextMall--git/modules/dashboard"
	_ "nextMall--git/modules/exportcenter"
	_ "nextMall--git/modules/file"
	_ "nextMall--git/modules/log"
	_ "nextMall--git/modules/message"
	_ "nextMall--git/modules/notice"
	_ "nextMall--git/modules/online"
	_ "nextMall--git/modules/openapi"
	_ "nextMall--git/modules/plugin"
	_ "nextMall--git/modules/profile"
	_ "nextMall--git/modules/recycle"
	_ "nextMall--git/modules/region"
	_ "nextMall--git/modules/sendlog"
	_ "nextMall--git/modules/servermonitor"
	_ "nextMall--git/modules/sso"
	_ "nextMall--git/modules/system/backup"
	_ "nextMall--git/modules/system/config"
	_ "nextMall--git/modules/system/dept"
	_ "nextMall--git/modules/system/dict"
	_ "nextMall--git/modules/system/language"
	_ "nextMall--git/modules/system/menu"
	_ "nextMall--git/modules/system/post"
	_ "nextMall--git/modules/system/role"
	_ "nextMall--git/modules/system/tenant"
	_ "nextMall--git/modules/system/user"
)
