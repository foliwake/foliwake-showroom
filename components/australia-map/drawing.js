// The drawing. The land is one SVG; the names and the ruled lines lie over it as HTML, so that they keep their size
// when the map moves. Everything is made once; a change of year or place only sets attributes and transforms, and
// australia-map.css turns those into movement.
import { existsIn } from './files.js';
import { fit, pathOf, project, toPixels } from './projection.js';

const SVG = 'http://www.w3.org/2000/svg';
const CONTINENT = [112.5, -44.5, 154.5, -9.5];
const CONTINENT_AND_SEA = [112.5, -44.5, 162, -9.5]; // on wide screens: room for the pictures in the east

const WIDE = 896; // pixels: the 56rem of the styles
const MOST = 8; // how many times larger than the whole map

const clamp = (value, low, high) => Math.min(Math.max(value, low), high);

function svgElement(tag, attributes, children = []) {
  const element = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  element.append(...children);
  return element;
}

function htmlElement(className, text = '') {
  const element = document.createElement('span');
  element.className = className;
  element.textContent = text;
  return element;
}

/** A wash of colour and a darker band along the inside of the border, as on a map coloured by hand. */
function drawArea(feature, index) {
  const d = pathOf(feature.geometry);
  const clip = `australia-clip-${index}`;
  const element = svgElement('g', { class: 'australia-area', 'data-id': feature.properties.id }, [
    svgElement('clipPath', { id: clip }, [svgElement('path', { d, 'clip-rule': 'evenodd' })]),
    svgElement('path', { d, class: 'australia-wash' }),
    svgElement('path', { d, class: 'australia-band', 'clip-path': `url(#${clip})` }),
    svgElement('path', { d, class: 'australia-border' }),
  ]);
  return { feature, element };
}

/** The names of colonies come with the year since which they are in use: "1859–". */
function drawName(feature, point, className, since) {
  const element = htmlElement(`australia-name ${className}`);
  const text = htmlElement('australia-name-text', feature.properties.name);
  if (since) text.append(htmlElement('australia-since', `${since}–`));
  element.append(text);
  element.dataset.id = feature.properties.id;
  element.dataset.side = feature.properties.side ?? 'middle';
  return { feature, element, point };
}

function drawLine(feature) {
  const [[lon, lat], [endLon]] = feature.geometry.coordinates;
  const element = htmlElement('australia-line');
  element.dataset.direction = lon === endLon ? 'meridian' : 'parallel';
  element.append(htmlElement('australia-line-text', feature.properties.text));
  return { feature, element, point: [lon, lat] };
}

/** Where the map may draw: the part of its box that the text does not cover (see --map-left in the styles). */
function freeBox(element) {
  const style = getComputedStyle(element);
  const left = parseFloat(style.paddingLeft);
  const top = parseFloat(style.paddingTop);
  return {
    left,
    top,
    width: element.clientWidth - left - parseFloat(style.paddingRight),
    height: element.clientHeight - top - parseFloat(style.paddingBottom),
  };
}

const middleOf = ({ left, top, width, height }) => ({ x: left + width / 2, y: top + height / 2 });

/** The view with the reader's own enlargement: `focus` comes into the middle. */
function enlarged(view, box, { zoom, focus }) {
  if (!focus) return view;
  const scale = view.scale * zoom;
  const middle = middleOf(box);
  return { scale, x: middle.x - focus[0] * scale, y: middle.y - focus[1] * scale };
}

