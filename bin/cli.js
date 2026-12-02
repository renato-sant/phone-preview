#!/usr/bin/env node
const { spawn } = require('child_process');
const electron = require('electron');
const path = require('path');
const child = spawn(electron, [path.join(__dirname, '..'), ...process.argv.slice(2)], { stdio: 'inherit' });
child.on('exit', (c) => process.exit(c ?? 0));
