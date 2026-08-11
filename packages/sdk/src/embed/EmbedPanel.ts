import { BaseEmbed } from "./BaseEmbed";

/**
 * Inline panel embed mode: mounts into a given container element, filling
 * it, non-floating, non-collapsible — meant to sit inside the host app's
 * own layout (e.g. a sidebar). See BaseEmbed.ts for the mounting-strategy
 * rationale shared by all three embed modes.
 */
export class EmbedPanel extends BaseEmbed {
  mount(target: HTMLElement | string): void {
    const container = this.resolveTarget(target);
    this.root.style.width = "100%";
    this.root.style.height = "100%";
    this.applyTheme();
    this.renderContent();
    container.appendChild(this.root);
  }
}
