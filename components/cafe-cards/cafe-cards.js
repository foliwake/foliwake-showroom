// cafe-cards: turns each line ("photo **name** *price* text") into a card: the photo, a title with the price, the
// text. Without JavaScript each line stays as written, with its photo above it.
import { defineBlock } from '@foliwake/block-kit';

function element(tag, className, children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

/** What the author wrote after the name and the price: the text nodes and inline elements that are left. */
function restOf(item, taken) {
  const rest = [...item.childNodes].filter((node) => !taken.includes(node));
  return element('p', '', rest);
}

function toCard(item) {
  const photo = item.querySelector(':scope > img');
  const name = item.querySelector(':scope > strong');
  const price = item.querySelector(':scope > em');
  const text = restOf(item, [photo, name, price]);
  text.normalize();
  if (text.firstChild?.nodeType === Node.TEXT_NODE) text.firstChild.textContent = text.firstChild.textContent.trim();
  const title = element('h3', '', [name?.textContent ?? '']);
  if (price) title.append(element('span', 'cafe-price', [price.textContent]));
  const card = [title, text];
  item.replaceChildren(...(photo ? [element('figure', '', [photo]), ...card] : card));
}

export default defineBlock('cafe-cards', (fields, ctx) => {
  for (const item of ctx.field('cards').children) toCard(item);
});
