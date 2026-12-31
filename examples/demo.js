import {mkdtempSync,writeFileSync,readFileSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {MiniGit} from '../src/index.js';
const dir=mkdtempSync(join(tmpdir(),'minigit-demo-'));const git=new MiniGit(dir).init();
writeFileSync(join(dir,'hello.txt'),'hello world\n');git.addAll();
const c1=git.commit('first commit');console.log('commit',c1.slice(0,8));
writeFileSync(join(dir,'hello.txt'),'hello brave new world\n');git.addAll();
const c2=git.commit('update greeting');console.log('commit',c2.slice(0,8));
console.log('log:',git.log().map(c=>c.message));
git.checkout(c1);console.log('after checkout of first commit:',readFileSync(join(dir,'hello.txt'),'utf8').trim());