export function createDrawing(files) {
  const areas = files.colonies.map(drawArea);
  const firstYears = new Map(files.colonies.toReversed().map(({ properties }) => [properties.id, properties.from]));
  const areaNames = files.colonies
    .flatMap((feature) => feature.properties.labels
      .map((point) => drawName(feature, point, 'australia-area-name', firstYears.get(feature.properties.id))));
  const placeNames = files.places
    .map((feature) => drawName(feature, feature.geometry.coordinates, 'australia-place-name'));
  const lines = files.lines.map(drawLine);
  const names = [...areaNames, ...placeNames];
  const today = files.colonies.filter(({ properties }) => properties.to === null);

  const land = svgElement('g', { class: 'australia-land' }, [
    ...files.neighbours.map(({ geometry }) => svgElement('path', { d: pathOf(geometry), class: 'australia-abroad' })),
    ...today.map(({ geometry }) => svgElement('path', { d: pathOf(geometry), class: 'australia-unclaimed' })),
    ...areas.map(({ element }) => element),
  ]);
  const element = document.createElement('div');
  element.className = 'australia-drawing';
  element.setAttribute('role', 'img');
  const leader = svgElement('line', { class: 'australia-leader' });
  element.append(svgElement('svg', {}, [land, leader]), ...[...lines, ...names].map((item) => item.element));

  let extent;
  let view;
  let closer = { zoom: 1, focus: null }; // `focus` is the point of the map in the middle of the free part

  function place() {
    const isWide = element.clientWidth >= WIDE;
    const box = freeBox(element);
    view = enlarged(fit(extent ?? (isWide ? CONTINENT_AND_SEA : CONTINENT), box), box, closer);
    land.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.scale})`;
    for (const item of names) {
      const [x, y] = toPixels(item.point, view);
      item.element.style.transform = `translate(${x}px, ${y}px)`;
    }
    for (const line of lines) {
      const [x, y] = toPixels(line.point, view);
      const isMeridian = line.element.dataset.direction === 'meridian';
      line.element.style.transform = isMeridian ? `translateX(${x}px)` : `translateY(${y}px)`;
    }
  }

  return {
    element,

    showYear(year, description) {
      element.setAttribute('aria-label', description);
      for (const item of [...areas, ...names, ...lines]) {
        item.element.toggleAttribute('data-shown', existsIn(item.feature, year));
      }
    },

    emphasize(ids) {
      for (const item of [...areas, ...names]) {
        item.element.toggleAttribute('data-emphasized', ids.includes(item.feature.properties.id));
      }
    },

    moveTo(nextExtent) {
      closer = { zoom: 1, focus: null };
      extent = nextExtent;
      place();
    },

    /** A piece of the map as a box in pixels: west, north, east, south. */
    boxOf([west, north, east, south]) {
      const [left, top] = toPixels([west, north], view);
      const [right, bottom] = toPixels([east, south], view);
      return { left, top, right, bottom };
    },

    /** A thin line from a town to the corner or edge of a picture that is nearest to it; none without a picture. */
    leadTo(id, box) {
      const town = files.places.find(({ properties }) => properties.id === id);
      leader.toggleAttribute('data-shown', Boolean(town && box));
      if (!town || !box) return;
      const [x, y] = toPixels(town.geometry.coordinates, view);
      const ends = { x1: x, y1: y, x2: clamp(x, box.left, box.right), y2: clamp(y, box.top, box.bottom) };
      for (const [name, value] of Object.entries(ends)) leader.setAttribute(name, value);
    },

    isEnlarged: () => closer.zoom > 1,

    showWhole() {
      closer = { zoom: 1, focus: null };
      place();
    },

    /** Larger or smaller by `factor`. The point of the window `at` stays where it is, else the middle does. */
    enlarge(factor, at, { still = false } = {}) {
      const zoom = clamp(closer.zoom * factor, 1, MOST);
      const middle = middleOf(freeBox(element));
      const fixed = at ?? middle;
      const change = zoom / closer.zoom;
      const focus = [0, 1].map((axis) => {
        const [point, center] = axis === 0 ? [fixed.x, middle.x] : [fixed.y, middle.y];
        const shift = axis === 0 ? view.x : view.y;
        return (point - shift) / view.scale + (center - point) / (view.scale * change);
      });
      closer = zoom === 1 ? { zoom, focus: null } : { zoom, focus };
      element.toggleAttribute('data-still', still);
      place();
    },

    /** Moves an enlarged map by pixels. */
    moveBy(x, y) {
      if (!closer.focus) return;
      const [left, top] = project([CONTINENT[0], CONTINENT[3]]);
      const [right, bottom] = project([CONTINENT[2], CONTINENT[1]]);
      closer.focus = [
        clamp(closer.focus[0] - x / view.scale, left, right),
        clamp(closer.focus[1] - y / view.scale, top, bottom),
      ];
      element.toggleAttribute('data-still', true);
      place();
      requestAnimationFrame(() => element.toggleAttribute('data-still', false));
    },

    /** The window changed: take the new places at once, without the movement between two chapters. */
    resize() {
      element.dataset.still = '';
      place();
      element.getBoundingClientRect(); // applies the styles before the movement is allowed again
      delete element.dataset.still;
    },
  };
}
