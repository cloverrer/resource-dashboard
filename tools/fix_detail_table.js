// 一次性：删掉明细表改造后残留的旧表体（thead 余下 + 13 行 tbody + 旧 tfoot + 旧 takeaway + 旧 </figure>）
const fs = require('fs');
const p = 'c:\\Users\\Administrator\\Downloads\\openlibing看板导出与不达标分析_参考包\\resource-dashboard\\out\\html\\index.html';
const raw = fs.readFileSync(p, 'utf8');
const hadBOM = raw.charCodeAt(0) === 0xFEFF;
const lines = (hadBOM ? raw.slice(1) : raw).split(/\r?\n/);

const startIdx = lines.findIndex((l, i) => i > 700 && l.includes('<th scope="col" class="num">卡时</th>'));
// 旧块结束：最后一个 </figure> 之后紧跟的 </section>（明细区块唯一的那个）
let endIdx = -1;
for (let i = lines.length - 1; i > startIdx; i--) {
  if (lines[i].includes('</section>')) { endIdx = i - 1; break; }
}
console.log('start line(1-based)=' + (startIdx + 1) + ' end line=' + (endIdx + 1));
console.log('首行: ' + lines[startIdx]);
console.log('末行: ' + lines[endIdx]);
const out = lines.slice(0, startIdx).concat(lines.slice(endIdx + 1));
fs.writeFileSync(p, (hadBOM ? '\uFEFF' : '') + out.join('\r\n'), 'utf8');
console.log('删除 ' + (endIdx - startIdx + 1) + ' 行，剩余 ' + out.length + ' 行');
