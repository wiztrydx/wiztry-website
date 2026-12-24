// 記事の本文の下ごしらえ。表は横に動かせる枠に、そのまま使える文とコードは「コピー」つきの枠に入れる
const el = (tagName, properties, children) => ({ type: 'element', tagName, properties, children });
const text = (value) => ({ type: 'text', value });
const read = (n) => (n.type === 'text' ? n.value : (n.children ?? []).map(read).join(''));
const frame = (node, name) => el('div', { className: ['sample'] }, [
  el('div', { className: ['sample-head'] }, [el('span', {}, [text(name)]), el('button', { type: 'button', dataCopy: '', hidden: true }, [text('コピー')])]), node]);
// 引用のうち、AIへの頼み方の例だけを選ぶ（よそからの引用や、悪い例は除く）
const wish = (quote, before) => !/悪い例|削除前/.test(before) && (/ください|たいです|してほしい/.test(read(quote)) || /頼み(?:方|ました|ます)|プロンプト|指示文|雛形/.test(before));

export default function article() {
  return (tree) => {
    const walk = (parent) => {
      let before = '';
      parent.children = parent.children.map((node) => {
        if (node.type !== 'element') return node;
        const last = before; before = read(node);
        if (node.tagName === 'table') return el('div', { className: ['table'] }, [node]);
        if (node.tagName === 'pre') return frame(node, /^(?:text|plaintext|txt)?$/.test(node.properties.dataLanguage ?? '') ? '文例' : 'コード');
        if (node.tagName === 'blockquote') { before = last; return wish(node, last) ? frame(node, '文例') : node; }
        walk(node); return node;
      });
    };
    walk(tree);
  };
}
