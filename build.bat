@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
title dsh-keep-fit build

echo ==========================================
echo   dsh-keep-fit 构建
echo   源码: src 目录下的 .ts / .tsx
echo   产物: scripts\client.js + scripts\index.js
echo   工作目录: %CD%
echo ==========================================
echo.

rem ---------- 0. Node.js ----------
where node >nul 2>nul
if errorlevel 1 goto nonode

rem ---------- 1. 依赖 ----------
if not exist "node_modules\typescript\bin\tsc" goto deps
goto typecheck

:deps
echo [依赖] 没找到 node_modules，正在安装（首次运行会慢一点）...
call npm install
if errorlevel 1 goto fail
echo.

:typecheck
echo [1/3] 类型检查 tsc --noEmit ...
node "node_modules\typescript\bin\tsc" --noEmit
if errorlevel 1 goto tsfail
echo       通过: 类型没问题
echo.

echo [2/3] 打包 node build.mjs ...
node build.mjs
if errorlevel 1 goto fail
echo.

echo [3/3] 自检 ...
node tools\probe.mjs
if errorlevel 1 goto checkfail
node tools\client-compat.mjs
if errorlevel 1 goto checkfail
node tools\notice-check.mjs
if errorlevel 1 goto checkfail
node tools\i18n-check.mjs
if errorlevel 1 goto checkfail
node tools\gate-check.mjs
if errorlevel 1 goto checkfail
node tools\release-check.mjs
if errorlevel 1 goto checkfail
echo.

echo ==========================================
echo   构建完成
echo   插件读取: scripts\client.js  scripts\index.js
echo   下一步  : 重启 DeepSeek 客户端即可生效
echo ==========================================
pause
exit /b 0

:nonode
echo [错误] 没找到 Node.js，请先安装 https://nodejs.org
goto end

:tsfail
echo.
echo [失败] 类型检查没过，按上面的报错改 src 下的文件后再跑一次
goto end

:checkfail
echo.
echo [失败] 自检没过，看上面的输出（产物已生成但行为不对）
goto end

:fail
echo.
echo [失败] 构建出错，看上面的输出
goto end

:end
pause
exit /b 1
