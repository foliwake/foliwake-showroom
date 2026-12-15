// The years under the map, drawn as the scale bar of an old map: every segment is a time without a change of borders.
// A slider lies over it, so the years work with a finger, a mouse and the arrow keys. Beside it: the voice.

function createSegments({ before, today }, changes) {
  const bar = document.createElement('div');
  bar.className = 'australia-segments';
  const starts = [before, ...changes];
  starts.forEach((start, index) => {
    const segment = document.createElement('i');
    segment.style.flexGrow = String((starts[index + 1] ?? today) - start);
    bar.append(segment);
  });
  return bar;
}

function createSlider({ before, today }, label) {
  const slider = document.createElement('input');
  Object.assign(slider, { type: 'range', min: before, max: today, step: 1 });
  slider.setAttribute('aria-label', label);
  return slider;
}

/** The invitation to play the whole story, in words and with its length. */
export function createPlayButton(label, minutes, onPress) {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = 'australia-play';
  element.textContent = `${label}, ${minutes}`;
  element.addEventListener('click', onPress);
  return element;
}

/** One button for the voice. Its name says what the next press does. */
export function createVoiceButton({ listen, pause, onPress }) {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = 'australia-voice';
  element.addEventListener('click', onPress);
  return {
    element,
    show(isPlaying, canPlay) {
      element.hidden = !canPlay;
      element.toggleAttribute('data-playing', isPlaying);
      element.setAttribute('aria-label', isPlaying ? pause : listen);
      element.title = isPlaying ? pause : listen;
    },
  };
}

const RUN_MS = 600;

/** From one year of the story to the next the number runs, quickly, and then stands still at the new one. */
export function runYears({ onYear, reducedMotion }) {
  let nextFrame = 0;
  const stop = () => cancelAnimationFrame(nextFrame);

  function runTo(year, from) {
    stop();
    if (reducedMotion) return onYear(year);
    const startedAt = performance.now();
    const frame = (now) => {
      const share = Math.min(Math.max((now - startedAt) / RUN_MS, 0), 1);
      onYear(Math.round(from + (year - from) * share));
      if (share < 1) nextFrame = requestAnimationFrame(frame);
    };
    nextFrame = requestAnimationFrame(frame);
    return undefined;
  }

  return { runTo, stop };
}

export function createStrip({ years, changes, label, onYear, button }) {
  const element = document.createElement('div');
  const output = document.createElement('span');
  const slider = createSlider(years, label);
  const scale = document.createElement('div');
  element.className = 'australia-strip';
  output.className = 'australia-year';
  output.setAttribute('aria-hidden', 'true'); // the slider says the year and the colonies
  scale.className = 'australia-scale';
  scale.append(createSegments(years, changes), slider);
  element.append(output, button, scale);
  slider.addEventListener('input', () => onYear(Number(slider.value)));

  return {
    element,
    year: () => Number(slider.value),
    showYear(year, name, description) {
      slider.value = String(year);
      slider.setAttribute('aria-valuetext', description);
      output.textContent = name;
      output.toggleAttribute('data-words', name !== String(year));
    },
  };
}
