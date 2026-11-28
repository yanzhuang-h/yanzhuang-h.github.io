import { render } from 'preact';
import { PaperMountain } from './components/PaperMountain';
import { geometry } from './geometry';

class MountainFold extends HTMLElement {
  private observer?: ResizeObserver;

  connectedCallback() {
    const drawing = this.querySelector<HTMLElement>('.mountain-art');
    const control = this.querySelector<HTMLInputElement>('input[type="range"]');
    const label = control?.closest('label');
    const image = this.querySelector<HTMLImageElement>('img');
    if (!drawing || !control || !label || !image) return;
    const src = image.src;

    const draw = () => {
      const width = drawing.clientWidth;
      if (!width) return;
      const progress = control.valueAsNumber / 100;
      // Match the short film's fourth scene, including its final fold and initial shade.
      render(<PaperMountain src={src} width={width} height={width * 510 / 896}
        foldProgress={0.935 * progress} focus={geometry.old.focus} shade={0.11 * (1 - progress)} />, drawing);
      image.hidden = true;
      label.hidden = false;
    };
    this.observer = new ResizeObserver(draw);
    this.observer.observe(drawing);
    control.oninput = draw;
    draw();
  }

  disconnectedCallback() {
    this.observer?.disconnect();
  }
}

customElements.define('mountain-fold', MountainFold);
