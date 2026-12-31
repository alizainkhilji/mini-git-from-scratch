import {createHash} from 'node:crypto';
import {mkdirSync,writeFileSync,readFileSync,existsSync,readdirSync,statSync,rmSync} from 'node:fs';
import {join,dirname,relative,sep} from 'node:path';
export function hashObject(type,content){const buf=Buffer.isBuffer(content)?content:Buffer.from(content);
 const header=Buffer.from(`${type} ${buf.length}\0`);return createHash('sha1').update(Buffer.concat([header,buf])).digest('hex')}
export class MiniGit{
 constructor(root){this.root=root;this.gitDir=join(root,'.minigit')}
 init(){mkdirSync(join(this.gitDir,'objects'),{recursive:true});mkdirSync(join(this.gitDir,'refs','heads'),{recursive:true});
  if(!existsSync(join(this.gitDir,'HEAD')))writeFileSync(join(this.gitDir,'HEAD'),'ref: refs/heads/main\n');
  if(!existsSync(this.indexPath()))writeFileSync(this.indexPath(),'{}');return this}
 indexPath(){return join(this.gitDir,'index.json')}
 readIndex(){return JSON.parse(readFileSync(this.indexPath(),'utf8'))}
 writeIndex(idx){writeFileSync(this.indexPath(),JSON.stringify(idx,null,2))}
 storeObject(type,content){const buf=Buffer.isBuffer(content)?content:Buffer.from(content);const hash=hashObject(type,buf);
  const dir=join(this.gitDir,'objects',hash.slice(0,2));mkdirSync(dir,{recursive:true});
  const path=join(dir,hash.slice(2));
  if(!existsSync(path))writeFileSync(path,Buffer.concat([Buffer.from(`${type} ${buf.length}\0`),buf]));
  return hash}
 readObject(hash){const raw=readFileSync(join(this.gitDir,'objects',hash.slice(0,2),hash.slice(2)));
  const nul=raw.indexOf(0);const[type]=raw.slice(0,nul).toString().split(' ');return{type,content:raw.slice(nul+1)}}
 add(relPath){const abs=join(this.root,relPath);const content=readFileSync(abs);
  const hash=this.storeObject('blob',content);const idx=this.readIndex();idx[relPath.split(sep).join('/')]=hash;this.writeIndex(idx);return hash}
 addAll(){const added=[];const walk=dir=>{for(const name of readdirSync(dir)){if(name==='.minigit')continue;
   const abs=join(dir,name);if(statSync(abs).isDirectory())walk(abs);else added.push(relative(this.root,abs))}};
  walk(this.root);for(const f of added)this.add(f);return added}
 writeTree(entries){ // entries: {path: blobHash} -> nested tree hash
  const root={};
  for(const[path,hash]of Object.entries(entries)){const parts=path.split('/');let node=root;
   parts.forEach((part,i)=>{if(i===parts.length-1)node[part]={blob:hash};else node=node[part]??={}})}
  const build=node=>{const lines=[];
   for(const name of Object.keys(node).sort()){const child=node[name];
    if(child.blob)lines.push(`100644 ${name} ${child.blob}`);
    else lines.push(`40000 ${name} ${build(child)}`)}
   return this.storeObject('tree',lines.join('\n'))};
  return build(root)}
 readTree(hash,prefix='',out={}){const{content}=this.readObject(hash);
  for(const line of content.toString().split('\n').filter(Boolean)){const m=/^(\d+) (.+) ([0-9a-f]{40})$/.exec(line);if(!m)continue;
   const[,mode,name,child]=m;const path=prefix?`${prefix}/${name}`:name;
   if(mode==='40000')this.readTree(child,path,out);else out[path]=child}
  return out}
 headRef(){return readFileSync(join(this.gitDir,'HEAD'),'utf8').trim().replace('ref: ','')}
 headCommit(){const ref=join(this.gitDir,this.headRef());return existsSync(ref)?readFileSync(ref,'utf8').trim():null}
 commit(message,author='Ali Zain'){const idx=this.readIndex();if(!Object.keys(idx).length)throw new Error('nothing staged');
  const tree=this.writeTree(idx);const parent=this.headCommit();
  const lines=[`tree ${tree}`];if(parent)lines.push(`parent ${parent}`);
  lines.push(`author ${author} ${Math.floor(Date.now()/1000)}`,'',message);
  const hash=this.storeObject('commit',lines.join('\n'));
  const ref=join(this.gitDir,this.headRef());mkdirSync(dirname(ref),{recursive:true});writeFileSync(ref,hash+'\n');return hash}
 parseCommit(hash){const{content}=this.readObject(hash);const text=content.toString();const[head,...rest]=text.split('\n\n');
  const meta={};for(const line of head.split('\n')){const sp=line.indexOf(' ');meta[line.slice(0,sp)]=line.slice(sp+1)}
  return{hash,tree:meta.tree,parent:meta.parent||null,author:meta.author,message:rest.join('\n\n')}}
 log(){const out=[];let hash=this.headCommit();while(hash){const c=this.parseCommit(hash);out.push(c);hash=c.parent}return out}
 checkout(hash){const commit=this.parseCommit(hash);const files=this.readTree(commit.tree);
  for(const[path,blob]of Object.entries(files)){const abs=join(this.root,path);mkdirSync(dirname(abs),{recursive:true});
   writeFileSync(abs,this.readObject(blob).content)}
  this.writeIndex({...files});return Object.keys(files)}
 status(){const idx=this.readIndex();const head=this.headCommit();
  const committed=head?this.readTree(this.parseCommit(head).tree):{};
  const staged=[],modified=[],untracked=[];
  for(const[path,hash]of Object.entries(idx))if(committed[path]!==hash)staged.push(path);
  const walk=dir=>{for(const name of readdirSync(dir)){if(name==='.minigit')continue;const abs=join(dir,name);
   if(statSync(abs).isDirectory())walk(abs);else{const rel=relative(this.root,abs).split(sep).join('/');
    if(!(rel in idx))untracked.push(rel);
    else if(hashObject('blob',readFileSync(abs))!==idx[rel])modified.push(rel)}}};
  if(existsSync(this.root))walk(this.root);
  return{staged,modified,untracked}}
 diff(hashA,hashB){const a=this.readTree(this.parseCommit(hashA).tree),b=this.readTree(this.parseCommit(hashB).tree);
  const added=Object.keys(b).filter(k=>!(k in a)),removed=Object.keys(a).filter(k=>!(k in b));
  const changed=Object.keys(b).filter(k=>k in a&&a[k]!==b[k]);return{added,removed,changed}}
}
