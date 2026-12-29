@echo off
chcp 65001 >nul
title Sotuv boti
cd /d "%~dp0.."
node bot\local.mjs
pause
