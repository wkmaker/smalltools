import fs from 'node:fs';
import path from 'node:path';

// 工具同時有 window 全域拖曳監聽與拖放區時，拖放區若攔下 drop / dragleave 冒泡，window 收不到事件，
// 全螢幕「放開滑鼠」提示會一直留在畫面上（har-viewer 曾發生）。監聽與拖放區常拆在不同檔案，故以整個工具目錄判斷。
// 防重複載入請用 preventDefault + 全域監聽檢查 defaultPrevented。
const APP_DIR = path.resolve(import.meta.dirname, '../../app');
const WINDOW_DRAG = /window\.addEventListener\(\s*['"](?:drop|dragleave)['"]/;
const DRAG_HANDLER = /\((\w+)\s*:\s*(?:React\.)?DragEvent\b[^)]*\)\s*=>\s*\{|\bonDr(?:ag\w*|op)=\{\s*\(?(\w+)\)?\s*=>\s*\{/g;
const windowDragCache = new Map();

function toolHasWindowDrag(relPath) {
  const tool = relPath.split(/[\\/]/)[0];
  if (!windowDragCache.has(tool)) {
    const toolDir = path.join(APP_DIR, tool);
    const found =
      fs.existsSync(toolDir) &&
      fs.statSync(toolDir).isDirectory() &&
      fs
        .readdirSync(toolDir, { recursive: true })
        .filter(name => /\.tsx?$/.test(name))
        .some(name => WINDOW_DRAG.test(fs.readFileSync(path.join(toolDir, name), 'utf-8')));
    windowDragCache.set(tool, found);
  }
  return windowDragCache.get(tool);
}

// 從左大括號起找到對應的右大括號，回傳函式本體的結束位置
function findBlockEnd(content, openIndex) {
  let depth = 0;
  for (let i = openIndex; i < content.length; i += 1) {
    if (content[i] === '{') depth += 1;
    else if (content[i] === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return content.length;
}

const rule = {
  id: 'no-drag-stop-propagation',
  name: '拖放事件攔截冒泡檢測',
  description: '工具有 window 全域拖曳監聽時，拖放處理函式禁止呼叫 stopPropagation',
  checkLine() {
    return null;
  },
  checkFile({ content, relPath }) {
    for (const match of content.matchAll(DRAG_HANDLER)) {
      const openIndex = match.index + match[0].length - 1;
      const body = content.slice(openIndex, findBlockEnd(content, openIndex));
      const stopIndex = body.indexOf(`${match[1] ?? match[2]}.stopPropagation(`);
      if (stopIndex === -1 || !toolHasWindowDrag(relPath)) continue;
      const lineNumber = content.slice(0, openIndex + stopIndex).split('\n').length;
      return { lineNumber, message: '拖放處理函式呼叫 stopPropagation，window 全域監聽收不到事件，拖曳提示會卡住' };
    }
    return null;
  },
};

export default rule;
