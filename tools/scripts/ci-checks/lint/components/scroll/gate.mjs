// Usage: node gate.mjs
import { gate } from './run.mjs';

process.exitCode = gate({ cwd: process.cwd(), log: console.log });
